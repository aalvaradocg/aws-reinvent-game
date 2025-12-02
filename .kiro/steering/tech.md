# Tech Stack

## Core Technologies
- **Vanilla JavaScript (ES6+)** - No frameworks or build tools
- **HTML5 Canvas API** - For rendering game graphics
- **CSS3** - For UI styling and overlays

## Architecture
- Class-based OOP design (Player, Platform, Collectible classes)
- Game loop using `requestAnimationFrame` for 60 FPS target
- Event-driven input handling with keyboard listeners
- Configuration object pattern for game settings

## Key Libraries
None - pure vanilla JavaScript implementation

## Running the Game
Simply open `index.html` in a modern web browser. No build step or server required.

## File Structure
- `index.html` - Main HTML structure and game container
- `game.js` - All game logic, classes, and game loop
- `style.css` - Styling for UI, HUD, and overlays
- `kiro-logo.png` - Player sprite image (fallback to purple rectangle if missing)

## Browser Compatibility
Requires modern browser with Canvas API and ES6 support (Chrome, Firefox, Safari, Edge).
