'use strict';
// Aviso automático de erro: manda pro Worker (src/worker.js) o que quebrou no aparelho de alguém.
// Vai só a versão, a mensagem, o ponto do código e o navegador. Nada de nome, recorde ou partida.

const REPORT_MAX = 5; // por visita
const reported = new Set();
const online = /\.(workers|pages)\.dev$/.test(location.hostname);
const versionName = () => document.querySelector('#screen h1 small')?.textContent || '?';

/* devolve true se o aviso saiu daqui (erro repetido não vai de novo) */
function reportError(message, stack) {
  const msg = String(message || '').slice(0, 200);
  // "Script error." é de extensão ou de outro site: não dá pra saber nada dele
  if (!online || !msg || msg.startsWith('Script error') || reported.size >= REPORT_MAX)
    return false;
  if (reported.has(msg)) return true;
  reported.add(msg);
  const at = String(stack || '')
    .split(location.origin)
    .join('')
    .slice(0, 600);
  fetch('/api/erro', {
    method: 'POST',
    keepalive: true, // sai mesmo se a pessoa fechar a página
    body: JSON.stringify({ version: versionName(), msg, at }),
  }).catch(() => {});
  return true;
}
addEventListener('error', (e) => reportError(e.message, e.error?.stack || e.filename));
addEventListener('unhandledrejection', (e) =>
  reportError(e.reason?.message || e.reason, e.reason?.stack),
);
