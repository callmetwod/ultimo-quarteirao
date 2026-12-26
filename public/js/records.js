'use strict';
// Recordes com nome, abertura do jogo novo e dicas. Os recordes ficam no aparelho.

const NAME_KEY = 'uq_name',
  RECORDS_KEY = 'uq_records';
const playerName = () => {
  try {
    return localStorage.getItem(NAME_KEY) || '';
  } catch (e) {
    return '';
  }
};
function setName(v) {
  try {
    localStorage.setItem(NAME_KEY, v.trim().slice(0, 16));
  } catch (e) {}
}
function records() {
  try {
    return JSON.parse(localStorage.getItem(RECORDS_KEY)) || [];
  } catch (e) {
    return [];
  }
}
/* mais dias primeiro; no empate, quem derrubou mais */
function addRecord(days, kills) {
  const entry = {
      name: playerName() || 'Sem nome',
      days,
      kills,
      at: new Date().toLocaleDateString('pt-BR'),
    },
    list = [...records(), entry].sort((a, b) => b.days - a.days || b.kills - a.kills).slice(0, 10);
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(list));
  } catch (e) {}
  return list.indexOf(entry) + 1; // 0 = ficou fora dos dez
}
function showRecords() {
  $('playerName').value = playerName();
  const list = records();
  $('recList').replaceChildren(
    ...(list.length
      ? list.map((r) => {
          const li = document.createElement('li');
          li.textContent = r.name + ' · ' + r.days + ' dia(s) · ' + r.kills + ' zumbis · ' + r.at;
          return li;
        })
      : [Object.assign(document.createElement('p'), { textContent: 'Ninguém ainda. Sobreviva.' })]),
  );
  menuView('vRec');
}
$('recBtn').onclick = showRecords;
$('playerName').oninput = () => setName($('playerName').value);

/* ---------- abertura ---------- */
const INTRO = [
  '"…Belo Horizonte está um caos. Não saiam de casa, repito, não saiam…"',
  'Você obedeceu. Trancou tudo e passou dias escutando gente se atacando na rua.',
  'Hoje acabou a sua comida. A água, quase. Agora você TEM QUE sair.',
  'Ande devagar e não faça barulho: eles seguem o som. O rádio fica baixinho, na sala.',
];
let introAt = 0,
  afterIntro = null;
function showIntro(then) {
  afterIntro = then;
  introAt = 0;
  $('intro').hidden = false;
  introStep();
}
function introStep() {
  const last = introAt == INTRO.length - 1;
  const p = $('introText');
  p.textContent = INTRO[introAt];
  p.style.animation = 'none';
  void p.offsetWidth; // reinicia o efeito de entrada
  p.style.animation = '';
  $('introName').hidden = !last || !!playerName();
  $('introNext').textContent = last ? 'Sair de casa' : 'Continuar';
}
function endIntro() {
  if ($('introName').value) setName($('introName').value);
  $('intro').hidden = true;
  afterIntro();
}
$('introNext').onclick = () => {
  if (++introAt >= INTRO.length) return endIntro();
  introStep();
};
$('introSkip').onclick = endIntro;

/* uma dica enquanto o mapa é montado */
$('loadTip').textContent = pick([
  'Agachado, eles quase não te ouvem.',
  'Empurre um móvel pra frente da porta antes de dormir.',
  'Lençol na janela: quem não te vê não te procura.',
  'Calça jeans só rasga com faca.',
  'Tiro resolve um problema e chama vinte.',
  'Mordida não tem cura. Não deixe chegar perto.',
]);
