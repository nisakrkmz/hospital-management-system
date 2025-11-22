const fs = require('fs');
const path = require('path');
const axios = require('axios');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
require('dotenv').config();

ffmpeg.setFfmpegPath(ffmpegPath);

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || 'sk_f165f759d185d1edff2d7d7494bb7d1d494a789438d057ba';
const VOICE_ID = '21m00Tcm4TlvDq8ikWAM'; // Rachel

const eventsFile = path.join(__dirname, '../cypress/results/events.json');
const videoFile = path.join(__dirname, '../cypress/videos/crud_flow.cy.js.mp4');
const outputDir = path.join(__dirname, '../media_output');
const audioDir = path.join(outputDir, 'audio_chunks');

if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);
if (!fs.existsSync(audioDir)) fs.mkdirSync(audioDir);

async function generateAudio(text, index) {
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`;
    const headers = {
        'Accept': 'audio/mpeg',
        'xi-api-key': ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
    };
    const data = {
        text: text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: { stability: 0.5, similarity_boost: 0.5 }
    };

    try {
        const response = await axios.post(url, data, { headers, responseType: 'arraybuffer' });
        const audioPath = path.join(audioDir, `event_${index}.mp3`);
        fs.writeFileSync(audioPath, response.data);
        return audioPath;
    } catch (error) {
        console.error(`Error generating audio for "${text}":`, error.message);
        return null;
    }
}

function generateSubtitles(events) {
    let srtContent = '';
    events.forEach((event, index) => {
        const start = new Date(event.timestamp * 1000).toISOString().substr(11, 12).replace('.', ',');
        const end = new Date((event.timestamp + 2) * 1000).toISOString().substr(11, 12).replace('.', ','); // Assume 2s duration
        srtContent += `${index + 1}\n${start} --> ${end}\n${event.text}\n\n`;
    });
    const srtPath = path.join(outputDir, 'subtitles.srt');
    fs.writeFileSync(srtPath, srtContent);
    return srtPath;
}

async function processMedia() {
    if (!fs.existsSync(eventsFile)) {
        console.error("Events file not found:", eventsFile);
        return;
    }

    const events = JSON.parse(fs.readFileSync(eventsFile));
    const srtPath = generateSubtitles(events);

    // Generate Audio for each event
    const audioFiles = [];
    for (let i = 0; i < events.length; i++) {
        const audioPath = await generateAudio(events[i].text, i);
        if (audioPath) {
            audioFiles.push({ path: audioPath, start: events[i].timestamp });
        }
    }

    // Create complex filter for mixing audio
    let filterComplex = '';
    // Use relative path for subtitles to avoid Windows drive letter escaping issues
    const relativeSrtPath = path.relative(process.cwd(), srtPath).replace(/\\/g, '/');

    let outputOptions = [
        '-map 0:v', // Use video from first input
        `-vf subtitles='${relativeSrtPath}'` // Burn subtitles
    ];

    if (audioFiles.length > 0) {
        audioFiles.forEach((file, index) => {
            const delay = Math.round(file.start * 1000); // ms
            filterComplex += `[${index + 1}:a]adelay=${delay}|${delay}[a${index}];`;
        });

        for (let i = 0; i < audioFiles.length; i++) {
            filterComplex += `[a${i}]`;
        }
        filterComplex += `amix=inputs=${audioFiles.length}[mixed_audio];`;

        // Add effects (Compressor, EQ, Reverb)
        filterComplex += `[mixed_audio]compand=attacks=0:points=-80/-900|-45/-15|-27/-9|0/-7|20/-7:gain=5,equalizer=f=1000:t=h:w=200:g=-2,aecho=0.8:0.9:1000:0.3[final_audio]`;

        outputOptions.push('-map [final_audio]');
    } else {
        console.warn('No audio files generated. Proceeding with video and subtitles only.');
    }

    const command = ffmpeg(videoFile);

    audioFiles.forEach(file => {
        command.input(file.path);
    });

    if (filterComplex) {
        command.complexFilter(filterComplex);
    }

    command
        .outputOptions(outputOptions)
        .on('start', (commandLine) => {
            console.log('Spawned Ffmpeg with command: ' + commandLine);
        })
        .save(path.join(outputDir, 'final_output.mp4'))
        .on('end', () => {
            console.log('Processing finished successfully');
        })
        .on('error', (err) => {
            console.error('Error processing media:', err);
        });
}

processMedia();
