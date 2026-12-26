'use strict';
// Caixa de conversa: bilhetes e falas que esperam resposta

/* caixa de conversa: o jogo espera você responder */
function ask(who, text, choices) {
  paused = true;
  $('msg').textContent = '';
  joyId = look = null;
  joy = { x: 0, y: 0 };
  $('knob').style.transform = '';
  $('talkWho').textContent = who;
  $('talkText').textContent = text;
  $('talkBtns').replaceChildren(
    ...choices.map(([label, then]) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = () => {
        $('talk').hidden = true;
        paused = false;
        if (then) then();
      };
      return b;
    }),
  );
  $('talk').hidden = false;
}
