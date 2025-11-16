/**
 * Stealth Session Manager
 * Manages session rotation, profile switching, and authentication state
 * for maintaining stealth across different browsing contexts
 */

class StealthSessionManager {
  constructor() {
    this.sessions = new Map();
    this.activeSession = null;
    this.profileRotationInterval = 1800000; // 30 minutes
    this.maxSessionAge = 3600000; // 1 hour
    this.authStates = new Map();
    this.rotationTimer = null;
    
    this.initializeSessionManager();
  }

  /**
   * Initialize session manager
   */
  async initializeSessionManager() {
    // Create initial session
    await this.createNewSession();
    
    // Start automatic rotation
    this.startAutomaticRotation();
    
    // Monitor authentication changes
    this.monitorAuthenticationChanges();
  }

  /**
   * Create new stealth session
   */
  async createNewSession() {
    const sessionId = this.generateSessionId();
    const profile = await this.generateStealthProfile();
    
    const session = {
      id: sessionId,
      profile,
      createdAt: Date.now(),
      lastUsed: Date.now(),
      requestCount: 0,
      detectionScore: 0,
      authState: null,
      cookies: new Map(),
      localStorage: new Map(),
      sessionStorage: new Map()
    };
    
    this.sessions.set(sessionId, session);
    this.activeSession = sessionId;
    
    console.log('[StealthSession] Created new session:', sessionId);
    return sessionId;
  }

  /**
   * Generate unique session ID
   */
  generateSessionId() {
    return 'stealth_' + Date.now() + '_' + Math.random().toString(36).substr(2, 12);
  }

  /**
   * Generate comprehensive stealth profile
   */
  async generateStealthProfile() {
    const profiles = [
      {
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        platform: 'Win32',
        language: 'en-US',
        timezone: 'America/New_York',
        viewport: { width: 1920, height: 1080 },
        colorDepth: 24,
        pixelRatio: 1
      },
      {
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        platform: 'MacIntel',
        language: 'en-US',
        timezone: 'America/Los_Angeles',
        viewport: { width: 1440, height: 900 },
        colorDepth: 24,
        pixelRatio: 2
      },
      {
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
        platform: 'Win32',
        language: 'en-US',
        timezone: 'America/Chicago',
        viewport: { width: 1366, height: 768 },
        colorDepth: 24,
        pixelRatio: 1
      },
      {
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        platform: 'Linux x86_64',
        language: 'en-US',
        timezone: 'America/Denver',
        viewport: { width: 1536, height: 864 },
        colorDepth: 24,
        pixelRatio: 1
      }
    ];
    
    const randomIndex = Math.floor(Math.random() * profiles.length);
    const baseProfile = profiles[randomIndex];
    
    return {
      ...baseProfile,
      webgl: this.generateWebGLFingerprint(),
      canvas: this.generateCanvasFingerprint(),
      audio: this.generateAudioFingerprint(),
      fonts: this.generateFontList(),
      plugins: this.generatePluginList(),
      hardwareConcurrency: navigator.hardwareConcurrency || 4,
      deviceMemory: navigator.deviceMemory || 8,
      connection: this.generateConnectionInfo()
    };
  }

  /**
   * Generate WebGL fingerprint
   */
  generateWebGLFingerprint() {
    const renderers = [
      'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (AMD, AMD Radeon RX 580 Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'WebKit WebGL'
    ];
    
    return {
      vendor: 'Google Inc. (Intel)',
      renderer: renderers[Math.floor(Math.random() * renderers.length)],
      version: 'OpenGL ES 2.0 (ANGLE 2.1.0.0)',
      shadingLanguageVersion: 'WebGL GLSL ES 1.0 (OpenGL ES GLSL ES 1.0 Chromium)'
    };
  }

  /**
   * Generate Canvas fingerprint
   */
  generateCanvasFingerprint() {
    // Generate consistent but unique canvas fingerprint
    const variations = [
      'canvas_fp_1a2b3c4d',
      'canvas_fp_5e6f7g8h',
      'canvas_fp_9i0j1k2l',
      'canvas_fp_3m4n5o6p'
    ];
    
    return variations[Math.floor(Math.random() * variations.length)];
  }

  /**
   * Generate Audio fingerprint
   */
  generateAudioFingerprint() {
    const contexts = [
      'audio_ctx_44100_2_128',
      'audio_ctx_48000_2_256',
      'audio_ctx_44100_1_128',
      'audio_ctx_48000_1_256'
    ];
    
    return contexts[Math.floor(Math.random() * contexts.length)];
  }

