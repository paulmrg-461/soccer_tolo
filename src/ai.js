// ============================================================
//  IA de compañeros y arqueros: percepción -> decisión -> steering
//  Simple, con reacción humana y errores para que sea divertido.
// ============================================================
import { COURT, ITEMS } from './const.js';
import { clamp, dist2, rand, chance, TAU } from './utils.js';

// Reutilizables por decision para no generar basura en cada IA (20 Hz x jugador).
const ROLE_OFFSETS = [6.5, 3.2, 0, -5.2];
const Z_BASES = [-4.3, 3.8, 0.2, -1.5];
const _sep = { x: 0, z: 0 };
const _dir = { x: 0, z: 0 };
const _marks = [];

function resetIntent(int) {
  int.mx = 0; int.mz = 0;
  int.shootHeld = false; int.shootPressed = false;
  int.shortPressed = false; int.longPressed = false; int.longHeld = false;
  int.crossPressed = false; int.crossHeld = false;
  int.itemPressed = false; int.sprint = false;
  int.switchPressed = false; int.switchHeld = false;
  int.fartHeld = false; int.fartPressed = false;
  int.forceShot = 0; int.forceClear = false;
  int.faceX = 0; int.faceZ = 0; int.aimGoal = false;
  return int;
}

function normTo(out, x, z) {
  const l = Math.hypot(x, z);
  if (l < 1e-6) { out.x = 0; out.z = 0; } else { out.x = x / l; out.z = z / l; }
  return out;
}

function ownGoalX(p) { return -p.team.attack * COURT.halfL; }
function attackGoalX(p) { return p.team.attack * COURT.halfL; }

function nearestItem(game, p, maxDist = 8) {
  let best = null, bd = maxDist;
  const list = game.pickups;
  for (let i = 0; i < list.length; i++) {
    const it = list[i];
    if (!it.active) continue;
    const d = dist2(p.pos, it.pos);
    if (d < bd) { bd = d; best = it; }
  }
  return best;
}

function nearestOpponent(game, p, maxDist = 99) {
  let best = null, bd = maxDist;
  const list = game.players;
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    if (o.teamId === p.teamId || o.dead) continue;
    const d = dist2(p.pos, o.pos);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

function separation(game, p, tx, tz) {
  let sx = 0, sz = 0;
  const list = game.players;
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    if (o === p) continue;
    const dx = p.pos.x - o.pos.x;
    const dz = p.pos.z - o.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 3.2 && d > 0.01) {
      const w = ((3.2 - d) / 3.2) / d;
      const weight = o.dead ? 2.6 : (o.teamId === p.teamId ? 1.8 : 0.6);
      sx += dx * w * weight;
      sz += dz * w * weight;
    }
  }
  _sep.x = tx + sx;
  _sep.z = tz + sz;
  return _sep;
}

function teammateOpen(game, p) {
  let best = null, bs = -999;
  const list = game.players;
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    if (o === p || o.teamId !== p.teamId || o.isGK || o.dead) continue;
    const forward = (o.pos.x - p.pos.x) * p.team.attack;
    const d = dist2(p.pos, o.pos);
    if (d < 2 || d > 22) continue;
    let oppNear = 99;
    for (let j = 0; j < list.length; j++) {
      const e = list[j];
      if (e.teamId === p.teamId || e.dead) continue;
      oppNear = Math.min(oppNear, dist2(o.pos, e.pos));
    }
    const score = forward * 0.55 + oppNear * 0.9 - Math.abs(o.pos.z) * 0.08 - d * 0.15;
    if (score > bs) { bs = score; best = o; }
  }
  return best;
}

function canShoot(game, p) {
  const gx = attackGoalX(p);
  const d = Math.hypot(gx - p.pos.x, p.pos.z * 0.7);
  if (d > 13.5) return 0;
  // ángulo: no disparar desde atrás del arco
  const forward = (p.pos.x * p.team.attack) + 17;
  if (forward < 2) return 0;
  // arquero rival adelantado = más ganas
  let gk = null;
  const oppTeam = game.teams[1 - p.teamId];
  for (let i = 0; i < oppTeam.length; i++) {
    if (oppTeam[i].isGK) { gk = oppTeam[i]; break; }
  }
  let bonus = 0;
  if (!gk || gk.dead) bonus = 0.3;
  else if (Math.abs(gk.pos.x) < COURT.halfL - 3) bonus = 0.1;
  const base = 0.5 + clamp((14 - d) / 14, 0, 0.45) + bonus;
  return clamp(base, 0.35, 1);
}

