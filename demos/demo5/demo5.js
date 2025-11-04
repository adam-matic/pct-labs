// LiveThree Demo - Multidimensional Control
// Based on LiveThree.exe from LCSIII, 2009
// Original Delphi code by William T. Powers and Bruce B. Abbott
// JavaScript/SVG version, 2025

var Demo5 = (function () {
  "use strict";

  // ============================================================================
  // HELPER FUNCTIONS (from demo2.js)
  // ============================================================================

  // Get colors based on dark mode
  function getThemeColors() {
    var isDark = document.body.classList.contains('dark-mode');
    return {
      isDark: isDark,
      bgNormal: isDark ? '#1e3a5f' : '#e3f2fd',
      bgHover: isDark ? '#2a4a6f' : '#bbdefb',
      bgActive: isDark ? '#3a5a7f' : '#90caf9',
      textNormal: isDark ? '#e0e0e0' : '#000000',
      textColor: isDark ? '#e0e0e0' : 'black',
      boxFill: isDark ? '#2d2d2d' : '#fff',
      boxText: isDark ? '#e0e0e0' : '#333',
      lineFill: isDark ? '#555' : '#ddd'
    };
  }

  // Global arrays to track objects for dark mode updates
  var allParameters = [];

  // Update all parameter backgrounds when theme changes
  function updateAllParameterColors() {
    var colors = getThemeColors();
    allParameters.forEach(function(param) {
      if (param.bg) {
        param.bg.attr({fill: colors.bgNormal});
      }
    });
  }

  // Draggable number parameter
  function parameter(snap_scr, p) {
    p = p || {};
    p.obj = p.obj || {};
    p.name = p.name || 'nn';
    p.value = p.value || 0;
    p.prev_value = p.value;
    p.min = p.min || 0;
    p.max = p.max || 10;
    p.step = p.step || 0.1;
    p.x = p.x || 10;
    p.y = p.y || 10;
    p.fixed_digits = p.fixed_digits || 2;
    p["font-size"] = p["font-size"] || 16;
    p.onchange = p.onchange || function () {};

    function lim(num) {
      return num > p.max ? p.max :
        (num < p.min) ? p.min : num;
    }

    // Create text element
    p.number = snap_scr.text(p.x, p.y, p.value.toFixed(p.fixed_digits)).attr({
      'text-anchor': 'end',
      cursor: 'col-resize',
      'font-size': p["font-size"]
    });

    // Calculate background size
    function calcTextWidth(num) {
      var str = num.toFixed(p.fixed_digits);
      var numChars = str.length;
      return numChars * p["font-size"] * 0.6;
    }

    var minWidth = calcTextWidth(p.min);
    var maxWidth = calcTextWidth(p.max);
    var textWidth = Math.max(minWidth, maxWidth);
    var padding = 4;
    var bg_width = textWidth + (padding * 2);
    var bg_height = 20;

    var colors = getThemeColors();
    p.bg = snap_scr.rect(p.x - bg_width + 5, p.y - 14, bg_width, bg_height, 3).attr({
      fill: colors.bgNormal,
      stroke: 'none'
    });
    p.bg.insertBefore(p.number);

    // Hover feedback
    p.number.node.addEventListener('mouseenter', function() {
      var colors = getThemeColors();
      p.bg.attr({fill: colors.bgHover});
    });
    p.number.node.addEventListener('mouseleave', function() {
      var colors = getThemeColors();
      p.bg.attr({fill: colors.bgNormal});
    });

    function sq(x) {
      return Math.sign(x) * Math.floor(0.01 * x * x) * p.step;
    }

    function move(dx, dy) {
      p.number.attr('text', lim((Number(p.prev_value) + sq(dx))).toFixed(p.fixed_digits));
      p.value = Number(p.number.attr('text'));
      p.obj[p.name] = p.value;
      p.onchange();
    }

    function start_move(x, y, e) {
      if (e) e.stopPropagation();
      p.prev_value = p.value;
    }

    function end_move() {}

    p.number.drag(move, start_move, end_move);

    // Touch support
    var touchStartX, touchStartY;
    p.number.node.addEventListener('touchstart', function(e) {
      e.preventDefault();
      e.stopPropagation();
      var touch = e.touches[0];
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
      p.prev_value = p.value;
      var colors = getThemeColors();
      p.bg.attr({fill: colors.bgActive});
    });

    p.number.node.addEventListener('touchmove', function(e) {
      e.preventDefault();
      var touch = e.touches[0];
      var dx = touch.clientX - touchStartX;
      p.number.attr('text', lim((Number(p.prev_value) + sq(dx))).toFixed(p.fixed_digits));
      p.value = Number(p.number.attr('text'));
      p.obj[p.name] = p.value;
      p.onchange();
    });

    p.number.node.addEventListener('touchend', function(e) {
      e.preventDefault();
      var colors = getThemeColors();
      p.bg.attr({fill: colors.bgNormal});
    });

    allParameters.push(p);
    return p;
  }

  // Signal meter - shows name and value
  function signal_meter(snap_scr, opts) {
    var colors = getThemeColors();
    var s = {
      x: opts.x || 0,
      y: opts.y || 0,
      color: opts.color || colors.textColor,
      name: opts.name || "",
      value: opts.value || 0,
      show_plot: opts.show_plot || false,
      'font-size': opts['font-size'] || 12
    };

    var o = {
      'font-size': s['font-size'],
      'fill': (s.show_plot ? s.color : colors.textColor),
      'text-anchor': 'middle',
    };

    s.signal_name = snap_scr.group();
    s.name.forEach(function (line_text, i) {
      s.signal_name.add(snap_scr.text(s.x, s.y + 14 * i, line_text).attr(o));
    });

    s.signal_name.mouseover(function () {
      s.signal_name.attr('text-decoration', 'underline');
    });
    s.signal_name.mouseout(function () {
      s.signal_name.attr('text-decoration', 'none');
    });

    s.signal_name.click(function () {
      s.show_plot = !s.show_plot;
      var colors = getThemeColors();
      if (!s.show_plot) {
        s.name.forEach(function (line_text, i) {
          s.signal_name[i].attr('fill', colors.textColor);
        });
        s.number.attr('fill', colors.textColor);
      } else {
        s.name.forEach(function (line_text, i) {
          s.signal_name[i].attr('fill', s.color);
        });
        s.number.attr('fill', s.color);
      }
    });

    o["text-anchor"] = 'end';
    s.number = snap_scr.text(s.x + 20, s.y + 20, "0.0").attr(o);

    s.update = function (x) {
      s.number.attr('text', x.toFixed(1));
    };

    return s;
  }

  // Scrolling live plot
  function make_live_plot(snap) {
    var num_signals = 0,
      num_data = 0,
      lines = [],
      signals = {},
      yoffset = 175,
      xoffset = 40,
      max_data = 600;

    function add_signal(s, name, color) {
      num_signals += 1;
      signals[s] = [];
      lines[s] = snap.path("M40," + yoffset);
      lines[s].attr({
        'fill': 'none',
        'stroke': color,
        'stroke-width': 2
      });
    }

    function draw_axes() {
      var colors = getThemeColors();
      var axisColor = colors.isDark ? '#555' : '#ccc';
      snap.line(xoffset, yoffset, 640, yoffset).attr('stroke', axisColor);
      snap.line(xoffset, yoffset - 150, xoffset, yoffset + 150).attr('stroke', axisColor);

      snap.text(xoffset - 8, yoffset + 4, '0').attr({'font-size': 10, 'fill': colors.textColor, 'text-anchor': 'end'});
      snap.text(xoffset - 8, yoffset - 145, '10').attr({'font-size': 10, 'fill': colors.textColor, 'text-anchor': 'end'});
      snap.text(xoffset - 8, yoffset + 150, '-10').attr({'font-size': 10, 'fill': colors.textColor, 'text-anchor': 'end'});
    }

    function to_line(arr, ioff) {
      var i = 0,
        s = "",
        iscale = 1.0,
        scale = -15,
        l = arr.length;
      if (l === 0) return "M0,0";
      s = "M" + (ioff + i * iscale) + "," + (yoffset + (arr[i] || 0) * scale);
      for (i = 1; i < l; i += 1) {
        s += "L" + (ioff + i * iscale) + "," + (yoffset + arr[i] * scale);
      }
      return s;
    }

    function update(s, show_it) {
      var k;
      for (k in s) {
        signals[k].push(s[k]);
      }

      if (num_data >= max_data) {
        for (k in s) {
          signals[k].shift();
        }
      } else {
        num_data += 1;
      }

      for (k in signals) {
        if (show_it[k] && show_it[k].show_plot) {
          lines[k].attr("d", to_line(signals[k], 640 - (num_data * 1.0)));
        } else {
          lines[k].attr("d", "M0,0");
        }
      }
    }

    draw_axes();

    return {
      add_signal: add_signal,
      update: update
    };
  }

  // ============================================================================
  // MAIN DEMO CODE
  // ============================================================================

  var snap, plot;
  var running = false;

  // Control system data structures (3 systems: Yellow, Red, Green)
  var CSystems = [
    { R: 0, P: 0, E: 0, Qo: 0, D: 0, Wi: [0,0,0], Wo: [0,0,0], color: 'rgb(255,255,0)' },  // Yellow
    { R: 0, P: 0, E: 0, Qo: 0, D: 0, Wi: [0,0,0], Wo: [0,0,0], color: 'rgb(255,50,50)' },  // Red
    { R: 0, P: 0, E: 0, Qo: 0, D: 0, Wi: [0,0,0], Wo: [0,0,0], color: 'rgb(50,255,50)' }   // Green
  ];

  // Environmental variables
  var EV = [0, 0, 0];

  // Constants
  var dt = 1/60;  // 60Hz update
  var Ko = 40.0;  // Integral gain (from Main.pas line 510)

  // UI elements
  var refParams = [];
  var distParams = [];
  var signalMeters = {
    P: [], E: [], Qo: [], EV: []
  };
  var weightTexts = [];

  // Generate random normalized weight vectors
  function makeWeights() {
    for (var i = 0; i < 3; i++) {
      var sys = CSystems[i];

      // Generate random weights
      for (var j = 0; j < 3; j++) {
        sys.Wi[j] = 2 * (Math.random() - 0.5);
      }

      // Normalize to unit vector
      var sumSq = 0;
      for (var j = 0; j < 3; j++) {
        sumSq += sys.Wi[j] * sys.Wi[j];
      }
      sumSq = Math.sqrt(sumSq);

      for (var j = 0; j < 3; j++) {
        sys.Wi[j] = sys.Wi[j] / sumSq;
        sys.Wo[j] = sys.Wi[j];  // Output weights match input weights
      }
    }

    displayWeights();
  }

  // Display weight values (read-only)
  function displayWeights() {
    for (var i = 0; i < 3; i++) {
      var sys = CSystems[i];
      if (weightTexts[i]) {
        var wiStr = "Wi: [" + sys.Wi[0].toFixed(2) + ", " +
                     sys.Wi[1].toFixed(2) + ", " + sys.Wi[2].toFixed(2) + "]";
        var woStr = "Wo: [" + sys.Wo[0].toFixed(2) + ", " +
                     sys.Wo[1].toFixed(2) + ", " + sys.Wo[2].toFixed(2) + "]";
        weightTexts[i].wi.attr('text', wiStr);
        weightTexts[i].wo.attr('text', woStr);
      }
    }
  }

  // Run control systems (from Main.pas lines 498-522)
  function runControlSystems() {
    // Step 1: Compute perceptual signals, error signals, output signals
    for (var sys = 0; sys < 3; sys++) {
      var cs = CSystems[sys];

      // Perceptual signal = weighted sum of environmental variables + disturbance
      cs.P = 0.0;
      for (var wt = 0; wt < 3; wt++) {
        cs.P += cs.Wi[wt] * EV[wt];
      }
      cs.P += cs.D;

      // Error signal
      cs.E = cs.R - cs.P;

      // Output signal (integral control)
      cs.Qo = cs.Qo + Ko * cs.E * dt;

      // Clamp output
      if (cs.Qo > 2000) cs.Qo = 2000;
      else if (cs.Qo < -2000) cs.Qo = -2000;
    }

    // Step 2: Compute effects on environmental variables
    for (var wt = 0; wt < 3; wt++) {
      EV[wt] = 0.0;
      for (var sys = 0; sys < 3; sys++) {
        var cs = CSystems[sys];
        EV[wt] += cs.Qo * cs.Wo[wt];
      }
    }
  }

  // Update all displays
  function updateDisplays() {
    for (var i = 0; i < 3; i++) {
      var cs = CSystems[i];
      if (signalMeters.P[i]) signalMeters.P[i].update(cs.P);
      if (signalMeters.E[i]) signalMeters.E[i].update(cs.E);
      if (signalMeters.Qo[i]) signalMeters.Qo[i].update(cs.Qo);
    }

    for (var i = 0; i < 3; i++) {
      if (signalMeters.EV[i]) signalMeters.EV[i].update(EV[i]);
    }

    // Update plot
    if (plot && running) {
      plot.update({
        P1: CSystems[0].P,
        P2: CSystems[1].P,
        P3: CSystems[2].P,
        EV1: EV[0],
        EV2: EV[1],
        EV3: EV[2]
      }, {
        P1: signalMeters.P[0],
        P2: signalMeters.P[1],
        P3: signalMeters.P[2],
        EV1: signalMeters.EV[0],
        EV2: signalMeters.EV[1],
        EV3: signalMeters.EV[2]
      });
    }
  }

  // Animation loop
  function animate() {
    if (running) {
      runControlSystems();
      updateDisplays();
      requestAnimationFrame(animate);
    }
  }

  // Create visual layout
  function createLayout() {
    snap = Snap("#diagram");
    var colors = getThemeColors();

    // Set viewBox for responsive scaling
    snap.attr({ viewBox: "0 0 700 850" });

    var yPos = 20;
    var systemNames = ["SYSTEM 1 (Yellow)", "SYSTEM 2 (Red)", "SYSTEM 3 (Green)"];

    // Create 3 systems (stacked vertically)
    for (var i = 0; i < 3; i++) {
      var sys = CSystems[i];
      var sysY = yPos + i * 180;

      // System header
      snap.text(20, sysY, systemNames[i]).attr({
        'font-size': 16,
        'font-weight': 'bold',
        'fill': sys.color
      });

      // Reference parameter (draggable)
      snap.text(20, sysY + 25, "R:").attr({'font-size': 14, 'fill': colors.textColor});
      refParams[i] = parameter(snap, {
        obj: sys,
        name: 'R',
        value: 0,
        min: -10,
        max: 10,
        step: 0.1,
        x: 70,
        y: sysY + 25,
        fixed_digits: 1,
        'font-size': 14,
        onchange: function() {}
      });

      // Signal meters
      signalMeters.P[i] = signal_meter(snap, {
        x: 120,
        y: sysY + 15,
        name: ['P'],
        color: sys.color,
        'font-size': 12
      });

      signalMeters.E[i] = signal_meter(snap, {
        x: 200,
        y: sysY + 15,
        name: ['E'],
        color: sys.color,
        'font-size': 12
      });

      signalMeters.Qo[i] = signal_meter(snap, {
        x: 280,
        y: sysY + 15,
        name: ['Qo'],
        color: sys.color,
        'font-size': 12
      });

      // Weight displays
      weightTexts[i] = {
        wi: snap.text(20, sysY + 55, "Wi: [0.00, 0.00, 0.00]").attr({
          'font-size': 11,
          'fill': colors.textColor,
          'font-family': 'monospace'
        }),
        wo: snap.text(20, sysY + 75, "Wo: [0.00, 0.00, 0.00]").attr({
          'font-size': 11,
          'fill': colors.textColor,
          'font-family': 'monospace'
        })
      };

      // Separator line
      if (i < 2) {
        snap.line(10, sysY + 95, 690, sysY + 95).attr({
          'stroke': colors.lineFill,
          'stroke-width': 1
        });
      }
    }

    // Environment section
    var envY = yPos + 3 * 180 + 20;
    snap.text(20, envY, "ENVIRONMENT").attr({
      'font-size': 16,
      'font-weight': 'bold',
      'fill': colors.textColor
    });

    // Environmental variables and disturbances
    var evNames = ["EV1", "EV2", "EV3"];
    for (var i = 0; i < 3; i++) {
      var evYPos = envY + 30 + i * 35;

      snap.text(20, evYPos, evNames[i] + ":").attr({
        'font-size': 14,
        'fill': colors.textColor
      });

      signalMeters.EV[i] = signal_meter(snap, {
        x: 80,
        y: evYPos - 10,
        name: [evNames[i]],
        color: 'rgb(100,100,255)',
        'font-size': 12
      });

      snap.text(180, evYPos, "D" + (i+1) + ":").attr({
        'font-size': 14,
        'fill': colors.textColor
      });

      distParams[i] = parameter(snap, {
        obj: CSystems[i],
        name: 'D',
        value: 0,
        min: -10,
        max: 10,
        step: 0.1,
        x: 240,
        y: evYPos,
        fixed_digits: 1,
        'font-size': 14,
        onchange: function() {}
      });
    }

    // Create plot
    var plotSnap = Snap("#plot-svg");
    plotSnap.attr({ viewBox: "0 0 700 350" });
    plot = make_live_plot(plotSnap);

    // Add signals to plot
    plot.add_signal('P1', 'P1', CSystems[0].color);
    plot.add_signal('P2', 'P2', CSystems[1].color);
    plot.add_signal('P3', 'P3', CSystems[2].color);
    plot.add_signal('EV1', 'EV1', 'rgba(100,100,255,0.5)');
    plot.add_signal('EV2', 'EV2', 'rgba(150,100,255,0.5)');
    plot.add_signal('EV3', 'EV3', 'rgba(200,100,255,0.5)');

    // Initialize signal display states
    signalMeters.P[0].show_plot = true;
    signalMeters.P[1].show_plot = true;
    signalMeters.P[2].show_plot = true;

    // Generate initial weights
    makeWeights();
  }

  // Initialize
  function init() {
    createLayout();

    // New Weights button
    var newWeightsBtn = document.getElementById("new-weights-btn");
    if (newWeightsBtn) {
      newWeightsBtn.onclick = makeWeights;
    }

    // Start/Stop button
    var startBtn = document.getElementById("start-btn");
    if (startBtn) {
      startBtn.onclick = function() {
        running = !running;
        startBtn.textContent = running ? "Stop" : "Start";
        if (running) {
          animate();
        }
      };
    }

    // Auto-start
    running = true;
    if (startBtn) startBtn.textContent = "Stop";
    animate();
  }

  // Public API
  return {
    init: init,
    updateColors: updateAllParameterColors
  };

})();

// Initialize when DOM is ready
window.addEventListener('DOMContentLoaded', function() {
  Demo5.init();
});
