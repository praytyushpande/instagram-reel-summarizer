# Instagram Reel Summarizer

A Chrome extension that automatically extracts, transcribes, and summarizes Instagram reels using AI, then saves the summaries to your preferred notes system (Notion, Apple Notes, or Markdown files).

## Features

### Core Functionality
- 🎥 **Automatic Reel Detection**: Detects when you're viewing Instagram reels
- 🎤 **Audio Transcription**: Extracts speech from reel videos using AssemblyAI or OpenAI Whisper
- 🤖 **AI Summarization**: Creates concise, actionable bullet points using OpenAI GPT or Warp AI
- 💾 **Multiple Storage Options**: Save to local storage, Notion, Apple Notes, or Markdown files
- 📱 **Clean Modern UI**: Intuitive popup interface with progress tracking

### Advanced Features
- 📝 **In-Page Controls**: Quick summarize buttons directly on Instagram
- 📚 **Searchable Archive**: View and search through your saved summaries
- ⚙️ **Configurable Settings**: Choose your preferred AI and storage services
- 📤 **Export/Import**: Backup and restore your summaries
- 🔄 **Batch Operations**: Process multiple reels efficiently

## Installation

### Step 1: Download the Extension

1. **Clone or download** this repository:
   ```bash
   git clone https://github.com/yourusername/instagram-reel-summarizer.git
   cd instagram-reel-summarizer
   ```

2. **Or download as ZIP** and extract to a folder on your computer.

### Step 2: Set Up API Keys

1. **Copy the API configuration template**:
   ```bash
   cp config/keys.template.js config/keys.js
   ```

2. **Edit `config/keys.js`** and add your API keys:
   ```javascript
   const API_KEYS = {
       ASSEMBLYAI_API_KEY: 'your_assemblyai_key_here',
       OPENAI_API_KEY: 'your_openai_key_here',
       // ... other keys
   };
   ```

### Step 3: Load Extension into Chrome

1. **Open Chrome** and navigate to `chrome://extensions/`

2. **Enable Developer Mode** (toggle in top-right corner)

3. **Click "Load unpacked"** and select the extension folder

4. **Pin the extension** to your toolbar for easy access

### Step 4: Configure Settings

1. **Click the extension icon** in your toolbar
2. **Open Settings** (⚙️ button at bottom)
3. **Choose your preferred**:
   - AI Service (OpenAI or Warp)
   - Transcript Service (AssemblyAI or Whisper)
   - Storage Method (Local, Notion, Markdown, or Apple Notes)

## API Setup Guide

### Required APIs

#### 1. AssemblyAI (for transcription)
- **Sign up**: https://www.assemblyai.com/
- **Get API key**: Dashboard → API Keys
- **Cost**: ~$0.65 per hour of audio
- **Features**: Fast, accurate transcription with speaker detection

#### 2. OpenAI (for AI summarization)
- **Sign up**: https://platform.openai.com/
- **Get API key**: API Keys section
- **Cost**: ~$0.002 per summary (GPT-3.5-turbo)
- **Features**: High-quality summaries with customizable prompts

### Optional APIs

#### 3. Notion Integration
- **Create integration**: https://www.notion.so/my-integrations
- **Create database** with these properties:
  - Title (Title)
  - URL (URL)  
  - Date (Date)
- **Copy database ID** from the database URL
- **Share database** with your integration

#### 4. Warp AI (Alternative to OpenAI)
- **Contact**: Warp team for API access
- **Features**: Terminal-native AI integration

## Usage

### Method 1: Direct from Instagram
1. **Visit any Instagram reel**
2. **Click the "📝 Summarize" button** that appears on the page
3. **Wait for processing** (usually 30-60 seconds)
4. **View the summary** in the extension popup

### Method 2: Extension Popup
1. **Copy the Instagram reel URL**
2. **Click the extension icon**
3. **Paste or enter the URL**
4. **Click "Summarize & Save"**
5. **Review the generated summary**

### Method 3: Auto-detection
1. **Navigate to an Instagram reel**
2. **Extension automatically detects** reel pages
3. **Use floating action button** for quick access

## File Structure

```
instagram-reel-summarizer/
├── manifest.json          # Extension configuration
├── popup.html             # Main popup interface
├── popup.css              # Popup styling
├── popup.js               # Popup functionality
├── background.js          # Service worker with API calls
├── content.js             # Instagram page integration
├── storage.js             # Storage utilities
├── config/
│   ├── keys.template.js   # API keys template
│   └── keys.js           # Your API keys (create this)
├── icons/                # Extension icons (add these)
└── README.md             # This file
```

