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
  [RADIO[5]]: 'radio11',
  [RADIO[6]]: 'radio12',
  [RADIO[7]]: 'radio13',
  [RADIO[8]]: 'radio14',
  [RADIO[9]]: 'radio6',
  [RADIO[10]]: 'radio15',
  [RADIO[11]]: 'radio16',
  '"Viram um conhecido seu andando feito um deles. Ainda tá com a mochila nas costas."': 'radio17',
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
  // vizinhos comuns: [homem, mulher]
  '"Calma, não fui mordido. Quer trocar alguma coisa?"': 'ele1',
  '"Calma, não fui mordida. Quer trocar alguma coisa?"': 'ela1',
  '"Larga tudo aí!"': ['ele2', 'ela2'],
  '"Tá maluco?! Vai pagar por isso!"': ['ele3', 'ela3'],
};
let voice = null; // a fala que está tocando agora
function hush() {
  if (!voice) return;
  try {
    voice.stop();
  } catch (e) {}
  voice = null;
}
/* rádio PX de caminhão: voz mais grossa e lenta, som espremido, estática por baixo, chiado ao
   apertar e soltar o botão e o bipe do fim. Devolve { stop, time } */
const PX_RATE = 0.91; // abaixo de 1 engrossa e envelhece a voz
function pxRadio(ctx, buffer, out, volume, rate = PX_RATE) {
  const t0 = ctx.currentTime + 0.02,
    talk0 = t0 + 0.22,
    talk1 = talk0 + buffer.duration / rate,
    end = talk1 + 0.42,
    node_ = (type, props) => {
      const n = ctx.createBiquadFilter();
      n.type = type;
      for (const k in props) n[k].value = props[k];
      return n;
    },
    chain = (...list) => list.reduce((a, b) => a.connect(b));
  const src = ctx.createBufferSource(),
    drive = ctx.createWaveShaper(),
    level = ctx.createGain(),
    master = ctx.createGain(),
    curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) curve[i] = Math.tanh((i / 511.5 - 1) * 5);
  drive.curve = curve;
  src.buffer = buffer;
  src.playbackRate.value = rate;
  level.gain.value = 0.4;
  master.gain.value = volume;
  master.connect(out);
  chain(
    src,
    node_('highpass', { frequency: 420 }),
    node_('peaking', { frequency: 1500, Q: 0.8, gain: 7 }),
    drive,
    node_('highpass', { frequency: 380 }),
    node_('lowpass', { frequency: 2700 }),
    node_('lowpass', { frequency: 2900 }),
    level,
    master,
  );
  // estática: alta no aperto do botão, baixinha durante a fala, alta de novo ao soltar
  const len = ctx.sampleRate * 2,
    noise_ = ctx.createBuffer(1, len, ctx.sampleRate),
    data = noise_.getChannelData(0);
  for (let i = 0; i < len; i++)
    data[i] = (Math.random() * 2 - 1) * (Math.random() < 0.0006 ? 3 : 0.7);
  const hissing = ctx.createBufferSource(),
    amount = ctx.createGain();
  hissing.buffer = noise_;
  hissing.loop = true;
  amount.gain.setValueAtTime(0.5, t0);
  amount.gain.setTargetAtTime(0.06, talk0 - 0.06, 0.03);
  amount.gain.setValueAtTime(0.06, talk1);
  amount.gain.setTargetAtTime(0.45, talk1 + 0.2, 0.01);
  amount.gain.setTargetAtTime(0, end - 0.08, 0.02);
  chain(hissing, node_('bandpass', { frequency: 1700, Q: 0.6 }), amount, master);
  const beep = ctx.createOscillator(),
    beepGain = ctx.createGain();
  beep.frequency.value = 1050;
  beepGain.gain.value = 0.11;
  chain(beep, beepGain, master);
  src.start(talk0);
  hissing.start(t0);
  hissing.stop(end);
  beep.start(talk1 + 0.04);
  beep.stop(talk1 + 0.17);
  return { stop: () => master.disconnect(), time: end - ctx.currentTime };
}
/* toca a fala, se tiver voz; devolve quantos segundos dura */
function talkOut(text, who) {
  const file = VOICES[text];
  return playVoice(Array.isArray(file) ? file[+WOMEN.includes(who)] : file, who == 'RÁDIO');
}
function playVoice(file, radio) {
  const buffer = AC && buffers['voz/' + file];
  if (!buffer) return 0;
  hush();
  if (radio) {
    voice = pxRadio(AC, buffer, AC.destination, 0.9 * opts.volume);
    return voice.time;
  }
  const src = AC.createBufferSource(),
    gain = AC.createGain();
  src.buffer = buffer;
  gain.gain.value = 0.9 * opts.volume;
  src.connect(gain).connect(AC.destination);
  src.start();
  voice = src;
  return buffer.duration;
}
/* Seu Bento narrando a abertura e o tutorial. O texto já está na tela, e o rádio espera ele acabar.
   Devolve false se o áudio ainda não carregou */
let narrating = 0;
function narrate(file) {
  const time_ = playVoice(file, false);
  narrating = time_ && time_ + 0.4;
  return time_ > 0;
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
  radioShow = radioN = narrating = 0;
  radioT = 2.5; // dá tempo de as vozes baixarem
  talk = null;
  $('radio').hidden = true;
}
/* alguém falando: a fala passa na frente do rádio */
function speech(who, text) {
  const line = '"' + text + '"';
  radioShow = narrating = 0; // interrompe o que estava falando
  talk = { who, text: line, t: Math.max(4.5, talkOut(line, who) + 0.6) };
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
  if (cine) return; // a abertura cuida da própria voz
  if (narrating > 0) {
    narrating -= dt;
    if (!running || paused) {
      hush();
      narrating = 0;
    }
    return void (el.hidden = true);
  }
  if (!running || paused || sleeping || grab || openCont || bagOpen) {
    hush();
    return void (el.hidden = true);
  }
  if (talk) {
    if ((talk.t -= dt) > 0) return caption(talk.who, talk.text);
    talk = null;
  }
  // longe do aparelho não se ouve nada; chegando perto, sintoniza
  if (!nearRadio() || tut) {
    if (radioShow > 0) hush(); // saiu de perto do aparelho
    radioShow = 0;
    radioT = 0.6;
    el.hidden = true;
    return;
  }
  if (radioShow > 0) radioShow -= dt;
  else if ((radioT -= dt) <= 0) {
    hiss();
    radioShow = Math.max(7, talkOut(RADIO[radioN % RADIO.length], 'RÁDIO') + 1);
    radioT = 2;
    radioN++;
  }
  if (radioShow > 0) caption('RÁDIO', RADIO[(radioN - 1) % RADIO.length]);
  else el.hidden = true;
}
