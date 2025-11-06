// Interactive Node Diagram with Slider-Based Parameter Control
// MIT License

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

// Helper function to get colors based on dark mode
function getThemeColors() {
  var isDark = document.body.classList.contains('dark-mode');
  return {
    isDark: isDark,
    boxFill: isDark ? '#2d2d2d' : '#fff',
    boxText: isDark ? '#e0e0e0' : '#333',
    wireColor: isDark ? '#e0e0e0' : '#000',
    labelColor: isDark ? '#e0e0e0' : '#000'
  };
}

// Draw a wire line with arrow
function wire_line(snap_scr, opts) {
  var l,
    o = {};
  o.points = opts.points || [0, 0];
  var colors = getThemeColors();
  o.stroke = opts.stroke || colors.wireColor;
  o.fill = opts.fill || 'none';

  o.left = function (x, y) {
    return snap_scr.polyline(x + 10, y + 4, x, y, x + 10, y - 4);
  };
  o.up = function (x, y) {
    return snap_scr.polyline(x - 4, y + 10, x, y, x + 4, y + 10);
  };
  o.right = function (x, y) {
    return snap_scr.polyline(x - 10, y - 4, x, y, x - 10, y + 4);
  };
  o.down = function (x, y) {
    return snap_scr.polyline(x - 4, y - 10, x, y, x + 4, y - 10);
  };

  o.line = snap_scr.polyline(o.points).attr({
    stroke: o.stroke,
    fill: o.fill
  });

  l = o.points.length;
  if (opts.arrow !== undefined) o.arrow = o[opts.arrow](o.points[l - 2], o.points[l - 1]);
  return o;
}

// Add a wire label (short name like "p", "r", "qi", etc.)
function add_wire_label(snap_scr, x, y, text, color) {
  var colors = getThemeColors();
  return snap_scr.text(x, y, text).attr({
    'font-size': 16,
    'font-weight': 'bold',
    'fill': color || colors.labelColor,
    'text-anchor': 'middle'
  });
}

// ============================================================================
// PARAMETER PANEL MANAGEMENT
// ============================================================================

var currentFunctionBox = null;

function showParameterPanel(functionBox) {
  var panel = document.getElementById('parameter-panel');
  var title = document.getElementById('panel-title');
  var content = document.getElementById('panel-content');

  currentFunctionBox = functionBox;

  // Set title
  title.textContent = functionBox.name + ' Parameters';

  // Clear previous content
  content.innerHTML = '';

  // Create sliders for each parameter
  functionBox.parameters.forEach(function(param) {
    var controlDiv = document.createElement('div');
    controlDiv.className = 'parameter-control';

    var label = document.createElement('label');
    label.textContent = param.label;

    var slider = document.createElement('input');
    slider.type = 'range';
    slider.min = param.min;
    slider.max = param.max;
    slider.step = param.step || 0.01;
    slider.value = param.value;

    var valueDisplay = document.createElement('span');
    valueDisplay.className = 'parameter-value';
    valueDisplay.textContent = Number(param.value).toFixed(param.digits || 2);

    // Update value on slider change
    slider.oninput = function() {
      var newValue = Number(slider.value);
      param.obj[param.name] = newValue;
      param.value = newValue;
      valueDisplay.textContent = newValue.toFixed(param.digits || 2);

      // Call onchange callback if provided
      if (param.onchange) {
        param.onchange(newValue);
      }
    };

    controlDiv.appendChild(label);
    controlDiv.appendChild(slider);
    controlDiv.appendChild(valueDisplay);
    content.appendChild(controlDiv);
  });

  // Show panel
  panel.classList.remove('hidden');
}

function hideParameterPanel() {
  var panel = document.getElementById('parameter-panel');
  panel.classList.add('hidden');
  currentFunctionBox = null;
}

// ============================================================================
// FUNCTION BOX CREATION
// ============================================================================

