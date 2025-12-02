// Game Configuration
const config = {
    canvas: {
        width: 1200,
        height: 600
    },
    player: {
        width: 50,
        height: 50,
        speed: 5,
        jumpPower: 12,
        gravity: 0.5,
        friction: 0.8
    },
    camera: {
        smoothing: 0.1
    }
};

// Storage Manager
const StorageManager = {
    saveHighScore(score) {
        try {
            localStorage.setItem('kiro_high_score', score.toString());
            return true;
        } catch (e) {
            console.error('Failed to save high score:', e);
            return false;
        }
    },

    loadHighScore() {
        try {
            const highScore = localStorage.getItem('kiro_high_score');
            if (!highScore) return 0;
            
            const parsed = parseInt(highScore, 10);
            return isNaN(parsed) ? 0 : parsed;
        } catch (e) {
            console.error('Failed to load high score:', e);
            return 0;
        }
    },

    saveGameHistory(score, level, timestamp) {
        try {
            const history = this.loadGameHistory();
            const isHighScore = score > this.loadHighScore();
            
            history.push({
                score,
                level,
                timestamp,
                isHighScore
            });
            
            // Keep only last 100 entries to prevent quota issues
            if (history.length > 100) {
                history.shift();
            }
            
            localStorage.setItem('kiro_game_history', JSON.stringify(history));
            return true;
        } catch (e) {
            console.error('Failed to save game history:', e);
            return false;
        }
    },

    loadGameHistory() {
        try {
            const history = localStorage.getItem('kiro_game_history');
            return history ? JSON.parse(history) : [];
        } catch (e) {
            console.error('Failed to load game history:', e);
            return [];
        }
    }
};

// Game State
const game = {
    canvas: null,
    ctx: null,
    player: null,
    platforms: [],
    collectibles: [],
    boss: null,
    bossActive: false,
    camera: { x: 0, y: 0 },
    keys: {},
    score: 0,
    highScore: 0,
    lives: 3,
    level: 1,
    gameOver: false,
    levelComplete: false,
    playerImage: null,
    imageLoaded: false,
    particleManager: null,
    confettiTriggered: false
};

// Particle Class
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
        // Update position
        this.x += this.velocityX;
        this.y += this.velocityY;
        
        // Decrease lifetime
        this.lifetime--;
        
        // Update opacity based on remaining lifetime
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

// TrailParticle Class
class TrailParticle extends Particle {
    constructor(x, y) {
        super(x, y, 0, 0, '#790ECB', 30);
        this.size = 6;
    }
}

// ExplosionParticle Class
class ExplosionParticle extends Particle {
    constructor(x, y, angle) {
        const speed = 2 + Math.random() * 2;
        const velocityX = Math.cos(angle) * speed;
        const velocityY = Math.sin(angle) * speed;
        const lifetime = 40 + Math.floor(Math.random() * 20);
        
        super(x, y, velocityX, velocityY, '#FF6600', lifetime);
        this.size = 3 + Math.random() * 3;
        this.gravity = 0.15;
    }

    update() {
        // Apply gravity to vertical velocity
        this.velocityY += this.gravity;
        
        // Call parent update
        super.update();
    }
}

// SparkleParticle Class
class SparkleParticle extends Particle {
    constructor(x, y, color) {
        // Random angle for radial emission
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random();
        const velocityX = Math.cos(angle) * speed;
        const velocityY = Math.sin(angle) * speed;
        const lifetime = 30 + Math.floor(Math.random() * 20);
        
        super(x, y, velocityX, velocityY, color, lifetime);
        this.size = 2 + Math.random() * 3;
        this.twinkleSpeed = 0.1;
        this.twinklePhase = Math.random() * Math.PI * 2; // Random starting phase
    }

    update() {
        // Update position and lifetime
        super.update();
        
        // Twinkling effect: oscillate opacity using sine wave
        const baseOpacity = this.lifetime / this.maxLifetime;
        const twinkle = Math.sin(this.twinklePhase) * 0.3 + 0.7; // Oscillates between 0.4 and 1.0
        this.opacity = baseOpacity * twinkle;
        
        // Advance twinkle phase
        this.twinklePhase += this.twinkleSpeed;
    }
}

