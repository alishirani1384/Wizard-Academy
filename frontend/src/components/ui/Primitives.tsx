import type { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X, Flame, Droplets, Mountain, Wind } from 'lucide-react';
import clsx from 'clsx';
import { HOUSE_META, RANK_META, houseColor, houseFa, houseSoft, rankFa } from '../../labels';

export interface ToastItem {
  id: string;
  tone: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function Button({
  children,
  variant = 'secondary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle';
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizes = {
    sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
    md: 'h-9 px-3.5 text-sm gap-2 rounded-xl',
    lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
  };
  const variants = {
    primary:
      'bg-[var(--ink)] text-[var(--bg-surface)] hover:opacity-90 active:scale-[0.98] shadow-[var(--shadow-xs)] border border-transparent',
    secondary:
      'bg-[var(--bg-surface)] text-[var(--ink)] border border-[var(--border)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] active:scale-[0.98] shadow-[var(--shadow-xs)]',
    subtle:
      'bg-[var(--bg-subtle)] text-[var(--ink)] hover:bg-[var(--bg-inset)] border border-transparent active:scale-[0.98]',
    ghost:
      'bg-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--bg-subtle)] border border-transparent',
    danger:
      'bg-[var(--crimson)] text-white hover:opacity-90 active:scale-[0.98] border border-transparent shadow-[var(--shadow-xs)]',
  };

  return (
    <button
      {...props}
      className={clsx(
        'inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap',
        sizes[size],
        variants[variant],
        className
      )}
    >
      {children}
    </button>
  );
}

export function HouseIcon({ house, size = 14 }: { house: string; size?: number }) {
  switch (house) {
    case 'Fire':
      return <Flame size={size} />;
    case 'Water':
      return <Droplets size={size} />;
    case 'Earth':
      return <Mountain size={size} />;
    case 'Air':
      return <Wind size={size} />;
    default:
      return <Flame size={size} />;
  }
}

export function HousePill({ house }: { house: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium"
      style={{
        color: houseColor(house),
        backgroundColor: houseSoft(house),
      }}
    >
      <HouseIcon house={house} size={12} />
      {houseFa(house)}
    </span>
  );
}

export function RankBadge({ rank }: { rank: string }) {
  const meta = RANK_META[rank] ?? {
    fa: rankFa(rank),
    colorVar: 'var(--ink-secondary)',
    softVar: 'var(--bg-subtle)',
  };
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold"
      style={{ color: meta.colorVar, backgroundColor: meta.softVar }}
    >
      {meta.fa}
    </span>
  );
}

export function NodeColorChip({ color }: { color: 'RED' | 'BLACK' }) {
  const isRed = color === 'RED';
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold"
      style={{
        backgroundColor: isRed ? 'var(--crimson-soft)' : 'var(--bg-subtle)',
        color: isRed ? 'var(--crimson)' : 'var(--ink)',
        border: `1px solid ${isRed ? 'color-mix(in srgb, var(--crimson) 28%, transparent)' : 'var(--border)'}`,
      }}
    >
      <span
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: isRed ? 'var(--crimson)' : 'var(--obsidian)' }}
      />
      {isRed ? 'قرمز' : 'سیاه'}
    </span>
  );
}

export function StatTile({
  label,
  value,
  hint,
  accent,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="surface-card rounded-2xl p-4 transition-all duration-200 hover:border-[var(--border-strong)]">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-xs font-medium text-[var(--ink-muted)]">{label}</span>
        {icon && (
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{
              backgroundColor: accent ? `color-mix(in srgb, ${accent} 12%, transparent)` : 'var(--bg-subtle)',
              color: accent ?? 'var(--ink-secondary)',
            }}
          >
            {icon}
          </span>
        )}
      </div>
      <div
        className="text-2xl font-extrabold tracking-tight font-mono-num text-right"
        style={{ color: accent ?? 'var(--ink)' }}
      >
        {value}
      </div>
      {hint && <div className="text-[11px] text-[var(--ink-muted)] mt-1">{hint}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <div className="w-12 h-12 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--ink-muted)] mb-4">
        {icon}
      </div>
      <h3 className="text-base font-bold text-[var(--ink)] mb-1.5">{title}</h3>
      <p className="text-sm text-[var(--ink-muted)] max-w-sm mb-5 leading-7">{description}</p>
      {action}
    </div>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="fixed bottom-5 left-5 z-[90] flex flex-col gap-2.5 w-[350px] max-w-[calc(100vw-2rem)] pointer-events-none">
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const toneStyle =
            t.tone === 'success'
              ? { color: 'var(--emerald)', bg: 'var(--emerald-soft)', Icon: CheckCircle2 }
              : t.tone === 'error'
                ? { color: 'var(--crimson)', bg: 'var(--crimson-soft)', Icon: AlertCircle }
                : { color: 'var(--indigo)', bg: 'var(--indigo-soft)', Icon: Info };
          const Icon = toneStyle.Icon;

          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="pointer-events-auto surface-card rounded-2xl p-3.5 shadow-[var(--shadow-lg)] flex items-start gap-3"
            >
              <span
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                style={{ backgroundColor: toneStyle.bg, color: toneStyle.color }}
              >
                <Icon size={17} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-[var(--ink)]">{t.title}</div>
                {t.detail && (
                  <div className="text-xs text-[var(--ink-secondary)] mt-0.5 leading-6">
                    {t.detail}
                  </div>
                )}
                {t.actionLabel && t.onAction && (
                  <button
                    onClick={() => {
                      t.onAction?.();
                      onDismiss(t.id);
                    }}
                    className="mt-2 text-xs font-semibold hover:underline cursor-pointer"
                    style={{ color: toneStyle.color }}
                  >
                    {t.actionLabel} ←
                  </button>
                )}
              </div>
              <button
                onClick={() => onDismiss(t.id)}
                className="text-[var(--ink-muted)] hover:text-[var(--ink)] p-0.5 cursor-pointer"
                aria-label="بستن"
              >
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export { HOUSE_META };
