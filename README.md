# SignalScope Prototype

This workspace now contains a browser-based prototype for:

- Live voice interception using browser speech recognition
- Adaptive Morse-style audio decoding from microphone or uploaded audio
- Decoded text output with segment trace
- Operational translation, spoken playback, and field advisory output
- Threat keyword detection with severity alerts
- Mission feed, packet log, and source classification panels
- Demo intercept scenarios for presentation use

## Files

- `index.html` - main interface
- `styles.css` - visual styling
- `script.js` - voice interception, tone decoding, spoken playback, threat scoring, and mission log logic

## How to run

1. Open `index.html` in a browser.
2. Leave `Intercept mode` on `Voice communications` for live speech interception from the microphone.
3. Use one of the demo buttons for an instant working flow.
4. Switch to `Morse / tone signal` when demonstrating beep or CW-style decoding.
5. Microphone mode may require serving the folder from `localhost` depending on browser security rules.

## Prototype notes

- Voice mode depends on browser support for the Web Speech recognition API.
- Tone mode is designed for single-tone Morse or CW-style intercept audio.
- The translation layer is rule-based for demo value, with scenario-specific mission summaries.
- Threat analysis is keyword-driven and highlights operationally relevant decoded traffic.
- The most presentation-ready flow is to show one demo scenario first, then switch to live voice mode.
# decoding
