# LCSIII Chapter to Demo Program Mapping

This file maps chapters from "Living Control Systems III: The Fact of Control" to their corresponding demonstration programs.

## Mapping Table

| Chapter File | Chapter Title | Demo Program | Demo Name | Web Demo | Status |
|--------------|---------------|--------------|-----------|----------|--------|
| `Chapter_02_Human_Control_Systems.txt` | Human Control Systems | `Demo2-1-ChooseControl` | Choose Control | `demo1/` | ✅ Ported |
| `Chapter_03_A_Feel_for_Control.txt` | A Feel for Control | `Demo3-1-LiveBlock` | Live Block | `demo2/` | ✅ Ported |
| `Chapter_04_Tracking.txt` | Tracking | `Demo4-1-TrackAnalyze` | Track Analyze | `demo3/` | ✅ Ported |
| `Chapter_05_Nonadaptive_Adaptive_Control.txt` | Nonadaptive Adaptive Control | `Demo5-1-NonAdaptive` | Non-Adaptive | `demo4/` | ✅ Ported |
| `Chapter_06_Multidimensional_Control.txt` | Multidimensional Control | `Demo6-1-LiveThree` | Live Three | `demo5/` | ✅ Ported |
| `Chapter_07_E_Coli_Random_Walk_Reorganization.txt` | E. Coli, Random Walk, Reorganization | `Demo7-1-Ecoli` | E. coli | `demo6/` | ✅ Ported |
| `Chapter_07_E_Coli_Random_Walk_Reorganization.txt` | E. Coli, Random Walk, Reorganization | `Demo7-2-ThreeSys` | Three Systems | `demo7/` | ✅ Ported |
| `Chapter_08_Multiple_Control_Systems_at_Multiple_Levels.txt` | Multiple Control Systems at Multiple Levels | `Demo8-1-ArmControlReorg` | Arm Control Reorganization | `demo8/` | ✅ Ported |
| `Chapter_08_Multiple_Control_Systems_at_Multiple_Levels.txt` | Multiple Control Systems at Multiple Levels | `Demo8-2-Coordination` | Coordination | `demo9/` | ✅ Ported |
| `Chapter_08_Multiple_Control_Systems_at_Multiple_Levels.txt` | Multiple Control Systems at Multiple Levels | `Demo8-3-ArmTrackTarget` | Arm Track Target | `demo10/` | ✅ Ported |
| `Chapter_09_Demonstrations_of_Principles.txt` | Demonstrations of Principles | `Demo9-1-SquareCircle` | Square Circle | `demo11/` | ✅ Ported |
| `Chapter_09_Demonstrations_of_Principles.txt` | Demonstrations of Principles | `Demo9-2-Crowd` | Crowd | `demo12/` | ✅ Ported |
| `Chapter_09_Demonstrations_of_Principles.txt` | Demonstrations of Principles | `Demo9-3-InvtPend` | Inverted Pendulum | `demo13/` | ✅ Ported |

## Implementation Status

### ✅ Completed (13 of 13 demos - ALL COMPLETE!)
- **Demo 1** (Chapter 2): Choose Control
- **Demo 2** (Chapter 3): Live Block
- **Demo 3** (Chapter 4): Track Analyze
- **Demo 4** (Chapter 5): Non-Adaptive Control
- **Demo 5** (Chapter 6): Multidimensional Control (Live Three)
- **Demo 6** (Chapter 7): E. coli - Random walk reorganization
- **Demo 7** (Chapter 7): ThreeSys - 3D reorganization with Lissajous patterns
- **Demo 8** (Chapter 8): Arm Control Reorganization - 14-dimensional control with checkerboard visualization
- **Demo 9** (Chapter 8): Coordination - Hierarchical control without inverse kinematics
- **Demo 10** (Chapter 8): Arm Tracking Target - Three-level hierarchical control tracking movable targets
- **Demo 11** (Chapter 9): Square Circle - Demonstrates controlling perceptions, not actions
- **Demo 12** (Chapter 9): Crowd - Multiple interacting control systems with collision avoidance
- **Demo 13** (Chapter 9): Inverted Pendulum - Four-level hierarchical control balancing a pendulum

**Progress: 100% complete** (All 13 demos from LCSIII successfully ported!)

## Notes

- **Chapter 01** ("Concepts of Control") introduces PCT concepts but does not have an associated demonstration program.
- **Chapter 10** ("The Purposive Self-Motivated System") is a theoretical discussion without demonstrations.
- **Chapters 07, 08, and 09** each have multiple demonstrations to illustrate different aspects of their concepts.
- All chapter files are located in: `../LCSIIIChapters/`
- All original Delphi demo programs are located in: `../LCS3Programs/LCS3Programs/`
- All ported web demos are located in: `./demos/`

