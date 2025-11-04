/**
 * Demo 8-3: Arm Tracking Target
 * Three-Level Hierarchical Control of Visual Relationships
 *
 * Ported from Delphi source code by W.T. Powers and B.B. Abbott
 * Original: Demo8-3-ArmTrackTarget
 *
 * @author Rick Marken (web port)
 * @license MIT
 */

(function() {
  'use strict';

  // ===== CONSTANTS =====
  const MAX_LEV1_SYS = 14;
  const MAX_LEV2_SYS = 6;
  const A360 = 4096 * 2;
  const TWO_PI = 2 * Math.PI;
  const PI = Math.PI;

  // Joint angle limits in radians (converted from Delphi)
  const QI_LIMITS = [
    [-PI/2, PI/2],           // 1. Shoulder Yaw
    [-0.5*PI, 0.7*PI],       // 2. Shoulder Pitch
    [-PI/2, PI/2],           // 3. Shoulder Roll
    [0, 0.75*PI],            // 4. Elbow Pitch
    [-PI/2, PI/2],           // 5. Forearm Roll
    [-PI/2, PI/4],           // 6. Wrist Pitch
    [-PI/8, PI/4],           // 7. Wrist Yaw
    [-PI/2, PI/2],           // 8. Thumb 1 Yaw
    [-PI/8, 0.4*PI],         // 9. Thumb 1 Pitch
    [-PI/8, PI/8],           // 10. Thumb 2 Pitch
    [0, PI/4],               // 11. Thumb 3 Pitch
    [0, PI/2],               // 12. Finger 1 Pitch
    [0, PI/2],               // 13. Finger 2 Pitch
    [0, PI/4]                // 14. Finger 3 Pitch
  ];

  const JOINT_NAMES = [
    'Shoulder Yaw',
    'Shoulder Pitch',
    'Shoulder Roll',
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
    dt: 1/60.0,  // 60 Hz update rate
    iters: 0,

    // Level 1 control systems (14 joint angles)
    CSysLev1: [],  // Array of control system objects

    // Level 2 perceptions and references
    reach: 0,
    reachRef: 250,  // Controlled by Level 3
    handElev: 0,
    handElevRef: 0,  // Controlled by Level 3
    handLateral: 0,
    handLateralRef: 0,  // Controlled by Level 3
    handPitch: 0,
    handPitchRef: 0,
    handYaw: 0,
    handYawRef: 0,
    handRoll: 0,
    handRollRef: 0,

    // Level 1 direct control (for Shoulder Roll)
    shoulderRoll: 0,

    // Level 3: Target tracking
    targetX: 275,
    targetY: 0,
    targetZ: 0,
    targetXError: 0,
    targetYError: 0,
    targetZError: 0,

    // Control gains
    Ko: 0.3,
    Kv: 130.0,
    Kd: 0.0,

    // View angles
    viewX: 0,
    viewY: 0,

    // Critical 3D points (computed from arm geometry)
    shoulder: {x3d: 0, y3d: 0, z3d: 0},
    fingerTip: {x3d: 0, y3d: 0, z3d: 0},
    wristBase: {x3d: 0, y3d: 0, z3d: 0},
    knuckleBase: {x3d: 0, y3d: 0, z3d: 0},
    palmRight: {x3d: 0, y3d: 0, z3d: 0},
    palmLeft: {x3d: 0, y3d: 0, z3d: 0},
    target: {x3d: 0, y3d: 0, z3d: 0, x2d: 0, y2d: 0}
  };

  // ===== 3D RENDERING =====
  const iSin = new Array(A360 + 1);
  const iCos = new Array(A360 + 1);

  function makeSinCos() {
    for (let i = 0; i <= A360; i++) {
      const angle = TWO_PI * i / A360;
      iSin[i] = Math.sin(angle);
      iCos[i] = Math.cos(angle);
    }
  }

  function toIntAngle(radians) {
    // Convert radians to integer index for sin/cos lookup
    let idx = Math.round((radians / TWO_PI) * A360);
    while (idx < 0) idx += A360;
    while (idx >= A360) idx -= A360;
    return idx;
  }

  // Arm segment geometry (same as demo8/demo9)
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

  const NUM_W = 8;   // Number of segments around
  const NUM_H = 17;  // Number of segments along
  let armShape = [];
  let targetShape = [];

  // ===== INITIALIZATION =====
  function initControl() {
    // Initialize Level 1 control systems
    state.CSysLev1 = [];
    for (let i = 0; i < MAX_LEV1_SYS; i++) {
      state.CSysLev1.push({
        v: 0,      // velocity
        m: 3.0,    // mass
        p: 0,      // position perception
        e: 0,      // position error
        ev: 0,     // velocity error
        r: 0,      // position reference
        rv: 0,     // velocity reference
        qi: 0,     // joint angle (integral of velocity)
        qo: 0,     // output (for display)
        f: 0,      // force output
        dist: 0,   // disturbance
        d: 0, d1: 0, d2: 0  // triple-smoothed disturbance
      });
    }

    // Set default gains (from Delphi Main.pas)
    state.Ko = 0.3;
    state.Kv = 130.0;
    state.Kd = 0.0;

    // Reset target position
    state.targetX = 275;
    state.targetY = 0;
    state.targetZ = 0;

    state.iters = 0;
  }

  // ===== DISTURBANCE GENERATION =====
  function makeDisturbances() {
    // Triple-smoothed random disturbances (from Delphi code)
    for (let i = 0; i < MAX_LEV1_SYS; i++) {
      const sys = state.CSysLev1[i];
      sys.d1 += 0.001 * (4000 * (Math.random() - 0.5) - sys.d1);
      sys.d2 += 0.001 * (sys.d1 - sys.d2);
      sys.d += 0.001 * (50 * sys.d2 - sys.d);
    }
  }

  function clearDisturbances() {
    for (let i = 0; i < MAX_LEV1_SYS; i++) {
      const sys = state.CSysLev1[i];
      sys.d = 0;
      sys.d1 = 0;
      sys.d2 = 0;
    }
  }

  // ===== LEVEL 3 CONTROL (NEW!) =====
  function level3Control() {
    // Set target position in 3D space
    state.target.x3d = state.targetX;
    state.target.y3d = state.targetY;
    state.target.z3d = state.targetZ;

    // Compute errors between fingertip and target
    state.targetXError = state.fingerTip.x3d - state.target.x3d;
    state.targetYError = state.fingerTip.y3d - state.target.y3d;
    state.targetZError = state.fingerTip.z3d - state.target.z3d;

    // Use errors to control Level 2 references (from Delphi Level3Control)
    // Note: ReachRef initially 250, then adjusted by X error
    state.reachRef = 250 - 15.0 * state.targetXError;
    if (state.reachRef > 1000) state.reachRef = 1000;
    if (state.reachRef < -1000) state.reachRef = -1000;

    // Hand elevation reference based on Y error
    state.handElevRef = -15.0 * state.targetYError;
    if (state.handElevRef > 900) state.handElevRef = 900;
    if (state.handElevRef < -900) state.handElevRef = -900;

    // Hand lateral reference based on Z error
    state.handLateralRef = -15.0 * state.targetZError;
    if (state.handLateralRef > 900) state.handLateralRef = 900;
    if (state.handLateralRef < -900) state.handLateralRef = -900;
  }

  // ===== LEVEL 2 CONTROL =====
  function level2Control() {
    // Compute Level 2 perceptions from 3D geometry
    const s = state.shoulder;
    const f = state.fingerTip;
    const w = state.wristBase;
    const k = state.knuckleBase;

    // 1. Reach - distance from shoulder to fingertip
    state.reach = Math.sqrt(
      Math.pow(f.x3d - s.x3d, 2) +
      Math.pow(f.y3d - s.y3d, 2) +
      Math.pow(f.z3d - s.z3d, 2)
    );

    // 2. Hand Elevation - vertical position
    state.handElev = f.y3d - s.y3d;

    // 3. Hand Lateral - horizontal position (z-axis)
    state.handLateral = f.z3d - s.z3d;

    // 4. Hand Pitch - hand orientation (up/down) - improved calculation
    const tempPitch = Math.hypot((k.x3d - w.x3d), (k.z3d - w.z3d));
    if (tempPitch !== 0) {
      state.handPitch = Math.atan2(k.y3d - w.y3d, tempPitch);
    }

    // 5. Hand Yaw - hand orientation (left/right) - improved calculation
    const tempYaw = Math.hypot((k.x3d - w.x3d), (k.y3d - w.y3d));
    state.handYaw = Math.atan2(k.z3d - w.z3d, tempYaw);

    // 6. Hand Roll - sum of shoulder roll + forearm roll
    state.handRoll = state.CSysLev1[2].qi + state.CSysLev1[4].qi;

    // Compute Level 2 errors
    const reachError = 0.5 * (state.reachRef - state.reach);
    const handElevError = 1.0 * (state.handElevRef - state.handElev);
    const handLateralError = 1.0 * (state.handLateralRef - state.handLateral);
    const handPitchError = 3000 * (state.handPitchRef - state.handPitch);
    const handYawError = 3000 * (state.handYawRef - state.handYaw);
    const handRollError = 3000 * (state.handRollRef - state.handRoll);
    const shoulderRollError = 1000 * (state.shoulderRoll - state.CSysLev1[2].qi);

    // Limit pitch and yaw errors
    function errLim(e, min, max) {
      if (e > max) return max;
      if (e < min) return min;
      return e;
    }
    const pitchErr = errLim(handPitchError, -500, 500);
    const yawErr = errLim(handYawError, -500, 500);

    // Compute sin/cos of hand roll for orientation control
    const sinR = Math.sin(state.handRoll);
    const cosR = Math.cos(state.handRoll);

    // Map Level 2 errors to Level 1 references (from Delphi Level2Control)
    state.CSysLev1[0].r = -handLateralError;  // Shoulder Yaw
    state.CSysLev1[1].r = -reachError - handElevError;  // Shoulder Pitch
    state.CSysLev1[2].r = shoulderRollError;  // Shoulder Roll
    state.CSysLev1[3].r = -2.0 * reachError;  // Elbow Pitch
    state.CSysLev1[4].r = handRollError;  // Forearm Roll
    state.CSysLev1[5].r = -pitchErr * sinR - yawErr * cosR;  // Wrist Pitch
    state.CSysLev1[6].r = yawErr * sinR - pitchErr * cosR;   // Wrist Yaw
  }

  // ===== LEVEL 1 CONTROL =====
  function level1Control() {
    // Mass-spring-damper control for each joint (from Delphi Level1Control)
    for (let i = 0; i < MAX_LEV1_SYS; i++) {
      const sys = state.CSysLev1[i];

      // Velocity error = reference velocity - damped actual velocity
      sys.ev = sys.rv - sys.v;

      // Output force = velocity error * gain
      sys.f = state.Kv * sys.ev;

      // Velocity = integral of forces / mass
      sys.v = sys.v + (sys.f / sys.m) * state.dt;

      // Limit velocity
      if (sys.v > 1000) sys.v = 1000;
      else if (sys.v < -1000) sys.v = -1000;

      // Position = integral of velocity
      sys.qi = sys.qi + sys.v * state.dt;

      // Limit position
      if (sys.qi > 3) sys.qi = 3;
      else if (sys.qi < -3) sys.qi = -3;

      // Perception = position
      sys.p = sys.qi;

      // Position error = reference - perception
      sys.e = sys.r - sys.p;

      // Velocity reference = position error * gain * dt
      sys.rv = sys.e * state.Ko * state.dt;
    }

    // Keep joint positions within physical limits
    for (let i = 0; i < MAX_LEV1_SYS; i++) {
      const sys = state.CSysLev1[i];
      const limits = QI_LIMITS[i];

      if (sys.qi < limits[0]) sys.qi = limits[0];
      else if (sys.qi > limits[1]) sys.qi = limits[1];

      if (sys.r < limits[0]) sys.r = limits[0];
      else if (sys.r > limits[1]) sys.r = limits[1];
    }
  }

  // ===== ARM GEOMETRY =====
  function makeArm() {
    armShape = [];

    for (let j = 0; j < NUM_H - 1; j++) {
      for (let i = 0; i < NUM_W; i++) {
        const face = {
          verts: [],
          color: '#f5deb3'  // tan color
        };

        // Create 4 vertices for this face
        for (let k = 0; k < 4; k++) {
          let segIdx, iOffset;
          if (k === 0 || k === 3) {
            segIdx = j;
            iOffset = (k === 0) ? i : ((i + 1) % NUM_W);
          } else {
            segIdx = j + 1;
            iOffset = (k === 1) ? i : ((i + 1) % NUM_W);
          }

          if (segIdx >= NUM_H) continue;
          const seg = ArmSegXYZ[segIdx];
          if (seg.next === 0 && k >= 1) continue;

          const angle = TWO_PI * iOffset / NUM_W;
          let yOffset = 0;

          // Offset thumb in y direction
          if (j >= 10 && j <= 12) {
            yOffset = ArmSegXYZ[9].y;
          } else if (j === 13) {
            yOffset = ArmSegXYZ[9].y;
          }

          face.verts.push({
            x3d: seg.x,
            y3d: yOffset + seg.y * Math.sin(angle),
            z3d: seg.z * Math.cos(angle),
            x2d: 0,
            y2d: 0
          });
        }

        if (face.verts.length === 4) {
          armShape.push(face);
        }
      }
    }
  }

  function makeTarget() {
    // Create a triangle target (from Delphi MakeTarget)
    targetShape = [];
    const R = 40;  // radius

    for (let i = 0; i < 3; i++) {
      const face = {
        verts: [],
        color: 'lime'
      };

      const t = 2.0 * PI / 3.0 * i + PI / 6;

      // Triangle vertices
      face.verts.push({
        x3d: state.targetX,
        y3d: R * Math.sin(t) + state.targetY,
        z3d: R * Math.cos(t) + state.targetZ,
        x2d: 0, y2d: 0
      });

      face.verts.push({
        x3d: state.targetX + 20,
        y3d: R * Math.sin(t) + state.targetY,
        z3d: R * Math.cos(t) + state.targetZ,
        x2d: 0, y2d: 0
      });

      face.verts.push({
        x3d: state.targetX + 20,
        y3d: R * Math.sin(t + 2 * PI / 3) + state.targetY,
        z3d: R * Math.cos(t + 2 * PI / 3) + state.targetZ,
        x2d: 0, y2d: 0
      });

      face.verts.push({
        x3d: state.targetX,
        y3d: R * Math.sin(t + 2 * PI / 3) + state.targetY,
        z3d: R * Math.cos(t + 2 * PI / 3) + state.targetZ,
        x2d: 0, y2d: 0
      });

      targetShape.push(face);
    }
  }

  function rotate3D(shape, axis, angle, startAt, endAt, x0, y0, z0) {
    const idx = toIntAngle(angle);
    const ca = iCos[idx];
    const sa = iSin[idx];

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
          yp = ca * y + sa * z;
          zp = -sa * y + ca * z;
        } else if (axis === 'y') {
          xp = ca * x + sa * z;
          yp = y;
          zp = -sa * x + ca * z;
        } else if (axis === 'z') {
          xp = ca * x + sa * y;
          yp = -sa * x + ca * y;
          zp = z;
        }

        v.x3d = xp + x0;
        v.y3d = yp + y0;
        v.z3d = zp + z0;
      }
    }
  }

  function rotateTargetForView(shape, axis, angle, x0, y0, z0) {
    const idx = toIntAngle(angle);
    const ca = iCos[idx];
    const sa = iSin[idx];

    for (let i = 0; i < shape.length; i++) {
      for (let j = 0; j < shape[i].verts.length; j++) {
        const v = shape[i].verts[j];
        const x = v.x3d - x0;
        const y = v.y3d - y0;
        const z = v.z3d - z0;

        let xp, yp, zp;
        if (axis === 'x') {
          xp = x;
          yp = ca * y + sa * z;
          zp = -sa * y + ca * z;
        } else if (axis === 'y') {
          xp = ca * x + sa * z;
          yp = y;
          zp = -sa * x + ca * z;
        } else if (axis === 'z') {
          xp = ca * x + sa * y;
          yp = -sa * x + ca * y;
          zp = z;
        }

        v.x3d = xp + x0;
        v.y3d = yp + y0;
        v.z3d = zp + z0;
      }
    }
  }

  function getCriticalPoints(shape) {
    // Extract critical 3D points for Level 2 perceptions
    const idx9 = 9 * NUM_W;
    const idx16 = 16 * NUM_W;

    // Wrist base (average of faces at segment 9)
    if (idx9 + 4 < shape.length) {
      state.wristBase.x3d = (shape[idx9].verts[0].x3d + shape[idx9 + 4].verts[0].x3d) / 2;
      state.wristBase.y3d = (shape[idx9].verts[0].y3d + shape[idx9 + 4].verts[0].y3d) / 2;
      state.wristBase.z3d = (shape[idx9].verts[0].z3d + shape[idx9 + 4].verts[0].z3d) / 2;

      // Knuckle base
      state.knuckleBase.x3d = (shape[idx9].verts[1].x3d + shape[idx9 + 4].verts[1].x3d) / 2;
      state.knuckleBase.y3d = (shape[idx9].verts[1].y3d + shape[idx9 + 4].verts[1].y3d) / 2;
      state.knuckleBase.z3d = (shape[idx9].verts[1].z3d + shape[idx9 + 4].verts[1].z3d) / 2;

      // Palm right
      state.palmRight.x3d = (shape[idx9].verts[0].x3d + shape[idx9 + 2].verts[0].x3d) / 2;
      state.palmRight.y3d = (shape[idx9].verts[0].y3d + shape[idx9 + 2].verts[0].y3d) / 2;
      state.palmRight.z3d = (shape[idx9].verts[0].z3d + shape[idx9 + 2].verts[0].z3d) / 2;

      // Palm left
      state.palmLeft.x3d = (shape[idx9].verts[0].x3d + shape[idx9 + 6].verts[0].x3d) / 2;
      state.palmLeft.y3d = (shape[idx9].verts[0].y3d + shape[idx9 + 6].verts[0].y3d) / 2;
      state.palmLeft.z3d = (shape[idx9].verts[0].z3d + shape[idx9 + 6].verts[0].z3d) / 2;
    }

    // Finger tip (from segment 16)
    if (idx16 + 4 < shape.length) {
      state.fingerTip.x3d = shape[idx16 + 4].verts[0].x3d;
      state.fingerTip.y3d = shape[idx16 + 4].verts[0].y3d;
      state.fingerTip.z3d = shape[idx16 + 4].verts[0].z3d;
    }

    // Shoulder (average of faces at segment 0)
    if (4 < shape.length) {
      state.shoulder.x3d = (shape[0].verts[0].x3d + shape[4].verts[0].x3d) / 2;
      state.shoulder.y3d = (shape[0].verts[0].y3d + shape[4].verts[0].y3d) / 2;
      state.shoulder.z3d = (shape[0].verts[0].z3d + shape[4].verts[0].z3d) / 2;
    }
  }

  function operateArm() {
    // Apply all joint rotations to arm geometry (from Delphi OperateArm procedure)
    makeArm();
    makeTarget();

    // Extract joint angles from control systems
    const ShldY = state.CSysLev1[0].qi;
    const ShldP = state.CSysLev1[1].qi;
    const ShldR = state.CSysLev1[2].qi;
    const ElbowP = state.CSysLev1[3].qi;
    const ForeR = state.CSysLev1[4].qi;
    const WrP = state.CSysLev1[5].qi;
    const WrY = state.CSysLev1[6].qi;
    const Th1R = state.CSysLev1[7].qi;
    const Th1P = state.CSysLev1[8].qi;
    const Th2P = state.CSysLev1[9].qi;
    const Th3P = state.CSysLev1[10].qi;
    const F1P = state.CSysLev1[11].qi;
    const F2P = state.CSysLev1[12].qi;
    const F3P = state.CSysLev1[13].qi;

    // Apply rotations in order (from fingertips to shoulder, matching Delphi code)
    rotate3D(armShape, 'y', F3P, 16, 17, ArmSegXYZ[16].x, 0, 0);
    rotate3D(armShape, 'y', F2P, 15, 17, ArmSegXYZ[15].x, 0, 0);
    rotate3D(armShape, 'y', F1P, 14, 17, ArmSegXYZ[14].x, 0, 0);
    rotate3D(armShape, 'y', 0.1 - Th3P, 12, 13, ArmSegXYZ[12].x, 0, 0);
    rotate3D(armShape, 'y', 0.2 - Th2P, 11, 13, ArmSegXYZ[11].x, 0, 0);
    rotate3D(armShape, 'y', -0.5 - Th1P, 10, 13, ArmSegXYZ[9].x, 0, 0);
    rotate3D(armShape, 'x', 0.2 - Th1R, 10, 13, ArmSegXYZ[9].x, 15, 0);
    rotate3D(armShape, 'z', 0.2, 10, 13, ArmSegXYZ[9].x, 0, 0);
    rotate3D(armShape, 'z', WrY, 9, 17, ArmSegXYZ[9].x, 0, 0);
    rotate3D(armShape, 'y', WrP, 9, 17, ArmSegXYZ[9].x, 0, 0);
    rotate3D(armShape, 'x', PI/2 + ForeR, 9, 17, ArmSegXYZ[9].x, 0, 0);
    rotate3D(armShape, 'y', ElbowP, 3, 17, ArmSegXYZ[3].x, 0, 0);
    rotate3D(armShape, 'x', -PI/2 + ShldR, 0, 17, ArmSegXYZ[0].x, 0, 0);
    rotate3D(armShape, 'z', ShldP, 0, 17, ArmSegXYZ[0].x, 0, 0);
    rotate3D(armShape, 'y', ShldY, 0, 17, ArmSegXYZ[0].x, 0, 0);

    // Get critical points for Level 2 control (BEFORE view rotation)
    getCriticalPoints(armShape);

    // Apply view rotation to arm
    rotate3D(armShape, 'y', state.viewX, 0, 17, ArmSegXYZ[0].x, 0, 0);
    rotate3D(armShape, 'x', state.viewY, 0, 17, ArmSegXYZ[0].x, 0, 0);

    // Apply view rotation to target
    rotateTargetForView(targetShape, 'y', state.viewX, ArmSegXYZ[0].x, 0, 0);
    rotateTargetForView(targetShape, 'x', state.viewY, ArmSegXYZ[0].x, 0, 0);
  }

  function projectFaces() {
    const screenDistance = 2400;
    const scale = 1.8;

    // Project arm
    for (let i = 0; i < armShape.length; i++) {
      for (let j = 0; j < armShape[i].verts.length; j++) {
        const v = armShape[i].verts[j];
        const d = scale * v.z3d;
        const denom = (screenDistance + d !== 0) ? (screenDistance + d) : 1;

        v.x2d = scale * v.x3d * screenDistance / denom;
        v.y2d = scale * v.y3d * screenDistance / denom;
      }
    }

    // Project target
    for (let i = 0; i < targetShape.length; i++) {
      for (let j = 0; j < targetShape[i].verts.length; j++) {
        const v = targetShape[i].verts[j];
        const d = scale * v.z3d;
        const denom = (screenDistance + d !== 0) ? (screenDistance + d) : 1;

        v.x2d = scale * v.x3d * screenDistance / denom;
        v.y2d = scale * v.y3d * screenDistance / denom;
      }
    }
  }

  function showFaces(ctx, canvas) {
    // Combine arm and target shapes for depth sorting
    const allShapes = [...armShape, ...targetShape];

    // Sort faces by average z-depth (painter's algorithm)
    const sorted = allShapes.slice().sort((a, b) => {
      const avgA = a.verts.reduce((sum, v) => sum + v.z3d, 0) / a.verts.length;
      const avgB = b.verts.reduce((sum, v) => sum + v.z3d, 0) / b.verts.length;
      return avgB - avgA;  // Far to near
    });

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    // Clear background
    ctx.fillStyle = '#c8e6c9';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw all faces (arm + target)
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
      ctx.strokeStyle = (face.color === 'lime') ? '#00aa00' : '#8b7355';
      ctx.lineWidth = 0.5;
      ctx.fill();
      ctx.stroke();
    }
  }

  // ===== MAIN LOOP =====
  function iterate() {
    operateArm();
    level3Control();
    level2Control();
    level1Control();

    state.iters++;
  }

  let lastTime = performance.now();
  let frameCount = 0;
  const targetFPS = 60;
  const frameInterval = 1000 / targetFPS;

  function animate() {
    if (!state.running) return;

    const currentTime = performance.now();
    const elapsed = currentTime - lastTime;

    if (elapsed >= frameInterval) {
      iterate();
      renderAll();
      lastTime = currentTime - (elapsed % frameInterval);
      frameCount++;
    }

    requestAnimationFrame(animate);
  }

  function renderAll() {
    const armCanvas = document.getElementById('arm-canvas');
    const armCtx = armCanvas.getContext('2d');

    projectFaces();
    showFaces(armCtx, armCanvas);

    updateStats();
    updateTargetPad();
  }

  function updateStats() {
    document.getElementById('status-text').textContent = state.running ? 'Running' : 'Paused';
    document.getElementById('iters-value').textContent = state.iters;
    document.getElementById('target-x-value').textContent = state.targetX.toFixed(0);
    document.getElementById('target-y-value').textContent = state.targetY.toFixed(0);
    document.getElementById('target-z-display').textContent = state.targetZ.toFixed(0);
  }

  // ===== TARGET PAD CONTROLS =====
  function updateTargetPad() {
    const canvas = document.getElementById('target-pad');
    const ctx = canvas.getContext('2d');

    // Clear
    ctx.fillStyle = '#b2dfdb';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw crosshairs
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();

    // Draw target position
    const x = canvas.width / 2 + state.targetZ * 0.5;
    const y = canvas.height / 2 - state.targetY * 0.5;

    ctx.fillStyle = 'lime';
    ctx.strokeStyle = '#00aa00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();
  }

  function handleTargetPadInteraction(e) {
    const canvas = document.getElementById('target-pad');
    const rect = canvas.getBoundingClientRect();

    let clientX, clientY;
    if (e.touches) {
      if (e.touches.length > 0) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        return;
      }
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    if (x >= 0 && x < canvas.width && y >= 0 && y < canvas.height) {
      state.targetZ = (x - canvas.width / 2) / 0.5;
      state.targetY = (canvas.height / 2 - y) / 0.5;

      // Clamp to reasonable ranges
      if (state.targetZ > 200) state.targetZ = 200;
      if (state.targetZ < -200) state.targetZ = -200;
      if (state.targetY > 200) state.targetY = 200;
      if (state.targetY < -200) state.targetY = -200;

      if (!state.running) {
        updateTargetPad();
      }
    }
  }

  // ===== UI CONTROLS =====
  function setupControls() {
    // Run/Pause/Reset buttons
    document.getElementById('run-btn').addEventListener('click', () => {
      state.running = true;
      animate();
    });

    document.getElementById('pause-btn').addEventListener('click', () => {
      state.running = false;
    });

    document.getElementById('reset-btn').addEventListener('click', () => {
      state.running = false;
      initControl();
      clearDisturbances();
      state.handPitchRef = 0;
      state.handYawRef = 0;
      state.handRollRef = 0;
      state.shoulderRoll = 0;
      state.viewX = 0;
      state.viewY = 0;
      updateSliderDisplays();
      renderAll();
    });

    // Target pad controls
    const targetPad = document.getElementById('target-pad');
    targetPad.addEventListener('mousedown', (e) => {
      const handleMove = (e) => {
        handleTargetPadInteraction(e);
      };
      const handleUp = () => {
        document.removeEventListener('mousemove', handleMove);
        document.removeEventListener('mouseup', handleUp);
      };
      document.addEventListener('mousemove', handleMove);
      document.addEventListener('mouseup', handleUp);
      handleTargetPadInteraction(e);
    });

    targetPad.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const handleMove = (e) => {
        e.preventDefault();
        handleTargetPadInteraction(e);
      };
      const handleEnd = (e) => {
        e.preventDefault();
        document.removeEventListener('touchmove', handleMove);
        document.removeEventListener('touchend', handleEnd);
      };
      document.addEventListener('touchmove', handleMove, {passive: false});
      document.addEventListener('touchend', handleEnd);
      handleTargetPadInteraction(e);
    }, {passive: false});

    // Target Z slider
    document.getElementById('target-z-slider').addEventListener('input', (e) => {
      state.targetX = parseFloat(e.target.value);
      document.getElementById('target-z-value').textContent = state.targetX.toFixed(0);
    });

    // Level 2 sliders - Hand Orientation
    document.getElementById('hand-pitch-slider').addEventListener('input', (e) => {
      state.handPitchRef = parseFloat(e.target.value);
      document.getElementById('hand-pitch-value').textContent = state.handPitchRef.toFixed(0);
    });

    document.getElementById('hand-yaw-slider').addEventListener('input', (e) => {
      state.handYawRef = parseFloat(e.target.value);
      document.getElementById('hand-yaw-value').textContent = state.handYawRef.toFixed(0);
    });

    document.getElementById('hand-roll-slider').addEventListener('input', (e) => {
      state.handRollRef = parseFloat(e.target.value);
      document.getElementById('hand-roll-value').textContent = state.handRollRef.toFixed(2);
    });

    // Level 1 direct control
    document.getElementById('shoulder-roll-slider').addEventListener('input', (e) => {
      state.shoulderRoll = parseFloat(e.target.value);
      document.getElementById('shoulder-roll-value').textContent = state.shoulderRoll.toFixed(2);
    });

    // View rotation
    document.getElementById('view-h-slider').addEventListener('input', (e) => {
      const degrees = parseFloat(e.target.value);
      state.viewX = degrees * PI / 180;
      document.getElementById('view-h-value').textContent = degrees.toFixed(0);
    });

    document.getElementById('view-v-slider').addEventListener('input', (e) => {
      const degrees = parseFloat(e.target.value);
      state.viewY = degrees * PI / 180;
      document.getElementById('view-v-value').textContent = degrees.toFixed(0);
    });

    // Gain controls
    document.getElementById('ko-slider').addEventListener('input', (e) => {
      state.Ko = parseFloat(e.target.value) * 0.01;
      document.getElementById('ko-value').textContent = state.Ko.toFixed(2);
    });

    document.getElementById('kv-slider').addEventListener('input', (e) => {
      state.Kv = parseFloat(e.target.value) * 10.0;
      document.getElementById('kv-value').textContent = state.Kv.toFixed(1);
    });

    document.getElementById('kd-slider').addEventListener('input', (e) => {
      state.Kd = parseFloat(e.target.value);
      document.getElementById('kd-value').textContent = state.Kd.toFixed(1);
    });

    document.getElementById('gain-reset-btn').addEventListener('click', () => {
      state.Ko = 0.3;
      state.Kv = 130.0;
      state.Kd = 0.0;
      document.getElementById('ko-slider').value = 30;
      document.getElementById('kv-slider').value = 13;
      document.getElementById('kd-slider').value = 0.0;
      document.getElementById('ko-value').textContent = '0.30';
      document.getElementById('kv-value').textContent = '130.0';
      document.getElementById('kd-value').textContent = '0.0';
    });
  }

  function updateSliderDisplays() {
    document.getElementById('hand-pitch-value').textContent = state.handPitchRef.toFixed(0);
    document.getElementById('hand-yaw-value').textContent = state.handYawRef.toFixed(0);
    document.getElementById('hand-roll-value').textContent = state.handRollRef.toFixed(2);
    document.getElementById('shoulder-roll-value').textContent = state.shoulderRoll.toFixed(2);
    document.getElementById('view-h-value').textContent = (state.viewX * 180 / PI).toFixed(0);
    document.getElementById('view-v-value').textContent = (state.viewY * 180 / PI).toFixed(0);
    document.getElementById('target-z-value').textContent = state.targetX.toFixed(0);
  }

  // ===== INITIALIZATION =====
  function init() {
    makeSinCos();
    initControl();
    setupControls();
    renderAll();
  }

  // Start when page loads
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

}());
