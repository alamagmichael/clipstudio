# Clip Studio 🎬

A clean, browser-based YouTube video trimmer. Paste any YouTube link, set your start and end times using the interactive timeline, preview the clip, then get a ready-to-run download command.

## Features

- 🎥 Embedded YouTube player
- ✂️ Drag-and-drop timeline to set clip range
- ⏱️ Precise time input (hours : minutes : seconds)
- ▶️ Preview your clip before downloading
- 📋 One-click copy of the `yt-dlp` download command
- 🌙 Dark mode support
- 📱 Responsive layout

## Usage

1. Open `index.html` in your browser (or visit the hosted GitHub Pages URL)
2. Paste a YouTube URL and click **Load**
3. Drag the timeline handles or type exact times to set your clip range
4. Click **Preview clip** to watch just that portion
5. Click **Get download command** and copy the `yt-dlp` command
6. Run the command in your terminal

## Downloading clips

Because browsers can't directly download YouTube videos, Clip Studio generates a terminal command using [yt-dlp](https://github.com/yt-dlp/yt-dlp).

### Install dependencies

**yt-dlp:**
```bash
# macOS
brew install yt-dlp

# Windows / Linux
pip install yt-dlp
```

**ffmpeg** (required for trimming):
```bash
# macOS
brew install ffmpeg

# Ubuntu / Debian
sudo apt install ffmpeg

# Windows — download from https://ffmpeg.org/download.html
```

### Example commands generated

```bash
# Audio only (MP3)
yt-dlp -x --audio-format mp3 \
  --postprocessor-args "ffmpeg:-ss 00:01:30 -t 00:00:45" \
  "https://www.youtube.com/watch?v=..."

# Video + audio (MP4)
yt-dlp --merge-output-format mp4 \
  --postprocessor-args "ffmpeg:-ss 00:01:30 -t 00:00:45" \
  "https://www.youtube.com/watch?v=..."
```

## Hosting on GitHub Pages

1. Push this repo to GitHub
2. Go to **Settings → Pages**
3. Set source to **Deploy from a branch → main → / (root)**
4. Your site will be live at `https://<your-username>.github.io/<repo-name>/`

## Project structure

```
clip-studio/
├── index.html   # App markup
├── style.css    # Styles (dark mode included)
├── app.js       # All logic — player, timeline, download command
└── README.md
```

## License

MIT
