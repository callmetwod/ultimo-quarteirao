'use strict';
// Sons: amostras CC0 (ver CREDITS.md)

const SOUNDS = {
  zombie: ['zombie1', 'zombie2', 'zombie3'],
  attack: ['zombie-fast'],
  step: ['step1', 'step2', 'step3', 'step4'],
  doorOpen: ['door-open'],
  doorClose: ['door-close'],
  hammer: ['hammer'],
  bang: ['bang'],
  wood: ['wood-break'],
  crack: ['crack'],
  drag: ['drag'],
  swing: ['swing'],
  hit: ['chop'],
  cloth: ['cloth'],
  knife: ['knife'],
  wear: ['wear1', 'wear2'],
  pick: ['pick'],
  drop: ['drop'],
  bag: ['bag'],
  equip: ['equip'],
  fridgeOpen: ['fridge-open'],
  fridgeClose: ['fridge-close'],
  cabOpen: ['cabinet-open'],
  cabClose: ['cabinet-close'],
};
let AC;
const buffers = {};
let loading = false;
function loadSounds() {
  if (loading || !AC) return;
  loading = true;
  for (const name of Object.values(SOUNDS).flat())
    fetch(`sounds/${name}.ogg`)
      .then((r) => r.arrayBuffer())
      .then((data) => AC.decodeAudioData(data))
      .then((buf) => (buffers[name] = buf))
      .catch(() => {}); // sem som, o jogo segue
}
function snd(kind, volume = 0.6, rate = 1) {
  const buffer = AC && buffers[pick(SOUNDS[kind])];
  if (!buffer || volume <= 0.01 || (sleeping && kind != 'bang' && kind != 'wood')) return;
  const source = AC.createBufferSource(),
    gain = AC.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate * rnd(0.92, 1.08);
  gain.gain.value = volume * opts.volume;
  source.connect(gain);
  gain.connect(AC.destination);
  source.start();
}
// volume cai com a distância até o jogador
const near = (o, max = 16) => Math.max(0, 1 - Math.hypot(o.x - P.x, o.z - P.z) / max);
let msgT = 0;
function say(t) {
  $('msg').textContent = t;
  msgT = 3;
}
