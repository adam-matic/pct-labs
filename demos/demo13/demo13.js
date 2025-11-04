/*
 * Demo 9-3: Inverted Pendulum
 * Demonstrates hierarchical control of an inverted pendulum balanced on a cart
 *
 * Original Delphi version by William T. Powers and Bruce B. Abbott
 * JavaScript port for PCT Labs
 *
 * License: MIT
 */

(function InvertedPendulum() {
  "use strict";

  // SVG setup
  var pendulumSvg = Snap("#pendulum-display");
  var graphSvg = Snap("#graph-display");

  var pendulumWidth = 800;
  var pendulumHeight = 400;
  var graphWidth = 800;
  var graphHeight = 200;

  // Scaling factors
  var xScaleFactor = 200.0;
  var yScaleFactor = 200.0;
  var hCenter = pendulumWidth / 2;
  var vCenter = (pendulumHeight / 2) + 30;
  var gHCenter = graphWidth / 2;
  var gVCenter = graphHeight / 2;

  // Physics constants
  var dt = 1e-4;          // Time increment per iteration (sec)
  var Ke = 1e7;           // Rod compression force (N/m)
  var L0 = 1.0;           // Rod length (meters)
  var G = 9.8;            // Gravity (m/s²)

  // State objects
  var Bob = {
    X: 0.0,
    Y: 0.0,
    Vx: 0.0,
    Vy: 0.0,
    Fx: 0.0,
    Fy: 0.0,
    Mass: 1.0
  };

  var Cart = {
    X: 0.0,
    Y: 0.0,
    Vx: 0.0,
    Vy: 0.0,
    Fx: 0.0,
    Fy: 0.0,
    Mass: 0.5
  };

  // Control systems
  var CartVel = { P: 0, R: 0, G: 100.0, E: 0, O: 0 };
  var CartPos = { P: 0, R: 0, G: 50.0, E: 0, O: 0 };
  var BobAccel = { P: 0, R: 0, G: 50.0, E: 0, O: 0 };
  var BobVel = { P: 0, R: 0, G: 0.5, E: 0, O: 0 };
  var BobPos = { P: 0, R: 0, G: 1.0, E: 0, O: 0 };

  // Simulation state
  var iters = 0;
  var control = true;
  var impulse = 0.0;
  var impulseTime = 0;
  var impulseLength = 1500;
  var mouseXRef = 0.0;
  var isDragging = false;

  // Graph state
  var graphX = 0;
  var graphData = {
    bobPos: [],
    cartPos: [],
    bobRef: []
  };

  // UI elements
  var resetBtn = document.getElementById('reset-btn');
  var controlBtn = document.getElementById('control-btn');
  var forceBtn = document.getElementById('force-btn');
  var impulseBtn = document.getElementById('impulse-btn');
  var impulseLengthInput = document.getElementById('impulse-length');

  // SVG elements
  var groundLine = pendulumSvg.line(0, vCenter + 7, pendulumWidth, vCenter + 7)
    .attr({ stroke: '#000', strokeWidth: 2 });

  var rod = pendulumSvg.line(hCenter, vCenter, hCenter, vCenter - L0 * yScaleFactor)
    .attr({ stroke: '#000', strokeWidth: 3 });

  var bob = pendulumSvg.circle(hCenter, vCenter - L0 * yScaleFactor, 10)
    .attr({ fill: '#333', stroke: '#000', strokeWidth: 2 });

  var cartBody = pendulumSvg.rect(hCenter - 30, vCenter - 15, 60, 15)
    .attr({ fill: '#666', stroke: '#000', strokeWidth: 2 });

  var leftWheel = pendulumSvg.circle(hCenter - 23, vCenter, 7)
    .attr({ fill: '#333', stroke: '#000', strokeWidth: 2 });

  var rightWheel = pendulumSvg.circle(hCenter + 23, vCenter, 7)
    .attr({ fill: '#333', stroke: '#000', strokeWidth: 2 });

  var refLine = pendulumSvg.line(hCenter, 25, hCenter, 35)
    .attr({ stroke: 'red', strokeWidth: 3, cursor: 'ew-resize' });

  var impulseArrow = null;

  // Graph axes
  graphSvg.line(0, gVCenter, graphWidth, gVCenter)
    .attr({ stroke: '#ccc', strokeWidth: 1 });
  graphSvg.line(gHCenter, 0, gHCenter, graphHeight)
    .attr({ stroke: '#ccc', strokeWidth: 1 });

  // Coordinate conversions
  function XtoScreenX(x) {
    return hCenter + x * xScaleFactor;
  }

  function YtoScreenY(y) {
    return vCenter - y * yScaleFactor;
  }

  function ScreenXtoX(screenX) {
    return (screenX - hCenter) / xScaleFactor;
  }

  // Initialize simulation
  function initPendulum() {
    dt = 1e-4;
    Ke = 1e7;
    L0 = 1.0;
    G = 9.8;
    iters = 0;
    control = true;

    Bob.Vx = 0.0;
    Bob.Vy = 0.0;
    Bob.X = L0 * Math.sin(0);
    Bob.Y = L0 * Math.cos(0);
    Bob.Mass = 1.0;

    Cart.Vx = 0.0;
    Cart.Vy = 0.0;
    Cart.X = 0.0;
    Cart.Y = 0.0;
    Cart.Mass = 0.5;
  }

  function initControlSystems() {
    CartVel.G = 100.0;
    CartVel.R = 0.0;
    CartVel.E = 0.0;
    CartVel.O = 0.0;

    CartPos.G = 50.0;
    CartPos.R = 0.0;
    CartPos.E = 0.0;
    CartPos.O = 0.0;

    BobAccel.G = 50.0;
    BobAccel.R = 0.0;
    BobAccel.E = 0.0;
    BobAccel.O = 0.0;

    BobVel.G = 0.5;
    BobVel.R = 0.0;
    BobVel.E = 0.0;
    BobVel.O = 0.0;

    BobPos.G = 1.0;
    BobPos.R = 0.0;
    BobPos.E = 0.0;
    BobPos.O = 0.0;
  }

  // Physics dynamics
  function dynamics() {
    var deltaX = Bob.X - Cart.X;
    var deltaY = Bob.Y - Cart.Y;
    var L = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    var F = (L0 - L) * Ke;

    // Forces on bob
    Bob.Fx = F * deltaX / L + impulse;
    Bob.Fy = F * deltaY / L - Bob.Mass * G;

    // Bob velocity and position
    Bob.Vx = Bob.Vx + Bob.Fx / Bob.Mass * dt;
    Bob.X = Bob.X + (Bob.Vx + 0.5 * Bob.Fx * dt / Bob.Mass) * dt;
    Bob.Vy = Bob.Vy + Bob.Fy / Bob.Mass * dt;
    Bob.Y = Bob.Y + (Bob.Vy + 0.5 * Bob.Fy * dt / Bob.Mass) * dt;

    // Forces on cart
    if (control) {
      Cart.Fx = -Bob.Fx + CartVel.O;
    } else {
      Cart.Fx = -Bob.Fx;
    }

    // Cart velocity and position
    Cart.Vx = Cart.Vx + Cart.Fx / Cart.Mass * dt;
    Cart.X = Cart.X + (Cart.Vx + 0.5 * Cart.Fx / Cart.Mass * dt) * dt;
  }

  // Hierarchical control systems
  function cartVelControl() {
    CartVel.P = Cart.Vx;
    CartVel.R = CartPos.O;
    CartVel.E = CartVel.R - CartVel.P;
    CartVel.O = CartVel.O + (100.0 * CartVel.E - CartVel.O) / 2.0;
  }

  function cartPosControl() {
    CartPos.P = Cart.X;
    CartPos.R = BobAccel.O;
    CartPos.E = CartPos.R - CartPos.P;
    CartPos.O = 50 * CartPos.E;
  }

  function bobAccelControl() {
    BobAccel.P = Bob.X - Cart.X;
    BobAccel.R = BobVel.O;
    BobAccel.E = BobAccel.R - BobAccel.P;
    BobAccel.O = -50 * BobAccel.E;
  }

  function bobVelControl() {
    BobVel.P = Bob.Vx;
    BobVel.R = BobPos.O;
    BobVel.E = BobVel.R - BobVel.P;
    BobVel.O = BobVel.O + 10.0 * (0.5 * BobVel.E - BobVel.O) * dt;

    // Limit output
    if (BobVel.O > 0.4) BobVel.O = 0.4;
    else if (BobVel.O < -0.4) BobVel.O = -0.4;
  }

  function bobPosControl() {
    BobPos.R = mouseXRef;
    BobPos.P = Bob.X;
    BobPos.E = BobPos.R - BobPos.P;
    BobPos.O = 2 * BobPos.E;
  }

  // Update visualization
  function updateDisplay() {
    var bobScreenX = XtoScreenX(Bob.X);
    var bobScreenY = YtoScreenY(Bob.Y);
    var cartScreenX = XtoScreenX(Cart.X);
    var cartScreenY = YtoScreenY(Cart.Y);

    // Update bob
    bob.attr({ cx: bobScreenX, cy: bobScreenY });

    // Update rod
    rod.attr({
      x1: cartScreenX,
      y1: cartScreenY,
      x2: bobScreenX,
      y2: bobScreenY
    });

    // Update cart
    cartBody.attr({ x: cartScreenX - 30, y: vCenter - 15 });
    leftWheel.attr({ cx: cartScreenX - 23, cy: vCenter });
    rightWheel.attr({ cx: cartScreenX + 23, cy: vCenter });

    // Update reference line
    var refScreenX = XtoScreenX(BobPos.R);
    refLine.attr({ x1: refScreenX, y1: 25, x2: refScreenX, y2: 35 });
  }

  // Update graph
  function updateGraph() {
    if (graphX >= graphWidth) {
      // Reset graph
      graphSvg.selectAll('line[data-type="plot"]').remove();
      graphX = 0;
      graphData.bobPos = [];
      graphData.cartPos = [];
      graphData.bobRef = [];
    }

    var bobY = gVCenter - 25.0 * Bob.X;
    var cartY = gVCenter - 25.0 * Cart.X;
    var refY = gVCenter - 25.0 * BobPos.R;

    // Draw connecting lines
    if (graphData.bobPos.length > 0) {
      var prevIdx = graphData.bobPos.length - 1;

      // Bob position (green)
      graphSvg.line(graphX, graphData.bobPos[prevIdx], graphX + 2, bobY)
        .attr({ stroke: 'green', strokeWidth: 2, 'data-type': 'plot' });

      // Cart position (blue)
      graphSvg.line(graphX, graphData.cartPos[prevIdx], graphX + 2, cartY)
        .attr({ stroke: 'blue', strokeWidth: 2, 'data-type': 'plot' });

      // Reference (red)
      graphSvg.line(graphX, graphData.bobRef[prevIdx], graphX + 2, refY)
        .attr({ stroke: 'red', strokeWidth: 2, 'data-type': 'plot' });
    }

    graphData.bobPos.push(bobY);
    graphData.cartPos.push(cartY);
    graphData.bobRef.push(refY);

    graphX += 2;
  }

  // Animation loop
  var running = false;
  var animationId = null;

  function animate() {
    if (!running) return;

    // Run physics iterations
    dynamics();

    if (control) {
      bobPosControl();
      bobVelControl();
      bobAccelControl();
      cartPosControl();
      cartVelControl();
    }

    // Update display every 300 iterations
    if (iters % 300 === 0) {
      updateDisplay();
      updateGraph();
    }

    // Handle impulse timing
    if (impulseTime > 0) {
      impulseTime--;

      if (impulseTime === 1) {
        impulse = 0.0;
        if (impulseArrow) {
          impulseArrow.remove();
          impulseArrow = null;
        }
      } else if (impulseTime === impulseLength - 1 && !impulseArrow) {
        var bobScreenX = XtoScreenX(Bob.X);
        var bobScreenY = YtoScreenY(Bob.Y);
        impulseArrow = pendulumSvg.line(bobScreenX - 50, bobScreenY, bobScreenX - 10, bobScreenY)
          .attr({ stroke: 'red', strokeWidth: 3, markerEnd: 'url(#arrowhead)' });
      }
    }

    iters++;
    animationId = lib.request_anim_frame(animate);
  }

  // Mouse interaction
  pendulumSvg.node.addEventListener('mousedown', function(e) {
    isDragging = true;
    updateMousePosition(e);
  });

  pendulumSvg.node.addEventListener('mousemove', function(e) {
    if (isDragging) {
      updateMousePosition(e);
    }
  });

  document.addEventListener('mouseup', function() {
    isDragging = false;
  });

  function updateMousePosition(e) {
    var rect = pendulumSvg.node.getBoundingClientRect();
    var x = e.clientX - rect.left;
    mouseXRef = ScreenXtoX(x);

    // Limit reference range
    if (mouseXRef > 3.5) mouseXRef = 3.5;
    if (mouseXRef < -3.5) mouseXRef = -3.5;
  }

  // Button handlers
  resetBtn.addEventListener('click', function() {
    running = false;
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }

    initPendulum();
    initControlSystems();
    mouseXRef = 0.0;
    impulse = 0.0;
    impulseTime = 0;

    // Clear graph
    graphSvg.selectAll('line[data-type="plot"]').remove();
    graphX = 0;
    graphData.bobPos = [];
    graphData.cartPos = [];
    graphData.bobRef = [];

    if (impulseArrow) {
      impulseArrow.remove();
      impulseArrow = null;
    }

    updateDisplay();

    controlBtn.textContent = 'Turn Control OFF';
    forceBtn.textContent = 'Turn Force ON';

    running = true;
    animate();
  });

  controlBtn.addEventListener('click', function() {
    control = !control;
    controlBtn.textContent = control ? 'Turn Control OFF' : 'Turn Control ON';
  });

  forceBtn.addEventListener('click', function() {
    if (impulse === 0.0) {
      impulse = 1.0;
      forceBtn.textContent = 'Turn Force OFF';
    } else {
      impulse = 0.0;
      forceBtn.textContent = 'Turn Force ON';
    }
  });

  impulseBtn.addEventListener('click', function() {
    if (impulse === 0.0) {  // Prevent if Force is ON
      impulse = 2.0;
      impulseTime = impulseLength;
    }
  });

  impulseLengthInput.addEventListener('input', function() {
    impulseLength = parseInt(this.value) || 1500;
  });

  // Add arrowhead marker for impulse arrow
  var defs = pendulumSvg.select('defs');
  if (!defs) {
    defs = pendulumSvg.el('defs');
    pendulumSvg.append(defs);
  }

  // Initialize and start
  initPendulum();
  initControlSystems();
  updateDisplay();

  running = true;
  animate();

}());