// ConfettiParticle Class
class ConfettiParticle extends Particle {
    constructor(x, y) {
        // Initial velocities
        const velocityX = (Math.random() - 0.5) * 2;
        const velocityY = Math.random() * 2 + 1;
        const lifetime = 120 + Math.floor(Math.random() * 60); // 120-180 frames
        
        // Random color from palette
        const colors = ['#790ECB', '#FFD700', '#00FFFF', '#00FF00'];
        const color = colors[Math.floor(Math.random() * colors.length)];
        
        super(x, y, velocityX, velocityY, color, lifetime);
        
        // Rectangular shape properties
        this.width = 3;
        this.height = 8;
        
        // Rotation properties
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.2;
        
        // Horizontal drift properties (sine wave motion)
        this.driftPhase = Math.random() * Math.PI * 2;
        this.driftSpeed = 0.05 + Math.random() * 0.05;
        this.driftAmplitude = 0.5 + Math.random() * 0.5;
        
        // Gravity
        this.gravity = 0.1;
    }

    update() {
        // Apply gravity to vertical velocity
        this.velocityY += this.gravity;
        
        // Apply horizontal drift using sine wave
        const drift = Math.sin(this.driftPhase) * this.driftAmplitude;
        this.x += this.velocityX + drift;
        this.y += this.velocityY;
        
        // Update drift phase
        this.driftPhase += this.driftSpeed;
        
        // Update rotation
        this.rotation += this.rotationSpeed;
        
        // Decrease lifetime
        this.lifetime--;
        
        // Update opacity based on remaining lifetime
        this.opacity = this.lifetime / this.maxLifetime;
    }

    draw(ctx, cameraX, cameraY) {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        
        // Translate to particle position (accounting for camera)
        ctx.translate(this.x - cameraX, this.y - cameraY);
        
        // Rotate
        ctx.rotate(this.rotation);
        
        // Draw rectangle
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        
        ctx.restore();
    }
}

// ParticleManager Class
class ParticleManager {
    constructor() {
        this.particles = [];
        this.maxParticles = 500;
        this.trailCounter = 0;
    }

    addParticle(particle) {
        // Only add if under the limit
        if (this.particles.length < this.maxParticles) {
            this.particles.push(particle);
        }
    }

    update() {
        // Update all particles
        for (let particle of this.particles) {
            particle.update();
        }
        
        // Remove dead particles
        this.particles = this.particles.filter(particle => !particle.isDead());
    }

    draw(ctx, cameraX, cameraY) {
        for (let particle of this.particles) {
            particle.draw(ctx, cameraX, cameraY);
        }
    }

    createTrail(x, y) {
        const particle = new TrailParticle(x, y);
        this.addParticle(particle);
    }

    createExplosion(x, y, count = 10) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
            const particle = new ExplosionParticle(x, y, angle);
            this.addParticle(particle);
        }
    }

    createSparkles(x, y, color, count = 8) {
        for (let i = 0; i < count; i++) {
            const particle = new SparkleParticle(x, y, color);
            this.addParticle(particle);
        }
    }
    
    getCollectibleColor(type) {
        // Color mapping for collectible types
        const colorMap = {
            'star': '#FFD700',    // Gold
            'circle': '#00FF00',  // Green
            'diamond': '#00FFFF'  // Cyan
        };
        return colorMap[type] || '#FFFFFF';
    }

    createConfetti() {
        // Spawn 50-80 confetti particles across top of screen
        const count = 50 + Math.floor(Math.random() * 31); // 50-80 particles
        
        for (let i = 0; i < count; i++) {
            // Spawn across the width of the visible screen
            const x = Math.random() * config.canvas.width + game.camera.x;
            const y = game.camera.y - 20; // Just above the visible screen
            
            const particle = new ConfettiParticle(x, y);
            this.addParticle(particle);
        }
    }
}

