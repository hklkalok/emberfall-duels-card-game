// Emberfall Duels — tiny WebAudio chimes, synthesized live, no audio files.
// The context wakes on the first click or key press, as browsers require.

let ctx = null;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = "sine", gain = 0.16) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t = ac.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export const sfx = {
  wake() { audio(); },
  deal() { tone(392, 0, 0.14, "triangle", 0.1); tone(523.25, 0.07, 0.16, "triangle", 0.1); },
  play(cost = 1) { tone(pentatonic[Math.min(cost, 5)], 0, 0.32, "sine", 0.2); tone(pentatonic[Math.min(cost, 5)] * 2, 0.02, 0.22, "sine", 0.07); },
  select() { tone(880, 0, 0.12, "sine", 0.1); },
  strike() { tone(196, 0, 0.2, "sawtooth", 0.13); tone(98, 0, 0.3, "triangle", 0.2); tone(1318.5, 0.03, 0.18, "sine", 0.08); },
  hurt() { tone(233.08, 0, 0.26, "triangle", 0.18); tone(174.61, 0.09, 0.3, "triangle", 0.16); },
  heal() { [659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.1, 0.4, "sine", 0.13)); },
  starfall() { [1567.98, 1318.51, 1046.5, 783.99].forEach((f, i) => tone(f, i * 0.09, 0.36, "triangle", 0.15)); },
  turn() { tone(659.25, 0, 0.2, "sine", 0.12); tone(987.77, 0.11, 0.28, "sine", 0.12); },
  win() { [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => tone(f, i * 0.15, 0.62, "sine", 0.18)); },
  lose() { [392, 349.23, 293.66, 220].forEach((f, i) => tone(f, i * 0.2, 0.6, "triangle", 0.16)); },
};
