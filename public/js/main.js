'use strict';
// Loop principal, câmera e ciclo de jogo

let running = false,
  time = 0.3,
  day = 1,
  spawnT = 30,
  last = 0,
  stepT = 0,
  walk = 0;
// como o jogador está se movendo de verdade (pra animação não patinar)
const moveNow = { v: 0, fwd: 1, side: 0 };
const isWide = () => innerWidth > innerHeight;
const SPAWN = { x: -10, z: -9 }; // sala da primeira casa
const defaultPitch = () => (opts.fp ? 0.08 : isWide() ? 0.2 : 0.36);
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
  if (MAP == 'ravena') {
    taleTick(dt);
    // a história abriu uma conversa ou chegou no fim
    if (!running || paused) return;
  }
  if (time >= 1) {
    time -= 1;
    day++;
    say('Dia ' + day + '. Você sobreviveu à noite.');
    newSurvivor();
  }
  const night = time > 0.78 || time < 0.22;
  const light = clamp(Math.sin(((time - 0.2) * Math.PI) / 0.62) * 1.6, 0, 1);
  // a noite do cerco é escura, mas dá pra ver quem vem
  hemi.intensity = 0.3 + 0.35 * light + (MAP == 'ravena' && night ? 0.3 : 0);
  sun.intensity = 0.12 + 0.7 * light;
  S.background.setHSL(0.56, 0.11, 0.07 + 0.38 * light);
  // amanhecer e entardecer puxam pro laranja
  const dusk = light > 0 && light < 1 ? Math.sin(light * Math.PI) : 0;
  sun.color.setHSL(0.09, 0.55 + dusk * 0.4, 0.78 - dusk * 0.18);
  if (dusk) S.background.lerp(warm, dusk * 0.35);
  S.fog.color.copy(S.background);
  if (raining) sun.intensity *= 0.5;
  if (gen.on) lamp.intensity = 1.1 - light * 0.75; // de dia a lâmpada quase some
  hordeTick(dt);
  spawnT -= dt;
  if (MAP == 'bairro' && spawnT <= 0) {
    spawnT = night ? 7 : 22;
    relocateFar();
    const alive = zombies.filter((q) => !q.dead).length;
    if (alive < Math.min(64, 34 + day * 4 + (night ? 8 : 0))) spawnZ(night && Math.random() < 0.6);
  }
  // a cada dia o corpo cobra um pouco mais (até metade a mais)
  const toll = 1 + Math.min(0.5, (day - 1) * 0.08);
  P.food = Math.max(0, P.food - dt * 0.13 * toll);
  P.water = Math.max(0, P.water - dt * 0.19 * toll);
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
    const a = camYaw + Math.atan2(-ix, -iy),
      x0 = P.x,
      z0 = P.z;
    collide(P, 0.28, Math.sin(a) * sp * mag * dt, Math.cos(a) * sp * mag * dt);
    const dx = P.x - x0,
      dz = P.z - z0,
      went = Math.hypot(dx, dz);
    moveNow.v = went / (dt || 1);
    if (went > 1e-4) {
      moveNow.fwd = (dx * Math.sin(camYaw) + dz * Math.cos(camYaw)) / went;
      moveNow.side = (dx * Math.cos(camYaw) - dz * Math.sin(camYaw)) / went;
      const foot = Math.floor(walk / Math.PI);
      walk += stepPhase(moveNow.v, went);
      // o som toca quando o pé encosta no chão
      if (Math.floor(walk / Math.PI) != foot) snd('step', running_ ? 0.5 : P.sneak ? 0.08 : 0.28);
    }
    stepT -= dt;
    if (stepT <= 0) {
      stepT = running_ ? 0.3 : P.sneak ? 0.7 : 0.55;
      if (P.drag) din(0.5);
      stepHazards(running_);
      noise(running_ ? 9 : P.sneak ? 1 : P.drag ? 10 : 3.5);
      if (P.drag) snd('drag', 0.5, 0.7);
    }
  } else moveNow.v = 0;
  P.st = Math.min(
    maxStamina(),
    P.st + dt * (mag > 0.12 ? 6 : 13) * (P.water > 25 && P.food > 25 ? 1 : 0.4),
  );
  if (!openCont && !grab) P.yaw = camYaw;
  if (P.drag) {
    const o = P.drag;
    solidsMoved();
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
  if (MAP == 'bairro') {
    weatherTick(dt);
    tipsTick(dt);
  }
  tutorialTick();
  for (const o of doors)
    if (o.leaf) o.leaf.rotation.y += (doorAngle(o) - o.leaf.rotation.y) * Math.min(1, dt * 7);
  for (const o of conts)
    if (o.door)
      o.door.rotation.y += ((o.open ? -1.9 : 0) - o.door.rotation.y) * Math.min(1, dt * 9);
  if (P.hp <= 0) die();
}
const blocked = (x, z) =>
  solidsNear(x, z).some(
    (o) =>
      (o.wall || (o.type && !passable(o))) &&
      Math.abs(x - o.x) < o.hw + 0.12 &&
      Math.abs(z - o.z) < o.hd + 0.12,
  );
