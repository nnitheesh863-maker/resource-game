import { GameEngine } from './core/GameEngine.js';
import { InputManager } from './controls/InputManager.js';
import { LevelManager } from './levels/LevelManager.js';
import { AnimationManager } from './rendering/AnimationManager.js';
import { ParticleSystem } from './rendering/ParticleSystem.js';
import { Renderer } from './rendering/Renderer.js';
import { SpriteManager } from './rendering/SpriteManager.js';
import { ApiClient } from './services/apiClient.js';
import { SocketClient } from './services/socketClient.js';
import { AchievementSystem } from './systems/AchievementSystem.js';
import { AudioManager } from './systems/AudioManager.js';
import { SaveManager } from './systems/SaveManager.js';
import { CompletionScreen } from './ui/CompletionScreen.js';
import { HUD } from './ui/HUD.js';
import { LevelSelection } from './ui/LevelSelection.js';
import { MainMenu } from './ui/MainMenu.js';
import { PauseMenu } from './ui/PauseMenu.js';

const SCREENS = {
  intro: document.getElementById('screen-intro'),
  menu: document.getElementById('screen-menu'),
  levels: document.getElementById('screen-levels'),
  gameplay: document.getElementById('screen-gameplay')
};

const MODALS = {
  settings: document.getElementById('modal-settings'),
  howto: document.getElementById('modal-howto'),
  credits: document.getElementById('modal-credits')
};

const toastEl = document.getElementById('toast-banner');
let toastTimeout = null;

function showToast(message, tone = 'ivory') {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.dataset.tone = tone;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.remove('is-visible');
  }, 2600);
}

function showScreen(name) {
  Object.entries(SCREENS).forEach(([key, el]) => {
    el?.classList.toggle('is-active', key === name);
  });
}

function openModal(name) {
  MODALS[name]?.classList.add('is-open');
}

function closeModal(name) {
  MODALS[name]?.classList.remove('is-open');
}

// Fit the 9:16 canvas container exactly inside available viewport height & width
function fitCanvasFrame() {
  const wrap = document.getElementById('canvas-stage-wrap');
  const frame = document.getElementById('canvas-frame');
  if (!wrap || !frame) return;
  const rect = wrap.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const pad = 8;
  const availW = Math.max(120, rect.width - pad);
  const availH = Math.max(200, rect.height - pad);
  const scale = Math.min(availW / 540, availH / 960);
  frame.style.width = `${Math.floor(540 * scale)}px`;
  frame.style.height = `${Math.floor(960 * scale)}px`;
}

// Bootstrap systems
const saveManager = new SaveManager();
let progress = saveManager.load();

const levelManager = new LevelManager();
const achievementSystem = new AchievementSystem();
const audioManager = new AudioManager(progress.settings);
const apiClient = new ApiClient();
const socketClient = new SocketClient();

const canvas = document.getElementById('game-canvas');
const spriteManager = new SpriteManager();
const renderer = new Renderer(canvas, spriteManager);
const particleSystem = new ParticleSystem();
const animationManager = new AnimationManager();

const engine = new GameEngine({
  renderer,
  particleSystem,
  animationManager,
  audioManager
});
engine.setReducedMotion(Boolean(progress.settings?.reducedMotion));
particleSystem.setReducedMotion(Boolean(progress.settings?.reducedMotion));

let currentLevelId = 'level-01';
let activeSessionId = null;

async function startPlayableLevel(levelId) {
  const lvl = levelManager.getById(levelId);
  if (!lvl) return;
  currentLevelId = lvl.id;
  audioManager.unlock();
  completionScreen.closeAll();
  pauseMenu.close();
  showScreen('gameplay');
  fitCanvasFrame();
  renderer.resize();
  engine.loadLevel(lvl);
  engine.startLoop();

  progress = saveManager.recordAttempt(lvl.id);
  const sessionRes = await apiClient.startSession({
    playerId: progress.playerId,
    levelId: lvl.id
  });
  activeSessionId = sessionRes?.session?.sessionId || null;
  socketClient.emitSessionStart({
    playerId: progress.playerId,
    levelId: lvl.id,
    sessionId: activeSessionId
  });
}

function returnToLevelSelect() {
  engine.stopLoop();
  pauseMenu.close();
  completionScreen.closeAll();
  progress = saveManager.load();
  levelSelection.render(progress);
  showScreen('levels');
}

const mainMenu = new MainMenu({
  onEnterMenu: () => {
    audioManager.unlock();
    audioManager.playClick();
    progress = saveManager.load();
    mainMenu.renderProgress(progress);
    showScreen('menu');
  },
  onToggleSoundQuick: () => {
    audioManager.unlock();
    const nextSound = !progress.settings.soundEnabled;
    const settings = saveManager.updateSettings({ soundEnabled: nextSound });
    progress.settings = settings;
    audioManager.applySettings(settings);
    mainMenu.renderProgress(progress);
    audioManager.playClick();
  },
  onQuickPlay: () => {
    audioManager.playClick();
    const unlocked = progress.unlockedLevels || ['level-01'];
    const nextUnfinished =
      unlocked.find((id) => !progress.completedLevels?.includes(id)) ||
      unlocked[unlocked.length - 1] ||
      'level-01';
    startPlayableLevel(nextUnfinished);
  },
  onOpenLevels: () => {
    audioManager.playClick();
    progress = saveManager.load();
    levelSelection.render(progress);
    showScreen('levels');
  },
  onOpenHowTo: () => {
    audioManager.playClick();
    openModal('howto');
  },
  onOpenSettings: () => {
    audioManager.playClick();
    openModal('settings');
  },
  onOpenCredits: () => {
    audioManager.playClick();
    openModal('credits');
  },
  onSettingsChange: (patch) => {
    const settings = saveManager.updateSettings(patch);
    progress.settings = settings;
    audioManager.applySettings(settings);
    engine.setReducedMotion(Boolean(settings.reducedMotion));
    particleSystem.setReducedMotion(Boolean(settings.reducedMotion));
    mainMenu.renderProgress(progress);
  }
});

