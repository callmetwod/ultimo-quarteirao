'use strict';
// 1ª pessoa no estilo do Unturned: mãos e item desenhados por cima da cena, numa câmera própria.
// Assim nunca atravessam parede, não tapam a tela e ficam iguais em qualquer formato de celular.

// em pé a lente abre mais: as mãos ficam menores e cabem na tela estreita
const vmFov = (aspect) => (aspect < 1 ? 70 : 55);
const vm = {
  scene: new THREE.Scene(),
  cam: new THREE.PerspectiveCamera(55, 1, 0.01, 5),
  hemi: new THREE.HemisphereLight(0xffffff, 0x444444, 0.7),
  sun: new THREE.DirectionalLight(0xffd2a0, 0.6),
  root: new THREE.Group(),
  main: null, // o que está nas mãos
  bare: [], // mãos vazias: soco, empurrão, agarrão
  item: null,
  kind: '',
  sig: '',
  up: 1,
  sway: { x: 0, y: 0 },
  yaw: 0,
  pitch: 0,
  reload: 0,
};
vm.sun.position.set(0.5, 1, 0.6);
vm.scene.add(vm.hemi, vm.sun, vm.root);

// cópias dos materiais: as luzes daqui são outras
const vmMats = new Map();
function ownMaterials(g) {
  g.traverse((m) => {
    if (!m.isMesh) return;
    if (!vmMats.has(m.material)) vmMats.set(m.material, m.material.clone());
    m.material = vmMats.get(m.material);
  });
  return g;
}
const vec = (x, y, z) => new THREE.Vector3(x, y, z);

/* antebraço e mão, da mão (h) até o cotovelo (e), que fica fora da tela */
function vmArm(parent, h, e) {
  const g = new THREE.Group(),
    torso = P.wear.torso,
    skin = 0xb98463,
    sleeve = torso ? (torso.id == 'jaqueta' ? 0x6b432c : D[torso.id].c) : 0x66705c,
    hand = P.wear.hands ? D[P.wear.hands.id].c : skin;
  box(0.07, 0.066, 0.092, hand, 0, 0, 0.005, g);
  box(0.022, 0.03, 0.05, hand, 0, 0.042, -0.012, g); // polegar
  if (torso) box(0.078, 0.078, 0.34, sleeve, 0, 0, 0.22, g);
  else box(0.068, 0.068, 0.3, skin, 0, 0, 0.2, g);
  box(0.092, 0.092, 0.3, sleeve, 0, 0, 0.5, g);
  g.position.copy(h);
  g.lookAt(e);
  parent.add(ownMaterials(g));
  return g;
}

/* o modelo do item: ferramenta de pé (cabo na origem); o resto centralizado e reduzido */
function vmItem(id) {
  const g = new THREE.Group();
  if (TOOLS[id]) {
    TOOLS[id](g);
    bake(g);
  } else {
    const m = itemMesh(id),
      b = new THREE.Box3().setFromObject(m),
      mid = b.getCenter(new THREE.Vector3()),
      size = b.getSize(new THREE.Vector3()),
      k = Math.min(1, 0.19 / Math.max(size.x, size.y, size.z));
    m.scale.multiplyScalar(k);
    m.position.sub(mid.multiplyScalar(k));
    g.userData.half = (size.y * k) / 2;
    g.add(m);
  }
  return ownMaterials(g);
}

/* um conjunto item + braços que se mexe junto, girando em volta da pegada */
function vmGroup(grip) {
  const pivot = new THREE.Group(),
    inner = new THREE.Group();
  pivot.position.copy(grip);
  inner.position.copy(grip).negate();
  pivot.add(inner);
  pivot.userData = { home: grip.clone(), inner };
  return pivot;
}