function decideGK(p, game, int) {
  const ball = game.ball;
  const ogx = ownGoalX(p);

  // Y sostenido por un humano del equipo: el arquero sale a la locura
  if (game.gkRush && game.gkRush[p.teamId] && game.possessionTeam !== p.teamId) {
    const n = normTo(_dir, ball.pos.x - p.pos.x, ball.pos.z - p.pos.z);
    const sep = separation(game, p, n.x, n.z);
    int.mx = sep.x;
    int.mz = sep.z;
    int.sprint = true;
    int.faceX = ball.pos.x - p.pos.x;
    int.faceZ = ball.pos.z - p.pos.z;
    if (Math.hypot(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z) < 2.3 && p.aiShootCd <= 0) {
      int.forceClear = true;
    }
    return int;
  }

  const lineX = ogx + Math.sign(-ogx) * 1.15;
  const onMySide = ball.pos.x * Math.sign(ogx) > -2;
  const ballDist = Math.hypot(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z);

  // predicción del cruce por la línea (más precisa según dificultad/reflejos;
  // un bombazo a mucha velocidad reduce el tiempo de reacción del arquero)
  const incoming = Math.hypot(ball.vel.x, ball.vel.z);
  const reaction = incoming > 14 ? clamp(1.16 - incoming * 0.012, 0.55, 1.05) : 1;
  const skill = clamp((game.gkSkill ?? 0.85) * reaction, 0.35, 1.15);
  let targetZ = clamp(ball.pos.z * (0.6 + skill * 0.18), -2.15, 2.15);
  if (Math.abs(ball.vel.x) > 2 && Math.sign(ball.vel.x) === Math.sign(ogx)) {
    const t = (lineX - ball.pos.x) / ball.vel.x;
    if (t > 0 && t < 1.5) {
      const pred = clamp(ball.pos.z + ball.vel.z * t, -2.25, 2.25);
      targetZ = clamp(targetZ * (1 - skill) + pred * skill, -2.25, 2.25);
    }
  }
  // achicar un poco si la pelota está cerca
  let targetX = lineX;
  if (ballDist < 8 && onMySide) targetX = ogx + Math.sign(-ogx) * clamp(1.15 + (8 - ballDist) * 0.22, 1.15, 2.8);

  int.mx = clamp((targetX - p.pos.x) * 1.4, -1, 1);
  int.mz = clamp((targetZ - p.pos.z) * 1.9, -1, 1);
  int.sprint = ballDist > 4 || Math.abs(ball.vel.x) > 9;

  // salida limpia: si tiene la pelota y no lo presionan, pasa a un compañero
  if (ballDist < 1.45 && ball.pos.y < 1.2 && p.aiShootCd <= 0) {
    const pressure = nearestOpponent(game, p, 2.7);
    const mate = teammateOpen(game, p);
    if (!pressure && mate && chance(0.72)) {
      int.shortPressed = true;
      int.faceX = mate.pos.x - p.pos.x;
      int.faceZ = mate.pos.z - p.pos.z;
      p.aiShootCd = rand(0.9, 1.6);
    } else if (chance(0.55)) {
      int.forceClear = true;
      p.aiShootCd = rand(0.7, 1.2);
    }
  } else if (ballDist < 2.4 && ball.pos.y < 2.1 && p.aiShootCd <= 0) {
    // despeje
    if (chance(0.55)) int.forceClear = true;
  }
  // salir a barrer si queda solo
  if (ballDist < 1.5 && onMySide) {
    int.itemPressed = true;
  }
  return int;
}

