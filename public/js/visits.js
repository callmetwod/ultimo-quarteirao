'use strict';
// Contador de acessos: quantas pessoas abrem o jogo por dia, em qual aparelho e por quanto tempo jogam.
// Vai um número sorteado por aparelho, sem nome e sem ligação com o ranking. Quem abre o painel não conta.

const ua = navigator.userAgent;
const OS = /iPhone|iPad|iPod/.test(ua) ? 'iphone' : /Android/.test(ua) ? 'android' : 'pc';
/* navegador que abre dentro de outro app: não instala nada e come mais a tela */
const inApp = /Instagram/.test(ua)
  ? 'instagram'
  : /TikTok|musical_ly|Bytedance/i.test(ua)
    ? 'tiktok'
    : /FBAN|FBAV/.test(ua)
      ? 'facebook'
      : '';
/* visto antes de o jogo entrar em tela cheia, que também conta como "fullscreen" */
const installed =
  navigator.standalone === true ||
  ['fullscreen', 'standalone'].some((m) => matchMedia('(display-mode: ' + m + ')').matches);

/* de onde veio: ?de=tiktok no link, o app que abriu ou o site anterior */
function cameFrom() {
  const tag = new URLSearchParams(location.search).get('de');
  if (tag) return tag;
  if (inApp) return inApp;
  try {
    const host = new URL(document.referrer).hostname.replace(/^www\./, '');
    return host == location.hostname ? '' : host;
  } catch (e) {
    return '';
  }
}
function visitId() {
  let id = localStorage.getItem('uq_visit');
  if (!id) {
    id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    localStorage.setItem('uq_visit', id);
  }
  return id;
}
let playedFor = 0; // segundos jogados que ainda não foram contados
function countVisit(what) {
  try {
    if (!online || TESTING || localStorage.getItem('uq_dono')) return;
    fetch('/api/visita', {
      method: 'POST',
      keepalive: true, // sai mesmo com a página fechando
      body: JSON.stringify({ who: visitId(), os: OS, app: installed, from: cameFrom(), ...what }),
    }).catch(() => {});
  } catch (e) {}
}
/* ao sair ou trocar de app: manda o tempo jogado e até que dia chegou */
function countTime() {
  const minutes = Math.round(playedFor / 6) / 10;
  if (minutes < 0.1) return;
  playedFor = 0;
  countVisit({ minutes, best: day });
}
countVisit({ opens: 1 });
document.addEventListener('visibilitychange', () => document.hidden && countTime());
addEventListener('pagehide', countTime);