// Player Class
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = config.player.width;
        this.height = config.player.height;
        this.velocityX = 0;
        this.velocityY = 0;
        this.isGrounded = false;
        this.isJumping = false;
        this.jumpHoldTime = 0;
        this.maxJumpHoldTime = 15; // Frames to hold for max boost (25% higher)
    }

    update() {
        // Horizontal movement
        if (game.keys['ArrowLeft'] || game.keys['a'] || game.keys['A']) {
            this.velocityX = -config.player.speed;
        } else if (game.keys['ArrowRight'] || game.keys['d'] || game.keys['D']) {
            this.velocityX = config.player.speed;
        } else {
            this.velocityX *= config.player.friction;
        }

        const jumpKeyPressed = game.keys[' '] || game.keys['ArrowUp'] || game.keys['w'] || game.keys['W'];

        // Jumping
        if (jumpKeyPressed && this.isGrounded && !this.isJumping) {
            this.velocityY = -config.player.jumpPower;
            this.isGrounded = false;
            this.isJumping = true;
            this.jumpHoldTime = 0;
        }

        // Variable jump height - hold for higher jump (up to 25% boost)
        if (this.isJumping && jumpKeyPressed && this.velocityY < 0 && this.jumpHoldTime < this.maxJumpHoldTime) {
            // Apply additional upward force while holding jump
            // This gives 25% extra height over maxJumpHoldTime frames
            const jumpBoost = (config.player.jumpPower * 0.25) / this.maxJumpHoldTime;
            this.velocityY -= jumpBoost;
            this.jumpHoldTime++;
        }

        // Release jump key - cut jump short for precise control
        if (!jumpKeyPressed) {
            this.isJumping = false;
            this.jumpHoldTime = 0;
            // If player is still ascending, reduce upward velocity for responsive control
            if (this.velocityY < 0) {
                this.velocityY *= 0.5;
            }
        }

        // Apply gravity
        this.velocityY += config.player.gravity;

        // Update position
        this.x += this.velocityX;
        this.y += this.velocityY;

        // Generate trail particles when moving (throttled every 2-3 frames)
        const isMoving = Math.abs(this.velocityX) > 0.5 || Math.abs(this.velocityY) > 0.5;
        if (isMoving) {
            game.particleManager.trailCounter++;
            if (game.particleManager.trailCounter >= 2) {
                game.particleManager.createTrail(
                    this.x + this.width / 2,
                    this.y + this.height / 2
                );
                game.particleManager.trailCounter = 0;
            }
        }

        // Check collisions
        this.isGrounded = false;
        this.checkPlatformCollisions();
        this.checkCollectibles();

        // Check if player fell off the map
        if (this.y > config.canvas.height + 200) {
            this.die();
        }

        // Check if player reached boss area
        if (this.x > 4500 && !game.bossActive) {
            game.bossActive = true;
            game.boss = new Boss(4700, 300);
        }
        
        // Lock player in boss arena when boss is active
        if (game.bossActive && game.boss && game.boss.lives > 0) {
            if (this.x < 4500) this.x = 4500; // Left boundary
            if (this.x > 5050) this.x = 5050; // Right boundary
        }
    }

    checkPlatformCollisions() {
        for (let platform of game.platforms) {
            if (this.intersects(platform)) {
                // Bottom collision (landing on platform)
                if (this.velocityY > 0 && this.y + this.height - this.velocityY <= platform.y) {
                    this.y = platform.y - this.height;
                    this.velocityY = 0;
                    this.isGrounded = true;
                    // Create explosion on landing
                    game.particleManager.createExplosion(
                        this.x + this.width / 2,
                        this.y + this.height,
                        8
                    );
                }
                // Top collision (hitting head)
                else if (this.velocityY < 0 && this.y - this.velocityY >= platform.y + platform.height) {
                    this.y = platform.y + platform.height;
                    this.velocityY = 0;
                    // Create explosion on head collision
                    game.particleManager.createExplosion(
                        this.x + this.width / 2,
                        this.y,
                        6
                    );
                }
                // Side collisions
                else if (this.velocityX > 0) {
                    this.x = platform.x - this.width;
                    this.velocityX = 0;
                    // Create explosion on side collision
                    game.particleManager.createExplosion(
                        this.x + this.width,
                        this.y + this.height / 2,
                        6
                    );
                } else if (this.velocityX < 0) {
                    this.x = platform.x + platform.width;
                    this.velocityX = 0;
                    // Create explosion on side collision
                    game.particleManager.createExplosion(
                        this.x,
                        this.y + this.height / 2,
                        6
                    );
                }
            }
        }
    }

    checkCollectibles() {
        for (let i = game.collectibles.length - 1; i >= 0; i--) {
            const collectible = game.collectibles[i];
            if (!collectible.collected && this.intersects(collectible)) {
                collectible.collected = true;
                game.score += collectible.points;
                
                // Create sparkle particles at collectible position
                const sparkleColor = game.particleManager.getCollectibleColor(collectible.type);
                game.particleManager.createSparkles(
                    collectible.x + collectible.width / 2,
                    collectible.y + collectible.height / 2,
                    sparkleColor,
                    8
                );
                
                updateHUD();
                game.collectibles.splice(i, 1);
            }
        }
    }

    intersects(rect) {
        return this.x < rect.x + rect.width &&
               this.x + this.width > rect.x &&
               this.y < rect.y + rect.height &&
               this.y + this.height > rect.y;
    }

    die() {
        // Create explosion at death location
        game.particleManager.createExplosion(
            this.x + this.width / 2,
            this.y + this.height / 2,
            12
        );
        
        game.lives--;
        updateHUD();
        
        if (game.lives <= 0) {
            game.gameOver = true;
            showGameOver();
        } else {
            this.reset();
        }
    }

    reset() {
        this.x = 100;
        this.y = 100;
        this.velocityX = 0;
        this.velocityY = 0;
        this.isGrounded = false;
        this.isJumping = false;
        this.jumpHoldTime = 0;
        
        // Reset boss when player dies
        if (game.bossActive && game.boss) {
            game.boss.lives = 2;
            game.boss.x = 4700;
            game.boss.y = 300;
            game.boss.velocityX = 0;
            game.boss.velocityY = 0;
            game.boss.invulnerable = false;
            game.boss.invulnerableTimer = 0;
        }
    }

    draw(ctx) {
        if (game.imageLoaded && game.playerImage) {
            ctx.drawImage(game.playerImage, this.x - game.camera.x, this.y - game.camera.y, this.width, this.height);
        } else {
            // Fallback rectangle if image not loaded
            ctx.fillStyle = '#790ECB';
            ctx.fillRect(this.x - game.camera.x, this.y - game.camera.y, this.width, this.height);
        }
    }
}

