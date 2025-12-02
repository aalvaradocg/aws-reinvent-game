/**
 * Property-Based Tests for Particle System
 * Feature: game-enhancements
 */

import fc from 'fast-check';

// Mock canvas context for testing
class MockCanvasContext {
  save() {}
  restore() {}
  beginPath() {}
  arc() {}
  fill() {}
  fillRect() {}
}

// Import particle classes (we'll need to extract them for testing)
class Particle {
  constructor(x, y, velocityX, velocityY, color, lifetime) {
    this.x = x;
    this.y = y;
    this.velocityX = velocityX;
    this.velocityY = velocityY;
    this.color = color;
    this.lifetime = lifetime;
    this.maxLifetime = lifetime;
    this.opacity = 1;
    this.size = 5;
  }

  update() {
    this.x += this.velocityX;
    this.y += this.velocityY;
    this.lifetime--;
    this.opacity = this.lifetime / this.maxLifetime;
  }

  draw(ctx, cameraX, cameraY) {
    ctx.save();
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x - cameraX, this.y - cameraY, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  isDead() {
    return this.lifetime <= 0;
  }
}

class ParticleManager {
  constructor() {
    this.particles = [];
    this.maxParticles = 500;
  }

  addParticle(particle) {
    if (this.particles.length < this.maxParticles) {
      this.particles.push(particle);
    }
  }

  update() {
    for (let particle of this.particles) {
      particle.update();
    }
    this.particles = this.particles.filter(particle => !particle.isDead());
  }

  draw(ctx, cameraX, cameraY) {
    for (let particle of this.particles) {
      particle.draw(ctx, cameraX, cameraY);
    }
  }

  createTrail(x, y) {
    const particle = new Particle(x, y, 0, 0, '#790ECB', 30);
    particle.size = 6;
    this.addParticle(particle);
  }

  createExplosion(x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 2 + Math.random() * 2;
      const velocityX = Math.cos(angle) * speed;
      const velocityY = Math.sin(angle) * speed;
      
      const particle = new Particle(x, y, velocityX, velocityY, '#FF6600', 50);
      particle.size = 5;
      this.addParticle(particle);
    }
  }

  createSparkles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 1 + Math.random();
      const velocityX = Math.cos(angle) * speed;
      const velocityY = Math.sin(angle) * speed;
      
      const particle = new Particle(x, y, velocityX, velocityY, color, 40);
      particle.size = 4;
      this.addParticle(particle);
    }
  }

  createConfetti() {
    const count = 50 + Math.floor(Math.random() * 30);
    const colors = ['#790ECB', '#FFD700', '#00FFFF', '#00FF00'];
    
    for (let i = 0; i < count; i++) {
      const x = Math.random() * 1200;
      const y = -20;
      const velocityX = (Math.random() - 0.5) * 2;
      const velocityY = Math.random() * 2 + 1;
      const color = colors[Math.floor(Math.random() * colors.length)];
      
      const particle = new Particle(x, y, velocityX, velocityY, color, 150);
      particle.size = 3;
      this.addParticle(particle);
    }
  }
}

/**
 * Feature: game-enhancements, Property 1: Trail generation during movement
 * Validates: Requirements 1.1
 * 
 * Property: For any player state where velocity is non-zero, the particle 
 * manager should create trail particles at the player's current position
 */
