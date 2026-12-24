'use strict';
// Som ambiente: vento, grilos à noite, gemidos ao longe e o ronco do gerador

let amb = null,
  chirpT = 3,
  farT = 12;
function startAmbient() {
  if (amb || !AC) return;
  const buf = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate),
    data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const wind = AC.createBufferSource(),
    windGain = AC.createGain(),
    filter = AC.createBiquadFilter(),
    hum = AC.createOscillator(),
    humGain = AC.createGain();
  wind.buffer = buf;
  wind.loop = true;
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  windGain.gain.value = humGain.gain.value = 0;
  wind.connect(filter).connect(windGain).connect(AC.destination);
  hum.type = 'sawtooth';
  hum.frequency.value = 52;
  hum.connect(humGain).connect(AC.destination);
  wind.start();
  hum.start();
  amb = { windGain, humGain };
}
function chirp() {
  for (let i = 0; i < 4; i++) {
    const o = AC.createOscillator(),
      g = AC.createGain(),
      t = AC.currentTime + i * 0.07;
    o.frequency.value = 4300;
    g.gain.setValueAtTime(0.012 * opts.volume, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    o.connect(g).connect(AC.destination);
    o.start(t);
    o.stop(t + 0.05);
  }
}
function ambientTick(dt) {
  if (!amb) return;
  const on = running && !paused && !sleeping,
    v = on ? opts.volume : 0,
    now = AC.currentTime;
  const gust = 0.8 + Math.sin(performance.now() / 4000) * 0.3;
  amb.windGain.gain.setTargetAtTime((indoor(P.x, P.z) ? 0.05 : 0.16) * gust * v, now, 0.5);
  amb.humGain.gain.setTargetAtTime(gen.on ? 0.07 * near(gen, 20) * v : 0, now, 0.2);
  if (!on) return;
  const night = time > 0.78 || time < 0.22;
  if ((chirpT -= dt) <= 0) {
    chirpT = rnd(0.8, 3);
    if (night) chirp();
  }
  if ((farT -= dt) <= 0) {
    farT = rnd(14, 35);
    snd('zombie', 0.07, 0.65);
  }
}