// Platform Class
class Platform {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }

    draw(ctx) {
        ctx.fillStyle = '#2a2a2a';
        ctx.fillRect(this.x - game.camera.x, this.y - game.camera.y, this.width, this.height);
        ctx.strokeStyle = '#790ECB';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x - game.camera.x, this.y - game.camera.y, this.width, this.height);
    }
}

// Collectible Class
class Collectible {
    constructor(x, y, points, type) {
        this.x = x;
        this.y = y;
        this.width = 20;
        this.height = 20;
        this.points = points;
        this.type = type;
        this.collected = false;
        this.rotation = 0;
    }

    draw(ctx) {
        if (this.collected) return;

        this.rotation += 0.05;
        
        ctx.save();
        ctx.translate(this.x - game.camera.x + this.width / 2, this.y - game.camera.y + this.height / 2);
        ctx.rotate(this.rotation);

        if (this.type === 'star') {
            this.drawStar(ctx);
        } else if (this.type === 'circle') {
            this.drawCircle(ctx);
        } else {
            this.drawDiamond(ctx);
        }

        ctx.restore();
    }

    drawStar(ctx) {
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
            const x = Math.cos(angle) * 10;
            const y = Math.sin(angle) * 10;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
    }

    drawCircle(ctx) {
        ctx.fillStyle = '#00FF00';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
    }

    drawDiamond(ctx) {
        ctx.fillStyle = '#00FFFF';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(10, 0);
        ctx.lineTo(0, 10);
        ctx.lineTo(-10, 0);
        ctx.closePath();
        ctx.fill();
    }
}

