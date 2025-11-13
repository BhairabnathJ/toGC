// Main application initialization and global state

// Global state
window.extractedEvents = [];

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Generate initial calendar
    generateCalendar();

    console.log('Smart Calendar App initialized');
});
