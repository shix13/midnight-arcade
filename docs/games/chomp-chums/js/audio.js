/*
  Music, effects and ambience. The recordings live in assets/ as base64 inside .js files,
  because a page opened by double-click is not allowed to fetch audio files.
*/
(function () {
'use strict';
const CC = window.CC;
const packed = new Map();    // name -> takes still encoded
const ready = new Map();     // take -> decoded buffer
const songs = new Map();     // the last few tracks, decoded
const waiting = new Map();
let ac = null, fxBus = null, musicBus = null, ambBus = null, duck = null, tone = null;
let wanted = null, playing = null, wantedAmb = null, playingAmb = null, tension = 0;

const bytes = b64 => {
  const s = atob(b64), out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out.buffer;
};
function decode(take) {
  if (ready.has(take)) return Promise.resolve(ready.get(take));
  if (take.job) return take.job;
  take.job = new Promise((res, rej) => ac.decodeAudioData(bytes(take.data), res, rej))
    .then(buf => { ready.set(take, buf); take.job = null; return buf; }, () => { take.job = null; return null; });
  return take.job;
}
CC.sound = {
  bank(all) { // arrives after the first paint
    for (const [name, takes] of Object.entries(all)) packed.set(name, takes);
    if (ac) { warmUp(); if (wantedAmb) startAmb(wantedAmb); }
  },
  load(name, track) { const f = waiting.get(name); waiting.delete(name); if (f) f(track); },
};

function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (e) { ac = null; return; }
    const squash = ac.createDynamicsCompressor();
    squash.threshold.value = -10; squash.ratio.value = 5; squash.attack.value = .004; squash.release.value = .25;
    // a hard ceiling: the compressor alone lets sudden bites through above full scale
    const half = ac.createGain(), ceiling = ac.createWaveShaper(), curve = new Float32Array(4097);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / 2048 - 1) * 2, a = Math.abs(x);
      curve[i] = Math.sign(x) * (a < .75 ? a : .75 + .2 * Math.tanh((a - .75) / .2));
    }
    half.gain.value = .5; ceiling.curve = curve;
    squash.connect(half).connect(ceiling).connect(ac.destination);
    fxBus = ac.createGain(); musicBus = ac.createGain(); ambBus = ac.createGain(); duck = ac.createGain(); tone = ac.createBiquadFilter();
    tone.type = 'lowpass'; tone.frequency.value = 19000;
    fxBus.connect(squash); ambBus.connect(squash); musicBus.connect(duck).connect(tone).connect(squash);
    settings(); mood(tension);
    if (wanted) startMusic(wanted);
    if (wantedAmb) startAmb(wantedAmb);
    warmUp();
  }
  if (ac.state === 'suspended') ac.resume();
}
// Decode the effects a few at a time, the most urgent first.
async function warmUp() {
  const first = ['click', 'grab', 'drop', 'no', 'talk', 'chop0', 'scream', 'whimper', 'love', 'page', 'slam', 'chew0', 'sob', 'heart', 'bell', 'roar'];
  const names = [...new Set([...first, ...packed.keys()])].filter(n => packed.has(n) && !n.startsWith('amb_'));
  for (const name of names) await Promise.all(packed.get(name).map(decode));
}
function settings() {
  if (!ac) return;
  const set = CC.Save.data.set;
  fxBus.gain.value = set.sfx ? 1 : 0; ambBus.gain.value = set.sfx ? .8 : 0; musicBus.gain.value = set.music ? .8 : 0;
}

const lastTake = new Map();
function sfx(name, vol = 1, rate = 1, at = 0, cut = 0) {
  if (!ac || ac.state !== 'running' || !CC.Save.data.set.sfx) return;
  const takes = packed.get(name);
  if (!takes) return;
  let i = Math.floor(Math.random() * takes.length);
  if (takes.length > 1 && i === lastTake.get(name)) i = (i + 1) % takes.length; // never the same take twice running
  lastTake.set(name, i);
  const due = ac.currentTime + at;
  const go = buf => {
    if (!buf || ac.currentTime > due + .3) return;
    const s = ac.createBufferSource(), g = ac.createGain(), start = Math.max(due, ac.currentTime);
    s.buffer = buf; s.playbackRate.value = rate * (.975 + Math.random() * .05); g.gain.value = vol;
    s.connect(g).connect(fxBus);
    if (cut) { g.gain.setValueAtTime(vol, start + cut * .7); g.gain.linearRampToValueAtTime(0, start + cut); }
    s.start(start);
    if (cut) s.stop(start + cut + .02);
  };
  const buf = ready.get(takes[i]);
  if (buf) go(buf); else decode(takes[i]).then(go);
}

