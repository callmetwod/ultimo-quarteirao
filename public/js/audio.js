'use strict';
// Sons sintetizados

let AC;
function snd(f, d, type, v) {
  if (!AC) return;
  const o = AC.createOscillator(),
    g = AC.createGain();
  o.type = type || 'square';
  o.frequency.value = f;
  g.gain.value = v || 0.05;
  g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + d);
  o.frequency.exponentialRampToValueAtTime(f * 0.6, AC.currentTime + d);
  o.connect(g);
  g.connect(AC.destination);
  o.start();
  o.stop(AC.currentTime + d);
}
let msgT = 0;
function say(t) {
  $('msg').textContent = t;
  msgT = 3;
}
