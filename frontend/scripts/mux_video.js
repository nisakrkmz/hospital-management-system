const fs = require('fs');
const path = require('path');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');

ffmpeg.setFfmpegPath(ffmpegPath);

const eventsFile = path.join(__dirname, '../cypress/results/events.json');
const videoFile = path.join(__dirname, '../cypress/videos/demo.cy.js.mp4');
const outputDir = path.join(__dirname, '../media_output');
const audioDir = path.join(outputDir, 'audio_chunks');


async function muxVideo() {
    if (!fs.existsSync(eventsFile)) {
        console.error("Events file not found:", eventsFile);
        return;
    }

    const events = JSON.parse(fs.readFileSync(eventsFile));
    const srtPath = generateSubtitles(events);

    // Map events to audio files
    const audioFiles = [];
    events.forEach((event, index) => {
        const audioPath = path.join(audioDir, `event_${index}.mp3`);
        if (fs.existsSync(audioPath)) {
            audioFiles.push({ path: audioPath, start: event.timestamp });
        }
    });

    if (audioFiles.length === 0) {
        console.warn("No audio files found. Generating video without audio.");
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

        // Add VST-like effects (Compressor, EQ, Reverb)
        // compand: Compressor
        // equalizer: EQ (boost presence at 1kHz)
        // aecho: Reverb
        filterComplex += `[mixed_audio]compand=attacks=0:points=-80/-900|-45/-15|-27/-9|0/-7|20/-7:gain=5,equalizer=f=1000:t=h:w=200:g=-2,aecho=0.8:0.9:1000:0.3[final_audio]`;

        outputOptions.push('-map [final_audio]');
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
        .save(path.join(outputDir, 'final_demo.mp4'))
        .on('end', () => {
            console.log('Processing finished successfully. Output: media_output/final_demo.mp4');
        })
        .on('error', (err) => {
            console.error('Error processing media:', err);
        });
}

muxVideo();