// Boss Class
class Boss {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = config.player.width * 1.2; // 20% larger
        this.height = config.player.height * 1.2;
        this.velocityX = 0;
        this.velocityY = 0;
        this.lives = 2;
        this.isGrounded = false;
        this.moveTimer = 0;
        this.moveInterval = 60; // Change direction every 60 frames
        this.currentAction = 'idle';
        this.invulnerable = false;
        this.invulnerableTimer = 0;
        this.invulnerableDuration = 60; // 1 second of invulnerability after hit
    }

    update() {
        if (this.lives <= 0) return;

        // Update invulnerability
        if (this.invulnerable) {
            this.invulnerableTimer--;
            if (this.invulnerableTimer <= 0) {
                this.invulnerable = false;
            }
        }

        // Random movement AI
        this.moveTimer++;
        if (this.moveTimer >= this.moveInterval) {
            this.moveTimer = 0;
            this.chooseAction();
        }

        // Execute current action
        if (this.currentAction === 'chase') {
            // Move towards player
            if (game.player.x < this.x) {
                this.velocityX = -config.player.speed * 0.7;
            } else {
                this.velocityX = config.player.speed * 0.7;
            }
            
            // Jump if player is above
            if (game.player.y < this.y - 50 && this.isGrounded) {
                this.velocityY = -config.player.jumpPower * 0.9;
                this.isGrounded = false;
            }
        } else if (this.currentAction === 'patrol') {
            // Random patrol
            this.velocityX = (Math.random() - 0.5) * config.player.speed;
            
            // Random jump
            if (Math.random() < 0.1 && this.isGrounded) {
                this.velocityY = -config.player.jumpPower * 0.8;
                this.isGrounded = false;
            }
        } else {
            // Idle
            this.velocityX *= config.player.friction;
        }

        // Apply gravity
        this.velocityY += config.player.gravity;

        // Update position
        this.x += this.velocityX;
        this.y += this.velocityY;

        // Check platform collisions
        this.isGrounded = false;
        this.checkPlatformCollisions();

        // Check collision with player
        this.checkPlayerCollision();

        // Keep boss in arena bounds
        if (this.x < 4500) this.x = 4500;
        if (this.x > 5050) this.x = 5050;
    }

    chooseAction() {
        const distanceToPlayer = Math.abs(game.player.x - this.x);
        
        if (distanceToPlayer < 300) {
            // Close to player - chase
            this.currentAction = 'chase';
            this.moveInterval = 90;
        } else if (Math.random() < 0.5) {
            // Random patrol
            this.currentAction = 'patrol';
            this.moveInterval = 60;
        } else {
            // Idle
            this.currentAction = 'idle';
            this.moveInterval = 30;
        }
    }

    checkPlatformCollisions() {
        for (let platform of game.platforms) {
            if (this.intersects(platform)) {
                // Bottom collision (landing on platform)
                if (this.velocityY > 0 && this.y + this.height - this.velocityY <= platform.y) {
                    this.y = platform.y - this.height;
                    this.velocityY = 0;
                    this.isGrounded = true;
                }
                // Top collision
                else if (this.velocityY < 0 && this.y - this.velocityY >= platform.y + platform.height) {
                    this.y = platform.y + platform.height;
                    this.velocityY = 0;
                }
                // Side collisions
                else if (this.velocityX > 0) {
                    this.x = platform.x - this.width;
                    this.velocityX = 0;
                } else if (this.velocityX < 0) {
                    this.x = platform.x + platform.width;
                    this.velocityX = 0;
                }
            }
        }
    }

    checkPlayerCollision() {
        if (!this.intersects(game.player)) return;

        // Check if player jumped on boss's head
        const playerBottom = game.player.y + game.player.height;
        const bossTop = this.y + this.height * 0.3; // Top 30% of boss is "head"

        if (game.player.velocityY > 0 && playerBottom <= bossTop && !this.invulnerable) {
            // Player hit boss's head
            this.takeDamage();
            game.player.velocityY = -config.player.jumpPower * 0.7; // Bounce player up
        } else {
            // Boss hit player
            game.player.die();
        }
    }

    takeDamage() {
        this.lives--;
        this.invulnerable = true;
        this.invulnerableTimer = this.invulnerableDuration;

        // Create explosion effect
        game.particleManager.createExplosion(
            this.x + this.width / 2,
            this.y + this.height / 2,
            15
        );

        if (this.lives <= 0) {
            // Boss defeated
            game.score += 100;
            updateHUD();
            
            // Big explosion
            game.particleManager.createExplosion(
                this.x + this.width / 2,
                this.y + this.height / 2,
                30
            );
            
            // Trigger level complete after short delay
            setTimeout(() => {
                game.levelComplete = true;
                showLevelComplete();
            }, 500);
        }
    }

    intersects(rect) {
        return this.x < rect.x + rect.width &&
               this.x + this.width > rect.x &&
               this.y < rect.y + rect.height &&
               this.y + this.height > rect.y;
    }

    draw(ctx) {
        if (this.lives <= 0) return;

        // Flicker when invulnerable
        if (this.invulnerable && Math.floor(this.invulnerableTimer / 5) % 2 === 0) {
            return;
        }

        if (game.imageLoaded && game.playerImage) {
            // Draw with red tint
            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.drawImage(game.playerImage, this.x - game.camera.x, this.y - game.camera.y, this.width, this.height);
            
            // Apply red overlay
            ctx.globalCompositeOperation = 'multiply';
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(this.x - game.camera.x, this.y - game.camera.y, this.width, this.height);
            
            ctx.globalCompositeOperation = 'destination-in';
            ctx.drawImage(game.playerImage, this.x - game.camera.x, this.y - game.camera.y, this.width, this.height);
            
            ctx.restore();
        } else {
            // Fallback red rectangle
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(this.x - game.camera.x, this.y - game.camera.y, this.width, this.height);
        }

        // Draw health bar
        const barWidth = this.width;
        const barHeight = 5;
        const barX = this.x - game.camera.x;
        const barY = this.y - game.camera.y - 10;

        ctx.fillStyle = '#333';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(barX, barY, (barWidth * this.lives) / 2, barHeight);
    }
}

