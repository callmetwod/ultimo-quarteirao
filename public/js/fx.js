'use strict';
// Efeitos: sangue, clarão do tiro, tremor de câmera, som de disparo e chuva

let parts = [],
  flashLight = null,
  tracer = null,
  spark = null,
  muzzleT = 0,
  shakeAmount = 0,
  rain = null,
  raining = false,
  weatherT = 90;

function buildFx() {
  parts = [];
  flashLight = new THREE.PointLight(0xffcc66, 0, 9);
  tracer = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0xffe2a0 }),
  );
  tracer.visible = false;
  tracer.frustumCulled = false;
  const pos = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) pos.set([rnd(-12, 12), rnd(0, 8), rnd(-12, 12)], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  rain = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color: 0x9db4c6, size: 0.05, transparent: true, opacity: 0.7 }),
  );
  rain.visible = false;
  rain.frustumCulled = false;
  spark = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09),
    new THREE.MeshBasicMaterial({ color: 0xffd36a }),
  );
  spark.visible = false;
  spark.userData.global = true;
  S.add(flashLight, tracer, spark, rain);
}

function blood(x, y, z) {
  for (let i = 0; i < 7 && parts.length < 60; i++) {
    const m = box(0.06, 0.06, 0.06, 0x7a1410, x, y, z);
    m.castShadow = false;
    parts.push({ m, v: [rnd(-1.5, 1.5), rnd(0.5, 2.5), rnd(-1.5, 1.5)], t: rnd(0.4, 0.8) });
  }
}
/* ponta do cano da arma que está na mão */
const MUZZLE = { pistola: [0, 0.13, 0.25], espingarda: [0, 0.085, 0.68] };
function muzzlePoint() {
  const g = pm.gun,
    w = gunInHands();
  if (w && vm.item && firstPerson()) return vmMuzzle(MUZZLE[w.id]);
  if (!g || !w) return new THREE.Vector3(P.x, 1.25, P.z);
  g.updateWorldMatrix(true, false);
  return g.localToWorld(new THREE.Vector3(...MUZZLE[w.id]));
}
/* ends: um ponto de chegada, ou vários (os chumbos da doze) */
function muzzle(from, ...ends) {
  flashLight.position.copy(from);
  flashLight.intensity = 2.5;
  spark.position.copy(from);
  spark.scale.setScalar(firstPerson() ? 0.4 : 1);
  spark.rotation.set(rnd(0, 3), rnd(0, 3), 0);
  spark.visible = true;
  // a geometria é recriada: o número de pontos muda de uma arma pra outra
  tracer.geometry.dispose();
  tracer.geometry = new THREE.BufferGeometry().setFromPoints(ends.flatMap((e) => [from, e]));
  tracer.visible = true;
  muzzleT = ends.length > 1 ? 0.12 : 0.07;
}
const shake = (a) => (shakeAmount = Math.max(shakeAmount, a));

// disparo sintetizado: estalo de ruído + grave
function gunshot(volume, pitch = 1) {
  if (!AC || volume <= 0.01) return;
  const t = AC.currentTime,
    len = AC.sampleRate * 0.45,
    buf = AC.createBuffer(1, len, AC.sampleRate),
    data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 5);
  const src = AC.createBufferSource(),
    low = AC.createBiquadFilter(),
    gain = AC.createGain();
  src.buffer = buf;
  src.playbackRate.value = pitch;
  low.type = 'lowpass';
  low.frequency.setValueAtTime(6000, t);
  low.frequency.exponentialRampToValueAtTime(300, t + 0.3);
  gain.gain.value = volume * 0.8 * opts.volume;
  src.connect(low).connect(gain).connect(AC.destination);
  src.start();
}

function setRain(on) {
  raining = on;
  rain.visible = on;
  applyFog(on);
}
function weatherTick(dt) {
  if ((weatherT -= dt) > 0) return;
  setRain(!raining);
  weatherT = raining ? rnd(50, 120) : rnd(160, 380);
  say(raining ? 'Começou a chover. A chuva abafa o barulho' : 'A chuva parou');
}

function fxTick(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.t -= dt;
    p.v[1] -= 9 * dt;
    p.m.position.x += p.v[0] * dt;
    p.m.position.y = Math.max(0.03, p.m.position.y + p.v[1] * dt);
    p.m.position.z += p.v[2] * dt;
    if (p.t <= 0) {
      S.remove(p.m);
      freeGeo(p.m);
      parts.splice(i, 1);
    }
  }
  if (muzzleT > 0 && (muzzleT -= dt) <= 0) {
    flashLight.intensity = 0;
    tracer.visible = spark.visible = false;
  }
  shakeAmount = Math.max(0, shakeAmount - dt * 0.6);
  if (raining) {
    const a = rain.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      let y = a.getY(i) - dt * 11;
      if (y < 0) y += 8;
      // debaixo de telhado não chove
      if (y < 4.2 && houseAt(P.x + a.getX(i), P.z + a.getZ(i)) >= 0) y = rnd(4.2, 8);
      a.setY(i, y);
    }
    a.needsUpdate = true;
    rain.position.set(P.x, 0, P.z);
  }
}

/* a neblina depende da chuva e da distância de visão escolhida */
let foggy = false;
function applyFog(rain = foggy) {
  if (MAP == 'ravena') return;
  foggy = rain;
  S.fog.near = rain ? 9 : 14;
  S.fog.far = (rain ? 30 : 42) * viewScale();
}
