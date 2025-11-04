// draws a black line and an arrow
function wire_line(snap_scr, opts) {
  var l,
    o = {};
  o.points = opts.points || [0, 0];
  o.stroke = opts.stroke || 'black';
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


// Global arrays to track objects for dark mode updates
var allParameters = [];
var allFunctionBoxes = [];
var allParameterLabels = [];

// Helper function to get colors based on dark mode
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
    boxText: isDark ? '#e0e0e0' : '#333'
  };
}

// Update all parameter backgrounds when theme changes
function updateAllParameterColors() {
  var colors = getThemeColors();
  allParameters.forEach(function(param) {
    if (param.bg) {
      param.bg.attr({fill: colors.bgNormal});
    }
  });
}

// Update all function box colors when theme changes
function updateAllFunctionBoxColors() {
  var colors = getThemeColors();
  allFunctionBoxes.forEach(function(box) {
    if (box.rect) {
      box.rect.attr({fill: colors.boxFill});
    }
    if (box.texts) {
      box.texts.forEach(function(text) {
        text.attr({fill: colors.boxText});
      });
    }
  });
}

// Update all parameter label colors when theme changes
function updateAllParameterLabelColors() {
  var colors = getThemeColors();
  allParameterLabels.forEach(function(label) {
    if (label) {
      label.attr({fill: colors.boxText});
    }
  });
}

// just a draggable number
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
  p["font-size"] = p["font-size"] || 20; // Increased default font size
  p.onchange = p.onchange || function () {};
  p.label = p.label || null; // Optional label text
  p.labelSpacing = p.labelSpacing || 15; // Spacing between label and number

  function lim(num) {
    return num > p.max ? p.max :
      (num < p.min) ? p.min : num;
  };

  // Calculate width based on maximum possible text length for the number
  function calcTextWidth(num) {
    var str = num.toFixed(p.fixed_digits);
    var numChars = str.length; // includes minus sign, digits, and decimal point
    // Approximate character width as 0.6 * font-size
    return numChars * p["font-size"] * 0.6;
  }

  var minWidth = calcTextWidth(p.min);
  var maxWidth = calcTextWidth(p.max);
  var textWidth = Math.max(minWidth, maxWidth);

  // Create label if provided and calculate its width
  var labelWidth = 0;
  if (p.label) {
    var colors = getThemeColors();
    p.labelText = snap_scr.text(p.x, p.y, p.label).attr({
      'text-anchor': 'start',
      'font-size': p["font-size"],
      'fill': colors.boxText,
      'font-weight': 'bold'
    });
    // Calculate label width based on actual text and font size
    // Use a higher multiplier for bold text (bold is wider than regular)
    labelWidth = p.label.length * p["font-size"] * 0.9;
  }

  // Position number to the right of label
  var numberX = p.x + labelWidth + p.labelSpacing;

  // Create text element for the number
  p.number = snap_scr.text(numberX, p.y, p.value.toFixed(p.fixed_digits)).attr({
    'text-anchor': 'end',
    cursor: 'col-resize',
    'font-size': p["font-size"]
  });

  // Add background rect for the NUMBER only (not covering the label)
  var padding = 4;
  var bg_width = textWidth + (padding * 2);
  var bg_height = 24;
  var colors = getThemeColors();
  // Background positioned to properly contain the number (which has text-anchor: end at numberX)
  p.bg = snap_scr.rect(numberX - bg_width, p.y - 17, bg_width, bg_height, 3).attr({
    fill: colors.bgNormal,
    stroke: 'none'
  });

  // Insert background before the number so it appears behind the number
  p.bg.insertBefore(p.number);

  // Hover/touch feedback with console logging
  p.number.node.addEventListener('mouseenter', function() {
    var colors = getThemeColors();
    p.bg.attr({fill: colors.bgHover});
    console.log('Mouse enter on parameter:', p.name);
  });
  p.number.node.addEventListener('mouseleave', function() {
    var colors = getThemeColors();
    p.bg.attr({fill: colors.bgNormal});
  });
  p.bg.node.addEventListener('mouseenter', function() {
    var colors = getThemeColors();
    p.bg.attr({fill: colors.bgHover});
  });
  p.bg.node.addEventListener('mouseleave', function() {
    var colors = getThemeColors();
    p.bg.attr({fill: colors.bgNormal});
  });

  function sq(x) {
    return Math.sign(x) * Math.floor(0.01 * x * x) * p.step;
  }

  function move(dx, dy) {
    console.log('Dragging:', p.name, 'dx:', dx, 'dy:', dy);
    p.number.attr('text', lim((Number(p.prev_value) + sq(dx))).toFixed(p.fixed_digits));
    p.value = Number(p.number.attr('text'));
    p.obj[p.name] = p.value;
    p.onchange();
  }

  function start_move(x, y, e) {
    console.log('Start drag:', p.name, 'initial value:', p.value);
    if (e) e.stopPropagation();
    p.prev_value = p.value;
  }

  function end_move() {
    console.log('End drag:', p.name, 'final value:', p.value);
  }

  p.number.drag(move, start_move, end_move);

  // Add touch support for mobile
  var touchStartX, touchStartY;
  p.number.node.addEventListener('touchstart', function(e) {
    console.log('Touch start on:', p.name);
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
    var dy = touch.clientY - touchStartY;
    console.log('Touch move:', p.name, 'dx:', dx);
    p.number.attr('text', lim((Number(p.prev_value) + sq(dx))).toFixed(p.fixed_digits));
    p.value = Number(p.number.attr('text'));
    p.obj[p.name] = p.value;
    p.onchange();
  });

  p.number.node.addEventListener('touchend', function(e) {
    console.log('Touch end on:', p.name, 'final value:', p.value);
    e.preventDefault();
    var colors = getThemeColors();
    p.bg.attr({fill: colors.bgNormal});
  });

  // Track this parameter for dark mode updates
  allParameters.push(p);
  if (p.labelText) {
    allParameterLabels.push(p.labelText);
  }

  return p;
}


