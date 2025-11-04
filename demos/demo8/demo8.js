/**
 * Demo 8-1: Arm Control Reorganization
 * 14-dimensional control with E. coli reorganization
 *
 * Ported from Delphi source code by W.T. Powers and B.B. Abbott
 * Original: Demo8-1-ArmControlReorg
 *
 * @author Rick Marken (web port)
 * @license MIT
 */

(function() {
  'use strict';

  // ===== CONSTANTS =====
  const MAX_MATRIX = 14;
  const A360 = 4096 * 2;
  const TWO_PI = 2 * Math.PI;

  // Joint angle limits [min, max]
  const QI_LIMITS = [
    [-2000, 1800],   // 1. Shoulder Roll
    [-3000, 2700],   // 2. Shoulder Pitch
    [-1600, 2700],   // 3. Shoulder Yaw
    [-1768, 1600],   // 4. Elbow Pitch
    [-2048, 2048],   // 5. Forearm Roll
    [-1024, 1024],   // 6. Wrist Pitch
    [-600, 600],     // 7. Wrist Yaw
    [-1800, 1300],   // 8. Thumb 1 Roll
    [-500, 1400],    // 9. Thumb 1 Pitch
    [-400, 550],     // 10. Thumb 2 Pitch
    [-1000, 300],    // 11. Thumb 3 Pitch
    [-1024, 1050],   // 12. Fingers 1 Pitch
    [-1500, 1000],   // 13. Fingers 2 Pitch
    [-900, 600]      // 14. Fingers 3 Pitch
  ];

  const JOINT_NAMES = [
    'Shoulder Roll',
    'Shoulder Pitch',
    'Shoulder Yaw',
    'Elbow Pitch',
    'Forearm Roll',
    'Wrist Pitch',
    'Wrist Yaw',
    'Thumb 1 Roll',
    'Thumb 1 Pitch',
    'Thumb 2 Pitch',
    'Thumb 3 Pitch',
    'Fingers 1 Pitch',
    'Fingers 2 Pitch',
    'Fingers 3 Pitch'
  ];

  // ===== STATE VARIABLES =====
  const state = {
    running: false,
    firstTime: true,
    dt: 0.2,
    iters: 0,
    patPtr: 0,

    // Control system vectors [0..13] (using 0-indexing)
    Qi: new Array(MAX_MATRIX).fill(0),  // Joint angles
    P: new Array(MAX_MATRIX).fill(0),   // Perceptions
    E: new Array(MAX_MATRIX).fill(0),   // Errors
    O: new Array(MAX_MATRIX).fill(0),   // Outputs
    R: new Array(MAX_MATRIX).fill(0),   // References

    // Disturbances
    D: new Array(MAX_MATRIX).fill(0),
    D1: new Array(MAX_MATRIX).fill(0),
    D2: new Array(MAX_MATRIX).fill(0),

    // Error measures
    ErSq: new Array(MAX_MATRIX).fill(0),
    LastErSq: new Array(MAX_MATRIX).fill(0),

    // Matrices [i][j] where i = system, j = variable
    Wi: [],  // Input weights (diagonal)
    Wo: [],  // Output weights (reorganizing)
    InputCorrect: [],  // Reorganization directions

    // Reference pattern (pre-computed smooth pattern)
    Pattern: [],

    // Parameters
    Ko: 10 / MAX_MATRIX,  // Control gain
    GainReorg: 25 * 1.0e-7,  // Reorganization gain

    // Flags
    reorg: true,
    reorgOK: false,
    disturbances: true,
    jumpMode: false,
    smoothMode: true,
    constantMode: false,

    // Statistics
    totalError: 0,
    maxErSq: 1000,
    sumOut: 0,
    maxOutSq: 1000,
    ortho: 0,

    // Mouse interaction
    selectedSystem: -1,
    mouseDown: false
  };

  // ===== 3D RENDERING =====
  const iSin = new Array(A360 + 1);
  const iCos = new Array(A360 + 1);

  // Initialize sine/cosine lookup tables
  function makeSinCos() {
    for (let i = 0; i <= A360; i++) {
      const angle = TWO_PI * i / A360;
      iSin[i] = Math.sin(angle);
      iCos[i] = Math.cos(angle);
    }
  }

  // Arm segment geometry (from Arm.pas)
  const ArmSegXYZ = [
    {x: 0, y: 25, z: 22, next: 1},
    {x: 60, y: 23, z: 20, next: 1},
    {x: 100, y: 19, z: 17, next: 1},
    {x: 120, y: 22, z: 15, next: 1},
    {x: 140, y: 23, z: 16, next: 1},
    {x: 150, y: 21, z: 15, next: 1},
    {x: 170, y: 19, z: 15, next: 1},
    {x: 200, y: 15, z: 12, next: 1},
    {x: 220, y: 14, z: 10, next: 1},
    {x: 240, y: 16, z: 10, next: 5},
    {x: 240, y: 8, z: 10, next: 1},
    {x: 255, y: 8, z: 10, next: 1},
    {x: 270, y: 9, z: 8, next: 1},
    {x: 285, y: 5, z: 6, next: 0},
    {x: 275, y: 25, z: 6, next: 1},
    {x: 300, y: 22, z: 7, next: 1},
    {x: 315, y: 18, z: 5, next: 1},
    {x: 325, y: 15, z: 5, next: 0}
  ];

  const NUM_W = 7;   // Number of segments around
  const NUM_H = 17;  // Number of segments along
  let armShape = [];

  // ===== INITIALIZATION =====
  function initMatrices() {
    // Initialize input weights (diagonal only)
    state.Wi = [];
    for (let i = 0; i < MAX_MATRIX; i++) {
      state.Wi[i] = [];
      for (let j = 0; j < MAX_MATRIX; j++) {
        state.Wi[i][j] = (i === j) ? 1.0 : 0.0;
      }
    }

    // Initialize output weights (near zero)
    state.Wo = [];
    for (let i = 0; i < MAX_MATRIX; i++) {
      state.Wo[i] = [];
      for (let j = 0; j < MAX_MATRIX; j++) {
        state.Wo[i][j] = 0.001;
      }
    }

    // Initialize reorganization directions (random)
    state.InputCorrect = [];
    for (let i = 0; i < MAX_MATRIX; i++) {
      state.InputCorrect[i] = [];
      for (let j = 0; j < MAX_MATRIX; j++) {
        state.InputCorrect[i][j] = 2.0 * (Math.random() - 0.5);
      }
    }

    // Clear outputs
    for (let i = 0; i < MAX_MATRIX; i++) {
      state.O[i] = 0;
    }
  }

  function makeSmoothPattern() {
    // Creates 100,000 values for smooth Tai Chi-like reference patterns
    state.Pattern = [];
    for (let i = 0; i < MAX_MATRIX; i++) {
      state.Pattern[i] = [];
    }

    for (let j = 0; j < 100000; j++) {
      const angle = j / 99999 * 4 * Math.PI;

      state.Pattern[0][j] = 1024.0;  // Shoulder Roll - constant
      state.Pattern[1][j] = -1024 + 1024 * Math.sin(angle);  // Shoulder Pitch
      state.Pattern[2][j] = 512 + 512 * Math.sin(angle + Math.PI / 4);  // Shoulder Yaw
      state.Pattern[3][j] = 312 - 1524 * (Math.sin(angle) + 0.2 * Math.sin(3 * angle));  // Elbow Pitch
      state.Pattern[4][j] = -1000 * Math.sin(angle - Math.PI / 4);  // Forearm Roll
      state.Pattern[5][j] = 0.0;  // Wrist Pitch
      state.Pattern[6][j] = 0.0;  // Wrist Yaw
      state.Pattern[7][j] = 0.0;  // Thumb 1 Roll
      state.Pattern[8][j] = 0.0;  // Thumb 1 Pitch
      state.Pattern[9][j] = 0.0;  // Thumb 2 Pitch
      state.Pattern[10][j] = 0.0;  // Thumb 3 Pitch
      state.Pattern[11][j] = 768.0;  // Fingers 1 Pitch
      state.Pattern[12][j] = 768.0;  // Fingers 2 Pitch
      state.Pattern[13][j] = 256.0;  // Fingers 3 Pitch
    }
  }

  function initSim() {
    state.iters = 0;
    state.patPtr = 0;
    state.firstTime = true;
    state.totalError = 1.0;
    state.maxErSq = 1000;
    state.maxOutSq = 1000;
    state.reorgOK = false;

    initMatrices();
    clearDisturbances();

    // Reset references to zero
    for (let i = 0; i < MAX_MATRIX; i++) {
      state.R[i] = 0;
    }
  }

  // ===== DISTURBANCE GENERATION =====
  function makeDisturbances() {
    // Triple-smoothed random disturbances
    for (let i = 0; i < MAX_MATRIX; i++) {
      state.D1[i] += 0.001 * (4000 * (Math.random() - 0.5) - state.D1[i]);
      state.D2[i] += 0.001 * (state.D1[i] - state.D2[i]);
      state.D[i] += 0.001 * (50 * state.D2[i] - state.D[i]);
    }
  }

  function clearDisturbances() {
    for (let i = 0; i < MAX_MATRIX; i++) {
      state.D[i] = 0;
      state.D1[i] = 0;
      state.D2[i] = 0;
    }
  }

  // ===== MATRIX OPERATIONS =====
  function matrixVectorMultiply(M, V1, V2) {
    // V2 = M * V1
    for (let i = 0; i < MAX_MATRIX; i++) {
      V2[i] = 0;
      for (let j = 0; j < MAX_MATRIX; j++) {
        V2[i] += M[i][j] * V1[j];
      }
    }
  }

  function vectorSubtract(A, B, C) {
    // C = A - B (with limits)
    for (let i = 0; i < MAX_MATRIX; i++) {
      C[i] = A[i] - B[i];
      if (C[i] > 2000) C[i] = 2000;
      else if (C[i] < -2000) C[i] = -2000;
    }
  }

  function vectorAdd(A, B, C) {
    // C = A + B
    for (let i = 0; i < MAX_MATRIX; i++) {
      C[i] = A[i] + B[i];
    }
  }

  function vectorIntegrate(A, B, K) {
    // B = B + 0.005 * (K*A - B) * dt
    for (let i = 0; i < MAX_MATRIX; i++) {
      B[i] += 0.005 * (K * A[i] - B[i]) * state.dt;
    }
  }

  // ===== CONTROL LOOPS =====
  function doControlLoops() {
    // Reorganization: adjust output weights
    if (state.reorg) {
      for (let i = 0; i < MAX_MATRIX; i++) {
        let emax = Math.sqrt(state.LastErSq[i]);
        if (emax > 100) emax = 100;
        for (let j = 0; j < MAX_MATRIX; j++) {
          state.Wo[i][j] += emax * state.GainReorg * state.InputCorrect[i][j];
        }
      }
    }

    // Perception: p = Wi * Qi
    const Temp = new Array(MAX_MATRIX).fill(0);
    matrixVectorMultiply(state.Wi, state.Qi, state.P);

    // Error: e = r - p
    vectorSubtract(state.R, state.P, state.E);

    // Output integration: o = o + Ko*int(e)
    vectorIntegrate(state.E, state.O, state.Ko);

    // Environmental effects: temp = Wo * o
    matrixVectorMultiply(state.Wo, state.O, Temp);

    // Add disturbances
    if (state.disturbances) {
      makeDisturbances();
    } else {
      clearDisturbances();
    }
    vectorAdd(Temp, state.D, state.Qi);

    // Apply joint limits
    for (let i = 0; i < MAX_MATRIX; i++) {
      const [min, max] = QI_LIMITS[i];
      if (state.Qi[i] < min) state.Qi[i] = min;
      else if (state.Qi[i] > max) state.Qi[i] = max;

      if (state.R[i] < min) state.R[i] = min;
      else if (state.R[i] > max) state.R[i] = max;
    }

    // Calculate error squared for each system
    state.totalError = 0;
    state.sumOut = 0;
    for (let i = 0; i < MAX_MATRIX; i++) {
      state.ErSq[i] = state.E[i] * state.E[i];
      state.totalError += state.ErSq[i];
      state.sumOut += state.O[i] * state.O[i];
    }
    state.totalError = Math.sqrt(state.totalError / MAX_MATRIX);
    state.sumOut = Math.sqrt(state.sumOut / MAX_MATRIX);

    // Update max values for display scaling
    if (state.maxErSq < state.totalError) state.maxErSq = state.totalError;
    if (state.maxOutSq < state.sumOut) state.maxOutSq = state.sumOut;

    // Reorganization: tumble if error increased
    if (state.reorgOK) {
      for (let i = 0; i < MAX_MATRIX; i++) {
        if (state.ErSq[i] >= state.LastErSq[i]) {
          // Tumble: randomize direction for this system
          for (let j = 0; j < MAX_MATRIX; j++) {
            state.InputCorrect[i][j] = 2.0 * (Math.random() - 0.5);
          }
        }
        state.LastErSq[i] = state.ErSq[i];
      }
      state.reorgOK = false;
    }
  }

  // ===== ORTHOGONALITY CALCULATION =====
  function testOrtho() {
    let sum1 = 0;  // Sum of squared diagonal elements
    let sum2 = 0;  // Sum of all squared elements

    for (let i = 0; i < MAX_MATRIX; i++) {
      for (let j = 0; j < MAX_MATRIX; j++) {
        const val = state.Wo[i][j] * state.Wo[i][j];
        if (i === j) sum1 += val;
        sum2 += val;
      }
    }

    state.ortho = (sum2 > 0) ? Math.sqrt(sum1 / sum2) : 0;
  }

  // ===== 3D ARM RENDERING =====
  function limitAngle(angle) {
    while (angle < 0) angle += A360;
    while (angle > A360) angle -= A360;
    return angle;
  }

  function makeArm() {
    // Generate arm geometry (cylindrical segments)
    armShape = [];
    const nFace = NUM_H * NUM_W;

    for (let j = 0; j < NUM_H; j++) {
      for (let i = 0; i < NUM_W; i++) {
        const face = {verts: [], color: 'rgb(250, 200, 150)'};

        for (let k = 0; k < 4; k++) {
          const seg = (k === 0 || k === 3) ? ArmSegXYZ[j] : ArmSegXYZ[j + ArmSegXYZ[j].next];
          if (seg) {
            const t = Math.round(A360 * (i + Math.floor(k / 2)) / NUM_W);
            const m = (j >= 10 && j <= 12) ? ArmSegXYZ[9].y : 0;

            face.verts.push({
              x3d: seg.x,
              y3d: m + Math.round(seg.y * iSin[t]),
              z3d: Math.round(seg.z * iCos[t])
            });
          }
        }

        if (face.verts.length === 4) {
          armShape.push(face);
        }
      }
    }
  }

  function rotate3D(shape, axis, angle, startAt, endAt, x0, y0, z0) {
    angle = limitAngle(angle);
    const ca = iCos[angle];
    const sa = iSin[angle];

    const startFace = startAt * NUM_W;
    const endFace = endAt * NUM_W;

    for (let i = startFace; i < endFace && i < shape.length; i++) {
      for (let j = 0; j < shape[i].verts.length; j++) {
        const v = shape[i].verts[j];
        const x = v.x3d - x0;
        const y = v.y3d - y0;
        const z = v.z3d - z0;

        let xp, yp, zp;
        if (axis === 'x') {
          xp = x;
          yp = Math.round(ca * y + sa * z);
          zp = Math.round(-sa * y + ca * z);
        } else if (axis === 'y') {
          xp = Math.round(ca * x + sa * z);
          yp = y;
          zp = Math.round(-sa * x + ca * z);
        } else if (axis === 'z') {
          xp = Math.round(ca * x + sa * y);
          yp = Math.round(-sa * x + ca * y);
          zp = z;
        }

        v.x3d = xp + x0;
        v.y3d = yp + y0;
        v.z3d = zp + z0;
      }
    }
  }

  function operateArm() {
    // Apply all joint rotations to arm geometry
    makeArm();

    // Map state.Qi to joint angles (converting indices)
    const ShldR = Math.round(state.Qi[0]);
    const ShldP = -Math.round(state.Qi[1]);
    const ShldY = Math.round(state.Qi[2]);
    const ElbowP = Math.round(state.Qi[3]);
    const ForeR = Math.round(state.Qi[4]);
    const WrP = Math.round(state.Qi[5]);
    const WrY = Math.round(state.Qi[6]);
    const Th1R = Math.round(state.Qi[7]);
    const Th1P = Math.round(state.Qi[8]);
    const Th2P = Math.round(state.Qi[9]);
    const Th3P = Math.round(state.Qi[10]);
    const F1P = Math.round(state.Qi[11]);
    const F2P = Math.round(state.Qi[12]);
    const F3P = Math.round(state.Qi[13]);

    // Apply rotations in order (from fingertips to shoulder)
    rotate3D(armShape, 'y', -512 + F3P, 16, 17, ArmSegXYZ[16].x, 0, 0);
    rotate3D(armShape, 'y', -1024 + F2P, 15, 17, ArmSegXYZ[15].x, 0, 0);
    rotate3D(armShape, 'y', -1024 + F1P, 14, 17, ArmSegXYZ[14].x, 0, 0);
    rotate3D(armShape, 'y', 256 - Th3P, 12, 13, ArmSegXYZ[12].x, 0, 0);
    rotate3D(armShape, 'y', 512 - Th2P, 11, 13, ArmSegXYZ[11].x, 0, 0);
    rotate3D(armShape, 'y', -1324 - Th1P, 10, 13, ArmSegXYZ[9].x, 0, 0);
    rotate3D(armShape, 'x', -Th1R, 10, 13, ArmSegXYZ[9].x, 15, 0);
    rotate3D(armShape, 'z', 512, 10, 13, ArmSegXYZ[9].x, 0, 0);
    rotate3D(armShape, 'y', WrY, 9, 17, ArmSegXYZ[9].x, 0, 0);
    rotate3D(armShape, 'z', WrP, 9, 17, ArmSegXYZ[9].x, 0, 0);
    rotate3D(armShape, 'x', -2048 + ForeR, 9, 17, ArmSegXYZ[9].x, 0, 0);
    rotate3D(armShape, 'y', -1536 + ElbowP, 3, 17, ArmSegXYZ[3].x, 0, 0);
    rotate3D(armShape, 'x', 1024 + ShldR, 0, 17, ArmSegXYZ[0].x, 0, 0);
    rotate3D(armShape, 'z', ShldP, 0, 17, ArmSegXYZ[0].x, 0, 0);
    rotate3D(armShape, 'y', 2560 + ShldY, 0, 17, ArmSegXYZ[0].x, 0, 0);
  }

  function projectFaces(canvas) {
    const screenDistance = 1000;
    const scale = 1.2;

    for (let i = 0; i < armShape.length; i++) {
      for (let j = 0; j < armShape[i].verts.length; j++) {
        const v = armShape[i].verts[j];
        const d = scale * v.z3d;
        const denom = (screenDistance + d !== 0) ? (screenDistance + d) : 1;

        v.x2d = Math.round(scale * v.x3d * screenDistance / denom);
        v.y2d = Math.round(scale * v.y3d * screenDistance / denom);
      }
    }
  }

  function showFaces(ctx, canvas) {
    // Sort faces by average z-depth (painter's algorithm)
    const sorted = armShape.slice().sort((a, b) => {
      const avgA = a.verts.reduce((sum, v) => sum + v.z3d, 0) / a.verts.length;
      const avgB = b.verts.reduce((sum, v) => sum + v.z3d, 0) / b.verts.length;
      return avgB - avgA;  // Far to near
    });

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < sorted.length; i++) {
      const face = sorted[i];
      if (face.verts.length < 3) continue;

      ctx.beginPath();
      ctx.moveTo(cx + face.verts[0].x2d, cy - face.verts[0].y2d);
      for (let j = 1; j < face.verts.length; j++) {
        ctx.lineTo(cx + face.verts[j].x2d, cy - face.verts[j].y2d);
      }
      ctx.closePath();

      ctx.fillStyle = face.color;
      ctx.strokeStyle = face.color;
      ctx.fill();
      ctx.stroke();
    }
  }

  // ===== CONTROL SYSTEM DISPLAY =====
  function drawControlSystems(ctx, canvas) {
    const legendSpace = 150;
    const xScale = 8192 / (canvas.width - legendSpace);
    const midX = legendSpace + (canvas.width - legendSpace) / 2;
    const yInc = canvas.height / (MAX_MATRIX + 3);
    const yMargin = yInc * MAX_MATRIX;
    const radR = 4, radP = 5, radD = 6;

    // Clear background
    ctx.fillStyle = '#98d8c8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw legend
    ctx.fillStyle = '#f5f5dc';
    ctx.fillRect(0, yMargin, canvas.width, canvas.height - yMargin);

    // Draw labels and zero line
    ctx.font = '12px Arial';
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#999';
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(midX, 0);
    ctx.lineTo(midX, yMargin);
    ctx.stroke();

    for (let i = 0; i < MAX_MATRIX; i++) {
      const y = yInc * (i + 0.5);

      // Label
      ctx.fillText(`${i + 1}   ${JOINT_NAMES[i]}`, 5, y + 5);

      // Separator
      ctx.strokeStyle = '#ccc';
      ctx.beginPath();
      ctx.moveTo(0, y - yInc / 2);
      ctx.lineTo(canvas.width, y - yInc / 2);
      ctx.stroke();

      // Draw circles: D (navy), P (green), R (red)
      const dX = midX - state.D[i] / xScale;
      const pX = midX - state.P[i] / xScale;
      const rX = midX - state.R[i] / xScale;

      // Disturbance (navy, largest)
      ctx.strokeStyle = 'navy';
      ctx.fillStyle = 'navy';
      ctx.beginPath();
      ctx.arc(dX, y, radD, 0, TWO_PI);
      ctx.stroke();

      // Perception (green, medium)
      ctx.strokeStyle = 'green';
      ctx.fillStyle = 'green';
      ctx.beginPath();
      ctx.arc(pX, y, radP, 0, TWO_PI);
      ctx.stroke();

      // Reference (red, smallest)
      ctx.strokeStyle = 'red';
      ctx.fillStyle = 'red';
      ctx.beginPath();
      ctx.arc(rX, y, radR, 0, TWO_PI);
      ctx.stroke();
    }
  }

  // ===== CHECKERBOARD DISPLAY =====
  function drawCheckerboard(ctx, canvas) {
    const xOff = 100;
    const yOff = 50;
    const cellSize = (Math.min(canvas.width - xOff, canvas.height - yOff)) / MAX_MATRIX;

    ctx.fillStyle = '#f5f5dc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Find max absolute weight
    let max = 4;  // Minimum threshold
    for (let i = 0; i < MAX_MATRIX; i++) {
      for (let j = 0; j < MAX_MATRIX; j++) {
        if (Math.abs(state.Wo[i][j]) > max) {
          max = Math.abs(state.Wo[i][j]);
        }
      }
    }

    // Draw cells
    for (let i = 0; i < MAX_MATRIX; i++) {
      for (let j = 0; j < MAX_MATRIX; j++) {
        const bright = Math.round(255 * Math.abs(state.Wo[i][j]) / max);
        const x = xOff + j * cellSize;
        const y = yOff + i * cellSize;

        ctx.fillStyle = `rgb(${bright}, ${bright}, ${bright})`;
        ctx.fillRect(x, y, cellSize, cellSize);

        ctx.strokeStyle = '#333';
        ctx.strokeRect(x, y, cellSize, cellSize);
      }
    }

    // Draw labels
    ctx.font = '12px Arial';
    ctx.fillStyle = '#000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Column labels (environmental variables)
    ctx.fillText('To Environmental Variable', canvas.width / 2, 20);
    for (let i = 0; i < MAX_MATRIX; i++) {
      ctx.fillText((i + 1).toString(), xOff + i * cellSize + cellSize / 2, 35);
    }

    // Row labels (control systems)
    ctx.textAlign = 'right';
    ctx.fillText('From', 60, yOff + cellSize * 6);
    ctx.fillText('System', 60, yOff + cellSize * 7);
    for (let i = 0; i < MAX_MATRIX; i++) {
      ctx.fillText((i + 1).toString(), xOff - 10, yOff + i * cellSize + cellSize / 2);
    }
  }

  // ===== ERROR PLOT =====
  let errorPlotData = [];
  let errorPlotIndex = 0;
  const ERROR_PLOT_WIDTH = 5000;  // 5000 points before scrolling

  function drawErrorPlot(ctx, canvas) {
    const xMargin = 80;
    const yBorder = canvas.height / 25;
    const kErr = (canvas.height - 2 * yBorder) / Math.log(100);

    // Clear
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw log scale
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 1;
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#000';

    const scales = [0.1, 1, 10, 100];
    for (let i = 0; i < scales.length; i++) {
      const val = scales[i];
      const y = canvas.height - yBorder - kErr * Math.log(val);

      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width - xMargin, y);
      ctx.stroke();

      ctx.fillText(val.toFixed(1), canvas.width - xMargin + 10, y + 4);
    }

    // Plot error data
    if (errorPlotData.length > 0) {
      ctx.strokeStyle = 'green';
      ctx.lineWidth = 2;
      ctx.beginPath();

      const startIdx = Math.max(0, errorPlotData.length - ERROR_PLOT_WIDTH);
      const xScale = (canvas.width - xMargin) / Math.min(errorPlotData.length, ERROR_PLOT_WIDTH);

      for (let i = 0; i < errorPlotData.length - startIdx; i++) {
        const err = errorPlotData[startIdx + i];
        const x = i * xScale;
        const y = canvas.height - yBorder - kErr * Math.log(err);

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.stroke();
    }
  }

  // ===== REFERENCE SIGNAL GENERATION =====
  function updateReferences() {
    if (state.smoothMode) {
      // Use smooth pre-computed pattern
      state.patPtr++;
      if (state.patPtr >= 100000) state.patPtr = 0;

      for (let i = 0; i < MAX_MATRIX; i++) {
        state.R[i] = state.Pattern[i][state.patPtr];
      }
    } else if (state.jumpMode && state.iters % 5000 === 0) {
      // Jump to random values
      for (let i = 0; i < MAX_MATRIX; i++) {
        const [min, max] = QI_LIMITS[i];
        state.R[i] = min + 10 + Math.random() * (max - min - 20);
      }
    }
    // In constant mode, references don't change (manual control)
  }

  // ===== UI UPDATES =====
  function updateStats() {
    document.getElementById('iters-value').textContent = state.iters.toString();

    const pctError = (state.maxErSq !== 0) ? (100 * state.totalError / state.maxErSq).toFixed(1) : '0.0';
    document.getElementById('error-value').textContent = pctError + '%';

    const pctOutput = (state.maxOutSq !== 0) ? (100 * state.sumOut / state.maxOutSq).toFixed(1) : '0.0';
    document.getElementById('output-value').textContent = pctOutput + '%';

    document.getElementById('ortho-value').textContent = state.ortho.toFixed(2);

    document.getElementById('status-text').textContent = state.running ? 'Running' : 'Paused';
  }

  // ===== ANIMATION LOOP =====
  function animate() {
    if (!state.running) return;

    // Step model
    doControlLoops();
    updateReferences();
    state.iters++;

    // Update displays at different rates
    if (state.iters % 60 === 0) {
      state.reorgOK = true;  // Enable reorganization check

      // Update arm display
      operateArm();
      projectFaces(canvasArm);
      showFaces(ctxArm, canvasArm);

      // Update control systems
      drawControlSystems(ctxControl, canvasControl);

      updateStats();
    }

    if (state.iters % 500 === 0) {
      // Update checkerboard
      drawCheckerboard(ctxWeight, canvasWeight);
      testOrtho();
    }

    if (state.iters % 5000 === 0) {
      // Add point to error plot
      const pctError = (state.maxErSq !== 0) ? (100 * state.totalError / state.maxErSq) : 0.1;
      errorPlotData.push(Math.max(0.1, pctError));
      drawErrorPlot(ctxError, canvasError);
    }

    requestAnimationFrame(animate);
  }

  // ===== EVENT HANDLERS =====
  function setupEventHandlers() {
    // Run/Pause/Reset buttons
    document.getElementById('run-btn').addEventListener('click', () => {
      if (state.firstTime) {
        state.firstTime = false;
        state.maxErSq = 0;
        state.maxOutSq = 0;
      }
      state.running = true;
      animate();
    });

    document.getElementById('pause-btn').addEventListener('click', () => {
      state.running = false;
    });

    document.getElementById('reset-btn').addEventListener('click', () => {
      state.running = false;
      initSim();
      errorPlotData = [];

      // Redraw all displays
      drawControlSystems(ctxControl, canvasControl);
      drawCheckerboard(ctxWeight, canvasWeight);
      drawErrorPlot(ctxError, canvasError);

      operateArm();
      projectFaces(canvasArm);
      showFaces(ctxArm, canvasArm);

      updateStats();
    });

    // Reference mode
    document.querySelectorAll('input[name="ref-mode"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        state.jumpMode = (e.target.value === 'jump');
        state.smoothMode = (e.target.value === 'smooth');
        state.constantMode = (e.target.value === 'constant');
      });
    });

    // Reorganization
    document.querySelectorAll('input[name="reorg"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        state.reorg = (e.target.value === 'on');
      });
    });

    // Disturbances
    document.querySelectorAll('input[name="dist"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        state.disturbances = (e.target.value === 'on');
      });
    });

    // Gains
    document.getElementById('reorg-gain').addEventListener('input', (e) => {
      const val = parseInt(e.target.value);
      state.GainReorg = val * 1.0e-7;
      document.getElementById('reorg-gain-value').textContent = val;
    });

    document.getElementById('control-gain').addEventListener('input', (e) => {
      const val = parseInt(e.target.value);
      state.Ko = val / MAX_MATRIX;
      document.getElementById('control-gain-value').textContent = val;
    });

    // Orthogonalize button
    document.getElementById('ortho-btn').addEventListener('click', () => {
      for (let i = 0; i < MAX_MATRIX; i++) {
        for (let j = 0; j < MAX_MATRIX; j++) {
          state.Wo[i][j] = (i === j) ? 10.0 : 0.0;
        }
      }
      drawCheckerboard(ctxWeight, canvasWeight);
      testOrtho();
      updateStats();
    });

    // Manual reference control (mouse drag in constant mode)
    canvasControl.addEventListener('mousedown', (e) => {
      if (!state.constantMode) return;

      const rect = canvasControl.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const yInc = canvasControl.height / (MAX_MATRIX + 3);

      state.selectedSystem = Math.floor(y / yInc);
      if (state.selectedSystem >= MAX_MATRIX) state.selectedSystem = -1;
      state.mouseDown = true;
    });

    canvasControl.addEventListener('mousemove', (e) => {
      if (!state.mouseDown || state.selectedSystem < 0 || !state.constantMode) return;

      const rect = canvasControl.getBoundingClientRect();
      const x = e.clientX - rect.top;
      const legendSpace = 150;
      const xScale = 8192 / (canvasControl.width - legendSpace);
      const midX = legendSpace + (canvasControl.width - legendSpace) / 2;

      state.R[state.selectedSystem] = (midX - x) * xScale;

      const [min, max] = QI_LIMITS[state.selectedSystem];
      if (state.R[state.selectedSystem] < min) state.R[state.selectedSystem] = min;
      else if (state.R[state.selectedSystem] > max) state.R[state.selectedSystem] = max;

      if (!state.running) {
        drawControlSystems(ctxControl, canvasControl);
      }
    });

    canvasControl.addEventListener('mouseup', () => {
      state.mouseDown = false;
      state.selectedSystem = -1;
    });
  }

  // ===== INITIALIZATION =====
  const canvasArm = document.getElementById('arm-canvas');
  const ctxArm = canvasArm.getContext('2d');

  const canvasControl = document.getElementById('control-sys-canvas');
  const ctxControl = canvasControl.getContext('2d');

  const canvasWeight = document.getElementById('weight-matrix-canvas');
  const ctxWeight = canvasWeight.getContext('2d');

  const canvasError = document.getElementById('error-plot-canvas');
  const ctxError = canvasError.getContext('2d');

  // Initialize
  makeSinCos();
  makeSmoothPattern();
  initSim();
  setupEventHandlers();

  // Initial display
  drawControlSystems(ctxControl, canvasControl);
  drawCheckerboard(ctxWeight, canvasWeight);
  drawErrorPlot(ctxError, canvasError);

  operateArm();
  projectFaces(canvasArm);
  showFaces(ctxArm, canvasArm);

  updateStats();

})();
