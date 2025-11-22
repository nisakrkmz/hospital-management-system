const fs = require('fs');
const path = require('path');
const axios = require('axios');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
require('dotenv').config();

ffmpeg.setFfmpegPath(ffmpegPath);

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || 'sk_f165f759d185d1edff2d7d7494bb7d1d494a789438d057ba';
const VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'krLzmW3By9JzaVy294Ux';

const eventsFile = path.join(__dirname, '../cypress/results/events.json');
const videoFile = process.env.CYPRESS_VIDEO_FILE || path.join(__dirname, '../cypress/videos/frontend_endurance.cy.js.mp4');
const outputDir = path.join(__dirname, '../media_output');
const audioDir = path.join(outputDir, 'audio_chunks');
const outputVideo = process.env.OUTPUT_VIDEO || path.join(outputDir, 'narrated_frontend_endurance.mp4');
const subtitlesPath = path.join(outputDir, 'subtitles.srt');

if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
if (!fs.existsSync(audioDir)) fs.mkdirSync(audioDir, { recursive: true });

const MIN_GAP_SECONDS = Number(process.env.MIN_GAP_SECONDS || 1.0); // Breathing room between clips
const SUB_PADDING_SECONDS = Number(process.env.SUB_PADDING_SECONDS || 0.25); // Subtitle linger
const SPEECH_STRETCH = Number(process.env.SPEECH_STRETCH || 2.0); // Slow perceived pace by stretching duration
const TAIL_SILENCE_SECONDS = Number(process.env.TAIL_SILENCE_SECONDS || 1.2); // Extra wait after each clip

async function generateAudioStream(text, index) {
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/stream`;
    const headers = {
        'Accept': 'audio/mpeg',
        'xi-api-key': ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
    };
    const data = {
        text: text,
        model_id: 'eleven_multilingual_v2',
        voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.0,
            use_speaker_boost: true
        },
        language_code: 'tr'
    };

    try {
        const response = await axios.post(url, data, { headers, responseType: 'stream' });
        const audioPath = path.join(audioDir, `event_${index}.mp3`);
        const writer = fs.createWriteStream(audioPath);

        response.data.pipe(writer);

        return new Promise((resolve, reject) => {
            writer.on('finish', () => resolve(audioPath));
            writer.on('error', reject);
        });
    } catch (error) {
        console.error(`Error generating audio for "${text}":`, error.message);
        return null;
    }
}

function ffprobeDuration(filePath) {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(filePath, (err, metadata) => {
            if (err) {
                return reject(err);
            }
            const duration = metadata?.format?.duration || 0;
            resolve(duration);
        });
    });
}

function formatSrtTime(seconds) {
    const ms = Math.max(0, Math.round(seconds * 1000));
    const date = new Date(ms);
    const hh = String(date.getUTCHours()).padStart(2, '0');
    const mm = String(date.getUTCMinutes()).padStart(2, '0');
    const ss = String(date.getUTCSeconds()).padStart(2, '0');
    const mmm = String(date.getUTCMilliseconds()).padStart(3, '0');
    return `${hh}:${mm}:${ss},${mmm}`;
}

function writeSubtitles(timeline) {
    const body = timeline.map((item, idx) => {
        const start = formatSrtTime(item.start);
        const end = formatSrtTime(item.end + SUB_PADDING_SECONDS);
        return `${idx + 1}\n${start} --> ${end}\n${item.text}\n`;
    }).join('\n');

    fs.writeFileSync(subtitlesPath, body);
    return subtitlesPath;
}

function buildTimeline(events, audioMeta) {
    if (!events.length) return [];
    const baseTs = Math.min(...events.map(e => e.timestamp ?? 0));
    let lastEnd = 0;

    return events.map((event, idx) => {
        const nominalStart = Math.max(0, (event.timestamp ?? (idx * 3)) - baseTs);
        const rawDuration = audioMeta[idx]?.duration || 1.5;
        const duration = rawDuration * SPEECH_STRETCH + TAIL_SILENCE_SECONDS;
        const start = Math.max(nominalStart, lastEnd + MIN_GAP_SECONDS);
        const end = start + duration;
        lastEnd = end;

        return {
            ...event,
            audioPath: audioMeta[idx]?.path,
            start,
            end,
            duration,
        };
    });
}

async function muxVideo(timeline, srtPath) {
    if (!fs.existsSync(videoFile)) {
        console.error("Video file not found:", videoFile);
        return;
    }

    return new Promise((resolve, reject) => {
        const command = ffmpeg(videoFile);
        const relativeSrtPath = path.relative(process.cwd(), srtPath).replace(/\\/g, '/');

        timeline.forEach(item => {
            command.input(item.audioPath);
        });

        let filterComplex = '';

        timeline.forEach((item, index) => {
            const delay = Math.round(item.start * 1000);
            filterComplex += `[${index + 1}:a]adelay=${delay}|${delay}[a${index}];`;
        });

        filterComplex += timeline.map((_, index) => `[a${index}]`).join('') + `amix=inputs=${timeline.length}:normalize=0[mixed_audio];`;
        filterComplex += `[mixed_audio]loudnorm=I=-17:LRA=11:tp=-2,apad[final_audio]`;

        command
            .complexFilter(filterComplex)
            .outputOptions([
                '-map 0:v',
                `-vf subtitles='${relativeSrtPath}'`,
                '-map [final_audio]',
                '-c:v libx264',
                '-preset veryfast',
                '-crf 21',
                '-c:a aac',
                '-shortest',
                '-movflags +faststart'
            ])
            .on('start', (cmd) => console.log('Ffmpeg command:', cmd))
            .on('end', () => {
                console.log('Muxing finished successfully:', outputVideo);
                resolve();
            })
            .on('error', (err) => {
                console.error('Error processing media:', err);
                reject(err);
            })
            .save(outputVideo);
    });
}

async function processAudio() {
    if (!fs.existsSync(eventsFile)) {
        console.error("Events file not found:", eventsFile);
        return;
    }

    const events = JSON.parse(fs.readFileSync(eventsFile))
        .filter(event => event.text)
        .sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));

    if (!events.length) {
        console.error("Events file is empty or missing 'text' fields.");
        return;
    }

    console.log(`Found ${events.length} events. Starting audio generation...`);

    const audioMeta = [];
    for (let i = 0; i < events.length; i++) {
        const event = events[i];
        console.log(`Generating audio for event ${i}: "${event.text}"`);
        const audioPath = await generateAudioStream(event.text, i);
        if (!audioPath) continue;

        const duration = await ffprobeDuration(audioPath).catch(() => 0);
        audioMeta.push({ path: audioPath, duration });
    }

    if (!audioMeta.length) {
        console.error("No audio files were created.");
        return;
    }

    const timeline = buildTimeline(events.slice(0, audioMeta.length), audioMeta);
    const srtPath = writeSubtitles(timeline);
    console.log('Subtitles generated at:', srtPath);

    await muxVideo(timeline, srtPath);
}

processAudio();
