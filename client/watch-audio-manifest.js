// Short, original quest dialogue. Audio files are optional offline; captions remain exact.
export const watchClips = {
  tag: { title: 'Watchman · Torn tag', caption: 'My tag. The boiler room breaker feeds elevator A. Ride it to fourteen. Tune my radio in fourteen eleven.', duration: 7.19 },
  apartment: { title: 'Watchman · 1411', caption: 'You found my room. Get down to the south steam tunnel. Open both valves, west and east.', duration: 5.61 },
  steam: { title: 'Watchman · Steam mains', caption: 'Two valves in the south tunnel. Get them both open.', duration: 3.67 },
  lockdown: { title: 'Ninja · Lockdown', caption: 'Lockdown! Fire stairs are open. Clear every bot before we move.', duration: 4.03 },
  roof: { title: 'Watchman · Roof aerial', caption: 'They’re down. Get to the roof and crank the aerial.', duration: 3.29 },
  salute: { title: 'Watchman · Freighter', caption: 'Aerial’s up. Sound the salute. Let that freighter know we’re here.', duration: 3.33 },
  beacon: { title: 'Watchman · Beacon', caption: 'I see your signal. Keep one ninja at the roof beacon for sixty seconds. I’ll bring her in.', duration: 5.74 },
  garage: { title: 'Watchman · Garage', caption: 'Take elevator A down from fourteen. The rescue route runs through the garage.', duration: 5.1 },
  push: { title: 'Ninja · Extraction gate', caption: 'Eight seconds. Fight through, then cross the extraction gate. Or hit Keep the Watch to stay.', duration: 5.21 },
  stay: { title: 'Ninja · Holdout', caption: 'We’re staying. Ammo’s full. Make every kill count.', duration: 2.71 },
  victory: { title: 'Ninja · Gateway Seal', caption: 'Gateway sealed. Next stop, Duluth Public Library.', duration: 3.31 },
  song: { title: 'Watchman · Recovered recording', caption: 'Three fragments. I can hear the whole night again. The harbor is not empty.', duration: 4.84, radio: false },
};

export function watchClipForStage(stage) {
  return ({ 1:'tag', 3:'lockdown', 4:'roof', 5:'salute', 7:'beacon', 8:'garage', 9:'push', 10:'stay', 11:'victory' })[stage] || null;
}
export const watchRadioClip = first => first ? 'apartment' : 'steam';
export const nextWatchClip = id => ({ tag:'apartment', apartment:'steam', steam:'lockdown', lockdown:'roof', roof:'salute', salute:'beacon', beacon:'garage', garage:'push', push:'stay', stay:'victory' })[id] || null;
