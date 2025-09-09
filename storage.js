/**
 * Storage Utilities
 * Modular storage system for Chrome extension with support for multiple backends
 */

class StorageManager {
    constructor() {
        this.storageTypes = {
            LOCAL: 'local',
            NOTION: 'notion',
            MARKDOWN: 'markdown',
            APPLE_NOTES: 'apple-notes'
        };
    }
    
    /**
     * Save summary to specified storage type
     */
    async saveSummary(summaryData, storageType = 'local', options = {}) {
        try {
            switch (storageType) {
                case this.storageTypes.LOCAL:
                    return await this.saveToLocalStorage(summaryData);
                case this.storageTypes.NOTION:
                    return await this.saveToNotion(summaryData, options);
                case this.storageTypes.MARKDOWN:
                    return await this.saveToMarkdown(summaryData, options);
                case this.storageTypes.APPLE_NOTES:
                    return await this.saveToAppleNotes(summaryData, options);
                default:
                    throw new Error(`Unsupported storage type: ${storageType}`);
            }
        } catch (error) {
            console.error(`Error saving to ${storageType}:`, error);
            throw error;
        }
    }
    
    /**
     * Save to Chrome local storage
     */
    async saveToLocalStorage(summaryData) {
        try {
            // Get existing summaries
            const result = await chrome.storage.local.get(['reelSummaries']);
            const summaries = result.reelSummaries || [];
            
            // Add new summary to the beginning
            summaries.unshift({
                ...summaryData,
                id: this.generateId(),
                timestamp: new Date().toISOString(),
                storageType: 'local'
            });
            
            // Keep only the most recent 100 summaries
            const trimmedSummaries = summaries.slice(0, 100);
            
            // Save back to storage
            await chrome.storage.local.set({ reelSummaries: trimmedSummaries });
            
            return {
                success: true,
                message: 'Summary saved to local storage'
            };
        } catch (error) {
            throw new Error(`Failed to save to local storage: ${error.message}`);
        }
    }
    
    /**
     * Save to Notion database
     */
    async saveToNotion(summaryData, options = {}) {
        try {
            // Get API credentials
            const token = await this.getStorageCredential('NOTION_TOKEN');
            const databaseId = await this.getStorageCredential('NOTION_DATABASE_ID');
            
            if (!token || !databaseId) {
                throw new Error('Notion credentials not configured. Please add your Notion token and database ID in the settings.');
            }
            
            // Prepare Notion page data
            const pageData = {
                parent: { database_id: databaseId },
                properties: {
                    'Title': {
                        title: [{ text: { content: summaryData.title || 'Instagram Reel Summary' } }]
                    },
                    'URL': {
                        url: summaryData.originalUrl
                    },
                    'Date': {
                        date: { start: summaryData.timestamp || new Date().toISOString() }
                    }
                },
                children: []
            };
            
            // Add summary points as bulleted list items
            if (summaryData.summaryPoints && summaryData.summaryPoints.length > 0) {
                pageData.children.push({
                    object: 'block',
                    type: 'heading_2',
                    heading_2: {
                        rich_text: [{ text: { content: 'Summary' } }]
                    }
                });
                
                summaryData.summaryPoints.forEach(point => {
                    pageData.children.push({
                        object: 'block',
                        type: 'bulleted_list_item',
                        bulleted_list_item: {
                            rich_text: [{ text: { content: point } }]
                        }
                    });
                });
            }
            
            // Add original transcript if available
            if (summaryData.transcript) {
                pageData.children.push(
                    {
                        object: 'block',
                        type: 'heading_2',
                        heading_2: {
                            rich_text: [{ text: { content: 'Original Transcript' } }]
                        }
                    },
                    {
                        object: 'block',
                        type: 'paragraph',
                        paragraph: {
                            rich_text: [{ text: { content: summaryData.transcript } }]
                        }
                    }
                );
            }
            
            // Make API request to Notion
            const response = await fetch('https://api.notion.com/v1/pages', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Notion-Version': '2022-06-28'
                },
                body: JSON.stringify(pageData)
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`Notion API error: ${errorData.message || 'Unknown error'}`);
            }
            
            const result = await response.json();
            
