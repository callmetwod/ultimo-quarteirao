'use strict';
// Loop principal, câmera e ciclo de jogo

let running = false,
  time = 0.3,
  day = 1,
  spawnT = 30,
  last = 0,
  stepT = 0,
  walk = 0;
const isWide = () => innerWidth > innerHeight;
const defaultPitch = () => (isWide() ? 0.2 : 0.36);
let wasWide = isWide();
addEventListener('resize', () => {
  if (wasWide == isWide()) return;
  wasWide = isWide();
  camPitch = defaultPitch();
});
const camPos = new THREE.Vector3(),
  camAt = new THREE.Vector3();
const warm = new THREE.Color(0x8a6a52);
function update(dt) {
  time += dt / 420;
  if (time >= 1) {
    time -= 1;
    day++;
    say('Dia ' + day + '. Você sobreviveu à noite.');
    newSurvivor();
  }
  const night = time > 0.78 || time < 0.22;
  const light = clamp(Math.sin(((time - 0.2) * Math.PI) / 0.62) * 1.6, 0, 1);
  hemi.intensity = 0.3 + 0.35 * light;
  sun.intensity = 0.12 + 0.7 * light;
  S.background.setHSL(0.56, 0.11, 0.07 + 0.38 * light);
  // amanhecer e entardecer puxam pro laranja
  const dusk = light > 0 && light < 1 ? Math.sin(light * Math.PI) : 0;
  sun.color.setHSL(0.09, 0.55 + dusk * 0.4, 0.78 - dusk * 0.18);
  if (dusk) S.background.lerp(warm, dusk * 0.35);
  S.fog.color.copy(S.background);
  if (raining) sun.intensity *= 0.5;
  if (gen.on) lamp.intensity = 1.1 - light * 0.75; // de dia a lâmpada quase some
  spawnT -= dt;
  if (spawnT <= 0) {
    spawnT = night ? 7 : 22;
    const alive = zombies.filter((q) => !q.dead).length;
    if (alive < Math.min(80, 44 + day * 5 + (night ? 10 : 0))) spawnZ(night && Math.random() < 0.6);
  }
  P.food = Math.max(0, P.food - dt * 0.13);
  P.water = Math.max(0, P.water - dt * 0.19);
  if (P.food <= 0 || P.water <= 0) P.hp -= dt * 0.8;
  else if (P.food > 50 && P.water > 50) P.hp = Math.min(100, P.hp + dt * 0.25);
  if (raining) spawnT += dt * 0.3;
  P.cd -= dt;
  P.swing -= dt;
  P.grace -= dt;
  P.shove -= dt;
  if (P.bleed) P.hp -= dt * 0.6;
  if (P.inf) {
    const before = P.inf;
    P.inf -= dt;
    if (before > 45 && P.inf <= 45) say('Febre. As mãos estão tremendo');
    if (before > 20 && P.inf <= 20) say('Está difícil enxergar...');
    if (P.inf <= 0) {
      die(true);
      return;
    }
    const k = 1 - P.inf / 75;
    R.domElement.style.filter = `sepia(${k * 0.7}) hue-rotate(${k * 55}deg) blur(${P.inf < 20 ? (20 - P.inf) * 0.12 : 0}px)`;
  }
  if (grab) {
    if (grab.eating) P.hp -= dt * (grab.list.length > 2 ? 20 : 12);
    else grab.t -= dt;
    grab.p = Math.max(0, grab.p - dt * 10);
    // sendo comido, a barra vermelha passa a mostrar a vida
    const left = grab.eating ? P.hp : (grab.t / grab.max) * 100;
    $('gt').style.width = clamp(left, 0, 100) + '%';
    $('gp').style.width = clamp((grab.p / grab.need) * 100, 0, 100) + '%';
    if (!grab.eating && grab.t <= 0) bite();
  }
  /* movimento */
  let ix = joy.x + (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0),
    iy = joy.y + (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
  if (keys.ArrowLeft) camYaw += dt * 2;
  if (keys.ArrowRight) camYaw -= dt * 2;
  const mag = Math.min(1, Math.hypot(ix, iy));
  if (mag > 0.12 && !openCont && !grab) {
    const w = load(),
      running_ =
        P.run &&
        iy < -0.3 &&
        P.st > 5 &&
        !P.sprain &&
        !(P.inf && P.inf < 30) &&
        w < 18 &&
        !P.drag &&
        !(P.hands[0] && P.hands[0].id == 'tabua');
    let sp = running_ ? 4.2 : P.sneak ? 1.4 : 2.5;
    sp *= clamp(1 - (w - 8) * 0.025, 0.45, 1);
    if (P.drag) sp = 1.1;
    if (P.sprain) sp *= 0.65;
    if (iy > 0.3) sp *= 0.65;
    if (running_) P.st = Math.max(0, P.st - dt * 14);
    const a = camYaw + Math.atan2(-ix, -iy);
    collide(P, 0.28, Math.sin(a) * sp * mag * dt, Math.cos(a) * sp * mag * dt);
    walk += dt * sp * 3.4;
    stepT -= dt;
    if (stepT <= 0) {
      stepT = running_ ? 0.3 : P.sneak ? 0.7 : 0.55;
      if (P.drag) din(0.5);
      stepHazards(running_);
      noise(running_ ? 9 : P.sneak ? 1 : P.drag ? 10 : 3.5);
      snd('step', running_ ? 0.5 : P.sneak ? 0.08 : 0.28);
      if (P.drag) snd('drag', 0.5, 0.7);
    }
  } else walk = 0;
  P.st = Math.min(
    maxStamina(),
    P.st + dt * (mag > 0.12 ? 6 : 13) * (P.water > 25 && P.food > 25 ? 1 : 0.4),
  );
  if (!openCont && !grab) P.yaw = camYaw;
  if (P.drag) {
    const o = P.drag;
    o.x = P.x + Math.sin(P.yaw) * 0.85;
    o.z = P.z + Math.cos(P.yaw) * 0.85;
    o.g.position.set(o.x, 0, o.z);
  }
  clock += dt;
  survivalTick(dt);
  shelterTick(dt);
  memoryTick(dt);
  updateZ(dt, night);
  survivorsTick(dt);
  gunsTick(dt);
  weatherTick(dt);
  tipsTick(dt);
  for (const o of doors)
    if (o.leaf) o.leaf.rotation.y += (doorAngle(o) - o.leaf.rotation.y) * Math.min(1, dt * 7);
  for (const o of conts)
    if (o.door)
      o.door.rotation.y += ((o.open ? -1.9 : 0) - o.door.rotation.y) * Math.min(1, dt * 9);
  if (P.hp <= 0) die();
}
const blocked = (x, z) =>
  solids.some(
    (o) =>
      (o.wall || (o.type && !passable(o))) &&
      Math.abs(x - o.x) < o.hw + 0.12 &&
      Math.abs(z - o.z) < o.hd + 0.12,
  );
/* casa onde o jogador está: a câmera não passa das paredes nem do forro */
function roomOf(x, z) {
  return HOUSES.find((h) => x > h.x0 + 0.4 && x < h.x1 - 0.4 && z > h.z0 + 0.4 && z < h.z1 - 0.4);
}
const inRoom = (h, x, z) => !h || (x > h.x0 + 0.62 && x < h.x1 - 0.62 && z > h.z0 + 0.62 && z < h.z1 - 0.62);
function shoulder() {
  hideSigns();
  const room = roomOf(P.x, P.z),
    free = (x, z) => !blocked(x, z) && inRoom(room, x, z),
    top = room ? WH - 0.22 : 9;
  if (grab) {
    const mx = P.x + Math.sin(camYaw) * 0.4,
      mz = P.z + Math.cos(camYaw) * 0.4,
      y = camYaw + Math.PI + 1.1;
    let d = 0;
    while (d < 2.5 && free(mx + Math.sin(y) * (d + 0.1), mz + Math.cos(y) * (d + 0.1))) d += 0.1;
    camPos.set(mx + Math.sin(y) * d, Math.min(top, 2.3 + (2.5 - d) * 0.5), mz + Math.cos(y) * d);
    camAt.set(mx, 1.05, mz);
    return;
  }
  const fx = Math.sin(camYaw),
    fz = Math.cos(camYaw);
  // deitado: enquadramento "por cima do ombro", personagem à esquerda e olhar quase reto
  const wide = isWide();
  const reach = wide ? (room ? 0.65 : 0.8) : 0.6;
  // anda pro lado aos poucos, pra não pular por cima de uma parede fina
  let side = 0;
  while (side < reach && free(P.x - fz * (side + 0.1), P.z + fx * (side + 0.1))) side += 0.1;
  const px = P.x - fz * side,
    pz = P.z + fx * side,
    py = (wide ? 1.65 : 1.95) - (P.sneak ? 0.3 : 0),
    aiming = !!gunInHands(),
    len = (wide ? 2.8 : 3.3) - (aiming ? 0.6 : 0),
    full = len * Math.cos(camPitch);
  let d = 0;
  while (d < full && free(px - fx * (d + 0.1), pz - fz * (d + 0.1))) d += 0.1;
  // encostado na parede: a câmera sobe e olha mais pra baixo, pra não perder o personagem
  const tight = Math.max(0, 1.4 - d);
  camPos.set(px - fx * d, Math.min(top, py + len * Math.sin(camPitch) + (full - d) * 0.35 + tight * 0.35), pz - fz * d);
  camAt.set(px + fx * 3, py - Math.tan(camPitch) * 3 - tight * 0.7, pz + fz * 3);
}
let flashT = 0,
  lastHp = 100;
const flash = () => (flashT = 0.35);
// ponto de mira em cima de quem vai levar o tiro
const aimPos = new THREE.Vector3();
function reticle() {
  const w = running && !grab && !openCont && gunInHands(),
    t = w && aimTarget(w),
    el = $('aim');
  el.style.display = t ? 'block' : 'none';
  if (!t) return;
  aimPos.set(t.x, t.down > 0 ? 0.3 : 1.25, t.z).project(C);
  el.style.left = ((aimPos.x + 1) / 2) * innerWidth + 'px';
  el.style.top = ((1 - aimPos.y) / 2) * innerHeight + 'px';
}
/* caminhada, golpe, mira e agachamento do jogador */
function posePlayer() {
  const now = performance.now() / 1000,
    amp = walk ? 0.6 : 0,
    s = Math.sin(walk) * amp,
    carry = (P.hands[0] && P.hands[0].id == 'tabua') || P.drag,
    two = P.hands[0] && D[P.hands[0].id].h == 2,
    gun = gunInHands(),
    hit = P.swing > 0 ? 1 - P.swing / 0.3 : null;
  walkLegs(pm, walk, amp, P.sneak ? 1.1 : 0);
  pm.hips.position.y =
    HIP - (P.sneak ? 0.13 : 0) + (walk ? Math.abs(Math.cos(walk)) * 0.035 - 0.01 : 0);
  let lean = (P.sneak ? 0.35 : 0.05) + Math.sin(now * 1.8) * 0.012,
    twist = s * 0.12,
    frown = 0;
  pm.arms.forEach((a, i) => {
    const held = P.hands[i],
      swingS = i ? s : -s;
    let sh = swingS * 0.9 - (held ? 0.15 : 0),
      el = held ? -0.4 : -0.25 - Math.max(0, -swingS) * 0.4,
      tilt = held && TOOLS[held.id] && !D[held.id].gun ? 0.62 + swingS * 0.15 : undefined;
    if (carry || P.shove > 0 || grab) {
      sh = -1.4;
      el = -0.2;
      if (grab) sh += Math.sin(now * 25 + i * 2) * 0.18;
    } else if (gun && (i == 0 || D[gun.id].h == 2)) {
      sh = reloading ? -0.7 : -1.55;
      el = reloading && i ? -1 : 0;
      tilt = undefined;
    } else if (hit !== null && (i == 0 || two)) {
      // levanta, desce com força e volta
      const key = (a0, a1, a2, a3) =>
        hit < 0.2
          ? a0 + ((a1 - a0) * hit) / 0.2
          : hit < 0.55
            ? a1 + ((a2 - a1) * (hit - 0.2)) / 0.35
            : a2 + ((a3 - a2) * (hit - 0.55)) / 0.45;
      sh = key(sh, -2.55, -0.95, sh);
      el = key(el, -1.05, -0.12, el);
      if (tilt !== undefined) tilt = key(tilt, -0.75, 2.15, tilt);
      if (i == 0) {
        twist = key(twist, -0.45, 0.45, twist);
        lean = key(lean, lean, lean + 0.22, lean);
        frown = 1;
      }
    }
    setArm(a, sh, el, tilt);
    a.p.rotation.z = (i ? 1 : -1) * (two && i == 0 ? 0.05 : 0.14);
  });
  pm.spine.rotation.set(lean, twist, 0);
  pm.neck.rotation.set(-lean * 0.6, -twist, 0);
  const blink = now % 2.4 < 0.11;
  pm.lids.forEach((l) => (l.visible = blink));
  pm.brows.forEach((b) => {
    b.rotation.z = b.userData.d * 0.3 * (frown || grab ? 1 : 0);
  });
}
function draw(dt) {
  if (P.hp < lastHp - 3) flash();
  lastHp = P.hp;
  flashT = Math.max(0, flashT - dt);
  // vermelho ao apanhar e um pulso quando a vida está no fim
  const low = running && P.hp < 30 ? 0.25 + Math.sin(performance.now() / 220) * 0.12 : 0;
  $('hurt').style.opacity = Math.max(low, flashT * 1.8);
  const g = pm.g;
  g.position.set(P.x, 0, P.z);
  g.rotation.y = P.yaw;
  posePlayer();
  /* câmera */
  if (openCont) {
    const o = openCont,
      f = o.g.rotation.y;
    const h = roomOf(o.x + Math.sin(f) * 0.6, o.z + Math.cos(f) * 0.6);
    let d = 0.8;
    while (d < 3.1 && inRoom(h, o.x + Math.sin(f) * (d + 0.1), o.z + Math.cos(f) * (d + 0.1))) d += 0.1;
    camPos.set(o.x + Math.sin(f) * d, h ? WH - 0.25 : 2.7, o.z + Math.cos(f) * d);
    camAt.set(o.x, 0.95, o.z);
    offsetView();
  } else {
    shoulder();
    if (bagOpen || trading) offsetView();
  }
  C.position.lerp(camPos, Math.min(1, dt * 14));
  // dentro de casa abre um pouco o ângulo, pra caber o cômodo
  const indoors_ = !!roomOf(P.x, P.z),
    fov = (C.aspect < 1 ? 64 : 46) + (indoors_ && !openCont ? 10 : 0);
  if (Math.abs(C.fov - fov) > 0.05) {
    C.fov += (fov - C.fov) * Math.min(1, dt * 6);
    C.updateProjectionMatrix();
  }
  const here = roomOf(P.x, P.z),
    daylight = clamp(Math.sin(((time - 0.2) * Math.PI) / 0.62) * 1.6, 0, 1);
  roomLight.intensity = here ? 0.16 + 0.5 * daylight : 0;
  if (here) roomLight.position.set((here.x0 + here.x1) / 2, WH - 0.45, (here.z0 + here.z1) / 2);
  C.lookAt(camAt);
  if (shakeAmount) {
    C.position.x += rnd(-1, 1) * shakeAmount * 0.3;
    C.position.y += rnd(-1, 1) * shakeAmount * 0.3;
    C.rotation.x += rnd(-1, 1) * shakeAmount * 0.05;
  }
  fxTick(paused ? 0 : dt);
  sceneryTick(dt);
  hudTick();
  reticle();
  // encostado na parede a câmera chega perto demais: esconde o personagem
  pm.g.visible = !openCont && Math.hypot(C.position.x - P.x, C.position.y - 1.5, C.position.z - P.z) > 0.6;
  sun.position.set(P.x + 8, 9, P.z + 5);
  sun.target.position.set(P.x, 0, P.z);
  $('hp').style.width = clamp(P.hp, 0, 100) + '%';
  $('en').style.width = P.st + '%';
  $('fo').style.width = P.food + '%';
  $('wa').style.width = P.water + '%';
  $('sl').style.width = P.sleep + '%';
  const h = (time * 24) | 0,
    m = ((((time * 24) % 1) * 6) | 0) * 10;
  $('info').textContent =
    'Dia ' +
    day +
    ' · ' +
    String(h).padStart(2, '0') +
    ':' +
    String(m).padStart(2, '0') +
    ' · ' +
    P.kills +
    ' mortos' +
    (P.base === null || inBase()
      ? ''
      : ' · base ' + Math.round(Math.hypot(baseCenter().x - P.x, baseCenter().z - P.z)) + ' m');
  const t = target();
  $('uTxt').textContent = label(t);
  $('bUse').classList.toggle('off', !t);
  const held = P.hands[0] || P.hands[1];
  $('bDrop').style.display = held ? '' : 'none';
  if (held) $('dTxt').textContent = held.id == 'tabua' ? 'Largar tábua' : 'Largar';
  const item = usable(),
    keep = stowLabel();
  const loadable = gunInHands() && canReload(gunInHands());
  $('bItem').style.display = item || loadable ? '' : 'none';
  if (loadable) $('iTxt').textContent = reloading ? 'Recarregando' : 'Recarregar';
  else if (item) $('iTxt').textContent = useLabel(item);
  $('bStow').style.display = keep ? '' : 'none';
  if (keep) $('sTxt').textContent = keep;
  const wp = P.hands.find((i) => i && D[i.id].dmg);
  const gw = gunInHands(),
    box_ = gw && ammoFor(gw);
  $('aTxt').textContent = gw
    ? 'Atirar ' + gw.load + '/' + (box_ ? box_.uses : 0)
    : wp
      ? D[wp.id].n.split(' ')[0]
      : 'Socar';
  $('bDrag').style.display =
    P.drag ||
    (!held &&
      nearest(
        conts.filter((o) => o.k.move),
        1.7,
      ))
      ? ''
      : 'none';
  $('state').textContent = [
    P.inf ? 'INFECTADO ' + Math.ceil(P.inf) + 's' : '',
    P.bleed ? 'Sangrando' : '',
    P.scratch ? 'Arranhado' : '',
    P.sprain ? 'Pé torcido' : '',
    P.sleep < 25 ? 'Com sono' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  $('gTxt').textContent = P.drag ? 'Soltar móvel' : 'Arrastar';
  R.render(S, C);
}
function die(turned) {
  const eaten = grab && grab.eating;
  running = false;
  wake();
  clearSave();
  $('new').hidden = true;
  endGrab();
  closePanel();
  let b = 0;
  try {
    b = +localStorage.getItem('uq_best') || 0;
    localStorage.setItem('uq_best', Math.max(b, day));
  } catch (e) {}
  const sc = $('screen');
  sc.style.display = 'flex';
  sc.querySelector('h1').textContent = turned
    ? 'Você virou um deles'
    : eaten
      ? 'Você foi devorado'
      : 'Você morreu';
  sc.querySelector('p').textContent =
    'Sobreviveu até o dia ' + day + ' e derrubou ' + P.kills + ' zumbis.';
  sc.querySelector('ul').style.display = 'none';
  $('best').textContent = 'Recorde anterior: ' + (b ? 'dia ' + b : 'nenhum');
  $('go').textContent = 'Jogar de novo';
  $('go').onclick = restart;
}
let saveT = 5;
function loop(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0);
  last = t;
  if (running && !paused) {
    // dormindo, o tempo passa acelerado, com os zumbis andando do mesmo jeito
    for (let i = sleeping ? 10 : 1; i > 0 && running; i--) {
      update(sleeping ? 0.05 : dt);
      if (sleeping) checkWake();
      if (!sleeping) break;
    }
    if ((saveT -= dt) <= 0) {
      saveT = 5;
      saveGame();
    }
    if (msgT > 0 && (msgT -= dt) <= 0) $('msg').textContent = '';
  }
  ambientTick(dt);
  draw(dt);
  requestAnimationFrame(loop);
}
function reset() {
  while (S.children.length) S.remove(S.children[0]);
  S.add(hemi, sun, sun.target, roomLight);
  solids = [];
  conts = [];
  doors = [];
  drops = [];
  zombies = [];
  builds = [];
  furnitureCount = 0;
  pm = null;
  closePanel();
  Object.assign(P, {
    x: -10,
    z: -3,
    yaw: Math.PI,
    hp: 100,
    food: 80,
    water: 80,
    hands: [null, null],
    wear: { legs: mk('jeans'), torso: null, hands: null, back: null, sling: null, holster: null },
    cd: 0,
    swing: 0,
    run: false,
    sneak: false,
    drag: null,
    kills: 0,
    st: 100,
    inf: 0,
    sleep: 100,
    scratch: 0,
    sprain: 0,
    base: null,
    rep: 0,
    bleed: false,
    grace: 0,
    seen: ['c0'],
  });
  grab = null;
  wake();
  sleepWarn = 0;
  reloading = null;
  raining = false;
  S.fog.near = 14;
  S.fog.far = 42;
  weatherT = rnd(120, 300);
  resume();
  dinTotal = 0;
  dinLast = -99;
  $('grab').style.display = 'none';
  camPitch = defaultPitch();
  R.domElement.style.filter = '';
  $('bRun').classList.remove('on');
  $('bSneak').classList.remove('on');
  time = 0.3;
  day = 1;
  spawnT = 30;
  camYaw = Math.PI;
  build();
  buildScenery();
  buildFx();
  makeGrid();
  refreshLook();
  for (let i = 0; i < 52; i++) spawnZ(false);
  pm.g.position.set(P.x, 0, P.z);
  C.position.set(P.x, 4.6, P.z + 4.4);
}
function restart() {
  reset();
  start();
}
const installable = /\.(workers|pages)\.dev$/.test(location.hostname);
function start() {
  if (installable && matchMedia('(pointer:coarse)').matches)
    document.documentElement.requestFullscreen?.().catch(() => {});
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    AC.resume();
    loadSounds();
    startAmbient();
  } catch (e) {}
  $('screen').style.display = 'none';
  running = true;
  say(loaded ? 'Jogo carregado. Dia ' + day : 'Ache o galpão: lá tem martelo e pregos.');
  loaded = false;
}
try {
  const b = +localStorage.getItem('uq_best');
  if (b) $('best').textContent = 'Seu recorde: dia ' + b;
} catch (e) {}
reset();
setupMenu();
requestAnimationFrame(loop);

if (installable && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('sw.js').catch(() => {});
