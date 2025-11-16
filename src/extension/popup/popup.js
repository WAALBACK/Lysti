// Ecolist - Popup Script
// Handles popup interface interactions and settings management

document.addEventListener('DOMContentLoaded', initializePopup);

let currentSettings = {};

async function initializePopup() {
  console.log('Popup initialized');
  
  // Load current settings and update UI
  await loadSettings();
  
  // Set up event listeners
  setupEventListeners();
  
  // Check extension status
  await checkExtensionStatus();
}

function setupEventListeners() {
  // Toggle extension button
  document.getElementById('toggleExtension').addEventListener('click', toggleExtension);

  // Open dashboard button
  document.getElementById('openDashboard').addEventListener('click', openDashboard);

  // Auth buttons
  document.getElementById('signInButton').addEventListener('click', openAuthPage);
  document.getElementById('signUpButton').addEventListener('click', openAuthPage);

  // Settings button
  document.getElementById('openSettings').addEventListener('click', toggleSettings);

  // Landing page button
  document.getElementById('openLanding').addEventListener('click', openLandingPage);

  // Settings panel buttons
  document.getElementById('saveSettings').addEventListener('click', saveSettings);
  document.getElementById('cancelSettings').addEventListener('click', cancelSettings);

  // Auto-calculate toggle
  document.getElementById('autoCalculateToggle').addEventListener('change', updateAutoCalculate);

  // Notification close button
  document.getElementById('notificationClose').addEventListener('click', hideNotification);
}

async function loadSettings() {
  try {
    const response = await sendMessage({ type: 'GET_SETTINGS' });
    
    if (response.success) {
      currentSettings = response.settings;
      updateUI();
    } else {
      console.error('Failed to load settings:', response.error);
      showError('Failed to load settings');
    }
  } catch (error) {
    console.error('Error loading settings:', error);
    showError('Error loading settings');
  }
}

function updateUI() {
  // Update toggle button
  const toggleButton = document.getElementById('toggleExtension');
  const toggleText = document.getElementById('toggleText');
  
  if (currentSettings.extensionEnabled) {
    toggleButton.classList.add('primary');
    toggleButton.classList.remove('secondary');
    toggleText.textContent = 'Disable Extension';
  } else {
    toggleButton.classList.remove('primary');
    toggleButton.classList.add('secondary');
    toggleText.textContent = 'Enable Extension';
  }
  
  // Update status
  const statusText = document.getElementById('statusText');
  const statusDot = document.querySelector('.status-dot');
  const extensionStatus = document.getElementById('extensionStatus');
  
  if (currentSettings.extensionEnabled) {
    statusText.textContent = 'Active';
    statusDot.classList.remove('inactive', 'checking');
    extensionStatus.textContent = 'Enabled';
  } else {
    statusText.textContent = 'Inactive';
    statusDot.classList.add('inactive');
    statusDot.classList.remove('checking');
    extensionStatus.textContent = 'Disabled';
  }
  
  // Update settings inputs
  document.getElementById('autoCalculateToggle').checked = currentSettings.autoCalculate || false;
  document.getElementById('dashboardUrlInput').value = currentSettings.dashboardUrl || '';
  document.getElementById('minimumRatingThresholdInput').value = currentSettings.minimumRatingThreshold || 0;
}

async function toggleExtension() {
  try {
    const newEnabled = !currentSettings.extensionEnabled;
    
    const response = await sendMessage({
      type: 'UPDATE_SETTINGS',
      settings: { extensionEnabled: newEnabled }
    });
    
    if (response.success) {
      currentSettings.extensionEnabled = newEnabled;
      updateUI();
    } else {
      console.error('Failed to toggle extension:', response.error);
      showError('Failed to toggle extension');
    }
  } catch (error) {
    console.error('Error toggling extension:', error);
    showError('Error toggling extension');
  }
}

async function openDashboard() {
  try {
    // Check if user is authenticated
    const authStatus = await checkAuthStatus();

    if (!authStatus.isAuthenticated) {
      // Redirect to auth page
      openAuthPage();
      return;
    }

    // Get current tab info to pass context
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    const contextData = {
      sourceUrl: tab.url,
      timestamp: Date.now()
    };

    const response = await sendMessage({
      type: 'OPEN_DASHBOARD',
      data: contextData
    });

    if (response.success) {
      // Close popup after opening dashboard
      window.close();
    } else {
      console.error('Failed to open dashboard:', response.error);
      showError('Failed to open dashboard');
    }
  } catch (error) {
    console.error('Error opening dashboard:', error);
    showError('Error opening dashboard');
  }
}