            return {
                success: true,
                message: 'Summary saved to Notion',
                data: { pageId: result.id, url: result.url }
            };
            
        } catch (error) {
            throw new Error(`Failed to save to Notion: ${error.message}`);
        }
    }
    
    /**
     * Save to Markdown file (download)
     */
    async saveToMarkdown(summaryData, options = {}) {
        try {
            const markdown = this.formatAsMarkdown(summaryData);
            const blob = new Blob([markdown], { type: 'text/markdown' });
            const url = URL.createObjectURL(blob);
            
            // Generate filename
            const date = new Date().toISOString().split('T')[0];
            const title = summaryData.title 
                ? summaryData.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()
                : 'reel-summary';
            const filename = `${title}-${date}.md`;
            
            // Trigger download
            await chrome.downloads.download({
                url: url,
                filename: filename,
                saveAs: options.saveAs || false
            });
            
            // Clean up blob URL
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            
            return {
                success: true,
                message: `Markdown file downloaded: ${filename}`
            };
            
        } catch (error) {
            throw new Error(`Failed to save as Markdown: ${error.message}`);
        }
    }
    
    /**
     * Save to Apple Notes (requires manual copy-paste)
     */
    async saveToAppleNotes(summaryData, options = {}) {
        try {
            // Generate Apple Notes compatible format
            const text = this.formatForAppleNotes(summaryData);
            
            // Copy to clipboard
            await navigator.clipboard.writeText(text);
            
            return {
                success: true,
                message: 'Summary copied to clipboard. Please paste into Apple Notes manually.',
                data: { text }
            };
            
        } catch (error) {
            throw new Error(`Failed to prepare for Apple Notes: ${error.message}`);
        }
    }
    
    /**
     * Retrieve summaries from local storage
     */
    async getSummaries(limit = 50) {
        try {
            const result = await chrome.storage.local.get(['reelSummaries']);
            const summaries = result.reelSummaries || [];
            
            return summaries.slice(0, limit);
        } catch (error) {
            console.error('Error retrieving summaries:', error);
            return [];
        }
    }
    
    /**
     * Delete a summary by ID
     */
    async deleteSummary(summaryId) {
        try {
            const result = await chrome.storage.local.get(['reelSummaries']);
            const summaries = result.reelSummaries || [];
            
            const filteredSummaries = summaries.filter(s => s.id !== summaryId);
            
            await chrome.storage.local.set({ reelSummaries: filteredSummaries });
            
            return {
                success: true,
                message: 'Summary deleted successfully'
            };
        } catch (error) {
            throw new Error(`Failed to delete summary: ${error.message}`);
        }
    }
    
    /**
     * Clear all summaries
     */
    async clearAllSummaries() {
        try {
            await chrome.storage.local.set({ reelSummaries: [] });
            
            return {
                success: true,
                message: 'All summaries cleared'
            };
        } catch (error) {
            throw new Error(`Failed to clear summaries: ${error.message}`);
        }
    }
    
    /**
     * Get storage credentials
     */
    async getStorageCredential(keyName) {
        try {
            const result = await chrome.storage.sync.get([keyName]);
            return result[keyName];
        } catch (error) {
            console.error(`Error getting credential ${keyName}:`, error);
            return null;
        }
    }
    
    /**
     * Format summary as Markdown
     */
    formatAsMarkdown(summaryData) {
        let markdown = `# ${summaryData.title || 'Instagram Reel Summary'}\\n\\n`;\n        \n        // Add metadata\n        markdown += `**Original URL:** ${summaryData.originalUrl}\\n`;\n        markdown += `**Saved:** ${new Date(summaryData.timestamp).toLocaleString()}\\n\\n`;\n        \n        // Add summary points\n        if (summaryData.summaryPoints && summaryData.summaryPoints.length > 0) {\n            markdown += `## Summary\\n\\n`;\n            summaryData.summaryPoints.forEach((point, index) => {\n                markdown += `${index + 1}. ${point}\\n`;\n            });\n            markdown += `\\n`;\n        }\n        \n        // Add original transcript if available\n        if (summaryData.transcript) {\n            markdown += `## Original Transcript\\n\\n`;\n            markdown += `${summaryData.transcript}\\n\\n`;\n        }\n        \n        // Add footer\n        markdown += `---\\n*Generated by Instagram Reel Summarizer*`;\n        \n        return markdown;\n    }\n    \n    /**\n     * Format summary for Apple Notes\n     */\n    formatForAppleNotes(summaryData) {\n        let text = `${summaryData.title || 'Instagram Reel Summary'}\\n\\n`;\n        \n        // Add summary points\n        if (summaryData.summaryPoints && summaryData.summaryPoints.length > 0) {\n            text += `Summary:\\n`;\n            summaryData.summaryPoints.forEach((point, index) => {\n                text += `${index + 1}. ${point}\\n`;\n            });\n            text += `\\n`;\n        }\n        \n        // Add metadata\n        text += `Original: ${summaryData.originalUrl}\\n`;\n        text += `Saved: ${new Date(summaryData.timestamp).toLocaleString()}`;\n        \n        return text;\n    }\n    \n    /**\n     * Generate unique ID\n     */\n    generateId() {\n        return 'reel_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);\n    }\n    \n    /**\n     * Export summaries to JSON\n     */\n    async exportSummaries() {\n        try {\n            const summaries = await this.getSummaries(1000); // Get all summaries\n            \n            const exportData = {\n                exportDate: new Date().toISOString(),\n                totalSummaries: summaries.length,\n                summaries: summaries\n            };\n            \n            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });\n            const url = URL.createObjectURL(blob);\n            \n            const filename = `reel-summaries-export-${new Date().toISOString().split('T')[0]}.json`;\n            \n            await chrome.downloads.download({\n                url: url,\n                filename: filename,\n                saveAs: true\n            });\n            \n            setTimeout(() => URL.revokeObjectURL(url), 1000);\n            \n            return {\n                success: true,\n                message: `Exported ${summaries.length} summaries`\n            };\n            \n        } catch (error) {\n            throw new Error(`Failed to export summaries: ${error.message}`);\n        }\n    }\n    \n    /**\n     * Import summaries from JSON\n     */\n    async importSummaries(jsonData) {\n        try {\n            const data = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;\n            \n            if (!data.summaries || !Array.isArray(data.summaries)) {\n                throw new Error('Invalid import data format');\n            }\n            \n            // Get existing summaries\n            const existing = await this.getSummaries(1000);\n            \n            // Merge with imported summaries (avoiding duplicates by URL)\n            const existingUrls = new Set(existing.map(s => s.originalUrl));\n            const newSummaries = data.summaries.filter(s => !existingUrls.has(s.originalUrl));\n            \n            const mergedSummaries = [...existing, ...newSummaries];\n            \n            // Save back to storage\n            await chrome.storage.local.set({ reelSummaries: mergedSummaries });\n            \n            return {\n                success: true,\n                message: `Imported ${newSummaries.length} new summaries`\n            };\n            \n        } catch (error) {\n            throw new Error(`Failed to import summaries: ${error.message}`);\n        }\n    }\n}\n\n// Export for use in other files\nif (typeof window !== 'undefined') {\n    window.StorageManager = StorageManager;\n}\n\nif (typeof module !== 'undefined' && module.exports) {\n    module.exports = StorageManager;\n}"