function decideField(p, game, int) {
  const ball = game.ball;
  const mates = game.teams[p.teamId];
  let chaser = null;
  let chaserD = Infinity;
  for (let i = 0; i < mates.length; i++) {
    const m = mates[i];
    if (m.isGK || m.dead) continue;
    const dx = m.pos.x - ball.pos.x;
    const dz = m.pos.z - ball.pos.z;
    const dsq = dx * dx + dz * dz;
    if (dsq < chaserD) { chaserD = dsq; chaser = m; }
  }
  if (!chaser) return int;
  const iAmChaser = chaser === p;
  const dBall = dist2(p.pos, ball.pos);
  const possession = game.possessionTeam;
  const weHave = possession === p.teamId;
  const loose = possession === null;
  const opp = nearestOpponent(game, p, 3.2);

  // ¿tengo la pelota?
  const iHave = weHave && dBall < 1.35;

  // objeto cercano
  const item = !p.item ? nearestItem(game, p, 7.5) : null;

  // ---------- CON PELOTA ----------
  if (iHave) {
    // Pared / uno-dos: devolverle la pelota al compañero que la pasó y sigue corriendo
    if (p.oneTwo && p.oneTwo.timer > 0) {
      const passer = p.oneTwo.with;
      p.oneTwo = null;
      if (passer && !passer.dead && passer.teamId === p.teamId && passer !== p) {
        const d = dist2(p.pos, passer.pos);
        if (d > 1.6 && d < 18) {
          int.shortPressed = true;
          int.faceX = passer.pos.x - p.pos.x + passer.team.attack * 0.8;
          int.faceZ = passer.pos.z - p.pos.z;
          p.aiShootCd = 0.7;
          return int;
        }
      }
    }
    if (p.oneTwo) p.oneTwo = null;
    const gx = attackGoalX(p);
    const distGoal = Math.hypot(gx - p.pos.x, p.pos.z);
    const pressure = opp && dist2(p.pos, opp.pos) < 2.1;
    const openMate = teammateOpen(game, p);

    // usar objeto si hay rival cerca
    if (p.item && pressure && p.itemCooldown <= 0 && chance(0.4)) int.itemPressed = true;

    if (pressure && openMate && chance(0.55)) {
      int.shortPressed = true;
      int.faceX = openMate.pos.x - p.pos.x;
      int.faceZ = openMate.pos.z - p.pos.z;
    } else if (pressure && openMate && dist2(p.pos, openMate.pos) > 10 && chance(0.25)) {
      int.longPressed = true;
      int.faceX = openMate.pos.x - p.pos.x;
      int.faceZ = openMate.pos.z - p.pos.z;
    } else if (!pressure && Math.abs(p.pos.z) > 5.5 && p.pos.x * p.team.attack > 5 && chance(0.16)) {
      int.crossPressed = true;
    } else if (distGoal < 13.5 && p.aiShootCd <= 0) {
      const shot = canShoot(game, p);
      if (shot > 0 && (distGoal < 8.5 || chance(0.12))) {
        int.forceShot = shot;
        int.faceX = gx - p.pos.x;
        int.faceZ = -p.pos.z * 0.6;
        p.aiShootCd = rand(1.0, 2.0);
      }
    }

    if (!int.forceShot && !int.shortPressed && !int.longPressed && !int.crossPressed) {
      // driblar hacia el arco, abriéndose si hay rival adelante
      let tx = gx;
      let tz = clamp(-p.pos.z * 0.35, -4, 4);
      if (opp && Math.abs(opp.pos.x - p.pos.x) < 2.5) {
        tz += (p.pos.z - opp.pos.z > 0 ? 1 : -1) * 3.2;
      }
      const dir = normTo(_dir, tx - p.pos.x, tz - p.pos.z);
      const sep = separation(game, p, dir.x, dir.z);
      int.mx = sep.x;
      int.mz = sep.z;
      int.faceX = dir.x;
      int.faceZ = dir.z;
      int.sprint = distGoal > 5 && pressure && p.stamina > 25;
    }
    return int;
  }

  // ---------- SIN PELOTA ----------

  // ir por un objeto si está cerca y la pelota no está a punto de entrar
  if (item && (dBall > 6.5 || !weHave) && chance(0.9)) {
    const n = normTo(_dir, item.pos.x - p.pos.x, item.pos.z - p.pos.z);
    const sep = separation(game, p, n.x, n.z);
    int.mx = sep.x;
    int.mz = sep.z;
    int.sprint = true;
    int.faceX = n.x;
    int.faceZ = n.z;
    return int;
  }

  // perseguir / presionar
  if (iAmChaser) {
    let tx = ball.pos.x;
    let tz = ball.pos.z;
    // interceptar el movimiento de la pelota
    tx += clamp(ball.vel.x * 0.18, -3, 3);
    tz += clamp(ball.vel.z * 0.18, -3, 3);
    // si el rival la tiene, atacar por el lado del arco propio
    if (!loose && !weHave && opp) {
      const own = ownGoalX(p);
      const n = normTo(_dir, own - ball.pos.x, -ball.pos.z);
      tx = ball.pos.x + n.x * 0.55;
      tz = ball.pos.z + n.z * 0.55;
    }
    const n = normTo(_dir, tx - p.pos.x, tz - p.pos.z);
    const sep = separation(game, p, n.x, n.z);
    int.mx = sep.x;
    int.mz = sep.z;
    int.sprint = dBall > 2.4 && p.stamina > 18;
    int.faceX = ball.pos.x - p.pos.x;
    int.faceZ = ball.pos.z - p.pos.z;

    // tackle / objeto
    if (!loose && !weHave) {
      const carrier = game.carrierOf(p.teamId === 0 ? 1 : 0);
      if (carrier && dist2(p.pos, carrier.pos) < 1.7 && p.tackleCd <= 0 && chance(0.4)) {
        int.itemPressed = true;
      }
    }
    if (p.item && opp && dist2(p.pos, opp.pos) < 2.4 && p.itemCooldown <= 0 && chance(0.35)) {
      int.itemPressed = true;
      int.faceX = opp.pos.x - p.pos.x;
      int.faceZ = opp.pos.z - p.pos.z;
    }
    return int;
  }

  // ---------- POSICIÓN DE EQUIPO ----------
  const attack = p.team.attack;
  const progress = clamp(ball.pos.x * attack, -15, 15);
  const role = Math.min(3, Math.max(0, p.index));
  const baseX = attack * (2 + progress * 0.52 + ROLE_OFFSETS[role]);
  const zBase = Z_BASES[role];
  let tx = baseX;
  let tz = zBase + ball.pos.z * 0.24;

  if (!loose && !weHave) {
    // replegar
    tx -= attack * 4.2;
    // Reparto de marcas: el que presiona va por la pelota, el resto
    // se reparte los rivales más peligrosos para no amontonarse.
    const carrier = game.carrierOf(1 - p.teamId);
    _marks.length = 0;
    for (let i = 0; i < game.players.length; i++) {
      const o = game.players[i];
      if (o.teamId === p.teamId || o.isGK || o.dead || o === carrier) continue;
      const score = o.pos.x * attack;
      let j = _marks.length;
      _marks.push(o);
      while (j > 0 && _marks[j - 1].pos.x * attack < score) {
        _marks[j] = _marks[j - 1];
        _marks[j - 1] = o;
        j--;
      }
    }
    const mark = _marks.length ? _marks[p.index % _marks.length] : carrier;
    if (mark) {
      tz = tz * 0.52 + mark.pos.z * 0.48;
      tx = tx * 0.68 + (mark.pos.x - attack * 1.6) * 0.32;
    }
  } else if (weHave) {
    // acompañar el ataque
    tx += attack * 1.4;
    const carrier = game.carrierOf(p.teamId);
    if (carrier && carrier !== p) {
      const ahead = (p.pos.x - carrier.pos.x) * attack;
      const open = game.openness(p);
      // Corrida de apoyo: si está cerca/adelante del portador, ataca el espacio.
      if (ahead > -4 && ahead < 13) {
        const run = clamp(5.5 - Math.abs(ahead) * 0.18, 1.5, 5.5);
        tx += attack * run;
        if (role === 0) tz -= 1.6;
        else if (role === 1) tz += 1.6;
        int.sprint = open > 3.2 && p.stamina > 28;
      }
      // No amontonarse sobre el portador: abrirse.
      if (dist2(p.pos, carrier.pos) < 3.2) {
        tz += (p.pos.z >= carrier.pos.z ? 1 : -1) * 2.2;
        tx -= attack * 0.8;
      }
      // Desmarque: si un rival lo tiene cerca, abrirse al espacio libre
      const nearOpp = nearestOpponent(game, p, 4.5);
      if (nearOpp && dist2(p.pos, nearOpp.pos) < 2.7) {
        const away = normTo(_dir, p.pos.x - nearOpp.pos.x, p.pos.z - nearOpp.pos.z);
        tx += away.x * 3.0;
        tz += away.z * 3.0;
        if (p.stamina > 28) int.sprint = true;
      }
    }
  }

  tx = clamp(tx, -COURT.halfL + 2, COURT.halfL - 2);
  tz = clamp(tz, -COURT.halfW + 2, COURT.halfW - 2);
  const n = normTo(_dir, tx - p.pos.x, tz - p.pos.z);
  const sep = separation(game, p, n.x, n.z);
  const distTarget = Math.hypot(tx - p.pos.x, tz - p.pos.z);
  int.mx = sep.x;
  int.mz = sep.z;
  int.sprint = (int.sprint || distTarget > 7) && p.stamina > 30;
  int.faceX = attack;
  int.faceZ = 0;

  // usar objeto si un rival se acerca
  if (p.item && opp && dist2(p.pos, opp.pos) < 2.6 && p.itemCooldown <= 0 && chance(0.25)) {
    int.itemPressed = true;
  }
  // Los defensores que quedan cerca del portador también intentan robar.
  if (!weHave && !loose && p.tackleCd <= 0) {
    const carrier = game.carrierOf(1 - p.teamId);
    if (carrier && !carrier.dead && dist2(p.pos, carrier.pos) < 2.0) {
      const chanceTackle = game.difficulty === 'hard' ? 0.45 : game.difficulty === 'easy' ? 0.12 : 0.28;
      if (chance(chanceTackle)) {
        int.itemPressed = true;
        int.faceX = carrier.pos.x - p.pos.x;
        int.faceZ = carrier.pos.z - p.pos.z;
      }
    }
  }
  return int;
}

