# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is **PCT Labs** - an interactive web-based educational platform for Perceptual Control Theory (PCT) developed by William T. Powers. The project ports classic Pascal/DOS tutorials and Delphi demos to JavaScript, making them accessible through modern web browsers.

## Architecture

### Repository Structure

The codebase is organized into three main sections:

1. **Tutorials** (`/tutorial1/`, `/tutorial2/`) - Educational stepping stones originally written by Bill Powers in the late 80s, teaching PCT fundamentals through interactive exercises
2. **Demos** (`/demos/`) - Advanced demonstrations originally written in Delphi by W.T. Powers and B.B. Abbott, ported from "Living Control Systems III: The Fact of Control"
3. **Shared Library** (`/js/lib.js`) - Core utilities and plotting functions used across all demos and tutorials

### Demo Implementation Status

**See `LCSIII_CHAPTER_DEMO_MAPPING.md` for complete chapter-to-demo mapping.**

The demos correspond to chapters in "Living Control Systems III: The Fact of Control" by W.T. Powers. The book chapters are available in `../LCSIIIChapters/` and original Delphi source code is in `../LCS3Programs/LCS3Programs/`.

**Current Progress: ALL 13 demos completed! (100%)**

#### ✅ Implemented Demos (Complete):
- **demo1/** - Choose Control (Chapter 2 / LCSIII Demo 2-1) - Control one of three perceptual variables
- **demo2/** - Live Block (Chapter 3 / LCSIII Demo 3-1) - Interactive block diagram with adjustable parameters
- **demo3/** - Track Analyze (Chapter 4 / LCSIII Demo 4-1) - Mouse tracking with correlation analysis
- **demo4/** - Non-Adaptive Control (Chapter 5 / LCSIII Demo 5-1) - Mass-spring-damper with Bode plots
- **demo5/** - Multidimensional Control (Chapter 6 / LCSIII Demo 6-1) - Three-dimensional control with input weights
- **demo6/** - E. Coli Reorganization (Chapter 7 / LCSIII Demo 7-1) - Random walk reorganization with manual, auto, and evolution modes
- **demo7/** - ThreeSys (Chapter 7 / LCSIII Demo 7-2) - 3D reorganization with Lissajous patterns and weight matrix visualization
- **demo8/** - Arm Control Reorganization (Chapter 8 / LCSIII Demo 8-1) - 14-dimensional control with E. coli reorganization, checkerboard output weight matrix visualization, and Tai Chi movement patterns
- **demo9/** - Coordination (Chapter 8 / LCSIII Demo 8-2) - Hierarchical control demonstration with Level 1 (14 joint angles) and Level 2 (6 spatial perceptions: reach, elevation, lateral, pitch, yaw, roll). Shows how complex coordinated movements emerge without inverse kinematics.
- **demo10/** - Arm Tracking Target (Chapter 8 / LCSIII Demo 8-3) - Three-level hierarchical control. Level 3 controls visual relationships between fingertip and movable target, commanding Level 2 spatial controls (reach, elevation, lateral), which in turn command Level 1 joint angle controls. Demonstrates how multiple layers of control enable tracking of independent objects without inverse kinematics.
- **demo11/** - Square Circle (Chapter 9 / LCSIII Demo 9-1) - Demonstrates that perceptions (not behavior) are controlled. When you trace a square with the white dot, your mouse actually moves in a circle! Features circle and triangle templates, both-view mode, and direct mode toggle. Proves we control what we perceive rather than what we do.
- **demo12/** - Crowd (Chapter 9 / LCSIII Demo 9-2) - Multiple interacting control systems with collision avoidance. Features four scenarios: Single (navigating obstacles), Guru (followers forming arcs and rings), Konrad (chain following like goslings), and RushHour (two opposing crowds). Includes parameter editor for customizing agents. Demonstrates how social-looking patterns emerge from simple individual control systems.
- **demo13/** - Inverted Pendulum (Chapter 9 / LCSIII Demo 9-3) - Hierarchical control of an inverted pendulum balanced on a cart. Four-level control system: cart velocity, cart position, bob velocity, and bob position. Drag reference line to set target. Features control toggle, steady force, and impulse force. Real-time graph displays bob position, cart position, and reference over time.

**Note:** Web demo numbers (1-13) correspond to LCSIII Demo numbers (2-1 through 9-3). Chapter 1 has no demo. All demos from "Living Control Systems III" have been successfully ported to JavaScript!

### Technology Stack

- **Snap.svg** (`/js/snap.svg.js`) - Vector graphics library for SVG manipulation
- **Three.js** (`/js/three.js`) - 3D graphics for Demo1 (Choose Control)
- **Vanilla JavaScript** - No build system; runs directly in browsers
- **Custom lib.js** - Helper functions for disturbances, plots, signals, and UI elements

### Key Library Components (`/js/lib.js`)

The `lib.js` file contains essential utilities used throughout the project:

- **`lib.make_disturbance(difficulty, range, data_length?)`** - Generates realistic disturbance signals
  - Without `data_length`: Returns continuous random disturbance function
  - With `data_length`: Returns pre-calculated array using algorithm from TrackAnalyze (LCSIII)
  - Uses frequency domain synthesis with exponential amplitude decay

- **`lib.make_signals()`** - Creates signal containers with `.add(key, name, color)` and `.reset()` methods for data collection

- **`lib.Plot(plot_area, signals)`** - Snap.svg-based plotting with `.update(signals)` method

- **`lib.svg_plot(area, signals, opts)`** - Alternative SVG plotter with configurable axes and ticks

- **Snap.svg Extensions** (lines 373-501):
  - `.drag_number(params)` - Draggable numeric parameter controls
  - `.wire_line(opts)` - Block diagram connection lines with directional arrows
  - `.signal_meter(opts)` - Real-time signal value displays

### Tutorial/Demo Pattern

Each tutorial step and demo follows a similar structure:

```javascript
(function StepX() {
  "use strict";

  // Setup: Initialize Snap canvas, signals, disturbances
  var p = Snap("#X-screen");
  var signals = lib.make_signals();
  var disturbance = lib.make_disturbance(difficulty, range);

  // Input handling: Mouse/slider for "handle" input
  handle.oninput = function() { /* update visualization */ };

  // Animation loop: Run simulation, collect data
  function animate() {
    if (running && counter < max_frames) {
      d = disturbance.next();
      h = Number(handle.value);
      c = h + d; // or more complex feedback equation

      // Record data after warm-up period (typically 300 frames)
      if (counter > 300) {
        signals.c.data.push(c);
      }

      counter++;
      lib.request_anim_frame(animate);
    } else {
      // Analysis: calculate correlations, RMS, etc.
    }
  }
}());
```

### GitHub Pages Deployment

The project uses path detection for dual deployment:

- **Localhost**: Base path is `/`
- **GitHub Pages**: Base path is `/pct-labs/`

This is implemented in `common/menu.html` (lines 18-31) and should be maintained for any new pages.

## Development Workflow

### Testing Locally

Since there's no build system, simply open HTML files in a browser:

```bash
# Start a local server (recommended for proper CORS handling)
python -m http.server 8000
# or
npx http-server
```

Then navigate to `http://localhost:8000/index.html`