function loopOn(bus, buf, [a, b], fade) {
  const s = ac.createBufferSource(), g = ac.createGain(), now = ac.currentTime;
  s.buffer = buf; s.loop = true; s.loopStart = a; s.loopEnd = b;
  g.gain.setValueAtTime(.0001, now); g.gain.linearRampToValueAtTime(1, now + fade);
  s.connect(g).connect(bus);
  s.start(now, a);
  return { s, g };
}
function fadeOut(p, sec) {
  if (!p) return;
  const now = ac.currentTime;
  p.g.gain.cancelScheduledValues(now);
  p.g.gain.setValueAtTime(Math.max(.0001, p.g.gain.value), now);
  p.g.gain.linearRampToValueAtTime(.0001, now + sec);
  p.s.stop(now + sec + .05);
}
function fetchSong(name) {
  if (songs.has(name)) {
    const hit = songs.get(name);
    songs.delete(name); songs.set(name, hit);
    return hit;
  }
  const job = new Promise(res => {
    waiting.set(name, res);
    const tag = document.createElement('script');
    tag.src = `assets/music/${name}.js`;
    tag.onload = () => tag.remove();
    tag.onerror = () => { waiting.delete(name); tag.remove(); res(null); };
    document.head.append(tag);
  }).then(track => (track ? new Promise((res, rej) => ac.decodeAudioData(bytes(track.data), res, rej)).then(buf => ({ buf, loop: track.loop })) : null))
    .catch(() => null);
  songs.set(name, job);
  job.then(song => { if (!song) songs.delete(name); });
  while (songs.size > 3) songs.delete(songs.keys().next().value); // decoded music is big
  return job;
}
async function startMusic(name) {
  if (name === 'none') { fadeOut(playing, .5); playing = null; return; }
  if (playing && playing.name === name) return;
  const song = await fetchSong(name);
  if (wanted !== name || !song || (playing && playing.name === name)) return;
  fadeOut(playing, 1.6);
  playing = { ...loopOn(musicBus, song.buf, song.loop, 1.4), name };
}
function music(name) {
  wanted = name;
  if (ac) startMusic(name);
}
async function startAmb(name) {
  if (playingAmb && playingAmb.name === name) return;
  const take = (packed.get('amb_' + name) || [])[0];
  const buf = take && await decode(take);
  if (wantedAmb !== name || (playingAmb && playingAmb.name === name)) return;
  fadeOut(playingAmb, 1.2); playingAmb = null;
  if (buf) playingAmb = { ...loopOn(ambBus, buf, take.loop, 1.2), name };
}
function ambience(name) {
  wantedAmb = name || 'none';
  if (ac) startAmb(wantedAmb);
}
// 1: the cleaver is up and the music sinks under the heartbeat
function mood(n) {
  tension = n;
  if (!ac) return;
  duck.gain.setTargetAtTime(n === 1 ? .5 : 1, ac.currentTime, .25);
  tone.frequency.setTargetAtTime(n === 1 ? 480 : 19000, ac.currentTime, .2);
}

const level = tier => (tier >= 6 ? 2 : tier >= 3 ? 1 : 0);
const play = {};
for (const name of ['click', 'grab', 'drop', 'no', 'squish', 'clang', 'snap', 'boom', 'melt', 'snore', 'slam', 'slurp', 'gulp', 'burp', 'roar', 'bell', 'love', 'souls', 'chest', 'coin', 'heart', 'page'])
  play[name] = () => sfx(name);
Object.assign(play, {
  chop: tier => sfx('chop' + level(tier || 0)),
  chew: tier => sfx('chew' + level(tier || 0)),
  scream: (pitch = 1, at = 0, d = 0) => sfx('scream', .75, pitch, at, d),
  whimper: (pitch = 1) => sfx('whimper', .9, pitch),
  sob: (pitch = 1) => sfx('sob', .9, pitch),
  talk: (pitch = 1) => sfx('talk', 1, pitch),
  star: i => sfx('star' + (i || 0)),
});

for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend']) addEventListener(e, unlock, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) ac.suspend(); else ac.resume();
});
CC.audio = { play, sfx, settings, music, ambience, mood, state: () => ({ music: playing && playing.name, ambience: playingAmb && playingAmb.name, effects: ready.size }) };
})();