export function computeAI(player, game) {
  let int = player._aiOwned;
  if (!int) { int = player._aiOwned = resetIntent({}); }
  else resetIntent(int);
  player.aiIntent = int;
  if (player.isGK) decideGK(player, game, int); else decideField(player, game, int);

  // Evitar las zonas apestosas del pedo rival.
  if (game.fartZones) {
    for (let zi = 0; zi < game.fartZones.length; zi++) {
      const z = game.fartZones[zi];
      if (z.teamId === player.teamId) continue;
      const dx = player.pos.x - z.x;
      const dz = player.pos.z - z.z;
      const d = Math.hypot(dx, dz);
      if (d >= 4.4) continue;
      const f = (4.4 - d) / 4.4;
      int.mx += (dx / (d || 1)) * f * 1.9;
      int.mz += (dz / (d || 1)) * f * 1.9;
      int.sprint = true;
      int.faceX = dx;
      int.faceZ = dz;
    }
  }

  // Perro: si roba la pelota, los que tienen objeto lo atacan; si no, se apartan.
  // Evitar cáscaras de plátano en el piso.
  if (game.tripZones) {
    for (let zi = 0; zi < game.tripZones.length; zi++) {
      const z = game.tripZones[zi];
      const dx = player.pos.x - z.x;
      const dz = player.pos.z - z.z;
      const d = Math.hypot(dx, dz);
      if (d >= 2.4) continue;
      const f = (2.4 - d) / 2.4;
      int.mx += (dx / (d || 1)) * f * 2.1;
      int.mz += (dz / (d || 1)) * f * 2.1;
    }
  }

  const dog = game.dog;
  if (dog && dog.active && !dog.dead) {
    const dx = dog.x - player.pos.x;
    const dz = dog.z - player.pos.z;
    const d = Math.hypot(dx, dz);
    if (player.item && dog.carrying && d < 2.8 && player.itemCooldown <= 0 && chance(game.difficulty === 'easy' ? 0.18 : 0.6)) {
      int.itemPressed = true;
      int.faceX = dx;
      int.faceZ = dz;
      int.mx = 0;
      int.mz = 0;
      return int;
    }
    if (d < 2.6 && d > 0.01) {
      const f = (2.6 - d) / 2.6;
      int.mx -= (dx / d) * f * 1.5;
      int.mz -= (dz / d) * f * 1.5;
      int.faceX = dx;
      int.faceZ = dz;
    }
  }

  const len = Math.hypot(int.mx, int.mz);
  if (len > 1) { int.mx /= len; int.mz /= len; }
  return int;
}

export function updateAITimers(player, dt) {
  player.aiShootCd = Math.max(0, (player.aiShootCd || 0) - dt);
  if (player.oneTwo) {
    player.oneTwo.timer -= dt;
    if (player.oneTwo.timer <= 0) player.oneTwo = null;
  }
}
