'use strict';
// Rádio e falas: a legenda só aparece perto de um aparelho ligado ou quando alguém fala.
// Parte das falas tem voz (ElevenLabs, ver docs/VOZES.md); o resto é só legenda.

const RADIO = [
  '"…esta é uma mensagem gravada. Permaneça em casa e aguarde…"',
  '"…se alguém ainda escuta isso: ferva a água antes de beber…"',
  '"…eles seguem barulho. Gerador ligado é sino de igreja…"',
  '"…vi fumaça pros lados do bairro de baixo. Se for gente, cuidado…"',
  '"…chiado… quem for mordido, não esconda… chiado…"',
  '"…dica de quem sobreviveu: arraste um móvel pra frente da porta antes de dormir…"',
  '"…pano mole rasga na mão. Calça grossa, só com faca. Duas tiras viram atadura…"',
  '"…na delegacia e no posto de saúde ficaram uns cadernos que valem ouro…"',
  '"…lençol na janela. Se não te veem, não te procuram…"',
  '"…o Seu Bento ainda troca mercadoria, lá pro lado da roça, a oeste…"',
  '"…encha garrafa enquanto a torneira ainda corre. Uma hora ela para…"',
  '"…a usina tá por um fio. Sem luz, geladeira vira armário…"',
];
/* fala -> arquivo em sounds/voz/. Quem não está aqui fica só na legenda */
const VOICES = {
  [RADIO[0]]: 'radio1',
  [RADIO[1]]: 'radio2',
  [RADIO[2]]: 'radio3',
  [RADIO[3]]: 'radio4',
  [RADIO[4]]: 'radio5',
  [RADIO[9]]: 'radio6',
  '"Atenção: um bando grande se movendo. Hoje à noite, tranquem tudo."': 'radio7',
  '"Tem um helicóptero rodando o bairro. Entra em casa e fica quieto, que o barulho chama eles."':
    'radio8',
  '"Atenção: o exército largou uma caixa de suprimentos. Quem for buscar, não vai achando que está sozinho."':
    'radio9',
  '"A usina parou. Não tem mais luz no bairro."': 'radio10',
  '"Ô, menino! Fecha essa porta. Toma, leva essa marmita."': 'cida',
  ['"' + CIDA_STAGES[1].hello + '"']: 'cida2',
  ['"' + CIDA_STAGES[2].hello + '"']: 'cida3',
  '"Chega mais, uai. Aqui é na troca. Fiado só amanhã."': 'bento',
};
let voice = null; // a fala que está tocando agora
function hush() {
  if (!voice) return;
  try {
    voice.stop();
  } catch (e) {}
  voice = null;
}
/* toca a fala, se tiver voz; devolve quantos segundos dura */
function talkOut(text, radio) {
  const buffer = AC && buffers['voz/' + VOICES[text]];
  if (!buffer) return 0;
  hush();
  const src = AC.createBufferSource(),
    gain = AC.createGain();
  src.buffer = buffer;
  gain.gain.value = 0.9 * opts.volume;
  if (radio) {
    // som de radinho de pilha
    const low = AC.createBiquadFilter(),
      high = AC.createBiquadFilter();
    low.type = 'highpass';
    low.frequency.value = 450;
    high.type = 'lowpass';
    high.frequency.value = 3200;
    src.connect(low).connect(high).connect(gain);
  } else src.connect(gain);
  gain.connect(AC.destination);
  src.start();
  voice = src;
  return buffer.duration;
}
const EARSHOT = 6; // daqui pra fora não dá pra ouvir
/* onde tem aparelho ligado: [x, z, virado pra] */
const RADIOS = [[-13.6, -8.2, Math.PI / 2]]; // na sala do abrigo, onde o jogo começa
let radioT = 0,
  radioShow = 0,
  radioN = 0,
  talk = null;

const nearRadio = () => RADIOS.some(([x, z]) => Math.hypot(P.x - x, P.z - z) < EARSHOT);

/* radinho de pilha em cima de um caixote */
function radioSet(x, z, face) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = face;
  box(0.5, 0.46, 0.4, 0x7a5a36, 0, 0.23, 0, g);
  for (const y of [0.08, 0.38]) box(0.52, 0.05, 0.42, 0x5c432a, 0, y, 0, g);
  box(0.42, 0.24, 0.16, 0x8a2f26, 0, 0.58, 0, g);
  box(0.16, 0.16, 0.02, 0x22262a, -0.09, 0.58, 0.09, g);
  box(0.13, 0.05, 0.02, 0xd9b46a, 0.1, 0.63, 0.09, g);
  box(0.04, 0.04, 0.03, 0xc9c4b8, 0.13, 0.54, 0.09, g);
  box(0.02, 0.42, 0.02, 0xb8bec4, 0.17, 0.9, -0.04, g).rotation.z = -0.3;
  bake(g);
  S.add(g);
  aabb(x, z, 0.5, 0.4, {});
}
function radioReset() {
  hush();
  radioT = radioShow = radioN = 0;
  talk = null;
  $('radio').hidden = true;
}
/* alguém falando: a fala passa na frente do rádio */
function speech(who, text) {
  const line = '"' + text + '"';
  radioShow = 0; // interrompe a fala que estava no rádio
  talk = { who, text: line, t: Math.max(4.5, talkOut(line, who == 'RÁDIO') + 0.6) };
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
function caption(who, text) {
  if ($('radioWho').textContent != who) $('radioWho').textContent = who;
  if ($('radioTxt').textContent != text) $('radioTxt').textContent = text;
  $('radio').hidden = false;
}
function radioTick(dt) {
  const el = $('radio');
  if (!running || paused || sleeping || grab || openCont || bagOpen) {
    hush();
    return void (el.hidden = true);
  }
  if (talk) {
    if ((talk.t -= dt) > 0) return caption(talk.who, talk.text);
    talk = null;
  }
  // longe do aparelho não se ouve nada; chegando perto, sintoniza
  if (!nearRadio()) {
    if (radioShow > 0) hush(); // saiu de perto do aparelho
    radioShow = 0;
    radioT = 0.6;
    el.hidden = true;
    return;
  }
  if (radioShow > 0) radioShow -= dt;
  else if ((radioT -= dt) <= 0) {
    hiss();
    radioShow = Math.max(7, talkOut(RADIO[radioN % RADIO.length], true) + 1);
    radioT = 2;
    radioN++;
  }
  if (radioShow > 0) caption('RÁDIO', RADIO[(radioN - 1) % RADIO.length]);
  else el.hidden = true;
}
