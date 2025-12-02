# Project Structure

## File Organization
```
/
├── index.html          # Main HTML entry point
├── game.js             # Complete game implementation
├── style.css           # All styling and UI
├── kiro-logo.png       # Player sprite asset
└── .kiro/
    └── steering/       # AI assistant guidance files
```

## Code Organization in game.js

### Configuration (Top)
- `config` object with canvas, player physics, and camera settings

### Game State
- `game` object holds all runtime state (canvas, entities, score, lives, etc.)

### Classes (Middle)
- `Player` - Character with movement, collision, and death logic
- `Platform` - Static rectangular platforms
- `Collectible` - Rotating items with different types (star, circle, diamond)

### Game Functions (Bottom)
- `init()` - Setup canvas, load assets, create level, bind events
- `createLevel()` - Spawn platforms and collectibles
- `updateCamera()` - Smooth camera following
- `updateHUD()` - Sync UI with game state
- `gameLoop()` - Main update/render loop
- UI handlers for game over, level complete, restart

## Styling Conventions
- Dark theme base (#0a0a0a background)
- Kiro purple (#790ECB) for primary accents and borders
- Overlays use semi-transparent dark backgrounds
- Buttons have hover effects with scale transforms
- Pixel-perfect rendering with `image-rendering: pixelated`

## Naming Conventions
- camelCase for variables and functions
- PascalCase for classes
- Descriptive names (e.g., `isGrounded`, `velocityX`, `checkPlatformCollisions`)