function vmBuild() {
  for (const m of vm.root.children.slice()) {
    m.traverse((o) => o.geometry && o.geometry.dispose());
    vm.root.remove(m);
  }
  const halfW = Math.tan((vm.cam.fov * Math.PI) / 360) * 0.55 * vm.cam.aspect,
    x = Math.min(0.2, halfW * 0.55), // em pé a tela é estreita: traz as mãos pro meio
    elbowR = vec(x + 0.2, -0.56, -0.1),
    elbowL = vec(-x - 0.2, -0.56, -0.12);
  const [a, b] = P.hands,
    first = a || b,
    d = first && D[first.id],
    gun = gunInHands();
  vm.item = null;
  vm.kind = !first ? '' : gun ? 'gun' : d.dmg ? 'melee' : first.id == 'tabua' ? 'board' : 'item';
  const place = (id, pos, rx, ry, rz) => {
    const it = vmItem(id);
    it.position.copy(pos);
    it.rotation.set(rx, ry, rz);
    it.updateMatrixWorld(true);
    return it;
  };
  const at = (it, lx, ly, lz) => it.localToWorld(vec(lx, ly, lz));
  let main = null;
  if (vm.kind == 'gun') {
    const long = D[gun.id].h == 2,
      pos = long ? vec(x * 0.7, -0.19, -0.42) : vec(x * 0.55, -0.17, -0.5),
      // cano levemente voltado pro centro, onde está a mira
      it = place(gun.id, pos, 0, Math.PI + Math.atan(pos.x / 2.2), 0);
    main = vmGroup(pos.clone());
    const inner = main.userData.inner;
    inner.add(it);
    vmArm(inner, at(it, 0, long ? -0.035 : -0.02, long ? -0.01 : -0.05), elbowR);
    if (long) vmArm(inner, at(it, 0.01, -0.005, 0.3), vec(-x - 0.1, -0.55, -0.25));
    else if (!(a && b)) vmArm(inner, at(it, 0.035, -0.05, -0.04), elbowL);
    vm.item = it;
  } else if (vm.kind == 'melee') {
    const two = d.h == 2,
      pos = two ? vec(x * 0.9, -0.3, -0.56) : vec(x, -0.23, -0.5),
      it = place(first.id, pos, two ? -0.75 : -0.5, 0, two ? -0.22 : -0.15);
    main = vmGroup(pos.clone());
    const inner = main.userData.inner;
    inner.add(it);
    vmArm(inner, at(it, 0, -0.02, 0), elbowR);
    if (two) vmArm(inner, at(it, 0, 0.17, 0), elbowL);
    vm.item = it;
  } else if (vm.kind == 'board') {
    const pos = vec(0, -0.25, -0.6),
      it = place(first.id, pos, 0.1, 0, 0),
      w = Math.min(0.2, halfW * 0.7);
    it.scale.setScalar(2.2);
    main = vmGroup(pos.clone());
    const inner = main.userData.inner;
    inner.add(it);
    vmArm(inner, vec(w, -0.27, -0.56), elbowR);
    vmArm(inner, vec(-w, -0.27, -0.56), elbowL);
  } else if (vm.kind == 'item') {
    main = vmGroup(vec(0, -0.2, -0.5));
    const inner = main.userData.inner,
      big = d.h == 2;
    [a, b].forEach((held, i) => {
      if (!held) return;
      const side = i ? -1 : 1,
        pos = big ? vec(0, -0.17, -0.55) : vec(side * x * 0.8, -0.135, -0.48),
        it = place(held.id, pos, 0.12, -side * 0.35, 0),
        under = it.userData.half || 0.05;
      inner.add(it);
      if (big) {
        vmArm(inner, vec(0.11, pos.y - under, -0.53), elbowR);
        vmArm(inner, vec(-0.11, pos.y - under, -0.53), elbowL);
      } else
        vmArm(
          inner,
          vec(pos.x + side * 0.012, pos.y - under - 0.028, pos.z + 0.035),
          i ? elbowL : elbowR,
        );
    });
  }
  vm.main = main;
  if (main) vm.root.add(main);
  vm.bare = [1, -1].map((side) => {
    const g = vmGroup(vec(side * x, -0.2, -0.46));
    vmArm(g.userData.inner, vec(side * x, -0.2, -0.46), side > 0 ? elbowR : elbowL);
    vm.root.add(g);
    return g;
  });
  vm.up = 0;
}

// valor ao longo do golpe: parado, levanta, desce e volta
const swingAt = (h, up, down) =>
  h < 0.25
    ? (up * h) / 0.25
    : h < 0.6
      ? up + ((down - up) * (h - 0.25)) / 0.35
      : down * (1 - (h - 0.6) / 0.4);

