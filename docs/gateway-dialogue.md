# Gateway radio direction

The [Black Ops 6 Directed Mode guide](https://www.callofduty.com/guides/blackops6/zombies/call-of-duty-guides-black-ops-6-round-based-zombies-directed-mode-reckoning) pairs comms with marked objectives. Gateway already marked destinations, but the radio depended on optional recordings. A player who missed a banner could reach the roof without knowing that a teammate must stay at the beacon.

The Watchman gives the route and the reason for it. The Ninja calls immediate threats and makes the extraction choice audible. The party hears the same stage event. The HUD still works with sound off. No round cap or forced quest path was added.

## Recording notes

The twelve original spoken clips use local Kokoro v1.0 synthesis, with am_onyx for the Watchman and af_kore for the Ninja. The clip named song is spoken dialogue for the third collectible. It contains no music.

To replace a take, match its ID and transcript in `client/watch-audio-manifest.js`, put a mono MP3 in `static/watch-audio/`, and update its duration. The current masters use 24 kHz, 64 kbps and a target of −17 LUFS. Leave the radio filter to Web Audio. The build hashes the files for caching.

For co-op QA, tune the set as one player while a second player is elsewhere. Advance from the aerial to the salute before the first line ends. Then leave and rejoin during a slow download. Check for overlapping speech, stale lines, and missing captions.