  /**
   * Generate font list
   */
  generateFontList() {
    const baseFonts = [
      'Arial', 'Helvetica', 'Times New Roman', 'Courier New', 'Verdana',
      'Georgia', 'Palatino', 'Garamond', 'Bookman', 'Comic Sans MS',
      'Trebuchet MS', 'Arial Black', 'Impact'
    ];
    
    const additionalFonts = [
      'Calibri', 'Cambria', 'Consolas', 'Constantia', 'Corbel',
      'Candara', 'Century Gothic', 'Franklin Gothic Medium'
    ];
    
    // Randomly include additional fonts
    const fonts = [...baseFonts];
    additionalFonts.forEach(font => {
      if (Math.random() > 0.3) {
        fonts.push(font);
      }
    });
    
    return fonts.sort();
  }

  /**
   * Generate plugin list
   */
  generatePluginList() {
    const commonPlugins = [
      'Chrome PDF Plugin',
      'Chrome PDF Viewer',
      'Native Client'
    ];
    
    const optionalPlugins = [
      'Adobe Flash Player',
      'Java Deployment Toolkit',
      'Microsoft Silverlight'
    ];
    
    const plugins = [...commonPlugins];
    optionalPlugins.forEach(plugin => {
      if (Math.random() > 0.7) {
        plugins.push(plugin);
      }
    });
    
    return plugins;
  }

  /**
   * Generate connection information
   */
  generateConnectionInfo() {
    const connectionTypes = ['4g', 'wifi', 'ethernet'];
    const effectiveTypes = ['4g', '3g', 'slow-2g'];
    
    return {
      effectiveType: effectiveTypes[Math.floor(Math.random() * effectiveTypes.length)],
      type: connectionTypes[Math.floor(Math.random() * connectionTypes.length)],
      downlink: 1.5 + Math.random() * 8.5, // 1.5-10 Mbps
      rtt: 50 + Math.random() * 200 // 50-250ms
    };
  }

  /**
   * Get current active session
   */
  getCurrentSession() {
    return this.sessions.get(this.activeSession);
  }

  /**
   * Switch to different session
   */
  async switchSession(sessionId = null) {
    if (!sessionId) {
      // Create new session if none specified
      sessionId = await this.createNewSession();
    }
    
    if (!this.sessions.has(sessionId)) {
      throw new Error(`Session ${sessionId} not found`);
    }
    
    const oldSession = this.activeSession;
    this.activeSession = sessionId;
    
    // Update session usage
    const session = this.sessions.get(sessionId);
    session.lastUsed = Date.now();
    
    console.log(`[StealthSession] Switched from ${oldSession} to ${sessionId}`);
    
    // Apply session profile
    await this.applySessionProfile(session);
    
    return sessionId;
  }

  /**
   * Apply session profile to current context
   */
  async applySessionProfile(session) {
    const profile = session.profile;
    
    // Note: In a real extension, these would be applied through chrome.webRequest
    // or other extension APIs. This is a conceptual implementation.
    
    // Store profile for use in requests
    session.appliedProfile = {
      userAgent: profile.userAgent,
      acceptLanguage: profile.language,
      timezone: profile.timezone,
      viewport: profile.viewport
    };
    
    console.log('[StealthSession] Applied profile for session:', session.id);
  }

  /**
   * Rotate session automatically
   */
  async rotateSession() {
    const currentSession = this.getCurrentSession();
    
    if (!currentSession) {
      await this.createNewSession();
      return;
    }
    
    // Check if current session should be rotated
    const sessionAge = Date.now() - currentSession.createdAt;
    const shouldRotate = sessionAge > this.maxSessionAge || 
                        currentSession.detectionScore > 5 ||
                        currentSession.requestCount > 100;
    
    if (shouldRotate) {
      console.log('[StealthSession] Rotating session due to age/detection/usage');
      await this.createNewSession();
      
      // Clean up old sessions
      this.cleanupOldSessions();
    }
  }

  /**
   * Start automatic session rotation
   */
  startAutomaticRotation() {
    if (this.rotationTimer) {
      clearInterval(this.rotationTimer);
    }
    
    this.rotationTimer = setInterval(() => {
      this.rotateSession().catch(error => {
        console.error('[StealthSession] Rotation failed:', error);
      });
    }, this.profileRotationInterval);
  }

