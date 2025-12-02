/**
 * Unit Tests for StorageManager
 * Feature: game-enhancements
 */

// Mock localStorage for testing
class LocalStorageMock {
  constructor() {
    this.store = {};
  }

  clear() {
    this.store = {};
  }

  getItem(key) {
    return this.store[key] || null;
  }

  setItem(key, value) {
    this.store[key] = String(value);
  }

  removeItem(key) {
    delete this.store[key];
  }
}

global.localStorage = new LocalStorageMock();

// StorageManager implementation (copied from game.js for testing)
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

describe('StorageManager', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('High Score Management', () => {
    test('should save and load high score', () => {
      const score = 1000;
      StorageManager.saveHighScore(score);
      const loaded = StorageManager.loadHighScore();
      expect(loaded).toBe(score);
    });

    test('should return 0 when no high score exists', () => {
      const loaded = StorageManager.loadHighScore();
      expect(loaded).toBe(0);
    });

    test('should handle corrupted high score data', () => {
      localStorage.setItem('kiro_high_score', 'invalid');
      const loaded = StorageManager.loadHighScore();
      expect(loaded).toBe(0);
    });

    test('should update high score when new score is higher', () => {
      StorageManager.saveHighScore(500);
      StorageManager.saveHighScore(1000);
      const loaded = StorageManager.loadHighScore();
      expect(loaded).toBe(1000);
    });
  });

  describe('Game History Management', () => {
    test('should save and load game history', () => {
      const score = 500;
      const level = 1;
      const timestamp = Date.now();
      
      StorageManager.saveGameHistory(score, level, timestamp);
      const history = StorageManager.loadGameHistory();
      
      expect(history.length).toBe(1);
      expect(history[0].score).toBe(score);
      expect(history[0].level).toBe(level);
      expect(history[0].timestamp).toBe(timestamp);
    });

    test('should return empty array when no history exists', () => {
      const history = StorageManager.loadGameHistory();
      expect(history).toEqual([]);
    });

    test('should handle corrupted history data', () => {
      localStorage.setItem('kiro_game_history', 'invalid json');
      const history = StorageManager.loadGameHistory();
      expect(history).toEqual([]);
    });

    test('should append multiple game sessions', () => {
      StorageManager.saveGameHistory(100, 1, Date.now());
      StorageManager.saveGameHistory(200, 2, Date.now());
      StorageManager.saveGameHistory(300, 3, Date.now());
      
      const history = StorageManager.loadGameHistory();
      expect(history.length).toBe(3);
      expect(history[0].score).toBe(100);
      expect(history[1].score).toBe(200);
      expect(history[2].score).toBe(300);
    });

    test('should limit history to 100 entries', () => {
      // Add 105 entries
      for (let i = 0; i < 105; i++) {
        StorageManager.saveGameHistory(i * 10, 1, Date.now());
      }
      
      const history = StorageManager.loadGameHistory();
      expect(history.length).toBe(100);
      
      // First 5 entries should be removed
      expect(history[0].score).toBe(50); // Entry 5
      expect(history[99].score).toBe(1040); // Entry 104
    });

    test('should mark high score games correctly', () => {
      StorageManager.saveHighScore(500);
      
      StorageManager.saveGameHistory(300, 1, Date.now());
      StorageManager.saveGameHistory(600, 2, Date.now());
      
      const history = StorageManager.loadGameHistory();
      expect(history[0].isHighScore).toBe(false);
      expect(history[1].isHighScore).toBe(true);
    });
  });
});
