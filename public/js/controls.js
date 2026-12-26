'use strict';
// Toque, botões e teclado

let joy = { x: 0, y: 0 },
  joyId = null,
  look = null,
  camYaw = 0,
  camPitch = 0.36;
const keys = {};
const st = $('stick');
function joyMove(e) {
  const r = st.getBoundingClientRect();
  let x = (e.clientX - r.x - r.width / 2) / 45,
    y = (e.clientY - r.y - r.height / 2) / 45;
  const l = Math.hypot(x, y);
  if (l > 1) {
    x /= l;
    y /= l;
  }
  joy = { x, y };
  $('knob').style.transform = `translate(${x * 38}px,${y * 38}px)`;
}
st.onpointerdown = (e) => {
  joyId = e.pointerId;
  st.setPointerCapture(joyId);
  joyMove(e);
};
st.onpointermove = (e) => {
  if (e.pointerId == joyId) joyMove(e);
};
st.onpointerup = st.onpointercancel = () => {
  joyId = null;
  joy = { x: 0, y: 0 };
  $('knob').style.transform = '';
};
const cv = R.domElement,
  ray = new THREE.Raycaster();
cv.onpointercancel = () => (look = null);
cv.onpointerdown = (e) => {
  look = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
  cv.setPointerCapture(e.pointerId);
};
cv.onpointermove = (e) => {
  if (!look || e.pointerId != look.id) return;
  const dx = e.clientX - look.x;
  camYaw -= dx * 0.008 * opts.sens;
  camPitch = opts.fp
    ? clamp(camPitch + (e.clientY - look.y) * 0.005 * opts.sens, -0.9, 1.15)
    : clamp(camPitch + (e.clientY - look.y) * 0.004 * opts.sens, 0.05, 0.85);
  look.moved += Math.abs(dx) + Math.abs(e.clientY - look.y);
  look.x = e.clientX;
  look.y = e.clientY;
};
cv.onpointerup = (e) => {
  if (look && look.moved < 8 && openCont && openCont.stock) {
    ray.setFromCamera(
      { x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 },
      C,
    );
    const hit = ray.intersectObjects(openCont.stock.children, true)[0];
    if (hit) {
      let m = hit.object;
      while (m.parent !== openCont.stock) m = m.parent;
      const it = openCont.items[m.userData.i];
      if (it && take(it)) {
        openCont.items.splice(m.userData.i, 1);
        say('Pegou: ' + D[it.id].n);
        snd('pick', 0.6);
        restock(openCont);
        refreshLook();
        show();
      } else it && say(noRoom(it));
    }
  }
  look = null;
};
const press = (id, fn) =>
  ($(id).onpointerdown = (e) => {
    e.preventDefault();
    fn();
  });
press('bHit', attack);
press('bPush', push);
press('bUse', use);
press('bPlace', () => confirmPlacing());
press('bTurn', () => placing && (placing.turn = !placing.turn));
press('bNoPlace', () => cancelPlacing());
press('bDrag', toggleDrag);
press('bDrop', drop);
press('wakeBtn', () => wake('Você levantou'));
press('bItem', useHeld);
press('bStow', stow);
press('gbtn', struggle);
function toggleBag() {
  if (grab) return;
  if (bagOpen) closePanel();
  else {
    closePanel();
    bagOpen = true;
    openedAt = performance.now();
    show();
    snd('bag', 0.5);
  }
}
press('bBag', toggleBag);
press('bRun', () => {
  P.run = !P.run;
  if (P.run) P.sneak = false;
  marks();
});
press('bSneak', () => {
  P.sneak = !P.sneak;
  if (P.sneak) P.run = false;
  marks();
});
function marks() {
  $('bRun').classList.toggle('on', P.run);
  $('bSneak').classList.toggle('on', P.sneak);
}
addEventListener('keydown', (e) => {
  // no menu, na abertura ou escrevendo o nome, tecla não mexe no personagem
  if (!running || e.target.tagName == 'INPUT') return;
  // conversa aberta: só os botões dela fecham
  if ((e.code == 'Escape' || e.code == 'KeyP') && $('talk').hidden) paused ? resume() : pause();
  if (paused) return;
  keys[e.code] = 1;
  if (e.code == 'KeyE') use();
  if (e.code == 'Space') attack();
  if (e.code == 'KeyF') push();
  if (e.code == 'KeyG') drop();
  if (e.code == 'KeyI') toggleBag();
});
addEventListener('keyup', (e) => (keys[e.code] = 0));
