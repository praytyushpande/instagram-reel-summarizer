/**
 * Instagram Reel Summarizer - Popup Script
 * Handles UI interactions and communication with background script
 */

class ReelSummarizerPopup {
    constructor() {
        this.elements = {
            urlInput: document.getElementById('reel-url'),
            pasteBtn: document.getElementById('paste-btn'),
            summarizeBtn: document.getElementById('summarize-btn'),
            spinner: document.getElementById('spinner'),
            statusSection: document.getElementById('status-section'),
            statusMessage: document.getElementById('status-message'),
            progressFill: document.getElementById('progress-fill'),
            summarySection: document.getElementById('summary-section'),
            reelTitle: document.getElementById('reel-title'),
            summaryPoints: document.getElementById('summary-points'),
            timestamp: document.getElementById('timestamp'),
            originalLink: document.getElementById('original-link'),
            saveAgainBtn: document.getElementById('save-again-btn'),
            copySummaryBtn: document.getElementById('copy-summary-btn'),
            viewArchiveBtn: document.getElementById('view-archive-btn'),
            archiveCount: document.getElementById('archive-count'),
            archiveList: document.getElementById('archive-list'),
            closeArchiveBtn: document.getElementById('close-archive-btn'),
            archiveItems: document.getElementById('archive-items'),
            settingsBtn: document.getElementById('settings-btn'),
            settingsModal: document.getElementById('settings-modal'),
            closeSettingsBtn: document.getElementById('close-settings-btn'),
            saveSettingsBtn: document.getElementById('save-settings-btn'),
            storageMethod: document.getElementById('storage-method'),
            aiService: document.getElementById('ai-service'),
            transcriptService: document.getElementById('transcript-service')
        };
        
        this.currentSummary = null;
        this.settings = {
            storageMethod: 'local',
            aiService: 'openai',
            transcriptService: 'assemblyai'
        };
        
        this.init();
    }
    
    /**
     * Initialize the popup functionality
     */
    async init() {
        await this.loadSettings();
        await this.loadArchiveCount();
        this.bindEvents();
        this.checkForExistingUrl();
    }
    
