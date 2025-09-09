/**
 * Instagram Reel Summarizer - Content Script
 * Handles Instagram page interaction and link extraction
 */

class InstagramReelDetector {
    constructor() {
        this.currentUrl = window.location.href;
        this.init();
    }
    
    /**
     * Initialize content script functionality
     */
    init() {
        this.detectReelPages();
        this.addSummarizeButton();
        this.setupUrlChangeListener();
        this.setupMessageListener();
    }
    
    /**
     * Detect if current page is an Instagram reel
     */
    detectReelPages() {
        if (this.isReelPage()) {
            console.log('Instagram reel detected:', this.currentUrl);
            this.addReelControls();
        }
    }
    
    /**
     * Check if current page is an Instagram reel
     */
    isReelPage() {
        return /instagram\.com\/(reel|p)\//.test(window.location.href);
    }
    
    /**
     * Add summarize button to Instagram reel pages
     */
    addSummarizeButton() {
        if (!this.isReelPage()) return;
        
        // Find Instagram's action buttons container
        const actionsContainer = this.findActionsContainer();
        if (!actionsContainer) return;
        
        // Check if button already exists
        if (document.querySelector('.reel-summarizer-btn')) return;
        
        // Create summarize button
        const summarizeBtn = this.createSummarizeButton();
        
        // Insert button into actions container
        actionsContainer.appendChild(summarizeBtn);
    }
    