  /**
   * Stop automatic session rotation
   */
  stopAutomaticRotation() {
    if (this.rotationTimer) {
      clearInterval(this.rotationTimer);
      this.rotationTimer = null;
    }
  }

  /**
   * Clean up old sessions
   */
  cleanupOldSessions() {
    const now = Date.now();
    const maxAge = this.maxSessionAge * 2; // Keep sessions for 2 hours max
    
    for (const [sessionId, session] of this.sessions.entries()) {
      if (sessionId !== this.activeSession && now - session.createdAt > maxAge) {
        this.sessions.delete(sessionId);
        console.log('[StealthSession] Cleaned up old session:', sessionId);
      }
    }
  }

  /**
   * Monitor authentication state changes
   */
  monitorAuthenticationChanges() {
    // Monitor for login/logout events
    const authCheckInterval = setInterval(() => {
      this.checkAuthenticationState().catch(error => {
        console.error('[StealthSession] Auth check failed:', error);
      });
    }, 30000); // Check every 30 seconds
    
    // Store interval for cleanup
    this.authCheckInterval = authCheckInterval;
  }

  /**
   * Check current authentication state
   */
  async checkAuthenticationState() {
    const currentSession = this.getCurrentSession();
    if (!currentSession) return;
    
    // Check for authentication cookies or tokens
    const authIndicators = [
      'session_token',
      'auth_token',
      'user_id',
      'logged_in'
    ];
    
    let isAuthenticated = false;
    
    // Check localStorage and sessionStorage for auth indicators
    for (const indicator of authIndicators) {
      if (localStorage.getItem(indicator) || sessionStorage.getItem(indicator)) {
        isAuthenticated = true;
        break;
      }
    }
    
    // Check cookies
    if (!isAuthenticated) {
      const cookies = document.cookie.split(';');
      for (const cookie of cookies) {
        const [name] = cookie.trim().split('=');
        if (authIndicators.some(indicator => name.includes(indicator))) {
          isAuthenticated = true;
          break;
        }
      }
    }
    
    // Update session auth state
    const previousAuthState = currentSession.authState;
    currentSession.authState = isAuthenticated;
    
    // Handle auth state changes
    if (previousAuthState !== null && previousAuthState !== isAuthenticated) {
      await this.handleAuthStateChange(isAuthenticated);
    }
  }

  /**
   * Handle authentication state changes
   */
  async handleAuthStateChange(isAuthenticated) {
    console.log('[StealthSession] Auth state changed:', isAuthenticated);
    
    if (!isAuthenticated) {
      // User logged out - rotate session to maintain stealth
      await this.rotateSession();
    } else {
      // User logged in - update session with auth info
      const currentSession = this.getCurrentSession();
      if (currentSession) {
        currentSession.authState = true;
        currentSession.lastUsed = Date.now();
      }
    }
  }

  /**
   * Record request for session tracking
   */
  recordRequest(url, success = true) {
    const currentSession = this.getCurrentSession();
    if (!currentSession) return;
    
    currentSession.requestCount++;
    currentSession.lastUsed = Date.now();
    
    if (!success) {
      currentSession.detectionScore++;
    }
  }

  /**
   * Get session statistics
   */
  getSessionStats() {
    const currentSession = this.getCurrentSession();
    if (!currentSession) return null;
    
    return {
      sessionId: currentSession.id,
      age: Date.now() - currentSession.createdAt,
      requestCount: currentSession.requestCount,
      detectionScore: currentSession.detectionScore,
      authState: currentSession.authState,
      profile: {
        userAgent: currentSession.profile.userAgent,
        platform: currentSession.profile.platform,
        language: currentSession.profile.language
      }
    };
  }

  /**
   * Force session rotation
   */
  async forceRotation() {
    console.log('[StealthSession] Forcing session rotation');
    await this.createNewSession();
    this.cleanupOldSessions();
  }

  /**
   * Destroy session manager
   */
  destroy() {
    this.stopAutomaticRotation();
    
    if (this.authCheckInterval) {
      clearInterval(this.authCheckInterval);
    }
    
    this.sessions.clear();
    this.authStates.clear();
    
    console.log('[StealthSession] Session manager destroyed');
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = StealthSessionManager;
} else {
  window.StealthSessionManager = StealthSessionManager;
}