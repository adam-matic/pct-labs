/**
 * ThreeSys - Three-Dimensional Reorganization Demonstration
 * Port of LCSIII Demo 7-2 (ThreeSys.exe) by W.T. Powers and B.B. Abbott
 *
 * This demonstrates E. coli reorganization applied to three control systems
 * controlling perceptions through randomly weighted input and output functions.
 * The output weights start at zero and reorganize to achieve control.
 *
 * @author Claude Code (ported from Delphi)
 * @license MIT
 */

(function ThreeSysDemo() {
  "use strict";

  // ===== CONSTANTS =====
  const LAST_CS = 2;  // 0, 1, 2 = three control systems
  const LAST_EV = 2;  // 0, 1, 2 = three environmental variables
  const CUBE_SIZE = 225;
  const TWO_PI = 2 * Math.PI;
  const REORG_GAIN = 2e-6;

  // ===== CANVAS SETUP =====
  const canvas3D = document.getElementById('three-d-canvas');
  const ctx3D = canvas3D.getContext('2d');
  const canvasPlot = document.getElementById('error-plot-canvas');
  const ctxPlot = canvasPlot.getContext('2d');

  // Set canvas resolution for crisp rendering
  function setCanvasSize() {
    // 3D Canvas (square)
    const size3D = canvas3D.clientWidth;
    canvas3D.width = size3D;
    canvas3D.height = size3D;

    // Plot Canvas
    canvasPlot.width = canvasPlot.clientWidth;
    canvasPlot.height = canvasPlot.clientHeight;
  }
  setCanvasSize();
  window.addEventListener('resize', setCanvasSize);

  // ===== STATE VARIABLES =====

  // Control Systems (3 systems)
  const CS = [];
  for (let i = 0; i <= LAST_CS; i++) {
    CS.push({
      p: 0,      // perception
      r: 0,      // reference signal
      e: 0,      // error
      Qo: 0,     // output quantity
      g: 600,    // gain
      Ks: 0.1,   // slowing factor
      Wi: [0, 0, 0],  // input weights (3 per system)
      Wo: [0, 0, 0]   // output weights (3 per system)
    });
  }

  // Environmental variables (3 variables)
  const EV = [0, 0, 0];

  // Correction matrix (reorganization "swimming direction")
  const Correction = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0]
  ];

  // Rotation angles (in radians)
  let Ctheta = 0, Stheta = 0;  // X-axis rotation
  let Cphi = 0, Sphi = 0;      // Y-axis rotation
  let Crho = 0, Srho = 0;      // Z-axis rotation

  // View parameters
  let distance = 1000;
  let hCenter = 0, vCenter = 0;

  // Animation state
  let angle = 0;
  let iters = 0;
  let reorgs = 0;
  let cycleDone = false;
  let reorgOK = false;
  let wasReorg = false;
  let paused = false;
  let fast = false;
  let globalReorg = false;
  let showInputWeights = true;

  // Error tracking
  let globalErSq = 0;
  let totalErSq = 0;
  const localErSq = [0, 0, 0];
  const lastErr = [0, 0, 0];

  // Determinant range
  let minDet = 0.5;

  // Time step
  const dt = 1 / 600;

  // Pattern mode
  let patternMode = 'lissajous';

  // Plot state
  let plotX = 0;

  // ===== 3D ROTATION & PROJECTION =====

  /**
   * Calculate 3D point rotated and projected to 2D
   * @param {number} x - X coordinate in 3D space
   * @param {number} y - Y coordinate in 3D space
   * @param {number} z - Z coordinate in 3D space
   * @param {number} dist - Viewing distance
   * @returns {object} {x2d, y2d} - 2D screen coordinates
   */
  function calc3D(x, y, z, dist) {
    // Rotate around X axis
    let yp = Ctheta * y + Stheta * z;
    let zp = -Stheta * y + Ctheta * z;

    // Rotate around Z axis
    let xp = Crho * x + Srho * yp;
    yp = -Srho * x + Crho * yp;

    // Rotate around Y axis
    const temp = xp;
    xp = Cphi * xp + Sphi * zp;
    zp = -Sphi * temp + Cphi * zp;

    // Perspective projection
    let x2d, y2d;
    if (zp !== -dist) {
      x2d = hCenter + Math.round(xp * dist / (dist + zp)) / 2;
      y2d = vCenter - Math.round(yp * dist / (dist + zp)) / 2;
    } else {
      x2d = 0;
      y2d = 0;
    }

    return { x2d, y2d };
  }

  /**
   * Plot a 3D point on the canvas
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @param {number} z - Z coordinate
   * @param {string} color - Dot color
   */
  function plot3D(x, y, z, color) {
    const { x2d, y2d } = calc3D(x, y, z, distance);

    if (x2d >= 0 && x2d < canvas3D.width && y2d >= 0 && y2d < canvas3D.height) {
      ctx3D.fillStyle = color;
      ctx3D.beginPath();
      ctx3D.arc(x2d, y2d, 2, 0, TWO_PI);
      ctx3D.fill();
    }
  }

  /**
   * Draw the 3D cube wireframe
   */
  function drawCube() {
    ctx3D.strokeStyle = '#000000';
    ctx3D.lineWidth = 2;

    const s = CUBE_SIZE;

    // Front face
    let p1 = calc3D(-s, s, -s, distance);
    ctx3D.beginPath();
    ctx3D.moveTo(p1.x2d, p1.y2d);
    p1 = calc3D(s, s, -s, distance);
    ctx3D.lineTo(p1.x2d, p1.y2d);
    p1 = calc3D(s, -s, -s, distance);
    ctx3D.lineTo(p1.x2d, p1.y2d);
    p1 = calc3D(-s, -s, -s, distance);
    ctx3D.lineTo(p1.x2d, p1.y2d);
    p1 = calc3D(-s, s, -s, distance);
    ctx3D.lineTo(p1.x2d, p1.y2d);
    ctx3D.stroke();

    // Back face
    p1 = calc3D(-s, s, s, distance);
    ctx3D.beginPath();
    ctx3D.moveTo(p1.x2d, p1.y2d);
    p1 = calc3D(s, s, s, distance);
    ctx3D.lineTo(p1.x2d, p1.y2d);
    p1 = calc3D(s, -s, s, distance);
    ctx3D.lineTo(p1.x2d, p1.y2d);
    p1 = calc3D(-s, -s, s, distance);
    ctx3D.lineTo(p1.x2d, p1.y2d);
    p1 = calc3D(-s, s, s, distance);
    ctx3D.lineTo(p1.x2d, p1.y2d);
    ctx3D.stroke();

    // Connecting edges
    ctx3D.beginPath();
    p1 = calc3D(-s, -s, s, distance);
    ctx3D.moveTo(p1.x2d, p1.y2d);
    p1 = calc3D(-s, -s, -s, distance);
    ctx3D.lineTo(p1.x2d, p1.y2d);
    ctx3D.stroke();

    ctx3D.beginPath();
    p1 = calc3D(s, -s, -s, distance);
    ctx3D.moveTo(p1.x2d, p1.y2d);
    p1 = calc3D(s, -s, s, distance);
    ctx3D.lineTo(p1.x2d, p1.y2d);
    ctx3D.stroke();

    ctx3D.beginPath();
    p1 = calc3D(-s, s, -s, distance);
    ctx3D.moveTo(p1.x2d, p1.y2d);
    p1 = calc3D(-s, s, s, distance);
    ctx3D.lineTo(p1.x2d, p1.y2d);
    ctx3D.stroke();

    ctx3D.beginPath();
    p1 = calc3D(s, s, -s, distance);
    ctx3D.moveTo(p1.x2d, p1.y2d);
    p1 = calc3D(s, s, s, distance);
    ctx3D.lineTo(p1.x2d, p1.y2d);
    ctx3D.stroke();
  }

  // ===== WEIGHT INITIALIZATION =====

  /**
   * Calculate determinant of 3x3 input weight matrix
   * @returns {number} Determinant value
   */
  function detWi() {
    let s = 0;
    s += CS[0].Wi[0] * (CS[1].Wi[1] * CS[2].Wi[2] - CS[1].Wi[2] * CS[2].Wi[1]);
    s -= CS[0].Wi[1] * (CS[1].Wi[0] * CS[2].Wi[2] - CS[2].Wi[0] * CS[1].Wi[2]);
    s += CS[0].Wi[2] * (CS[1].Wi[0] * CS[2].Wi[1] - CS[2].Wi[0] * CS[1].Wi[1]);
    return s;
  }

  /**
   * Initialize input weights to random normalized values
   * Repeats until determinant is in desired range
   */
  function initWi() {
    let det;
    do {
      // Generate random weights for each system
      for (let i = 0; i <= LAST_CS; i++) {
        let sum = 0;
        for (let j = 0; j <= LAST_EV; j++) {
          CS[i].Wi[j] = 2.0 * (Math.random() - 0.5);
          sum += CS[i].Wi[j] * CS[i].Wi[j];
        }
        // Normalize to unit vector
        sum = Math.sqrt(sum);
        for (let j = 0; j <= LAST_EV; j++) {
          CS[i].Wi[j] /= sum;
        }
      }
      det = detWi();
    } while (det < minDet || det >= (minDet + 0.09));
  }

  /**
   * Initialize output weights to zero
   */
  function initWo() {
    for (let i = 0; i <= LAST_CS; i++) {
      for (let j = 0; j <= LAST_EV; j++) {
        CS[i].Wo[j] = 0;
      }
    }
  }

  /**
   * Initialize correction matrix to random values
   */
  function initCorrection() {
    for (let i = 0; i <= LAST_CS; i++) {
      for (let j = 0; j <= LAST_EV; j++) {
        Correction[i][j] = 2.0 * (Math.random() - 0.5);
      }
    }
  }

  // ===== REFERENCE SIGNAL PATTERNS =====

  /**
   * Lissajous pattern: smooth 3D curve
   */
  function lissajous() {
    CS[0].r = 125.0 * Math.sin(2 * angle);
    CS[1].r = 125.0 * Math.sin(angle);
    CS[2].r = 125.0 * Math.cos(angle);
    angle += TWO_PI * dt;
    cycleDone = angle >= TWO_PI * (1.0 - dt);
  }

  /**
   * Cross axis pattern: test each dimension separately
   */
  function crossAxis() {
    if (angle < TWO_PI * (1.0 - dt)) {
      CS[0].r = 125.0 * Math.sin(angle);
      CS[1].r = 0;
      CS[2].r = 0;
    } else if (angle < 4.0 * Math.PI * (1 - dt)) {
      CS[0].r = 0;
      CS[1].r = 125.0 * Math.sin(angle);
      CS[2].r = 0;
    } else {
      CS[0].r = 0;
      CS[1].r = 0;
      CS[2].r = 125.0 * Math.sin(angle);
    }
    angle += TWO_PI * dt;
    cycleDone = angle >= 6 * Math.PI * (1.0 - dt);
  }

  /**
   * Manual control via sliders
   */
  function manualControl() {
    CS[0].r = parseFloat(document.getElementById('ref-x').value);
    CS[1].r = parseFloat(document.getElementById('ref-y').value);
    CS[2].r = parseFloat(document.getElementById('ref-z').value);
    angle += TWO_PI * dt;
    cycleDone = angle >= TWO_PI * (1.0 - dt);
  }

  // ===== CONTROL LOOP =====

  /**
   * Execute one iteration of the control loop
   */
  function control() {
    // FIRST: Add corrections to all output weights
    let maxErSq = totalErSq > 20 ? 20 : totalErSq;

    for (let i = 0; i <= LAST_CS; i++) {
      for (let j = 0; j <= LAST_EV; j++) {
        CS[i].Wo[j] += Correction[i][j] * maxErSq * REORG_GAIN;
      }
    }

    // SECOND: Compute each control system's perception, error, and output
    for (let i = 0; i <= LAST_CS; i++) {
      // Perception = weighted sum of environmental variables
      CS[i].p = 0;
      for (let j = 0; j <= LAST_EV; j++) {
        CS[i].p += CS[i].Wi[j] * EV[j];
      }

      // Error = reference - perception
      CS[i].e = CS[i].r - CS[i].p;

      // Output with slowing integration
      CS[i].Qo += CS[i].Ks * (CS[i].g * CS[i].e - CS[i].Qo) * dt;

      // Limit output to prevent overflows
      if (CS[i].Qo > 1000) CS[i].Qo = 1000;
      else if (CS[i].Qo < -1000) CS[i].Qo = -1000;
    }

    // THIRD: Compute value of each environmental variable
    for (let j = 0; j <= LAST_EV; j++) {
      EV[j] = 0;
      for (let i = 0; i <= LAST_CS; i++) {
        EV[j] += CS[i].Qo * CS[i].Wo[j];
      }
    }

    // Accumulate error squared
    for (let i = 0; i <= LAST_CS; i++) {
      globalErSq += CS[i].e * CS[i].e;
      localErSq[i] += CS[i].e * CS[i].e;
    }

    // Reorganize if cycle is complete
    if (reorgOK) {
      reorganize();
    }
  }

  // ===== REORGANIZATION (E. COLI ALGORITHM) =====

  /**
   * Execute reorganization - "tumble" if error is increasing
   */
  function reorganize() {
    totalErSq = globalErSq * dt;

    if (!globalReorg) {
      globalErSq = 0;
      for (let i = 0; i <= LAST_CS; i++) {
        globalErSq += localErSq[i];
      }
    }

    globalErSq = Math.sqrt(globalErSq * dt); // RMS error

    if (globalReorg) {
      // GLOBAL MODE: reorganize all output weights together
      if (globalErSq >= lastErr[0]) {
        // Tumble: randomize all correction values
        for (let i = 0; i <= LAST_CS; i++) {
          for (let j = 0; j <= LAST_EV; j++) {
            Correction[i][j] = 2.0 * (Math.random() - 0.5);
          }
        }
        wasReorg = true;
      }
      lastErr[0] = globalErSq;
    } else {
      // LOCAL MODE: reorganize each system independently
      for (let i = 0; i <= LAST_CS; i++) {
        if (localErSq[i] >= lastErr[i]) {
          // Tumble: randomize this system's correction values
          for (let j = 0; j <= LAST_EV; j++) {
            Correction[i][j] = 2.0 * (Math.random() - 0.5);
          }
          wasReorg = true;
        }
        lastErr[i] = localErSq[i];
      }
    }

    // Reset error accumulators
    globalErSq = 0;
    for (let i = 0; i <= LAST_CS; i++) {
      localErSq[i] = 0;
    }

    reorgOK = false;
  }

  // ===== ERROR PLOT =====

  /**
   * Draw logarithmic scale grid on error plot
   */
  function plotLogScale() {
    const width = canvasPlot.width;
    const height = canvasPlot.height;
    const k = (height - 40) / (20.0 * Math.log(1000));

    ctxPlot.strokeStyle = '#C0C0C0';
    ctxPlot.lineWidth = 1;
    ctxPlot.font = '12px Arial';
    ctxPlot.textAlign = 'right';
    ctxPlot.fillStyle = '#000000';

    // Title
    ctxPlot.textAlign = 'center';
    ctxPlot.fillText('Total RMS Error', width / 2, 15);

    // Grid lines and labels
    let scaleLabel = 1.0;
    for (let i = 1; i <= 30; i++) {
      let y;
      if (i === 1) y = 0;
      else if (i <= 9) y = Math.round(k * 20 * Math.log(i));
      else if (i <= 19) y = Math.round(k * 20 * Math.log(10 * (i - 9)));
      else if (i <= 29) y = Math.round(k * 20 * Math.log(100 * (i - 19)));
      else y = Math.round(k * 20 * Math.log(1000 * (i - 29)));

      const yPos = height - 20 - y;

      ctxPlot.beginPath();
      ctxPlot.moveTo(0, yPos);
      ctxPlot.lineTo(width - 40, yPos);
      ctxPlot.stroke();

      if (i === 1 || i % 10 === 0) {
        ctxPlot.textAlign = 'left';
        ctxPlot.fillText(scaleLabel.toFixed(1), width - 35, yPos + 4);
        scaleLabel *= 10.0;
      }
    }

    // Red tick label
    ctxPlot.fillStyle = '#FF0000';
    ctxPlot.textAlign = 'center';
    ctxPlot.font = '11px Arial';
    ctxPlot.fillText('Red ticks indicate reorganizations', width / 2, height - 5);
  }

  /**
   * Clear the error plot
   */
  function clearLogPlot() {
    plotX = 0;
    ctxPlot.fillStyle = '#FFFFFF';
    ctxPlot.fillRect(0, 0, canvasPlot.width, canvasPlot.height);
    plotLogScale();
  }

  /**
   * Plot one error point on the log scale
   */
  function showReorg() {
    const width = canvasPlot.width;
    const height = canvasPlot.height;
    const k = (height - 40) / (20 * Math.log(1000));

    let errVal = totalErSq < 0.001 ? 0.001 : totalErSq;
    const yy = height - 20 - Math.round(k * 20 * Math.log(Math.sqrt(errVal)));
    const xx = Math.floor(plotX / 3);

    // Plot error point
    ctxPlot.fillStyle = '#000000';
    ctxPlot.beginPath();
    ctxPlot.arc(xx, yy, 1, 0, TWO_PI);
    ctxPlot.fill();

    plotX++;

    // Wrap around if at edge
    if (xx > width - 40) {
      clearLogPlot();
    }

    // Show red tick if reorganization occurred
    if (wasReorg) {
      ctxPlot.strokeStyle = '#FF0000';
      ctxPlot.lineWidth = 1;
      ctxPlot.beginPath();
      ctxPlot.moveTo(xx, yy);
      ctxPlot.lineTo(xx, yy - 10);
      ctxPlot.stroke();
      reorgs++;
      wasReorg = false;
    }
  }

  // ===== DISPLAY UPDATES =====

  /**
   * Update weight matrix displays
   */
  function updateWeightsDisplay() {
    const det = detWi();
    document.getElementById('determinant-stat').textContent = det.toFixed(3);

    // Update weight tables
    for (let i = 0; i <= LAST_CS; i++) {
      for (let j = 0; j <= LAST_EV; j++) {
        // Input weights or correction matrix
        if (showInputWeights) {
          document.getElementById(`wi-${i}-${j}`).textContent = CS[i].Wi[j].toFixed(3);
        } else {
          document.getElementById(`wi-${i}-${j}`).textContent = Correction[i][j].toFixed(3);
        }

        // Output weights
        document.getElementById(`wo-${i}-${j}`).textContent = CS[i].Wo[j].toFixed(3);
      }
    }

    // Update title
    document.getElementById('weights-title').textContent =
      showInputWeights ? 'Input Weights' : 'Reorganization Direction';
  }

  /**
   * Update statistics display
   */
  function updateStats() {
    document.getElementById('rms-error-stat').textContent = Math.sqrt(totalErSq).toFixed(2);
    document.getElementById('iterations-stat').textContent = iters.toString();
    document.getElementById('reorgs-stat').textContent = reorgs.toString();
  }

  /**
   * Plot the three variable sets in 3D
   */
  function plotVariables() {
    // Reference signals (white)
    plot3D(CS[0].r, CS[1].r, CS[2].r, '#FFFFFF');

    // Perceptual signals (yellow)
    plot3D(CS[0].p, CS[1].p, CS[2].p, '#FFFF00');

    // Environmental variables (cyan/aqua)
    plot3D(EV[0], EV[1], EV[2], '#00FFFF');
  }

  // ===== ROTATION SETTERS =====

  function setCtheta(degrees) {
    const rad = degrees * Math.PI / 180;
    Ctheta = Math.cos(rad);
    Stheta = Math.sin(rad);
  }

  function setCphi(degrees) {
    const rad = degrees * Math.PI / 180;
    Cphi = Math.cos(rad);
    Sphi = Math.sin(rad);
  }

  function setCrho(degrees) {
    const rad = degrees * Math.PI / 180;
    Crho = Math.cos(rad);
    Srho = Math.sin(rad);
  }

  function resetView() {
    document.getElementById('rotate-x').value = 20;
    document.getElementById('rotate-y').value = 20;
    document.getElementById('rotate-z').value = 0;
    document.getElementById('view-dist').value = 1000;

    setCtheta(20);
    setCphi(20);
    setCrho(0);
    distance = 1000;

    updateSliderDisplays();
  }

  // ===== INITIALIZATION =====

  function init() {
    // Initialize weights
    initWi();
    initWo();
    initCorrection();

    // Reset state
    angle = 0;
    iters = 0;
    reorgs = 0;
    totalErSq = 1e6;
    globalErSq = 0;
    for (let i = 0; i <= LAST_CS; i++) {
      localErSq[i] = 0;
      lastErr[i] = 0;
      CS[i].Qo = 0;
    }

    // Reset view
    hCenter = canvas3D.width / 2;
    vCenter = canvas3D.height / 2;
    resetView();

    // Clear plots
    clearLogPlot();

    // Update displays
    updateWeightsDisplay();
    updateStats();
  }

  // ===== ANIMATION LOOP =====

  let lastTime = 0;
  function animate(currentTime) {
    if (!lastTime) lastTime = currentTime;
    const elapsed = currentTime - lastTime;

    if (!paused) {
      // Determine iterations per frame
      const iterations = fast ? 50 : 1;

      for (let i = 0; i < iterations; i++) {
        // Update reference signals based on pattern
        switch (patternMode) {
          case 'lissajous':
            lissajous();
            break;
          case 'axes':
            crossAxis();
            break;
          case 'manual':
            manualControl();
            break;
        }

        // Run control loop
        control();

        // Plot variables (only in slow mode or when cycle done)
        if (!fast || cycleDone) {
          plotVariables();
        }

        // When cycle is complete
        if (cycleDone) {
          angle = 0;
          reorgOK = true;
          iters++;

          // Update displays
          if (iters % 20 === 0 || !fast) {
            updateWeightsDisplay();
          }
          updateStats();
          showReorg();

          cycleDone = false;
        }
      }

      // Redraw 3D view every frame in slow mode, or every 10th iter in fast mode
      if (!fast || iters % 10 === 0) {
        ctx3D.fillStyle = '#808080';
        ctx3D.fillRect(0, 0, canvas3D.width, canvas3D.height);
        hCenter = canvas3D.width / 2;
        vCenter = canvas3D.height / 2;
        drawCube();
      }
    }

    requestAnimationFrame(animate);
  }

  // ===== UI EVENT HANDLERS =====

  // Speed controls
  document.querySelectorAll('input[name="speed"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      fast = e.target.value === 'fast';
      if (!fast) {
        angle = 6 * Math.PI; // Reset angle for smooth transition
        for (let i = 0; i <= LAST_CS; i++) {
          CS[i].Qo = 0;
        }
      }
    });
  });

  // Pattern controls
  document.querySelectorAll('input[name="pattern"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      patternMode = e.target.value;
      document.querySelector('.manual-sliders').style.display =
        patternMode === 'manual' ? 'block' : 'none';
    });
  });

  // Manual reference sliders
  ['ref-x', 'ref-y', 'ref-z'].forEach(id => {
    const slider = document.getElementById(id);
    const display = document.getElementById(id + '-val');
    slider.addEventListener('input', () => {
      display.textContent = slider.value;
    });
  });

  // Reorganization mode
  document.querySelectorAll('input[name="reorg-mode"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      globalReorg = e.target.value === 'global';
    });
  });

  // Weight display mode
  document.querySelectorAll('input[name="weight-display"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      showInputWeights = e.target.value === 'input';
      updateWeightsDisplay();
    });
  });

  // Determinant range slider
  const detSlider = document.getElementById('det-range');
  const detDisplay = document.getElementById('det-range-val');
  detSlider.addEventListener('input', () => {
    minDet = detSlider.value / 10.0;
    detDisplay.textContent = `${minDet.toFixed(2)} to ${(minDet + 0.09).toFixed(2)}`;
  });

  // View rotation controls
  const rotateX = document.getElementById('rotate-x');
  const rotateY = document.getElementById('rotate-y');
  const rotateZ = document.getElementById('rotate-z');
  const viewDist = document.getElementById('view-dist');

  function updateSliderDisplays() {
    document.getElementById('rotate-x-val').textContent = rotateX.value + '°';
    document.getElementById('rotate-y-val').textContent = rotateY.value + '°';
    document.getElementById('rotate-z-val').textContent = rotateZ.value + '°';
    document.getElementById('view-dist-val').textContent = viewDist.value;
  }

  rotateX.addEventListener('input', () => {
    setCtheta(parseFloat(rotateX.value));
    updateSliderDisplays();
  });

  rotateY.addEventListener('input', () => {
    setCphi(parseFloat(rotateY.value));
    updateSliderDisplays();
  });

  rotateZ.addEventListener('input', () => {
    setCrho(parseFloat(rotateZ.value));
    updateSliderDisplays();
  });

  viewDist.addEventListener('input', () => {
    distance = parseFloat(viewDist.value);
    updateSliderDisplays();
  });

  // Control buttons
  document.getElementById('pause-btn').addEventListener('click', () => {
    paused = !paused;
    document.getElementById('pause-btn').textContent = paused ? '▶ Resume' : '⏸ Pause';
  });

  document.getElementById('reset-view-btn').addEventListener('click', resetView);

  document.getElementById('new-weights-btn').addEventListener('click', () => {
    init();
  });

  // ===== START =====
  init();
  requestAnimationFrame(animate);

}());
