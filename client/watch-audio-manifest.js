// Drop optional MP3 recordings into static/watch-audio/ with these names.
// The Worker serves them from media storage. Captions remain available offline.
export const watchClips = {
  apartment: { title: 'Watchman · 1411', caption: 'If you found my tag, you found the right room. Open both steam valves in the south tunnel.', duration: 5.2 },
  steam: { title: 'Watchman · Steam mains', caption: 'South tunnel, both valves. The tower needs pressure before it gets power.', duration: 4.1 },
  lockdown: { title: 'Ninja · Lockdown', caption: 'Fire stairs. I’ll hold them here until the rest of you get through.', duration: 3.5 },
  roof: { title: 'Watchman · Canal', caption: 'Get to the roof. One long blast, two short. Wait for the ship to answer.', duration: 4.1 },
  garage: { title: 'Ninja · Garage', caption: 'Holdout is over. Check the garage for the extraction beacon.', duration: 3.2 },
  song: { title: 'Watchman · Recovered recording', caption: 'All three pieces are in. The tape is turning again.', duration: 5, radio: false },
};

export function watchClipForStage(stage) {
  if (stage <= 1) return 'apartment';
  if (stage === 2) return 'steam';
  if (stage === 3) return 'lockdown';
  return stage < 8 ? 'roof' : 'garage';
}
