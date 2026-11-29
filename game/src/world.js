// EMBER CLASH simulation: a deterministic fixed-step fight.
// One step = 1/60s. Given a seed and a pad script, the whole round
// replays identically — that is what makes the screenshots real frames.
import { CFG, FIGHTERS, MOVE_LABELS } from './config.js';
import { makeRng, range } from './random.js';

function makeFighter(i) {
  const def = FIGHTERS[i];
  return {
    index: i,
    def,
    x: def.spawnX,
    y: CFG.FLOOR_Y,
    vx: 0,
    vy: 0,
    dir: i === 0 ? 1 : -1,
    health: 100,
    meter: 0,
    state: 'idle', // idle | walk | jump | guard | attack | hitstun | blockstun | launched | down | win
    t: 0,
    move: null,
    hasHit: false,
    airborne: false,
    walkPhase: 0,
  };
}

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    step: 0,
    time: 0,
    phase: 'title', // title | fight | ko | over
    timer: CFG.ROUND_SECONDS * CFG.STEPS_PER_SECOND,
    fighters: [makeFighter(0), makeFighter(1)],
    projectiles: [],
    particles: [],
    floaters: [],
    sounds: [],
    hitstop: 0,
    shake: 0,
    koT: 0,
    winner: null,
    finisher: null,
    isDraw: false,
    fightT: 0,
    lastHit: null,
    ambientTick: 0,
  };
  seedAmbient(world);
  return world;
}

function seedAmbient(world) {
  for (let i = 0; i < 46; i++) {
    world.particles.push(makeAmbient(world.rng, true));
  }
}

function makeAmbient(rng, anywhere = false) {
  const ember = rng() < 0.45;
  return {
    kind: ember ? 'ember' : 'petal',
    x: range(rng, 0, CFG.W,
    ),
    y: anywhere ? range(rng, -20, CFG.H) : -12,
    vx: range(rng, -0.35, 0.35) + (ember ? 0.25 : -0.2),
    vy: range(rng, 0.35, 0.9),
    life: 9999,
    size: range(rng, 2, 5),
    sway: range(rng, 0, Math.PI * 2),
    color: ember ? CFG.COLORS.ember : CFG.COLORS.petal,
  };
}

export function startRound(world) {
  world.fighters = [makeFighter(0), makeFighter(1)];
  world.projectiles = [];
  world.floaters = [];
  world.timer = CFG.ROUND_SECONDS * CFG.STEPS_PER_SECOND;
  world.phase = 'fight';
  world.hitstop = 0;
  world.shake = 0;
  world.koT = 0;
  world.winner = null;
  world.finisher = null;
  world.isDraw = false;
  world.fightT = 0;
  world.lastHit = null;
}

function gap(a, b) {
  return Math.abs(a.x - b.x) - CFG.FIGHTER_HALF_W * 2;
}

function spawnSparks(world, x, y, color, n, power) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const sp = range(world.rng, 1.5, 4.5) * power;
    world.particles.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 1,
      life: Math.floor(range(world.rng, 12, 26)),
      size: range(world.rng, 2, 4.5),
      sway: 0,
      color,
    });
  }
}

function spawnDust(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      kind: 'dust',
      x: x + range(world.rng, -16, 16),
      y: y - range(world.rng, 0, 4),
      vx: range(world.rng, -1.2, 1.2),
      vy: range(world.rng, -0.9, -0.1),
      life: Math.floor(range(world.rng, 14, 26)),
      size: range(world.rng, 3, 6),
      sway: 0,
      color: '#cbb98f',
    });
  }
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, life: 42, color });
}

