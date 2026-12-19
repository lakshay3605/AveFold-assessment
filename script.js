// Interactive profile controls: theme, accent, view mode, accessibility-friendly actions.
const root = document.documentElement;
const body = document.body;
const accents = { pink: ['#ff3cac', '#784bff'], purple: ['#9b6dff', '#5c39e8'], blue: ['#399bff', '#5f5cff'], green: ['#35c98b', '#2b9cff'] };
const email = 'lakshaymahajan3605@gmail.com';

function applyAccent(name) {
  const [primary, secondary] = accents[name];
  root.style.setProperty('--accent', primary);
  root.style.setProperty('--accent2', secondary);
  document.querySelectorAll('.swatch').forEach(button => button.classList.toggle('active', button.dataset.accent === name));
}
document.querySelectorAll('.swatch').forEach(button => button.addEventListener('click', () => applyAccent(button.dataset.accent)));

document.getElementById('themeToggle').addEventListener('click', () => {
  body.classList.toggle('light');
  const isLight = body.classList.contains('light');
  document.getElementById('themeToggle').setAttribute('aria-label', `Switch to ${isLight ? 'dark' : 'light'} theme`);
});

function setView(compact) {
  body.classList.toggle('compact', compact);
  document.getElementById('compactBtn').classList.toggle('selected', compact);
  document.getElementById('expandedBtn').classList.toggle('selected', !compact);
  document.getElementById('compactBtn').setAttribute('aria-pressed', compact);
  document.getElementById('expandedBtn').setAttribute('aria-pressed', !compact);
}
document.getElementById('compactBtn').addEventListener('click', () => setView(true));
document.getElementById('expandedBtn').addEventListener('click', () => setView(false));

document.getElementById('copyEmail').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(email); } catch { const input = document.createElement('textarea'); input.value = email; document.body.append(input); input.select(); document.execCommand('copy'); input.remove(); }
  const notice = document.querySelector('.copied'); notice.classList.add('show'); setTimeout(() => notice.classList.remove('show'), 1600);
});

const speechButton = document.getElementById('speechBtn');
const speechProgress = document.getElementById('speechProgress');
const elapsedTime = document.getElementById('elapsedTime');
const durationTime = document.getElementById('durationTime');
const introAudio = document.getElementById('introAudio');
const estimatedSeconds = 27;
let speechTimer;
let startedAt = 0;
let elapsedSeconds = 0;

function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return `00:${String(whole).padStart(2, '0')}`;
}

function drawSpeechProgress() {
  const current = Math.min(elapsedSeconds, estimatedSeconds);
  speechProgress.value = current;
  elapsedTime.value = formatTime(current);
  durationTime.value = formatTime(estimatedSeconds);
}

function stopProgress(reset = true) {
  window.clearInterval(speechTimer);
  speechTimer = undefined;
  if (reset) elapsedSeconds = 0;
  drawSpeechProgress();
}

function startProgress() {
  startedAt = Date.now() - elapsedSeconds * 1000;
  window.clearInterval(speechTimer);
  speechTimer = window.setInterval(() => {
    elapsedSeconds = (Date.now() - startedAt) / 1000;
    drawSpeechProgress();
  }, 250);
}

function setPlaying(playing) {
  speechButton.textContent = playing ? '❚❚' : '▶';
  speechButton.classList.toggle('playing', playing);
}

// Prefer the supplied recording: it provides accurate duration, progress, pause, and seeking.
introAudio.addEventListener('loadedmetadata', () => {
  if (!Number.isFinite(introAudio.duration)) return;
  speechProgress.max = introAudio.duration;
  durationTime.value = formatTime(introAudio.duration);
  speechProgress.disabled = false;
});
introAudio.addEventListener('timeupdate', () => {
  speechProgress.value = introAudio.currentTime;
  elapsedTime.value = formatTime(introAudio.currentTime);
});
introAudio.addEventListener('play', () => setPlaying(true));
introAudio.addEventListener('pause', () => setPlaying(false));
introAudio.addEventListener('ended', () => {
  introAudio.currentTime = 0;
  speechProgress.value = 0;
  elapsedTime.value = '00:00';
  setPlaying(false);
});
speechProgress.addEventListener('input', () => {
  if (!speechProgress.disabled && Number.isFinite(introAudio.duration)) introAudio.currentTime = Number(speechProgress.value);
});

// SpeechSynthesis is retained only as a fallback if the local audio cannot load.
drawSpeechProgress();
speechButton.addEventListener('click', () => {
  if (introAudio.readyState >= 2) {
    if (introAudio.paused) introAudio.play().catch(() => {}); else introAudio.pause();
    return;
  }
  if (!('speechSynthesis' in window)) return;
  if (speechSynthesis.paused) {
    speechSynthesis.resume(); startProgress(); setPlaying(true); return;
  }
  if (speechSynthesis.speaking) {
    speechSynthesis.pause(); window.clearInterval(speechTimer); setPlaying(false); return;
  }
  const utterance = new SpeechSynthesisUtterance("I'm Lakshay, a passionate B.Tech student with interests in Web Development, AI Development, and building startups. I enjoy exploring new technologies, turning ideas into reality, and leading and managing teams to build innovative solutions.");
  utterance.onend = () => { stopProgress(); setPlaying(false); };
  utterance.onerror = () => { stopProgress(); setPlaying(false); };
  speechSynthesis.speak(utterance); startProgress(); setPlaying(true);
});
