function installExtension() {
    // Check if we're in a Chrome extension context
    if (typeof chrome !== 'undefined' && chrome.runtime) {
        // We're already in an extension context
        showInstallationStatus('Extension is already installed!', 'success');
        return;
    }

    // Check if this is being served from a local development server
    const isLocalDevelopment = window.location.hostname === 'localhost' || 
                              window.location.hostname === '127.0.0.1' ||
                              window.location.protocol === 'file:';

    if (isLocalDevelopment) {
        // Show instructions for local installation
        showDeveloperInstallInstructions();
    } else {
        // Production: redirect to Chrome Web Store
        // Replace with your actual Chrome Web Store URL when published
        const chromeWebStoreUrl = 'https://chrome.google.com/webstore/detail/lysti/YOUR_EXTENSION_ID';
        
        // Try to open Chrome Web Store
        try {
            window.open(chromeWebStoreUrl, '_blank');
            showInstallationStatus('Redirecting to Chrome Web Store...', 'info');
        } catch (error) {
            // Fallback: show manual installation instructions
            showManualInstallInstructions();
        }
    }
}

function showInstallationStatus(message, type) {
    // Create a toast notification
    const toast = document.createElement('div');
    toast.className = `installation-toast ${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <span class="toast-icon">${type === 'success' ? '✅' : type === 'info' ? 'ℹ️' : '⚠️'}</span>
            <span class="toast-message">${message}</span>
            <button class="toast-close" onclick="this.parentElement.parentElement.remove()">×</button>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, 5000);
}

function showDeveloperInstallInstructions() {
    const modal = document.createElement('div');
    modal.className = 'install-modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>🔧 Developer Installation</h3>
                <button class="modal-close" onclick="this.closest('.install-modal').remove()">×</button>
            </div>
            <div class="modal-body">
                <p>To install the Lysti extension in developer mode:</p>
                <ol>
                    <li>Open Chrome and go to <code>chrome://extensions/</code></li>
                    <li>Enable "Developer mode" (toggle in top right)</li>
                    <li>Click "Load unpacked"</li>
                    <li>Select the extension folder: <code>src/extension/</code></li>
                    <li>The extension will be installed and ready to use!</li>
                </ol>
                <div class="modal-actions">
                    <button class="btn-primary" onclick="copyExtensionPath()">📋 Copy Extension Path</button>
                    <button class="btn-secondary" onclick="openChromeExtensions()">🔗 Open Chrome Extensions</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function showManualInstallInstructions() {
    const modal = document.createElement('div');
    modal.className = 'install-modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>📦 Manual Installation</h3>
                <button class="modal-close" onclick="this.closest('.install-modal').remove()">×</button>
            </div>
            <div class="modal-body">
                <p>The extension is not yet available on Chrome Web Store. To install manually:</p>
                <ol>
                    <li>Download the extension files</li>
                    <li>Open Chrome and go to <code>chrome://extensions/</code></li>
                    <li>Enable "Developer mode"</li>
                    <li>Click "Load unpacked" and select the extension folder</li>
                </ol>
                <div class="modal-actions">
                    <button class="btn-primary" onclick="downloadExtension()">⬇️ Download Extension</button>
                    <button class="btn-secondary" onclick="openChromeExtensions()">🔗 Open Chrome Extensions</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function copyExtensionPath() {
    const path = window.location.origin + '/src/extension/';
    navigator.clipboard.writeText(path).then(() => {
        showInstallationStatus('Extension path copied to clipboard!', 'success');
    }).catch(() => {
        showInstallationStatus('Could not copy to clipboard. Path: ' + path, 'info');
    });
}

function openChromeExtensions() {
    // This will only work if the page is served from an extension context
    try {
        chrome.tabs.create({ url: 'chrome://extensions/' });
    } catch (error) {
        // Fallback: show instructions
        showInstallationStatus('Please manually navigate to chrome://extensions/', 'info');
    }
}

function downloadExtension() {
    // In a real scenario, this would trigger a download of the extension package
    showInstallationStatus('Download functionality would be implemented here', 'info');
}

// Check if extension is already installed
function checkExtensionStatus() {
    if (typeof chrome !== 'undefined' && chrome.runtime) {
        // Update UI to show extension is installed
        const installButtons = document.querySelectorAll('.install-extension-btn, .install-btn');
        installButtons.forEach(button => {
            button.textContent = '✅ Extension Installed';
            button.classList.add('installed');
            button.disabled = true;
        });
    }
}

// Gallery functionality
let currentStep = 1;
const totalSteps = 5;

function updateGallery() {
    const slides = document.querySelectorAll('.gallery-slide');
    const stepCounter = document.getElementById('stepCounter');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');

    // Hide all slides
    slides.forEach(slide => slide.classList.remove('active'));

    // Show current slide
    const currentSlide = document.querySelector(`[data-step="${currentStep}"]`);
    if (currentSlide) {
        currentSlide.classList.add('active');
    }

    // Update counter
    if (stepCounter) {
        stepCounter.textContent = `${currentStep} of ${totalSteps}`;
    }

    // Update button states
    if (prevBtn) {
        prevBtn.disabled = currentStep === 1;
    }
    if (nextBtn) {
        nextBtn.disabled = currentStep === totalSteps;
    }
}

function nextStep() {
    if (currentStep < totalSteps) {
        currentStep++;
        updateGallery();
    }
}

function prevStep() {
    if (currentStep > 1) {
        currentStep--;
        updateGallery();
    }
}

function playVideo() {
    const videoPlaceholder = document.getElementById('videoPlaceholder');
    const demoVideo = document.getElementById('demoVideo');
    
    if (videoPlaceholder && demoVideo) {
        videoPlaceholder.classList.add('hidden');
        demoVideo.classList.remove('hidden');
        demoVideo.play();
    }
}

// Animate feature cards on scroll
document.addEventListener('DOMContentLoaded', function() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    document.querySelectorAll('.feature-card, .pricing-card').forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'all 0.6s ease';
        observer.observe(card);
    });

    // Add event listeners
    const installBtn = document.querySelector('.install-extension-btn');
    if (installBtn) {
        installBtn.addEventListener('click', installExtension);
    }

    const playButton = document.getElementById('playButton');
    if (playButton) {
        playButton.addEventListener('click', playVideo);
    }

    const nextBtn = document.getElementById('nextBtn');
    if (nextBtn) {
        nextBtn.addEventListener('click', nextStep);
    }

    const prevBtn = document.getElementById('prevBtn');
    if (prevBtn) {
        prevBtn.addEventListener('click', prevStep);
    }

    // Initialize gallery
    updateGallery();

    // Check extension installation status
    checkExtensionStatus();

    // Auto-advance gallery every 5 seconds (optional)
    setInterval(() => {
        if (currentStep < totalSteps) {
            nextStep();
        } else {
            currentStep = 1;
            updateGallery();
        }
    }, 5000);
});