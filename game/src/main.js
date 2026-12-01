import { createGameConfig } from './config.js';
import { createInputController } from './input.js';
import { createRenderer } from './render.js';
import { createSoundEngine } from './audio.js';
import { createRunState, startRun, updateGame } from './run.js';
import { loadBestScore } from './scoring.js';
import { prepareScreenshotState } from './shots.js';

/**
 * The entry point and frame loop: builds the canvas renderer, input and audio
 * once, switches between title, live play and game over, and hands the same
 * snapshot of input to every update so steering and diving answer immediately.
 */
export function startSparkdive() {
  const canvas = document.getElementById('game');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('SPARKDIVE needs its #game canvas');
  }

  const config = createGameConfig();
  const renderer = createRenderer(canvas, config);
  const input = createInputController(canvas);
  const audio = createSoundEngine();
  const state = createRunState(config, loadBestScore(config));
  state.audio = audio;

  const params = new URLSearchParams(window.location.search);
  const shotMode = params.get('shot');
  const parsedSeed = Number.parseInt(params.get('seed') ?? '7', 10);
  const shotSeed = Number.isFinite(parsedSeed) && parsedSeed > 0 ? parsedSeed : 7;

  if (shotMode) {
    prepareScreenshotState(state, shotMode, shotSeed, config);
  }

  function makeSeed() {
    const mixed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    return mixed === 0 ? 1 : mixed;
  }

  function drawCurrentScreen() {
    if (state.screen === 'title') renderer.drawTitle(state);
    else if (state.screen === 'gameover') renderer.drawGameOver(state);
    else renderer.drawPlay(state);
  }

  let lastTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    if (shotMode) {
      drawCurrentScreen();
      requestAnimationFrame(frame);
      return;
    }

    if (state.screen === 'title') {
      state.time += dt;
      if (input.consumePress('Enter') || input.consumePress('KeyR')) {
        audio.unlock();
        startRun(state, config, makeSeed());
      }
    } else if (state.screen === 'playing') {
      updateGame(state, dt, input.snapshot(), config);
    } else if (state.screen === 'gameover') {
      state.time += dt;
      if (input.consumePress('KeyR')) {
        audio.unlock();
        startRun(state, config, makeSeed());
      }
    }

    drawCurrentScreen();
    input.endFrame();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

startSparkdive();
