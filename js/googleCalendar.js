// Google Calendar API Integration

let tokenClient;
let gapiInited = false;
let gisInited = false;
let isAuthenticated = false;

// Initialize Google API
function gapiLoaded() {
    gapi.load('client', initializeGapiClient);
}

async function initializeGapiClient() {
    await gapi.client.init({
        apiKey: CONFIG.GOOGLE.API_KEY,
        discoveryDocs: [CONFIG.GOOGLE.DISCOVERY_DOC],
    });
    gapiInited = true;
    console.log('GAPI initialized');
}

function gisLoaded() {
    tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: CONFIG.GOOGLE.CLIENT_ID,
        scope: CONFIG.GOOGLE.SCOPES,
        callback: '', // defined later
    });
    gisInited = true;
    console.log('GIS initialized');
}

// Standalone authentication function
function authenticateGoogle() {
    if (!gapiInited || !gisInited) {
        alert('Google Calendar is still loading. Please wait a moment and try again.');
        return;
    }

    tokenClient.callback = async (resp) => {
        if (resp.error !== undefined) {
            console.error('Auth error:', resp);
            alert('Authentication failed. Please try again.');
            return;
        }

        isAuthenticated = true;
        updateAuthButton(true);
        console.log('Successfully authenticated with Google Calendar');
    };

    if (gapi.client.getToken() === null) {
        tokenClient.requestAccessToken({prompt: 'consent'});
    } else {
        // Already have a token
        isAuthenticated = true;
        updateAuthButton(true);
        tokenClient.requestAccessToken({prompt: ''});
    }
}

function updateAuthButton(connected) {
    const authBtn = document.getElementById('authBtn');
    if (connected) {
        authBtn.classList.add('connected');
        authBtn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 16.17L4.83 12L3.41 13.41L9 19L21 7L19.59 5.59L9 16.17Z" fill="currentColor"/>
            </svg>
            Connected to Google Calendar
        `;
    } else {
        authBtn.classList.remove('connected');
        authBtn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 5C13.66 5 15 6.34 15 8C15 9.66 13.66 11 12 11C10.34 11 9 9.66 9 8C9 6.34 10.34 5 12 5ZM12 19.2C9.5 19.2 7.29 17.92 6 15.98C6.03 13.99 10 12.9 12 12.9C13.99 12.9 17.97 13.99 18 15.98C16.71 17.92 14.5 19.2 12 19.2Z" fill="currentColor"/>
            </svg>
            Connect Google Calendar
        `;
    }
}

function initGoogleCalendar() {
    if (!gapiInited || !gisInited) {
        alert('Google Calendar is still loading. Please wait a moment and try again.');
        return;
    }

    // Check if already authenticated
    if (isAuthenticated && gapi.client.getToken() !== null) {
        addEventsToGoogleCalendar();
        return;
    }

    // Need to authenticate first
    tokenClient.callback = async (resp) => {
        if (resp.error !== undefined) {
            console.error('Auth error:', resp);
            alert('Authentication failed. Please try again.');
            return;
        }

        isAuthenticated = true;
        updateAuthButton(true);
        await addEventsToGoogleCalendar();
    };

    if (gapi.client.getToken() === null) {
        tokenClient.requestAccessToken({prompt: 'consent'});
    } else {
        tokenClient.requestAccessToken({prompt: ''});
    }
}

// Fetch existing events to learn color patterns
async function fetchExistingEvents() {
    const timeMin = new Date();
    timeMin.setMonth(timeMin.getMonth() - 3); // Last 3 months
    const timeMax = new Date();
    timeMax.setMonth(timeMax.getMonth() + 1); // Next month

    const response = await gapi.client.calendar.events.list({
        'calendarId': 'primary',
        'timeMin': timeMin.toISOString(),
        'timeMax': timeMax.toISOString(),
        'maxResults': 100,
        'singleEvents': true,
        'orderBy': 'startTime'
    });

    return response.result.items || [];
}

// Analyze color patterns from existing events
async function analyzeColorPatterns() {
    try {
        const events = await fetchExistingEvents();

        // Group events by color and extract common keywords
        const colorPatterns = {};

        events.forEach(event => {
            const colorId = event.colorId || 'default';
            if (!colorPatterns[colorId]) {
                colorPatterns[colorId] = {
                    count: 0,
                    titles: [],
                    keywords: new Set()
                };
            }
            colorPatterns[colorId].count++;
            colorPatterns[colorId].titles.push(event.summary);

            // Extract keywords from title
            if (event.summary) {
                const words = event.summary.toLowerCase().split(/\s+/);
                words.forEach(word => {
                    if (word.length > 3) { // Only meaningful words
                        colorPatterns[colorId].keywords.add(word);
                    }
                });
            }
        });

        // Convert Sets to Arrays for easier use
        Object.keys(colorPatterns).forEach(colorId => {
            colorPatterns[colorId].keywords = Array.from(colorPatterns[colorId].keywords);
        });

        console.log('Color patterns found:', colorPatterns);
        return colorPatterns;
    } catch (error) {
        console.error('Error analyzing color patterns:', error);
        return {};
    }
}

