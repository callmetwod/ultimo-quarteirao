'use strict';
// Hordas: a cada duas noites (dias 2, 4, 6...) uma leva vem de um lado só e derruba o que puder.

const isHordeDay = () => day % 2 == 0;
const hordeSize = () => Math.min(30, 8 + day * 3);
const SIDES = ['do norte', 'do leste', 'do sul', 'do oeste'];
let hordeT = 0,
  hordeWarned = 0;

/* um ponto livre, longe o bastante, mais ou menos na direção sorteada */
function hordeSpot(angle) {
  for (let i = 0; i < 40; i++) {
    const a = angle + rnd(-0.5, 0.5),
      d = rnd(24, 36),
      x = Math.round(clamp(P.x + Math.sin(a) * d, 2 - N, N - 2)),
      z = Math.round(clamp(P.z - Math.cos(a) * d, 2 - N, N - 2));
    if (!grid[cell(z) * G + cell(x)] && !indoor(x, z)) return [x, z];
  }
  return null;
}
function hordeSpawn(angle) {
  const at = hordeSpot(angle);
  if (!at || zombies.filter((q) => !q.dead).length >= 70) return false;
  spawnZ(true);
  const q = zombies[zombies.length - 1];
  [q.x, q.z] = at;
  q.m.g.position.set(q.x, 0, q.z);
  q.horde = true;
  return true;
}
/* quem é da horda sabe onde você está, mesmo sem ver */
function hordeChase() {
  for (const q of zombies)
    if (q.horde && !q.dead && !q.aware) {
      q.goal = { x: P.x, z: P.z };
      q.heard = true;
      q.wait = 0;
    }
}
function endHorde() {
  let n = 0;
  for (const q of zombies)
    if (q.horde) {
      q.horde = q.heard = q.banging = false;
      q.goal = null;
      n++;
    }
  P.hordeLeft = 0;
  if (n) say('Amanheceu. A horda se espalhou.');
}
function hordeReset() {
  hordeT = hordeWarned = 0;
}
function hordeTick(dt) {
  if (MAP != 'bairro') return;
  const night = time > 0.8 || time < 0.22;
  if (isHordeDay() && time > 0.68 && time < 0.8 && hordeWarned != day) {
    hordeWarned = day;
    // o rádio só fala com quem está perto dele; longe, é o personagem que percebe
    if (nearRadio()) {
      hiss();
      speech('RÁDIO', 'Atenção: um bando grande se movendo. Hoje à noite, tranquem tudo.');
    } else say('Eles estão se juntando. Hoje à noite vem um bando');
  }
  if (isHordeDay() && time > 0.8 && P.hordeDay != day) {
    P.hordeDay = day;
    P.hordeLeft = hordeSize();
    P.hordeSide = (Math.random() * 4) | 0;
    say('A HORDA está vindo ' + SIDES[P.hordeSide] + '!');
    wake('Acordou: a horda chegou!');
  }
  if (!night) {
    if (P.hordeLeft > 0 || zombies.some((q) => q.horde)) endHorde();
    return;
  }
  if ((hordeT -= dt) > 0) return;
  hordeT = 2.5;
  for (let i = 0; i < 2 && P.hordeLeft > 0; i++)
    if (hordeSpawn((P.hordeSide * Math.PI) / 2)) P.hordeLeft--;
  hordeChase();
}
const hordeOn = () => P.hordeLeft > 0 || zombies.some((q) => q.horde && !q.dead);
