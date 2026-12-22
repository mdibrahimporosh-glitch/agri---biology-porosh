import React, {useRef, useState} from 'react';
import {Check, Copy, Download, RotateCcw, Upload, X} from 'lucide-react';
import {BackupPayload, UserProgress} from '../types/study';
import {
  createBackupJson,
  parseAndValidateBackup,
  toBnDigits,
} from '../utils/quizEngine';
import {FontSizeMode, ThemeMode} from '../utils/storage';

interface BackupModalProps {
  progress: UserProgress;
  theme: ThemeMode;
  fontSize: FontSizeMode;
  onRestore: (payload: BackupPayload) => void;
  onResetAll: () => void;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  progress,
  theme,
  fontSize,
  onRestore,
  onResetAll,
  onClose,
}) => {
  const [pasteText, setPasteText] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadBackup = () => {
    const json = createBackupJson(progress, {theme, fontSize});
    const blob = new Blob([json], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.download = `agribio-master-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusMessage({
      kind: 'success',
      text: 'ব্যাকআপ JSON ফাইল ডাউনলোড হয়েছে। এটি নিরাপদে রেখে দাও।',
    });
  };

  const handleCopyBackup = async () => {
    try {
      const json = createBackupJson(progress, {theme, fontSize});
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setStatusMessage({
        kind: 'success',
        text: 'ব্যাকআপ JSON ক্লিপবোর্ডে কপি হয়েছে।',
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMessage({
        kind: 'error',
        text: 'ক্লিপবোর্ডে কপি করা যায়নি; ডাউনলোড বাটন ব্যবহার করো।',
      });
    }
  };

  const applyRestore = (raw: string) => {
    const result = parseAndValidateBackup(raw.trim());
    if (!result.ok) {
      setStatusMessage({kind: 'error', text: result.error});
      return;
    }
    onRestore(result.payload);
    setPasteText('');
    setStatusMessage({
      kind: 'success',
      text: `সফলভাবে রিস্টোর হয়েছে! (${toBnDigits(
        result.payload.progress.masteredQuestionIds.length
      )}টি মাস্টার্ড MCQ লোড হয়েছে)`,
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        applyRestore(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ব্যাকআপ ও রিস্টোর"
    >
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div>
            <h2 className="text-lg font-bold text-[var(--ink-primary)]">
              ব্যাকআপ / রিস্টোর (১০০% অফলাইন)
            </h2>
            <p className="text-sm text-[var(--ink-secondary)]">
              তোমার সব প্রগ্রেস ফোনের localStorage-এ সংরক্ষিত থাকে।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ব্যাকআপ উইন্ডো বন্ধ করো"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-5 p-5">
          {/* Current Progress Snapshot */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3">
              <div className="font-mono-num text-lg font-bold text-[var(--accent-emerald)]">
                {toBnDigits(progress.masteredQuestionIds.length)}
              </div>
              <div className="text-sm text-[var(--ink-secondary)]">মাস্টার্ড MCQ</div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3">
              <div className="font-mono-num text-lg font-bold text-[var(--accent-amber)]">
                {toBnDigits(progress.masteredFlashcardIds.length)}
              </div>
              <div className="text-sm text-[var(--ink-secondary)]">ফ্ল্যাশকার্ড</div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3">
              <div className="font-mono-num text-lg font-bold text-[var(--accent-crimson)]">
                {toBnDigits(Object.keys(progress.mistakes).length)}
              </div>
              <div className="text-sm text-[var(--ink-secondary)]">ভুলের খাতা</div>
            </div>
          </div>

          {statusMessage && (
            <div
              role="status"
              className={`rounded-xl border p-3.5 text-sm font-medium ${
                statusMessage.kind === 'success'
                  ? 'border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                  : 'border-[var(--accent-crimson-border)] bg-[var(--accent-crimson-soft)] text-[var(--accent-crimson)]'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {/* Export Section */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              ১. প্রগ্রেস ব্যাকআপ নাও (JSON)
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-emerald)] px-4 text-sm font-semibold text-[var(--on-accent)] hover:bg-[var(--accent-emerald-hover)] cursor-pointer"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span>JSON ডাউনলোড</span>
              </button>
              <button
                type="button"
                onClick={handleCopyBackup}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm font-semibold text-[var(--ink-primary)] cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4 text-[var(--accent-emerald)]" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'কপি হয়েছে' : 'JSON কপি করো'}</span>
              </button>
            </div>
          </div>

          {/* Import / Restore Section */}
          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              ২. আগের ব্যাকআপ রিস্টোর করো
            </h3>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-page)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-emerald)] cursor-pointer"
            >
              <Upload className="h-4 w-4 text-[var(--accent-emerald)]" />
              <span>JSON ফাইল নির্বাচন করে রিস্টোর করো</span>
            </button>

            <label className="block text-sm text-[var(--ink-secondary)]" htmlFor="backup-paste">
              অথবা কপি করা JSON নিচে পেস্ট করো:
            </label>
            <textarea
              id="backup-paste"
              rows={3}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder='{"app":"AgriBioMaster", ...}'
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 font-mono-num text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]"
            />
            <button
              type="button"
              disabled={!pasteText.trim()}
              onClick={() => applyRestore(pasteText)}
              className="min-h-[44px] w-full rounded-xl border border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] px-4 text-sm font-semibold text-[var(--accent-emerald)] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
            >
              পেস্ট করা JSON থেকে রিস্টোর করো
            </button>
          </div>

          {/* Safe Reset */}
          <div className="border-t border-[var(--border-subtle)] pt-4">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-crimson)] hover:underline cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>সব প্রগ্রেস রিসেট করো</span>
              </button>
            ) : (
              <div className="rounded-xl border border-[var(--accent-crimson-border)] bg-[var(--accent-crimson-soft)] p-3.5">
                <p className="text-sm font-medium text-[var(--ink-primary)]">
                  নিশ্চিত? সব মাস্টারি ও ভুলের খাতা মুছে যাবে। আগে ব্যাকআপ নিয়ে নেওয়া ভালো।
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAll();
                      setConfirmReset(false);
                      setStatusMessage({kind: 'success', text: 'সব প্রগ্রেস নতুনভাবে রিসেট করা হয়েছে।'});
                    }}
                    className="min-h-[44px] rounded-xl bg-[var(--accent-crimson)] px-4 text-sm font-semibold text-[var(--on-accent)] cursor-pointer"
                  >
                    হ্যাঁ, রিসেট করো
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 text-sm font-semibold text-[var(--ink-primary)] cursor-pointer"
                  >
                    বাতিল
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
