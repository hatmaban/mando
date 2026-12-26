# Mandolin practice

A web app for practicing mandolin on a phone: a guided daily session with a schedule, streaks and rewards, plus a tuner, finger exercises, scales, chords, and a song player that slows files down at their original pitch.

- Run it: `npx http-server .` and open the address it prints. The microphone needs `localhost` or HTTPS.
- Test it: `npm test`
- There is no build step. Song files stay in the browser and are never uploaded.

`vendor/SignalsmithStretch.js` does the time-stretching (MIT licence).