// Initialize Game
function init() {
    game.canvas = document.getElementById('gameCanvas');
    game.ctx = game.canvas.getContext('2d');
    game.canvas.width = config.canvas.width;
    game.canvas.height = config.canvas.height;

    // Load high score from storage
    game.highScore = StorageManager.loadHighScore();

    // Load player image
    game.playerImage = new Image();
    game.playerImage.onload = () => {
        game.imageLoaded = true;
    };
    game.playerImage.onerror = () => {
        console.log('Could not load kiro-logo.png, using fallback rectangle');
        game.imageLoaded = false;
    };
    game.playerImage.src = 'kiro-logo.png';

    // Create player
    game.player = new Player(100, 100);

    // Create particle manager
    game.particleManager = new ParticleManager();

    // Create level
    createLevel();

    // Event listeners
    window.addEventListener('keydown', (e) => {
        game.keys[e.key] = true;
        if (e.key === ' ' || e.key === 'ArrowUp') {
            e.preventDefault();
        }
    });

    window.addEventListener('keyup', (e) => {
        game.keys[e.key] = false;
    });

    document.getElementById('restartBtn').addEventListener('click', restartGame);
    document.getElementById('nextLevelBtn').addEventListener('click', nextLevel);

    // Start game loop
    gameLoop();
}

// Create Level
function createLevel() {
    game.platforms = [];
    game.collectibles = [];
    game.boss = null;
    game.bossActive = false;

    // Ground platforms with gaps (original level design)
    game.platforms.push(new Platform(0, 550, 800, 50));
    game.platforms.push(new Platform(900, 550, 600, 50));
    game.platforms.push(new Platform(1600, 550, 500, 50));
    game.platforms.push(new Platform(2200, 550, 700, 50));
    game.platforms.push(new Platform(3000, 550, 600, 50));
    game.platforms.push(new Platform(3700, 550, 800, 50));
    
    // Boss arena - continuous flat platform (no gaps!)
    game.platforms.push(new Platform(4500, 550, 600, 50));

    // Mid-level platforms
    game.platforms.push(new Platform(600, 450, 200, 20));
    game.platforms.push(new Platform(1000, 400, 150, 20));
    game.platforms.push(new Platform(1300, 350, 200, 20));
    game.platforms.push(new Platform(1700, 450, 180, 20));
    game.platforms.push(new Platform(2000, 380, 150, 20));
    game.platforms.push(new Platform(2400, 420, 200, 20));
    game.platforms.push(new Platform(2800, 350, 150, 20));
    game.platforms.push(new Platform(3200, 400, 200, 20));
    game.platforms.push(new Platform(3600, 450, 150, 20));
    game.platforms.push(new Platform(4000, 380, 200, 20));

    // High platforms
    game.platforms.push(new Platform(800, 300, 150, 20));
    game.platforms.push(new Platform(1500, 250, 180, 20));
    game.platforms.push(new Platform(2200, 280, 150, 20));
    game.platforms.push(new Platform(2900, 220, 200, 20));
    game.platforms.push(new Platform(3400, 260, 150, 20));
    game.platforms.push(new Platform(4100, 240, 180, 20));

    // Add collectibles
    addCollectible(700, 400, 10, 'circle');
    addCollectible(850, 250, 20, 'star');
    addCollectible(1100, 350, 10, 'circle');
    addCollectible(1400, 300, 20, 'star');
    addCollectible(1550, 200, 30, 'diamond');
    addCollectible(1800, 400, 10, 'circle');
    addCollectible(2100, 330, 20, 'star');
    addCollectible(2250, 230, 30, 'diamond');
    addCollectible(2500, 370, 10, 'circle');
    addCollectible(2850, 300, 20, 'star');
    addCollectible(2950, 170, 30, 'diamond');
    addCollectible(3250, 350, 10, 'circle');
    addCollectible(3450, 210, 30, 'diamond');
    addCollectible(3650, 400, 20, 'star');
    addCollectible(4050, 330, 10, 'circle');
    addCollectible(4150, 190, 30, 'diamond');
    addCollectible(4300, 500, 20, 'star');
}

