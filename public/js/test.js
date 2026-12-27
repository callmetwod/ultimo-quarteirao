'use strict';
// Botões de teste: disparam os acontecimentos na hora. Só existem no link de teste (dev) e com ?teste no
// endereço; no link principal este arquivo não faz nada.

if (/^(dev-|localhost)/.test(location.hostname) && location.search.includes('teste')) {
  const busy = () => heli || alarm || crate;
  /* helicóptero e caixa só vêm de dia */
  const sunny = (start) => () => {
    if (time < 0.27 || time > 0.6) time = 0.4;
    return start();
  };
  const TESTS = {
    Helicóptero: sunny(startHeli),
    Caixa: sunny(startCrate),
    Alarme: startAlarm,
    'Cortar luz': () => (P.ev.luz = 0) == 0,
    'Cortar água': () => (P.ev.agua = 0) == 0,
    Chuva: () => (setRain(true), (weatherT = 90)),
    Anoitecer: () => (time = 0.78),
  };
  const bar = document.createElement('div');
  bar.style.cssText =
    'position:fixed;left:8px;top:64px;z-index:5;display:flex;flex-direction:column;gap:4px;align-items:flex-start';
  const button = (name, run) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.style.cssText =
      'font:600 12px sans-serif;padding:7px 9px;border:0;border-radius:6px;background:#f4b62ccc;color:#111';
    b.onclick = (e) => {
      e.stopPropagation();
      run();
    };
    for (const ev of ['pointerdown', 'touchstart'])
      b.addEventListener(ev, (e) => e.stopPropagation());
    return b;
  };
  const list = document.createElement('div');
  list.style.cssText = 'display:none;flex-direction:column;gap:4px;align-items:flex-start';
  for (const [name, start] of Object.entries(TESTS))
    list.append(
      button(name, () => {
        list.style.display = 'none';
        if (!running || paused) return;
        const event = start == TESTS.Alarme || /^(Heli|Caixa)/.test(name);
        if (event && busy()) return say('Espere o acontecimento atual acabar');
        if (!start()) say('Não deu aqui. Ande um pouco e tente de novo');
      }),
    );
  bar.append(
    button('Teste', () => (list.style.display = list.style.display == 'none' ? 'flex' : 'none')),
    list,
  );
  document.body.append(bar);
}
