// Screenshot staging: each shot is a real fight played forward from a
// fresh world (seed 1) by simple pad bots, then frozen the moment the
// scene the dossier describes is on screen. No state is hand-placed:
// the bots press the same keys a player would.
import { CFG } from './config.js';
import { stepWorld, startRound } from './world.js';

function blankPad() {
  return { left: false, right: false, jump: false, guard: false, jab: false, kick: false, roundhouse: false, special: false };
}

function canAct(f) {
  return f.state === 'idle' || f.state === 'walk' || f.state === 'guard';
}

// A bot that plays the pads: walk into range, then use its move.
function botPad(me, foe, role, world) {
  const pad = blankPad();
  if (role === 'idle') return pad;
  if (role === 'guard') {
    pad.guard = true;
    return pad;
  }
  const gap = Math.abs(me.x - foe.x) - CFG.FIGHTER_HALF_W * 2;
  const toward = foe.x > me.x ? 'right' : 'left';

  if (role === 'specialist') {
    // Build meter with jabs, then fire the special the moment a full
    // meter is banked (so half a meter is still left after the cost).
    if (me.meter >= CFG.METER_MAX && canAct(me)) {
      pad.special = true;
      return pad;
    }
    if (gap > 78) { pad[toward] = true; return pad; }
    if (canAct(me)) pad.jab = true;
    return pad;
  }

  const ranges = { jabber: 78, kicker: 112, roundhouser: 138 };
  const moves = { jabber: 'jab', kicker: 'kick', roundhouser: 'roundhouse' };
  const want = ranges[role];
  if (gap > want) {
    pad[toward] = true;
    return pad;
  }
  if (canAct(me)) pad[moves[role]] = true;
  return pad;
}

function runUntil(world, maxSteps, hold) {
  for (let i = 0; i < maxSteps; i++) {
    const [f0, f1] = world.fighters;
    stepWorld(world, [world._bot0(f0, f1), world._bot1(f1, f0)]);
    if (hold(world)) return { held: true, steps: i + 1 };
  }
  return { held: false, steps: maxSteps };
}

function stageFight(world) {
  startRound(world);
  world._bot0 = (me, foe) => botPad(me, foe, 'kicker', world);
  world._bot1 = (me, foe) => botPad(me, foe, 'roundhouser', world);
  return runUntil(world, 3600, (w) => {
    const h = w.lastHit;
    return !!h && h.by === 1 && h.move === 'roundhouse' && !h.blocked
      && w.step - h.step <= 10
      && w.fighters[0].health < 100 && w.fighters[1].health < 100;
  });
}

function stageSpecial(world) {
  startRound(world);
  world._bot0 = (me, foe) => botPad(me, foe, 'specialist', world);
  world._bot1 = (me, foe) => {
    // Trade jabs until Kaze is about to fire, then guard the wave —
    // and stay guarding through his special's startup and the flight,
    // so the wave is never interrupted or eaten by a jab.
    const kaze = world.fighters[0];
    const waveFlying = world.projectiles.some((p) => p.owner === 0);
    const kazeCasting = kaze.state === 'attack' && kaze.move === 'special';
    if (kaze.meter >= 95 || kazeCasting || waveFlying) return botPad(me, foe, 'guard', world);
    return botPad(me, foe, 'jabber', world);
  };
  return runUntil(world, 3600, (w) => {
    const p = w.projectiles[0];
    return !!p && p.x > 480 && p.x < 820
      && w.fighters[1].state === 'guard'
      && w.fighters[0].meter >= CFG.SPECIAL_COST
      && w.fighters[1].meter >= CFG.SPECIAL_COST;
  });
}

function stageKo(world) {
  startRound(world);
  world._bot0 = (me, foe) => botPad(me, foe, 'roundhouser', world);
  world._bot1 = (me, foe) => botPad(me, foe, 'idle', world);
  return runUntil(world, 3600, (w) => w.phase === 'over' && w.winner === 0);
}

function stageTitle(world) {
  // Title screen: let the petals drift a little, then hold.
  for (let i = 0; i < 90; i++) stepWorld(world, [blankPad(), blankPad()]);
  return { held: true, steps: 90 };
}

export const SHOTS = {
  fight: stageFight,
  special: stageSpecial,
  ko: stageKo,
  title: stageTitle,
};

export function stageShot(world, name) {
  const stage = SHOTS[name];
  if (!stage) return { held: false, steps: 0 };
  const result = stage(world);
  world.shotHeld = true;
  return result;
}