/* casa onde o jogador está: a câmera não passa das paredes nem do forro */
function roomOf(x, z) {
  return HOUSES.find((h) => x > h.x0 + 0.4 && x < h.x1 - 0.4 && z > h.z0 + 0.4 && z < h.z1 - 0.4);
}
const inRoom = (h, x, z) =>
  !h || (x > h.x0 + 0.62 && x < h.x1 - 0.62 && z > h.z0 + 0.62 && z < h.z1 - 0.62);
// com arma, a câmera abaixa pra mira (o centro da tela) alcançar o peito e a cabeça
const aimPitch = () =>
  opts.fp ? camPitch : clamp(camPitch - (isWide() ? 0.12 : 0.24), -0.25, 0.6);
const aimDrop = () =>
  opts.fp ? camPitch : clamp(Math.atan(Math.tan(aimPitch()) * 0.6), -0.3, 0.5);
/* 1ª pessoa: a câmera fica nos olhos do personagem */
const firstPerson = () => opts.fp && !openCont && running;
function eyes() {
  hideSigns();
  const fx = Math.sin(camYaw),
    fz = Math.cos(camYaw),
    y = P.sneak ? 1.24 : 1.57;
  // balanço leve da cabeça no passo
  camPos.set(
    P.x + fx * 0.06,
    y - Math.abs(Math.cos(walk)) * (P.gk || 0) * (moveNow.v > 3.2 ? 0.05 : 0.025),
    P.z + fz * 0.06,
  );
  if (grab) {
    // agarrado: a cabeça recua um pouco e encara quem está mordendo
    const q = grab.list[0],
      d = Math.hypot(q.x - P.x, q.z - P.z) || 1,
      ux = (q.x - P.x) / d,
      uz = (q.z - P.z) / d;
    camPos.set(P.x - ux * 0.24, y, P.z - uz * 0.24);
    camAt.set(q.x, 1.36, q.z);
  } else camAt.set(camPos.x + fx * 3, y - Math.tan(camPitch) * 3, camPos.z + fz * 3);
}
// menu inicial: passeio devagar pela rua
function tour() {
  const x = -10 + Math.sin(performance.now() / 16000) * 13;
  camPos.set(x, 3.4, 1.5);
  camAt.set(x + 7, 1.2, -4);
  C.position.copy(camPos);
}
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
  const reach = wide ? (room ? 0.65 : 0.8) : 0.35;
  // anda pro lado aos poucos, pra não pular por cima de uma parede fina
  let side = 0;
  while (side < reach && free(P.x - fz * (side + 0.1), P.z + fx * (side + 0.1))) side += 0.1;
  const px = P.x - fz * side,
    pz = P.z + fx * side,
    py = (wide ? 1.65 : 2.15) - (P.sneak ? 0.3 : 0),
    aiming = !!gunInHands(),
    pitch = aiming ? aimPitch() : camPitch,
    // em pé a tela é estreita: a câmera fica mais longe pra mostrar o que vem dos lados
    len = (wide ? 2.8 : 4.8) - (aiming ? (wide ? 0.6 : 1) : 0),
    full = len * Math.cos(pitch);
  let d = 0;
  while (d < full && free(px - fx * (d + 0.1), pz - fz * (d + 0.1))) d += 0.1;
  // encostado na parede: a câmera sobe e olha mais pra baixo, pra não perder o personagem
  const tight = Math.max(0, 1.4 - d);
  camPos.set(
    px - fx * d,
    Math.min(top, py + len * Math.sin(pitch) + (full - d) * 0.35 + tight * 0.35),
    pz - fz * d,
  );
  // em pé, olha um pouco mais pra baixo: o personagem sobe e sai de trás dos botões
  const lift = wide ? 0 : 0.35;
  camAt.set(px + fx * 3, py - Math.tan(pitch) * 3 - tight * 0.7 - lift, pz + fz * 3);
}
let flashT = 0,
  lastHp = 100;
