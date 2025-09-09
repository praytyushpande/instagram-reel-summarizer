# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is a Chrome Extension (Manifest V3) that automatically extracts, transcribes, and summarizes Instagram reels using AI services. The extension integrates with AssemblyAI/OpenAI Whisper for transcription, OpenAI GPT/Warp AI for summarization, and supports multiple storage backends including local storage, Notion, and Markdown exports.

## Core Architecture

### Extension Structure
- **Service Worker**: `background.js` - Handles all API calls, transcription, and AI summarization
- **Popup Interface**: `popup.js` + `popup.html` + `popup.css` - Main user interface 
- **Content Script**: `content.js` - Injects Instagram page controls and reel detection
- **Storage Layer**: `storage.js` - Modular storage system supporting multiple backends
- **Configuration**: `config/keys.template.js` - API keys template (users copy to `config/keys.js`)

### Key Design Patterns
- **Message Passing**: Communication between popup and background script via `chrome.runtime.sendMessage`
- **Modular Storage**: `StorageManager` class with pluggable backends (local, Notion, Markdown, Apple Notes)
- **Progressive Enhancement**: Content script gracefully handles Instagram's changing DOM structure
- **Mock Data Support**: Built-in fallbacks for development without real API keys

### API Integration Flow
1. Instagram metadata extraction (limited due to anti-scraping)
2. Audio transcription via AssemblyAI or OpenAI Whisper
3. AI summarization via OpenAI GPT or Warp AI
4. Storage to user's preferred backend

## Development Commands

### Setup
```bash
# Copy API configuration template
cp config/keys.template.js config/keys.js
# Edit config/keys.js with real API keys

# Install development dependencies
npm install
```

### Development
```bash
# Start development (shows load instructions)
npm start

# Load extension in Chrome
# 1. Go to chrome://extensions/
# 2. Enable Developer Mode
# 3. Click "Load unpacked" and select project directory

# Lint JavaScript
npm run lint

# Validate extension manifest
npm run validate
```

### Testing and Building
```bash
# Test extension functionality
npm test

# Build production version
npm run build

# Clean build directory
npm run clean
```

### Chrome Extension Development
After making changes to source files:
1. Reload extension in `chrome://extensions/`
2. Test functionality on Instagram reels
3. Use Chrome DevTools to debug (popup, background page, content script)

## API Configuration

### Required API Keys
Users must configure these in `config/keys.js`:
- `ASSEMBLYAI_API_KEY` - For audio transcription (~$0.65/hour)
- `OPENAI_API_KEY` - For AI summarization (~$0.002/summary)

### Optional API Keys
- `WARP_API_KEY` - Alternative to OpenAI for summarization
- `NOTION_TOKEN` + `NOTION_DATABASE_ID` - For Notion storage integration

## Storage Architecture

The `StorageManager` class provides unified interface for multiple storage backends:

### Storage Types
- **LOCAL**: Chrome storage (100 most recent summaries)
- **NOTION**: Full-featured database with API integration
- **MARKDOWN**: Downloaded .md files
- **APPLE_NOTES**: Clipboard-based workflow

### Adding New Storage Backends
1. Add new storage type to `StorageManager.storageTypes`
2. Implement save method following existing patterns
3. Update UI in `popup.html` and `popup.js`

## Instagram Integration Challenges

### Content Script Resilience
- Instagram frequently changes DOM structure
- Content script uses multiple fallback selectors
- Graceful degradation when injection fails
- Mock data support for development

### URL Extraction Limitations
- Instagram has anti-scraping measures
- Current implementation uses simplified HTML parsing
- Production deployment would need Instagram API or third-party services
- Extension includes mock video URLs for development

## File-Specific Notes

### `background.js`
- Service worker - no persistent state
- Handles all external API calls
- Progress tracking via `updateProgress()` method
- Mock data support when API keys not configured

### `popup.js`
- Main UI controller with reactive state management
- Settings management via Chrome sync storage
- Archive functionality for viewing saved summaries
- URL validation and clipboard integration

### `content.js`
- Instagram page integration
- Dynamic button injection with Instagram-style theming
- URL change detection for single-page app navigation
- Floating action button for quick access

### `storage.js`
- Backend-agnostic storage interface
- Notion API integration with rich formatting
- Markdown generation with proper formatting
- Local storage with automatic cleanup (100-item limit)

## Testing Strategy

### Manual Testing
1. Test on various Instagram reel URLs
2. Verify content script injection across different Instagram layouts
3. Test all storage backends with real API keys
4. Validate error handling with invalid URLs/API keys

### Development Without API Keys
- Extension provides mock transcripts and summaries
- All UI functionality works without external APIs
- Storage backends gracefully handle missing credentials

## Common Issues

### Instagram Integration
- **Button not appearing**: Instagram's DOM changes frequently; content script uses multiple fallback selectors
- **URL extraction failing**: Mock data provided for development; production needs proper API integration

### API Configuration
- **Keys not working**: Verify correct format in `config/keys.js`
- **Notion save failing**: Check database permissions and property schema
- **Transcription errors**: Verify audio quality and service availability

## Extension Permissions

- `activeTab` - Access current Instagram tab
- `storage` - Save summaries and settings
- `scripting` - Inject content scripts
- `host_permissions` - Instagram and API endpoints access

## Security Considerations

- API keys stored in Chrome's encrypted sync storage
- No data collection by extension
- All processing via user's own API keys
- Content script isolated from page scripts
