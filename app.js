/* ── State ── */
let player = null;
let videoDuration = 300;
let videoId = '';
let startSec = 0;
let endSec = 30;
let dragging = null;
let ytReady = false;
let pendingPlay = false;
let previewInterval = null;

/* ── YouTube URL parsing ── */
function extractVideoId(url) {
  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /embed\/([a-zA-Z0-9_-]{11})/,
    /shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

/* ── Time formatting ── */
function fmtTime(s) {
  s = Math.round(Math.max(0, s));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function secsToHMS(s) {
  s = Math.round(Math.max(0, s));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/* ── Field <-> seconds conversion ── */
function secsToFields(sec, prefix) {
  sec = Math.round(Math.max(0, sec));
  document.getElementById(prefix + 'h').value = Math.floor(sec / 3600);
  document.getElementById(prefix + 'm').value = Math.floor((sec % 3600) / 60);
  document.getElementById(prefix + 's').value = sec % 60;
}

function fieldsToSecs(prefix) {
  const h = parseInt(document.getElementById(prefix + 'h').value) || 0;
  const m = parseInt(document.getElementById(prefix + 'm').value) || 0;
  const s = parseInt(document.getElementById(prefix + 's').value) || 0;
  return h * 3600 + m * 60 + s;
}

/* ── UI update ── */
function updateUI() {
  const pct = v => Math.max(0, Math.min(100, (v / videoDuration) * 100));
  const sp = pct(startSec);
  const ep = pct(endSec);

  document.getElementById('tlStart').style.left = sp + '%';
  document.getElementById('tlEnd').style.left = ep + '%';
  document.getElementById('tlRange').style.left = sp + '%';
  document.getElementById('tlRange').style.width = (ep - sp) + '%';
  document.getElementById('tlRangeBar').style.left = sp + '%';
  document.getElementById('tlRangeBar').style.width = (ep - sp) + '%';

  document.getElementById('tlL').textContent = fmtTime(0);
  document.getElementById('tlR').textContent = fmtTime(videoDuration);

  const dur = Math.max(0, endSec - startSec);
  document.getElementById('durationTxt').textContent = `Clip: ${fmtTime(dur)}`;

  secsToFields(startSec, 's');
  secsToFields(endSec, 'e');
}

/* ── Time field input handler ── */
function onTimeInput() {
  startSec = Math.max(0, Math.min(fieldsToSecs('s'), videoDuration - 1));
  endSec = Math.max(startSec + 1, Math.min(fieldsToSecs('e'), videoDuration));
  updateUI();
}

/* ── Load video ── */
function loadVideo() {
  const url = document.getElementById('urlInput').value.trim();
  const err = document.getElementById('errMsg');
  err.classList.remove('visible');

  const id = extractVideoId(url);
  if (!id) {
    err.classList.add('visible');
    return;
  }

  videoId = id;
  document.getElementById('placeholder').style.display = 'none';
  document.getElementById('playerWrapper').classList.add('visible');
  document.getElementById('controlsCard').classList.add('visible');
  document.getElementById('downloadBox').classList.remove('visible');
  document.getElementById('loadBtn').disabled = true;

  if (window.YT && ytReady) {
    createPlayer();
  } else {
    pendingPlay = true;
    if (!document.getElementById('yt-api-script')) {
      const s = document.createElement('script');
      s.id = 'yt-api-script';
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    }
  }
}

/* ── YouTube IFrame API ready callback ── */
window.onYouTubeIframeAPIReady = function () {
  ytReady = true;
  if (pendingPlay) {
    pendingPlay = false;
    createPlayer();
  }
};

/* ── Create/replace player ── */
function createPlayer() {
  document.getElementById('ytPlayer').innerHTML = '';
  player = new YT.Player('ytPlayer', {
    videoId: videoId,
    playerVars: { autoplay: 0, rel: 0, modestbranding: 1 },
    events: {
      onReady: e => {
        document.getElementById('loadBtn').disabled = false;
        videoDuration = Math.round(e.target.getDuration()) || 300;
        startSec = 0;
        endSec = Math.min(30, videoDuration);
        updateUI();
      },
    },
  });
}

/* ── Preview clip ── */
function previewClip() {
  if (!player || typeof player.seekTo !== 'function') return;

  clearInterval(previewInterval);
  player.seekTo(startSec, true);
  player.playVideo();

  previewInterval = setInterval(() => {
    if (!player) { clearInterval(previewInterval); return; }
    const cur = player.getCurrentTime();
    if (cur >= endSec) {
      player.pauseVideo();
      clearInterval(previewInterval);
    }
  }, 500);
}

/* ── Show download command ── */
function showDownload() {
  const url = document.getElementById('urlInput').value.trim();
  const durSec = Math.max(1, endSec - startSec);

  const cmd =
    `# Audio only (MP3)\nyt-dlp -x --audio-format mp3 \\\n  --postprocessor-args "ffmpeg:-ss ${secsToHMS(startSec)} -t ${secsToHMS(durSec)}" \\\n  "${url}"\n\n# Video + audio (MP4)\nyt-dlp --merge-output-format mp4 \\\n  --postprocessor-args "ffmpeg:-ss ${secsToHMS(startSec)} -t ${secsToHMS(durSec)}" \\\n  "${url}"`;

  document.getElementById('dlCmd').textContent = cmd;
  document.getElementById('downloadBox').classList.add('visible');

  const btn = document.getElementById('copyBtn');
  btn.classList.remove('copied');
  btn.innerHTML = '<i class="ti ti-copy" aria-hidden="true"></i> Copy command';
}

/* ── Copy command ── */
function copyCmd() {
  const text = document.getElementById('dlCmd').textContent;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById('copyBtn');
    btn.classList.add('copied');
    btn.innerHTML = '<i class="ti ti-check" aria-hidden="true"></i> Copied!';
    setTimeout(() => {
      btn.classList.remove('copied');
      btn.innerHTML = '<i class="ti ti-copy" aria-hidden="true"></i> Copy command';
    }, 2500);
  });
}

/* ── Timeline drag ── */
function handleDrag(e, which) {
  e.preventDefault();
  e.stopPropagation();
  dragging = which;

  document.addEventListener('mousemove', onDrag);
  document.addEventListener('mouseup', stopDrag);

  // Touch support
  document.addEventListener('touchmove', onDragTouch, { passive: false });
  document.addEventListener('touchend', stopDrag);
}

function getRatioFromX(clientX) {
  const rect = document.getElementById('timeline').getBoundingClientRect();
  return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
}

function applyDragRatio(ratio) {
  const val = ratio * videoDuration;
  if (dragging === 'start') {
    startSec = Math.max(0, Math.min(val, endSec - 1));
  } else {
    endSec = Math.max(startSec + 1, Math.min(val, videoDuration));
  }
  updateUI();
}

function onDrag(e) {
  if (!dragging) return;
  applyDragRatio(getRatioFromX(e.clientX));
}

function onDragTouch(e) {
  if (!dragging) return;
  e.preventDefault();
  applyDragRatio(getRatioFromX(e.touches[0].clientX));
}

function stopDrag() {
  dragging = null;
  document.removeEventListener('mousemove', onDrag);
  document.removeEventListener('mouseup', stopDrag);
  document.removeEventListener('touchmove', onDragTouch);
  document.removeEventListener('touchend', stopDrag);
}

function tlMouseDown(e) {
  if (e.target.classList.contains('tl-handle')) return;
  const ratio = getRatioFromX(e.clientX);
  const val = ratio * videoDuration;
  const ds = Math.abs(val - startSec);
  const de = Math.abs(val - endSec);
  if (ds <= de) {
    startSec = Math.max(0, Math.min(val, endSec - 1));
  } else {
    endSec = Math.max(startSec + 1, Math.min(val, videoDuration));
  }
  updateUI();
}

/* ── Keyboard shortcut: Enter to load ── */
document.getElementById('urlInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') loadVideo();
});