// show a name of the signal and its value below the name
function signal_meter(snap_scr, opts) {
  var colors = getThemeColors();
  var s = {
    x: opts.x || 0,
    y: opts.y || 0,
    color: opts.color || colors.textColor,
    name: opts.name || "",
    value: opts.value || 0,
    show_plot: opts.show_plot || false
  };

  var o = {
    'font-size': opts['font-size'],
    'fill': (s.show_plot ? s.color : colors.textColor),
    'text-anchor': 'middle',
  };
  var off = 0;

  s.signal_name = snap_scr.group();
  s.name.forEach(function (line_text, i) {
    s.signal_name.add(snap_scr.text(s.x, s.y + 15 * i, line_text).attr(o));
    off = 15 * i;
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
    //console.log(s.signal_name);
    if (!s.show_plot) {
      s.name.forEach(function (line_text, i) {
        s.signal_name[i].attr('fill', colors.textColor);
        s.number.attr('fill', colors.textColor);
      });
    } else {
      s.name.forEach(function (line_text, i) {
        s.signal_name[i].attr('fill', s.color);
      });
      s.number.attr('fill', s.color);
    }
  });


  o["text-anchor"] = 'end';
  s.number = snap_scr.text(s.x + 20, s.y + 25 + off, "0.00").attr(o);

  s.update = function (x) {
    //console.log(s.name, x);
    s.number.attr('text', x.toFixed(2));
  };

  return s;
}

// this will probably go to the lib.js file
// Draws plot axes and redraws the plot when updated with latest values of signals
// not very flexible with the size of the plot area at the moment