const levelSelection = new LevelSelection({
  levelManager,
  onSelectLevel: (levelId) => {
    audioManager.playClick();
    startPlayableLevel(levelId);
  },
  onBack: () => {
    audioManager.playClick();
    mainMenu.renderProgress(saveManager.load());
    showScreen('menu');
  }
});

const hud = new HUD(engine, {
  onPause: () => {
    audioManager.playClick();
    engine.pause();
    pauseMenu.open();
  },
  onRestart: () => {
    audioManager.playClick();
    startPlayableLevel(currentLevelId);
  }
});

const pauseMenu = new PauseMenu({
  onResume: () => {
    audioManager.playClick();
    pauseMenu.close();
    engine.resume();
  },
  onRestart: () => {
    audioManager.playClick();
    startPlayableLevel(currentLevelId);
  },
  onSettings: () => {
    audioManager.playClick();
    openModal('settings');
  },
  onLevels: () => {
    audioManager.playClick();
    returnToLevelSelect();
  }
});

const completionScreen = new CompletionScreen({
  onNextLevel: () => {
    audioManager.playClick();
    const nextId = levelManager.getNextLevelId(currentLevelId);
    if (nextId) startPlayableLevel(nextId);
    else returnToLevelSelect();
  },
  onReplay: () => {
    audioManager.playClick();
    startPlayableLevel(currentLevelId);
  },
  onLevels: () => {
    audioManager.playClick();
    returnToLevelSelect();
  }
});

// Close modal buttons
document.getElementById('btn-settings-close')?.addEventListener('click', () => closeModal('settings'));
document.getElementById('btn-howto-close')?.addEventListener('click', () => closeModal('howto'));
document.getElementById('btn-credits-close')?.addEventListener('click', () => closeModal('credits'));

// Engine event subscriptions
engine.on('hud:updated', (snapshot) => hud.update(snapshot));
engine.on('selection:changed', ({ entity, state }) => {
  hud.updateSelectionControls(entity, state.pruningCharges);
});
engine.on('toast', ({ message, tone }) => showToast(message, tone));
engine.on('hint:shown', ({ text }) => showToast(text, 'butter'));
engine.on('hint:suggested', () => {
  // Subtle non-intrusive nudge if player misses several drops
});

engine.on('level:won', async ({ result }) => {
  const nextId = levelManager.getNextLevelId(result.levelId);
  const { progress: updatedProgress, newlyUnlocked } = saveManager.recordLevelWin(
    result,
    nextId,
    achievementSystem
  );
  progress = updatedProgress;
  mainMenu.renderProgress(progress);

  completionScreen.showWin(result, Boolean(nextId), newlyUnlocked);

  // Sync verified telemetry to backend REST & Socket.IO asynchronously
  const telemetry = {
    playerId: progress.playerId,
    playerName: progress.playerName,
    levelId: result.levelId,
    timeTakenSec: result.timeTakenSec,
    waterEfficiencyPct: result.waterEfficiencyPct,
    energyRemainingPct: result.energyRemainingPct,
    waterLost: result.waterLost,
    overflowCount: result.overflowCount,
    prunesUsed: result.prunesUsed,
    status: 'completed'
  };

  if (activeSessionId) {
    await apiClient.completeSession(activeSessionId, telemetry);
  }
  await apiClient.saveProgress({
    playerId: progress.playerId,
    playerName: progress.playerName,
    levelId: result.levelId,
    telemetry
  });
  for (const ach of newlyUnlocked) {
    await apiClient.unlockAchievement({ playerId: progress.playerId, achievementId: ach.id });
  }
  socketClient.emitSessionComplete(telemetry);
});

engine.on('level:lost', async ({ reason }) => {
  completionScreen.showLose(reason);
  if (activeSessionId) {
    await apiClient.completeSession(activeSessionId, {
      playerId: progress.playerId,
      levelId: currentLevelId,
      status: 'failed',
      reason
    });
  }
});

// Unified input manager
const inputManager = new InputManager({
  canvas,
  renderer,
  engine,
  audio: audioManager,
  onPauseToggle: () => {
    if (engine.state.status === 'PLAYING') {
      engine.pause();
      pauseMenu.open();
    } else if (engine.state.status === 'PAUSED') {
      pauseMenu.close();
      engine.resume();
    }
  },
  onRestart: () => startPlayableLevel(currentLevelId)
});
inputManager.attach();

// Responsive resize & visibility pause handling
window.addEventListener('resize', () => {
  fitCanvasFrame();
  renderer.resize();
});
window.addEventListener('orientationchange', () => {
  setTimeout(() => {
    fitCanvasFrame();
    renderer.resize();
  }, 120);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && engine.state.status === 'PLAYING') {
    engine.pause();
    pauseMenu.open();
  }
});

// Initial render + non-blocking backend sync
mainMenu.renderProgress(progress);
levelSelection.render(progress);

(async function syncWithBackend() {
  const remote = await apiClient.getProgress(progress.playerId);
  if (remote?.progress) {
    progress = saveManager.mergeRemoteProgress(remote.progress);
    mainMenu.renderProgress(progress);
    levelSelection.render(progress);
  }
  socketClient.connect(progress.playerId, {
    onAchievementUnlocked: (data) => {
      if (data?.achievement?.title) {
        showToast(`Achievement Unlocked: ${data.achievement.title}`, 'butter');
      }
    }
  });
})();
