# Lysti Extension Installation Guide

## 🚀 Quick Installation

### Option 1: Chrome Web Store (Recommended)
1. Visit the [Chrome Web Store](https://chrome.google.com/webstore) (link will be available when published)
2. Search for "Lysti" or "Jumia Seller Optimizer" or click the direct link
3. Click "Add to Chrome"
4. Confirm by clicking "Add Extension"
5. The extension icon will appear in your browser toolbar

### Option 2: Developer Mode Installation (For Testing)

#### Prerequisites
- Google Chrome browser
- Extension source files

#### Steps
1. **Download the Extension**
   - Clone this repository or download the ZIP file
   - Extract to a folder on your computer

2. **Open Chrome Extensions Page**
   - Open Google Chrome
   - Navigate to `chrome://extensions/`
   - Or go to Menu → More Tools → Extensions

3. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top-right corner

4. **Load the Extension**
   - Click "Load unpacked"
   - Navigate to the project root folder (where `manifest.json` is located)
   - Select the folder and click "Select Folder"

5. **Verify Installation**
    - The Lysti extension should now appear in your extensions list
    - You'll see the extension icon in your browser toolbar
   - Click the icon to open the popup and verify it's working

## 🔧 Building from Source

If you want to build the extension yourself:

```bash
# Install dependencies
npm install

# Build the extension
node scripts/build-extension.js

# The built extension will be in the dist/ folder
```

## 🎯 Using the Extension

1. **Navigate to a Jumia Page**
   - Go to any Jumia marketplace (jumia.com.ng, jumia.co.ke, etc.)
   - Open any product listing page or vendor center page

2. **Activate Lysti**
    - Click the Lysti extension icon in your toolbar
   - The extension will automatically detect the page type
   - Use the profit calculator, competitor analysis, and optimization tools

3. **Access the Dashboard**
   - Click the extension icon
   - Select "Open Dashboard" to access the full analytics platform
   - Or visit the dashboard directly at your configured URL

4. **Key Features**
   - **Profit Calculator**: Automatically calculates profits with fees and margins
   - **Competitor Analysis**: Analyze competitor products in real-time
   - **AI Recommendations**: Get intelligent optimization suggestions
   - **Keyword Analysis**: Identify missing keywords and SEO opportunities
   - **OCR Processing**: Extract text from competitor product images

## 🛠️ Troubleshooting

### Extension Not Working?
1. **Check if enabled**: Go to `chrome://extensions/` and ensure Lysti is enabled
2. **Refresh the page**: Reload the Jumia page you're trying to use
3. **Check permissions**: Ensure the extension has permission to access Jumia websites
4. **Verify page type**: Extension works on Jumia product pages and vendor center pages

### Can't Install?
1. **Chrome version**: Ensure you're using Chrome 88 or later
2. **Developer mode**: Make sure Developer mode is enabled for manual installation
3. **File permissions**: Check that Chrome can access the extension folder
4. **Manifest validation**: Ensure `manifest.json` is valid and present

### Dashboard Connection Issues?
1. **Check dashboard URL**: Verify the dashboard is running and accessible
2. **Authentication**: Ensure you're logged into the dashboard
3. **CORS settings**: Check that CORS is properly configured
4. **Network connectivity**: Verify internet connection and firewall settings

### Performance Issues?
1. **Clear extension data**: Go to `chrome://extensions/` and clear extension data
2. **Disable other extensions**: Temporarily disable other extensions to check for conflicts
3. **Check memory usage**: Monitor Chrome's task manager for memory issues
4. **Update Chrome**: Ensure you're using the latest version of Chrome

## 📞 Support

If you encounter any issues:
- Check the [troubleshooting section](#troubleshooting) above
- Review the main [README.md](./README.md) for detailed documentation
- Open an issue on our GitHub repository
- Check the [Setup and Security Guide](./SETUP_AND_SECURITY.md) for advanced configuration

## 🔄 Updates

The extension will automatically update when installed from the Chrome Web Store. For developer installations, you'll need to manually update by:
1. Downloading the latest version
2. Replacing the extension files
3. Clicking "Reload" on the extension card in `chrome://extensions/`

## 🌍 Supported Jumia Domains

The extension automatically works on all Jumia domains:

- 🇳🇬 **Nigeria**: jumia.com.ng
- 🇰🇪 **Kenya**: jumia.co.ke  
- 🇺🇬 **Uganda**: jumia.ug
- 🇨🇮 **Ivory Coast**: jumia.ci
- 🇪🇬 **Egypt**: jumia.com.eg
- 🇬🇭 **Ghana**: jumia.com.gh
- 🇸🇳 **Senegal**: jumia.sn
- 🇲🇦 **Morocco**: jumia.ma
- 🇩🇿 **Algeria**: jumia.com.dz

## 🔒 Privacy & Security

- **Data Protection**: All data is encrypted and securely stored
- **Privacy First**: No personal data is collected without consent
- **Secure Communication**: All communication between extension and dashboard is encrypted
- **Local Storage**: Sensitive data is stored locally and automatically cleaned up

---

**Note**: This extension is designed specifically for Jumia marketplaces and requires access to Jumia websites to function properly. The extension respects Jumia's terms of service and implements responsible scraping practices.