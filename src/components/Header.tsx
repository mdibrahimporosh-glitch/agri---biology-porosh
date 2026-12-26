import React from 'react';
import {Download, Leaf, Moon, Sun, Volume2, VolumeX} from 'lucide-react';
import {FontSizeMode, ThemeMode} from '../utils/storage';

interface HeaderProps {
  theme: ThemeMode;
  fontSize: FontSizeMode;
  soundEnabled: boolean;
  isInstalled: boolean;
  onToggleTheme: () => void;
  onToggleFontSize: () => void;
  onToggleSound: () => void;
  onInstallClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  fontSize,
  soundEnabled,
  isInstalled,
  onToggleTheme,
  onToggleFontSize,
  onToggleSound,
  onInstallClick,
}) => {
  return (
    <header
      className="sticky top-0 z-30 h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/95 backdrop-blur-sm"
      role="banner"
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Clean single-line brand wordmark */}
        <div className="flex min-w-0 items-center gap-2 shrink-0">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]"
          >
            <Leaf className="h-4 w-4" />
          </span>
          <span className="text-base sm:text-lg font-bold tracking-tight text-[var(--ink-primary)] whitespace-nowrap">
            AgriBio Master
          </span>
        </div>

        {/* Zone 2: Compact, thumb-friendly reading, sound & install controls (>= 44px height) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'সাউন্ড ইফেক্ট বন্ধ করো' : 'সাউন্ড ইফেক্ট চালু করো'}
            aria-pressed={soundEnabled}
            title={soundEnabled ? 'সাউন্ড ইফেক্ট চালু আছে' : 'সাউন্ড ইফেক্ট বন্ধ আছে'}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border px-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              soundEnabled
                ? 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[var(--accent-emerald)] shrink-0" />
            ) : (
              <VolumeX className="h-4 w-4 text-[var(--ink-secondary)] shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleFontSize}
            aria-label={fontSize === 'large' ? 'স্বাভাবিক ফন্ট সাইজ (A)' : 'বড় ফন্ট সাইজ (A+)'}
            aria-pressed={fontSize === 'large'}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border px-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              fontSize === 'large'
                ? 'border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            {fontSize === 'large' ? 'A+' : 'A'}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'পেপার মোড চালু করো' : 'ডার্ক মোড চালু করো'}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 sm:px-3 text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-[var(--accent-amber)] shrink-0" />
                <span className="hidden sm:inline">পেপার মোড</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[var(--accent-emerald)] shrink-0" />
                <span className="hidden sm:inline">ডার্ক মোড</span>
              </>
            )}
          </button>

          {!isInstalled && (
            <button
              type="button"
              onClick={onInstallClick}
              aria-label="অ্যাপ ইনস্টল করো"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-emerald)] px-3 sm:px-3.5 text-sm font-semibold text-[var(--on-accent)] hover:bg-[var(--accent-emerald-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>ইনস্টল</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
