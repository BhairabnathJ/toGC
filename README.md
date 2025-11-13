# Smart Calendar - Image to Google Calendar Events

An intelligent web app that reads calendar events, tasks, and meetings from images and automatically creates them in Google Calendar using OCR technology.

## Project Structure

```
toGC/
├── index.html              # Main HTML file
├── README.md               # Documentation
├── .gitignore             # Git ignore rules
├── css/
│   └── styles.css         # All application styles
└── js/
    ├── config.js          # API configuration (Google Calendar)
    ├── app.js             # Main application initialization
    ├── calendar.js        # Calendar rendering logic
    ├── parser.js          # Text parsing for dates/times/events
    ├── ocr.js             # OCR processing and UI updates
    └── googleCalendar.js  # Google Calendar API integration
```

## Features

- **AI-Powered Image Analysis** - Uses OpenAI GPT-4 Vision to intelligently analyze images and extract calendar events
- **Smart Event Extraction** - AI understands context and can handle:
  - Keywords: "today", "tomorrow"
  - Dates: "12/25", "Dec 25", "25 December"
  - Times: "3pm", "3:30 PM", "15:00"
- **Google Calendar Integration** - Automatically syncs extracted events to your Google Calendar
- **Modern Dashboard UI** - Clean, professional interface with traditional calendar view

## Setup Instructions

### 1. Get Google Gemini API Key (for AI Image Analysis - FREE!)

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Select your Google Cloud project (or create a new one)
5. Copy the API key
6. **No credit card required!** - Free tier includes 1,500 requests per day

### 2. Get Google Calendar API Credentials

You need to set up Google Calendar API credentials to enable calendar syncing:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google Calendar API**:
   - Go to "APIs & Services" > "Library"
   - Search for "Google Calendar API"
   - Click "Enable"

4. Create OAuth 2.0 Credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Configure consent screen if prompted
   - Application type: "Web application"
   - **Add authorized JavaScript origins** (IMPORTANT - add all that you might use):
     - `http://localhost:8000`
     - `http://127.0.0.1:8000`
     - `http://localhost:5500`
     - `http://127.0.0.1:5500`
     - Add any other ports you use
   - **Add authorized redirect URIs** (same as origins):
     - `http://localhost:8000`
     - `http://127.0.0.1:8000`
     - `http://localhost:5500`
     - `http://127.0.0.1:5500`
   - Copy the **Client ID**

5. Create an API Key:
   - Click "Create Credentials" > "API Key"
   - Copy the **API Key**

### 3. Configure the Application

Open `js/config.js` and add your API keys:

```javascript
const CONFIG = {
    // Google Gemini API for AI-powered image analysis (FREE!)
    GEMINI: {
        API_KEY: 'AIza...',  // Your Gemini API key from AI Studio
        MODEL: 'gemini-1.5-flash'
    },

    // Google Calendar API
    GOOGLE: {
        CLIENT_ID: 'YOUR_CLIENT_ID.apps.googleusercontent.com',  // Your Google Client ID
        API_KEY: 'YOUR_API_KEY',  // Your Google API Key (different from Gemini)
        DISCOVERY_DOC: 'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest',
        SCOPES: 'https://www.googleapis.com/auth/calendar.events'
    }
};
```

### 4. Run the Application

Since this is a client-side application with no backend:

**Option 1: Use a local server (recommended)**
```bash
# Using Python 3
python3 -m http.server 8000

# Then open: http://localhost:8000
```

**Option 2: Open directly**
- Simply open `index.html` in your web browser
- Note: Some features may require a local server for Google OAuth to work properly

## How to Use

1. **Open the App** - Load `index.html` in your browser
2. **Upload an Image** - Click the upload zone or camera icon to select an image containing calendar events
3. **Wait for Processing** - The app will:
   - Extract text using OCR (progress shown)
   - Parse dates, times, and event descriptions
   - Display found events in the sidebar
4. **Sync to Google Calendar** - Click "Add to Google Calendar" button
5. **Authorize** - Grant permission when prompted by Google
6. **Done!** - Events are now in your Google Calendar

## Supported Image Formats

- PNG, JPG, JPEG, GIF, BMP
- Clear, legible text works best
- Handwritten text may have mixed results

## Example Text Formats

The app can recognize events like:

```
Today: finish calc homework
Tomorrow: study for psychology test
Meeting with teacher tomorrow at 3pm
Dec 15 - Project deadline
12/20 at 2:30 PM - Doctor appointment
```

## Date/Time Recognition Patterns

**Dates:**
- "today", "tomorrow"
- "12/25", "12-25"
- "Dec 25", "December 25"
- "25 Dec", "25 December"

**Times:**
- "3pm", "3 PM"
- "3:30pm", "3:30 PM"
- "15:00"

## Troubleshooting

**"Error 400: redirect_uri_mismatch"**
- This means your JavaScript origin isn't authorized in Google Cloud Console
- Go to Google Cloud Console > APIs & Services > Credentials
- Click your OAuth Client ID
- Add your current origin to **Authorized JavaScript origins**:
  - Check your browser's address bar (e.g., `http://127.0.0.1:5500`)
  - Add that exact URL (including port) to the authorized origins
  - Also add it to **Authorized redirect URIs**
- Save and wait 1-2 minutes for changes to propagate
- Common origins to add:
  - `http://localhost:8000`
  - `http://127.0.0.1:5500` (VS Code Live Server)
  - `http://localhost:5500`
  - `http://127.0.0.1:8000`

**"No events found"**
- Make sure the image has clear, readable text
- The parser now accepts any text, even without explicit dates
- Check browser console (F12) to see what text was extracted
- Try images with clearer fonts and better contrast

**Google Calendar not syncing**
- Click "Connect Google Calendar" button FIRST before uploading
- Verify your API credentials are correctly configured in `js/config.js`
- Check browser console for error messages
- Make sure you granted calendar permissions
- Try running on a local server instead of opening the file directly

**OCR not accurate**
- Use higher quality images
- Ensure good lighting and contrast
- Avoid heavily stylized fonts
- Typed text works better than handwriting

## Technology Stack

- **Google Gemini 1.5 Flash** - FREE AI-powered image analysis and event extraction
- **Google Calendar API** - Calendar integration and event syncing
- **Vanilla JavaScript** - No frameworks needed, pure JS
- **HTML/CSS** - Modern, responsive UI with gradient styling

## Privacy & Security

- Images are sent to Google's Gemini API for AI analysis (see [Google AI Privacy](https://ai.google.dev/gemini-api/terms))
- Images are NOT stored permanently by Google Gemini API
- Google OAuth ensures secure calendar access
- No data is stored on any server (this is a client-side only app!)
- All processing happens in your browser
- API keys are stored locally in your config file
- **100% Free** - No payment information required

## License

MIT License - Feel free to modify and use as needed!

## Future Enhancements

- Support for recurring events
- Multiple calendar selection
- Event editing before syncing
- Support for more date formats
- Better handwriting recognition
- Mobile app version