    /**
     * Find Instagram's actions container (like, comment, share buttons)
     */
    findActionsContainer() {
        // Instagram's UI structure changes frequently, so we try multiple selectors
        const selectors = [
            '[role="button"][aria-label*="Like"]',
            '[aria-label*="Like"]',
            'section[class*="x9f619x"] > div',
            'article section div[role="button"]'
        ];
        
        for (const selector of selectors) {
            const likeButton = document.querySelector(selector);
            if (likeButton) {
                const container = likeButton.closest('section') || likeButton.parentElement;
                if (container) {
                    return container;
                }
            }
        }
        
        // Fallback: create our own container
        const fallbackContainer = document.createElement('div');
        fallbackContainer.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            display: flex;
            flex-direction: column;
            gap: 10px;
        `;
        document.body.appendChild(fallbackContainer);
        return fallbackContainer;
    }
    
    /**
     * Create the summarize button element
     */
    createSummarizeButton() {
        const button = document.createElement('button');
        button.className = 'reel-summarizer-btn';
        button.innerHTML = '📝 Summarize';
        button.title = 'Summarize this reel with AI';
        
        // Style the button to match Instagram's design
        button.style.cssText = `
            background: linear-gradient(45deg, #f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%);
            color: white;
            border: none;
            border-radius: 8px;
            padding: 8px 16px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 8px;
            transition: all 0.2s ease;
            box-shadow: 0 2px 8px rgba(0,0,0,0.15);
            margin: 8px 0;
        `;
        
        // Hover effects
        button.addEventListener('mouseenter', () => {
            button.style.transform = 'translateY(-1px)';
            button.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
        });
        
        button.addEventListener('mouseleave', () => {
            button.style.transform = 'translateY(0)';
            button.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
        });
        
        // Click handler
        button.addEventListener('click', () => this.handleSummarizeClick());
        
        return button;
    }
    
    /**
     * Handle summarize button click
     */
    async handleSummarizeClick() {
        const button = document.querySelector('.reel-summarizer-btn');
        if (!button) return;
        
        // Update button state
        button.innerHTML = '⏳ Processing...';
        button.disabled = true;
        button.style.opacity = '0.7';
        
        try {
            // Get current URL
            const reelUrl = window.location.href;
            
            // Send message to background script to open popup with URL
            await chrome.runtime.sendMessage({
                action: 'openPopupWithUrl',
                url: reelUrl
            });
            
            // Show success feedback
            button.innerHTML = '✅ Opening Extension';
            setTimeout(() => {
                this.resetButton(button);
            }, 2000);
            
        } catch (error) {
            console.error('Error handling summarize click:', error);
            
            // Show error feedback
            button.innerHTML = '❌ Error';
            setTimeout(() => {
                this.resetButton(button);
            }, 2000);
        }
    }
    
    /**
     * Reset button to original state
     */
    resetButton(button) {
        button.innerHTML = '📝 Summarize';
        button.disabled = false;
        button.style.opacity = '1';
    }
    
    /**
     * Add additional reel controls
     */
    addReelControls() {
        // Add floating action button for quick access
        this.addFloatingActionButton();
    }
    
    /**
     * Add floating action button
     */
    addFloatingActionButton() {
        // Check if FAB already exists
        if (document.querySelector('.reel-summarizer-fab')) return;
        
        const fab = document.createElement('div');
        fab.className = 'reel-summarizer-fab';
        fab.innerHTML = '📝';
        fab.title = 'Quick Summarize';
        
        fab.style.cssText = `
            position: fixed;
            bottom: 100px;
            right: 20px;
            width: 56px;
            height: 56px;
            border-radius: 50%;
            background: linear-gradient(45deg, #f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%);
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
            cursor: pointer;
            box-shadow: 0 4px 16px rgba(0,0,0,0.3);
            z-index: 9999;
            transition: all 0.3s ease;
            border: 3px solid white;
        `;
        
        // Hover effects
        fab.addEventListener('mouseenter', () => {
            fab.style.transform = 'scale(1.1)';
            fab.style.boxShadow = '0 6px 20px rgba(0,0,0,0.4)';
        });
        
        fab.addEventListener('mouseleave', () => {
            fab.style.transform = 'scale(1)';
            fab.style.boxShadow = '0 4px 16px rgba(0,0,0,0.3)';
        });
        
        // Click handler
        fab.addEventListener('click', () => this.handleSummarizeClick());
        
        document.body.appendChild(fab);
    }
    
    /**
     * Setup URL change listener for SPA navigation
     */
    setupUrlChangeListener() {
        // Instagram is a Single Page Application, so we need to detect URL changes
        let lastUrl = location.href;
        
        new MutationObserver(() => {
            const url = location.href;
            if (url !== lastUrl) {
                lastUrl = url;
                this.currentUrl = url;
                this.onUrlChange();
            }
        }).observe(document, { subtree: true, childList: true });
        
        // Also listen for popstate events
        window.addEventListener('popstate', () => {
            this.currentUrl = window.location.href;
            this.onUrlChange();
        });
    }
    
    /**
     * Handle URL changes
     */
    onUrlChange() {
        // Remove existing buttons
        this.removeExistingButtons();
        
        // Add new buttons if on reel page
        setTimeout(() => {
            this.detectReelPages();
        }, 1000); // Wait for Instagram to load content
    }
    
    /**
     * Remove existing summarizer buttons
     */
    removeExistingButtons() {
        const buttons = document.querySelectorAll('.reel-summarizer-btn, .reel-summarizer-fab');
        buttons.forEach(button => button.remove());
    }
    
    /**
     * Setup message listener for background script communication
     */
    setupMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            switch (message.action) {
                case 'getCurrentUrl':
                    sendResponse({ url: window.location.href });
                    break;
                    
                case 'isReelPage':
                    sendResponse({ isReel: this.isReelPage() });
                    break;
                    
                case 'extractReelData':
                    this.extractReelData().then(data => {
                        sendResponse({ success: true, data });
                    }).catch(error => {
                        sendResponse({ success: false, error: error.message });
                    });
                    return true; // Keep message channel open
                    
                default:
                    sendResponse({ success: false, error: 'Unknown action' });
            }
        });
    }
    
    /**
     * Extract additional reel data from the page
     */
    async extractReelData() {
        const data = {
            url: window.location.href,
            title: this.extractTitle(),
            description: this.extractDescription(),
            author: this.extractAuthor(),
            timestamp: this.extractTimestamp()
        };
        
        return data;
    }
    
    /**
     * Extract reel title/caption
     */
    extractTitle() {
        const selectors = [
            '[data-testid="post-caption"] span',
            'article span[dir="auto"]',
            'article div[data-testid="post-caption"]'
        ];
        
        for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element && element.textContent.trim()) {
                return element.textContent.trim();
            }
        }
        
        return null;
    }
    
    /**
     * Extract reel description
     */
    extractDescription() {
        // Usually the same as title for Instagram reels
        return this.extractTitle();
    }
    
    /**
     * Extract author information
     */
    extractAuthor() {
        const selectors = [
            '[data-testid="post-header"] a',
            'header a[role="link"]',
            'article header a'
        ];
        
        for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element && element.textContent.trim()) {
                return {
                    username: element.textContent.trim(),
                    profileUrl: element.href
                };
            }
        }
        
        return null;
    }
    
    /**
     * Extract timestamp
     */
    extractTimestamp() {
        const selectors = [
            '[data-testid="post-header"] time',
            'time[datetime]',
            'article time'
        ];
        
        for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element) {
                return element.getAttribute('datetime') || element.textContent;
            }
        }
        
        return null;
    }
    
    /**
     * Add visual feedback to the page
     */
    showNotification(message, type = 'info') {
        // Remove existing notification
        const existing = document.querySelector('.reel-summarizer-notification');
        if (existing) existing.remove();
        
        const notification = document.createElement('div');
        notification.className = 'reel-summarizer-notification';
        notification.textContent = message;
        
        const bgColor = type === 'success' ? '#10b981' : 
                       type === 'error' ? '#ef4444' : '#3b82f6';
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${bgColor};
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            z-index: 10000;
            box-shadow: 0 4px 16px rgba(0,0,0,0.2);
            animation: slideIn 0.3s ease;
        `;
        
        // Add animation keyframes
        if (!document.querySelector('#reel-summarizer-styles')) {
            const styles = document.createElement('style');
            styles.id = 'reel-summarizer-styles';
            styles.textContent = `
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(styles);
        }
        
        document.body.appendChild(notification);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 3000);
    }
}

// Initialize content script when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new InstagramReelDetector();
    });
} else {
    new InstagramReelDetector();
}

// Also initialize when navigating to Instagram pages
if (window.location.hostname.includes('instagram.com')) {
    new InstagramReelDetector();
}
