import React from 'react';
import {MoreVertical, PlusSquare, Share, Smartphone, X} from 'lucide-react';

interface InstallGuideModalProps {
  isIOS: boolean;
  onClose: () => void;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({isIOS, onClose}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="অফলাইন অ্যাপ ইনস্টল নির্দেশিকা"
    >
      <div className="w-full max-w-md rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]">
              <Smartphone className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-[var(--ink-primary)]">
                অফলাইন অ্যাপ হিসেবে ইনস্টল করো
              </h2>
              <p className="text-sm text-[var(--ink-secondary)]">
                ইন্টারনেট ছাড়াই হোম স্ক্রিন থেকে পড়ো
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করো"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ol className="mt-5 space-y-3 text-sm sm:text-base leading-[1.8] text-[var(--ink-primary)]">
          {isIOS ? (
            <>
              <li className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-emerald-soft)] font-semibold text-[var(--accent-emerald)]">
                  ১
                </span>
                <div>
                  Safari ব্রাউজারের নিচে{' '}
                  <strong className="inline-flex items-center gap-1 font-semibold">
                    <Share className="h-4 w-4 text-[var(--accent-emerald)]" /> Share
                  </strong>{' '}
                  বাটনে ট্যাপ করো।
                </div>
              </li>
              <li className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-emerald-soft)] font-semibold text-[var(--accent-emerald)]">
                  ২
                </span>
                <div>
                  নিচে স্ক্রল করে{' '}
                  <strong className="inline-flex items-center gap-1 font-semibold">
                    <PlusSquare className="h-4 w-4 text-[var(--accent-emerald)]" /> Add to Home
                    Screen / হোম স্ক্রিনে যোগ করুন
                  </strong>{' '}
                  ট্যাপ করে <strong>Add</strong> দাও।
                </div>
              </li>
            </>
          ) : (
            <>
              <li className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-emerald-soft)] font-semibold text-[var(--accent-emerald)]">
                  ১
                </span>
                <div>
                  ব্রাউজারের উপরের ডানদিকে{' '}
                  <strong className="inline-flex items-center gap-1 font-semibold">
                    <MoreVertical className="h-4 w-4 text-[var(--accent-emerald)]" /> মেনু (⋮)
                  </strong>{' '}
                  বা Share আইকনে ট্যাপ করো।
                </div>
              </li>
              <li className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-emerald-soft)] font-semibold text-[var(--accent-emerald)]">
                  ২
                </span>
                <div>
                  <strong>"Install app"</strong> অথবা{' '}
                  <strong>"Add to Home Screen / হোম স্ক্রিনে যোগ করুন"</strong> ট্যাপ করলেই অ্যাপটি
                  অফলাইনে ব্যবহারের জন্য যুক্ত হয়ে যাবে।
                </div>
              </li>
            </>
          )}
        </ol>

        <div className="mt-5 safe-bottom">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] w-full rounded-xl bg-[var(--accent-emerald)] px-4 text-base font-semibold text-[var(--on-accent)] hover:bg-[var(--accent-emerald-hover)] cursor-pointer"
          >
            বুঝেছি
          </button>
        </div>
      </div>
    </div>
  );
};
