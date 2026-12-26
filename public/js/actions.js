'use strict';
// Combate, agarrão e interações

function grabBy(q) {
  if (P.grace > 0) return;
  if (grab) {
    if (grab.list.length < 3) {
      grab.list.push(q);
      grab.need += 35;
      grab.t = Math.min(grab.t, 1.6);
      say('Mais um te agarrou!');
    }
    return;
  }
  closePanel();
  if (P.drag) {
    P.drag = null;
    makeGrid();
  }
  if (P.hands[0] && P.hands[0].id == 'tabua') {
    dropItem(P.hands[0], P.x, P.z);
    P.hands[0] = null;
    refreshLook();
  }
  let a = Math.atan2(q.x - P.x, q.z - P.z) - P.yaw;
  const back = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.9;
  const max = back ? 2.3 : 3.1;
  grab = { list: [q], t: max, max, p: 0, need: 100 };
  camYaw = P.yaw = Math.atan2(q.x - P.x, q.z - P.z);
  const knife = P.hands.find((i) => i && i.id == 'faca');
  $('gbtn').textContent = knife ? 'ESFAQUEIE!' : 'SE SOLTE!';
  $('gtxt').textContent = back ? 'Pegou você por trás! Toque rápido' : 'Toque rápido no botão';
  $('grab').style.display = 'flex';
  $('gp').style.width = '0%';
  snd('attack', 1);
  if (navigator.vibrate) navigator.vibrate(200);
}
function struggle() {
  if (!grab) return;
  const knife = P.hands.some((i) => i && i.id == 'faca');
  grab.p += (knife ? 13 : 9) * (0.55 + (0.45 * P.st) / 100);
  P.st = Math.max(0, P.st - 2);
  snd('cloth', 0.35, 1.3);
  if (grab.p >= grab.need) escape();
}
function endGrab() {
  grab = null;
  $('grab').style.display = 'none';
  P.grace = 2.5;
  zombies.forEach((q) => {
    const dist = Math.hypot(q.x - P.x, q.z - P.z);
    if (!q.dead && dist < 1.7) {
      const a = Math.atan2(q.x - P.x, q.z - P.z);
      for (let i = 0; i < 3; i++) collide(q, 0.22, Math.sin(a) * 0.3, Math.cos(a) * 0.3);
      q.stun = Math.max(q.stun, 1.2);
    }
  });
}
function escape() {
  const late = grab.t < grab.max * 0.22,
    knife = P.hands.some((i) => i && i.id == 'faca');
  grab.list.forEach((q, i) => {
    const a = Math.atan2(q.x - P.x, q.z - P.z);
    collide(q, 0.22, Math.sin(a) * 0.9, Math.cos(a) * 0.9);
    q.stun = 1.2;
    q.cd = 2;
    if (knife && i == 0) {
      wearOut(P.hands.find((h) => h && h.id == 'faca'));
      q.hp -= 60;
      if (q.hp <= 0) kill(q);
    } else if (Math.random() < 0.35) q.down = 2.5;
  });
  endGrab();
  if (late && !P.bleed) {
    P.bleed = true;
    say('Se soltou, mas está sangrando. Use uma atadura');
  } else if (!P.scratch && Math.random() < 0.3) {
    const zone = rollZone();
    if (Math.random() < protAt(zone, 1)) say('Se soltou. ' + pieceAt(zone) + ' segurou o arranhão');
    else {
      P.scratch = 40;
      say('Se soltou, mas levou um arranhão ' + ZONES[zone].one);
    }
  } else say('Você se soltou!');
}
function bite() {
  // a mordida pega num lugar do corpo: só a roupa que cobre ali pode segurar
  const zone = rollZone();
  if (!grab.blocked && Math.random() < protAt(zone)) {
    grab.blocked = true;
    grab.t = 1.3;
    say(pieceAt(zone) + ' segurou a mordida ' + ZONES[zone].one + '!');
    snd('cloth', 0.8);
    return;
  }
  // dois ou mais em cima: não soltam, começam a te comer
  if (grab.list.length >= 2) {
    infect();
    grab.eating = true;
    grab.p = 0;
    grab.need = 60 + 30 * grab.list.length;
    $('gtxt').textContent = 'ESTÃO TE COMENDO VIVO! Se solte!';
    snd('attack', 1, 0.7);
    if (navigator.vibrate) navigator.vibrate([200, 80, 400]);
    saveGame(); // fechar o jogo não desfaz a mordida
    return;
  }
  grab.list.forEach((q) => {
    q.cd = 3.5;
    q.stun = 1.5;
    const a = Math.atan2(q.x - P.x, q.z - P.z);
    collide(q, 0.22, Math.sin(a) * 0.8, Math.cos(a) * 0.8);
  });
  endGrab();
  snd('attack', 1, 0.7);
  if (navigator.vibrate) navigator.vibrate([200, 80, 400]);
  infect(zone);
  saveGame(); // fechar o jogo não desfaz a mordida
}
function infect(zone) {
  const where = zone ? ' ' + ZONES[zone].one.toUpperCase() : '';
  if (!P.inf) {
    // quanto mais dias, menos o corpo segura (de 75 s até 50 s)
    P.inf = 75 - Math.min(25, (day - 1) * 4);
    P.bleed = true;
    say(
      'MORDIDA' + where + (zone && protAt(zone) ? ': passou pela roupa.' : '.') + ' Não tem cura.',
    );
  } else say('Outra mordida. Você já está infectado');
}
function kill(q) {
  if (!q.dead) {
    q.dead = 0.001;
    q.down = 0;
    P.kills++;
    if (q.ghost) ghostFell(q);
  }
}
function front(range, arc) {
  return [...zombies, ...survivors]
    .filter((q) => {
      if (q.dead) return false;
      const dist = Math.hypot(q.x - P.x, q.z - P.z);
      let a = Math.atan2(q.x - P.x, q.z - P.z) - P.yaw;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      return dist < range && (Math.abs(a) < arc || dist < 0.7) && sees(P, q);
    })
    .sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
}
function push() {
  if (grab || P.cd > 0 || P.drag) return;
  if (P.st < 15) {
    say('Sem fôlego');
    return;
  }
  P.cd = 0.8;
  P.shove = 0.3;
  P.st -= 18;
  snd('cloth', 0.7, 0.8);
  front(1.7, 1.1)
    .slice(0, 2)
    .forEach((q) => {
      const a = Math.atan2(q.x - P.x, q.z - P.z);
      if (q.mood) {
        for (let i = 0; i < 4; i++) collide(q, 0.22, Math.sin(a) * 0.3, Math.cos(a) * 0.3);
        q.stun = 1.3;
        q.wind = 0;
        return;
      }
      for (let i = 0; i < 4; i++) collide(q, 0.22, Math.sin(a) * 0.3, Math.cos(a) * 0.3);
      q.stun = 1.3;
      q.cd = Math.max(q.cd, 1.3);
      q.aware = true;
      if (q.down <= 0 && Math.random() < 0.4) q.down = 3;
    });
  noise(2.5);
}
function attack() {
  if (grab) {
    struggle();
    return;
  }
  if (P.cd > 0 || P.drag) return;
  const gw = gunInHands();
  // com zumbi colado, a arma vira porrete
  if (gw && !(front(1.1, 0.9).length && !gw.load)) return shoot(gw);
  if (P.hands[0] && P.hands[0].id == 'tabua') drop();
  const w = P.hands.find((i) => i && D[i.id].dmg),
    d = w ? D[w.id] : { dmg: 7, reach: 1.2, cd: 0.7, noise: 2, kb: 0.2 },
    tired = P.st < 15;
  P.cd = d.cd * (tired ? 1.8 : 1);
  P.swing = 0.3;
  P.st = Math.max(0, P.st - 4 - (w ? D[w.id].kg * 3 : 0));
  snd(w && w.id == 'faca' ? 'knife' : 'swing', 0.5);
  const best = front(d.reach + 0.2, 1)[0];
  if (best && best.mood) {
    collide(best, 0.22, Math.sin(P.yaw) * (d.kb || 0.1), Math.cos(P.yaw) * (d.kb || 0.1));
    hurtSurvivor(best, d.dmg * rnd(0.8, 1.2) * (tired ? 0.5 : 1), true);
    best.wind = 0;
    snd('hit', 0.8);
    blood(best.x, 1.2, best.z);
    if (w) wearOut(w);
  } else if (best) {
    const down = best.down > 0;
    best.hp -= d.dmg * rnd(0.8, 1.2) * (tired ? 0.5 : 1) * (down ? 2.5 : 1);
    best.stun = 0.35 + (d.kb || 0) * 0.6;
    best.aware = true;
    if (!down) {
      collide(best, 0.22, Math.sin(P.yaw) * (d.kb || 0.1), Math.cos(P.yaw) * (d.kb || 0.1));
      if (Math.random() < (d.kb || 0) * 0.5) best.down = 2.5;
    }
    snd('hit', 0.8);
    blood(best.x, down ? 0.3 : 1.2, best.z);
    shake(0.04);
    if (best.hp <= 0) kill(best);
    if (w) wearOut(w);
  }
  noise(d.noise || 2);
}
const useLabel = (it) => {
  const d = D[it.id];
  return d.food ? 'Comer' : d.drink ? 'Beber' : d.heal ? 'Curar' : d.wear ? 'Vestir' : null;
};
function consume(it) {
  const d = D[it.id];
  const bad = spoiled(it);
  if (d.heal) {
    treatWounds();
    P.hp = Math.min(100, P.hp + d.heal);
  } else {
    P.food = Math.min(100, P.food + (d.food || 0) * (bad ? 0.3 : 1));
    P.water = Math.min(100, P.water + (d.drink || 0));
  }
  if (bad || d.sick) {
    P.hp -= 15;
    say(bad ? 'Comida estragada. Você passou mal' : 'Água suja. Você passou mal');
  }
  removeFromMe(it);
  if (d.leaves) {
    const left = mk(d.leaves);
    if (!take(left)) dropItem(left, P.x, P.z);
  }
}
function wearItem(it) {
  const d = D[it.id],
    old = P.wear[d.wear];
  removeFromMe(it);
  P.wear[d.wear] = it;
  if (!old) return;
  if (old.inv) {
    while (old.inv.length) {
      const x = old.inv.shift();
      if (!(it.inv && D[x.id].s <= d.max && insert(it.inv, gridFor(it), x))) dropItem(x, P.x, P.z);
    }
  }
  if (!toHands(old) && !stash(old)) dropItem(old, P.x, P.z);
}
const usable = () => P.hands.find((i) => i && useLabel(i));
function useHeld() {
  const w = gunInHands();
  if (w && canReload(w)) return startReload();
  const it = usable();
  if (grab || !it) return;
  const verb = useLabel(it);
  if (D[it.id].wear) wearItem(it);
  else consume(it);
  snd(verb == 'Vestir' || verb == 'Curar' ? 'wear' : 'pick', 0.6);
  say(verb + ': ' + D[it.id].n);
  refreshLook();
}
// libera as mãos: arma comprida vai pras costas, pistola e faca na cintura, o resto pro bolso
const canSling = (it) => longW(it) && (D[it.id].strap || !!P.wear.back);
const slingWhy = (it) =>
  P.wear.sling
    ? 'Já tem uma arma nas costas'
    : !longW(it)
      ? 'Só arma comprida vai nas costas'
      : 'Sem bandoleira: precisa de uma mochila pra prender nas costas';
