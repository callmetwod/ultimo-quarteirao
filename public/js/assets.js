'use strict';
// Carrega os modelos 3D (Quaternius, CC0) e junta cada um numa malha só, pra rodar leve no celular

const MODELS = {
  chars: ['Adventurer', 'Casual', 'Punk', 'Worker', 'Farmer', 'Woman'],
  items: [
    'WaterBottle_1',
    'WaterBottle_2',
    'WaterBottle_3',
    'Can_Red',
    'Can_Closed',
    'Knife',
    'Axe',
    'Pistol_1',
    'Shotgun_1',
    'FirstAidKit_Hard',
    'Bandages',
    'GasCan',
    'Matchbox',
    'Backpack',
    'Couch_Medium1',
  ],
  nature: [
    'PineTree_1',
    'PineTree_2',
    'PineTree_3',
    'CommonTree_1',
    'CommonTree_Dead_1',
    'Bush_1',
    'BushBerries_1',
  ],
};
const CHARS = {},
  PROPS = {};
let ANIMS = null;
const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
const skinMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.92,
  skinning: true,
});
// o glTF guarda cor linear; o jogo desenha direto, então converte
const gameColor = (m) => m.color.clone().convertLinearToSRGB().multiplyScalar(0.92);

/* junta várias peças numa geometria só, com a cor pintada nos vértices */
function merge(meshes, boneIndex) {
  const pos = [],
    nor = [],
    col = [],
    si = [],
    sw = [],
    tag = [],
    v = new THREE.Vector3(),
    n = new THREE.Vector3(),
    normalMatrix = new THREE.Matrix3();
  for (const m of meshes) {
    const g = m.geometry,
      a = g.attributes,
      at = m.isSkinnedMesh ? m.bindMatrix : m.matrixWorld,
      color = gameColor(m.material),
      name = m.material.name,
      part = /Body/.test(m.parent.name + m.name) ? 1 : /Legs/.test(m.parent.name + m.name) ? 2 : 0;
    normalMatrix.getNormalMatrix(at);
    const count = g.index ? g.index.count : a.position.count;
    const weightScale = a.skinWeight
      ? a.skinWeight.array instanceof Uint8Array
        ? 1 / 255
        : a.skinWeight.array instanceof Uint16Array
          ? 1 / 65535
          : 1
      : 1;
    for (let k = 0; k < count; k++) {
      const i = g.index ? g.index.getX(k) : k;
      v.fromBufferAttribute(a.position, i).applyMatrix4(at);
      n.fromBufferAttribute(a.normal, i).applyMatrix3(normalMatrix).normalize();
      pos.push(v.x, v.y, v.z);
      nor.push(n.x, n.y, n.z);
      col.push(color.r, color.g, color.b);
      tag.push(name == 'Skin' ? 3 : part);
      if (boneIndex)
        for (const c of ['getX', 'getY', 'getZ', 'getW']) {
          si.push(boneIndex.get(m.skeleton.bones[a.skinIndex[c](i)].name));
          sw.push(a.skinWeight[c](i) * weightScale);
        }
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (boneIndex) {
    out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    out.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  }
  out.userData.tag = tag;
  return out;
}

/* junta as peças que dividem o mesmo esqueleto numa malha só */
function skinned(scene, meshes, name, material) {
  const bones = [],
    inverses = [],
    index = new Map();
  for (const m of meshes)
    m.skeleton.bones.forEach((b, i) => {
      if (index.has(b.name)) return;
      index.set(b.name, bones.length);
      bones.push(b);
      inverses.push(m.skeleton.boneInverses[i]);
    });
  const mesh = new THREE.SkinnedMesh(merge(meshes, index), material);
  mesh.name = name;
  meshes.forEach((m) => m.parent.remove(m));
  scene.add(mesh);
  mesh.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4());
}
function bakeChar(scene) {
  scene.updateMatrixWorld(true);
  const meshes = [];
  scene.traverse((o) => o.isSkinnedMesh && meshes.push(o));
  // a mochila tem pose de encaixe própria, então fica separada do corpo
  const isPack = (m) => /Backpack/i.test(m.name + m.parent.name),
    bag = meshes.filter(isPack);
  skinned(
    scene,
    meshes.filter((m) => !isPack(m)),
    'corpo',
    skinMat,
  );
  if (bag.length) skinned(scene, bag, 'mochila', skinMat);
  return scene;
}

/* objeto parado: centralizado, com a base no chão e tamanho 1 no maior lado */
function bakeProp(scene) {
  scene.updateMatrixWorld(true);
  const meshes = [];
  scene.traverse((o) => o.isMesh && meshes.push(o));
  const g = merge(meshes);
  g.computeBoundingBox();
  const b = g.boundingBox,
    size = b.getSize(new THREE.Vector3()),
    mid = b.getCenter(new THREE.Vector3()),
    k = 1 / Math.max(size.x, size.y, size.z);
  g.translate(-mid.x, -b.min.y, -mid.z);
  g.scale(k, k, k);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
function prop(name, size) {
  const m = new THREE.Mesh(PROPS[name], solidMat);
  m.scale.setScalar(size);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function loadAssets(progress) {
  const loader = new THREE.GLTFLoader();
  const all = Object.entries(MODELS).flatMap(([dir, names]) => names.map((n) => [dir, n]));
  let done = 0;
  const tick = () => progress && progress(++done, all.length + 1);
  return Promise.all([
    fetch('assets/anims.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((a) => {
        ANIMS = a;
        tick();
      }),
    ...all.map(
      ([dir, name]) =>
        new Promise((resolve, reject) =>
          loader.load(
            'assets/' + dir + '/' + name + '.glb',
            (g) => {
              if (dir == 'chars') CHARS[name] = bakeChar(g.scene);
              else PROPS[name] = bakeProp(g.scene);
              tick();
              resolve();
            },
            undefined,
            reject,
          ),
        ),
    ),
  ]);
}
