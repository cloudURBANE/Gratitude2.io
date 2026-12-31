import { bus, kit } from './audio.js';
import { watchClips } from './watch-audio-manifest.js';

const recordings = new Map();
const captions = new Set(), scheduled = new Set();
const recordingTags = typeof __WATCH_CLIPS__ === 'undefined' ? {} : __WATCH_CLIPS__;

export function prepareWatchClip(id) {
  const ac = bus()?.ac;
  if (!ac || !recordingTags[id] || recordings.has(id)) return;
  const recording = { buffer: null };
  recordings.set(id, recording);
  fetch(`/watch-audio/${id}.mp3?v=${recordingTags[id]}`, { signal: AbortSignal.timeout?.(8000) })
    .then(r => r.ok ? r.arrayBuffer() : null)
    .then(data => data && ac.decodeAudioData(data))
    .then(buffer => { recording.buffer = buffer; })
    .catch(() => {}); // missing, offline or unsupported: use the transmission noise
}

export function watchClipTiming(age, duration, lead = .24) {
  if (!Number.isFinite(age) || !Number.isFinite(duration) || duration <= 0) return null;
  const delay = Math.max(0, lead - Math.max(0, age));
  const offset = Math.max(0, age - lead);
  return offset < duration ? { delay, offset } : null;
}

function transmission(k, clip, buffer, t, offset) {
  const { ac, out, noise } = k;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1420;
  filter.Q.value = .74;
  filter.connect(out);

  const sources = [];
  const source = (sample, start, duration, volume, loop, destination) => {
    const node = ac.createBufferSource(), gain = ac.createGain();
    node.buffer = sample;
    node.loop = loop;
    const fade = Math.min(.07, duration / 3);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + fade);
    gain.gain.setValueAtTime(volume, t + duration - fade);
    gain.gain.linearRampToValueAtTime(0, t + duration);
    node.connect(gain);
    gain.connect(destination);
    sources.push(node);
    node.onended = () => {
      node.onended = null;
      node.disconnect();
      gain.disconnect();
      if (sources.every(s => !s.onended)) { filter.disconnect(); scheduled.delete(sources); }
    };
    node.start(t, start);
    node.stop(t + duration);
  };
  if (buffer && offset < buffer.duration) {
    source(buffer, offset, buffer.duration - offset, .72, false, clip.radio === false ? out : filter);
  }
  if (!buffer || clip.radio !== false) {
    const length = buffer?.duration ?? clip.duration;
    const remaining = length - offset;
    if (remaining > 0) source(noise, offset % noise.duration, remaining, buffer ? .043 : .12, true, filter);
  }
  if (sources.length) scheduled.add(sources);
  else filter.disconnect();
}

export function playWatchClip(id, { age = 0, caption } = {}) {
  const clip = watchClips[id];
  if (!clip) return;
  const buffer = recordings.get(id)?.buffer;
  prepareWatchClip(id);
  const timing = watchClipTiming(age, buffer?.duration ?? clip.duration);
  if (!timing) return;
  const k = kit();
  if (k) transmission(k, clip, buffer, k.ac.currentTime + timing.delay, timing.offset);
  if (caption) {
    const timer = setTimeout(() => { captions.delete(timer); caption(clip.title, clip.caption); }, timing.delay * 1000);
    captions.add(timer);
  }
}

export function clearWatchClips() {
  for (const timer of captions) clearTimeout(timer);
  captions.clear();
  for (const sources of scheduled) for (const node of sources) if (node.onended) node.stop();
  scheduled.clear();
}
