import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, GitBranch, Presentation, ArrowLeft, PlusCircle, X } from 'lucide-react';
import { Button } from './ui/Primitives';

export function WelcomeFunnel({
  open,
  hasData,
  onStartSample,
  onStartEmpty,
  onStartDefense,
  onClose,
}: {
  open: boolean;
  hasData: boolean;
  onStartSample: () => void;
  onStartEmpty: () => void;
  onStartDefense: () => void;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] bg-[var(--bg-canvas)]/95 backdrop-blur-md flex items-center justify-center p-6 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="relative w-full max-w-[920px] surface-card rounded-[28px] p-8 md:p-11 shadow-[var(--shadow-lg)] overflow-hidden"
          >
            {hasData && (
              <button
                onClick={onClose}
                className="absolute top-6 left-6 w-9 h-9 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer transition-colors"
                aria-label="بستن"
              >
                <X size={18} />
              </button>
            )}

            {/* Editorial top motif */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-9">
              <div className="max-w-[540px]">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--indigo-soft)] text-[var(--indigo)] text-xs font-semibold mb-4">
                  <Sparkles size={13} />
                  <span>سامانه مدیریت آکادمی جادوگری • درخت قرمز-سیاه</span>
                </div>
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[var(--ink)] leading-[1.35]">
                  آغاز تجربه هوشمند
                  <br />
                  <span style={{ color: 'var(--crimson)' }}>ساختمان داده</span> و مدیریت جادوگران
                </h1>
                <p className="text-sm text-[var(--ink-secondary)] mt-3.5 leading-8">
                  تمامی عملیات درج، جست‌وجو، حذف، پیمایش، رتبه‌بندی و مسابقات مستقیماً روی
                  درخت قرمز-سیاه، <span className="font-mono-num font-semibold">Merge Sort</span> و{' '}
                  <span className="font-mono-num font-semibold">CustomMaxHeap</span> دست‌ساز در
                  پایتون اجرا می‌شوند و با انیمیشن زنده نمایش داده می‌شوند.
                </p>
              </div>

              {/* Minimal artistic mini Red-Black Tree emblem */}
              <div className="hidden md:flex items-center justify-center w-[210px] h-[160px] rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border)] dot-grid-bg shrink-0">
                <svg viewBox="0 0 210 150" className="w-full h-full">
                  <line x1="105" y1="32" x2="55" y2="82" stroke="var(--border-strong)" strokeWidth="2.2" />
                  <line x1="105" y1="32" x2="155" y2="82" stroke="var(--border-strong)" strokeWidth="2.2" />
                  <line x1="55" y1="82" x2="30" y2="126" stroke="var(--border-strong)" strokeWidth="2" />
                  <line x1="55" y1="82" x2="80" y2="126" stroke="var(--border-strong)" strokeWidth="2" />
                  <line x1="155" y1="82" x2="130" y2="126" stroke="var(--border-strong)" strokeWidth="2" />
                  <line x1="155" y1="82" x2="180" y2="126" stroke="var(--border-strong)" strokeWidth="2" />

                  <circle cx="105" cy="32" r="18" fill="var(--obsidian)" stroke="var(--obsidian-ring)" strokeWidth="2" />
                  <text x="105" y="36" textAnchor="middle" fill="#fff" fontSize="10" fontFamily="JetBrains Mono">1035</text>

                  <circle cx="55" cy="82" r="16" fill="var(--crimson)" />
                  <text x="55" y="86" textAnchor="middle" fill="#fff" fontSize="9.5" fontFamily="JetBrains Mono">1018</text>

                  <circle cx="155" cy="82" r="16" fill="var(--crimson)" />
                  <text x="155" y="86" textAnchor="middle" fill="#fff" fontSize="9.5" fontFamily="JetBrains Mono">1062</text>

                  {[30, 80, 130, 180].map((cx, i) => (
                    <g key={cx}>
                      <circle cx={cx} cy="126" r="12" fill="var(--obsidian)" stroke="var(--obsidian-ring)" strokeWidth="1.5" />
                      <text x={cx} y="129" textAnchor="middle" fill="#fff" fontSize="7.5" fontFamily="JetBrains Mono">
                        {[1010, 1024, 1048, 1071][i]}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>

            {/* 3 Clear Funnel Paths */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Primary recommended path */}
              <button
                onClick={onStartSample}
                className="group text-right p-5 rounded-2xl border-2 border-[var(--indigo)] bg-[var(--indigo-soft)]/50 hover:bg-[var(--indigo-soft)] transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[188px]"
              >
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <span className="w-10 h-10 rounded-xl bg-[var(--indigo)] text-white flex items-center justify-center shadow-sm">
                      <GitBranch size={19} />
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] text-[var(--indigo)] border border-[var(--border)]">
                      پیشنهاد اصلی
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[var(--ink)] mb-1.5">
                    شروع با ۲۰ جادوگر نمونه
                  </h3>
                  <p className="text-xs text-[var(--ink-secondary)] leading-6">
                    آکادمی فوراً با ۲۰ جادوگر فارسی (شامل بازه ۱۰۱۰ تا ۱۰۵۰) داخل درخت متوازن
                    آماده کاوش و آزمایش می‌شود.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--indigo)] mt-4 group-hover:-translate-x-1 transition-transform">
                  <span>ورود به آکادمی</span>
                  <ArrowLeft size={14} />
                </div>
              </button>

              {/* Guided Defense Mode */}
              <button
                onClick={onStartDefense}
                className="group text-right p-5 rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] hover:border-[var(--crimson)] hover:bg-[var(--crimson-soft)]/40 transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[188px]"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[var(--crimson-soft)] text-[var(--crimson)] flex items-center justify-center mb-3.5">
                    <Presentation size={19} />
                  </div>
                  <h3 className="text-base font-extrabold text-[var(--ink)] mb-1.5">
                    مسیر هدایت‌شده جلسه دفاع
                  </h3>
                  <p className="text-xs text-[var(--ink-secondary)] leading-6">
                    چک‌لیست تعاملی ۶ مرحله‌ای برای نمایش سریع درج، جست‌وجو، حذف، سه پیمایش،
                    رتبه‌بندی و بنچمارک در حضور استاد.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--crimson)] mt-4 group-hover:-translate-x-1 transition-transform">
                  <span>شروع ارائه دفاع</span>
                  <ArrowLeft size={14} />
                </div>
              </button>

              {/* Blank Canvas */}
              <button
                onClick={onStartEmpty}
                className="group text-right p-5 rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[188px]"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[var(--bg-subtle)] text-[var(--ink)] flex items-center justify-center mb-3.5">
                    <PlusCircle size={19} />
                  </div>
                  <h3 className="text-base font-extrabold text-[var(--ink)] mb-1.5">
                    شروع از درخت خالی
                  </h3>
                  <p className="text-xs text-[var(--ink-secondary)] leading-6">
                    اولین جادوگر را خودتان ثبت کنید و گام‌به‌گام تشکیل ریشه، چرخش‌ها و تغییر رنگ
                    درخت را از صفر ببینید.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)] mt-4 group-hover:-translate-x-1 transition-transform">
                  <span>ساخت از صفر</span>
                  <ArrowLeft size={14} />
                </div>
              </button>
            </div>

            <div className="mt-7 pt-5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
              <span>میان‌بر کلیدی برای جست‌وجو و جابه‌جایی سریع: <kbd className="font-mono-num px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)]">Ctrl + K</kbd></span>
              <div className="flex items-center gap-2">
                {hasData && (
                  <Button variant="ghost" size="sm" onClick={onClose}>
                    ادامه با داده‌های فعلی
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
