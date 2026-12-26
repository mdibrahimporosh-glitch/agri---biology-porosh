import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSoundEnabled, saveSoundEnabled} from './storage';
import {
  playCompletionChime,
  playCorrect,
  playSoftClick,
  playStreakMilestone,
  playVictory,
  playWrong,
  setSoundEngineEnabled,
} from './soundEffects';

test('agribio_sound_v1 storage defaults to true and never touches existing localStorage keys', () => {
  const store = new Map<string, string>([
    ['agribio_master_progress_v1', '{"version":1}'],
    ['agribio_theme_v1', 'dark'],
    ['agribio_font_size_v1', 'normal'],
  ]);

  const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
      setItem: (key: string, val: string) => {
        store.set(key, String(val));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
    },
  });

  try {
    assert.equal(loadSoundEnabled(), true);

    saveSoundEnabled(false);
    assert.equal(store.get('agribio_sound_v1'), 'false');
    assert.equal(loadSoundEnabled(), false);

    saveSoundEnabled(true);
    assert.equal(store.get('agribio_sound_v1'), 'true');
    assert.equal(loadSoundEnabled(), true);

    // Existing keys remain completely untouched
    assert.equal(store.get('agribio_master_progress_v1'), '{"version":1}');
    assert.equal(store.get('agribio_theme_v1'), 'dark');
    assert.equal(store.get('agribio_font_size_v1'), 'normal');
    assert.equal(store.size, 4);
  } finally {
    if (originalDescriptor) {
      Object.defineProperty(globalThis, 'localStorage', originalDescriptor);
    } else {
      delete (globalThis as {localStorage?: Storage}).localStorage;
    }
  }
});

test('synthesized sound engine functions never throw when headless or muted', () => {
  assert.doesNotThrow(() => {
    setSoundEngineEnabled(true);
    playCorrect(1);
    playCorrect(8);
    playStreakMilestone(3);
    playStreakMilestone(5);
    playStreakMilestone(7);
    playStreakMilestone(10);
    playWrong();
    playVictory(false);
    playVictory(true);
    playCompletionChime();
    playSoftClick();

    setSoundEngineEnabled(false);
    playCorrect(4);
    playVictory(true);
  });
});