function applyHit(world, att, def, moveName, isProjectile) {
  const move = CFG.MOVES[moveName];
  const defGuarding = def.state === 'guard';
  if (def.state === 'down' || def.state === 'win' || world.phase !== 'fight') return false;
  const impactX = def.x - def.dir * 10;
  const impactY = def.y - 96;

  if (defGuarding) {
    def.health = Math.max(0, def.health - CFG.CHIP_DAMAGE);
    def.state = 'blockstun';
    def.t = move.blockstun;
    def.vx = att.dir * 2.5;
    att.meter = Math.min(CFG.METER_MAX, att.meter + 2);
    spawnSparks(world, impactX, impactY, '#7dd8ff', 6, 0.8);
    addFloater(world, def.x, def.y - 165, `BLOCK ${CFG.CHIP_DAMAGE}`, '#7dd8ff');
    world.sounds.push('block');
    world.hitstop = 2;
    world.shake = Math.max(world.shake, 1);
    world.lastHit = { by: att.index, move: moveName, step: world.step, blocked: true };
  } else {
    def.health = Math.max(0, def.health - move.damage);
    att.meter = Math.min(CFG.METER_MAX, att.meter + move.meter);
    spawnSparks(world, impactX, impactY, moveName === 'roundhouse' ? '#ffd23c' : '#ff8a3c', moveName === 'roundhouse' ? 16 : 10, moveName === 'roundhouse' ? 1.6 : 1.1);
    addFloater(world, def.x, def.y - 165, `${move.damage}`, moveName === 'roundhouse' ? '#ffd23c' : '#ffffff');
    world.sounds.push(moveName === 'roundhouse' ? 'heavy' : 'hit');
    world.hitstop = CFG.HITSTOP[moveName];
    world.shake = Math.max(world.shake, CFG.SHAKE[moveName]);
    if (move.launch) {
      def.state = 'launched';
      def.t = move.hitstun + 14;
      def.vy = -9.5;
      def.vx = att.dir * move.knock * 0.55;
      def.airborne = true;
    } else {
      def.state = 'hitstun';
      def.t = move.hitstun;
      def.vx = att.dir * move.knock;
    }
    world.lastHit = { by: att.index, move: moveName, step: world.step, blocked: false };
  }

  if (def.health <= 0) {
    def.health = 0;
    def.state = 'down';
    def.t = 0;
    def.vx = 0;
    def.vy = 0;
    att.state = 'win';
    att.t = 0;
    att.move = null;
    world.phase = 'ko';
    world.koT = 0;
    world.winner = att.index;
    world.finisher = isProjectile ? att.def.specialName : MOVE_LABELS[moveName];
    world.hitstop = CFG.HITSTOP.ko;
    world.shake = CFG.SHAKE.ko;
    world.sounds.push('ko');
    spawnSparks(world, impactX, impactY, '#ffffff', 22, 2);
  }
  return true;
}

function tryAttack(world, f, foe, moveName) {
  const move = CFG.MOVES[moveName];
  if (moveName === 'special') {
    if (f.meter < CFG.SPECIAL_COST) {
      world.sounds.push('deny');
      return;
    }
    f.meter -= CFG.SPECIAL_COST;
  }
  f.state = 'attack';
  f.t = 0;
  f.move = moveName;
  f.hasHit = false;
  world.sounds.push('swing');
}

function updateFighter(world, f, foe, pad) {
  const move = f.move ? CFG.MOVES[f.move] : null;
  const grounded = !f.airborne;

  // Facing: always toward the foe while free to act.
  if ((f.state === 'idle' || f.state === 'walk' || f.state === 'guard') && grounded) {
    f.dir = foe.x >= f.x ? 1 : -1;
  }

  switch (f.state) {
    case 'idle':
    case 'walk': {
      if (pad.guard && grounded) {
        f.state = 'guard';
        f.t = 0;
        break;
      }
      if (pad.jump && grounded) {
        f.vy = CFG.JUMP_V;
        f.airborne = true;
        f.state = 'jump';
        world.sounds.push('jump');
        spawnDust(world, f.x, CFG.FLOOR_Y, 4);
        break;
      }
      // Attacks, in priority order.
      if (pad.special) { tryAttack(world, f, foe, 'special'); break; }
      if (pad.roundhouse) { tryAttack(world, f, foe, 'roundhouse'); break; }
      if (pad.kick) { tryAttack(world, f, foe, 'kick'); break; }
      if (pad.jab) { tryAttack(world, f, foe, 'jab'); break; }
      // Walk.
      const dir = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
      if (dir !== 0) {
        f.state = 'walk';
        f.vx = dir * CFG.WALK_SPEED;
        f.walkPhase += 0.22;
      } else {
        f.state = 'idle';
        f.vx = 0;
      }
      break;
    }
    case 'jump': {
      const dir = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
      f.vx = dir * CFG.WALK_SPEED * 0.85;
      break;
    }
    case 'guard': {
      f.vx = 0;
      if (!pad.guard) {
        f.state = 'idle';
        f.t = 0;
      }
      break;
    }
    case 'attack': {
      f.t++;
      const total = move.startup + move.active + move.recover;
      if (f.move === 'special' && f.t === move.startup && !f.hasHit) {
        f.hasHit = true; // one projectile per special
        world.projectiles.push({
          x: f.x + f.dir * 44,
          y: f.y - CFG.PROJECTILE_Y,
          vx: f.dir * CFG.PROJECTILE_SPEED,
          owner: f.index,
          color: f.def.specialColor,
          life: 240,
        });
        world.sounds.push('special');
      }
      if (move.active > 0 && !f.hasHit && f.t >= move.startup && f.t < move.startup + move.active) {
        if (gap(f, foe) <= move.range) {
          f.hasHit = true;
          applyHit(world, f, foe, f.move, false);
        }
      }
      if (f.t >= total) {
        f.state = 'idle';
        f.t = 0;
        f.move = null;
        f.vx = 0;
      }
      break;
    }
    case 'hitstun':
    case 'blockstun': {
      f.t--;
      f.vx *= 0.82;
      if (f.t <= 0) {
        f.state = 'idle';
        f.t = 0;
        f.vx = 0;
      }
      break;
    }
    case 'launched': {
      f.t--;
      if (f.t <= 0 && !f.airborne) {
        f.state = 'idle';
        f.t = 0;
        f.vx = 0;
      }
      break;
    }
    case 'down':
    case 'win':
      f.vx = 0;
      f.t++;
      break;
    default:
      break;
  }

  // Physics.
  f.x += f.vx;
  if (f.airborne || f.state === 'launched') {
    f.vy += CFG.GRAVITY;
    f.y += f.vy;
    if (f.y >= CFG.FLOOR_Y) {
      f.y = CFG.FLOOR_Y;
      f.vy = 0;
      if (f.airborne) {
        f.airborne = false;
        if (f.state === 'jump') {
          f.state = 'idle';
          spawnDust(world, f.x, CFG.FLOOR_Y, 5);
          world.sounds.push('land');
        }
      }
    }
  }
  f.x = Math.max(CFG.ARENA_LEFT + 30, Math.min(CFG.ARENA_RIGHT - 30, f.x));
}

