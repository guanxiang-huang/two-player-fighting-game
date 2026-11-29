// EMBER CLASH entry point: fixed-step loop, keyboard play, and the
// screenshot staging path (?shot=fight|special|ko|title&seed=1).
import { CFG } from './config.js';
import { createInput, GLOBAL_KEYS } from './input.js';
import { createWorld, startRound, stepWorld } from './world.js';
import { draw } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const canvas = document.getElementById('game');
canvas.width = CFG.W;
canvas.height = CFG.H;
const ctx = canvas.getContext('2d');

const world = createWorld(seed);
const input = createInput();
const audio = createAudio();
input.attach();

let paused = false;

if (shotName) {
  // Staged screenshot: play the scene forward from a fresh world,
  // freeze it, and render that one frame forever.
  const result = stageShot(world, shotName);
  console.log(`[ember] shot=${shotName} seed=${seed} held=${result.held} steps=${result.steps} phase=${world.phase}`);
  const renderShot = () => {
    draw(ctx, world, { paused: false, muted: false });
    requestAnimationFrame(renderShot);
  };
  renderShot();
} else {
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  canvas.addEventListener('pointerdown', () => {
    audio.unlock();
    if (world.phase === 'title') {
      audio.play('start');
      startRound(world);
    }
  });

  const STEP_MS = 1000 / CFG.STEPS_PER_SECOND;
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(100, now - last);
    last = now;

    // Global keys, read once a frame before the steps consume edges.
    if (input.wasPressed(GLOBAL_KEYS.start)) {
      audio.unlock();
      if (world.phase === 'title' || world.phase === 'over') {
        audio.play('start');
        startRound(world);
      }
    }
    if (input.wasPressed(GLOBAL_KEYS.pause) && world.phase === 'fight') paused = !paused;
    if (input.wasPressed(GLOBAL_KEYS.rematch) && world.phase !== 'title') {
      audio.play('start');
      paused = false;
      startRound(world);
    }
    if (input.wasPressed(GLOBAL_KEYS.mute)) audio.toggleMute();
    input.consume([...GLOBAL_KEYS.start, ...GLOBAL_KEYS.pause, ...GLOBAL_KEYS.rematch, ...GLOBAL_KEYS.mute]);

    if (!paused) {
      acc += dt;
      while (acc >= STEP_MS) {
        acc -= STEP_MS;
        const pads = input.poll();
        stepWorld(world, pads);
        while (world.sounds.length > 0) audio.play(world.sounds.shift());
      }
    }

    draw(ctx, world, { paused, muted: audio.muted });
  }
  requestAnimationFrame(frame);
}

// Debug handle for play-testing from the console.
window.__ember = { world, input, startRound: () => startRound(world) };
