# Magnet Boots — Phase 1: Game Concept & Core Design

## 1. High Concept
**Magnet Boots** is a 2D puzzle-platformer where players wear specialized electromagnetic boots to walk seamlessly across **metal floors, walls, and ceilings**. By shifting their personal gravity relative to the surface they are attached to, players navigate intricate industrial and sci-fi chambers, overcome hazards, and solve spatial platforming challenges.

---

## 2. Core Mechanics

### 2.1 Magnetic Adhesion & Surface Walking
- **Attach / Walk**: When the player's boots are active and in contact with a **ferromagnetic (metal) surface**, the player's local gravity aligns perpendicular to that surface.
  - **Floor**: Standard left/right movement, normal upward jump.
  - **Wall**: Up/down movement along the wall, jump pushes horizontally away from the wall.
  - **Ceiling**: Left/right movement upside-down, jump pushes downward.
- **Corner Wrapping**: Walking off the edge of a metal block smoothly rotates the player 90° around the corner onto the adjacent metal face (e.g., floor → wall → ceiling) without losing flow.
- **Magnet Toggle**: Players can toggle their boots **ON/OFF** at any time:
  - **ON**: Automatically snaps to nearby metal surfaces upon contact and wraps around corners.
  - **OFF**: Standard downward gravity applies, allowing the player to drop from ceilings or walls.

### 2.2 Jumping & Momentum
- **Surface-Normal Jump**: Jumping always launches the player along the surface normal (away from the surface they are standing on).
- **Momentum Transfer**: Detaching or jumping from a moving metal platform preserves the platform's velocity.
- **Coyote Time & Input Buffering**: A brief grace window after walking off a non-wrapping edge so jumps feel responsive and fair.

---

## 3. Surface Types & Obstacles

| Element | Behavior |
| :--- | :--- |
| **Metal Surface** | Ferromagnetic; boots can attach, walk, and wrap around corners. |
| **Non-Metal Surface** | Standard stone/plastic/concrete; boots cannot attach (normal gravity only). |
| **Spikes / Lasers** | Instant hazard; resets the player to the last checkpoint. |
| **Electrified Metal** | Periodically or permanently charged metal surfaces that shock the player on contact. |
| **Moving Metal Platforms** | Travel along tracks; carry the player regardless of which face (top, side, bottom) they stand on. |
| **Switches & Doors** | Pressure plates or magnetic switches on walls/ceilings that open gates or power platforms. |

---

## 4. Controls (Default)
- **Move**: `A` / `D` or `Left` / `Right` Arrow (automatically maps to the tangent of the current surface).
- **Jump**: `Space` or `W` / `Up` Arrow.
- **Toggle Magnet Boots**: `Shift` or `J` / `Z`.
- **Restart Room**: `R` (quick reset for fast iteration).

---

## 5. Level Design & Progression
1. **Act 1 — Foundations**: Introduce metal floors, walking up walls, and upside-down ceiling traversal in safe, low-risk rooms.
2. **Act 2 — Momentum & Timing**: Combine non-metal gaps, moving metal platforms, and toggling boots mid-air to drop onto lower metal surfaces.
3. **Act 3 — Hazard Mastery**: Introduce electrified rails, laser cycles, and multi-surface puzzle rooms requiring wall/ceiling switches.

---

## 6. Visual & Audio Direction
- **Visual Clarity**:
  - **Metal surfaces** feature distinct metallic textures, rivets, and a subtle cyan/blue magnetic rim-light when the boots are active.
  - **Non-metal surfaces** use matte, warm/neutral tones so players can read valid paths at a glance.
- **Audio Feedback**:
  - Crisp metallic *clank* on boot attachment, subtle hum while magnetized, and a pneumatic *hiss* on detachment.
