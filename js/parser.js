// Text parsing for dates, times, and events

function parseEventsFromText(text) {
    const events = [];
    const lines = text.split('\n').filter(line => line.trim().length > 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    for (let line of lines) {
        const event = {
            title: '',
            date: null,
            time: null,
            rawText: line
        };

        // Check for date keywords
        let dateFound = false;

        if (/\btoday\b/i.test(line)) {
            event.date = new Date(today);
            dateFound = true;
        } else if (/\btomorrow\b/i.test(line)) {
            event.date = new Date(tomorrow);
            dateFound = true;
        }

        // Check for specific dates (MM/DD, DD/MM, Month DD, etc.)
        const datePatterns = [
            /(\d{1,2})\/(\d{1,2})/,  // MM/DD or DD/MM
            /(\d{1,2})-(\d{1,2})/,   // MM-DD or DD-MM
            /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})/i,  // Month DD
            /(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i   // DD Month
        ];

        for (let pattern of datePatterns) {
            const match = line.match(pattern);
            if (match) {
                event.date = parseDateFromMatch(match, today);
                dateFound = true;
                break;
            }
        }

        // Check for time
        const timePattern = /(\d{1,2}):?(\d{2})?\s*(am|pm|AM|PM)?/;
        const timeMatch = line.match(timePattern);
        if (timeMatch) {
            event.time = parseTime(timeMatch);
        }

        // Extract title (remove date/time keywords)
        event.title = line
            .replace(/\b(today|tomorrow)\b/gi, '')
            .replace(/(\d{1,2})[:/](\d{2})\s*(am|pm)?/gi, '')
            .replace(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}/gi, '')
            .replace(/\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/gi, '')
            .replace(/at\s*$|on\s*$/gi, '')
            .replace(/[:\-,]+$/, '')
            .trim();

        // Only add if we have both a date and a meaningful title
        // Made less strict - just need a date and any title
        if (dateFound && event.title.length > 0) {
            events.push(event);
        } else if (event.title.length > 5) {
            // If no explicit date found but has substantial text, assume it's for today
            event.date = new Date(today);
            events.push(event);
        }
    }

    // If no events found with strict parsing, try a more lenient approach
    if (events.length === 0) {
        // Look for any lines that might be tasks/events
        for (let line of lines) {
            if (line.length > 5 && !line.match(/^[^a-zA-Z]+$/)) {
                events.push({
                    title: line.trim(),
                    date: new Date(today),
                    time: null,
                    rawText: line
                });
            }
        }
    }

    return events;
}

function parseDateFromMatch(match, referenceDate) {
    const date = new Date(referenceDate);

    // Handle Month DD format
    if (isNaN(match[1]) && !isNaN(match[2])) {
        const monthMap = {jan:0, feb:1, mar:2, apr:3, may:4, jun:5, jul:6, aug:7, sep:8, oct:9, nov:10, dec:11};
        const month = monthMap[match[1].toLowerCase().substring(0, 3)];
        date.setMonth(month);
        date.setDate(parseInt(match[2]));
    }
    // Handle DD Month format
    else if (!isNaN(match[1]) && isNaN(match[2])) {
        const monthMap = {jan:0, feb:1, mar:2, apr:3, may:4, jun:5, jul:6, aug:7, sep:8, oct:9, nov:10, dec:11};
        const month = monthMap[match[2].toLowerCase().substring(0, 3)];
        date.setMonth(month);
        date.setDate(parseInt(match[1]));
    }
    // Handle MM/DD or MM-DD format (assume US format)
    else {
        const month = parseInt(match[1]) - 1;
        const day = parseInt(match[2]);
        date.setMonth(month);
        date.setDate(day);
    }

    return date;
}

function parseTime(match) {
    let hours = parseInt(match[1]);
    const minutes = match[2] ? parseInt(match[2]) : 0;
    const period = match[3] ? match[3].toLowerCase() : null;

    if (period === 'pm' && hours !== 12) {
        hours += 12;
    } else if (period === 'am' && hours === 12) {
        hours = 0;
    }

    return { hours, minutes };
}
