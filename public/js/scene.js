'use strict';
// Renderizador, câmera e luzes

const R = new THREE.WebGLRenderer({ antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, 1.6));
R.shadowMap.enabled = true;
document.body.prepend(R.domElement);
const S = new THREE.Scene(),
  C = new THREE.PerspectiveCamera(55, 1, 0.1, 90);
S.background = new THREE.Color(0x5a626a);
S.fog = new THREE.Fog(0x5a626a, 14, 42);
const hemi = new THREE.HemisphereLight(0xcfd8e0, 0x3a3f2e, 0.6);
S.add(hemi);
const sun = new THREE.DirectionalLight(0xffd2a0, 0.8);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18 });
S.add(sun, sun.target);
const roomLight = new THREE.PointLight(0xffecd0, 0, 11); // claridade dentro de casa
S.add(roomLight);
function resize() {
  R.setSize(innerWidth, innerHeight);
  C.aspect = innerWidth / innerHeight;
  C.fov = C.aspect < 1 ? 64 : 46;
  C.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
/* tira da placa de vídeo o que não vai mais aparecer */
const freeGeo = (o) => o.traverse((m) => m.geometry && m.geometry.dispose());
const MC = {};
const mat = (c) =>
  MC[c] ||
  (MC[c] = new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.95 }));
function box(w, h, d, c, x, y, z, p) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  (p || S).add(m);
  return m;
}
function cyl(rt, rb, h, c, x, y, z, p, n) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, n || 7), mat(c));
  m.position.set(x, y, z);
  m.castShadow = true;
  (p || S).add(m);
  return m;
}
