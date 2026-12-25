'use strict';
// Rádio: de vez em quando entra uma transmissão. Por enquanto só legenda; a voz vem depois.

const RADIO = {
  // primeiro dia, vendo a capital pegar fogo
  ravena: [
    '"…moradores de Belo Horizonte: não saiam de casa, repito, não saiam…"',
    '"…BR-381 parada nos dois sentidos. Quem está no carro, procure abrigo…"',
    '"…os hospitais não estão recebendo mais ninguém. Em caso de mordida…"',
    '"…helicópteros sobre o centro. Não é resgate. Não acene, fique dentro…"',
    '"…a gente continua no ar enquanto tiver diesel no gerador…"',
  ],
  // o sandbox é o mesmo mundo, semanas depois
  bairro: [
    '"…esta é uma mensagem gravada. Permaneça em casa e aguarde…"',
    '"…se alguém ainda escuta isso: ferva a água antes de beber…"',
    '"…eles seguem barulho. Gerador ligado é sino de igreja…"',
    '"…vi fumaça pros lados do bairro de baixo. Se for gente, cuidado…"',
    '"…chiado… quem for mordido, não esconda… chiado…"',
  ],
};
let radioT = 6,
  radioShow = 0,
  radioN = 0;

function radioReset() {
  radioT = 6;
  radioShow = radioN = 0;
  $('radio').hidden = true;
}
/* chiado curtinho de sintonia */
function hiss() {
  if (!AC) return;
  const buf = AC.createBuffer(1, AC.sampleRate * 0.45, AC.sampleRate),
    data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = AC.createBufferSource(),
    band = AC.createBiquadFilter(),
    gain = AC.createGain();
  src.buffer = buf;
  band.type = 'bandpass';
  band.frequency.value = 1800;
  gain.gain.value = 0.09 * opts.volume;
  src.connect(band).connect(gain).connect(AC.destination);
  src.start();
}
function radioTick(dt) {
  const busy = !running || paused || sleeping || grab || openCont || bagOpen;
  $('radio').hidden = busy || radioShow <= 0;
  if (busy) return;
  if (radioShow > 0) radioShow -= dt;
  else if ((radioT -= dt) <= 0) {
    const lines = RADIO[MAP];
    $('radioTxt').textContent = lines[radioN++ % lines.length];
    radioShow = 7;
    radioT = rnd(45, 80);
    hiss();
  }
}
