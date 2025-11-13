// API Configuration
// Replace these with your actual credentials
const CONFIG = {
    // Google Calendar API
    GOOGLE: {
        CLIENT_ID: '346357232818-3cpe5cap3m05ajaikgivh2aek797l88l.apps.googleusercontent.com',
        API_KEY: 'AIzaSyDfjcj53UTIe4oWBFATGpRWzMWeKevlHBs',
        DISCOVERY_DOC: 'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest',
        SCOPES: 'https://www.googleapis.com/auth/calendar.events'
    },

    // Google Gemini API for AI Vision (Image Analysis) - FREE!
    // Get your API key from: https://aistudio.google.com/app/apikey
    GEMINI: {
        API_KEY: 'AIzaSyBtEj40TXwSO1IC2btu0VyNPfxrCF2qZ3g',  // Replace with your Gemini API key (FREE!)
        MODEL: 'gemini-2.5-flash',  // Newest free model with vision (2.5!)
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}

