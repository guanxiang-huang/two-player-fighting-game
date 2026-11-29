// EMBER CLASH renderer: a sunset arena, two vector fighters and the HUD,
// drawn entirely from the simulation state — nothing here is pre-baked.
import { CFG, FIGHTERS, MOVE_LABELS } from './config.js';
import { secondsLeft } from './world.js';

const C = CFG.COLORS;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, CFG.H);
  g.addColorStop(0, C.skyTop);
  g.addColorStop(0.45, C.skyMid);
  g.addColorStop(0.75, C.skyLow);
  g.addColorStop(1, '#7a2f3d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CFG.W, CFG.H);

  // Sun, low over the sea.
  const sg = ctx.createRadialGradient(640, 400, 10, 640, 400, 150);
  sg.addColorStop(0, C.sunCore);
  sg.addColorStop(0.55, C.sun);
  sg.addColorStop(1, 'rgba(255,138,60,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(640, 400, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.sunCore;
  ctx.beginPath();
  ctx.arc(640, 400, 58, 0, Math.PI * 2);
  ctx.fill();

  // Slow cloud bands.
  ctx.fillStyle = 'rgba(43,26,78,0.35)';
  for (let i = 0; i < 4; i++) {
    const y = 120 + i * 52;
    const off = (world.time * 0.12 * (i + 1)) % 1400;
    ctx.beginPath();
    ctx.ellipse(200 + off - 300, y, 260, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(900 + off - 700, y + 18, 300, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sea with a sun glitter path.
  const sea = ctx.createLinearGradient(0, 470, 0, CFG.H);
  sea.addColorStop(0, C.seaLight);
  sea.addColorStop(1, C.sea);
  ctx.fillStyle = sea;
  ctx.fillRect(0, 470, CFG.W, CFG.H - 470);
  ctx.strokeStyle = 'rgba(255,217,160,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = 486 + i * 16;
    const w = 60 + i * 26;
    const x = 640 + Math.sin(world.time * 0.02 + i * 1.7) * 14;
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
  }
}

function drawTorii(ctx) {
  ctx.fillStyle = C.toriiDark;
  // Pillars.
  ctx.fillRect(588, 250, 18, 220);
  ctx.fillRect(674, 250, 18, 220);
  // Top beams.
  ctx.fillStyle = C.torii;
  ctx.beginPath();
  ctx.moveTo(540, 258);
  ctx.quadraticCurveTo(640, 232, 740, 258);
  ctx.lineTo(740, 276);
  ctx.quadraticCurveTo(640, 252, 540, 276);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(556, 292, 168, 14);
  ctx.fillStyle = C.toriiDark;
  ctx.fillRect(632, 306, 16, 26);
  // Centre plaque.
  ctx.fillStyle = '#e8c96a';
  ctx.fillRect(622, 296, 36, 10);
}

function drawArena(ctx, world) {
  // Floating stone platform.
  ctx.fillStyle = C.stoneDark;
  ctx.beginPath();
  ctx.moveTo(150, CFG.FLOOR_Y);
  ctx.lineTo(1130, CFG.FLOOR_Y);
  ctx.lineTo(1080, 640);
  ctx.lineTo(200, 640);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C.stone;
  ctx.fillRect(150, CFG.FLOOR_Y - 6, 980, 16);
  ctx.fillStyle = C.stoneEdge;
  ctx.fillRect(150, CFG.FLOOR_Y + 10, 980, 3);
  // Stone seams.
  ctx.strokeStyle = 'rgba(46,48,64,0.7)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 7; i++) {
    const x = 150 + i * 140;
    ctx.beginPath();
    ctx.moveTo(x, CFG.FLOOR_Y - 6);
    ctx.lineTo(x - 12, CFG.FLOOR_Y + 10);
    ctx.stroke();
  }
  // Centre emblem.
  ctx.strokeStyle = 'rgba(245,233,208,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, CFG.FLOOR_Y - 3, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, CFG.FLOOR_Y - 3, 18, 0, Math.PI * 2);
  ctx.stroke();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / 22);
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    } else if (p.kind === 'dust') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / 26) * 0.55;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'petal') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.85;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.sin(p.sway) * 0.9);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawProjectiles(ctx, world) {
  for (const p of world.projectiles) {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 34);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, p.color);
    g.addColorStop(1, 'rgba(255,122,46,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 34, 0, Math.PI * 2);
    ctx.fill();
    // Trail.
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(p.x - Math.sign(p.vx) * 34, p.y, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawFighter(ctx, world, f) {
  const d = f.def;
  const x = f.x;
  const y = f.y;
  const dir = f.dir;
  const bob = f.state === 'idle' ? Math.sin(world.time * 0.07 + f.index * 2.4) * 2 : 0;
  const lean = f.state === 'hitstun' ? -0.22 * dir : f.state === 'attack' ? 0.14 * dir : 0;

  // Shadow.
  const airH = Math.max(0, CFG.FLOOR_Y - y);
  ctx.fillStyle = `rgba(20,16,31,${Math.max(0.12, 0.4 - airH / 500)})`;
  ctx.beginPath();
  ctx.ellipse(x, CFG.FLOOR_Y + 12, 44 - Math.min(20, airH / 12), 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(dir, 1);
  ctx.rotate(lean);

  if (f.state === 'down') {
    // Flat on the stones.
    ctx.fillStyle = d.colorDark;
    rr(ctx, -70, -26, 140, 26, 12);
    ctx.fill();
    ctx.fillStyle = d.color;
    rr(ctx, -58, -30, 96, 20, 10);
    ctx.fill();
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(66, -18, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.arc(70, -22, 12, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const hipY = -72;
  const shoulderY = -118;
  const headY = -138;
  const crouch = f.state === 'guard' ? 10 : 0;
  const attacking = f.state === 'attack';
  const move = f.move;

  // Legs.
  const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const airKick = attacking && (move === 'kick' || move === 'roundhouse');
  if (airKick) {
    limb(ctx, 0, hipY + crouch, 10, hipY + crouch + 4, 11, d.colorDark);
    limb(ctx, 10, hipY + crouch + 4, 58, move === 'roundhouse' ? hipY - 26 : hipY - 6, 10, d.colorDark);
    limb(ctx, 58, move === 'roundhouse' ? hipY - 26 : hipY - 6, 66, move === 'roundhouse' ? hipY - 30 : hipY - 8, 9, d.skin);
  } else {
    limb(ctx, -4, hipY + crouch, -12 + swing, 0, 11, d.colorDark);
    limb(ctx, 4, hipY + crouch, 14 - swing, 0, 11, d.colorDark);
  }

  // Robe torso.
  ctx.fillStyle = d.color;
  ctx.beginPath();
  ctx.moveTo(-20, shoulderY + crouch);
  ctx.lineTo(20, shoulderY + crouch);
  ctx.lineTo(26, hipY + crouch);
  ctx.lineTo(-26, hipY + crouch);
  ctx.closePath();
  ctx.fill();
  // Belt and sash.
  ctx.fillStyle = d.accent;
  ctx.fillRect(-26, hipY + crouch - 8, 52, 7);
  ctx.fillStyle = d.colorDark;
  ctx.fillRect(-24, shoulderY + crouch + 4, 48, 5);

  // Back arm.
  limb(ctx, -8, shoulderY + 8 + crouch, -26, shoulderY + 34 + crouch, 9, d.colorDark);

  // Front arm: pose by state.
  if (attacking && move === 'jab') {
    limb(ctx, 8, shoulderY + 8 + crouch, 52, shoulderY + 2 + crouch, 9, d.skin);
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(55, shoulderY + 2 + crouch, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (attacking && move === 'special') {
    limb(ctx, 8, shoulderY + 8 + crouch, 46, shoulderY - 6 + crouch, 9, d.skin);
    limb(ctx, -8, shoulderY + 8 + crouch, 40, shoulderY + 14 + crouch, 9, d.skin);
    const g = ctx.createRadialGradient(56, shoulderY - 2 + crouch, 2, 56, shoulderY - 2 + crouch, 22);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, d.specialColor);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(56, shoulderY - 2 + crouch, 20, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'guard') {
    limb(ctx, 8, shoulderY + 8 + crouch, 34, shoulderY + 22 + crouch, 10, d.skin);
    limb(ctx, 8, shoulderY + 8 + crouch, 30, shoulderY - 2 + crouch, 10, d.skin);
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(38, shoulderY + 10 + crouch, 16, -1.2, 1.2);
    ctx.stroke();
  } else if (f.state === 'win') {
    limb(ctx, 8, shoulderY + 8 + crouch, 30, shoulderY - 34 + crouch, 9, d.skin);
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(32, shoulderY - 38 + crouch, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    limb(ctx, 8, shoulderY + 8 + crouch, 26, shoulderY + 30 + crouch, 9, d.skin);
  }

  // Head.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(4, headY + crouch, 15, 0, Math.PI * 2);
  ctx.fill();
  // Hair.
  ctx.fillStyle = d.hair;
  if (f.index === 0) {
    // Kaze: topknot and headband with tails.
    ctx.beginPath();
    ctx.arc(2, headY - 4 + crouch, 14, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, headY - 16 + crouch, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-11, headY - 6 + crouch);
    ctx.lineTo(19, headY - 6 + crouch);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, headY - 4 + crouch);
    ctx.quadraticCurveTo(-26, headY + 8 + crouch, -20, headY + 20 + crouch);
    ctx.stroke();
  } else {
    // Mira: long hair and a wave crest.
    ctx.beginPath();
    ctx.arc(0, headY - 3 + crouch, 15, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.fillRect(-15, headY - 2 + crouch, 7, 42);
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(2, headY - 15 + crouch, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1c1620';
  ctx.beginPath();
  ctx.arc(12, headY + crouch, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Katana on Kaze's back / staff on Mira's back.
  ctx.strokeStyle = f.index === 0 ? '#d8d2c4' : '#7dd8ff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (f.index === 0) {
    ctx.moveTo(-18, shoulderY + 26 + crouch);
    ctx.lineTo(22, shoulderY - 26 + crouch);
  } else {
    ctx.moveTo(-20, shoulderY + 34 + crouch);
    ctx.lineTo(20, shoulderY - 30 + crouch);
  }
  ctx.stroke();

  // Attack swoosh arc.
  if (attacking && move === 'roundhouse') {
    ctx.strokeStyle = 'rgba(255,210,60,0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(20, hipY - 10 + crouch, 62, -1.1, 0.7);
    ctx.stroke();
  } else if (attacking && (move === 'jab' || move === 'kick')) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(26, shoulderY + 6 + crouch, 40, -0.9, 0.6);
    ctx.stroke();
  }

  ctx.restore();
}

function healthBar(ctx, x, y, w, h, frac, flip, low, pulse) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w - 12, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = C.hudBg;
  ctx.fill();
  ctx.strokeStyle = C.hudEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = low ? pulse : 1;
  ctx.fillStyle = low ? C.healthLow : C.health;
  const fw = Math.max(0, (w - 8) * frac);
  ctx.beginPath();
  ctx.moveTo(4, 3);
  ctx.lineTo(4 + fw, 3);
  ctx.lineTo(4 + fw - 8, h - 3);
  ctx.lineTo(4, h - 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function meterBar(ctx, x, y, w, h, frac, ready, flip, label) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = C.hudBg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = ready ? C.meterReady : C.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
  ctx.fillStyle = ready ? C.meterReady : C.meter;
  ctx.fillRect(2, 2, Math.max(0, (w - 4) * frac), h - 4);
  ctx.restore();
  if (ready) {
    ctx.fillStyle = C.meterReady;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText('SPECIAL READY', flip ? x + w : x, y + h + 18);
  } else {
    ctx.fillStyle = C.textDim;
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(label, flip ? x + w : x, y + h + 17);
  }
}

function drawHud(ctx, world) {
  const [f0, f1] = world.fighters;
  ctx.textBaseline = 'alphabetic';

  // Names.
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = FIGHTERS[0].colorLight;
  ctx.textAlign = 'left';
  ctx.fillText('KAZE', 60, 46);
  ctx.fillStyle = FIGHTERS[1].colorLight;
  ctx.textAlign = 'right';
  ctx.fillText('MIRA', 1220, 46);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = C.textDim;
  ctx.textAlign = 'left';
  ctx.fillText('Ember Ronin · P1', 60, 66);
  ctx.textAlign = 'right';
  ctx.fillText('Tide Warden · P2', 1220, 66);

  // Health bars (angled). The low-health pulse runs on world time,
  // so a staged frame is the same every run.
  const pulse = 0.55 + 0.45 * Math.sin(world.time * 0.22);
  healthBar(ctx, 60, 74, 480, 26, f0.health / 100, false, f0.health <= 30, pulse);
  healthBar(ctx, 740, 74, 480, 26, f1.health / 100, true, f1.health <= 30, pulse);

  // Super meters.
  meterBar(ctx, 60, 108, 300, 12, f0.meter / 100, f0.meter >= CFG.SPECIAL_COST, false, 'SUPER');
  meterBar(ctx, 920, 108, 300, 12, f1.meter / 100, f1.meter >= CFG.SPECIAL_COST, true, 'SUPER');

  // Timer.
  ctx.fillStyle = C.hudBg;
  ctx.beginPath();
  ctx.arc(640, 82, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = C.hudEdge;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = C.text;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(secondsLeft(world)), 640, 93);

  // Round clock pips under the timer.
  ctx.fillStyle = C.textDim;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(world.phase === 'fight' ? 'ROUND 1 · 60s' : 'ROUND 1', 640, 132);
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  for (const fl of world.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, fl.life / 20));
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillStyle = fl.color;
    ctx.strokeStyle = 'rgba(20,16,31,0.8)';
    ctx.lineWidth = 4;
    ctx.strokeText(fl.text, fl.x, fl.y);
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, world) {
  if (world.phase === 'ko' || (world.phase === 'over' && world.koT < 110)) {
    const t = Math.min(1, world.koT / 12 + (world.phase === 'over' ? 1 : 0));
    const scale = 0.6 + 0.4 * t;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.min(1, t * 1.4);
    ctx.font = 'bold 120px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#5f1420';
    ctx.strokeText('K.O.', 0, 0);
    ctx.fillStyle = C.ko;
    ctx.fillText('K.O.', 0, 0);
    ctx.restore();
  }
  if (world.phase === 'fight' && world.fightT < 45) {
    const a = world.fightT < 35 ? 1 : 1 - (world.fightT - 35) / 10;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = 'bold 64px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#5f1420';
    ctx.strokeText('FIGHT!', 640, 300);
    ctx.fillStyle = C.text;
    ctx.fillText('FIGHT!', 640, 300);
    ctx.restore();
  }
}

function drawResults(ctx, world) {
  if (world.phase !== 'over') return;
  ctx.fillStyle = 'rgba(20,16,31,0.72)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  const pw = 620;
  const ph = 300;
  const px = (CFG.W - pw) / 2;
  const py = 170;
  ctx.fillStyle = '#1d1830';
  rr(ctx, px, py, pw, ph, 18);
  ctx.fill();
  ctx.strokeStyle = C.hudEdge;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  if (world.isDraw) {
    ctx.fillStyle = C.text;
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('DRAW', 640, py + 78);
  } else {
    const w = world.fighters[world.winner];
    ctx.fillStyle = w.def.colorLight;
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText(`${w.def.name} WINS`, 640, py + 78);
  }
  ctx.fillStyle = C.textDim;
  ctx.font = '21px Georgia, serif';
  ctx.fillText(`Finishing move: ${world.finisher}`, 640, py + 128);
  const [a, b] = world.fighters;
  ctx.fillStyle = C.text;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`Health   ${a.health} – ${b.health}`, 640, py + 172);
  ctx.fillStyle = C.textDim;
  ctx.font = '19px Georgia, serif';
  ctx.fillText('Press ENTER for a rematch', 640, py + 232);
  ctx.fillText('Kaze: A/D move · W jump · S guard · F/G/H strikes · J special', 640, py + 264);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,16,31,0.55)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.text;
  ctx.font = 'bold 92px Georgia, serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#5f1420';
  ctx.strokeText('EMBER CLASH', 640, 190);
  ctx.fillText('EMBER CLASH', 640, 190);
  ctx.fillStyle = C.textDim;
  ctx.font = '24px Georgia, serif';
  ctx.fillText('A two-player arena duel at sunset · one round, 60 seconds', 640, 232);

  // Fighter cards.
  for (let i = 0; i < 2; i++) {
    const d = FIGHTERS[i];
    const cx = i === 0 ? 330 : 950;
    ctx.fillStyle = 'rgba(29,24,48,0.9)';
    rr(ctx, cx - 190, 280, 380, 220, 16);
    ctx.fill();
    ctx.strokeStyle = d.colorLight;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = d.colorLight;
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText(d.name, cx, 338);
    ctx.fillStyle = C.textDim;
    ctx.font = '20px Georgia, serif';
    ctx.fillText(d.title, cx, 370);
    ctx.fillStyle = d.specialColor;
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(`Special: ${d.specialName}`, cx, 402);
    ctx.fillStyle = C.text;
    ctx.font = '17px Georgia, serif';
    ctx.fillText(i === 0 ? 'A/D move · W jump · S guard' : 'Arrows move · jump · guard', cx, 438);
    ctx.fillText(i === 0 ? 'F jab · G kick · H roundhouse · J special' : 'Numpad 1/2/3 strikes · Numpad 0 special', cx, 464);
  }

  ctx.fillStyle = C.meterReady;
  ctx.font = 'bold 28px Georgia, serif';
  const blink = 0.65 + 0.35 * Math.sin(world.time * 0.09);
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS ENTER TO FIGHT', 640, 566);
  ctx.globalAlpha = 1;
  ctx.fillStyle = C.textDim;
  ctx.font = '17px Georgia, serif';
  ctx.fillText('P pause · R rematch · M mute · Click also starts', 640, 604);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,16,31,0.6)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.fillStyle = C.text;
  ctx.font = 'bold 48px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', 640, 350);
  ctx.fillStyle = C.textDim;
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Press P to resume', 640, 392);
}

export function draw(ctx, world, opts = {}) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake;
    const ox = Math.sin(world.time * 1.7) * s * 0.6;
    const oy = Math.cos(world.time * 2.3) * s * 0.45;
    ctx.translate(ox, oy);
  }
  drawSky(ctx, world);
  drawTorii(ctx);
  drawArena(ctx, world);
  drawParticles(ctx, world);
  drawProjectiles(ctx, world);
  if (world.phase !== 'title') {
    drawFighter(ctx, world, world.fighters[0]);
    drawFighter(ctx, world, world.fighters[1]);
  }
  drawFloaters(ctx, world);
  ctx.restore();

  if (world.phase === 'title') {
    drawTitle(ctx, world);
    return;
  }
  drawHud(ctx, world);
  drawBanner(ctx, world);
  drawResults(ctx, world);
  if (opts.paused) drawPaused(ctx);
  if (opts.muted) {
    ctx.fillStyle = C.textDim;
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('MUTED (M)', 1220, 700);
  }
}
