/**
 * API Keys Configuration Template
 * Copy this file to keys.js and fill in your actual API keys
 * NEVER commit keys.js to version control!
 */

const API_KEYS = {
    // AssemblyAI for transcript generation
    // Get your key from: https://www.assemblyai.com/
    ASSEMBLYAI_API_KEY: 'YOUR_ASSEMBLYAI_API_KEY_HERE',
    
    // OpenAI for AI summarization
    // Get your key from: https://platform.openai.com/api-keys
    OPENAI_API_KEY: 'YOUR_OPENAI_API_KEY_HERE',
    
    // Warp AI (if using instead of OpenAI)
    // Contact Warp team for API access
    WARP_API_KEY: 'YOUR_WARP_API_KEY_HERE',
    
    // Notion Integration (optional)
    // Get integration token from: https://www.notion.so/my-integrations
    NOTION_TOKEN: 'YOUR_NOTION_TOKEN_HERE',
    NOTION_DATABASE_ID: 'YOUR_NOTION_DATABASE_ID_HERE',
    
    // Additional service keys can be added here
    // YOUTUBE_API_KEY: 'YOUR_YOUTUBE_API_KEY_HERE',
    // DEEPGRAM_API_KEY: 'YOUR_DEEPGRAM_API_KEY_HERE',
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = API_KEYS;
}

// Global variable for browser environment
if (typeof window !== 'undefined') {
    window.API_KEYS = API_KEYS;
}
