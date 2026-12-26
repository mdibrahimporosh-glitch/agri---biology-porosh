import {UserProgress} from '../types/study';
import {createInitialProgress} from './quizEngine';

const PROGRESS_KEY = 'agribio_master_progress_v1';
const THEME_KEY = 'agribio_theme_v1';
const FONT_SIZE_KEY = 'agribio_font_size_v1';
const SOUND_KEY = 'agribio_sound_v1';

export type ThemeMode = 'dark' | 'light';
export type FontSizeMode = 'normal' | 'large';

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createInitialProgress();
    return {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      masteredQuestionIds: Array.isArray(parsed.masteredQuestionIds)
        ? parsed.masteredQuestionIds
        : [],
      masteredFlashcardIds: Array.isArray(parsed.masteredFlashcardIds)
        ? parsed.masteredFlashcardIds
        : [],
      mistakes: parsed.mistakes && typeof parsed.mistakes === 'object' ? parsed.mistakes : {},
      mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory : [],
      lastChapterId: parsed.lastChapterId ?? 'ch1',
      lastTypeId:
        typeof parsed.lastTypeId === 'string' && parsed.lastTypeId.length > 0
          ? parsed.lastTypeId
          : undefined,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#181715' : '#F5F0E6');
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadFontSize(): FontSizeMode {
  try {
    const saved = localStorage.getItem(FONT_SIZE_KEY);
    return saved === 'large' ? 'large' : 'normal';
  } catch {
    return 'normal';
  }
}

export function saveFontSize(size: FontSizeMode): void {
  try {
    localStorage.setItem(FONT_SIZE_KEY, size);
    const root = document.documentElement;
    if (size === 'large') {
      root.classList.add('font-large');
    } else {
      root.classList.remove('font-large');
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadSoundEnabled(): boolean {
  try {
    const saved = localStorage.getItem(SOUND_KEY);
    if (saved === null) return true;
    return saved !== 'false';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}
