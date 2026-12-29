import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, GitBranch, Trash2, X } from 'lucide-react';
import type { Wizard } from '../types';
import { DELETE_CASE_META } from '../labels';
import { Button, NodeColorChip } from './ui/Primitives';

export function DeletePreviewModal({
  target,
  onCancel,
  onConfirm,
  loading,
}: {
  target: {
    wizard: Wizard;
    case_code: string;
    node_color: 'RED' | 'BLACK';
    replacement_id: number | null;
  } | null;
  onCancel: () => void;
  onConfirm: () => void;
  loading: boolean;
}) {
  const meta = target ? DELETE_CASE_META[target.case_code] : null;

  return (
    <AnimatePresence>
      {target && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[105] bg-black/45 backdrop-blur-[3px] flex items-center justify-center p-4"
          onMouseDown={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-[470px] surface-card rounded-2xl p-6 shadow-[var(--shadow-lg)]"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-[var(--crimson-soft)] text-[var(--crimson)] flex items-center justify-center shrink-0">
                  <AlertTriangle size={20} />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-[var(--ink)]">
                    پیش‌نمایش حذف از درخت قرمز-سیاه
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    بررسی دقیق اثر ساختاری پیش از تأیید حذف
                  </p>
                </div>
              </div>
              <button
                onClick={onCancel}
                className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer p-1"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] p-4 mb-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-sm font-bold text-[var(--ink)]">
                  {target.wizard.name}{' '}
                  <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                    #{target.wizard.wizard_id}
                  </span>
                </span>
                <NodeColorChip color={target.node_color} />
              </div>
              <div className="flex items-start gap-2 text-xs text-[var(--ink-secondary)] leading-6 mt-2.5 pt-2.5 border-t border-[var(--border)]">
                <GitBranch size={14} className="shrink-0 mt-1 text-[var(--indigo)]" />
                <div>
                  <div className="font-bold text-[var(--ink)]">{meta?.title ?? target.case_code}</div>
                  <p className="mt-0.5">{meta?.desc}</p>
                  {target.replacement_id !== null && (
                    <div className="mt-1.5 text-[var(--indigo)] font-semibold">
                      گره جایگزین:{' '}
                      <span className="font-mono-num">#{target.replacement_id}</span>
                    </div>
                  )}
                  <div className="mt-1.5 text-[var(--ink-muted)]">
                    {target.node_color === 'BLACK'
                      ? 'به‌دلیل سیاه بودن گره، ممکن است پس از حذف الگوریتم _delete_fixup اجرا شود (با بازپخش زنده!).'
                      : 'به‌دلیل قرمز بودن گره، ارتفاع سیاه درخت تغییر نمی‌کند.'}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" onClick={onCancel} disabled={loading}>
                انصراف
              </Button>
              <Button variant="danger" onClick={onConfirm} disabled={loading}>
                <Trash2 size={15} />
                <span>{loading ? 'در حال حذف...' : 'حذف و نمایش بازپخش درخت'}</span>
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
