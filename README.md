# Mandolin practice

A web app for practising mandolin on a phone: tuner, scales, chords, and a song player that slows files down at their original pitch.

- Run it: `npx http-server .` and open the address it prints. The microphone needs `localhost` or HTTPS.
- Test it: `npm test`
- There is no build step. Song files stay in the browser and are never uploaded.

`vendor/SignalsmithStretch.js` does the time-stretching (MIT licence).
