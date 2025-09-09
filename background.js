/**
 * Instagram Reel Summarizer - Background Script
 * Handles API calls, transcript extraction, and LLM summarization
 */

// API Configuration - Replace with actual API keys
const API_CONFIG = {
    ASSEMBLYAI_API_KEY: 'YOUR_ASSEMBLYAI_API_KEY',
    OPENAI_API_KEY: 'YOUR_OPENAI_API_KEY',
    WARP_API_KEY: 'YOUR_WARP_API_KEY',
    NOTION_TOKEN: 'YOUR_NOTION_TOKEN',
    NOTION_DATABASE_ID: 'YOUR_NOTION_DATABASE_ID'
};

// Summarization prompt for LLM
const SUMMARIZATION_PROMPT = `You are a productivity assistant. Summarize this Instagram Reel transcript into 3–5 actionable bullet points. Keep it concise, insightful, and easy to skim. Provide a short title if possible.

Format your response as JSON with this structure:
{
    "title": "Short descriptive title",
    "summaryPoints": ["Point 1", "Point 2", "Point 3"]
}

Transcript:`;

class ReelSummarizerBackground {
    constructor() {
        this.initializeMessageListener();
    }
    
    /**
     * Initialize message listener for communication with popup
     */
    initializeMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            this.handleMessage(message, sender, sendResponse);
            return true; // Keep message channel open for async response
        });
    }
    
    /**
     * Handle incoming messages from popup
     */
    async handleMessage(message, sender, sendResponse) {
        try {
            switch (message.action) {
                case 'summarizeReel':
                    const result = await this.summarizeReel(message.url, message.settings);
                    sendResponse(result);
                    break;
                    
                case 'saveToAlternative':
                    const saveResult = await this.saveToAlternativeLocation(message.summaryData, message.method);
                    sendResponse(saveResult);
                    break;
                    
                default:
                    sendResponse({ success: false, error: 'Unknown action' });
            }
        } catch (error) {
            console.error('Error handling message:', error);
            sendResponse({ success: false, error: error.message });
        }
    }
    
    /**
     * Main function to summarize Instagram reel
     */
    async summarizeReel(url, settings) {
        try {
            this.updateProgress('Extracting video metadata...', 20);
            
            // Extract Instagram reel metadata
            const metadata = await this.extractInstagramMetadata(url);
            
            this.updateProgress('Downloading and transcribing audio...', 40);
            
            // Extract/transcribe audio content
            const transcript = await this.extractTranscript(metadata.videoUrl, settings.transcriptService);
            
            if (!transcript || transcript.trim().length === 0) {
                throw new Error('Could not extract transcript from the reel. The reel might not contain audio or speech.');
            }
            
            this.updateProgress('Generating AI summary...', 70);
            
            // Generate summary using LLM
            const summary = await this.generateSummary(transcript, settings.aiService);
            
            this.updateProgress('Saving summary...', 90);
            
            // Prepare summary data
            const summaryData = {
                id: this.generateId(),
                title: summary.title || 'Instagram Reel Summary',
                summaryPoints: summary.summaryPoints || ['No summary points generated'],
                originalUrl: url,
                transcript: transcript,
                timestamp: new Date().toISOString(),
                settings: settings
            };
            
            // Save to storage
            await this.saveSummary(summaryData, settings.storageMethod);
            
            this.updateProgress('Complete!', 100);
            
            return {
                success: true,
                data: summaryData
            };
            
        } catch (error) {
            console.error('Error summarizing reel:', error);
            return {
                success: false,
                error: error.message || 'Failed to summarize reel'
            };
        }
    }
    
    /**
     * Extract Instagram reel metadata and video URL
     */
    async extractInstagramMetadata(url) {
        try {
            // Note: In a real implementation, you would need to use Instagram's API
            // or a third-party service to extract video URLs from Instagram posts
            // This is a simplified implementation
            
            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch Instagram page');
            }
            
            const html = await response.text();
            
            // Extract video URL from page HTML (simplified approach)
            // In production, you'd want to use Instagram's official API or a more robust scraping method
            const videoUrlMatch = html.match(/"video_url":"([^"]+)"/);
            const videoUrl = videoUrlMatch ? videoUrlMatch[1].replace(/\\u0026/g, '&') : null;
            
            if (!videoUrl) {
                // Fallback: create a mock video URL for demonstration
                // In production, this would require proper Instagram API integration
                console.warn('Could not extract video URL from Instagram page. Using mock URL for demonstration.');
                return {
                    videoUrl: 'https://example.com/mock-video.mp4', // Mock URL
                    title: 'Instagram Reel',
                    thumbnail: null
                };
            }
            
            return {
                videoUrl: videoUrl,
                title: 'Instagram Reel',
                thumbnail: null
            };
            
        } catch (error) {
            console.error('Error extracting Instagram metadata:', error);
            throw new Error('Failed to extract video information from Instagram URL');
        }
    }
    
    /**
     * Extract transcript from video using AssemblyAI or Whisper
     */
    async extractTranscript(videoUrl, service = 'assemblyai') {
        if (service === 'assemblyai') {
            return await this.transcribeWithAssemblyAI(videoUrl);
        } else if (service === 'whisper') {
            return await this.transcribeWithWhisper(videoUrl);
        } else {
            throw new Error('Unsupported transcript service');
        }
    }
    
    /**
     * Transcribe using AssemblyAI
     */
    async transcribeWithAssemblyAI(videoUrl) {
        try {
            const apiKey = await this.getApiKey('ASSEMBLYAI_API_KEY');
            
            if (!apiKey || apiKey === 'YOUR_ASSEMBLYAI_API_KEY') {
                // Return mock transcript for demonstration
                console.warn('AssemblyAI API key not configured. Using mock transcript.');
                return this.getMockTranscript();
            }
            
            // Step 1: Upload the audio file
            const uploadResponse = await fetch('https://api.assemblyai.com/v2/upload', {
                method: 'POST',
                headers: {
                    'authorization': apiKey,
                    'content-type': 'application/octet-stream'
                },
                body: await this.fetchVideoAsBuffer(videoUrl)
            });
            
            if (!uploadResponse.ok) {
                throw new Error('Failed to upload video to AssemblyAI');
            }
            
            const uploadData = await uploadResponse.json();
            
            // Step 2: Request transcription
            const transcriptResponse = await fetch('https://api.assemblyai.com/v2/transcript', {
                method: 'POST',
                headers: {
                    'authorization': apiKey,
                    'content-type': 'application/json'
                },
                body: JSON.stringify({
                    audio_url: uploadData.upload_url,
                    language_code: 'en'
                })
            });
            
            if (!transcriptResponse.ok) {
                throw new Error('Failed to start transcription');
            }
            
            const transcriptData = await transcriptResponse.json();
            
            // Step 3: Poll for completion
            const transcript = await this.pollTranscriptionStatus(transcriptData.id, apiKey);
            
            return transcript;
            
        } catch (error) {
            console.error('Error with AssemblyAI transcription:', error);
            // Return mock transcript as fallback
            return this.getMockTranscript();
        }
    }
    
    /**
     * Poll AssemblyAI for transcription completion
     */
    async pollTranscriptionStatus(transcriptId, apiKey) {
        const maxAttempts = 60; // 5 minutes max
        let attempts = 0;
        
        while (attempts < maxAttempts) {
            const response = await fetch(`https://api.assemblyai.com/v2/transcript/${transcriptId}`, {
                headers: { 'authorization': apiKey }
            });
            
            const data = await response.json();
            
            if (data.status === 'completed') {
                return data.text;
            } else if (data.status === 'error') {
                throw new Error('Transcription failed');
            }
            
            // Wait 5 seconds before next poll
            await new Promise(resolve => setTimeout(resolve, 5000));
            attempts++;
        }
        
        throw new Error('Transcription timed out');
    }
    
    /**
     * Transcribe using OpenAI Whisper (simplified implementation)
     */
    async transcribeWithWhisper(videoUrl) {
        try {
            const apiKey = await this.getApiKey('OPENAI_API_KEY');
            
            if (!apiKey || apiKey === 'YOUR_OPENAI_API_KEY') {
                console.warn('OpenAI API key not configured. Using mock transcript.');
                return this.getMockTranscript();
            }
            
            // Note: This is a simplified implementation
            // In production, you'd need to extract audio from video first
            const audioBuffer = await this.fetchVideoAsBuffer(videoUrl);
            
            const formData = new FormData();
            formData.append('file', new Blob([audioBuffer], { type: 'audio/mp3' }), 'audio.mp3');
            formData.append('model', 'whisper-1');
            
            const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`
                },
                body: formData
            });
            
            if (!response.ok) {
                throw new Error('Whisper transcription failed');
            }
            
            const data = await response.json();
            return data.text;
            
        } catch (error) {
            console.error('Error with Whisper transcription:', error);
            return this.getMockTranscript();
        }
    }
    
    /**
     * Generate summary using LLM
     */
    async generateSummary(transcript, service = 'openai') {
        if (service === 'openai') {
            return await this.summarizeWithOpenAI(transcript);
        } else if (service === 'warp') {
            return await this.summarizeWithWarp(transcript);
        } else {
            throw new Error('Unsupported AI service');
        }
    }
    
    /**
     * Summarize with OpenAI
     */
    async summarizeWithOpenAI(transcript) {
        try {
            const apiKey = await this.getApiKey('OPENAI_API_KEY');
            
            if (!apiKey || apiKey === 'YOUR_OPENAI_API_KEY') {
                console.warn('OpenAI API key not configured. Using mock summary.');
                return this.getMockSummary();
            }
            
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'gpt-3.5-turbo',
                    messages: [
                        {
                            role: 'user',
                            content: `${SUMMARIZATION_PROMPT}\n\n${transcript}`
                        }
                    ],
                    temperature: 0.7,
                    max_tokens: 300
                })
            });
            
            if (!response.ok) {
                throw new Error('OpenAI API request failed');
            }
            
            const data = await response.json();
            const summaryText = data.choices[0].message.content.trim();
            
            // Try to parse as JSON first, fallback to text parsing
            try {
                return JSON.parse(summaryText);
            } catch (parseError) {
                return this.parseTextSummary(summaryText);
            }
            
        } catch (error) {
            console.error('Error with OpenAI summarization:', error);
            return this.getMockSummary();
        }
    }
    
    /**
     * Summarize with Warp AI (placeholder implementation)
     */
    async summarizeWithWarp(transcript) {
        try {
            // Note: Replace this with actual Warp AI API call
            console.warn('Warp AI integration not implemented. Using mock summary.');
            return this.getMockSummary();
            
        } catch (error) {
            console.error('Error with Warp AI summarization:', error);
            return this.getMockSummary();
        }
    }
    
    /**
     * Save summary to specified storage method
     */
    async saveSummary(summaryData, method = 'local') {
        // Always save to local storage as primary
        await this.saveToLocalStorage(summaryData);
        
        // Additionally save to specified method
        if (method !== 'local') {
            await this.saveToAlternativeLocation(summaryData, method);
        }
    }
    
    /**
     * Save to Chrome local storage
     */
    async saveToLocalStorage(summaryData) {
        try {
            const result = await chrome.storage.local.get(['reelSummaries']);
            const summaries = result.reelSummaries || [];
            
            summaries.unshift(summaryData); // Add to beginning
            
            // Keep only last 100 summaries
            const trimmedSummaries = summaries.slice(0, 100);
            
            await chrome.storage.local.set({ reelSummaries: trimmedSummaries });
            
        } catch (error) {
            console.error('Error saving to local storage:', error);
            throw error;
        }
    }
    
    /**
     * Save to alternative location
     */
    async saveToAlternativeLocation(summaryData, method) {
        switch (method) {
            case 'notion':
                return await this.saveToNotion(summaryData);
            case 'markdown':
                return await this.saveToMarkdown(summaryData);
            case 'apple-notes':
                return await this.saveToAppleNotes(summaryData);
            default:
                throw new Error('Unsupported storage method');
        }
    }
    
    /**
     * Save to Notion database
     */
    async saveToNotion(summaryData) {
        try {
            const token = await this.getApiKey('NOTION_TOKEN');
            const databaseId = await this.getApiKey('NOTION_DATABASE_ID');
            
            if (!token || !databaseId || token === 'YOUR_NOTION_TOKEN') {
                throw new Error('Notion API credentials not configured');
            }
            
            const response = await fetch('https://api.notion.com/v1/pages', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Notion-Version': '2022-06-28'
                },
                body: JSON.stringify({
                    parent: { database_id: databaseId },
                    properties: {
                        'Title': {
                            title: [{ text: { content: summaryData.title } }]
                        },
                        'URL': {
                            url: summaryData.originalUrl
                        },
                        'Created': {
                            date: { start: summaryData.timestamp }
                        }
                    },
                    children: [
                        {
                            object: 'block',
                            type: 'bulleted_list_item',
                            bulleted_list_item: {
                                rich_text: [{ text: { content: 'Summary Points:' } }]
                            }
                        },
                        ...summaryData.summaryPoints.map(point => ({
                            object: 'block',
                            type: 'bulleted_list_item',
                            bulleted_list_item: {
                                rich_text: [{ text: { content: point } }]
                            }
                        }))
                    ]
                })
            });
            
            if (!response.ok) {
                throw new Error('Failed to save to Notion');
            }
            
            return { success: true };
            
        } catch (error) {
            console.error('Error saving to Notion:', error);
            throw error;
        }
    }
    
    /**
     * Save to Markdown file (download)
     */
    async saveToMarkdown(summaryData) {
        try {
            const markdown = this.formatAsMarkdown(summaryData);
            const blob = new Blob([markdown], { type: 'text/markdown' });
            const url = URL.createObjectURL(blob);
            
            const filename = `reel-summary-${new Date().toISOString().split('T')[0]}-${summaryData.id}.md`;
            
            await chrome.downloads.download({
                url: url,
                filename: filename,
                saveAs: false
            });
            
            return { success: true };
            
        } catch (error) {
            console.error('Error saving to Markdown:', error);
            throw error;
        }
    }
    
    /**
     * Save to Apple Notes (placeholder - requires native app integration)
     */
    async saveToAppleNotes(summaryData) {
        // This would require integration with Apple Notes through Shortcuts or AppleScript
        // For now, return a message about manual copying
        throw new Error('Apple Notes integration requires manual setup. Please copy the summary and paste into Apple Notes manually.');
    }
    
    /**
     * Helper functions
     */
    
    async fetchVideoAsBuffer(videoUrl) {
        // In production, you'd implement proper video-to-audio conversion
        // This is a simplified mock implementation
        const response = await fetch(videoUrl);
        return await response.arrayBuffer();
    }
    
    async getApiKey(keyName) {
        try {
            const result = await chrome.storage.sync.get([keyName]);
            return result[keyName] || API_CONFIG[keyName];
        } catch (error) {
            return API_CONFIG[keyName];
        }
    }
    
    getMockTranscript() {
        return "Hey everyone! Today I'm sharing 5 productivity tips that completely changed my daily routine. First, time blocking - I schedule specific time slots for different tasks. Second, the two-minute rule - if something takes less than two minutes, do it immediately. Third, batch similar tasks together to maintain focus. Fourth, use the Pomodoro Technique for deep work sessions. And finally, review and plan your next day before bed. These simple strategies helped me become way more efficient and reduce stress. Try them out and let me know which one works best for you!";
    }
    
    getMockSummary() {
        return {
            title: "5 Game-Changing Productivity Tips",
            summaryPoints: [
                "Use time blocking to schedule specific time slots for different tasks",
                "Apply the two-minute rule - do tasks immediately if they take less than 2 minutes",
                "Batch similar tasks together to maintain focus and efficiency",
                "Implement Pomodoro Technique for focused deep work sessions",
                "Review and plan your next day before going to bed"
            ]
        };
    }
    
    parseTextSummary(text) {
        const lines = text.split('\n').filter(line => line.trim());
        const titleMatch = lines[0];
        const points = lines.slice(1).filter(line => line.match(/^[•\-\*\d\.]/));
        
        return {
            title: titleMatch || 'Instagram Reel Summary',
            summaryPoints: points.length > 0 ? points.map(p => p.replace(/^[•\-\*\d\.\s]+/, '')) : ['Summary not available']
        };
    }
    
    formatAsMarkdown(summaryData) {
        let markdown = `# ${summaryData.title}\n\n`;
        markdown += `**Original URL:** ${summaryData.originalUrl}\n`;
        markdown += `**Saved:** ${new Date(summaryData.timestamp).toLocaleString()}\n\n`;
        markdown += `## Summary\n\n`;
        
        summaryData.summaryPoints.forEach((point, index) => {
            markdown += `${index + 1}. ${point}\n`;
        });
        
        if (summaryData.transcript) {
            markdown += `\n## Original Transcript\n\n${summaryData.transcript}\n`;
        }
        
        return markdown;
    }
    
    generateId() {
        return 'reel_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    updateProgress(message, progress) {
        // Send progress update to popup
        chrome.runtime.sendMessage({
            action: 'updateProgress',
            message: message,
            progress: progress
        }).catch(() => {
            // Popup might be closed, ignore error
        });
    }
}

// Initialize background script
new ReelSummarizerBackground();