    /**
     * Load saved settings from chrome storage
     */
    async loadSettings() {
        try {
            const result = await chrome.storage.sync.get(['settings']);
            if (result.settings) {
                this.settings = { ...this.settings, ...result.settings };
                this.updateSettingsUI();
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }
    
    /**
     * Update settings UI with current values
     */
    updateSettingsUI() {
        this.elements.storageMethod.value = this.settings.storageMethod;
        this.elements.aiService.value = this.settings.aiService;
        this.elements.transcriptService.value = this.settings.transcriptService;
    }
    
    /**
     * Load and display archive count
     */
    async loadArchiveCount() {
        try {
            const result = await chrome.storage.local.get(['reelSummaries']);
            const summaries = result.reelSummaries || [];
            this.elements.archiveCount.textContent = summaries.length;
        } catch (error) {
            console.error('Error loading archive count:', error);
            this.elements.archiveCount.textContent = '0';
        }
    }
    
    /**
     * Bind all event listeners
     */
    bindEvents() {
        // Main functionality
        this.elements.pasteBtn.addEventListener('click', () => this.pasteFromClipboard());
        this.elements.summarizeBtn.addEventListener('click', () => this.summarizeReel());
        
        // Summary actions
        this.elements.saveAgainBtn.addEventListener('click', () => this.saveToAlternativeLocation());
        this.elements.copySummaryBtn.addEventListener('click', () => this.copySummaryToClipboard());
        
        // Archive functionality
        this.elements.viewArchiveBtn.addEventListener('click', () => this.toggleArchive());
        this.elements.closeArchiveBtn.addEventListener('click', () => this.closeArchive());
        
        // Settings
        this.elements.settingsBtn.addEventListener('click', () => this.openSettings());
        this.elements.closeSettingsBtn.addEventListener('click', () => this.closeSettings());
        this.elements.saveSettingsBtn.addEventListener('click', () => this.saveSettings());
        
        // URL input validation
        this.elements.urlInput.addEventListener('input', () => this.validateUrl());
        this.elements.urlInput.addEventListener('paste', () => {
            setTimeout(() => this.validateUrl(), 100);
        });
        
        // Enter key support
        this.elements.urlInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && this.isValidInstagramUrl(this.elements.urlInput.value)) {
                this.summarizeReel();
            }
        });
    }
    
    /**
     * Check if there's a URL in the current tab
     */
    async checkForExistingUrl() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab && this.isValidInstagramUrl(tab.url)) {
                this.elements.urlInput.value = tab.url;
                this.validateUrl();
            }
        } catch (error) {
            console.error('Error checking existing URL:', error);
        }
    }
    
    /**
     * Paste URL from clipboard
     */
    async pasteFromClipboard() {
        try {
            const text = await navigator.clipboard.readText();
            if (this.isValidInstagramUrl(text)) {
                this.elements.urlInput.value = text;
                this.validateUrl();
            } else {
                this.showError('Clipboard does not contain a valid Instagram reel URL');
            }
        } catch (error) {
            console.error('Error pasting from clipboard:', error);
            this.showError('Unable to paste from clipboard. Please paste manually.');
        }
    }
    
    /**
     * Validate Instagram URL
     */
    isValidInstagramUrl(url) {
        const instagramReelPattern = /^https:\/\/(www\.)?instagram\.com\/(reel|p)\/[a-zA-Z0-9_-]+\/?(\?.+)?$/;
        return instagramReelPattern.test(url);
    }
    
    /**
     * Validate URL input and update UI
     */
    validateUrl() {
        const url = this.elements.urlInput.value.trim();
        const isValid = this.isValidInstagramUrl(url);
        
        this.elements.summarizeBtn.disabled = !isValid;
        this.elements.urlInput.style.borderColor = url && !isValid ? '#ef4444' : '';
    }
    
    /**
     * Main function to summarize reel
     */
    async summarizeReel() {
        const url = this.elements.urlInput.value.trim();
        
        if (!this.isValidInstagramUrl(url)) {
            this.showError('Please enter a valid Instagram reel URL');
            return;
        }
        
        this.setLoadingState(true);
        this.hideError();
        this.hideSummary();
        this.showStatus('Starting summarization process...', 10);
        
        try {
            // Send message to background script
            const response = await chrome.runtime.sendMessage({
                action: 'summarizeReel',
                url: url,
                settings: this.settings
            });
            
            if (response.success) {
                this.currentSummary = response.data;
                this.displaySummary(response.data);
                await this.updateArchiveCount();
            } else {
                this.showError(response.error || 'Failed to summarize reel');
            }
        } catch (error) {
            console.error('Error summarizing reel:', error);
            this.showError('An unexpected error occurred. Please try again.');
        } finally {
            this.setLoadingState(false);
            this.hideStatus();
        }
    }
    
    /**
     * Display the summarized content
     */
    displaySummary(summaryData) {
        // Set title
        this.elements.reelTitle.textContent = summaryData.title || 'Instagram Reel Summary';
        
        // Clear and populate summary points
        this.elements.summaryPoints.innerHTML = '';
        summaryData.summaryPoints.forEach(point => {
            const li = document.createElement('li');
            li.textContent = point;
            this.elements.summaryPoints.appendChild(li);
        });
        
        // Set metadata
        this.elements.timestamp.textContent = new Date(summaryData.timestamp).toLocaleString();
        this.elements.originalLink.href = summaryData.originalUrl;
        
        // Show summary section
        this.elements.summarySection.classList.remove('hidden');
    }
    
    /**
     * Save summary to alternative location
     */
    async saveToAlternativeLocation() {
        if (!this.currentSummary) return;
        
        // Show options for different storage methods
        const methods = ['notion', 'markdown', 'apple-notes'];
        const currentMethod = this.settings.storageMethod;
        
        // Find an alternative method
        const alternativeMethod = methods.find(method => method !== currentMethod) || 'markdown';
        
        try {
            const response = await chrome.runtime.sendMessage({
                action: 'saveToAlternative',
                summaryData: this.currentSummary,
                method: alternativeMethod
            });
            
            if (response.success) {
                this.showSuccess(`Saved to ${alternativeMethod}!`);
            } else {
                this.showError(`Failed to save to ${alternativeMethod}: ${response.error}`);
            }
        } catch (error) {
            console.error('Error saving to alternative location:', error);
            this.showError('Failed to save to alternative location');
        }
    }
    
    /**
     * Copy summary to clipboard
     */
    async copySummaryToClipboard() {
        if (!this.currentSummary) return;
        
        try {
            const summaryText = this.formatSummaryForCopy(this.currentSummary);
            await navigator.clipboard.writeText(summaryText);
            this.showSuccess('Summary copied to clipboard!');
        } catch (error) {
            console.error('Error copying to clipboard:', error);
            this.showError('Failed to copy summary to clipboard');
        }
    }
    
    /**
     * Format summary for copying
     */
    formatSummaryForCopy(summaryData) {
        let text = `# ${summaryData.title || 'Instagram Reel Summary'}\n\n`;
        
        summaryData.summaryPoints.forEach((point, index) => {
            text += `${index + 1}. ${point}\n`;
        });
        
        text += `\nOriginal: ${summaryData.originalUrl}\n`;
        text += `Saved: ${new Date(summaryData.timestamp).toLocaleString()}`;
        
        return text;
    }
    
    /**
     * Toggle archive display
     */
    async toggleArchive() {
        if (this.elements.archiveList.classList.contains('hidden')) {
            await this.loadAndDisplayArchive();
            this.elements.archiveList.classList.remove('hidden');
        } else {
            this.closeArchive();
        }
    }
    
    /**
     * Close archive display
     */
    closeArchive() {
        this.elements.archiveList.classList.add('hidden');
    }
    
    /**
     * Load and display archive items
     */
    async loadAndDisplayArchive() {
        try {
            const result = await chrome.storage.local.get(['reelSummaries']);
            const summaries = result.reelSummaries || [];
            
            // Clear existing items
            this.elements.archiveItems.innerHTML = '';
            
            if (summaries.length === 0) {
                this.elements.archiveItems.innerHTML = '<div style=\"padding: 20px; text-align: center; color: #6b7280;\">No saved summaries yet</div>';
                return;
            }
            
            // Sort by timestamp (newest first)
            summaries.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
            
            // Show recent 10 items
            const recentSummaries = summaries.slice(0, 10);
            
            recentSummaries.forEach(summary => {
                const item = this.createArchiveItem(summary);
                this.elements.archiveItems.appendChild(item);
            });
        } catch (error) {
            console.error('Error loading archive:', error);
            this.elements.archiveItems.innerHTML = '<div style=\"padding: 20px; text-align: center; color: #ef4444;\">Error loading archive</div>';
        }
    }
    
    /**
     * Create archive item element
     */
    createArchiveItem(summary) {
        const item = document.createElement('div');
        item.className = 'archive-item';
        
        const title = document.createElement('div');
        title.className = 'archive-item-title';
        title.textContent = summary.title || 'Instagram Reel Summary';
        
        const meta = document.createElement('div');
        meta.className = 'archive-item-meta';
        
        const timestamp = document.createElement('span');
        timestamp.textContent = new Date(summary.timestamp).toLocaleDateString();
        
        const pointCount = document.createElement('span');
        pointCount.textContent = `${summary.summaryPoints.length} points`;
        
        meta.appendChild(timestamp);
        meta.appendChild(pointCount);
        
        item.appendChild(title);
        item.appendChild(meta);
        
        // Click to view
        item.addEventListener('click', () => {
            this.currentSummary = summary;
            this.displaySummary(summary);
            this.closeArchive();
        });
        
        return item;
    }
    
    /**
     * Update archive count
     */
    async updateArchiveCount() {
        await this.loadArchiveCount();
    }
    
    /**
     * Open settings modal
     */
    openSettings() {
        this.elements.settingsModal.classList.remove('hidden');
    }
    
    /**
     * Close settings modal
     */
    closeSettings() {
        this.elements.settingsModal.classList.add('hidden');
    }
    
    /**
     * Save settings
     */
    async saveSettings() {
        try {
            this.settings = {
                storageMethod: this.elements.storageMethod.value,
                aiService: this.elements.aiService.value,
                transcriptService: this.elements.transcriptService.value
            };
            
            await chrome.storage.sync.set({ settings: this.settings });
            this.showSuccess('Settings saved!');
            setTimeout(() => this.closeSettings(), 1000);
        } catch (error) {
            console.error('Error saving settings:', error);
            this.showError('Failed to save settings');
        }
    }
    
    /**
     * Set loading state
     */
    setLoadingState(loading) {
        if (loading) {
            this.elements.summarizeBtn.classList.add('loading');
            this.elements.summarizeBtn.disabled = true;
            this.elements.spinner.style.display = 'inline';
        } else {
            this.elements.summarizeBtn.classList.remove('loading');
            this.elements.summarizeBtn.disabled = false;
            this.elements.spinner.style.display = 'none';
        }
    }
    
    /**
     * Show status message with progress
     */
    showStatus(message, progress = 0) {
        this.elements.statusMessage.textContent = message;
        this.elements.progressFill.style.width = `${progress}%`;
        this.elements.statusSection.classList.remove('hidden');
    }
    
    /**
     * Hide status section
     */
    hideStatus() {
        this.elements.statusSection.classList.add('hidden');
    }
    
    /**
     * Show error message
     */
    showError(message) {
        this.showStatus(`❌ ${message}`, 100);
        this.elements.progressFill.style.background = '#ef4444';
        
        // Reset color after 3 seconds
        setTimeout(() => {
            this.elements.progressFill.style.background = '';
        }, 3000);
    }
    
    /**
     * Show success message
     */
    showSuccess(message) {
        this.showStatus(`✅ ${message}`, 100);
        this.elements.progressFill.style.background = '#10b981';
        
        // Hide after 2 seconds
        setTimeout(() => {
            this.hideStatus();
            this.elements.progressFill.style.background = '';
        }, 2000);
    }
    
    /**
     * Hide error message
     */
    hideError() {
        // Implementation handled by hideStatus()
    }
    
    /**
     * Hide summary section
     */
    hideSummary() {
        this.elements.summarySection.classList.add('hidden');
    }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ReelSummarizerPopup();
});

// Listen for messages from background script (for progress updates)
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'updateProgress') {
        const popup = window.reelSummarizerPopup;
        if (popup) {
            popup.showStatus(message.message, message.progress);
        }
    }
});