function createFunctionBox(snap_scr, opts) {
  var colors = getThemeColors();

  var box = {
    x: opts.x || 0,
    y: opts.y || 0,
    width: opts.width || 120,
    height: opts.height || 60,
    name: opts.name || 'Function',
    parameters: opts.parameters || [],
    snap: snap_scr
  };

  // Create rectangle
  box.rect = snap_scr.rect(box.x, box.y, box.width, box.height, 8, 8).attr({
    fill: colors.boxFill,
    stroke: colors.wireColor,
    strokeWidth: 2,
    cursor: 'pointer'
  });

  // Create text label
  box.text = snap_scr.text(box.x + box.width / 2, box.y + box.height / 2 + 5, box.name).attr({
    'font-size': 16,
    'font-weight': 'bold',
    'fill': colors.boxText,
    'text-anchor': 'middle',
    'cursor': 'pointer'
  });

  // Create group
  box.group = snap_scr.group(box.rect, box.text).addClass('function-box');

  // Click handler
  box.group.click(function() {
    if (box.parameters.length > 0) {
      showParameterPanel(box);
    }
  });

  // Touch handler for mobile
  box.group.node.addEventListener('touchend', function(e) {
    e.preventDefault();
    if (box.parameters.length > 0) {
      showParameterPanel(box);
    }
  });

  return box;
}

// ============================================================================
// SIGNAL GENERATOR
// ============================================================================

function make_signal_generator() {
  var random = lib.make_disturbance(4, 30);
  var count = 0;
  var o = {
    a: 15,
    f: 0.01,
    val: 0,
    mode: 'constant',
    next: function () {}
  };

  o.set_constant = function () {
    o.mode = 'constant';
    o.next = function () {
      return o.val;
    };
  };

  o.set_random = function () {
    o.mode = 'random';
    o.next = function () {
      return random.next();
    };
  };

  o.set_sine = function () {
    o.mode = 'sine';
    count = 0;
    o.next = function () {
      count++;
      return o.a * Math.sin((1 / 60) * Math.PI * o.f * count);
    };
  };

  o.set_constant();
  return o;
}

// ============================================================================
// MAIN DEMO
// ============================================================================