const holds = (it) =>
  canSling(it) && !P.wear.sling
    ? 'sling'
    : D[it.id].belt && !P.wear.holster && P.wear.legs
      ? 'holster'
      : null;
const sheathed = () => P.wear.sling || P.wear.holster;
function stowLabel() {
  const it = P.hands[0] || P.hands[1];
  if (!it) return sheathed() ? 'Sacar' : null;
  const at = holds(it);
  if (at) return at == 'sling' ? 'Nas costas' : 'Na cintura';
  return it.id == 'tabua' ? null : 'Guardar';
}
function stow() {
  const label = stowLabel();
  if (grab || !label) return;
  if (label == 'Sacar') equip(sheathed());
  else {
    const i = P.hands[0] ? 0 : 1,
      it = P.hands[i];
    P.hands[i] = null;
    const at = holds(it);
    if (at) P.wear[at] = it;
    else if (!stash(it)) {
      P.hands[i] = it;
      say(longW(it) ? slingWhy(it) : FULL);
      return;
    }
    snd('pick', 0.6);
    say(label + ': ' + D[it.id].n);
  }
  refreshLook();
}
/* guarda a arma no lugar dela; senão no bolso; senão no chão */
function putAway(it, hand) {
  const at = holds(it);
  if (at) P.wear[at] = it;
  else if (!stash(it)) {
    if (hand != null && !P.hands[hand]) P.hands[hand] = it;
    else dropItem(it, P.x, P.z);
  }
}
const longW = (it) => D[it.id].dmg && D[it.id].s >= 4;
const stats = (d) =>
  'dano ' +
  d.dmg +
  ' · ' +
  (d.cd < 0.6 ? 'rápida' : d.cd < 0.9 ? 'média' : 'lenta') +
  (d.h == 2 ? ' · 2 mãos' : '');