function addCollectible(x, y, points, type) {
    game.collectibles.push(new Collectible(x, y, points, type));
}

// Update Camera
function updateCamera() {
    const targetX = game.player.x - config.canvas.width / 3;
    const targetY = game.player.y - config.canvas.height / 2;

    game.camera.x += (targetX - game.camera.x) * config.camera.smoothing;
    game.camera.y += (targetY - game.camera.y) * config.camera.smoothing;

    // Clamp camera
    game.camera.x = Math.max(0, game.camera.x);
    game.camera.y = Math.max(0, Math.min(game.camera.y, 0));
}

// Update HUD
function updateHUD() {
    document.getElementById('score').textContent = game.score;
    document.getElementById('highScore').textContent = game.highScore;
    document.getElementById('lives').textContent = game.lives;
    document.getElementById('level').textContent = game.level;
    
    // Check if current score exceeds high score
    if (game.score > game.highScore) {
        // Trigger confetti only once per high score milestone
        if (!game.confettiTriggered) {
            game.particleManager.createConfetti();
            game.confettiTriggered = true;
        }
        
        // Update high score
        game.highScore = game.score;
        
        // Save to LocalStorage immediately
        StorageManager.saveHighScore(game.highScore);
    } else if (game.score < game.highScore) {
        // Reset confetti trigger when score drops below high score
        // This allows confetti to trigger again when a new high score is achieved
        game.confettiTriggered = false;
    }
}

// Show Game Over
function showGameOver() {
    // Save game history
    StorageManager.saveGameHistory(game.score, game.level, Date.now());
    
    document.getElementById('finalScore').textContent = game.score;
    document.getElementById('gameOver').classList.remove('hidden');
}

// Show Level Complete
function showLevelComplete() {
    document.getElementById('levelScore').textContent = game.score;
    document.getElementById('levelComplete').classList.remove('hidden');
}

// Restart Game
function restartGame() {
    game.score = 0;
    game.lives = 3;
    game.level = 1;
    game.gameOver = false;
    game.levelComplete = false;
    game.confettiTriggered = false;
    game.boss = null;
    game.bossActive = false;
    game.player.reset();
    game.camera.x = 0;
    game.camera.y = 0;
    createLevel();
    updateHUD();
    document.getElementById('gameOver').classList.add('hidden');
}

// Next Level
function nextLevel() {
    game.level++;
    game.levelComplete = false;
    game.boss = null;
    game.bossActive = false;
    game.player.reset();
    game.camera.x = 0;
    game.camera.y = 0;
    createLevel();
    updateHUD();
    document.getElementById('levelComplete').classList.add('hidden');
}

// Game Loop
function gameLoop() {
    if (!game.gameOver && !game.levelComplete) {
        // Update
        game.player.update();
        if (game.bossActive && game.boss) {
            game.boss.update();
        }
        game.particleManager.update();
        updateCamera();

        // Clear canvas
        game.ctx.fillStyle = '#0a0a0a';
        game.ctx.fillRect(0, 0, config.canvas.width, config.canvas.height);

        // Draw
        game.platforms.forEach(platform => platform.draw(game.ctx));
        game.collectibles.forEach(collectible => collectible.draw(game.ctx));
        if (game.bossActive && game.boss) {
            game.boss.draw(game.ctx);
        }
        game.particleManager.draw(game.ctx, game.camera.x, game.camera.y);
        game.player.draw(game.ctx);
    }

    requestAnimationFrame(gameLoop);
}

// Start the game
init();