(function Demo14() {
  var c = Snap("#diagram");
  var plotSvg = Snap("#plot");

  // System parameters
  var params = {
    Ko: 100,
    Delay: 0,
    S: 100,
    Ki: 1,
    Kf: 1
  };

  var rgen = make_signal_generator();
  var dgen = make_signal_generator();

  // Define box positions
  var boxes = {
    input: { x: 50, y: 50, w: 120, h: 60 },
    comparator: { x: 240, y: 80, w: 100, h: 40 },
    output: { x: 420, y: 50, w: 120, h: 60 },
    feedback: { x: 300, y: 200, w: 120, h: 50 }
  };

  // Create function boxes with parameters
  var inputBox = createFunctionBox(c, {
    x: boxes.input.x,
    y: boxes.input.y,
    width: boxes.input.w,
    height: boxes.input.h,
    name: 'Input',
    parameters: [
      {
        label: 'Delay (frames)',
        name: 'Delay',
        obj: params,
        value: params.Delay,
        min: 0,
        max: 60,
        step: 1,
        digits: 0
      },
      {
        label: 'Input Gain (Ki)',
        name: 'Ki',
        obj: params,
        value: params.Ki,
        min: 0,
        max: 3,
        step: 0.1,
        digits: 2
      }
    ]
  });

  var comparatorBox = createFunctionBox(c, {
    x: boxes.comparator.x,
    y: boxes.comparator.y,
    width: boxes.comparator.w,
    height: boxes.comparator.h,
    name: 'Comparator',
    parameters: []
  });

  var outputBox = createFunctionBox(c, {
    x: boxes.output.x,
    y: boxes.output.y,
    width: boxes.output.w,
    height: boxes.output.h,
    name: 'Output',
    parameters: [
      {
        label: 'Output Gain (Ko)',
        name: 'Ko',
        obj: params,
        value: params.Ko,
        min: 0,
        max: 300,
        step: 1,
        digits: 0
      },
      {
        label: 'Slowing Factor (S)',
        name: 'S',
        obj: params,
        value: params.S,
        min: 0.01,
        max: 200,
        step: 0.1,
        digits: 2
      }
    ]
  });

  var feedbackBox = createFunctionBox(c, {
    x: boxes.feedback.x,
    y: boxes.feedback.y,
    width: boxes.feedback.w,
    height: boxes.feedback.h,
    name: 'Feedback',
    parameters: [
      {
        label: 'Feedback Gain (Kf)',
        name: 'Kf',
        obj: params,
        value: params.Kf,
        min: -3,
        max: 3,
        step: 0.1,
        digits: 2
      }
    ]
  });

  // Draw wires with short labels
  // Reference signal
  wire_line(c, {
    points: [
      20, 80,
      boxes.comparator.x + boxes.comparator.w / 2, 80,
      boxes.comparator.x + boxes.comparator.w / 2, boxes.comparator.y
    ],
    arrow: 'down'
  });
  add_wire_label(c, 100, 75, 'r', 'darkred');

  // Perceptual signal
  wire_line(c, {
    points: [
      boxes.input.x + boxes.input.w / 2, boxes.input.y + boxes.input.h,
      boxes.input.x + boxes.input.w / 2, 140,
      boxes.comparator.x, boxes.comparator.y + boxes.comparator.h / 2
    ],
    arrow: 'right'
  });
  add_wire_label(c, boxes.input.x + boxes.input.w / 2 - 10, 135, 'p', 'darkblue');

  // Error signal
  wire_line(c, {
    points: [
      boxes.comparator.x + boxes.comparator.w, boxes.comparator.y + boxes.comparator.h / 2,
      boxes.output.x + boxes.output.w / 2, boxes.comparator.y + boxes.comparator.h / 2,
      boxes.output.x + boxes.output.w / 2, boxes.output.y
    ],
    arrow: 'down'
  });
  add_wire_label(c, boxes.output.x + boxes.output.w / 2 + 10, boxes.comparator.y + boxes.comparator.h / 2 - 5, 'e', 'orange');

  // Output quantity
  wire_line(c, {
    points: [
      boxes.output.x + boxes.output.w / 2, boxes.output.y + boxes.output.h,
      boxes.output.x + boxes.output.w / 2, 170,
      boxes.feedback.x + boxes.feedback.w, 170,
      boxes.feedback.x + boxes.feedback.w, boxes.feedback.y + boxes.feedback.h / 2
    ],
    arrow: 'left'
  });
  add_wire_label(c, boxes.output.x + boxes.output.w / 2 + 15, 165, 'qo', 'green');

  // Feedback quantity + disturbance = input quantity
  var sumX = boxes.input.x + boxes.input.w / 2;
  var sumY = 300;

  // Draw summing circle
  c.circle(sumX, sumY, 15).attr({
    fill: 'none',
    stroke: getThemeColors().wireColor,
    strokeWidth: 2
  });
  add_wire_label(c, sumX - 20, sumY - 5, '+', 'black');
  add_wire_label(c, sumX + 20, sumY - 5, '+', 'black');

  // Feedback to sum
  wire_line(c, {
    points: [
      boxes.feedback.x, boxes.feedback.y + boxes.feedback.h / 2,
      sumX - 15, boxes.feedback.y + boxes.feedback.h / 2,
      sumX - 15, sumY
    ],
    arrow: 'down'
  });
  add_wire_label(c, sumX - 30, boxes.feedback.y + boxes.feedback.h / 2 + 15, 'qf', 'darkgreen');

  // Disturbance to sum
  wire_line(c, {
    points: [
      20, sumY,
      sumX - 15, sumY
    ],
    arrow: 'right'
  });
  add_wire_label(c, 50, sumY - 10, 'd', 'red');

  // Sum to input
  wire_line(c, {
    points: [
      sumX, sumY - 15,
      sumX, boxes.input.y + boxes.input.h
    ],
    arrow: 'up'
  });
  add_wire_label(c, sumX + 15, sumY - 50, 'qi', 'black');

  // Add +/- signs to comparator
  c.text(boxes.comparator.x + boxes.comparator.w / 2 - 5, boxes.comparator.y - 10, '+').attr({
    'font-size': 16,
    'font-weight': 'bold'
  });
  c.text(boxes.comparator.x - 15, boxes.comparator.y + boxes.comparator.h / 2 + 5, '-').attr({
    'font-size': 16,
    'font-weight': 'bold'
  });

  // ============================================================================
  // SIMULATION AND PLOTTING
  // ============================================================================

  var signals = {
    p: [],
    r: [],
    e: [],
    qo: [],
    qi: [],
    d: []
  };

  var maxDataPoints = 600;

  // Simple plot function
  function drawPlot() {
    plotSvg.clear();

    var colors = getThemeColors();
    var margin = 40;
    var width = 600 - 2 * margin;
    var height = 200 - 2 * margin;

    // Draw axes
    plotSvg.line(margin, 100, 600 - margin, 100).attr({stroke: colors.wireColor, strokeWidth: 1});
    plotSvg.line(margin, margin, margin, 200 - margin).attr({stroke: colors.wireColor, strokeWidth: 1});

    // Plot each signal
    var signalConfigs = [
      {key: 'p', color: 'darkblue', name: 'p'},
      {key: 'r', color: 'darkred', name: 'r'},
      {key: 'e', color: 'orange', name: 'e'},
      {key: 'qo', color: 'green', name: 'qo'},
      {key: 'd', color: 'red', name: 'd'}
    ];

    signalConfigs.forEach(function(config) {
      var data = signals[config.key];
      if (data.length > 1) {
        var path = 'M';
        var scale = height / 40; // Scale for +/- 20 range

        data.forEach(function(val, i) {
          var x = margin + (i / maxDataPoints) * width;
          var y = 100 - val * scale;
          path += (i === 0 ? '' : 'L') + x + ',' + y;
        });

        plotSvg.path(path).attr({
          stroke: config.color,
          fill: 'none',
          strokeWidth: 2
        });
      }
    });

    // Add legend
    signalConfigs.forEach(function(config, i) {
      plotSvg.text(500, 20 + i * 20, config.name).attr({
        'font-size': 14,
        fill: config.color,
        'font-weight': 'bold'
      });
    });
  }

  // Simulation variables
  var qo = 0, qi = 0, qf = 0, r = 0, d = 0, p = 0, e = 0;
  var dt = 1 / 60;
  var delay_FIFO = [];

  function get_delayed(new_p, delay) {
    var out, del = Math.round(delay);
    delay_FIFO.push(new_p);
    out = delay_FIFO[0] || 0;
    while (delay_FIFO.length > del) {
      delay_FIFO.shift();
    }
    return out;
  }

  function constrain(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function step() {
    // Get inputs
    r = rgen.next();
    d = dgen.next();

    // Compute control loop
    qf = qo * params.Kf;
    qi = d + qf;
    p = get_delayed(params.Ki * qi, params.Delay);
    e = r - p;
    qo = qo + (params.Ko * e - qo) * (dt / params.S);

    // Constrain values
    var limit = 20;
    p = constrain(p, -limit, limit);
    e = constrain(e, -limit, limit);
    qf = constrain(qf, -limit, limit);
    qi = constrain(qi, -limit, limit);
    qo = constrain(qo, -limit, limit);

    // Store data
    signals.p.push(p);
    signals.r.push(r);
    signals.e.push(e);
    signals.qo.push(qo);
    signals.qi.push(qi);
    signals.d.push(d);

    // Limit data length
    if (signals.p.length > maxDataPoints) {
      signals.p.shift();
      signals.r.shift();
      signals.e.shift();
      signals.qo.shift();
      signals.qi.shift();
      signals.d.shift();
    }

    // Update plot every 3 frames for performance
    if (signals.p.length % 3 === 0) {
      drawPlot();
    }

    lib.request_anim_frame(step);
  }

  // Start simulation
  step();

  // Close panel button handler
  document.getElementById('close-panel').addEventListener('click', hideParameterPanel);
}());
