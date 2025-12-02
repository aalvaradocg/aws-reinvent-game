# Design Document

## Overview

This design extends Super Kiro World with a particle system for visual effects and a score persistence mechanism. The particle system will create four types of effects: trails, explosions, sparkles, and confetti. The score system will use browser LocalStorage to persist high scores across sessions.

The implementation follows the existing vanilla JavaScript architecture with class-based OOP design. All particle effects will be rendered on the same canvas as the game, integrated into the existing game loop.

## Architecture

### Particle System Architecture

The particle system consists of:
- **Particle Base Class**: Defines common particle properties (position, velocity, lifetime, color, opacity)
- **Particle Manager**: Manages particle creation, updates, and rendering
- **Particle Type Classes**: Specialized classes for each effect type (Trail, Explosion, Sparkle, Confetti)

The particle manager integrates into the existing game loop:
1. Update phase: Age particles, apply physics, remove dead particles
2. Render phase: Draw all active particles to canvas

### Score Persistence Architecture

The score system extends the existing game state with:
- **Storage Manager**: Handles LocalStorage read/write operations
- **High Score Tracking**: Compares current score against stored high score
- **HUD Updates**: Displays both current and high scores

## Components and Interfaces

### Particle Class

```javascript
class Particle {
    constructor(x, y, velocityX, velocityY, color, lifetime)
    update(deltaTime)
    draw(ctx, cameraX, cameraY)
    isDead()
}
```

Properties:
- `x, y`: Position in world coordinates
- `velocityX, velocityY`: Movement speed
- `color`: RGB or hex color string
- `opacity`: Alpha value (0-1)
- `lifetime`: Remaining time in frames
- `maxLifetime`: Initial lifetime for opacity calculations

### TrailParticle Class (extends Particle)

Emitted continuously behind the player during movement.

```javascript
class TrailParticle extends Particle {
    constructor(x, y)
}
```

