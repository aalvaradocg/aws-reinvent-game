# Implementation Plan

- [x] 1. Implement particle system foundation
  - Create base Particle class with position, velocity, lifetime, color, and opacity properties
  - Create ParticleManager class to handle particle lifecycle (add, update, remove, draw)
  - Integrate ParticleManager into game state and game loop
  - Add particle count limiting (max 500 particles) for performance
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.4, 4.1, 4.3, 4.4_

- [x] 1.1 Write property test for particle lifecycle
  - **Property 3: Particle lifecycle management**
  - **Validates: Requirements 1.3, 2.4, 3.4, 4.4**

- [x] 2. Implement trail and explosion particle effects
  - Create TrailParticle class that spawns behind player during movement
  - Add trail generation logic to Player.update() with throttling (every 2-3 frames)
  - Create ExplosionParticle class with outward velocity and gravity
  - Add explosion triggers to Player.checkPlatformCollisions() and Player.die()
  - Implement particle physics (velocity, gravity) in update methods
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.5_

- [x] 2.1 Write property test for trail generation
  - **Property 1: Trail generation during movement**
  - **Validates: Requirements 1.1**

- [ ]* 2.2 Write property test for trail opacity decay
  - **Property 2: Trail opacity decay**
  - **Validates: Requirements 1.2**

- [ ]* 2.3 Write property test for stationary behavior
  - **Property 4: No trails when stationary**
  - **Validates: Requirements 1.4**

- [ ]* 2.4 Write property test for explosion collision
  - **Property 5: Explosion on collision**
  - **Validates: Requirements 2.1**

- [ ]* 2.5 Write property test for explosion spread
  - **Property 6: Explosion directional spread**
  - **Validates: Requirements 2.2**

- [ ]* 2.6 Write property test for particle physics
  - **Property 7: Particle physics behavior**
  - **Validates: Requirements 2.3, 4.3**

- [x] 3. Implement sparkle particle effects for collectibles
  - Create SparkleParticle class with radial emission pattern
  - Add color mapping for collectible types (gold for stars, green for circles, cyan for diamonds)
  - Implement twinkling effect using oscillating opacity
  - Add sparkle generation to Player.checkCollectibles() when collecting items
  - _Requirements: 3.1, 3.2, 3.3, 3.5_

- [ ]* 3.1 Write property test for sparkle on collection
  - **Property 8: Sparkles on collection**
  - **Validates: Requirements 3.1**

- [ ]* 3.2 Write property test for sparkle radial distribution
  - **Property 9: Sparkle radial distribution**
  - **Validates: Requirements 3.2**

- [ ]* 3.3 Write property test for sparkle color matching
  - **Property 10: Sparkle color matching**
  - **Validates: Requirements 3.3**

- [ ]* 3.4 Write property test for sparkle twinkling
  - **Property 11: Sparkle twinkling effect**
  - **Validates: Requirements 3.5**

- [x] 4. Implement score persistence and high score tracking
  - Create StorageManager with saveHighScore(), loadHighScore(), saveGameHistory(), and loadGameHistory() methods
  - Add high score loading to init() function
  - Modify updateHUD() to display both current score and high score
  - Add high score comparison logic when score changes
  - Implement immediate LocalStorage updates when high score is exceeded
  - Add game history persistence on game over
  - Handle LocalStorage errors gracefully (unavailable, corrupted data, quota exceeded)
  - Update HTML to include high score display in HUD
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [ ]* 4.1 Write property test for score comparison
  - **Property 15: Score comparison on update**
  - **Validates: Requirements 5.2**

- [ ]* 4.2 Write property test for high score persistence
  - **Property 16: High score persistence**
  - **Validates: Requirements 5.3**

- [ ]* 4.3 Write property test for HUD display
  - **Property 17: HUD displays both scores**
  - **Validates: Requirements 5.5**

- [ ]* 4.4 Write unit tests for StorageManager
  - Test saving and loading high score
  - Test handling missing/corrupted data
  - Test game history array management

- [x] 5. Implement confetti particle effects for new high scores
  - Create ConfettiParticle class with rectangular shape, rotation, and horizontal drift
  - Implement confetti falling physics with gravity and sine wave horizontal motion
  - Add confetti color variety (purple, gold, cyan, green)
  - Add high score detection and confetti trigger to updateHUD()
  - Implement single-trigger mechanism to prevent duplicate confetti for same score
  - Spawn 50-80 confetti particles across top of screen
  - _Requirements: 4.1, 4.2, 4.3, 4.5_

- [ ]* 5.1 Write property test for confetti on high score
  - **Property 12: Confetti on new high score**
  - **Validates: Requirements 4.1**

- [ ]* 5.2 Write property test for confetti color variety
  - **Property 13: Confetti color variety**
  - **Validates: Requirements 4.2**

- [ ]* 5.3 Write property test for confetti single trigger
  - **Property 14: Confetti single trigger**
  - **Validates: Requirements 4.5**

- [x] 6. Final checkpoint - Ensure all features work together
  - Ensure all tests pass, ask the user if questions arise
  - Verify particle effects render correctly with camera scrolling
  - Test performance with many particles active simultaneously
  - Verify high score persists across browser refresh
  - Test confetti triggers correctly on new high score