function equip(it) {
  if (P.wear.sling === it) P.wear.sling = null;
  else if (P.wear.holster === it) P.wear.holster = null;
  else removeFromMe(it);
  const two = D[it.id].h == 2;
  for (let i = 0; i < 2; i++) {
    const o = P.hands[i];
    if (!o || !(two || i == 0 || D[o.id].h == 2)) continue;
    P.hands[i] = null;
    putAway(o, i == 0 && !two ? 1 : null);
  }
  P.hands[0] = it;
  snd(it.id == 'faca' ? 'equip' : 'pick', 0.6);
  say('Arma: ' + D[it.id].n);
}
function drop() {
  if (grab) return;
  const i = P.hands[0] ? 0 : 1,
    it = P.hands[i];
  if (!it) return;
  P.hands[i] = null;
  dropItem(it, P.x + Math.sin(P.yaw) * 0.5, P.z + Math.cos(P.yaw) * 0.5);
  snd('drop', 0.6);
  say('Largou: ' + D[it.id].n);
  refreshLook();
}

function nearest(list, max, fx) {
  let b = null,
    bd = max;
  for (const o of list) {
    const p = fx ? fx(o) : o;
    let dist = Math.hypot(p.x - P.x, p.z - P.z);
    let a = Math.atan2(p.x - P.x, p.z - P.z) - P.yaw;
    dist += Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 0.25;
    if (dist < bd) {
      bd = dist;
      b = o;
    }
  }
  return b && [b, bd];
}
function target() {
  const c = [];
  let r;
  if ((r = nearest(drops, 1.5))) c.push([r[1], 'drop', r[0]]);
  if (
    (r = nearest(
      conts.filter((o) => o.k.cap),
      1.9,
    ))
  )
    c.push([r[1], 'cont', r[0]]);
  if (
    (r = nearest(
      doors.filter((o) => !o.broken),
      1.9,
    ))
  )
    c.push([r[1], 'door', r[0]]);
  if ((r = nearest(fixtures, 1.9))) c.push([r[1], 'fix', r[0]]);
  if (
    (r = nearest(
      conts.filter((o) => o.kind == 'sofa' && o !== P.drag),
      1.7,
    ))
  )
    c.push([r[1] + 0.3, 'sofa', r[0]]);
  if (
    (r = nearest(
      alive().filter((s) => s.mood == 'friendly' && !s.story),
      1.9,
    ))
  )
    c.push([r[1] - 0.3, 'npc', r[0]]);
  const piece = nearest(
    builds.filter((b) => b.build == 'gate' || canMend(b)),
    1.6,
  );
  if (piece) c.push([piece[1] - 0.1, canMend(piece[0]) ? 'mend' : 'gate', piece[0]]);
  // ponto da história passa na frente de porta e gaveta
  if ((r = nearest(spotsNow(), 1.9))) c.push([r[1] - 0.8, 'story', r[0]]);
  c.sort((a, b) => a[0] - b[0]);
  const board = P.hands[0] && (P.hands[0].id == 'tabua' || P.hands[0].id == 'lencol');
  if (board) {
    const d = c.find((x) => x[1] == 'door');
    if (d) return d;
    // com a tábua na mão e longe de porta ou janela: armadilha no chão
    if (P.hands[0].id == 'tabua') return [0, 'build', null];
  }
  if (crowbar()) {
    const b = nearest(builds, 1.6);
    if (b) return [0, 'unbuild', b[0]];
  }
  const can = P.hands.some((i) => i && i.id == 'galao'),
    g = can && c.find((x) => x[2] === gen);
  if (g) return g;
  return c[0];
}
function label(t) {
  if (!t) return 'Usar';
  const [, k, o] = t;
  if (k == 'story') return o.label;
  if (k == 'npc') return 'Trocar com ' + o.name.split(' ').pop();
  if (k == 'build') return 'Construir';
  if (k == 'unbuild') return 'Desmontar';
  if (k == 'gate') return o.open ? 'Fechar porteira' : 'Abrir porteira';
  if (k == 'mend') return 'Consertar (' + health(o) + '%)';
  if (k == 'sofa') return 'Dormir';
  if (k == 'fix') {
    if (o.fix == 'mark') return 'Olhar';
    if (o.fix == 'stove') return 'Cozinhar';
    if (o.fix == 'barrel') return 'Encher garrafa';
    if (P.hands.some((i) => i && i.id == 'galao')) return 'Abastecer';
    return gen.on ? 'Desligar gerador' : 'Ligar gerador';
  }
  if (k == 'drop') return 'Pegar ' + D[o.it.id].n;
  if (k == 'cont') return 'Abrir ' + o.k.n.split(' ')[0];
  if (P.hands[0] && P.hands[0].id == 'tabua' && o.planks < 3) return 'Pregar tábua';
  if (crowbar() && o.planks) return 'Arrancar tábua';
  if (canRepair(o)) return 'Consertar';
  if (o.gate) return o.open ? 'Fechar portão' : 'Abrir portão';
  if (o.type == 'door') return o.open ? 'Fechar porta' : 'Abrir porta';
  return o.curtain ? 'Tirar lençol' : hasSheet() ? 'Pendurar lençol' : 'Janela';
}
const hasSheet = () => carried().find((i) => i.id == 'lencol');
function dropCurtain(o) {
  o.g.remove(o.curtain);
  o.curtain = null;
}
const sideOf = (o) => ((o.g.rotation.y ? P.x - o.x : P.z - o.z) > 0 ? 1 : -1);
function hangSheet(o, side) {
  o.curtain = box(1.02, 1.1, 0.04, D.lencol.c, 0, 1.4, side * 0.2, o.g);
}
function addPlank(o, z, tilt) {
  o.plankM = o.plankM || [];
  const p = box(1.15, 0.18, 0.08, 0x9c7546, 0, 0.55 + (o.plankM.length + 1) * 0.38, z, o.g);
  p.rotation.z = tilt;
  o.plankM.push(p);
}
function useWindow(o) {
  if (o.curtain) {
    dropCurtain(o);
    const sheet = mk('lencol');
    if (!take(sheet)) dropItem(sheet, P.x, P.z);
    say('Tirou o lençol');
  } else if (hasSheet()) {
    removeFromMe(hasSheet());
    hangSheet(o, sideOf(o));
    snd('cloth', 0.6);
    say('Lençol pendurado: de fora não dá pra ver');
  } else say(o.planks ? 'Janela reforçada' : 'Use uma tábua ou um lençol aqui');
  refreshLook();
  makeGrid();
}
function use() {
  if (grab) return;
  const t = target();
  if (!t) return;
  const [, k, o] = t;
  if (k == 'story') o.act();
  else if (k == 'npc') openTrade(o);
  else if (k == 'build') openBuild();
  else if (k == 'unbuild') {
    removeBuild(o, BUILDS[o.build].boards);
    snd('crack', 0.7);
    noise(8);
    say('Desmontado');
  } else if (k == 'gate') toggleGate(o);
  else if (k == 'mend') mend(o);
  else if (k == 'sofa') goToSleep();
  else if (k == 'fix')
    ({ stove: openCook, barrel: fillBottle, gen: useGen, mark: readMark })[o.fix](o);
  else if (k == 'drop') {
    if (take(o.it)) {
      unDrop(o);
      snd('pick', 0.6);
      say('Pegou: ' + D[o.it.id].n);
    } else say(noRoom(o.it));
    refreshLook();
  } else if (k == 'cont') {
    openCont = o;
    o.open = true;
    openedAt = performance.now();
    restock(o);
    show();
    contSound(o, 'Open');
  } else if (P.hands[0] && P.hands[0].id == 'tabua') {
    const have = carried(),
      ham = have.find((i) => i.id == 'martelo'),
      nail = have.find((i) => i.id == 'pregos');
    if (!ham || !nail) {
      say('Falta ' + (!ham ? 'o martelo' : 'pregos') + ' com você');
      return;
    }
    if (o.planks >= 3) {
      say('Já está no máximo');
      return;
    }
    nail.uses -= 2;
    if (nail.uses <= 0) removeFromMe(nail);
    P.hands[0] = null;
    o.planks++;
    o.hp = 60;
    o.open = false;
    addPlank(o, sideOf(o) * (o.type == 'window' ? 0.3 : 0.14), rnd(-0.12, 0.12));
    [0, 1, 2].forEach((i) => setTimeout(() => snd('hammer', 0.9), i * 220));
    din(1.6);
    noise(13);
    refreshLook();
    makeGrid();
    say('Tábua pregada (' + o.planks + '/3)');
  } else if (crowbar() && o.planks) pryPlank(o);
  else if (canRepair(o)) repair(o);
  else if (o.type == 'door') {
    if (o.planks) {
      say('A porta está pregada');
      return;
    }
    o.open = !o.open;
    // porta dupla: as duas folhas juntas
    if (o.pair && !o.pair.planks && !o.pair.broken) o.pair.open = o.open;
    snd(o.open ? 'doorOpen' : 'doorClose', 0.7);
    makeGrid();
  } else useWindow(o);
}
function toggleDrag() {
  if (grab) return;
  if (P.drag) {
    const o = P.drag,
      fits = () =>
        !solids.some(
          (b) =>
            b !== o &&
            !passable(b) &&
            Math.abs(o.x - b.x) < o.hw + b.hw - 0.12 &&
            Math.abs(o.z - b.z) < o.hd + b.hd - 0.12,
        );
    // contra porta ou parede: puxa o móvel um pouco pra trás até encostar certinho
    const ux = Math.sin(P.yaw),
      uz = Math.cos(P.yaw);
    for (let back = 0; !fits() && back < 8; back++) {
      o.x -= ux * 0.1;
      o.z -= uz * 0.1;
    }
    if (!fits()) {
      say('Não dá pra soltar aqui');
      return;
    }
    o.g.position.set(o.x, 0, o.z);
    o.hp = Math.max(o.hp, 140); // móvel escorando aguenta mais
    P.drag = null;
    makeGrid();
    noise(7);
    snd('wood', 0.3, 0.7);
  } else {
    if (P.hands[0] || P.hands[1]) {
      say('Precisa das duas mãos livres');
      return;
    }
    const r = nearest(
      conts.filter((o) => o.k.move),
      1.7,
    );
    if (!r) {
      say('Chegue perto de um sofá, cômoda ou estante');
      return;
    }
    P.drag = r[0];
    P.drag.moved = true;
    makeGrid();
    grid.forEach((v, i) => {
      if (v === P.drag) grid[i] = null;
    });
    say('Arrastando ' + P.drag.k.n);
  }
}