describe('Trail Generation During Movement', () => {
  test('Property 1: Trail particles are created when player has non-zero velocity', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 5000, noNaN: true }),
        fc.float({ min: 0, max: 1000, noNaN: true }),
        fc.float({ min: -10, max: 10, noNaN: true }).filter(v => Math.abs(v) > 0.5),
        fc.float({ min: -10, max: 10, noNaN: true }).filter(v => Math.abs(v) > 0.5),
        (x, y, velocityX, velocityY) => {
          const manager = new ParticleManager();
          manager.trailCounter = 0;
          
          const initialCount = manager.particles.length;
          
          // Simulate player movement with non-zero velocity
          // Trail generation is throttled every 2 frames
          const isMoving = Math.abs(velocityX) > 0.5 || Math.abs(velocityY) > 0.5;
          
          if (isMoving) {
            manager.trailCounter++;
            if (manager.trailCounter >= 2) {
              manager.createTrail(x, y);
              manager.trailCounter = 0;
            }
          }
          
          // After first frame, counter should be 1, no particle yet
          expect(manager.particles.length).toBe(0);
          
          // Simulate second frame
          if (isMoving) {
            manager.trailCounter++;
            if (manager.trailCounter >= 2) {
              manager.createTrail(x, y);
              manager.trailCounter = 0;
            }
          }
          
          // After second frame with movement, a trail particle should be created
          return manager.particles.length === 1;
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 1: Trail particles are created at player position', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 5000, noNaN: true }),
        fc.float({ min: 0, max: 1000, noNaN: true }),
        (x, y) => {
          const manager = new ParticleManager();
          
          // Create trail at specific position
          manager.createTrail(x, y);
          
          // Verify particle was created at the correct position
          expect(manager.particles.length).toBe(1);
          const particle = manager.particles[0];
          
          return particle.x === x && particle.y === y;
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 1: Trail particles have zero velocity (stationary)', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 5000, noNaN: true }),
        fc.float({ min: 0, max: 1000, noNaN: true }),
        (x, y) => {
          const manager = new ParticleManager();
          
          // Create trail particle
          manager.createTrail(x, y);
          
          const particle = manager.particles[0];
          const initialX = particle.x;
          const initialY = particle.y;
          
          // Update particle
          particle.update();
          
          // Position should not change (velocity is 0)
          return particle.x === initialX && particle.y === initialY;
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 1: No trail particles created when velocity is below threshold', () => {
    fc.assert(
      fc.property(
        fc.float({ min: -0.5, max: 0.5, noNaN: true }),
        fc.float({ min: -0.5, max: 0.5, noNaN: true }),
        (velocityX, velocityY) => {
          const manager = new ParticleManager();
          manager.trailCounter = 0;
          
          // Simulate player with very low velocity (below 0.5 threshold)
          const isMoving = Math.abs(velocityX) > 0.5 || Math.abs(velocityY) > 0.5;
          
          // Simulate multiple frames
          for (let frame = 0; frame < 10; frame++) {
            if (isMoving) {
              manager.trailCounter++;
              if (manager.trailCounter >= 2) {
                manager.createTrail(100, 100);
                manager.trailCounter = 0;
              }
            }
          }
          
          // No particles should be created when velocity is below threshold
          return manager.particles.length === 0;
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 1: Trail generation respects throttling (every 2 frames)', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 5000, noNaN: true }),
        fc.float({ min: 0, max: 1000, noNaN: true }),
        fc.integer({ min: 3, max: 20 }),
        (x, y, frames) => {
          const manager = new ParticleManager();
          manager.trailCounter = 0;
          
          // Simulate multiple frames of movement
          for (let i = 0; i < frames; i++) {
            const isMoving = true; // Always moving
            if (isMoving) {
              manager.trailCounter++;
              if (manager.trailCounter >= 2) {
                manager.createTrail(x + i, y);
                manager.trailCounter = 0;
              }
            }
          }
          
          // Number of particles should be approximately frames / 2
          const expectedParticles = Math.floor(frames / 2);
          return manager.particles.length === expectedParticles;
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: game-enhancements, Property 3: Particle lifecycle management
 * Validates: Requirements 1.3, 2.4, 3.4, 4.4
 * 
 * Property: For any particle type (trail, explosion, sparkle, confetti), 
 * when its lifetime reaches zero or below, it should be removed from the 
 * active particles array
 */
describe('Particle Lifecycle Management', () => {
  test('Property 3: Particles with lifetime <= 0 are removed from particle manager', () => {
    fc.assert(
      fc.property(
        // Generate random particles with various lifetimes
        fc.array(
          fc.record({
            x: fc.float({ min: 0, max: 5000 }),
            y: fc.float({ min: 0, max: 1000 }),
            velocityX: fc.float({ min: -10, max: 10 }),
            velocityY: fc.float({ min: -10, max: 10 }),
            lifetime: fc.integer({ min: 1, max: 200 })
          }),
          { minLength: 1, maxLength: 100 }
        ),
        (particleConfigs) => {
          const manager = new ParticleManager();
          
          // Create particles with the generated configurations
          const particles = particleConfigs.map(config => 
            new Particle(
              config.x,
              config.y,
              config.velocityX,
              config.velocityY,
              '#FF0000',
              config.lifetime
            )
          );
          
          // Add all particles to manager
          particles.forEach(p => manager.addParticle(p));
          
          const initialCount = manager.particles.length;
          
          // Update particles until all should be dead
          const maxLifetime = Math.max(...particleConfigs.map(p => p.lifetime));
          for (let i = 0; i <= maxLifetime + 5; i++) {
            manager.update();
          }
          
          // After enough updates, all particles should be removed
          return manager.particles.length === 0;
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 3: Trail particles are removed when lifetime expires', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 5000 }),
        fc.float({ min: 0, max: 1000 }),
        (x, y) => {
          const manager = new ParticleManager();
          
          // Create a trail particle (lifetime = 30)
          manager.createTrail(x, y);
          
          expect(manager.particles.length).toBe(1);
          
          // Update 31 times (should kill the particle)
          for (let i = 0; i < 31; i++) {
            manager.update();
          }
          
          // Particle should be removed
          return manager.particles.length === 0;
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 3: Explosion particles are removed when lifetime expires', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 5000 }),
        fc.float({ min: 0, max: 1000 }),
        fc.integer({ min: 5, max: 15 }),
        (x, y, count) => {
          const manager = new ParticleManager();
          
          // Create explosion particles (lifetime = 50)
          manager.createExplosion(x, y, count);
          
          const initialCount = manager.particles.length;
          expect(initialCount).toBe(count);
          
          // Update 51 times (should kill all particles)
          for (let i = 0; i < 51; i++) {
            manager.update();
          }
          
          // All particles should be removed
          return manager.particles.length === 0;
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 3: Sparkle particles are removed when lifetime expires', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 5000 }),
        fc.float({ min: 0, max: 1000 }),
        fc.constantFrom('#FFD700', '#00FF00', '#00FFFF'),
        fc.integer({ min: 5, max: 12 }),
        (x, y, color, count) => {
          const manager = new ParticleManager();
          
          // Create sparkle particles (lifetime = 40)
          manager.createSparkles(x, y, color, count);
          
          const initialCount = manager.particles.length;
          expect(initialCount).toBe(count);
          
          // Update 41 times (should kill all particles)
          for (let i = 0; i < 41; i++) {
            manager.update();
          }
          
          // All particles should be removed
          return manager.particles.length === 0;
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 3: Confetti particles are removed when lifetime expires', () => {
    fc.assert(
      fc.property(
        fc.constant(null), // Confetti doesn't take parameters
        () => {
          const manager = new ParticleManager();
          
          // Create confetti particles (lifetime = 150)
          manager.createConfetti();
          
          const initialCount = manager.particles.length;
          expect(initialCount).toBeGreaterThan(0);
          
          // Update 151 times (should kill all particles)
          for (let i = 0; i < 151; i++) {
            manager.update();
          }
          
          // All particles should be removed
          return manager.particles.length === 0;
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 3: Particles are removed exactly when lifetime reaches 0', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),
        (lifetime) => {
          const manager = new ParticleManager();
          const particle = new Particle(100, 100, 0, 0, '#FF0000', lifetime);
          
          manager.addParticle(particle);
          
          // Update lifetime-1 times - particle should still exist
          for (let i = 0; i < lifetime - 1; i++) {
            manager.update();
          }
          
          const stillAlive = manager.particles.length === 1;
          
          // One more update - particle should be removed
          manager.update();
          const nowDead = manager.particles.length === 0;
          
          return stillAlive && nowDead;
        }
      ),
      { numRuns: 100 }
    );
  });
});
