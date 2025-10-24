# PCT Labs Formatting Reference

This document captures the standardized formatting parameters from tutorial1 to be applied consistently across tutorial2 and demo1.

## SVG Container Sizing

### Tutorial/Demo Screens (Simulation Areas)
```html
<!-- Standard simulation screen size -->
<svg style="width:405px; height:70px; background-color:#ddd;" id="X-screen"></svg>

<!-- Taller simulation screen (for complex demos) -->
<svg style="width:405px; height:150px; background-color:#ddd;" id="X-screen"></svg>

<!-- Medium height simulation screen -->
<svg style="width:405px; height:140px; background-color:#ddd;" id="X-screen"></svg>

<!-- Step L uses smaller dimensions -->
<svg style="width:400px; height:70px; background-color:#ddd;" id="L-screen"></svg>
```

### Plot Areas
```html
<!-- Standard plot size -->
<svg style="width:500px; height:100px;" id="X-plot"></svg>

<!-- Larger plot (for model diagrams) -->
<svg style="width:520px; height:100px;" id="X-plot"></svg>
```

### Model Diagrams
```html
<!-- Block diagram sizes (tutorial2) -->
<svg style="width:400px; height:170px; background-color:#ddd;" id="B-model"></svg>
<svg style="width:400px; height:280px; background-color:#ddd;" id="C-model"></svg>
```

## Slider Configuration

### HTML Attributes
```html
<input type="range" id="X-handle-slider" style="width:400px;">
```

### JavaScript Configuration (tutorial1.js pattern)
```javascript
handle.setAttribute('min', -200);
handle.setAttribute('max', 200);
handle.setAttribute('step', 0.1);  // or 1 for integer steps
handle.value = 0;
```

### Common Slider Widths
- Standard: `400px` (matches most simulation screens)
- Tutorial1 Step L: `300px` (narrower variant)
- Demo1: `500px` (wider for 600px container)

## Text Width and Container Parameters

### Main Content Frame
From `common/style.css`:
```css
#main_frame {
  max-width: 900px;              /* Maximum content width */
  width: calc(100% - 20px);      /* Responsive with padding */
  margin: auto;                   /* Center horizontally */
  padding: 10px;                  /* Base padding */
  text-align: justify;            /* Justified text */
  font-family: 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: transparent;
  font-size: 16px;
  box-sizing: border-box;
  margin-top: 20px;
}

/* Desktop: more padding */
@media (min-width: 768px) {
  #main_frame {
    padding: 25px;
  }
}

/* Mobile: less padding */
@media (max-width: 767px) {
  #main_frame {
    font-size: 15px;
    padding: 7.5px;
    width: calc(100% - 10px);
  }
}
```

### Simulation Container
```css
.simulation-container {
  text-align: center;
  margin-top: 20px;
  margin-bottom: 20px;
}

/* Mobile responsive */
@media (max-width: 767px) {
  .simulation-container {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 5px 0;
  }
}
```

## Typography

### Headers
```css
.main-title {
  text-align: center;
  font-family: 'Helvetica Neue', Arial, sans-serif;
  color: #333;
  margin-top: 20px;
  margin-bottom: 10px;
  font-size: 1.8em;
}

.subtitle {
  text-align: center;
  font-family: 'Helvetica Neue', Arial, sans-serif;
  color: #555;
  margin-bottom: 30px;
  font-size: 1.5em;
}

.attribution {
  text-align: center;
  font-family: 'Helvetica Neue', Arial, sans-serif;
  color: #666;
  font-size: 0.9em;
  margin-top: -15px;
  margin-bottom: 30px;
  font-style: italic;
}

h3 {
  margin-top: 1.5em;
  margin-bottom: 0.8em;
  text-align: center;
}
```

### Body Text
```css
body {
  font-family: 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  line-height: 1.6;
  color: #333;
  font-size: 16px; /* in #main_frame */
}

p {
  margin-bottom: 1em;
}
```

## Button Styling

### Standard Buttons
```css
input[type="button"] {
  background-color: #007bff;
  color: white;
  padding: 10px 20px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1em;
  margin: 5px;
}

input[type="button"]:hover {
  background-color: #0056b3;
}
```

