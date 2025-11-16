/**
 * Behavioral Simulation Service
 * Simulates human-like browsing behaviors including mouse movements,
 * scrolling patterns, reading behaviors, and interaction timing
 */

class BehaviorSimulator {
  constructor() {
    this.isActive = false;
    this.behaviorQueue = [];
    this.currentBehavior = null;
    this.mouseTrail = [];
    this.scrollHistory = [];
    this.readingPatterns = new Map();
    this.interactionHistory = [];
    
    this.config = {
      mouseMovement: {
        enabled: true,
        frequency: 2000, // Every 2 seconds
        smoothness: 0.8,
        naturalVariation: 0.3
      },
      scrolling: {
        enabled: true,
        readingSpeed: 200, // words per minute
        pauseProbability: 0.3,
        backtrackProbability: 0.1
      },
      timing: {
        minActionDelay: 500,
        maxActionDelay: 3000,
        readingDelay: 1500,
        thinkingDelay: 2500
      }
    };
    
    this.initializeBehaviorPatterns();
  }

  /**
   * Initialize behavior patterns based on common user behaviors
   */
  initializeBehaviorPatterns() {
    this.behaviorPatterns = {
      reading: {
        scrollSpeed: 'slow',
        pauseFrequency: 'high',
        mouseMovement: 'minimal',
        dwellTime: { min: 3000, max: 8000 }
      },
      browsing: {
        scrollSpeed: 'medium',
        pauseFrequency: 'medium',
        mouseMovement: 'moderate',
        dwellTime: { min: 1000, max: 4000 }
      },
      searching: {
        scrollSpeed: 'fast',
        pauseFrequency: 'low',
        mouseMovement: 'active',
        dwellTime: { min: 500, max: 2000 }
      },
      comparing: {
        scrollSpeed: 'variable',
        pauseFrequency: 'high',
        mouseMovement: 'focused',
        dwellTime: { min: 2000, max: 6000 }
      }
    };
  }

  /**
   * Start behavioral simulation
   */
  async startSimulation(behaviorType = 'browsing') {
    if (this.isActive) {
      console.log('[BehaviorSim] Already active, switching behavior type');
      this.currentBehaviorType = behaviorType;
      return;
    }
    
    this.isActive = true;
    this.currentBehaviorType = behaviorType;
    
    console.log(`[BehaviorSim] Starting ${behaviorType} simulation`);
    
    // Start behavior loops
    this.startMouseSimulation();
    this.startScrollSimulation();
    this.startReadingSimulation();
  }

  /**
   * Stop behavioral simulation
   */
  stopSimulation() {
    this.isActive = false;
    this.behaviorQueue = [];
    this.currentBehavior = null;
    
    // Clear any running timers
    if (this.mouseTimer) clearTimeout(this.mouseTimer);
    if (this.scrollTimer) clearTimeout(this.scrollTimer);
    if (this.readingTimer) clearTimeout(this.readingTimer);
    
    console.log('[BehaviorSim] Simulation stopped');
  }

  /**
   * Start mouse movement simulation
   */
  startMouseSimulation() {
    if (!this.config.mouseMovement.enabled || !this.isActive) return;
    
    const simulateMouseMove = () => {
      if (!this.isActive) return;
      
      this.simulateNaturalMouseMovement();
      
      // Schedule next movement
      const delay = this.config.mouseMovement.frequency + 
                   (Math.random() - 0.5) * this.config.mouseMovement.frequency * 0.5;
      
      this.mouseTimer = setTimeout(simulateMouseMove, delay);
    };
    
    simulateMouseMove();
  }

  /**
   * Simulate natural mouse movement patterns
   */
  simulateNaturalMouseMovement() {
    const pattern = this.behaviorPatterns[this.currentBehaviorType];
    if (!pattern || pattern.mouseMovement === 'minimal') return;
    
    const viewport = {
      width: window.innerWidth,
      height: window.innerHeight
    };
    
    // Generate target position based on content
    const target = this.generateMouseTarget(viewport);
    
    // Create smooth movement path
    const path = this.generateMousePath(this.getLastMousePosition(), target);
    
    // Execute movement
    this.executeMousePath(path);
  }

  /**
   * Generate realistic mouse target based on page content
   */
  generateMouseTarget(viewport) {
    // Find interactive elements
    const interactiveElements = document.querySelectorAll(
      'a, button, input, select, textarea, [onclick], [role="button"]'
    );
    
    // Find text content areas
    const textElements = document.querySelectorAll('p, div, span, h1, h2, h3, h4, h5, h6');
    
    let target = { x: 0, y: 0 };
    
    if (Math.random() < 0.3 && interactiveElements.length > 0) {
      // 30% chance to target interactive elements
      const element = interactiveElements[Math.floor(Math.random() * interactiveElements.length)];
      const rect = element.getBoundingClientRect();
      target = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      };
    } else if (Math.random() < 0.6 && textElements.length > 0) {
      // 60% chance to target text areas
      const element = textElements[Math.floor(Math.random() * textElements.length)];
      const rect = element.getBoundingClientRect();
      target = {
        x: rect.left + Math.random() * rect.width,
        y: rect.top + Math.random() * rect.height
      };
    } else {
      // Random position
      target = {
        x: Math.random() * viewport.width,
        y: Math.random() * viewport.height
      };
    }
    
