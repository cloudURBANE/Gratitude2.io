import { bus, kit } from './audio.js';
import { watchClips } from './watch-audio-manifest.js';

const recordings = new Map();
const captions = new Set(), scheduled = new Set();
const recordingTags = typeof __WATCH_CLIPS__ === 'undefined' ? {} : __WATCH_CLIPS__;
export function acceptWatchCue(seen,key) { if(seen.has(key)) return false; seen.add(key); return true; }
export function createCueGeneration(){let generation=0;return{begin:()=>++generation,reset:()=>++generation,current:token=>token===generation};}
const epochs=createCueGeneration();

export function prepareWatchClip(id) {
  const ac = bus()?.ac;
  if (!ac || !recordingTags[id]) return Promise.resolve(null);
  if (recordings.has(id)) return recordings.get(id).promise;
  const recording = { buffer: null, promise: null };
  recordings.set(id, recording);
  recording.promise=fetch(`/watch-audio/${id}.mp3?v=${recordingTags[id]}`, { signal: AbortSignal.timeout?.(8000) })
    .then(r => r.ok ? r.arrayBuffer() : null)
    .then(data => data && ac.decodeAudioData(data))
    .then(buffer => { recording.buffer = buffer; return buffer; })
    .catch(() => { recordings.delete(id); return null; }); // a failed lazy load can retry on the next station visit
  return recording.promise;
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

export async function playWatchClip(id, { age = 0, caption } = {}) {
  const clip = watchClips[id];
  if (!clip) return;
  const epoch=epochs.begin();
  for(const sources of scheduled) for(const node of sources) if(node.onended) node.stop();
  scheduled.clear();
  for(const timer of captions) clearTimeout(timer); captions.clear();
  let buffer = recordings.get(id)?.buffer;
  if(!buffer){
    const began=performance.now(), pending=prepareWatchClip(id);
    if(pending){let timer;buffer=await Promise.race([pending,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),2400);})]);clearTimeout(timer);age+=(performance.now()-began)/1000;}
  }
  if(!epochs.current(epoch)) return;
  const timing = watchClipTiming(age, buffer?.duration ?? clip.duration);
  if (!timing) return;
  const k = kit();
  if (k) transmission(k, clip, buffer, k.ac.currentTime + timing.delay, timing.offset);
  if (caption) {
    const timer = setTimeout(() => { captions.delete(timer); caption(clip.title, clip.caption, Math.max(1,(buffer?.duration??clip.duration)-timing.offset)); }, timing.delay * 1000);
    captions.add(timer);
  }
}

export function clearWatchClips() {
  epochs.reset();
  for (const timer of captions) clearTimeout(timer);
  captions.clear();
  for (const sources of scheduled) for (const node of sources) if (node.onended) node.stop();
  scheduled.clear();
}