async function checkAuthStatus() {
  try {
    const response = await sendMessage({ type: 'CHECK_AUTH' });
    return response || { isAuthenticated: false };
  } catch (error) {
    console.error('Auth check failed:', error);
    return { isAuthenticated: false };
  }
}

function openAuthPage() {
  // Get extension ID for auth callback
  const extensionId = chrome.runtime.id;

  // Open auth page in new tab
  const authUrl = `http://localhost:3000/auth/signin?extension=${extensionId}`;
  chrome.tabs.create({ url: authUrl });

  // Close popup
  window.close();
}

function openLandingPage() {
  // Get the extension's landing page URL
  const landingUrl = chrome.runtime.getURL('landing/index.html');
  
  // Open landing page in new tab
  chrome.tabs.create({ url: landingUrl });
  
  // Close popup
  window.close();
}

function toggleSettings() {
  const settingsPanel = document.getElementById('settingsPanel');
  const isVisible = settingsPanel.style.display !== 'none';
  
  settingsPanel.style.display = isVisible ? 'none' : 'block';
  
  if (!isVisible) {
    // Reset form to current settings
    document.getElementById('autoCalculateToggle').checked = currentSettings.autoCalculate || false;
    document.getElementById('dashboardUrlInput').value = currentSettings.dashboardUrl || '';
    document.getElementById('minimumRatingThresholdInput').value = currentSettings.minimumRatingThreshold || 0;
  }
}

async function saveSettings() {
  try {
    const autoCalculate = document.getElementById('autoCalculateToggle').checked;
    const dashboardUrl = document.getElementById('dashboardUrlInput').value.trim();
    const minimumRatingThreshold = parseFloat(document.getElementById('minimumRatingThresholdInput').value) || 0;

    // Validate dashboard URL
    if (dashboardUrl && !isValidUrl(dashboardUrl)) {
      showError('Please enter a valid URL');
      return;
    }

    // Validate rating threshold
    if (minimumRatingThreshold < 0 || minimumRatingThreshold > 5) {
      showError('Rating threshold must be between 0 and 5');
      return;
    }

    const newSettings = {
      autoCalculate,
      dashboardUrl: dashboardUrl || 'https://dashboard.jumiaoptimizer.com',
      minimumRatingThreshold
    };

    const response = await sendMessage({
      type: 'UPDATE_SETTINGS',
      settings: newSettings
    });

    if (response.success) {
      currentSettings = { ...currentSettings, ...newSettings };
      updateUI();
      toggleSettings(); // Hide settings panel
      showSuccess('Settings saved successfully');
    } else {
      console.error('Failed to save settings:', response.error);
      showError('Failed to save settings');
    }
  } catch (error) {
    console.error('Error saving settings:', error);
    showError('Error saving settings');
  }
}

function cancelSettings() {
  toggleSettings();
}

function updateAutoCalculate() {
  // This will be handled by the save button
  // Just for immediate UI feedback
}

async function checkExtensionStatus() {
  try {
    const response = await sendMessage({ type: 'PING' });
    
    if (response && response.status === 'pong') {
      // Extension is responsive
      console.log('Extension is responsive');
    } else {
      console.warn('Extension not responding properly');
    }
  } catch (error) {
    console.error('Extension status check failed:', error);
  }
}

// Utility functions
function sendMessage(message) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response);
      }
    });
  });
}

function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

function showError(message) {
  console.error(message);
  showNotification(message, 'error');
}

function showSuccess(message) {
  console.log(message);
  showNotification(message, 'success');
}

function showNotification(message, type = 'error') {
  const notificationSection = document.getElementById('notificationSection');
  const notification = document.getElementById('notification');
  const notificationIcon = document.getElementById('notificationIcon');
  const notificationText = document.getElementById('notificationText');

  // Set message and type
  notificationText.textContent = message;
  notification.className = `notification ${type}`;

  // Set appropriate icon
  if (type === 'error') {
    notificationIcon.textContent = '⚠️';
  } else if (type === 'success') {
    notificationIcon.textContent = '✅';
  }

  // Show notification
  notificationSection.style.display = 'block';

  // Auto-hide after 5 seconds
  setTimeout(() => {
    hideNotification();
  }, 5000);
}

function hideNotification() {
  const notificationSection = document.getElementById('notificationSection');
  notificationSection.style.display = 'none';
}