function updateProjectiles(world) {
  for (const p of world.projectiles) {
    p.x += p.vx;
    p.life--;
    const foe = world.fighters[1 - p.owner];
    const att = world.fighters[p.owner];
    if (Math.abs(p.x - foe.x) < 42 && foe.y - CFG.PROJECTILE_Y < p.y + 30 && foe.state !== 'down' && foe.state !== 'win' && world.phase === 'fight') {
      applyHit(world, att, foe, 'special', true);
      p.life = 0;
    }
    if (p.x < CFG.ARENA_LEFT - 140 || p.x > CFG.ARENA_RIGHT + 140) p.life = 0;
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0);
}

function updateParticles(world) {
  world.ambientTick++;
  if (world.ambientTick % 2 === 0 && world.particles.length < 170) {
    world.particles.push(makeAmbient(world.rng));
  }
  for (const p of world.particles) {
    p.sway += 0.03;
    if (p.kind === 'spark') {
      p.vy += 0.22;
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
    } else if (p.kind === 'dust') {
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
    } else {
      // petal / ember drift
      p.x += p.vx + Math.sin(p.sway) * 0.35;
      p.y += p.vy;
      if (p.y > CFG.H + 12) {
        p.y = -12;
        p.x = range(world.rng, 0, CFG.W);
      }
    }
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const fl of world.floaters) {
    fl.y -= 0.9;
    fl.life--;
  }
  world.floaters = world.floaters.filter((fl) => fl.life > 0);
}

function endOnTime(world) {
  const [a, b] = world.fighters;
  world.phase = 'over';
  world.koT = 0;
  if (a.health === b.health) {
    world.isDraw = true;
    world.winner = null;
    world.finisher = 'Time';
  } else {
    world.winner = a.health > b.health ? 0 : 1;
    world.finisher = 'Time';
    world.fighters[world.winner].state = 'win';
    world.fighters[1 - world.winner].state = 'down';
  }
  world.sounds.push('ko');
}

export function stepWorld(world, pads) {
  world.step++;
  world.time++;
  updateParticles(world);

  if (world.phase === 'title' || world.phase === 'over') return;

  if (world.hitstop > 0) {
    world.hitstop--;
    if (world.shake > 0) world.shake = Math.max(0, world.shake - 1);
    return;
  }

  if (world.phase === 'ko') {
    world.koT++;
    if (world.shake > 0) world.shake = Math.max(0, world.shake - 1);
    if (world.koT >= 110) world.phase = 'over';
    return;
  }

  // Fight phase.
  world.fightT++;
  world.timer--;
  if (world.timer <= 0) {
    world.timer = 0;
    endOnTime(world);
    return;
  }

  const [f0, f1] = world.fighters;
  updateFighter(world, f0, f1, pads[0]);
  updateFighter(world, f1, f0, pads[1]);

  // Keep the fighters from standing inside each other.
  const minD = CFG.PUSH_MIN;
  const dx = f1.x - f0.x;
  if (Math.abs(dx) < minD && f0.state !== 'down' && f1.state !== 'down') {
    const push = (minD - Math.abs(dx)) / 2;
    const s = dx >= 0 ? 1 : -1;
    f0.x = Math.max(CFG.ARENA_LEFT + 30, f0.x - push * s);
    f1.x = Math.min(CFG.ARENA_RIGHT - 30, f1.x + push * s);
  }

  updateProjectiles(world);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 0.5);
}

export function secondsLeft(world) {
  return Math.ceil(world.timer / CFG.STEPS_PER_SECOND);
}