function make_live_plot(snap) {
  var num_signals = 0,
    num_data = 0,
    lines = [],
    signals = {},
    yoffset = 525,
    xoffset = 40;


  function add_signal(s, name, color) {
    num_signals += 1;
    signals[s] = [];
    /*
    plot.text(425, 15 * num_signals, name).attr({
      'font-size': 10,
      'fill': color,
      'stroke': color,
      'stroke-width': 0.2
    });
    */
    lines[s] = snap.path("M420,525");
    lines[s].attr({
      'fill': 'none',
      'stroke': color
    });
  }

  function draw_axes() {
    var fs = {
      "font-size": 9
    };
    snap.line(xoffset, yoffset, 520, yoffset).attr('stroke', 'gray');
    snap.line(xoffset, yoffset - 70, xoffset, yoffset + 70).attr('stroke', 'gray');
    /*
    plot.text(410, 62, "t").attr(fs);
    plot.text(-2, 100, '-200').attr(fs);
    plot.text(-2, 75, '-100').attr(fs);
    plot.text(9, 52, '0').attr(fs);
    plot.text(2, 28, '100').attr(fs);
    plot.text(2, 7, '200').attr(fs);
    */
  }

  function to_line(arr, ioff) {
    var i = 0,
      s = "",
      iscale = 0.222,
      scale = -5,
      l = arr.length;
    s = "M" + (ioff + i * iscale) + "," + (yoffset + (arr[i] || 0) * scale);
    for (i = 1; i < l; i += 1) {
      s += "L" + (ioff + i * iscale) + "," + (yoffset + arr[i] * scale);
    }
    return s;
  }

  function update(s, show_it) {
    var k;
    for (k in s) {
      //console.log(k);
      signals[k].push(s[k]);
    }

    if (num_data >= 2150) {
      for (k in s) {
        signals[k].shift();
      }
    } else {
      num_data += 1;
    }
    for (k in signals) {
      if (show_it[k].show_plot) {
        lines[k].attr("d", to_line(signals[k], 520 - (num_data * 0.222)));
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
};

/*
function make_box(snap, p) {
  p = p || {};
  p.x = p.x || 10;
  p.y = p.y || 10;
  p.name = p.name || "";
  p.factors = p.factors || {};
  p.width = p.width || 80;
  p.height = p.height || 50;

  p.box = snap.rect(p.x, p.y, p.width, p.height, 5, 5).attr({
    fill: 'white'
  });

  p.par = parameter(snap, {
    value: 1,
    x: p.x + 50,
    y: p.y + 20,
    min: 0,
    max: 15,
    onchange: function () {
      console.log(this.value)
    }
  });

  var r = snap.group();
  r.add(p.box);
  r.add(p.par.number);

  r.drag();

}
*/
function make_signal_generator() {
  var random = lib.make_disturbance(4, 30);
  var count = 0;
  var o = {
    a: 15,
    f: 0.01,
    val: 0,
    next: function () {}
  }
  o.set_constant = function () {
    o.next = function () {
      return o.val;
    }
  }
  o.set_random = function () {
    o.next = function () {
      return random.next();
    }
  }
  o.set_sine = function () {
    o.next = function () {
      count++;
      return o.a * Math.sin((1 / 60) * Math.PI * o.f * count);
    }
  }
  o.set_constant();
  return o;
};



function gen_box(c, gen, x, y) {
  function par(name, coor, min, max, fixed_digits, label) {
    return parameter(c, {
      x: coor[0],
      y: coor[1],
      min: min,
      max: max,
      obj: gen,
      name: name,
      value: gen[name],
      fixed_digits: fixed_digits || 2,
      label: label,
      'font-size': 20,
      onchange: function () {}
    })
  };

  var colors = getThemeColors();
  var box_rect = c.rect(x, y, 180, 75, 10, 10).attr('fill', colors.boxFill);
  var tattr = {
    'font-size': 20,
    'fill': 'gray',
    'font-weight': 'bold'
  }

  var text_random = c.text(x + 10, y + 18, "Random").attr(tattr);
  var pv = par('val', [x + 10, y + 42], -15, 15, 2, "Constant:");
  var pa = par('a', [x + 10, y + 66], 0, 15, 2, "Sine a:");
  var pf = par('f', [x + 120, y + 66], 0, 15, 2, "f:");
  pf.number.attr('fill', 'gray');
  pa.number.attr('fill', 'gray');
  pv.number.attr('fill', 'gray');
  if (pf.labelText) pf.labelText.attr('fill', 'gray');
  if (pa.labelText) pa.labelText.attr('fill', 'gray');
  if (pv.labelText) pv.labelText.attr('fill', 'gray');

  // Track this box for dark mode updates
  allFunctionBoxes.push({
    rect: box_rect,
    texts: [text_random]
  });


  function select_random() {
    if (pv.labelText) pv.labelText.attr('fill', 'gray');
    if (pa.labelText) pa.labelText.attr('fill', 'gray');
    if (pf.labelText) pf.labelText.attr('fill', 'gray');
    pa.number.attr('fill', 'gray');
    pf.number.attr('fill', 'gray');
    pv.number.attr('fill', 'gray');
    text_random.attr('fill', 'black');
    gen.set_random();
  }

  function select_constant() {
    text_random.attr('fill', 'gray');
    if (pa.labelText) pa.labelText.attr('fill', 'gray');
    pa.number.attr('fill', 'gray');
    pf.number.attr('fill', 'gray');
    if (pf.labelText) pf.labelText.attr('fill', 'gray');
    if (pv.labelText) pv.labelText.attr('fill', 'black');
    pv.number.attr('fill', 'black');
    gen.set_constant();
  }

  function select_sine() {
    text_random.attr('fill', 'gray');
    if (pv.labelText) pv.labelText.attr('fill', 'gray');
    pv.number.attr('fill', 'gray');
    if (pa.labelText) pa.labelText.attr('fill', 'black');
    pa.number.attr('fill', 'black');
    pf.number.attr('fill', 'black');
    if (pf.labelText) pf.labelText.attr('fill', 'black');
    gen.set_sine();
  }

  text_random.click(select_random);
  if (pv.labelText) pv.labelText.click(select_constant);
  if (pa.labelText) pa.labelText.click(select_sine);

  function show_underline() {
    this.attr('text-decoration', 'underline');
  }

  function no_underline() {
    this.attr('text-decoration', 'none');
  }
  text_random.mouseover(show_underline);
  if (pv.labelText) {
    pv.labelText.mouseover(show_underline);
    pv.labelText.mouseout(no_underline);
  }
  if (pa.labelText) {
    pa.labelText.mouseover(show_underline);
    pa.labelText.mouseout(no_underline);
  }

  text_random.mouseout(no_underline);

  select_constant();
}





(function Demo2() {
  var c = Snap("#diagram");
  var plot = make_live_plot(c);

  var colors = getThemeColors();
  var t = {
    'font-size': 20,
    'font-weight': 'bold',
    'fill': colors.boxText
  };
  var b = {
    fill: colors.boxFill
  };

  function wl(points, arrow) {
    return wire_line(c, {
      points: points,
      arrow: arrow
    })
  }

  function par(obj, name, coor, min, max, label) {
    return parameter(c, {
      x: coor[0],
      y: coor[1],
      min: min,
      max: max,
      obj: obj,
      name: name,
      value: obj[name],
      label: label,
      'font-size': 20,
      onchange: function () {
        // console.log(obj[name]);
      }
    })
  };

  function sig(name, x, y, color, show_plot) {
    return signal_meter(c, {
      x: x,
      y: y,
      name: name,
      color: color,
      'font-size': 20,
      show_plot: show_plot
    })
  }
  var params = {
    Ko: 100,
    Delay: 0,
    S: 100,
    Ki: 1,
    Kf: 1
  }
  var rgen = make_signal_generator();
  var dgen = make_signal_generator();

  var snum = {};

  // Define all box positions and dimensions
  var boxes = {
    refGen: { x: 40, y: 40, w: 180, h: 75 },
    input: { x: 40, y: 185, w: 140, h: 85 },
    comparator: { x: 240, y: 135, w: 120, h: 40 },
    output: { x: 420, y: 185, w: 140, h: 85 },
    feedback: { x: 300, y: 305, w: 154, h: 55 },
    distGen: { x: 300, y: 375, w: 180, h: 75 },
    circle: { x: 110, y: 330, r: 15 }
  };

  var r_gen_box = gen_box(c, rgen, boxes.refGen.x, boxes.refGen.y);
  snum.r = sig(["Reference", "signal"], 340, 65, 'darkred');
  snum.p = sig(["Perceptual signal"], 150, 142, 'darkblue', true);
  snum.e = sig(["Error signal"], 440, 142, 'white');
  snum.qo = sig(["Output", "quantity"], 524, 270, 'green', true);
  snum.qi = sig(["Input", "quantity"], 68, 270, 'black');
  snum.qf = sig(["Feedback quantity"], 215, 322, 'darkgreen');
  snum.d = sig(["Disturbance"], 215, 392, 'red', true);


  var inputBox = c.rect(boxes.input.x, boxes.input.y, boxes.input.w, boxes.input.h, 10, 10).attr(b);
  var inputText1 = c.text(boxes.input.x + 10, boxes.input.y + 20, "Input function").attr(t);

  var comparatorBox = c.rect(boxes.comparator.x, boxes.comparator.y, boxes.comparator.w, boxes.comparator.h, 10, 10).attr(b);
  var comparatorText = c.text(boxes.comparator.x + 25, boxes.comparator.y + 23, "Comparator").attr(t);

  var outputBox = c.rect(boxes.output.x, boxes.output.y, boxes.output.w, boxes.output.h, 10, 10).attr(b);
  var outputText1 = c.text(boxes.output.x + 10, boxes.output.y + 20, "Output function").attr(t);

  var feedbackBox = c.rect(boxes.feedback.x, boxes.feedback.y, boxes.feedback.w, boxes.feedback.h, 10, 10).attr(b);
  var feedbackText1 = c.text(boxes.feedback.x + 10, boxes.feedback.y + 20, "Feedback function").attr(t);

  var d_gen_box = gen_box(c, dgen, boxes.distGen.x, boxes.distGen.y);

  // Draw wires based on box positions
  // Reference signal: from ref generator to comparator top
  var ref_line = wl([
    boxes.refGen.x + boxes.refGen.w, boxes.refGen.y + boxes.refGen.h / 2,
    boxes.comparator.x + boxes.comparator.w / 2, boxes.refGen.y + boxes.refGen.h / 2,
    boxes.comparator.x + boxes.comparator.w / 2, boxes.comparator.y
  ], "down");

  // Perceptual signal: from input box to comparator left
  var p_line = wl([
    boxes.circle.x, boxes.input.y,
    boxes.circle.x, boxes.comparator.y + boxes.comparator.h / 2,
    boxes.comparator.x, boxes.comparator.y + boxes.comparator.h / 2
  ], 'right');

  // Output signal: from comparator to output box
  var out_line = wl([
    boxes.comparator.x + boxes.comparator.w, boxes.comparator.y + boxes.comparator.h / 2,
    boxes.output.x + boxes.output.w / 2, boxes.comparator.y + boxes.comparator.h / 2,
    boxes.output.x + boxes.output.w / 2, boxes.output.y
  ], 'down');

  // Feedback line: from output box bottom to feedback box
  wl([
    boxes.output.x + boxes.output.w / 2, boxes.output.y + boxes.output.h,
    boxes.output.x + boxes.output.w / 2, boxes.feedback.y + boxes.feedback.h / 2,
    boxes.feedback.x + boxes.feedback.w, boxes.feedback.y + boxes.feedback.h / 2
  ], "left");
  var empty = {
    fill: 'none',
    stroke: 'black'
  }

  var ddd = par(params, 'Delay', [boxes.input.x + 16, boxes.input.y + 50], 0, 10, "Delay:");
  ddd.fixed_digits = 0;
  //ddd.value = 0;
  ddd.number.attr("text", "0");

  par(params, 'Ki', [boxes.input.x + 16, boxes.input.y + 75], 0, 3, "Ki:");
  par(params, "Ko", [boxes.output.x + 16, boxes.output.y + 50], 0, 300, "Ko:");
  par(params, "S", [boxes.output.x + 16, boxes.output.y + 75], 0.01, 2000, "S:");
  par(params, "Kf", [boxes.feedback.x + 16, boxes.feedback.y + 45], -3, 3, "Kf:");

  // Track all function boxes for dark mode updates
  allFunctionBoxes.push({
    rect: inputBox,
    texts: [inputText1]
  });
  allFunctionBoxes.push({
    rect: comparatorBox,
    texts: [comparatorText]
  });
  allFunctionBoxes.push({
    rect: outputBox,
    texts: [outputText1]
  });
  allFunctionBoxes.push({
    rect: feedbackBox,
    texts: [feedbackText1]
  });


  // Circle for summing junction
  c.circle(boxes.circle.x, boxes.circle.y, boxes.circle.r).attr(empty);

  // Wire from feedback to circle
  wl([
    boxes.feedback.x, boxes.feedback.y + boxes.feedback.h / 2,
    boxes.circle.x + boxes.circle.r, boxes.circle.y
  ], 'left');

  // Wire from circle up to input box
  wl([
    boxes.circle.x, boxes.circle.y - boxes.circle.r,
    boxes.circle.x, boxes.input.y + boxes.input.h
  ], 'up');

  // Wire from disturbance through circle
  wl([
    boxes.distGen.x, boxes.distGen.y + boxes.distGen.h / 2,
    boxes.circle.x, boxes.distGen.y + boxes.distGen.h / 2,
    boxes.circle.x, boxes.circle.y + boxes.circle.r
  ], 'up');

  // Plus and minus signs
  c.text(boxes.comparator.x - 20, boxes.comparator.y - 10, "+").attr({'font-size': 20, 'font-weight': 'bold'});
  c.text(boxes.comparator.x - 20, boxes.comparator.y + boxes.comparator.h + 15, "-").attr({'font-size': 20, 'font-weight': 'bold'});

  // Plus signs near the circle for summing junction
  c.text(boxes.circle.x + 25, boxes.circle.y - 10, "+").attr({'font-size': 20, 'font-weight': 'bold'});
  c.text(boxes.circle.x + 10, boxes.circle.y + 30, "+").attr({'font-size': 20, 'font-weight': 'bold'});

  var signals = {
    p: [],
    r: [],
    e: [],
    qo: [],
    qf: [],
    d: [],
    qi: []
  }

  plot.add_signal('p', 'perception', 'darkblue');
  plot.add_signal('r', 'reference', 'darkred');
  plot.add_signal('e', 'error', 'white');
  plot.add_signal('qo', 'output', 'green');
  plot.add_signal('d', 'disturbance', 'red');
  plot.add_signal('qf', 'feedback', 'darkgreen');
  plot.add_signal('qi', 'inputquantity', 'black');



  function model() {
    var qo = 0,
      qi = 0,
      qf = 0,
      r = 0,
      d = 0,
      p = 0,
      e = 0,
      dt = 1 / 60;

    var counter = 0;

    function update_numbers() {
      snum.d.update(d);
      snum.p.update(p);
      snum.r.update(r);
      snum.e.update(e);
      snum.qo.update(qo);
      snum.qi.update(qi);
      snum.qf.update(qf);

    }

    function update_signals() {
      signals.p.push(p);
      signals.r.push(r);
      signals.e.push(e);
      signals.d.push(d);
      signals.qi.push(qi);
      signals.qo.push(qo);
      signals.qf.push(qf);
    }

    function update_plot() {
      plot.update({
        p: p,
        qi: qi,
        qf: qf,
        r: r,
        d: d,
        e: e,
        qo: qo
      }, snum);
    }

    var delay_FIFO = [];

    function get_delayed(new_p, delay) {
      var out, del = Math.round(delay);
      delay_FIFO.push(new_p);
      out = delay_FIFO[0];
      while (delay_FIFO.length > del) {
        delay_FIFO.shift();
      }
      return out;
    }

    function constrain_all() {
      var limit = 20;
      p = lib.constrain(p, -limit, limit);
      e = lib.constrain(e, -limit, limit);
      qf = lib.constrain(qf, -limit, limit);
      qi = lib.constrain(qi, -limit, limit);
      qo = lib.constrain(qo, -limit, limit);

    }

    function step() {
      r = rgen.next();
      d = dgen.next();

      qf = qo * params.Kf;
      qi = d + qf;
      p = get_delayed(params.Ki * qi, params.Delay);
      e = r - p;
      qo = qo + (params.Ko * e - qo) * (dt / params.S);

      constrain_all();
      update_numbers();
      update_signals();
      update_plot();
      counter++;
      lib.request_anim_frame(step);
    }

    step();
  }

  model();
}());

// Mode toggle functionality
(function ModeToggle() {
  var guidedBtn = document.getElementById('guided-mode-btn');
  var advancedBtn = document.getElementById('advanced-mode-btn');
  var guidedContent = document.getElementById('guided-content');
  var advancedContent = document.getElementById('advanced-content');

  function showGuided() {
    guidedBtn.classList.add('active');
    advancedBtn.classList.remove('active');
    guidedContent.style.display = 'block';
    advancedContent.style.display = 'none';
  }

  function showAdvanced() {
    advancedBtn.classList.add('active');
    guidedBtn.classList.remove('active');
    guidedContent.style.display = 'none';
    advancedContent.style.display = 'block';
  }

  guidedBtn.addEventListener('click', showGuided);
  advancedBtn.addEventListener('click', showAdvanced);
}());

// Watch for dark mode changes and update SVG parameter backgrounds and function boxes
(function DarkModeObserver() {
  var observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
        updateAllParameterColors();
        updateAllFunctionBoxColors();
        updateAllParameterLabelColors();
      }
    });
  });

  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ['class']
  });
}());

// SVG Export functionality
(function SVGExport() {
  var exportBtn = document.getElementById('export-svg-btn');

  exportBtn.addEventListener('click', function() {
    var svgElement = document.getElementById('diagram');

    // Clone the SVG to avoid modifying the original
    var svgClone = svgElement.cloneNode(true);

    // Get the SVG source
    var serializer = new XMLSerializer();
    var svgString = serializer.serializeToString(svgClone);

    // Add XML declaration and make it standalone
    var svgBlob = new Blob([
      '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n' +
      svgString
    ], {type: 'image/svg+xml;charset=utf-8'});

    // Create download link
    var url = URL.createObjectURL(svgBlob);
    var downloadLink = document.createElement('a');
    downloadLink.href = url;
    downloadLink.download = 'live-block-diagram.svg';

    // Trigger download
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);

    // Clean up
    URL.revokeObjectURL(url);

    console.log('SVG exported successfully');
  });
}());