// Match event category/title to existing color pattern
function matchCategoryToColor(category, title, colorPatterns) {
    if (!colorPatterns || Object.keys(colorPatterns).length === 0) {
        return null; // No patterns to match
    }

    // Category to keyword mapping
    const categoryKeywords = {
        work: ['work', 'meeting', 'project', 'deadline', 'office', 'client', 'presentation'],
        personal: ['personal', 'home', 'family', 'birthday', 'anniversary'],
        school: ['class', 'lecture', 'study', 'exam', 'homework', 'assignment', 'school', 'university'],
        health: ['doctor', 'dentist', 'gym', 'workout', 'therapy', 'appointment', 'health'],
        social: ['dinner', 'lunch', 'coffee', 'party', 'hangout', 'friend', 'date'],
        meeting: ['meeting', 'call', 'conference', 'zoom', 'teams'],
        appointment: ['appointment', 'dentist', 'doctor', 'haircut'],
        task: ['task', 'todo', 'finish', 'complete', 'buy', 'call', 'email']
    };

    // Get keywords for this event
    const eventKeywords = (categoryKeywords[category] || []).concat(
        title.toLowerCase().split(/\s+/).filter(w => w.length > 3)
    );

    // Find best matching color based on keyword overlap
    let bestMatch = null;
    let bestScore = 0;

    Object.entries(colorPatterns).forEach(([colorId, pattern]) => {
        let score = 0;

        // Check keyword overlap
        eventKeywords.forEach(keyword => {
            if (pattern.keywords.includes(keyword)) {
                score += 2; // Higher weight for exact keyword match
            }
        });

        // Check if similar titles exist
        pattern.titles.forEach(existingTitle => {
            const lowerTitle = existingTitle.toLowerCase();
            if (lowerTitle.includes(category)) {
                score += 1;
            }
            eventKeywords.forEach(keyword => {
                if (lowerTitle.includes(keyword)) {
                    score += 0.5;
                }
            });
        });

        if (score > bestScore) {
            bestScore = score;
            bestMatch = colorId === 'default' ? null : colorId;
        }
    });

    console.log(`Matched "${title}" (${category}) to color ${bestMatch} with score ${bestScore}`);
    return bestMatch;
}

async function addEventsToGoogleCalendar() {
    showProcessingModal(true, 'Analyzing Calendar...', 'Learning your color-coding patterns');

    try {
        // First, analyze existing color patterns
        const colorPatterns = await analyzeColorPatterns();

        showProcessingModal(true, 'Syncing to Google Calendar...', 'Adding events with smart categorization');

        let successCount = 0;

        for (let event of window.extractedEvents) {
            const startDateTime = new Date(event.date);
            if (event.time) {
                startDateTime.setHours(event.time.hours, event.time.minutes, 0, 0);
            } else {
                startDateTime.setHours(9, 0, 0, 0); // Default to 9 AM for all-day events
            }

            const endDateTime = new Date(startDateTime);
            endDateTime.setHours(startDateTime.getHours() + 1); // 1 hour duration

            // Match category to color based on existing patterns
            const colorId = matchCategoryToColor(event.category, event.title, colorPatterns);

            const calendarEvent = {
                'summary': event.title,
                'start': {
                    'dateTime': startDateTime.toISOString(),
                    'timeZone': Intl.DateTimeFormat().resolvedOptions().timeZone
                },
                'end': {
                    'dateTime': endDateTime.toISOString(),
                    'timeZone': Intl.DateTimeFormat().resolvedOptions().timeZone
                },
                'description': `Created from image by Smart Calendar\nCategory: ${event.category}\nOriginal text: ${event.rawText}`
            };

            // Apply color if matched
            if (colorId) {
                calendarEvent.colorId = colorId;
            }

            await gapi.client.calendar.events.insert({
                'calendarId': 'primary',
                'resource': calendarEvent
            });

            successCount++;
        }

        showProcessingModal(true, 'Success!', `Added ${successCount} event(s) to Google Calendar`);
        setTimeout(() => {
            showProcessingModal(false);
            // Reset UI
            resetUploadZone();
        }, 2000);

    } catch (error) {
        console.error('Error adding events to calendar:', error);
        showProcessingModal(false);
        alert('Error syncing to Google Calendar. Please try again.');
    }
}

function resetUploadZone() {
    const uploadZone = document.querySelector('.upload-zone');
    uploadZone.innerHTML = `
        <svg class="upload-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="64" height="64" rx="12" fill="#f8fbfd"/>
            <path d="M32 20V44M20 32H44" stroke="#2B8AB8" stroke-width="3" stroke-linecap="round"/>
            <circle cx="32" cy="32" r="20" stroke="#2B8AB8" stroke-width="2" stroke-dasharray="4 4"/>
        </svg>
        <div class="upload-title">Upload Another Image</div>
        <div class="upload-subtitle">or click to browse</div>
    `;
    uploadZone.onclick = () => document.getElementById('fileInput').click();
}

// Load Google APIs when page loads
window.addEventListener('load', () => {
    if (typeof gapi !== 'undefined') {
        gapiLoaded();
    }
    if (typeof google !== 'undefined') {
        gisLoaded();
    }
});
