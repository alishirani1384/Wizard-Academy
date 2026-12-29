import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  UserPlus,
  GitBranch,
  Route,
  Trophy,
  Swords,
  Gauge,
  Sun,
  Moon,
  Sparkles,
  Users,
  ArrowLeft,
  SlidersHorizontal,
} from 'lucide-react';
import type { ViewId, Wizard } from '../types';
import { houseFa } from '../labels';

interface CommandAction {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  wizards,
  theme,
  onNavigate,
  onOpenAdd,
  onSelectWizard,
  onRunTraversal,
  onQuickRange,
  onToggleTheme,
  onOpenWelcome,
}: {
  open: boolean;
  onClose: () => void;
  wizards: Wizard[];
  theme: 'light' | 'dark';
  onNavigate: (view: ViewId) => void;
  onOpenAdd: () => void;
  onSelectWizard: (wid: number) => void;
  onRunTraversal: (mode: 'inorder' | 'preorder' | 'postorder') => void;
  onQuickRange: (low: number, high: number) => void;
  onToggleTheme: () => void;
  onOpenWelcome: () => void;
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const actions = useMemo<CommandAction[]>(() => {
    const base: CommandAction[] = [
      {
        id: 'add-wizard',
        group: 'اقدامات سریع',
        label: 'ثبت جادوگر جدید (فرم گام‌به‌گام)',
        hint: 'درج در درخت قرمز-سیاه',
        icon: <UserPlus size={16} />,
        run: () => onOpenAdd(),
      },
      {
        id: 'tr-inorder',
        group: 'الگوریتم و پیمایش',
        label: 'اجرای پیمایش Inorder (مرتب صعودی)',
        hint: 'چپ ← ریشه ← راست',
        icon: <Route size={16} />,
        run: () => onRunTraversal('inorder'),
      },
      {
        id: 'tr-preorder',
        group: 'الگوریتم و پیمایش',
        label: 'اجرای پیمایش Preorder',
        hint: 'ریشه ← چپ ← راست',
        icon: <Route size={16} />,
        run: () => onRunTraversal('preorder'),
      },
      {
        id: 'tr-postorder',
        group: 'الگوریتم و پیمایش',
        label: 'اجرای پیمایش Postorder',
        hint: 'چپ ← راست ← ریشه',
        icon: <Route size={16} />,
        run: () => onRunTraversal('postorder'),
      },
      {
        id: 'range-demo',
        group: 'الگوریتم و پیمایش',
        label: 'جست‌وجوی بازه‌ای 1010 تا 1050',
        hint: 'مثال صورت مسئله',
        icon: <SlidersHorizontal size={16} />,
        run: () => onQuickRange(1010, 1050),
      },
      {
        id: 'nav-overview',
        group: 'صفحات سامانه',
        label: 'نمای کلی و مسیر دفاع',
        icon: <Sparkles size={16} />,
        run: () => onNavigate('overview'),
      },
      {
        id: 'nav-tree',
        group: 'صفحات سامانه',
        label: 'آزمایشگاه درخت قرمز-سیاه',
        icon: <GitBranch size={16} />,
        run: () => onNavigate('tree'),
      },
      {
        id: 'nav-wizards',
        group: 'صفحات سامانه',
        label: 'فهرست جادوگران',
        icon: <Users size={16} />,
        run: () => onNavigate('wizards'),
      },
      {
        id: 'nav-rankings',
        group: 'صفحات سامانه',
        label: 'رتبه‌بندی و فیلترها (Heap + Merge Sort)',
        icon: <Trophy size={16} />,
        run: () => onNavigate('rankings'),
      },
      {
        id: 'nav-arena',
        group: 'صفحات سامانه',
        label: 'میدان مسابقات جادوگری',
        icon: <Swords size={16} />,
        run: () => onNavigate('arena'),
      },
      {
        id: 'nav-bench',
        group: 'صفحات سامانه',
        label: 'آزمایشگاه کارایی و بنچمارک',
        icon: <Gauge size={16} />,
        run: () => onNavigate('benchmarks'),
      },
      {
        id: 'theme',
        group: 'تنظیمات',
        label: theme === 'dark' ? 'تغییر به پوسته روشن (آتلیه)' : 'تغییر به پوسته تیره (رصدخانه)',
        icon: theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />,
        run: () => onToggleTheme(),
      },
      {
        id: 'welcome',
        group: 'تنظیمات',
        label: 'نمایش مجدد صفحه خوش‌آمدگویی و انتخاب مسیر',
        icon: <Sparkles size={16} />,
        run: () => onOpenWelcome(),
      },
    ];

    const wizardItems: CommandAction[] = wizards.slice(0, 60).map((w) => ({
      id: `wiz-${w.wizard_id}`,
      group: 'جادوگران',
      label: `${w.name}`,
      hint: `#${w.wizard_id} • ${houseFa(w.house)} • قدرت ${w.power_level}`,
      icon: <span className="font-mono-num text-[11px] font-bold">#{w.wizard_id}</span>,
      run: () => onSelectWizard(w.wizard_id),
    }));

    return [...base, ...wizardItems];
  }, [wizards, theme, onNavigate, onOpenAdd, onSelectWizard, onRunTraversal, onQuickRange, onToggleTheme, onOpenWelcome]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 14);
    return actions
      .filter(
        (a) =>
          a.label.toLowerCase().includes(q) ||
          (a.hint && a.hint.toLowerCase().includes(q)) ||
          a.group.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [actions, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIndex, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-[3px] flex items-start justify-center pt-[12vh] px-4"
          onMouseDown={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-[580px] surface-card rounded-2xl shadow-[var(--shadow-lg)] overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border)]">
              <Search size={18} className="text-[var(--ink-muted)] shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جست‌وجوی جادوگر، شناسه، پیمایش یا دستور..."
                className="flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none"
              />
              <kbd className="font-mono-num text-[10px] px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--ink-muted)] border border-[var(--border)]">
                ESC
              </kbd>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="text-center py-10 text-sm text-[var(--ink-muted)]">
                  نتیجه‌ای برای «{query}» پیدا نشد.
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const selected = idx === activeIndex;
                  const showGroup = idx === 0 || filtered[idx - 1].group !== item.group;
                  return (
                    <div key={item.id}>
                      {showGroup && (
                        <div className="px-3 pt-2.5 pb-1 text-[11px] font-semibold text-[var(--ink-muted)]">
                          {item.group}
                        </div>
                      )}
                      <button
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => {
                          item.run();
                          onClose();
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-right transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[var(--indigo-soft)] text-[var(--indigo)]'
                            : 'text-[var(--ink)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <span className="shrink-0 opacity-85">{item.icon}</span>
                        <span className="flex-1 text-sm font-medium truncate">{item.label}</span>
                        {item.hint && (
                          <span className="text-[11px] text-[var(--ink-muted)] shrink-0">
                            {item.hint}
                          </span>
                        )}
                        {selected && <ArrowLeft size={14} className="shrink-0 opacity-80" />}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--bg-subtle)] flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
              <span>حرکت با کلیدهای ↑ ↓ و انتخاب با Enter</span>
              <span className="font-mono-num">Ctrl + K</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