## Storage Options

### 1. Local Storage (Default)
- **Pros**: No setup required, works offline
- **Cons**: Limited to browser, no sync across devices
- **Limit**: 100 most recent summaries

### 2. Notion Database
- **Pros**: Full-featured database, searchable, shareable
- **Cons**: Requires API setup
- **Setup**: Create integration and database (see API setup)

### 3. Markdown Files
- **Pros**: Universal format, works with any editor
- **Cons**: Manual file management
- **Usage**: Files automatically download to your Downloads folder

### 4. Apple Notes
- **Pros**: Native iOS/macOS integration
- **Cons**: Manual copy-paste required
- **Usage**: Text is copied to clipboard for pasting

## Customization

### Modify Summarization Prompt

Edit the `SUMMARIZATION_PROMPT` in `background.js`:

```javascript
const SUMMARIZATION_PROMPT = `You are a productivity assistant. 
Summarize this Instagram Reel transcript into 3–5 actionable bullet points. 
Keep it concise, insightful, and easy to skim. 
Provide a short title if possible.

Format your response as JSON...`;
```

### Add New Storage Backends

1. **Extend StorageManager** in `storage.js`
2. **Add new methods** following existing patterns
3. **Update UI** in `popup.html` and `popup.js`

### Customize UI Theme

Modify CSS variables in `popup.css`:

```css
:root {
    --primary-color: #667eea;
    --accent-color: #764ba2;
    --success-color: #10b981;
    --error-color: #ef4444;
}
```

## Troubleshooting

### Common Issues

#### "Failed to extract video URL"
- **Cause**: Instagram's anti-scraping measures
- **Solution**: Use official Instagram API or third-party services
- **Workaround**: Extension includes mock data for testing

#### "API key not working"
- **Check**: API key is correctly formatted in `config/keys.js`
- **Verify**: Account has sufficient credits
- **Test**: Try different API endpoints

#### "Transcription failed" 
- **Check**: Audio quality in the reel
- **Try**: Different transcription service
- **Note**: Some reels may not have clear speech

#### "Notion save failed"
- **Verify**: Integration has access to the database  
- **Check**: Database properties match expected format
- **Ensure**: Database ID is correct

### Debug Mode

Enable debug logging by opening browser console and running:

```javascript
localStorage.setItem('DEBUG_REEL_SUMMARIZER', 'true');
```

## Privacy & Security

### Data Handling
- **Local Processing**: All data processed locally or via your API keys
- **No Data Collection**: Extension doesn't collect or store personal data
- **API Security**: API keys stored securely in Chrome's sync storage

### Permissions
- **activeTab**: Access current Instagram tab
- **storage**: Save summaries and settings  
- **scripting**: Inject content scripts
- **host_permissions**: Access Instagram and API endpoints

## Development

### Setup Development Environment

1. **Clone repository**:
   ```bash
   git clone https://github.com/yourusername/instagram-reel-summarizer.git
   cd instagram-reel-summarizer
   ```

2. **Install dependencies** (if using build tools):
   ```bash
   npm install
   ```

3. **Load in Chrome** as unpacked extension

### Making Changes

1. **Edit source files**
2. **Reload extension** in `chrome://extensions/`
3. **Test functionality**
4. **Debug** using Chrome DevTools

### Building for Production

1. **Remove debug code**
2. **Optimize assets**
3. **Test thoroughly**
4. **Package as .crx** or submit to Chrome Web Store

## Contributing

1. **Fork the repository**
2. **Create feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit changes**: `git commit -m 'Add amazing feature'`
4. **Push to branch**: `git push origin feature/amazing-feature`
5. **Open Pull Request**

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- **AssemblyAI** for excellent transcription services
- **OpenAI** for powerful AI summarization
- **Notion** for flexible database API
- **Chrome Extensions API** for robust platform

## Support

### Getting Help
- 📧 **Email**: support@example.com
- 🐛 **Issues**: GitHub Issues page
- 💬 **Discussions**: GitHub Discussions

### Funding
If this extension helps you stay productive, consider:
- ⭐ **Star the repository**
- 🔗 **Share with others**  
- ☕ **Buy me a coffee**: [Ko-fi link]

---

**Made with ❤️ for productivity enthusiasts**
