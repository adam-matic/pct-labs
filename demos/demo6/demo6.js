/**
 * E. Coli Random Walk Reorganization Demo
 * Based on LCSIII Demo 7-1 by William T. Powers and Bruce B. Abbott
 *
 * JavaScript port for PCT Labs
 * Copyright (c) 2025
 * License: MIT
 */

(function Ecoli() {
  "use strict";

  // ===== CANVAS AND RENDERING =====
  var canvas, ctx;
  var canvasWidth, canvasHeight;

  // ===== E. COLI STATE =====
  var ecoliX, ecoliY;           // Current position
  var theta;                     // Direction angle (radians)
  var speed = 2;                 // Movement speed (pixels per frame)

  // ===== GOAL STATE =====
  var goalX, goalY;              // Goal circle center
  var goalRadius;                // Goal circle radius

  // ===== SIMULATION STATE =====
  var running = true;            // Animation running
  var tumbling = false;          // Currently animating a tumble
  var tumbleCount = 0;           // Frame counter for tumble animation
  var tumbleAnimFrames = 12;     // Duration of tumble animation (~200ms at 60fps)

  // ===== REORGANIZATION STATE =====
  var mode = "manual";           // "manual", "auto", "evolution"
  var distance = 0;              // Current distance to goal
  var lastDistance = 0;          // Previous distance (for detecting better/worse)
  var timeCounter = 0;           // Frame counter for auto mode checks
  var checkInterval = 5;         // Check distance every N frames in auto mode

  // ===== STATISTICS =====
  var numTumbles = 0;            // Tumbles in current attempt
  var totalTumbles = 0;          // Cumulative tumbles across all attempts
  var totalHits = 0;             // Number of successful hits

  // ===== VISUAL TRAIL =====
  var trail = [];                // Array of {x, y, alpha} trail points
  var maxTrailLength = 150;      // Maximum trail points

  // ===== DOM REFERENCES =====
  var tumbleBtn, pauseBtn, resetBtn;
  var tumblesStat, hitsStat, currentTumblesStat;
  var modeRadios;

  // ===== INITIALIZATION =====
  function init() {
    // Get canvas and context
    canvas = document.getElementById('ecoli-canvas');
    ctx = canvas.getContext('2d');

    // Setup canvas size
    setupCanvas();

    // Get DOM references
    tumbleBtn = document.getElementById('tumble-btn');
    pauseBtn = document.getElementById('pause-btn');
    resetBtn = document.getElementById('reset-btn');
    tumblesStat = document.getElementById('tumbles-stat');
    hitsStat = document.getElementById('hits-stat');
    currentTumblesStat = document.getElementById('current-tumbles');
    modeRadios = document.querySelectorAll('input[name="mode"]');

    // Setup event listeners
    setupControls();

    // Initialize simulation
    resetSimulation();

    // Start animation loop
    requestAnimationFrame(animate);

    // Handle window resize
    window.addEventListener('resize', handleResize);
  }

  function setupCanvas() {
    // Make canvas responsive - fill container width, maintain square aspect
    var container = canvas.parentElement;
    var containerWidth = container.clientWidth;
    var size = Math.min(containerWidth, 600); // Max 600px for desktop

    canvas.width = size;
    canvas.height = size;
    canvasWidth = size;
    canvasHeight = size;

    // High DPI support
    var dpr = window.devicePixelRatio || 1;
    if (dpr > 1) {
      canvas.style.width = size + 'px';
      canvas.style.height = size + 'px';
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      ctx.scale(dpr, dpr);
    }
  }

  function setupControls() {
    // Tumble button
    tumbleBtn.addEventListener('click', onTumbleClick);

    // Keyboard support (space bar)
    document.addEventListener('keydown', function(e) {
      if (e.code === 'Space' && mode === 'manual' && !tumbling && running) {
        e.preventDefault();
        onTumbleClick();
      }
    });

    // Mode selection
    modeRadios.forEach(function(radio) {
      radio.addEventListener('change', function() {
        if (this.checked) {
          onModeChange(this.value);
        }
      });
    });

    // Pause button
    pauseBtn.addEventListener('click', function() {
      running = !running;
      pauseBtn.textContent = running ? '⏸ Pause' : '▶ Resume';
    });

    // Reset stats button
    resetBtn.addEventListener('click', function() {
      totalTumbles = 0;
      totalHits = 0;
      numTumbles = 0;
      updateStats();
      resetSimulation();
    });
  }

  function handleResize() {
    var oldWidth = canvasWidth;
    var oldHeight = canvasHeight;

    setupCanvas();

    // Scale positions to new canvas size
    var scaleX = canvasWidth / oldWidth;
    var scaleY = canvasHeight / oldHeight;

    ecoliX *= scaleX;
    ecoliY *= scaleY;
    goalX = canvasWidth / 2;
    goalY = canvasHeight / 2;
    goalRadius = canvasHeight / 40;

    // Scale trail
    trail.forEach(function(point) {
      point.x *= scaleX;
      point.y *= scaleY;
    });
  }

  function resetSimulation() {
    // Random starting position
    ecoliX = Math.random() * canvasWidth;
    ecoliY = Math.random() * canvasHeight;

    // Random starting direction
    theta = Math.random() * 2 * Math.PI;

    // Reset goal to center
    goalX = canvasWidth / 2;
    goalY = canvasHeight / 2;
    goalRadius = canvasHeight / 40;

    // Clear trail
    trail = [];

    // Reset tumble count for this attempt
    numTumbles = 0;

    // Calculate initial distance
    distance = calculateDistance();
    lastDistance = distance;
    timeCounter = checkInterval;

    updateStats();
  }

  // ===== CORE SIMULATION LOGIC =====
  function animate() {
    if (running) {
      if (tumbling) {
        animateTumble();
      } else {
        iterate();
      }
    }

    render();
    requestAnimationFrame(animate);
  }

  function iterate() {
    // Add current position to trail
    trail.push({
      x: ecoliX,
      y: ecoliY,
      alpha: 1.0
    });

    // Limit trail length
    if (trail.length > maxTrailLength) {
      trail.shift();
    }

    // Calculate current distance to goal
    distance = calculateDistance();

    // Mode-specific behavior
    switch (mode) {
      case 'manual':
        // User controls tumbling with button
        break;

      case 'auto':
        // E. coli automatic reorganization
        timeCounter--;
        if (timeCounter <= 0) {
          timeCounter = checkInterval;

          // If getting worse (farther from goal), tumble
          if (distance > lastDistance) {
            initiateTumble();
          }

          lastDistance = distance;
        }
        break;

      case 'evolution':
        // Pure random jumps (no directional swimming)
        ecoliX = Math.random() * canvasWidth;
        ecoliY = Math.random() * canvasHeight;
        numTumbles++;
        currentTumblesStat.textContent = numTumbles;
        break;
    }

    // Move forward (except in evolution mode)
    if (mode !== 'evolution') {
      ecoliX += speed * Math.cos(theta);
      ecoliY += speed * Math.sin(theta);

      // Wrap around edges (toroidal topology)
      if (ecoliX < 0) {
        ecoliX = canvasWidth;
      } else if (ecoliX > canvasWidth) {
        ecoliX = 0;
      }

      if (ecoliY < 0) {
        ecoliY = canvasHeight;
      } else if (ecoliY > canvasHeight) {
        ecoliY = 0;
      }
    }

    // Check if hit goal
    if (distance <= goalRadius) {
      onHitGoal();
    }
  }

  function initiateTumble() {
    tumbling = true;
    tumbleCount = 0;
    numTumbles++;
    currentTumblesStat.textContent = numTumbles;
  }

  function animateTumble() {
    tumbleCount++;

    if (tumbleCount >= tumbleAnimFrames) {
      // Tumble complete - set new random direction
      theta = Math.random() * 2 * Math.PI;
      tumbling = false;
      tumbleCount = 0;
    }
  }

  function calculateDistance() {
    var dx = ecoliX - goalX;
    var dy = ecoliY - goalY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function onHitGoal() {
    // Update statistics
    totalHits++;
    totalTumbles += numTumbles;
    updateStats();

    // Brief pause then reset
    running = false;

    // Flash effect
    showSuccessEffect();

    setTimeout(function() {
      resetSimulation();
      running = true;
      pauseBtn.textContent = '⏸ Pause';
    }, 500);
  }

  function showSuccessEffect() {
    // Draw success flash (handled in render with a flag)
    var originalRadius = goalRadius;
    var flashFrames = 30;
    var frame = 0;

    function flashAnimate() {
      if (frame < flashFrames) {
        goalRadius = originalRadius + Math.sin(frame / flashFrames * Math.PI) * 10;
        frame++;
        requestAnimationFrame(flashAnimate);
      } else {
        goalRadius = originalRadius;
      }
    }

    flashAnimate();
  }

  // ===== RENDERING =====
  function render() {
    // Clear canvas
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Draw fading trail
    trail.forEach(function(point, i) {
      var alpha = point.alpha * (i / trail.length) * 0.5; // Fade based on position in trail
      ctx.fillStyle = 'rgba(255, 100, 100, ' + alpha + ')';
      ctx.fillRect(point.x - 1, point.y - 1, 2, 2);

      // Fade over time
      point.alpha *= 0.98;
    });

    // Draw goal circle
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(goalX, goalY, goalRadius, 0, 2 * Math.PI);
    ctx.stroke();

    // Draw center dot for goal
    ctx.fillStyle = '#cccccc';
    ctx.beginPath();
    ctx.arc(goalX, goalY, 3, 0, 2 * Math.PI);
    ctx.fill();

    // Draw E. coli (red line or dot)
    if (tumbling) {
      // Spinning line during tumble animation
      var angle = (tumbleCount / tumbleAnimFrames) * 4 * Math.PI; // Two full rotations
      drawEcoliLine(angle);
    } else {
      // Normal line pointing in direction of movement
      drawEcoliLine(theta);
    }
  }

  function drawEcoliLine(angle) {
    var length = 10;
    var dx = length * Math.cos(angle);
    var dy = length * Math.sin(angle);

    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ecoliX - dx, ecoliY - dy);
    ctx.lineTo(ecoliX + dx, ecoliY + dy);
    ctx.stroke();

    // Draw center dot
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(ecoliX, ecoliY, 2, 0, 2 * Math.PI);
    ctx.fill();
  }

  // ===== EVENT HANDLERS =====
  function onTumbleClick() {
    if (mode === 'manual' && !tumbling && running) {
      initiateTumble();
    }
  }

  function onModeChange(newMode) {
    mode = newMode;

    // Reset statistics
    totalTumbles = 0;
    totalHits = 0;
    numTumbles = 0;
    updateStats();

    // Reset simulation
    resetSimulation();

    // Show/hide tumble button
    tumbleBtn.style.display = (mode === 'manual') ? 'block' : 'none';

    // Adjust speed for evolution mode
    if (mode === 'evolution') {
      speed = 5; // Faster for evolution mode
    } else {
      speed = 2; // Normal speed
    }
  }

  function updateStats() {
    var avgTumbles = totalHits > 0 ? (totalTumbles / totalHits).toFixed(2) : '0.00';
    tumblesStat.textContent = avgTumbles;
    hitsStat.textContent = totalHits;
    currentTumblesStat.textContent = numTumbles;
  }

  // ===== START WHEN DOM READY =====
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

}());
