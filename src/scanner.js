const fs = require('fs').promises;
const path = require('path');
const musicMetadata = require('music-metadata');

const VIDEO_EXTS = ['.mp4', '.webm', '.mkv', '.ogg'];
const AUDIO_EXTS = ['.mp3', '.wav', '.flac', '.m4a'];

async function scanDirectory(dirPath) {
    let results = {
        videos: [],
        audio: []
    };

    async function walk(currentPath) {
        const files = await fs.readdir(currentPath, { withFileTypes: true });

        for (const file of files) {
            const res = path.resolve(currentPath, file.name);
            if (file.isDirectory()) {
                await walk(res);
            } else {
                const ext = path.extname(file.name).toLowerCase();
                
                if (VIDEO_EXTS.includes(ext)) {
                    const parsed = parseTitle(file.name);
                    results.videos.push({
                        name: parsed.title,
                        fileYear: parsed.year,
                        path: res,
                        ext: ext,
                        type: 'video'
                    });
                } else if (AUDIO_EXTS.includes(ext)) {
                    try {
                        const metadata = await musicMetadata.parseFile(res);
                        results.audio.push({
                            name: metadata.common.title || cleanTitle(file.name),
                            artist: metadata.common.artist || 'Unknown Artist',
                            album: metadata.common.album || 'Unknown Album',
                            path: res,
                            ext: ext,
                            type: 'audio',
                            duration: metadata.format.duration
                        });
                    } catch (err) {
                        results.audio.push({
                            name: cleanTitle(file.name),
                            artist: 'Unknown Artist',
                            path: res,
                            ext: ext,
                            type: 'audio'
                        });
                    }
                }
            }
        }
    }

    try {
        await walk(dirPath);
        return results;
    } catch (error) {
        console.error("Scan Error:", error);
        return results;
    }
}

// Words that reliably mark the end of the real title in release-style filenames.
// Kept deliberately conservative: ambiguous words such as "Internal", "Limited",
// "Multi" or "Proper" are NOT here, because they can be genuine title words.
const TAG_RE = /\b(2160p|1080p|1080i|720p|576p|480p|4k|uhd|bluray|blu-ray|bdrip|brrip|hdtv|hdcam|dvdrip|dvdscr|hdrip|webrip|web-dl|webdl|x264|x265|h264|h265|hevc|avc|xvid|divx|aac|ac3|dts|hdr|remux|extended|theatrical|remastered|unrated|directors?.cut|repack|truefrench)\b/i;

// Returns { title, year } where year is a string like "1990" or null.
function parseTitle(filename) {
    let s = filename
        .replace(/\.[^/.]+$/, '')            // remove extension
        .replace(/\[[^\]]*\]/g, ' ')          // drop [YTS.MX], [1080p] etc.
        .replace(/[._]+/g, ' ')                // dots/underscores -> spaces
        .replace(/\s+-\s+/g, ' ')              // " - " separators -> space (keeps Spider-Man)
        .replace(/[()]/g, ' ')                 // unwrap (2019)
        .replace(/\s+/g, ' ')
        .trim();

    const maxYear = new Date().getFullYear() + 1;
    let year = null;
    let title = s;

    // Use the LAST plausible year that has title text in front of it, so
    // "1917 (2019)" -> title "1917", year 2019, and a movie that is only a
    // year ("2012 1080p") keeps its name instead of becoming empty.
    const re = /\b(19\d{2}|20\d{2})\b/g;
    let m, cut = -1;
    while ((m = re.exec(s)) !== null) {
        const y = parseInt(m[1], 10);
        if (y <= maxYear && s.slice(0, m.index).trim().length > 0) {
            year = m[1];
            cut = m.index;
        }
    }
    if (cut > -1) title = s.slice(0, cut);

    // Cut at the first release tag, but never at the very start of the name.
    const t = TAG_RE.exec(title);
    if (t && t.index > 0) title = title.slice(0, t.index);

    title = title.replace(/\s+/g, ' ').replace(/[\s\-:]+$/, '').trim();
    if (!title) title = s || filename;   // never return an empty title
    return { title, year };
}

function cleanTitle(filename) {
    return parseTitle(filename).title;
}

module.exports = { scanDirectory, parseTitle, cleanTitle };