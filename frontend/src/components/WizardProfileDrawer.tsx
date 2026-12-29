import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Pencil,
  Trash2,
  GitBranch,
  Swords,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { NodeMeta, Wizard } from '../types';
import { magicFa, houseColor } from '../labels';
import { Button, HousePill, NodeColorChip, RankBadge } from './ui/Primitives';

export function WizardProfileDrawer({
  wizard,
  nodeMeta,
  onClose,
  onEdit,
  onDelete,
  onFocusTree,
  onChallenge,
}: {
  wizard: Wizard | null;
  nodeMeta: NodeMeta | null;
  onClose: () => void;
  onEdit: (w: Wizard) => void;
  onDelete: (w: Wizard) => void;
  onFocusTree: (wid: number) => void;
  onChallenge: (wid: number) => void;
}) {
  return (
    <AnimatePresence>
      {wizard && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] bg-black/30 backdrop-blur-[1px] flex justify-end"
          onMouseDown={onClose}
        >
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 35 }}
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] h-full surface-card border-r border-[var(--border)] shadow-[var(--shadow-lg)] flex flex-col"
          >
            {/* Header banner */}
            <div
              className="px-6 pt-5 pb-5 border-b border-[var(--border)]"
              style={{
                background: `linear-gradient(135deg, color-mix(in srgb, ${houseColor(wizard.house)} 10%, var(--bg-surface)) 0%, var(--bg-surface) 80%)`,
              }}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--ink)]">
                  ID #{wizard.wizard_id}
                </span>
                <button
                  onClick={onClose}
                  className="w-8 h-8 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
                >
                  <X size={17} />
                </button>
              </div>
              <h2 className="text-xl font-extrabold text-[var(--ink)]">{wizard.name}</h2>
              <p className="text-xs text-[var(--ink-secondary)] mt-1">
                {magicFa(wizard.magic_type)} • {wizard.age} ساله
              </p>
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                <HousePill house={wizard.house} />
                <RankBadge rank={wizard.rank} />
                {nodeMeta && <NodeColorChip color={nodeMeta.color} />}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Tournament Score card */}
              <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border)] p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                    <Trophy size={14} className="text-[var(--amber)]" />
                    امتیاز مسابقه
                  </span>
                  <span className="font-mono-num text-xl font-extrabold text-[var(--indigo)]">
                    {wizard.tournament_score.toFixed(2)}
                  </span>
                </div>
                <div className="space-y-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--ink-secondary)]">سطح قدرت (وزن ۰٫۷)</span>
                      <span className="font-mono-num font-semibold text-[var(--ink)]">
                        {wizard.power_level} / 100
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-inset)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${wizard.power_level}%`,
                          backgroundColor: 'var(--crimson)',
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--ink-secondary)]">
                        سطح تجربه (وزن ۰٫۳ • تجربه خام{' '}
                        <span className="font-mono-num">{wizard.experience}</span>)
                      </span>
                      <span className="font-mono-num font-semibold text-[var(--ink)]">
                        {wizard.experience_level.toFixed(1)} / 100
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-inset)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${wizard.experience_level}%`,
                          backgroundColor: 'var(--emerald)',
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Match record */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-[var(--border)] p-3 text-center">
                  <div className="text-[11px] text-[var(--ink-muted)]">برد</div>
                  <div className="font-mono-num text-lg font-extrabold text-[var(--emerald)] mt-0.5">
                    {wizard.wins}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-3 text-center">
                  <div className="text-[11px] text-[var(--ink-muted)]">باخت</div>
                  <div className="font-mono-num text-lg font-extrabold text-[var(--crimson)] mt-0.5">
                    {wizard.losses}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-3 text-center">
                  <div className="text-[11px] text-[var(--ink-muted)]">مساوی</div>
                  <div className="font-mono-num text-lg font-extrabold text-[var(--ink-secondary)] mt-0.5">
                    {wizard.draws}
                  </div>
                </div>
              </div>

              {/* RB-Tree Node Position */}
              {nodeMeta && (
                <div className="rounded-2xl border border-[var(--border)] p-4">
                  <div className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5 mb-3">
                    <GitBranch size={14} className="text-[var(--indigo)]" />
                    موقعیت در درخت قرمز-سیاه
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-[var(--bg-subtle)] flex justify-between">
                      <span className="text-[var(--ink-muted)]">عمق:</span>
                      <span className="font-mono-num font-bold">{nodeMeta.depth}</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[var(--bg-subtle)] flex justify-between">
                      <span className="text-[var(--ink-muted)]">والد:</span>
                      <span className="font-mono-num font-bold">
                        {nodeMeta.parent_id ? `#${nodeMeta.parent_id}` : 'ریشه'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[var(--bg-subtle)] flex justify-between">
                      <span className="text-[var(--ink-muted)]">فرزند چپ:</span>
                      <span className="font-mono-num font-bold">
                        {nodeMeta.left_id ? `#${nodeMeta.left_id}` : 'NIL'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[var(--bg-subtle)] flex justify-between">
                      <span className="text-[var(--ink-muted)]">فرزند راست:</span>
                      <span className="font-mono-num font-bold">
                        {nodeMeta.right_id ? `#${nodeMeta.right_id}` : 'NIL'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Spells */}
              <div>
                <div className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5 mb-2.5">
                  <Sparkles size={14} className="text-[var(--amber)]" />
                  طلسم‌های آموخته‌شده ({wizard.spells.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {wizard.spells.length === 0 ? (
                    <span className="text-xs text-[var(--ink-muted)]">طلسمی ثبت نشده است.</span>
                  ) : (
                    wizard.spells.map((sp) => (
                      <span
                        key={sp}
                        className="px-3 py-1 rounded-full text-xs font-medium bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--ink)]"
                      >
                        {sp}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Funnel CTAs */}
            <div className="px-5 py-4 border-t border-[var(--border)] bg-[var(--bg-subtle)]/50 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    onFocusTree(wizard.wizard_id);
                    onClose();
                  }}
                >
                  <GitBranch size={15} />
                  <span>نمایش در درخت</span>
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    onChallenge(wizard.wizard_id);
                    onClose();
                  }}
                >
                  <Swords size={15} />
                  <span>دعوت به مسابقه</span>
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="subtle"
                  size="sm"
                  onClick={() => {
                    onEdit(wizard);
                    onClose();
                  }}
                >
                  <Pencil size={14} />
                  <span>ویرایش</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-[var(--crimson)] hover:bg-[var(--crimson-soft)]"
                  onClick={() => onDelete(wizard)}
                >
                  <Trash2 size={14} />
                  <span>حذف از درخت</span>
                </Button>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
