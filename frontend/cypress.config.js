const { defineConfig } = require("cypress");
const fs = require('fs');
const path = require('path');

module.exports = defineConfig({
    e2e: {
        baseUrl: 'http://localhost:3000',
        video: true,
        videoCompression: false,
        defaultCommandTimeout: 10000, // Increase timeout for robustness
        setupNodeEvents(on, config) {
            on('task', {
                logEvent(event) {
                    const eventsDir = path.join(__dirname, 'cypress/results');
                    if (!fs.existsSync(eventsDir)) {
                        fs.mkdirSync(eventsDir, { recursive: true });
                    }
                    const eventsFile = path.join(eventsDir, 'events.json');
                    let events = [];
                    if (fs.existsSync(eventsFile)) {
                        try {
                            const fileContent = fs.readFileSync(eventsFile, 'utf8');
                            if (fileContent) {
                                events = JSON.parse(fileContent);
                            }
                        } catch (e) {
                            console.error("Error reading events file:", e);
                        }
                    }
                    events.push(event);
                    fs.writeFileSync(eventsFile, JSON.stringify(events, null, 2));
                    return null;
                },
                clearEvents() {
                    const eventsDir = path.join(__dirname, 'cypress/results');
                    if (!fs.existsSync(eventsDir)) {
                        fs.mkdirSync(eventsDir, { recursive: true });
                    }
                    const eventsFile = path.join(eventsDir, 'events.json');
                    fs.writeFileSync(eventsFile, '[]');
                    return null;
                }
            });
        },
    },
});
