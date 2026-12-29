import { useState } from 'react';
import {
  Search,
  UserPlus,
  ShieldCheck,
  ArrowDownToLine,
  ArrowUpToLine,
  Trash2,
  X,
} from 'lucide-react';
import type { AcademyState, TreeStepSnapshot } from '../types';
import { desktopApi } from '../api';
import { Button } from '../components/ui/Primitives';
import { RBTreeCanvas } from '../components/RBTreeCanvas';

export function TreeLabView({
  state,
  replaySteps,
  onClearReplay,
  onOpenAdd,
  onRequestDelete,
  onSelectWizard,
  onSearchCompleted,
  onToast,
}: {
  state: AcademyState;
  replaySteps: TreeStepSnapshot[] | null;
  onClearReplay: () => void;
  onOpenAdd: () => void;
  onRequestDelete: (wid: number) => void;
  onSelectWizard: (wid: number) => void;
  onSearchCompleted: () => void;
  onToast: (t: {
    tone: 'success' | 'error' | 'info';
    title: string;
    detail?: string;
  }) => void;
}) {
  const [searchId, setSearchId] = useState('');
  const [deleteId, setDeleteId] = useState('');
  const [showNil, setShowNil] = useState(false);
  const [pathIds, setPathIds] = useState<number[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [traceMsg, setTraceMsg] = useState<string>('');

  const handleSearchTrace = async () => {
    const raw = searchId.trim();
    if (!raw) return;
    try {
      const res = await desktopApi.searchWizardTrace(Number(raw));
      setPathIds(res.visited_ids);
      setSelectedId(res.found && res.wizard ? res.wizard.wizard_id : null);
      onSearchCompleted();
      if (res.found && res.wizard) {
        setTraceMsg(
          `یافت شد: ${res.wizard.name} (#${res.wizard.wizard_id}) در ${res.comparisons} مقایسه (${res.elapsed_us} µs) — مسیر: ${res.visited_ids.join(' ← ')}`
        );
        onToast({
          tone: 'success',
          title: `جادوگر #${res.wizard.wizard_id} پیدا شد`,
          detail: `${res.comparisons} مقایسه از ریشه تا گره (${res.elapsed_us} میکروثانیه).`,
        });
      } else {
        setTraceMsg(
          `شناسه ${raw} یافت نشد (${res.comparisons} مقایسه، مسیر طی‌شده: ${res.visited_ids.join(' ← ') || 'درخت خالی'}).`
        );
        onToast({
          tone: 'info',
          title: `شناسه ${raw} وجود ندارد`,
          detail: `${res.comparisons} گره بررسی شد.`,
        });
      }
    } catch (err) {
      onToast({ tone: 'error', title: 'خطای جست‌وجو', detail: err instanceof Error ? err.message : '' });
    }
  };

  const handleVerify = () => {
    onToast({
      tone: state.invariant_pass ? 'success' : 'error',
      title: state.invariant_pass
        ? 'تمام ۵ قانون درخت قرمز-سیاه برقرار هستند'
        : 'نقض قاعده در درخت تشخیص داده شد',
      detail: `گره‌ها: ${state.total} | ارتفاع: ${state.height} | ارتفاع سیاه: ${state.black_height} | برگ‌ها: ${state.leaves}`,
    });
  };

  return (
    <div className="flex flex-col h-full gap-3.5 pb-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
            آزمایشگاه درخت قرمز-سیاه
          </h1>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            جابه‌جایی با درگ، بزرگ‌نمایی با اسکرول و کلیک روی هر گره برای مشاهده جزئیات
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleVerify}>
            <ShieldCheck size={14} className="text-[var(--emerald)]" />
            <span>بررسی ۵ قانون</span>
          </Button>
          {state.min_wizard && (
            <Button
              variant="subtle"
              size="sm"
              onClick={() => {
                setSelectedId(state.min_wizard!.wizard_id);
                onSelectWizard(state.min_wizard!.wizard_id);
              }}
            >
              <ArrowDownToLine size={13} />
              <span>کمینه: #{state.min_wizard.wizard_id}</span>
            </Button>
          )}
          {state.max_wizard && (
            <Button
              variant="subtle"
              size="sm"
              onClick={() => {
                setSelectedId(state.max_wizard!.wizard_id);
                onSelectWizard(state.max_wizard!.wizard_id);
              }}
            >
              <ArrowUpToLine size={13} />
              <span>بیشینه: #{state.max_wizard.wizard_id}</span>
            </Button>
          )}
          <Button variant="primary" size="sm" onClick={onOpenAdd}>
            <UserPlus size={14} />
            <span>درج جادوگر</span>
          </Button>
        </div>
      </div>

      {/* Live Action Bar (Search Path + Quick Delete + Metrics Chips) */}
      <div className="surface-card rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl px-2.5 h-9">
            <Search size={14} className="text-[var(--ink-muted)]" />
            <input
              type="number"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearchTrace()}
              placeholder="ردیابی مسیر شناسه..."
              className="w-36 bg-transparent text-xs font-mono-num text-right text-[var(--ink)] outline-none placeholder:font-[Vazirmatn]"
            />
            <button
              onClick={handleSearchTrace}
              className="text-xs font-bold text-[var(--indigo)] hover:underline px-1 cursor-pointer"
            >
              ردیابی
            </button>
            {pathIds.length > 0 && (
              <button
                onClick={() => {
                  setPathIds([]);
                  setTraceMsg('');
                }}
                className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                title="پاک کردن مسیر"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl px-2.5 h-9">
            <Trash2 size={14} className="text-[var(--crimson)]" />
            <input
              type="number"
              value={deleteId}
              onChange={(e) => setDeleteId(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && deleteId.trim()) {
                  onRequestDelete(Number(deleteId));
                  setDeleteId('');
                }
              }}
              placeholder="شناسه برای حذف..."
              className="w-32 bg-transparent text-xs font-mono-num text-right text-[var(--ink)] outline-none placeholder:font-[Vazirmatn]"
            />
            <button
              onClick={() => {
                if (deleteId.trim()) {
                  onRequestDelete(Number(deleteId));
                  setDeleteId('');
                }
              }}
              className="text-xs font-bold text-[var(--crimson)] hover:underline px-1 cursor-pointer"
            >
              حذف
            </button>
          </div>
        </div>

        {/* Compact Telemetry Strip */}
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)]">
            گره: <strong className="font-mono-num">{state.total}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)]">
            برگ: <strong className="font-mono-num">{state.leaves}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)]">
            ارتفاع: <strong className="font-mono-num">{state.height}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)]">
            ارتفاع سیاه: <strong className="font-mono-num">{state.black_height}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)]">
            چرخش L/R:{' '}
            <strong className="font-mono-num">
              {state.left_rotations}/{state.right_rotations}
            </strong>
          </span>
        </div>
      </div>

      {traceMsg && (
        <div className="px-4 py-2 rounded-xl bg-[var(--indigo-soft)] text-[var(--indigo)] text-xs font-medium flex items-center justify-between gap-2">
          <span>{traceMsg}</span>
          <button
            onClick={() => {
              setTraceMsg('');
              setPathIds([]);
            }}
            className="cursor-pointer opacity-75 hover:opacity-100"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Main D3 Interactive Canvas */}
      <div className="flex-1 min-h-[420px]">
        <RBTreeCanvas
          rootId={state.tree.root_id}
          nodes={state.tree.nodes}
          truncated={state.tree.truncated}
          totalCount={state.total}
          limit={state.tree.limit}
          height={510}
          showNil={showNil}
          onToggleNil={() => setShowNil((v) => !v)}
          selectedId={selectedId}
          pathIds={pathIds}
          replaySteps={replaySteps}
          onClearReplay={onClearReplay}
          onNodeClick={(id) => {
            setSelectedId(id);
            onSelectWizard(id);
          }}
        />
      </div>
    </div>
  );
}
