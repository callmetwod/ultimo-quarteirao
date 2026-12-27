'use strict';
// Ferimentos, sono, comida que estraga e desgaste de armas

const DAY_SECONDS = 420;
const spoiled = (it) => !!D[it.id].spoil && (it.age || 0) > D[it.id].spoil * DAY_SECONDS;
const itemName = (it) =>
  D[it.id].n +
  (it.uses ? ' (' + it.uses + ')' : '') +
  (spoiled(it) ? ' · estragada' : '') +
  (D[it.id].dur && it.dur < D[it.id].dur
    ? ' · estado ' + Math.ceil((it.dur / D[it.id].dur) * 100) + '%'
    : '');

// geladeira só conserva com luz: a da rua, enquanto dura, ou o gerador na casa dela
function ageItem(it, dt) {
  if (D[it.id].spoil) it.age = (it.age || 0) + dt;
  if (it.inv) it.inv.forEach((i) => ageItem(i, dt));
}
function ageAll(dt) {
  [...P.hands, ...Object.values(P.wear)].forEach((i) => i && ageItem(i, dt));
  for (const o of conts) {
    const cold = o.kind == 'geladeira' && powered(o);
    o.items.forEach((i) => ageItem(i, cold ? dt * 0.2 : dt));
  }
  drops.forEach((d) => ageItem(d.it, dt));
}

function wearOut(w) {
  if (!D[w.id].dur) return;
  w.dur = (w.dur ?? D[w.id].dur) - 1;
  if (w.dur > 0) return;
  removeFromMe(w);
  if (P.wear.sling === w) P.wear.sling = null;
  if (P.wear.holster === w) P.wear.holster = null;
  snd('crack', 0.9);
  say(D[w.id].n + ' quebrou!');
  refreshLook();
}

function treatWounds() {
  P.bleed = false;
  P.scratch = 0;
  P.sprain = Math.min(P.sprain, 30);
}
// chamado a cada passo do jogador
function stepHazards(running_) {
  if (!P.sneak && !P.bleed && Math.random() < 0.3) {
    const glass = doors.some(
      (o) => o.type == 'window' && o.broken && Math.hypot(o.x - P.x, o.z - P.z) < 0.9,
    );
    if (glass) {
      P.bleed = true;
      say('Cortou o pé no vidro. Agache perto de janela quebrada');
    }
  }
  if (running_ && !P.sprain && P.st < 20 && load() > 10 && Math.random() < 0.15) {
    P.sprain = 150;
    say('Torceu o pé! Sem correr por um tempo');
  }
}

const maxStamina = () => (P.sleep <= 0 ? 35 : P.sleep < 25 ? 60 : 100);
let sleeping = false,
  ageT = 0,
  sleepWarn = 0;
function survivalTick(dt) {
  if (P.scratch > 0) {
    P.scratch = Math.max(0, P.scratch - dt);
    P.hp -= dt * 0.15;
  }
  P.sprain = Math.max(0, P.sprain - dt);
  if (sleeping) P.sleep = Math.min(100, P.sleep + dt * (inBase() ? 0.9 : 0.7));
  else P.sleep = Math.max(0, P.sleep - dt * 0.16);
  const tier = P.sleep <= 0 ? 2 : P.sleep < 25 ? 1 : 0;
  if (tier > sleepWarn && !sleeping)
    say(tier == 2 ? 'Exausto. Você precisa dormir' : 'Com sono. Durma num sofá, dentro de casa');
  sleepWarn = tier;
  if ((ageT += dt) >= 2) {
    ageAll(ageT);
    ageT = 0;
  }
}

function goToSleep() {
  if (!indoor(P.x, P.z)) return say('Só dá pra dormir dentro de casa');
  if (P.sleep > 80) return say('Você está sem sono');
  if (zombies.some((q) => !q.dead && Math.hypot(q.x - P.x, q.z - P.z) < 5))
    return say('Tem zumbi perto demais');
  if (alive().some((s) => s.mood == 'hostile' && Math.hypot(s.x - P.x, s.z - P.z) < 8))
    return say('Tem gente armada por perto');
  sleeping = true;
  P.run = false;
  marks();
  $('sleep').style.display = 'flex';
  saveGame();
}
function wake(why) {
  if (!sleeping) return;
  sleeping = false;
  $('sleep').style.display = 'none';
  if (why) say(why);
}
function checkWake() {
  if (P.sleep >= 100) wake('Você acordou descansado');
  else if (grab) wake('Acordou sendo agarrado!');
  else if (zombies.some((q) => q.banging && Math.hypot(q.x - P.x, q.z - P.z) < 14))
    wake('Acordou com pancadas!');
  else if (zombies.some((q) => !q.dead && Math.hypot(q.x - P.x, q.z - P.z) < 3 && sees(q, P)))
    wake('Acordou com um zumbi do lado!');
  else if (P.food <= 0 || P.water <= 0) wake('Acordou de fome e sede');
  $('sleepTxt').textContent = 'Dormindo... ' + Math.round(P.sleep) + '%';
}
