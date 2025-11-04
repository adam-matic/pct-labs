/**
 * Demo 11: Square Circle
 * LCSIII Demo 9-1
 *
 * Demonstrates that we control perceptions, not actions.
 * When you trace a square with the white dot, your mouse actually moves in a circle!
 *
 * Original program by William T. Powers and Bruce B. Abbott
 * JavaScript port for PCT Labs
 *
 * License: MIT
 */

(function SquareCircle() {
    "use strict";

    // Canvas setup
    const canvas = document.getElementById('display-canvas');
    const ctx = canvas.getContext('2d');
    const statusText = document.getElementById('status-text');

    // Constants
    const CANVAS_WIDTH = 1000;
    const CANVAS_HEIGHT = 700;
    const R = 200; // Radius of circle/triangle, half-width of square
    const Kr = Math.PI / 180; // Degrees to radians conversion

    // Set canvas size
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;

    const HCenter = CANVAS_WIDTH / 2;
    const VCenter = CANVAS_HEIGHT / 2;

    // State variables
    let mouseX = HCenter;
    let mouseY = VCenter;
    let squareOn = true; // true = show square view, false = show circle view
    let both = false; // show both views superimposed
    let circleDraw = true; // true = circle template, false = triangle template
    let direct = false; // true = direct control (no transformation)

    // Control system variables
    let errInt = 100.0; // Integral of error (for PI controller)
    const dt = 0.01; // Time step
    const A = 1.0; // Aspect ratio

    // Off-screen canvases for double buffering
    const mouseCanvas = document.createElement('canvas');
    const squareCanvas = document.createElement('canvas');
    mouseCanvas.width = CANVAS_WIDTH;
    mouseCanvas.height = CANVAS_HEIGHT;
    squareCanvas.width = CANVAS_WIDTH;
    squareCanvas.height = CANVAS_HEIGHT;
    const mouseCtx = mouseCanvas.getContext('2d');
    const squareCtx = squareCanvas.getContext('2d');

    /**
     * Calculate radius to square edge at given angle
     */
    function radiusToSquare(theta) {
        let d;
        if ((theta >= 315 && theta < 360) || (theta >= 0 && theta < 45)) {
            d = R / Math.cos(Kr * theta);
        } else if (theta >= 45 && theta < 135) {
            d = R / Math.sin(Kr * theta);
        } else if (theta >= 135 && theta < 225) {
            d = -R / Math.cos(Kr * theta);
        } else if (theta >= 225 && theta < 315) {
            d = -R / Math.sin(Kr * theta);
        }
        return d;
    }

    /**
     * Calculate radius to triangle edge at given angle
     */
    function radiusToTriangle(theta) {
        let d;
        if ((theta >= 330 && theta < 360) || (theta >= 0 && theta < 90)) {
            d = R * Math.sin(Kr * 30) / Math.sin(Kr * (60 + theta));
        } else if (theta >= 90 && theta < 210) {
            d = R * Math.sin(Kr * 30) / Math.sin(Kr * (theta - 60));
        } else if (theta >= 210 && theta < 330) {
            d = -R * Math.sin(Kr * 30) / Math.sin(Kr * theta);
        }
        return d;
    }

    /**
     * Draw circle template on mouse canvas
     */
    function drawCircle(r, color) {
        mouseCtx.strokeStyle = color;
        mouseCtx.lineWidth = 3;
        mouseCtx.beginPath();
        mouseCtx.ellipse(HCenter, VCenter, A * r, r, 0, 0, 2 * Math.PI);
        mouseCtx.stroke();

        if (direct) {
            mouseCtx.fillStyle = 'white';
            mouseCtx.font = '20px Arial';
            mouseCtx.textAlign = 'center';
            mouseCtx.fillText('DIRECT', HCenter, VCenter);
        }
    }

    /**
     * Draw triangle template on mouse canvas
     */
    function drawTriangle(r, color) {
        mouseCtx.strokeStyle = color;
        mouseCtx.lineWidth = 3;
        mouseCtx.beginPath();
        mouseCtx.moveTo(HCenter, VCenter - r);
        mouseCtx.lineTo(HCenter - A * r * Math.sin(Kr * 60), VCenter + r * Math.cos(Kr * 60));
        mouseCtx.lineTo(HCenter + A * r * Math.sin(Kr * 60), VCenter + r * Math.cos(Kr * 60));
        mouseCtx.closePath();
        mouseCtx.stroke();

        if (direct) {
            mouseCtx.fillStyle = 'white';
            mouseCtx.font = '20px Arial';
            mouseCtx.textAlign = 'center';
            mouseCtx.fillText('DIRECT', HCenter, VCenter);
        }
    }

    /**
     * Clear and initialize screen
     */
    function screenInit() {
        // Clear mouse canvas
        mouseCtx.fillStyle = 'black';
        mouseCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Clear square canvas and draw square
        squareCtx.fillStyle = 'black';
        squareCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        squareCtx.strokeStyle = 'red';
        squareCtx.lineWidth = 4;
        squareCtx.strokeRect(HCenter - A * R, VCenter - R, 2 * A * R, 2 * R);

        if (direct) {
            squareCtx.fillStyle = 'white';
            squareCtx.font = '20px Arial';
            squareCtx.textAlign = 'center';
            squareCtx.fillText('DIRECT', HCenter, VCenter);
        }

        // Draw template on mouse canvas
        if (circleDraw) {
            drawCircle(R, 'yellow');
        } else {
            drawTriangle(R, 'yellow');
        }

        // Reset integral
        errInt = 100.0;

        // Update status text
        updateStatusText();
    }

    /**
     * Update status text based on current mode
     */
    function updateStatusText() {
        let mode = '';
        if (both) {
            mode = 'BOTH VIEWS';
        } else if (squareOn) {
            mode = 'SQUARE VIEW';
        } else {
            mode = circleDraw ? 'CIRCLE VIEW' : 'TRIANGLE VIEW';
        }

        if (direct) {
            mode += ' (DIRECT)';
        }

        statusText.textContent = mode;
    }

    /**
     * Trace the image - core control algorithm
     */
    function traceImage() {
        // Calculate angle and radius of mouse position
        const x = mouseX - HCenter;
        const y = VCenter - mouseY;
        let theta = (180 / Math.PI) * Math.atan2(y, x); // -180 to 180
        if (theta < 0) theta += 360; // 0 to 360

        // Calculate template radius at this angle
        const templateRadius = circleDraw ? R : radiusToTriangle(theta);

        // Calculate actual mouse radius
        const mouseRadius = Math.sqrt(x * x + y * y);

        // Error: difference between mouse radius and template radius
        const err = mouseRadius - templateRadius;

        // Integrate error (with windup protection)
        errInt += err * dt;
        if (errInt > 0.5 * R) errInt = 0.5 * R;
        else if (errInt < 0.1 * R) errInt = 0.1 * R;

        // Calculate square radius using PI controller
        let squareRadius;
        const rad2Square = radiusToSquare(theta);

        if (!direct) {
            // Normal mode: PI control transforms circle/triangle movement into square position
            squareRadius = 3.0 * errInt + 0.7 * err;
        } else {
            // Direct mode: mouse directly controls white dot (no transformation)
            squareRadius = rad2Square + err;
        }

        if (squareRadius < 0) squareRadius = 0;

        // Draw traces on both canvases
        // Cyan dot on mouse canvas (shows actual mouse position)
        const mX = mouseX;
        const mY = mouseY;
        mouseCtx.fillStyle = 'cyan';
        mouseCtx.beginPath();
        mouseCtx.arc(mX, mY, 2, 0, 2 * Math.PI);
        mouseCtx.fill();

        // White dot on square canvas (shows controlled position)
        const sX = HCenter + squareRadius * Math.cos(Kr * theta);
        const sY = VCenter - squareRadius * Math.sin(Kr * theta);
        squareCtx.fillStyle = 'white';
        squareCtx.lineWidth = 4;
        squareCtx.beginPath();
        squareCtx.arc(sX, sY, 1, 0, 2 * Math.PI);
        squareCtx.fill();
    }

    /**
     * Render the display
     */
    function render() {
        // Clear main canvas
        ctx.fillStyle = 'black';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Draw appropriate view(s)
        if (both) {
            // Composite both views
            ctx.globalAlpha = 0.8;
            ctx.drawImage(mouseCanvas, 0, 0);
            ctx.drawImage(squareCanvas, 0, 0);
            ctx.globalAlpha = 1.0;
        } else if (squareOn) {
            ctx.drawImage(squareCanvas, 0, 0);
        } else {
            ctx.drawImage(mouseCanvas, 0, 0);
        }
    }

    /**
     * Mouse move handler
     */
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        mouseX = (e.clientX - rect.left) * scaleX;
        mouseY = (e.clientY - rect.top) * scaleY;
    });

    /**
     * Keyboard handler
     */
    document.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();

        switch (key) {
            case 'v':
                // Toggle square/circle view
                squareOn = !squareOn;
                both = false;
                updateStatusText();
                render();
                break;

            case 'b':
                // Toggle both views
                both = !both;
                updateStatusText();
                render();
                break;

            case ' ':
                // Clear trails
                e.preventDefault();
                screenInit();
                render();
                break;

            case 'c':
                // Circle template
                circleDraw = true;
                screenInit();
                render();
                break;

            case 't':
                // Triangle template
                circleDraw = false;
                screenInit();
                render();
                break;

            case 'd':
                // Toggle direct mode
                direct = !direct;
                screenInit();
                render();
                break;
        }
    });

    /**
     * Animation loop
     */
    function animate() {
        traceImage();
        render();
        requestAnimationFrame(animate);
    }

    // Initialize and start
    screenInit();
    render();
    animate();

    console.log('SquareCircle demo loaded. Use keyboard controls:');
    console.log('  V - Toggle Square/Circle view');
    console.log('  B - Show Both views');
    console.log('  Space - Clear trails');
    console.log('  C - Circle template');
    console.log('  T - Triangle template');
    console.log('  D - Toggle Direct mode');

}());
