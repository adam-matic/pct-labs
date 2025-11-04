/*
 * Demo 9-2: Crowd (or Gathering)
 *
 * Demonstrates how social-looking patterns emerge from interactions
 * of individual control systems with simple properties.
 *
 * Original program by William T. Powers and Bruce B. Abbott
 * JavaScript port for PCT Labs
 *
 * License: MIT
 */

(function Crowd() {
  "use strict";

  // Constants
  const MAX_OBJECTS = 256;
  const FIELD_WIDTH = 1000;   // ±500
  const FIELD_HEIGHT = 800;    // ±400
  const RADIUS = 5;
  const MAX_VEL = 5;
  const FRAME_RATE = 30;  // fps

  // Global state
  let persons = [];  // Array of person objects
  let canvas, ctx;
  let svgPaper;
  let running = false;
  let paused = false;
  let trails = false;
  let animationId = null;
  let currentScenario = 'single';
  let editingPersonIndex = 0;

  // Initialize Snap SVG
  const displayArea = document.getElementById('display-area');
  const svgWidth = 1000;
  const svgHeight = 800;

  // Create display with canvas for trails and SVG for circles
  displayArea.innerHTML = `
    <div style="position: relative; width: ${svgWidth}px; height: ${svgHeight}px; margin: 0 auto;">
      <canvas id="trail-canvas" width="${svgWidth}" height="${svgHeight}"
              style="position: absolute; top: 0; left: 0; background: white;"></canvas>
      <svg id="crowd-svg" width="${svgWidth}" height="${svgHeight}"
           style="position: absolute; top: 0; left: 0;"></svg>
    </div>
  `;

  canvas = document.getElementById('trail-canvas');
  ctx = canvas.getContext('2d');
  svgPaper = Snap('#crowd-svg');

  // Person class representing each agent
  class Person {
    constructor(params = {}) {
      // Initial position and direction
      this.initX = params.initX || 0;
      this.initY = params.initY || 0;
      this.initDir = (params.initDir || 0) * Math.PI / 180;  // Convert to radians

      // Current position and direction
      this.x = this.initX;
      this.y = this.initY;
      this.dir = this.initDir;

      // Control system parameters (r = reference, g = gain)
      this.avoidProx = { r: params.avoidProxR || 100, g: params.avoidProxG || 60, p: 0, e: 0, o: 0 };
      this.destProx = { r: params.destProxR || 255, g: params.destProxG || 25, p: 0, e: 0, o: 0 };
      this.destDir = { r: (params.destDirR || 0) * Math.PI / 180, g: params.destDirG || 100, p: 0, e: 0, o: 0 };
      this.seekProx = { r: params.seekProxR || 0, g: params.seekProxG || 0, p: 0, e: 0, o: 0 };
      this.seekDir = { r: (params.seekDirR || 0) * Math.PI / 180, g: params.seekDirG || 0, p: 0, e: 0, o: 0 };

      // Destination coordinates
      this.destX = params.destX || 0;
      this.destY = params.destY || 0;

      // Seeking parameters
      this.seekType = params.seekType || 1;  // 0=none, 1=destination, 2=person
      this.seekPerNum = params.seekPerNum || 0;

      // Status: -1=unused, 0=inactive(random obstacle), 1=active, 2=fixed obstacle
      this.status = params.status !== undefined ? params.status : 1;

      // Velocity
      this.vel = 0;

      // SVG circle element
      this.circle = null;
      this.destCircle = null;
    }

    reset() {
      this.x = this.initX;
      this.y = this.initY;
      this.dir = this.initDir;
      this.vel = 0;
    }

    // Convert field coordinates to screen coordinates
    toScreenX(x) {
      return svgWidth / 2 + x * (svgWidth / FIELD_WIDTH);
    }

    toScreenY(y) {
      return svgHeight / 2 - y * (svgHeight / FIELD_HEIGHT);
    }

    draw() {
      const sx = this.toScreenX(this.x);
      const sy = this.toScreenY(this.y);

      if (this.status === 1) {  // Active person
        const color = this.seekType === 1 ? '#ff0000' : (this.seekType === 2 ? '#00c864' : '#000000');

        if (!this.circle) {
          this.circle = svgPaper.circle(sx, sy, RADIUS);
          this.circle.attr({ fill: color, stroke: 'none' });
        } else {
          this.circle.attr({ cx: sx, cy: sy, fill: color });
        }

        // Draw destination circle if seeking destination
        if (this.seekType === 1) {
          const dx = this.toScreenX(this.destX);
          const dy = this.toScreenY(this.destY);

          if (!this.destCircle) {
            this.destCircle = svgPaper.circle(dx, dy, 10);
            this.destCircle.attr({ fill: '#00ff00', stroke: 'none', opacity: 0.5 });
          } else {
            this.destCircle.attr({ cx: dx, cy: dy });
          }
        }
      } else if (this.status === 0 || this.status === 2) {  // Obstacle
        if (!this.circle) {
          this.circle = svgPaper.circle(sx, sy, RADIUS);
          this.circle.attr({ fill: '#000000', stroke: 'none' });
        } else {
          this.circle.attr({ cx: sx, cy: sy });
        }
      }
    }

    remove() {
      if (this.circle) {
        this.circle.remove();
        this.circle = null;
      }
      if (this.destCircle) {
        this.destCircle.remove();
        this.destCircle = null;
      }
    }
  }

  // Proximity function: 255 * factor / (factor + distance²)
  function proxFunc(distance, proxFactor) {
    return 255.0 * proxFactor / (proxFactor + distance * distance);
  }

  // Find distance and angle between two points
  function findRhoTheta(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx);
    return { distance, angle };
  }

  // Normalize angle to [-π, π]
  function normalizeAngle(angle) {
    while (angle > Math.PI) angle -= 2 * Math.PI;
    while (angle <= -Math.PI) angle += 2 * Math.PI;
    return angle;
  }

  // Update one person's control systems
  function updatePerson(person, index) {
    if (person.status !== 1) return;  // Only update active persons

    // Calculate destination proximity and direction
    const destRhoTheta = findRhoTheta(person.x, person.y, person.destX, person.destY);
    person.destProx.p = proxFunc(destRhoTheta.distance, 200);

    let temp = destRhoTheta.angle - person.dir;
    person.destDir.p = normalizeAngle(temp);

    // Collision avoidance - scan all other objects
    let leftP = 0;
    let rightP = 0;

    for (let i = 0; i < persons.length; i++) {
      if (i === index || persons[i].status === -1) continue;

      const objRhoTheta = findRhoTheta(person.x, person.y, persons[i].x, persons[i].y);
      let d = objRhoTheta.distance - RADIUS;
      if (d < 0) d = 0;

      let relDir = objRhoTheta.angle - person.dir;
      relDir = normalizeAngle(relDir);

      // Cardioid sensitivity pattern: cos(angle/2)
      let sensitivity = Math.cos(relDir / 2);
      if (sensitivity < 0) sensitivity = 0;

      const prox = proxFunc(d, 100) * sensitivity;

      if (relDir <= 0) {
        rightP += prox;
      } else {
        leftP += prox;
      }
    }

    if (leftP < 0) leftP = 0;
    if (rightP < 0) rightP = 0;

    // Collision avoidance control
    person.avoidProx.p = rightP + leftP;
    person.avoidProx.e = person.avoidProx.r - person.avoidProx.p;
    if (person.avoidProx.e > 0) person.avoidProx.e = 0;
    if (leftP < rightP) person.avoidProx.e = -person.avoidProx.e;
    // Add 50% dither
    person.avoidProx.o = 0.02 * person.avoidProx.g * person.avoidProx.e * (1 + (Math.random() - 0.5));

    // Person-seeking control
    if (person.seekType === 2 && person.seekPerNum < persons.length) {
      const target = persons[person.seekPerNum];
      if (target && target.status !== -1) {
        const seekRhoTheta = findRhoTheta(person.x, person.y, target.x, target.y);
        const relProx = proxFunc(seekRhoTheta.distance, 150);
        let relDir = seekRhoTheta.angle - person.dir;
        relDir = normalizeAngle(relDir);

        person.seekProx.p = relProx;
        person.seekProx.e = person.seekProx.r - person.seekProx.p;
        person.seekProx.o = 0.05 * person.seekProx.g * person.seekProx.e;

        person.seekDir.p = relDir;
        person.seekDir.e = person.seekDir.r - person.seekDir.p;
        person.seekDir.e = normalizeAngle(person.seekDir.e);
        person.seekDir.o = -0.2 * person.seekDir.g * person.seekDir.e;
      }
    }

    // Destination direction control
    person.destDir.e = person.destDir.r - person.destDir.p;
    person.destDir.e = normalizeAngle(person.destDir.e);
    person.destDir.o = -0.2 * person.destDir.g * person.destDir.e;

    // Destination proximity control
    person.destProx.e = person.destProx.r - person.destProx.p;
    person.destProx.o = 0.002 * person.destProx.g * person.destProx.e;

    // Update direction
    person.dir += 0.01 * (person.destDir.o + person.avoidProx.o + person.seekDir.o);
    person.dir = normalizeAngle(person.dir);

    // Update velocity
    person.vel = 0.1 * (person.destProx.o + person.seekProx.o) / (1 + 0.05 * Math.abs(person.avoidProx.e));
    if (person.vel < 0) person.vel = 0;
    if (person.vel > MAX_VEL) person.vel = MAX_VEL;

    // Update position
    person.x += person.vel * Math.cos(person.dir);
    person.y += person.vel * Math.sin(person.dir);

    // Draw trail if enabled
    if (trails && person.vel > 0.1) {
      const sx = person.toScreenX(person.x);
      const sy = person.toScreenY(person.y);
      const trailX = person.toScreenX(person.x - 2 * RADIUS * Math.cos(person.dir));
      const trailY = person.toScreenY(person.y - 2 * RADIUS * Math.sin(person.dir));

      ctx.fillStyle = person.seekType === 1 ? '#ff0000' : '#00c864';
      ctx.beginPath();
      ctx.arc(trailX, trailY, 1, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  // Animation loop
  function animate() {
    if (!running || paused) return;

    // Update all active persons
    for (let i = 0; i < persons.length; i++) {
      updatePerson(persons[i], i);
    }

    // Draw all persons
    for (let i = 0; i < persons.length; i++) {
      persons[i].draw();
    }

    setTimeout(() => {
      animationId = requestAnimationFrame(animate);
    }, 1000 / FRAME_RATE);
  }

  // Load a preset scenario
  function loadScenario(name) {
    // Clear existing persons
    persons.forEach(p => p.remove());
    persons = [];
    svgPaper.clear();

    // Clear trails
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    currentScenario = name;

    switch(name) {
      case 'single':
        loadSingleScenario();
        break;
      case 'guru':
        loadGuruScenario();
        break;
      case 'konrad':
        loadKonradScenario();
        break;
      case 'rushhour':
        loadRushHourScenario();
        break;
    }

    // Add random obstacles for non-rushhour scenarios
    if (name !== 'rushhour') {
      addRandomObstacles(15);
    }
  }

  // Single person navigating obstacles
  function loadSingleScenario() {
    persons.push(new Person({
      initX: -450,
      initY: 350,
      initDir: 0,
      avoidProxR: 175,
      avoidProxG: 150,
      destProxR: 255,
      destProxG: 100,
      destDirR: 0,
      destDirG: 100,
      seekProxR: 0,
      seekProxG: 0,
      seekDirR: 0,
      seekDirG: 0,
      destX: 450,
      destY: -350,
      seekType: 1,
      seekPerNum: 0,
      status: 1
    }));
  }

  // Guru with followers forming arcs and rings
  function loadGuruScenario() {
    // Guru (red, seeking destination)
    persons.push(new Person({
      initX: -400,
      initY: 0,
      initDir: 0,
      avoidProxR: 175,
      avoidProxG: 150,
      destProxR: 255,
      destProxG: 100,
      destDirR: 0,
      destDirG: 100,
      destX: 400,
      destY: 0,
      seekType: 1,
      status: 1
    }));

    // Followers (green, seeking guru)
    const numFollowers = 12;
    for (let i = 0; i < numFollowers; i++) {
      const angle = (i / numFollowers) * 2 * Math.PI;
      const radius = 100 + Math.random() * 50;

      persons.push(new Person({
        initX: -400 + radius * Math.cos(angle),
        initY: radius * Math.sin(angle),
        initDir: 0,
        avoidProxR: 175,
        avoidProxG: 150,
        destProxR: 0,
        destProxG: 0,
        seekProxR: 80,
        seekProxG: 100,
        seekDirR: 0,
        seekDirG: 100,
        destX: 0,
        destY: 0,
        seekType: 2,
        seekPerNum: 0,  // Follow person 0 (the guru)
        status: 1
      }));
    }
  }

  // Konrad (chain following like goslings)
  function loadKonradScenario() {
    const numInChain = 8;
    const spacing = 40;

    for (let i = 0; i < numInChain; i++) {
      const isLeader = (i === 0);

      persons.push(new Person({
        initX: -400 + i * spacing,
        initY: -200,
        initDir: 0,
        avoidProxR: 175,
        avoidProxG: 150,
        destProxR: isLeader ? 255 : 0,
        destProxG: isLeader ? 100 : 0,
        destDirR: 0,
        destDirG: isLeader ? 100 : 0,
        seekProxR: isLeader ? 0 : 80,
        seekProxG: isLeader ? 0 : 100,
        seekDirR: 0,
        seekDirG: isLeader ? 0 : 100,
        destX: 400,
        destY: 200,
        seekType: isLeader ? 1 : 2,
        seekPerNum: i - 1,  // Follow previous person in chain
        status: 1
      }));
    }
  }

  // Rush hour - two opposing crowds
  function loadRushHourScenario() {
    const crowdSize = 20;
    const spread = 150;

    // Crowd 1: upper left to lower right
    for (let i = 0; i < crowdSize; i++) {
      persons.push(new Person({
        initX: -400 + (Math.random() - 0.5) * spread,
        initY: 300 + (Math.random() - 0.5) * spread,
        initDir: Math.random() * 360,
        avoidProxR: 175,
        avoidProxG: 150,
        destProxR: 255,
        destProxG: 100,
        destDirR: 0,
        destDirG: 100,
        destX: 400,
        destY: -300,
        seekType: 1,
        status: 1
      }));
    }

    // Crowd 2: lower right to upper left
    for (let i = 0; i < crowdSize; i++) {
      persons.push(new Person({
        initX: 400 + (Math.random() - 0.5) * spread,
        initY: -300 + (Math.random() - 0.5) * spread,
        initDir: Math.random() * 360,
        avoidProxR: 175,
        avoidProxG: 150,
        destProxR: 255,
        destProxG: 100,
        destDirR: 0,
        destDirG: 100,
        destX: -400,
        destY: 300,
        seekType: 1,
        status: 1
      }));
    }
  }

  // Add random obstacles
  function addRandomObstacles(count) {
    for (let i = 0; i < count; i++) {
      persons.push(new Person({
        initX: (Math.random() - 0.5) * 800,  // -400 to 400
        initY: (Math.random() - 0.5) * 600,  // -300 to 300
        initDir: 0,
        status: 0  // Inactive (will be placed randomly)
      }));
    }
  }

  // Initialize simulation
  function initRun() {
    // Stop any running animation
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }

    // Clear trails
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Reset all persons to initial positions
    persons.forEach(p => {
      // For random obstacles, regenerate positions
      if (p.status === 0) {
        p.initX = (Math.random() - 0.5) * 800;
        p.initY = (Math.random() - 0.5) * 600;
      }
      p.reset();
    });

    // Draw initial state
    persons.forEach(p => p.draw());
  }

  // UI Event Handlers
  document.getElementById('run-btn').addEventListener('click', () => {
    initRun();
    running = true;
    paused = false;
    animate();
  });

  document.getElementById('pause-btn').addEventListener('click', () => {
    paused = !paused;
    const btn = document.getElementById('pause-btn');
    btn.textContent = paused ? 'Continue' : 'Pause';
    if (!paused && running) {
      animate();
    }
  });

  document.getElementById('trails-btn').addEventListener('click', () => {
    trails = !trails;
    const btn = document.getElementById('trails-btn');
    btn.textContent = trails ? 'Trails: On' : 'Trails: Off';

    if (!trails) {
      // Clear trails
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  });

  document.getElementById('scenario-select').addEventListener('change', (e) => {
    running = false;
    paused = false;
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
    loadScenario(e.target.value);
    document.getElementById('pause-btn').textContent = 'Pause';
  });

  // Parameter Editor (simplified for now)
  const modal = document.getElementById('param-editor');
  const editBtn = document.getElementById('edit-btn');
  const closeBtn = document.querySelector('.close');
  const cancelBtn = document.getElementById('cancel-params');

  editBtn.addEventListener('click', () => {
    modal.style.display = 'block';
    loadPersonParams(editingPersonIndex);
  });

  closeBtn.addEventListener('click', () => {
    modal.style.display = 'none';
  });

  cancelBtn.addEventListener('click', () => {
    modal.style.display = 'none';
  });

  window.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.style.display = 'none';
    }
  });

  function loadPersonParams(index) {
    if (index >= persons.length) return;

    const p = persons[index];
    document.getElementById('edit-person-num').textContent = index;
    document.getElementById('max-persons').textContent = persons.length - 1;

    document.getElementById('initX').value = Math.round(p.initX);
    document.getElementById('initY').value = Math.round(p.initY);
    document.getElementById('initDir').value = Math.round(p.initDir * 180 / Math.PI);
    document.getElementById('avoidProxR').value = p.avoidProx.r;
    document.getElementById('avoidProxG').value = p.avoidProx.g;
    document.getElementById('destProxR').value = p.destProx.r;
    document.getElementById('destProxG').value = p.destProx.g;
    document.getElementById('destDirR').value = Math.round(p.destDir.r * 180 / Math.PI);
    document.getElementById('destDirG').value = p.destDir.g;
    document.getElementById('destX').value = Math.round(p.destX);
    document.getElementById('destY').value = Math.round(p.destY);
    document.getElementById('seekProxR').value = p.seekProx.r;
    document.getElementById('seekProxG').value = p.seekProx.g;
    document.getElementById('seekDirR').value = Math.round(p.seekDir.r * 180 / Math.PI);
    document.getElementById('seekDirG').value = p.seekDir.g;
    document.getElementById('seekPerNum').value = p.seekPerNum;
    document.getElementById('seekType').value = p.seekType;
    document.getElementById('status').value = p.status;
  }

  document.getElementById('prev-person').addEventListener('click', () => {
    editingPersonIndex = Math.max(0, editingPersonIndex - 1);
    loadPersonParams(editingPersonIndex);
  });

  document.getElementById('next-person').addEventListener('click', () => {
    editingPersonIndex = Math.min(persons.length - 1, editingPersonIndex + 1);
    loadPersonParams(editingPersonIndex);
  });

  document.getElementById('apply-params').addEventListener('click', () => {
    if (editingPersonIndex >= persons.length) return;

    const p = persons[editingPersonIndex];
    p.initX = Number(document.getElementById('initX').value);
    p.initY = Number(document.getElementById('initY').value);
    p.initDir = Number(document.getElementById('initDir').value) * Math.PI / 180;
    p.avoidProx.r = Number(document.getElementById('avoidProxR').value);
    p.avoidProx.g = Number(document.getElementById('avoidProxG').value);
    p.destProx.r = Number(document.getElementById('destProxR').value);
    p.destProx.g = Number(document.getElementById('destProxG').value);
    p.destDir.r = Number(document.getElementById('destDirR').value) * Math.PI / 180;
    p.destDir.g = Number(document.getElementById('destDirG').value);
    p.destX = Number(document.getElementById('destX').value);
    p.destY = Number(document.getElementById('destY').value);
    p.seekProx.r = Number(document.getElementById('seekProxR').value);
    p.seekProx.g = Number(document.getElementById('seekProxG').value);
    p.seekDir.r = Number(document.getElementById('seekDirR').value) * Math.PI / 180;
    p.seekDir.g = Number(document.getElementById('seekDirG').value);
    p.seekPerNum = Number(document.getElementById('seekPerNum').value);
    p.seekType = Number(document.getElementById('seekType').value);
    p.status = Number(document.getElementById('status').value);

    modal.style.display = 'none';
    initRun();
  });

  // Initialize with single scenario
  loadScenario('single');

}());