## Demo Summary by Chapter

### Chapter 2: Human Control Systems ✅
- **Demo 2-1 ChooseControl** (`demo1/`): Interactive demonstration where users control one of three aspects (position, shape, or direction) of an object on screen, illustrating how control systems work by controlling perceptions.

### Chapter 3: A Feel for Control ✅
- **Demo 3-1 LiveBlock** (`demo2/`): Block diagram simulation allowing users to adjust parameters (gain, delay, time constants) to understand control system dynamics.

### Chapter 4: Tracking ✅
- **Demo 4-1 TrackAnalyze** (`demo3/`): Mouse tracking experiment that analyzes human control behavior and correlations between actions and disturbances.

### Chapter 5: Nonadaptive Adaptive Control ✅
- **Demo 5-1 NonAdaptive** (`demo4/`): Demonstrates control of position and velocity with adjustable mass, spring, and damping parameters, including Bode plot generation.

### Chapter 6: Multidimensional Control ✅
- **Demo 6-1 LiveThree** (`demo5/`): Three-dimensional control demonstration with adjustable input weights.

### Chapter 7: E. Coli, Random Walk, Reorganization ✅ Complete
- **Demo 7-1 Ecoli** (`demo6/`) ✅: Simulates bacterial chemotaxis using random walk and reorganization principles. Features manual, automatic, and evolution modes to demonstrate the efficiency of E. coli reorganization.
- **Demo 7-2 ThreeSys** (`demo7/`) ✅: Three-system reorganization demonstration with Lissajous patterns and orthogonality measures. Shows E. coli reorganization discovering optimal output weights in 9-dimensional parameter space.

### Chapter 8: Multiple Control Systems at Multiple Levels ✅ Complete
- **Demo 8-1 ArmControlReorg** (`demo8/`) ✅: 14-dimensional arm control with automatic reorganization of output weights. Features checkerboard visualization showing reorganization progress toward orthogonality, three reference modes (Jump/Smooth/Constant), and Tai Chi-like movement patterns after reorganization.
- **Demo 8-2 Coordination** (`demo9/`) ✅: Hierarchical control demonstration with two levels. Level 1 controls 14 joint angles using mass-spring-damper models. Level 2 controls 6 spatial perceptions (reach, elevation, lateral, pitch, yaw, roll) by varying Level 1 references. No inverse kinematics required.
- **Demo 8-3 ArmTrackTarget** (`demo10/`) ✅: Three-level hierarchical control demonstration. Level 3 controls visual relationships between fingertip and a movable triangle target in 3D space (X, Y, Z errors). Level 3 commands Level 2 spatial controls (reach, elevation, lateral), which in turn command Level 1 joint angles. User can move the target using a 2D mouse pad and depth slider. The arm gracefully tracks the target through 3D space without any inverse kinematics calculations.

### Chapter 9: Demonstrations of Principles ✅ Complete (3 of 3)
- **Demo 9-1 SquareCircle** (`demo11/`) ✅: Demonstrates that perceptions (not behavior) are controlled. When you trace a square with the white dot, your mouse actually moves in a circle! Features circle and triangle templates, both-view mode, and direct mode toggle. Shows that we control what we perceive (white dot on square) rather than what we do (circular mouse movement).
- **Demo 9-2 Crowd** (`demo12/`) ✅: Multiple interacting control systems with collision avoidance. Four scenarios demonstrate emergent social patterns: Single (one person navigating obstacles to destination), Guru (followers forming arcs and rings around a leader), Konrad (chain following like goslings), and RushHour (two opposing crowds). Each agent has up to three control systems: collision avoidance using cardioid sensitivity pattern, destination seeking, and person following. Includes parameter editor for customizing all 256 possible agents.
- **Demo 9-3 InvtPend** (`demo13/`) ✅: Hierarchical control of an inverted pendulum balanced on a cart. Uses four levels of control: Level 1 controls cart velocity (by varying force), Level 2 controls cart position (by varying velocity reference), Level 3 controls bob velocity (by varying cart position reference), and Level 4 controls bob position (by varying velocity reference). User can drag the reference line to set target position. Features control toggle, steady force, and impulse force to test the system's response. Real-time graph shows bob position, cart position, and reference position over time.

## References

These mappings were extracted by searching for demo references within the chapter text files. Each chapter explicitly mentions which demo(s) should be run while reading the chapter material.

Original programs written in Delphi by W.T. Powers and B.B. Abbott for the book "Living Control Systems III: The Fact of Control".
