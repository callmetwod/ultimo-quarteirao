'use strict';
// Pausa e ajustes

const OPTS_KEY = 'uq_opts';
const opts = { volume: 1, sens: 1 };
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
  $('base').hidden = houseAt(P.x, P.z) < 0 || inBase();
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
]) {
  $(id).value = opts[key];
  $(id).oninput = () => {
    opts[key] = +$(id).value;
    saveOpts();
  };
}
$('vol').onchange = () => snd('pick', 0.6); // amostra do volume escolhido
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