Behavior:
- Small size (4-8px)
- Purple color (#790ECB)
- Fades out over 30 frames
- No velocity (stays at spawn position)
- Spawned every 2-3 frames when player moves

### ExplosionParticle Class (extends Particle)

Emitted in bursts during collisions.

```javascript
class ExplosionParticle extends Particle {
    constructor(x, y, angle)
}
```

Behavior:
- Medium size (3-6px)
- Orange/red colors
- Radiates outward from collision point
- Affected by gravity
- 8-12 particles per explosion
- Lifetime: 40-60 frames

### SparkleParticle Class (extends Particle)

Emitted when collecting items.

```javascript
class SparkleParticle extends Particle {
    constructor(x, y, color)
}
```

Behavior:
- Small size (2-5px)
- Color matches collectible type
- Radiates outward in circular pattern
- Twinkling effect (opacity oscillates)
- 6-10 particles per collectible
- Lifetime: 30-50 frames

### ConfettiParticle Class (extends Particle)

Emitted across screen on new high score.

```javascript
class ConfettiParticle extends Particle {
    constructor(x, y)
}
```

Behavior:
- Rectangular shape (3x8px)
- Multiple colors (purple, gold, cyan, green)
- Falls with gravity
- Horizontal drift (sine wave motion)
- Rotation animation
- 50-80 particles per burst
- Lifetime: 120-180 frames
- Spawned at top of screen

### ParticleManager Class

```javascript
class ParticleManager {
    constructor()
    addParticle(particle)
    update()
    draw(ctx, cameraX, cameraY)
    createTrail(x, y)
    createExplosion(x, y, count)
    createSparkles(x, y, color, count)
    createConfetti()
}
```

Properties:
- `particles`: Array of active particles
- `trailCounter`: Frame counter for trail spawning throttle

Methods:
- `addParticle()`: Adds particle to active array
- `update()`: Updates all particles, removes dead ones
- `draw()`: Renders all particles
- `createTrail()`: Factory for trail particles
- `createExplosion()`: Factory for explosion particles
- `createSparkles()`: Factory for sparkle particles
- `createConfetti()`: Factory for confetti particles

### StorageManager

```javascript
const StorageManager = {
    saveHighScore(score)
    loadHighScore()
    saveGameHistory(score, level, timestamp)
    loadGameHistory()
}
```

Methods:
- `saveHighScore()`: Writes high score to localStorage
- `loadHighScore()`: Reads high score from localStorage, returns 0 if none
- `saveGameHistory()`: Appends game session to history array
- `loadGameHistory()`: Retrieves game history array

LocalStorage keys:
- `kiro_high_score`: Integer value
- `kiro_game_history`: JSON array of game sessions

## Data Models

### Particle Data Model

```javascript
{
    x: number,              // World X position
    y: number,              // World Y position
    velocityX: number,      // Horizontal speed
    velocityY: number,      // Vertical speed
    color: string,          // CSS color
    opacity: number,        // 0-1 alpha
    lifetime: number,       // Frames remaining
    maxLifetime: number,    // Initial lifetime
    size: number,           // Particle radius/size
    rotation: number        // Rotation angle (confetti only)
}
```

### Game History Entry

```javascript
{
    score: number,
    level: number,
    timestamp: number,      // Unix timestamp
    isHighScore: boolean    // Was this a new high score?
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Acceptance Criteria Testing Prework

1.1 WHEN the player character moves horizontally or vertically THEN the Game System SHALL generate trail particles at the character's current position
  Thoughts: This is about the system behavior across all movement scenarios. We can test that when velocity is non-zero, trail particles are created at the player position.
  Testable: yes - property

1.2 WHEN trail particles are created THEN the Game System SHALL render them with decreasing opacity over time
  Thoughts: This applies to all trail particles. We can verify that opacity decreases as lifetime decreases.
  Testable: yes - property

1.3 WHEN trail particles age beyond their lifespan THEN the Game System SHALL remove them from the rendering queue
  Thoughts: This is a general rule about particle lifecycle. We can test that particles with lifetime <= 0 are removed.
  Testable: yes - property

1.4 WHILE the player character is stationary THEN the Game System SHALL not generate new trail particles
  Thoughts: This is about behavior when velocity is zero. We can test that no trails spawn when not moving.
  Testable: yes - property

1.5 WHEN trail particles are rendered THEN the Game System SHALL use the Kiro purple color (#790ECB) with alpha transparency
  Thoughts: This is about visual appearance, which is difficult to test programmatically without rendering.
  Testable: no

2.1 WHEN the player character collides with a platform from any direction THEN the Game System SHALL generate explosion particles at the collision point
  Thoughts: This applies to all collision events. We can test that collisions trigger particle creation.
  Testable: yes - property

2.2 WHEN explosion particles are created THEN the Game System SHALL emit them in multiple directions from the collision point
  Thoughts: This is about the directional spread of particles. We can verify particles have varied velocity vectors.
  Testable: yes - property

2.3 WHEN explosion particles are rendered THEN the Game System SHALL animate them with outward velocity and gravity
  Thoughts: This is about physics behavior. We can test that particles move outward and fall.
  Testable: yes - property

2.4 WHEN explosion particles age beyond their lifespan THEN the Game System SHALL remove them from the rendering queue
  Thoughts: Same lifecycle rule as trails. Already covered by particle lifecycle property.
  Testable: yes - property (redundant with 1.3)

2.5 WHEN the player character dies by falling THEN the Game System SHALL generate explosion particles at the death location
  Thoughts: This is a specific example of explosion triggering. Can be tested as an example.
  Testable: yes - example

3.1 WHEN the player character intersects with a collectible THEN the Game System SHALL generate sparkle particles at the collectible's position
  Thoughts: This applies to all collectible interactions. We can test that collection triggers sparkles.
  Testable: yes - property

3.2 WHEN sparkle particles are created THEN the Game System SHALL emit them in a radial pattern
  Thoughts: This is about the spatial distribution. We can verify particles are distributed around a circle.
  Testable: yes - property

3.3 WHEN sparkle particles are rendered THEN the Game System SHALL use colors matching the collectible type
  Thoughts: This is about color mapping. We can test that particle colors match collectible types.
  Testable: yes - property

3.4 WHEN sparkle particles age beyond their lifespan THEN the Game System SHALL remove them from the rendering queue
  Testable: yes - property (redundant with 1.3)

3.5 WHEN sparkle particles are displayed THEN the Game System SHALL render them with a twinkling effect using varying opacity
  Thoughts: This is about visual animation behavior. We can test that opacity oscillates.
  Testable: yes - property

4.1 WHEN the player's current score exceeds the stored high score THEN the Game System SHALL generate confetti particles across the screen
  Thoughts: This is about the trigger condition. We can test that exceeding high score creates confetti.
  Testable: yes - property

4.2 WHEN confetti particles are created THEN the Game System SHALL use multiple colors
  Thoughts: This is about color variety. We can test that confetti includes different colors.
  Testable: yes - property

4.3 WHEN confetti particles are rendered THEN the Game System SHALL animate them falling with gravity and horizontal drift
  Thoughts: This is about physics behavior. We can test that confetti falls and drifts.
  Testable: yes - property

4.4 WHEN confetti particles age beyond their lifespan THEN the Game System SHALL remove them from the rendering queue
  Testable: yes - property (redundant with 1.3)

4.5 WHEN a new high score is achieved THEN the Game System SHALL trigger the confetti effect only once per high score milestone
  Thoughts: This is about preventing duplicate triggers. We can test that confetti doesn't repeat for same score.
  Testable: yes - property

5.1 WHEN the game initializes THEN the Game System SHALL load the high score from Local Storage
  Thoughts: This is a specific initialization behavior. Can be tested as an example.
  Testable: yes - example

5.2 WHEN the player's score changes THEN the Game System SHALL compare it against the stored high score
  Thoughts: This is about continuous comparison. We can test that score updates trigger comparison.
  Testable: yes - property

5.3 WHEN the player's score exceeds the high score THEN the Game System SHALL update the high score in Local Storage immediately
  Thoughts: This is about persistence behavior. We can test that exceeding triggers storage update.
  Testable: yes - property

5.4 WHEN the game ends THEN the Game System SHALL persist the final score to Local Storage
  Thoughts: This is a specific end-game behavior. Can be tested as an example.
  Testable: yes - example

5.5 WHEN the HUD is rendered THEN the Game System SHALL display both the current score and the high score
  Thoughts: This is about UI display. We can test that HUD contains both values.
  Testable: yes - property

### Property Reflection

After reviewing all testable properties, I've identified the following redundancies:

- Properties 1.3, 2.4, 3.4, and 4.4 all test the same particle lifecycle behavior (removal when lifetime expires). These can be consolidated into a single comprehensive property.
- Properties 2.3 and 4.3 both test physics behavior (gravity and velocity). These can be combined into one property about particle physics.

The consolidated properties will provide better coverage without redundancy.

### Property 1: Trail generation during movement
*For any* player state where velocity is non-zero, the particle manager should create trail particles at the player's current position
**Validates: Requirements 1.1**

### Property 2: Trail opacity decay
*For any* trail particle, as its lifetime decreases, its opacity should decrease proportionally
**Validates: Requirements 1.2**

### Property 3: Particle lifecycle management
*For any* particle type (trail, explosion, sparkle, confetti), when its lifetime reaches zero or below, it should be removed from the active particles array
**Validates: Requirements 1.3, 2.4, 3.4, 4.4**

### Property 4: No trails when stationary
*For any* player state where velocity is zero, the particle manager should not create new trail particles
**Validates: Requirements 1.4**

### Property 5: Explosion on collision
*For any* collision event between player and platform, explosion particles should be created at the collision point
**Validates: Requirements 2.1**

### Property 6: Explosion directional spread
*For any* explosion particle burst, the particles should have velocity vectors pointing in different directions from the origin
**Validates: Requirements 2.2**

### Property 7: Particle physics behavior
*For any* particle with gravity enabled (explosion, confetti), its vertical velocity should increase over time and its position should update according to velocity
**Validates: Requirements 2.3, 4.3**

### Property 8: Sparkles on collection
*For any* collectible that is collected, sparkle particles should be created at the collectible's position
**Validates: Requirements 3.1**

### Property 9: Sparkle radial distribution
*For any* sparkle particle burst, the particles should be distributed in a circular pattern around the origin point
**Validates: Requirements 3.2**

### Property 10: Sparkle color matching
*For any* collectible type (star, circle, diamond), the sparkle particles created should use the color associated with that type
**Validates: Requirements 3.3**

### Property 11: Sparkle twinkling effect
*For any* sparkle particle, its opacity should oscillate over its lifetime to create a twinkling effect
**Validates: Requirements 3.5**

### Property 12: Confetti on new high score
*For any* score update that exceeds the current high score, confetti particles should be generated
**Validates: Requirements 4.1**

### Property 13: Confetti color variety
*For any* confetti burst, the particles should include multiple different colors from the defined palette
**Validates: Requirements 4.2**

### Property 14: Confetti single trigger
*For any* high score milestone, confetti should be triggered exactly once until a higher score is achieved
**Validates: Requirements 4.5**

### Property 15: Score comparison on update
*For any* score change, the new score should be compared against the stored high score
**Validates: Requirements 5.2**

### Property 16: High score persistence
*For any* score that exceeds the current high score, the new high score should be immediately written to LocalStorage
**Validates: Requirements 5.3**

### Property 17: HUD displays both scores
*For any* HUD render, both the current score and high score should be displayed
**Validates: Requirements 5.5**

## Error Handling

### LocalStorage Errors

- **Storage Unavailable**: If LocalStorage is not available (private browsing, disabled), gracefully degrade to session-only scores
- **Parse Errors**: If stored data is corrupted, reset to default values (high score = 0, empty history)
- **Quota Exceeded**: Limit game history to last 100 entries to prevent storage overflow

### Particle System Errors

- **Performance**: If particle count exceeds 500, stop creating new particles until count drops
- **Invalid Parameters**: Validate particle creation parameters, use defaults if invalid
- **Canvas Context**: Check canvas context exists before rendering particles

## Testing Strategy

### Unit Testing

We'll use minimal unit tests focused on core logic:

1. **StorageManager Tests**
   - Test saving and loading high score
   - Test handling missing/corrupted data
   - Test game history array management

2. **Particle Creation Tests**
   - Test each particle factory method creates correct particle type
   - Test particle initialization with correct properties

3. **Particle Manager Tests**
   - Test adding particles to manager
   - Test removing dead particles
   - Test particle count limits

### Property-Based Testing

We'll use **fast-check** (a JavaScript property-based testing library) to verify universal properties. Each property test will run a minimum of 100 iterations.

Property tests will be tagged with comments in this format:
`// Feature: game-enhancements, Property {number}: {property_text}`

Key property tests:

1. **Trail Generation Property**: Generate random player states with various velocities, verify trails are created only when moving
2. **Particle Lifecycle Property**: Generate random particles with various lifetimes, verify all are removed when lifetime expires
3. **Explosion Spread Property**: Generate random explosion origins, verify particles have varied directional velocities
4. **Sparkle Distribution Property**: Generate random sparkle bursts, verify radial distribution pattern
5. **High Score Persistence Property**: Generate random score sequences, verify high score is always the maximum and persisted correctly

### Integration Testing

1. **Full Game Loop Test**: Verify particles integrate correctly with game loop (update and render)
2. **Collision Integration**: Verify explosions trigger correctly during actual gameplay collisions
3. **Collection Integration**: Verify sparkles trigger correctly during actual collectible collection
4. **Score Flow Test**: Verify score updates, high score checks, and confetti triggers work together

The dual testing approach ensures both specific behaviors (unit tests) and general correctness (property tests) are validated.

## Implementation Notes

### Performance Considerations

- Particle pool: Reuse particle objects instead of creating new ones
- Batch rendering: Draw all particles of same type together
- Culling: Don't update/render particles outside camera view
- Throttling: Limit trail particle creation rate

### Integration Points

1. **Player.update()**: Add trail particle creation
2. **Player.checkPlatformCollisions()**: Add explosion particle creation on collision
3. **Player.checkCollectibles()**: Add sparkle particle creation on collection
4. **Player.die()**: Add explosion particle creation on death
5. **updateHUD()**: Add high score display, check for new high score and trigger confetti
6. **init()**: Load high score from storage
7. **gameLoop()**: Update and render particle manager

### Visual Tuning Parameters

These values can be adjusted for desired visual effect:

```javascript
const PARTICLE_CONFIG = {
    trail: {
        lifetime: 30,
        size: 6,
        spawnRate: 2  // frames between spawns
    },
    explosion: {
        lifetime: 50,
        count: 10,
        speed: 3,
        size: 5
    },
    sparkle: {
        lifetime: 40,
        count: 8,
        speed: 2,
        size: 4,
        twinkleSpeed: 0.1
    },
    confetti: {
        lifetime: 150,
        count: 60,
        size: { width: 3, height: 8 },
        colors: ['#790ECB', '#FFD700', '#00FFFF', '#00FF00']
    }
};
```