function vmTick(dt) {
  const sig = [
    P.hands[0]?.id,
    P.hands[1]?.id,
    P.wear.torso?.id,
    P.wear.hands?.id,
    vm.cam.aspect > 1,
  ].join();
  if (sig != vm.sig) {
    vm.sig = sig;
    vmBuild();
  }
  // o item balança com o passo e atrasa um pouco quando a câmera gira
  const run = moveNow.v > 3.2,
    k = P.gk || 0,
    now = performance.now() / 1000,
    turn = Math.atan2(Math.sin(camYaw - vm.yaw), Math.cos(camYaw - vm.yaw)),
    tip = camPitch - vm.pitch;
  vm.yaw = camYaw;
  vm.pitch = camPitch;
  const ease = Math.min(1, dt * 9);
  vm.sway.x += (clamp(turn * 0.7, -0.035, 0.035) - vm.sway.x) * ease;
  vm.sway.y += (clamp(tip * 0.7, -0.03, 0.03) - vm.sway.y) * ease;
  vm.up = Math.min(1, vm.up + dt * 3.5);
  vm.root.position.set(
    vm.sway.x + Math.sin(walk) * k * (run ? 0.022 : 0.01),
    vm.sway.y -
      Math.abs(Math.cos(walk)) * k * (run ? 0.028 : 0.012) +
      Math.sin(now * 1.8) * 0.002 -
      (1 - vm.up) ** 2 * 0.3,
    0,
  );
  const busy = !!(grab || P.shove > 0 || P.drag),
    swing = P.swing > 0 ? 1 - P.swing / 0.3 : null;
  vm.reload += ((reloading ? 1 : 0) - vm.reload) * Math.min(1, dt * 10);
  if (vm.main) {
    const m = vm.main,
      home = m.userData.home,
      r = vm.reload,
      kick = P.kick || 0;
    m.visible = !busy;
    m.position.set(home.x, home.y - r * 0.05, home.z + kick * 0.09);
    m.rotation.set(kick * 0.22 - r * 0.35, 0, r * (0.5 + Math.sin(now * 11) * 0.06));
    if (run && vm.kind != 'board') {
      m.rotation.y += 0.45;
      m.rotation.x -= 0.2;
      m.position.y -= 0.04;
    }
    if (swing !== null && vm.kind == 'melee') {
      const knife = P.hands[0]?.id == 'faca';
      // o braço vira pouco (senão o cotovelo sobe na cara); quem desce é a ferramenta, pelo caminho
      m.rotation.x += knife ? swingAt(swing, -0.15, -0.5) : swingAt(swing, 0.45, -0.6);
      m.rotation.z += knife ? 0 : swingAt(swing, -0.25, 0.5);
      m.position.x -= swingAt(swing, -0.05, home.x * 0.8);
      m.position.y += knife ? swingAt(swing, 0, 0.04) : swingAt(swing, 0.12, -0.06);
      m.position.z += knife ? swingAt(swing, 0.07, -0.24) : swingAt(swing, 0.02, -0.18);
    }
  }
  vm.bare.forEach((g, i) => {
    const home = g.userData.home,
      punch = !vm.main && swing !== null && i == 0;
    g.visible = busy || punch;
    g.position.copy(home);
    if (punch) {
      g.position.x -= swingAt(swing, -0.03, home.x * 0.8);
      g.position.y += swingAt(swing, -0.04, 0.09);
      g.position.z += swingAt(swing, 0.08, -0.3);
    } else if (grab) {
      g.position.z -= 0.08 + Math.sin(now * 25 + i * 2) * 0.05;
      g.position.y += Math.sin(now * 31 + i * 3) * 0.025;
    } else if (P.shove > 0) {
      g.position.z -= Math.sin((1 - P.shove / 0.3) * Math.PI) * 0.28;
      g.position.y += 0.05;
    }
  });
}

/* ponta do cano da arma na tela, levada pro mundo: é de onde o tiro sai */
function vmMuzzle(local) {
  const p = vm.item.localToWorld(vec(...local)),
    k = Math.tan((C.fov * Math.PI) / 360) / Math.tan((vm.cam.fov * Math.PI) / 360);
  p.x *= k;
  p.y *= k;
  C.updateMatrixWorld();
  return p.applyMatrix4(C.matrixWorld);
}

function vmRender(dt) {
  if (vm.cam.aspect != C.aspect) {
    vm.cam.aspect = C.aspect;
    vm.cam.fov = vmFov(C.aspect);
    vm.cam.updateProjectionMatrix();
  }
  vmTick(dt);
  if (bagOpen || trading || sleeping) return;
  vm.hemi.color.copy(hemi.color);
  vm.hemi.groundColor.copy(hemi.groundColor);
  vm.hemi.intensity = hemi.intensity + roomLight.intensity * 0.5 + 0.12;
  vm.sun.color.copy(sun.color);
  vm.sun.intensity = sun.intensity * (roomOf(P.x, P.z) ? 0.35 : 0.8);
  R.autoClear = false;
  R.clearDepth();
  R.render(vm.scene, vm.cam);
  R.autoClear = true;
}