    // Ensure target is within viewport
    target.x = Math.max(0, Math.min(viewport.width, target.x));
    target.y = Math.max(0, Math.min(viewport.height, target.y));
    
    return target;
  }

  /**
   * Generate smooth mouse movement path
   */
  generateMousePath(start, end) {
    const distance = Math.sqrt(Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2));
    const steps = Math.max(5, Math.floor(distance / 20)); // One step per 20 pixels
    
    const path = [];
    
    for (let i = 0; i <= steps; i++) {
      const progress = i / steps;
      
      // Use easing function for natural movement
      const easedProgress = this.easeInOutCubic(progress);
      
      // Add some natural variation
      const variation = (Math.random() - 0.5) * 10 * this.config.mouseMovement.naturalVariation;
      
      const point = {
        x: start.x + (end.x - start.x) * easedProgress + variation,
        y: start.y + (end.y - start.y) * easedProgress + variation,
        timestamp: Date.now() + i * 16 // 60fps timing
      };
      
      path.push(point);
    }
    
    return path;
  }

  /**
   * Execute mouse movement path
   */
  executeMousePath(path) {
    let index = 0;
    
    const executeStep = () => {
      if (index >= path.length || !this.isActive) return;
      
      const point = path[index];
      this.recordMousePosition(point.x, point.y);
      
      index++;
      
      if (index < path.length) {
        setTimeout(executeStep, 16); // 60fps
      }
    };
    
    executeStep();
  }

  /**
   * Get last recorded mouse position
   */
  getLastMousePosition() {
    if (this.mouseTrail.length === 0) {
      return {
        x: window.innerWidth / 2,
        y: window.innerHeight / 2
      };
    }
    
    return this.mouseTrail[this.mouseTrail.length - 1];
  }

  /**
   * Record mouse position for tracking
   */
  recordMousePosition(x, y) {
    this.mouseTrail.push({
      x, y,
      timestamp: Date.now()
    });
    
    // Keep only recent positions
    if (this.mouseTrail.length > 100) {
      this.mouseTrail = this.mouseTrail.slice(-50);
    }
  }

  /**
   * Start scroll simulation
   */
  startScrollSimulation() {
    if (!this.config.scrolling.enabled || !this.isActive) return;
    
    const simulateScroll = () => {
      if (!this.isActive) return;
      
      this.simulateNaturalScrolling();
      
      // Schedule next scroll based on reading pattern
      const delay = this.calculateScrollDelay();
      this.scrollTimer = setTimeout(simulateScroll, delay);
    };
    
    // Start after initial delay
    this.scrollTimer = setTimeout(simulateScroll, 2000);
  }

  /**
   * Simulate natural scrolling behavior
   */
  simulateNaturalScrolling() {
    const pattern = this.behaviorPatterns[this.currentBehaviorType];
    const scrollAmount = this.calculateScrollAmount(pattern.scrollSpeed);
    
    // Determine scroll direction
    let direction = 1; // Down
    
    // Occasionally scroll up (backtracking)
    if (Math.random() < this.config.scrolling.backtrackProbability) {
      direction = -1;
    }
    
    // Check if we're near bottom of page
    const scrollPosition = window.pageYOffset;
    const pageHeight = document.documentElement.scrollHeight;
    const viewportHeight = window.innerHeight;
    
    if (scrollPosition + viewportHeight >= pageHeight * 0.9) {
      direction = -1; // Scroll up when near bottom
    }
    
    // Execute scroll
    const finalScrollAmount = scrollAmount * direction;
    this.executeSmootScroll(finalScrollAmount);
    
    // Record scroll action
    this.recordScrollAction(finalScrollAmount);
  }

  /**
   * Calculate scroll amount based on speed pattern
   */
  calculateScrollAmount(speed) {
    const baseAmounts = {
      slow: { min: 50, max: 150 },
      medium: { min: 100, max: 300 },
      fast: { min: 200, max: 500 },
      variable: { min: 50, max: 400 }
    };
    
    const range = baseAmounts[speed] || baseAmounts.medium;
    return range.min + Math.random() * (range.max - range.min);
  }

  /**
   * Execute smooth scrolling
   */
  executeSmootScroll(amount) {
    const startPosition = window.pageYOffset;
    const endPosition = Math.max(0, startPosition + amount);
    const distance = endPosition - startPosition;
    const duration = 300 + Math.random() * 200; // 300-500ms
    
    let startTime = null;
    
    const animateScroll = (currentTime) => {
      if (!this.isActive) return;
      
      if (startTime === null) startTime = currentTime;
      
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Use easing for natural scroll
      const easedProgress = this.easeInOutQuad(progress);
      const currentPosition = startPosition + distance * easedProgress;
      
      window.scrollTo(0, currentPosition);
      
      if (progress < 1) {
        requestAnimationFrame(animateScroll);
      }
    };
    
    requestAnimationFrame(animateScroll);
  }

  /**
   * Calculate delay between scroll actions
   */
  calculateScrollDelay() {
    const pattern = this.behaviorPatterns[this.currentBehaviorType];
    const baseDelay = pattern.dwellTime.min + 
                     Math.random() * (pattern.dwellTime.max - pattern.dwellTime.min);
    
    // Add pause probability
    if (Math.random() < this.config.scrolling.pauseProbability) {
      return baseDelay * (1.5 + Math.random()); // 1.5x to 2.5x delay
    }
    
    return baseDelay;
  }

  /**
   * Record scroll action for analysis
   */
  recordScrollAction(amount) {
    this.scrollHistory.push({
      amount,
      position: window.pageYOffset,
      timestamp: Date.now()
    });
    
    // Keep only recent history
    if (this.scrollHistory.length > 50) {
      this.scrollHistory = this.scrollHistory.slice(-25);
    }
  }

  /**
   * Start reading simulation
   */
  startReadingSimulation() {
    const simulateReading = () => {
      if (!this.isActive) return;
      
      this.simulateReadingBehavior();
      
      // Schedule next reading check
      const delay = 5000 + Math.random() * 5000; // 5-10 seconds
      this.readingTimer = setTimeout(simulateReading, delay);
    };
    
    simulateReading();
  }

  /**
   * Simulate reading behavior patterns
   */
  simulateReadingBehavior() {
    // Analyze visible text content
    const textContent = this.getVisibleTextContent();
    if (!textContent || textContent.length === 0) return;
    
    // Estimate reading time based on word count
    const wordCount = textContent.split(/\s+/).length;
    const readingTime = (wordCount / this.config.scrolling.readingSpeed) * 60000; // Convert to ms
    
    // Record reading pattern
    this.recordReadingPattern(wordCount, readingTime);
    
    // Simulate reading pauses
    if (Math.random() < 0.4) { // 40% chance of pause
      this.simulateReadingPause();
    }
  }

  /**
   * Get visible text content on screen
   */
  getVisibleTextContent() {
    const textElements = document.querySelectorAll('p, div, span, h1, h2, h3, h4, h5, h6, li');
    let visibleText = '';
    
    textElements.forEach(element => {
      const rect = element.getBoundingClientRect();
      
      // Check if element is visible in viewport
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        const text = element.textContent || element.innerText;
        if (text && text.trim().length > 10) { // Only meaningful text
          visibleText += text + ' ';
        }
      }
    });
    
    return visibleText.trim();
  }

  /**
   * Record reading pattern for consistency
   */
  recordReadingPattern(wordCount, estimatedTime) {
    const url = window.location.href;
    
    if (!this.readingPatterns.has(url)) {
      this.readingPatterns.set(url, []);
    }
    
    const patterns = this.readingPatterns.get(url);
    patterns.push({
      wordCount,
      estimatedTime,
      actualTime: Date.now(),
      scrollPosition: window.pageYOffset
    });
    
    // Keep only recent patterns
    if (patterns.length > 10) {
      patterns.splice(0, patterns.length - 5);
    }
  }

  /**
   * Simulate reading pause
   */
  simulateReadingPause() {
    const pauseDuration = 1000 + Math.random() * 3000; // 1-4 seconds
    
    // Temporarily stop other behaviors
    const wasActive = this.isActive;
    this.isActive = false;
    
    setTimeout(() => {
      this.isActive = wasActive;
    }, pauseDuration);
  }

  /**
   * Easing functions for natural movement
   */
  easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
  }

  easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  }

  /**
   * Get behavior statistics
   */
  getBehaviorStats() {
    return {
      isActive: this.isActive,
      currentBehaviorType: this.currentBehaviorType,
      mouseTrailLength: this.mouseTrail.length,
      scrollHistoryLength: this.scrollHistory.length,
      readingPatternsCount: this.readingPatterns.size,
      interactionCount: this.interactionHistory.length,
      lastActivity: this.mouseTrail.length > 0 ? 
                   this.mouseTrail[this.mouseTrail.length - 1].timestamp : null
    };
  }

  /**
   * Update behavior configuration
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    console.log('[BehaviorSim] Configuration updated');
  }

  /**
   * Switch behavior type
   */
  switchBehaviorType(behaviorType) {
    if (this.behaviorPatterns[behaviorType]) {
      this.currentBehaviorType = behaviorType;
      console.log(`[BehaviorSim] Switched to ${behaviorType} behavior`);
    }
  }

  /**
   * Clean up resources
   */
  destroy() {
    this.stopSimulation();
    this.mouseTrail = [];
    this.scrollHistory = [];
    this.readingPatterns.clear();
    this.interactionHistory = [];
    
    console.log('[BehaviorSim] Behavior simulator destroyed');
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = BehaviorSimulator;
} else {
  window.BehaviorSimulator = BehaviorSimulator;
}