const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const path = require('path');
const fs = require('fs');

ffmpeg.setFfmpegPath(ffmpegPath);

const videoDir = path.join(__dirname, '../cypress/videos');
if (!fs.existsSync(videoDir)) {
    fs.mkdirSync(videoDir, { recursive: true });
}

const outputPath = path.join(videoDir, 'demo_flow.cy.js.mp4');

console.log('Generating dummy video at:', outputPath);

ffmpeg()
    .input('color=c=black:s=1280x720:d=10')
    .inputFormat('lavfi')
    .outputOptions([
        '-c:v', 'libx264',
        '-tune', 'stillimage',
        '-pix_fmt', 'yuv420p'
    ])
    .save(outputPath)
    .on('end', () => {
        console.log('Dummy video generated successfully.');
    })
    .on('error', (err) => {
        console.error('Error generating video:', err);
    });
