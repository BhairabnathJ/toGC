// AI-powered image analysis using Google Gemini Vision (FREE!)

async function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    showProcessingModal(true, 'Processing Image...', 'AI is analyzing your image');

    try {
        // Convert image to base64
        const base64Image = await fileToBase64(file);

        // Call Google Gemini Vision API
        showProcessingModal(true, 'AI Analysis...', 'Extracting calendar events from image');
        const events = await analyzeImageWithAI(base64Image);

        console.log('AI extracted events:', events);

        if (events.length === 0) {
            showProcessingModal(false);
            alert('No calendar events found in the image.\n\nPlease ensure your image contains:\n- Tasks or events\n- Dates (today, tomorrow, or specific dates)\n- Times (optional)');
            return;
        }

        window.extractedEvents = events;
        displayEvents(events);

        showProcessingModal(true, 'Success!', `Found ${events.length} event(s). Click "Add to Google Calendar" to sync.`);
        setTimeout(() => showProcessingModal(false), 2000);

    } catch (error) {
        console.error('AI Analysis Error:', error);
        showProcessingModal(false);

        let errorMessage = 'Error analyzing image. ';
        if (error.message.includes('API key') || error.message.includes('API_KEY_INVALID')) {
            errorMessage += 'Please add your Gemini API key to js/config.js\n\nGet a FREE key at: https://aistudio.google.com/app/apikey';
        } else if (error.message.includes('quota')) {
            errorMessage += 'API quota exceeded. The free tier allows 1,500 requests per day.';
        } else {
            errorMessage += 'Please try again or check the console for details.';
        }

        alert(errorMessage);
    }
}

// Convert file to base64
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            // Remove the data URL prefix to get just the base64 string
            const base64 = reader.result.split(',')[1];
            resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Helper function to list available models (for debugging)
async function listAvailableModels() {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${CONFIG.GEMINI.API_KEY}`);
    const data = await response.json();
    console.log('Available Gemini models:', data.models.map(m => m.name));
    return data.models;
}

// Analyze image using Google Gemini Vision API
async function analyzeImageWithAI(base64Image) {
    if (CONFIG.GEMINI.API_KEY === 'YOUR_GEMINI_API_KEY') {
        throw new Error('Please add your Gemini API key to js/config.js\n\nGet a FREE key at: https://aistudio.google.com/app/apikey');
    }

    // List available models for debugging (remove this later)
    try {
        await listAvailableModels();
    } catch (e) {
        console.log('Could not list models:', e);
    }

    const prompt = `You are a calendar event extraction assistant. Analyze this image and extract ALL calendar events, tasks, meetings, or appointments.

For each event you find, extract:
1. Title/description of the event
2. Date (parse keywords like "today", "tomorrow", or specific dates like "Dec 25", "12/25")
3. Time (if specified, like "3pm", "3:30 PM", "15:00")
4. Category (classify the event type)

Return ONLY a JSON array of events in this exact format:
[
  {
    "title": "event description",
    "date": "YYYY-MM-DD",
    "time": "HH:MM" or null,
    "category": "work|personal|school|health|social|meeting|appointment|task|other"
  }
]

Rules:
- If date is "today", use ${new Date().toISOString().split('T')[0]}
- If date is "tomorrow", use tomorrow's date
- If no date is specified, assume today (${new Date().toISOString().split('T')[0]})
- If no time is specified, set time to null
- Parse times in 24-hour format (3pm = 15:00)
- Categorize each event based on its content (work, personal, school, health, social, meeting, appointment, task, or other)
- Extract ALL events, even if formatting is messy or handwritten
- Return ONLY the JSON array, no other text

Current date: ${new Date().toISOString().split('T')[0]}`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${CONFIG.GEMINI.MODEL}:generateContent?key=${CONFIG.GEMINI.API_KEY}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            contents: [{
                parts: [
                    { text: prompt },
                    {
                        inline_data: {
                            mime_type: 'image/jpeg',
                            data: base64Image
                        }
                    }
                ]
            }]
        })
    });

    if (!response.ok) {
        const error = await response.json();
        console.error('Gemini API Error:', error);
        throw new Error(error.error?.message || 'Gemini API request failed');
    }

    const data = await response.json();

    // Extract the text response from Gemini
    const aiResponse = data.candidates[0].content.parts[0].text;
    console.log('AI Response:', aiResponse);

    // Parse the JSON response
    try {
        // Extract JSON from the response (in case AI added extra text)
        const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
        if (!jsonMatch) {
            console.error('No JSON found in AI response:', aiResponse);
            return [];
        }

        const events = JSON.parse(jsonMatch[0]);

        // Convert to our event format
        return events.map(event => {
            const eventDate = new Date(event.date);
            let timeObj = null;

            if (event.time) {
                const [hours, minutes] = event.time.split(':').map(Number);
                timeObj = { hours, minutes };
            }

            return {
                title: event.title,
                date: eventDate,
                time: timeObj,
                category: event.category || 'other',
                rawText: event.title
            };
        });

    } catch (parseError) {
        console.error('Error parsing AI response:', parseError, aiResponse);
        return [];
    }
}

function showProcessingModal(show, title = '', text = '') {
    const modal = document.getElementById('processingModal');
    modal.style.display = show ? 'flex' : 'none';
    if (show) {
        document.getElementById('processingTitle').textContent = title;
        document.getElementById('processingText').textContent = text;
    }
}

function displayEvents(events) {
    const eventsList = document.getElementById('eventsList');

    if (events.length === 0) {
        eventsList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📅</div>
                <div class="empty-text">No events yet.<br>Upload an image to get started!</div>
            </div>
        `;
        return;
    }

    // Sort events by date
    events.sort((a, b) => a.date - b.date);

    eventsList.innerHTML = events.map((event, index) => {
        const dateStr = event.date.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric'
        });

        const timeStr = event.time
            ? `${event.time.hours % 12 || 12}:${event.time.minutes.toString().padStart(2, '0')} ${event.time.hours >= 12 ? 'PM' : 'AM'}`
            : 'All day';

        // Category emoji mapping
        const categoryEmojis = {
            work: '💼',
            personal: '🏠',
            school: '📚',
            health: '⚕️',
            social: '👥',
            meeting: '📞',
            appointment: '📅',
            task: '✅',
            other: '📌'
        };

        const categoryEmoji = categoryEmojis[event.category] || '📌';

        return `
            <div class="event-item">
                <div class="event-date">${dateStr}</div>
                <div class="event-title">${categoryEmoji} ${event.title}</div>
                <div class="event-time">${timeStr} • ${event.category}</div>
            </div>
        `;
    }).join('');

    // Update upload zone to show sync button
    const uploadZone = document.querySelector('.upload-zone');
    uploadZone.innerHTML = `
        <svg class="upload-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="64" height="64" rx="12" fill="#f8fbfd"/>
            <path d="M32 16V32M32 32L38 26M32 32L26 26" stroke="#2B8AB8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M20 32V44C20 46.2091 21.7909 48 24 48H40C42.2091 48 44 46.2091 44 44V32" stroke="#2B8AB8" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <div class="upload-title">Add to Google Calendar</div>
        <div class="upload-subtitle">${events.length} event(s) ready to sync</div>
    `;
    uploadZone.onclick = () => initGoogleCalendar();
}