const flash = () => (flashT = 0.35);
// pontinho no centro da tela: é pra lá que o tiro vai
function reticle() {
  const w = running && !paused && !grab && !openCont && !bagOpen && !trading && gunInHands(),
    el = $('aim');
  el.style.display = w ? 'block' : 'none';
  if (!w) return;
  const hit = aimShot(w);
  el.className = hit.o ? (hit.head ? 'head' : 'on') : '';
}
const handQ = new THREE.Quaternion(),
  gunQ = new THREE.Quaternion(),
  gunE = new THREE.Euler();
/* caminhada, golpe, mira e agachamento do jogador */
function posePlayer(dt) {
  const now = performance.now() / 1000,
    v = moveNow.v,
    run = v > 3.2,
    carry = (P.hands[0] && P.hands[0].id == 'tabua') || P.drag,
    two = P.hands[0] && D[P.hands[0].id].h == 2,
    gun = gunInHands(),
    hit = P.swing > 0 ? 1 - P.swing / 0.3 : null;
  // entra e sai do passo aos poucos
  P.gk = (P.gk || 0) + (Math.min(1, v) - (P.gk || 0)) * Math.min(1, dt * 12);
  P.kick = Math.max(0, (P.kick || 0) - dt * 2.2);
  gait(pm, walk, { v, k: P.gk, fwd: moveNow.fwd, side: moveNow.side, low: P.sneak ? 0.14 : 0 });
  const s = -Math.cos(walk) * P.gk * (run ? 0.95 : 0.45) * moveNow.fwd;
  let lean = (P.sneak ? 0.35 : run ? 0.22 : 0.05) + Math.sin(now * 1.8) * 0.012,
    twist = s * 0.14,
    frown = 0;
  // pra onde a arma aponta, seguindo a mira pra cima e pra baixo
  const down = gun ? aimDrop() : 0,
    breath = Math.sin(now * 1.8) * 0.012;
  if (gun) twist = run ? 0 : D[gun.id].h == 2 ? -0.55 : -0.25;
  pm.arms.forEach((a, i) => {
    const held = P.hands[i],
      swingS = i ? -s : s;
    let sh = swingS * 0.9 - (held ? 0.15 : 0),
      el = held ? -0.4 : run ? -1.35 : -0.25 - Math.max(0, -swingS) * 0.4,
      tilt = held && TOOLS[held.id] && !D[held.id].gun ? 0.62 + swingS * 0.15 : undefined,
      yaw = 0,
      roll = (i ? 1 : -1) * 0.14;
    if (carry || P.shove > 0 || grab) {
      sh = -1.4;
      el = -0.2;
      if (grab) sh += Math.sin(now * 25 + i * 2) * 0.18;
    } else if (gun && (i == 0 ? held === gun || D[gun.id].h == 2 : D[gun.id].h == 2 || !held)) {
      const long = D[gun.id].h == 2;
      let aim = -Math.PI / 2 + down - P.kick * 0.8;
      yaw = -twist;
      if (reloading) {
        // arma baixa junto do peito enquanto a outra mão carrega
        aim = -Math.PI / 2 + 0.7;
        sh = i ? -0.75 + Math.sin(now * 9) * 0.18 : -0.45;
        el = i ? -1.25 : -1.15;
        roll = i ? -0.55 : 0.15;
      } else if (run) {
        aim = -Math.PI / 2 + 0.75;
        sh = (i ? -0.7 : -0.3) + s * 0.15;
        el = i ? -0.9 : -1.2;
        roll = i ? -0.6 : 0.12;
      } else if (long) {
        // mão direita no gatilho, esquerda embaixo do cano
        sh = (i ? -0.95 : -0.5) + breath - P.kick * 0.35;
        el = i ? -0.2 : -1.1;
        roll = i ? -0.65 : 0.3;
      } else {
        // pistola firme com as duas mãos
        sh = (i ? -1.32 : -1.48) + down * 0.8 + breath - P.kick * 0.5;
        el = i ? -0.38 : -0.06;
        roll = i ? -0.6 : 0.42;
      }
      tilt = i ? undefined : aim + WRIST;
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
      roll = key(roll, roll, i ? -0.4 : 0.25, roll);
      if (i == 0) {
        twist = key(twist, -0.45, 0.45, twist);
        lean = key(lean, lean, lean + 0.22, lean);
        frown = 1;
      }
    } else if (two) {
      // guarda com as duas mãos no cabo
      sh = (i ? -0.85 : -0.38) + s * 0.12 + breath;
      el = i ? -0.3 : -0.95;
      roll = i ? -0.9 : 0.3;
      if (tilt !== undefined) tilt = 0.3 + s * 0.08;
    } else if (tilt !== undefined) {
      sh -= 0.08;
      el = -0.65;
    } else if (held) {
      // item comum: cotovelo dobrado, levando na frente do corpo
      sh = -0.22 + swingS * 0.12 + breath;
      el = -1.3;
      roll = (i ? -1 : 1) * 0.04;
    }
    a.p.rotation.order = 'YXZ';
    setArm(a, sh, el, tilt);
    a.p.rotation.y = yaw;
    a.p.rotation.z = roll;
  });
  pm.spine.rotation.set(lean, twist, 0);
  // o cano aponta exatamente pra onde a mira está, seja qual for a pose dos braços
  if (gun && pm.gun) {
    const aim = reloading ? 0.7 : run ? 0.75 : down - P.kick * 0.8;
    pm.gun.parent.updateWorldMatrix(true, false);
    pm.gun.parent.getWorldQuaternion(handQ);
    gunQ.setFromEuler(gunE.set(aim, P.yaw, 0, 'YXZ'));
    pm.gun.quaternion.copy(handQ.invert().multiply(gunQ));
  }
  // e ele fica sempre em pé, sem girar junto com o braço
  for (const g of pm.level) {
    g.parent.updateWorldMatrix(true, false);
    g.parent.getWorldQuaternion(handQ);
    g.quaternion.copy(handQ.invert().multiply(gunQ.setFromEuler(gunE.set(0, P.yaw, 0, 'YXZ'))));
  }
  pm.neck.rotation.set(-lean * 0.6 + down * 0.6, -twist, 0);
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
  posePlayer(paused ? 0 : dt);
  /* câmera */
  if (openCont) {
    const o = openCont,
      f = o.g.rotation.y;
    const h = roomOf(o.x + Math.sin(f) * 0.6, o.z + Math.cos(f) * 0.6);
    let d = 0.8;
    while (d < 3.1 && inRoom(h, o.x + Math.sin(f) * (d + 0.1), o.z + Math.cos(f) * (d + 0.1)))
      d += 0.1;
    camPos.set(o.x + Math.sin(f) * d, h ? WH - 0.25 : 2.7, o.z + Math.cos(f) * d);
    camAt.set(o.x, 0.95, o.z);
    offsetView();
  } else if (document.body.classList.contains('menu')) cine ? cineTick(dt) : tour();
  else if (opts.fp) {
    eyes();
    if (bagOpen || trading) offsetView();
  } else {
    shoulder();
    if (bagOpen || trading) offsetView();
  }
  // nos olhos a câmera não pode atrasar
  C.position.lerp(camPos, firstPerson() ? 1 : Math.min(1, dt * 14));
  // dentro de casa abre um pouco o ângulo, pra caber o cômodo
  const indoors_ = !!roomOf(P.x, P.z),
    fov = firstPerson()
      ? C.aspect < 1
        ? 74
        : 60
      : (C.aspect < 1 ? 64 : 46) + (indoors_ && !openCont ? (C.aspect < 1 ? 20 : 10) : 0);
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
  chunksTick(dt);
  ravenaTick(paused ? 0 : dt);
  hudTick();
  quickTick();
  reticle();
  // encostado na parede a câmera chega perto demais: esconde o personagem
  pm.g.visible =
    !openCont &&
    (firstPerson() || Math.hypot(C.position.x - P.x, C.position.y - 1.5, C.position.z - P.z) > 0.6);
  // nos olhos o corpo de cima some (as mãos são desenhadas à parte); olhando pra baixo vê as pernas
  pm.spine.visible = !firstPerson();
  sun.position.set(P.x + 8, 9, P.z + 5);
  sun.target.position.set(P.x, 0, P.z);
  // vida, fome e sede ficam; fôlego e sono só aparecem quando importam
  ring('hp', P.hp, true);
  ring('en', P.st, P.st < 99);
  ring('fo', P.food, true);
  ring('wa', P.water, true);
  ring('sl', P.sleep, P.sleep < 50);
  const h = (time * 24) | 0,
    m = ((((time * 24) % 1) * 6) | 0) * 10;
  $('info').textContent =
    'Dia ' +
    day +
    ' · ' +
    String(h).padStart(2, '0') +
    ':' +
    String(m).padStart(2, '0') +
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
  $('bHit').classList.toggle('lbl', !!gw); // a legenda só importa com a munição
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
    hordeOn() ? 'HORDA' : '',
    P.inf ? 'INFECTADO ' + Math.ceil(P.inf) + 's' : '',
    P.bleed ? 'Sangrando' : '',
    P.scratch ? 'Arranhado' : '',
    P.sprain ? 'Pé torcido' : '',
    P.sleep < 25 ? 'Com sono' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  $('gTxt').textContent = P.drag ? 'Soltar móvel' : 'Arrastar';
  placeTick();
  R.render(S, C);
  if (firstPerson()) vmRender(dt);
}
function ring(id, value, show) {
  const el = $(id),
    v = Math.round(clamp(value, 0, 100));
  el.hidden = !show;
  el.style.setProperty('--v', v);
  el.classList.toggle('low', v < 35);
}
function die(turned) {
  // na história a morte não mexe na partida do sandbox nem no recorde
  if (MAP == 'ravena') {
    running = false;
    wake();
    endGrab();
    closePanel();
    return taleDeath();
  }
  const eaten = grab && grab.eating;
  running = false;
  wake();
  clearSave();
  leaveGhost();
  const place = addRecord(day, P.kills);
  $('new').hidden = true;
  endGrab();
  closePanel();
  try {
    localStorage.setItem('uq_best', Math.max(+localStorage.getItem('uq_best') || 0, day));
  } catch (e) {}
  const sc = $('screen');
  sc.style.display = 'flex';
  document.body.classList.add('menu');
  menuView('vHome');
  endTutorial();
  sc.querySelector('h1').textContent = turned
    ? 'Você virou um deles'
    : eaten
      ? 'Você foi devorado'
      : 'Você morreu';
  $('tagline').textContent = 'Sobreviveu até o dia ' + day + ' e derrubou ' + P.kills + ' zumbis.';
  $('best').textContent = place ? place + 'º lugar nos recordes' : 'Ficou fora dos dez melhores';
  $('go').textContent = 'Jogar de novo';
  $('go').onclick = restart;
}
let saveT = 5;
function step(t) {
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
  radioTick(running && !paused ? dt : 0);
  draw(dt);
}
/* um erro num quadro não pode congelar o jogo: avisa uma vez e segue */
let lastError = '';
function loop(t) {
  requestAnimationFrame(loop);
  try {
    step(t);
  } catch (e) {
    console.error(e);
    if (e.message != lastError) say('Deu um erro (' + e.message + '). Tira um print e me manda.');
    lastError = e.message;
  }
}
/* o celular pode tirar a memória de vídeo do navegador: salva e avisa em vez de ficar preto */
R.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  saveGame();
  paused = true;
  $('lost').hidden = false;
});
$('lostBtn').onclick = () => location.reload();
/* a comida e a água de casa acabaram: é por isso que você precisa sair */
function emptyPantry() {
  for (const o of conts) {
    if (houseAt(o.x, o.z) != 0) continue;
    o.items = o.items.filter((i) => !D[i.id].food && !D[i.id].drink);
    if (o.show) restock(o);
  }
}
/* monta tudo de uma vez (recomeçar); no primeiro carregamento vai em etapas */
function reset() {
  for (const step_ of resetSteps());
}
function* resetSteps() {
  // devolve a memória de vídeo do mapa anterior, inclusive a dos blocos fora da vista
  freeGeo(S);
  for (const c of chunks.values()) [c.group, c.small].forEach(freeGeo);
  while (S.children.length) S.remove(S.children[0]);
  chunksReset();
  S.add(hemi, sun, sun.target, roomLight);
  solids = [];
  conts = [];
  doors = [];
  drops = [];
  zombies = [];
  cancelPlacing();
  radioReset();
  hordeReset();
  builds = [];
  furnitureCount = 0;
  pm = null;
  closePanel();
  Object.assign(P, {
    x: SPAWN.x,
    z: SPAWN.z,
    yaw: Math.PI,
    hp: 100,
    food: 45,
    water: 40,
    books: [],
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
    hordeDay: 0,
    hordeLeft: 0,
    hordeSide: 0,
  });
  grab = null;
  wake();
  sleepWarn = 0;
  reloading = null;
  raining = false;
  applyFog(false);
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
  if (MAP == 'ravena') buildRavena();
  else {
    yield* build();
    buildScenery();
    yield;
    placeBooks();
    emptyPantry();
  }
  if (MAP == 'bairro') buildMarks();
  yield;
  buildFx();
  chunkify();
  yield;
  makeGrid();
  refreshLook();
  if (MAP == 'bairro') for (let i = 0; i < 38; i++) spawnZ(false);
  pm.g.position.set(P.x, 0, P.z);
  C.position.set(P.x, 4.6, P.z + 4.4);
}
/* refazer o mapa trava a tela por uns segundos: avisa antes */
async function rebuild(then) {
  $('building').hidden = false;
  await nextFrame();
  await nextFrame();
  reset();
  homeTitle();
  $('building').hidden = true;
  then();
}
const restart = () => rebuild(start);
/* o título e a frase do menu, que a tela de morte troca */
const HOME = [document.querySelector('#screen h1').innerHTML, $('tagline').textContent];
function homeTitle() {
  document.querySelector('#screen h1').innerHTML = HOME[0];
  $('tagline').textContent = HOME[1];
  const b = +localStorage.getItem('uq_best');
  $('best').textContent = b ? 'Seu recorde: dia ' + b : '';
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
  document.body.classList.remove('menu');
  running = true;
  startTutorial(!loaded && MAP == 'bairro');
  const ghost = readGhost();
  if (MAP == 'bairro') spawnGhost();
  if (MAP == 'bairro') {
    say(loaded ? 'Jogo carregado. Dia ' + day : 'Ache o galpão: lá tem martelo e pregos.');
    if (!loaded) originPerk();
    if (!loaded && ghost)
      speech(
        'RÁDIO',
        'Viram ' + ghost.name + ' andando feito um deles, ' + ghostWhere(ghost) + '.',
      );
  }
  loaded = false;
}
try {
  homeTitle();
} catch (e) {}
// monta o mapa em etapas, devolvendo o controle entre elas pro minijogo responder ao toque
const nextFrame = () => new Promise((done) => setTimeout(done, 30));
(async () => {
  await nextFrame();
  applyGfx();
  for (const step_ of resetSteps()) await nextFrame();
  R.compile(S, C); // prepara os materiais agora, pra não engasgar nos primeiros passos
  setupMenu();
  requestAnimationFrame(loop);
  loadingDone();
})();

if (installable && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('sw.js').catch(() => {});
