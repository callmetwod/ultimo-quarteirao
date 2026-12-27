'use strict';
// Convite pra instalar o jogo na tela inicial: aberto pelo navegador, as barras dele comem parte da tela.

const INSTALL_KEY = 'uq_instalar';
let installPrompt = null, // o Android avisa quando dá pra instalar com um toque
  installThen = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  if (!$('install').hidden) drawInstall();
});
addEventListener('appinstalled', () => {
  installPrompt = null;
  $('instBtn').hidden = true;
  if ($('install').hidden) return;
  $('instSteps').replaceChildren(stepRow('Pronto! Agora feche aqui e abra pelo ícone do jogo.'));
  $('instGo').hidden = true;
  $('instNo').textContent = 'Jogar aqui mesmo';
});

const SHARE =
  '<svg viewBox="0 0 24 24" aria-label="compartilhar"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>';
/* o que mostrar depende do aparelho e de onde a página abriu */
function installSteps() {
  const chrome =
    'intent://' +
    location.host +
    location.pathname +
    '#Intent;scheme=https;package=com.android.chrome;end';
  if (inApp)
    return {
      steps: [
        'Você abriu por dentro de outro app, e aqui não dá pra instalar.',
        OS == 'android'
          ? 'Toque no botão abaixo pra abrir no Chrome.'
          : 'Toque em <b>•••</b> no canto da tela e depois em <b>Abrir no navegador</b>.',
      ],
      go: OS == 'android' && ['Abrir no Chrome', () => (location.href = chrome)],
    };
  if (OS == 'iphone')
    return {
      steps: [
        'Toque em <b>Compartilhar</b> ' + SHARE + '. Se não aparecer, toque antes em <b>•••</b>.',
        'Role e toque em <b>Adicionar à Tela de Início</b>.',
        'Toque em <b>Adicionar</b> e abra o jogo pelo ícone.',
      ],
    };
  if (installPrompt)
    return {
      steps: ['Toque em <b>Instalar</b> e confirme.', 'Depois abra o jogo pelo ícone.'],
      go: [
        'Instalar',
        async () => {
          const ask_ = installPrompt;
          installPrompt = null; // cada convite só serve uma vez
          ask_.prompt();
          const { outcome } = await ask_.userChoice;
          if (outcome != 'accepted') closeInstall();
        },
      ],
    };
  return {
    steps: [
      'Toque nos <b>três pontinhos</b> do navegador.',
      'Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.',
      'Abra o jogo pelo ícone.',
    ],
  };
}
/* só recebe texto escrito aqui em cima, nunca de fora */
function stepRow(html) {
  const li = document.createElement('li');
  li.innerHTML = html;
  return li;
}
function drawInstall() {
  const { steps, go } = installSteps();
  $('instSteps').replaceChildren(...steps.map(stepRow));
  $('instGo').hidden = !go;
  if (go) [$('instGo').textContent, $('instGo').onclick] = go;
}
function showInstall(then) {
  installThen = then;
  drawInstall();
  $('install').hidden = false;
}
function closeInstall() {
  $('install').hidden = true;
  try {
    localStorage.setItem(INSTALL_KEY, '1');
  } catch (e) {}
  installThen?.();
  installThen = null;
}
/* na primeira visita pelo celular, uma vez só. Depois fica no menu */
function offerInstall(then) {
  let seen = false;
  try {
    seen = !!localStorage.getItem(INSTALL_KEY);
  } catch (e) {}
  if (seen || installed || OS == 'pc' || TESTING) return then();
  showInstall(then);
}
$('instNo').onclick = closeInstall;
$('instBtn').hidden = installed || OS == 'pc';
$('instBtn').onclick = () => showInstall();
