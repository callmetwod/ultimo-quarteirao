'use strict';
// Pausa e ajustes

const OPTS_KEY = 'uq_opts';
const opts = { volume: 1, sens: 1, fp: false, shadows: true, grass: true, far: true, sharp: true };
try {
  Object.assign(opts, JSON.parse(localStorage.getItem(OPTS_KEY)));
} catch (e) {}
let paused = false,
  restartSure = false;

function saveOpts() {
  try {
    localStorage.setItem(OPTS_KEY, JSON.stringify(opts));
  } catch (e) {}
}
function pause() {
  if (!running || paused) return;
  saveGame();
  paused = true;
  restartSure = false;
  $('restart').textContent = 'Recomeçar do zero';
  joyId = look = null;
  joy = { x: 0, y: 0 };
  $('knob').style.transform = '';
  const preview = MAP != 'bairro';
  $('base').hidden = preview || houseAt(P.x, P.z) < 0 || inBase();
  // na prévia não tem mapa nem partida salva pra apagar
  $('restart').hidden = $('map').hidden = document.querySelector('.maptip').hidden = preview;
  $('toMenu').textContent = preview ? 'Sair da prévia' : 'Voltar pro menu';
  $('toMenu').hidden = false;
  $('msg').textContent = '';
  $('pause').style.display = 'flex';
  drawMap();
}
function resume() {
  paused = false;
  $('pause').style.display = 'none';
}

for (const [id, key] of [
  ['vol', 'volume'],
  ['sens', 'sens'],
  ['vol2', 'volume'],
  ['sens2', 'sens'],
]) {
  $(id).value = opts[key];
  $(id).oninput = () => {
    opts[key] = +$(id).value;
    for (const twin of [id.replace('2', ''), id.replace('2', '') + '2']) $(twin).value = opts[key];
    saveOpts();
  };
}
$('vol').onchange = $('vol2').onchange = () => snd('pick', 0.6); // amostra do volume escolhido
// 1ª ou 3ª pessoa
function viewLabel() {
  $('view').textContent = $('view2').textContent =
    'Câmera: ' + (opts.fp ? '1ª pessoa' : '3ª pessoa');
}
function toggleView() {
  opts.fp = !opts.fp;
  camPitch = defaultPitch();
  saveOpts();
  viewLabel();
}
$('view').onclick = $('view2').onclick = toggleView;
viewLabel();
// gráficos: cada chave liga ou desliga uma coisa que pesa
const GFX = [
  ['shadows', 'Sombras', 'ligadas', 'desligadas'],
  ['grass', 'Mato e sujeira', 'ligados', 'desligados'],
  ['far', 'Distância de visão', 'normal', 'curta'],
  ['sharp', 'Nitidez', 'alta', 'baixa'],
];
const viewScale = () => (opts.far ? 1 : 0.72);
function applyGfx() {
  sun.castShadow = opts.shadows;
  R.setPixelRatio(Math.min(devicePixelRatio, opts.sharp ? 1.6 : 1));
  resize();
  applyFog();
  cullAt = null;
}
$('gfxList').replaceChildren(
  ...GFX.map(([key, name, on, off]) => {
    const b = document.createElement('button');
    const label = () => (b.textContent = name + ': ' + (opts[key] ? on : off));
    b.onclick = () => {
      opts[key] = !opts[key];
      saveOpts();
      label();
      applyGfx();
    };
    label();
    return b;
  }),
);
$('gfxBtn').onclick = $('gfxBtn2').onclick = () => ($('gfx').hidden = false);
$('gfxBack').onclick = () => ($('gfx').hidden = true);
// telas do menu inicial
function menuView(id) {
  for (const v of ['vHome', 'vHow', 'vOpts', 'vRec']) $(v).hidden = v != id;
  $('screen').classList.toggle('sub', id != 'vHome');
  $('screen').scrollTop = 0;
}
$('toMenu').onclick = () => (MAP != 'bairro' ? location.reload() : backToMenu());
$('howBtn').onclick = () => menuView('vHow');
$('optBtn').onclick = () => menuView('vOpts');
for (const b of document.querySelectorAll('#screen .back')) b.onclick = () => menuView('vHome');
$('tutAgain').onclick = () => {
  forgetTutorial();
  $('tutAgain').textContent = 'Combinado: o tutorial volta no próximo jogo';
};
$('bPause').onclick = pause;
$('resume').onclick = resume;
$('base').onclick = () => {
  markBase();
  saveGame();
  resume();
};
$('restart').onclick = () => {
  if (!restartSure) {
    restartSure = true;
    $('restart').textContent = 'Apagar esta partida? Toque de novo';
    return;
  }
  clearSave();
  reset();
  start();
};
// saiu do jogo (ligação, troca de app): pausa sozinho
document.addEventListener('visibilitychange', () => document.hidden && pause());