### File Modification Guidelines

1. **Adding New Demos**: Follow the pattern in existing demos (`/demos/demo1/`, `/demos/demo2/`, etc.)
   - Each demo has: `index.html`, `demo*.js`, `style.css`
   - Include the common menu: `<div id="menulink"></div>` + menu script
   - Use responsive SVG wrapper if needed: `common/responsive-svg.js`

2. **Modifying `lib.js`**: This file is used by ALL tutorials and demos
   - Test changes across multiple demos before committing
   - The Snap.svg plugin section (lines 373+) extends `Element.prototype`

3. **Path References**: Always use relative paths compatible with GitHub Pages
   - Good: `href="./demos/demo1/index.html"`
   - Bad: `href="/demos/demo1/index.html"` (breaks on GitHub Pages)

### Common Patterns

**Correlation Analysis** (from `tutorial1.js` Step F):
```javascript
corr_ch.innerHTML = stat.pearson(signals.c.data, signals.h.data).toFixed(3);
```

**RMS Calculation** (from `lib.js`):
```javascript
lib.rms0(data_array)  // Root mean square distance from zero
lib.rmse(data_array, range)  // RMS as percentage of range
```

**Animation Timing**:
- Standard run: 2100 frames (~35 seconds at 60fps)
- Warm-up period: 300 frames (~5 seconds)
- Recording period: 1800 frames (~30 seconds)

## Important Notes

- **No Build Process**: All JavaScript is loaded directly via `<script>` tags
- **Legacy Code**: Tutorials contain verbatim text from Bill Powers' original 1980s programs
- **Handle Input**: Originally a physical device, now replaced with mouse/sliders
- **Mobile Debugging**: Eruda console is included on main pages for mobile testing
- **License**: MIT (specified in individual demo files)

## Common Tasks

### Adding a New Tutorial Step

1. Add section in tutorial HTML file with appropriate IDs
2. Add corresponding IIFE function in tutorial JS file
3. Use `lib.make_signals()` and `lib.Plot()` for data visualization
4. Follow the animate() pattern with 300-frame warmup

### Porting a New Demo from LCSIII

When implementing one of the missing demos:

1. **Read the chapter** - Start with the corresponding chapter file in `../LCSIIIChapters/` to understand the concepts and algorithms
2. **Review original source** - Check the Delphi source in `../LCS3Programs/LCS3Programs/Demo*-*/` for implementation details
3. **Create demo directory** - Follow the pattern: `demos/demo#/` with `index.html`, `demo#.js`, and `style.css`
4. **Use existing patterns** - Refer to demos 1-5 for common structures (Snap.svg, lib.js utilities, animation loops)
5. **Test thoroughly** - Ensure the JavaScript port produces the same behavior as the original Delphi version
6. **Update documentation** - Update `LCSIII_CHAPTER_DEMO_MAPPING.md` to mark the demo as completed

**Key considerations for specific demos:**
- **Ecoli (7-1)**: Requires 2D movement, gradient visualization, tumbling behavior
- **ThreeSys (7-2)**: 3D visualization, reorganization algorithm, orthogonality calculations
- **Arm demos (8-1, 8-2, 8-3)**: Multi-joint arm visualization, inverse kinematics, hierarchical control
- **Crowd (9-2)**: Multiple agent simulation, collision detection, configurable parameters
- **InvtPend (9-3)**: Physics simulation, hierarchical control levels, real-time visualization

### Updating Shared Styles

Edit `common/style.css` - affects all pages that include it.

### Debugging SVG Issues

Check viewBox settings in `lib.js` Plot constructor (lines 262-268). The Snap.svg wrapper ensures responsive scaling.

## External Resources

- **LCSIII Chapter Files**: `../LCSIIIChapters/*.txt` - Complete chapter text with demo descriptions
- **Original Delphi Source**: `../LCS3Programs/LCS3Programs/` - Original demo implementations
- **Chapter-Demo Mapping**: `LCSIII_CHAPTER_DEMO_MAPPING.md` - Complete mapping and status tracking