## SVG Responsive Behavior

### JavaScript Pattern (from lib.js)
The `responsive-svg.js` script automatically adjusts SVG viewBox for mobile:
```javascript
// Automatically applied to all SVGs in #main_frame
// Sets viewBox based on inline width/height styles
// Ensures responsive scaling on mobile
```

### CSS Mobile Overrides
```css
@media (max-width: 767px) {
  #main_frame svg {
    max-width: 100% !important;
    height: auto !important;
  }

  .simulation-container svg {
    display: block;
    margin-left: auto;
    margin-right: auto;
  }
}
```

## Snap.svg Pattern (JavaScript)

### Initialization Pattern
```javascript
var p = Snap("#X-screen");
p.attr("cursor", "crosshair");

// Mouse interaction for handle control
p.mousemove(function (ev, x, y) {
  handle.value = -200 + x - p.node.getBoundingClientRect().left;
  handle.oninput();
});
```

### Plot Creation Pattern
```javascript
var signals = lib.make_signals();
signals.add('c', 'cursor', 'black');
signals.add('h', 'handle', 'green');
signals.add('d', 'disturbance', 'red');

var plot = lib.Plot("#F-plot", signals);
```

## Animation Loop Pattern

### Standard Parameters
- **Total frames**: 2100 (approximately 35 seconds at 60fps)
- **Warm-up period**: 300 frames (approximately 5 seconds)
- **Recording period**: 1800 frames (approximately 30 seconds)

### Standard Animation Function
```javascript
function animate() {
  if (running && counter < 2100) {
    d = disturbance.next();
    h = Number(handle.value);
    c = h + d; // or more complex equation

    cursor.attr('x', 200.00 + Number(c));

    // Wait for warm-up before recording
    if (counter > 300) {
      signals.c.data.push(c);
      signals.h.data.push(h);
      signals.d.data.push(d);
    }

    counter++;
    lib.request_anim_frame(animate);
  } else {
    // Analysis after completion
    counter = 0;
    running = false;
    plot.update(signals);
    // Calculate correlations, etc.
  }
}
```

## Disturbance Generation

### Standard Pattern
```javascript
// Difficulty levels: 1-4
// Range typically 200-400
var disturbance = lib.make_disturbance(2, 400);
var d = disturbance.next(); // Get next value in animation loop
```

## Color Scheme

### Standard Signal Colors
- **Cursor/Controlled variable**: `black`
- **Handle/Output**: `green`
- **Disturbance**: `red`
- **Additional cursors**: `orange`, `purple`, `blue`

### UI Colors
- **Background**: `#eee` (body), `#ddd` (SVG simulation areas)
- **Primary blue**: `#007bff` (buttons, links)
- **Dark navigation**: `#333`
- **Text**: `#333` (main), `#555` (subtitles), `#666` (attribution)

## Layout Centering

### HTML Pattern (tutorial1 uses)
```html
<div class="simulation-container">
  <svg style="width:405px; height:70px; background-color:#ddd;" id="X-screen"></svg>
  <input type="range" id="X-handle-slider" style="width:400px;">
  <p>Handle: <span id="X-handle-indicator">0</span></p>
</div>
```

### Center Tags (tutorial2 pattern - to be updated)
Tutorial2 uses `<center>` tags which should be replaced with `<div class="simulation-container">` for consistency.

## Important Notes

1. **SVG width consistency**: Simulation screens are typically 400-405px, plots are 500-520px
2. **Slider alignment**: Slider width should be slightly narrower than or match SVG width (typically 400px for 405px SVG)
3. **Mobile scaling**: All SVG elements automatically scale via `responsive-svg.js` and CSS media queries
4. **Handle range**: Standard range is -200 to +200 with step 0.1 or 1
5. **Cursor centering**: Cursor position calculation uses `200 + value` to center at x=200 in a 400-405px wide SVG

## Demo1 Specific Differences

Demo1 uses:
- Larger container: `600px × 180px` (3D canvas)
- Wider slider: `500px`
- Different paths: `/js/` instead of `../js/` (should be corrected for GitHub Pages compatibility)
- Additional Three.js dependencies
