import { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, SlidersHorizontal, Route } from 'lucide-react';
import type { AcademyState, RangeResult, TraversalResult } from '../types';
import { desktopApi } from '../api';
import { Button, HousePill, NodeColorChip } from '../components/ui/Primitives';
import { RBTreeCanvas } from '../components/RBTreeCanvas';

export function TraversalsView({
  state,
  initialMode,
  initialRange,
  onSelectWizard,
  onTraversalDone,
  onToast,
}: {
  state: AcademyState;
  initialMode: 'inorder' | 'preorder' | 'postorder' | 'range' | null;
  initialRange: [number, number] | null;
  onSelectWizard: (wid: number) => void;
  onTraversalDone: () => void;
  onToast: (t: { tone: 'success' | 'error' | 'info'; title: string; detail?: string }) => void;
}) {
  const [traversal, setTraversal] = useState<TraversalResult | null>(null);
  const [rangeRes, setRangeRes] = useState<RangeResult | null>(null);
  const [lowId, setLowId] = useState('1010');
  const [highId, setHighId] = useState('1050');
  const [animIdx, setAnimIdx] = useState(-1);
  const [animPlaying, setAnimPlaying] = useState(false);

  const runTraversal = async (mode: 'inorder' | 'preorder' | 'postorder') => {
    try {
      const res = await desktopApi.getTraversal(mode);
      setRangeRes(null);
      setTraversal(res);
      setAnimIdx(0);
      setAnimPlaying(res.sequence_ids.length > 0 && res.sequence_ids.length <= 45);
      onTraversalDone();
    } catch (err) {
      onToast({ tone: 'error', title: 'خطا در پیمایش', detail: err instanceof Error ? err.message : '' });
    }
  };

  const runRange = async (low?: number, high?: number) => {
    const l = low ?? Number(lowId);
    const h = high ?? Number(highId);
    try {
      const res = await desktopApi.rangeSearchTrace(l, h);
      setTraversal(null);
      setAnimPlaying(false);
      setAnimIdx(-1);
      setRangeRes(res);
      onTraversalDone();
    } catch (err) {
      onToast({ tone: 'error', title: 'خطای جست‌وجوی بازه‌ای', detail: err instanceof Error ? err.message : '' });
    }
  };

  useEffect(() => {
    if (initialMode === 'range' && initialRange) {
      setLowId(String(initialRange[0]));
      setHighId(String(initialRange[1]));
      runRange(initialRange[0], initialRange[1]);
    } else if (initialMode === 'inorder' || initialMode === 'preorder' || initialMode === 'postorder') {
      runTraversal(initialMode);
    } else if (!traversal && !rangeRes && state.total > 0) {
      runTraversal('inorder');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode, initialRange?.[0], initialRange?.[1]]);

  useEffect(() => {
    if (!animPlaying || !traversal) return;
    if (animIdx >= traversal.sequence_ids.length - 1) {
      setAnimPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setAnimIdx((i) => i + 1), 460);
    return () => window.clearTimeout(t);
  }, [animPlaying, animIdx, traversal]);

  const activePulseId =
    traversal && animIdx >= 0 && animIdx < traversal.sequence_ids.length
      ? traversal.sequence_ids[animIdx]
      : null;

  const modeLabels: Record<string, string> = {
    inorder: 'Inorder (چپ ← ریشه ← راست • صعودی)',
    preorder: 'Preorder (ریشه ← چپ ← راست)',
    postorder: 'Postorder (چپ ← راست ← ریشه)',
  };

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
          پیمایش‌ها و جست‌وجوی بازه‌ای
        </h1>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          پخش زنده ترتیب ملاقات گره‌ها و هرس زیردرخت‌ها در جست‌وجوی بازه‌ای{' '}
          <span className="font-mono-num">O(log n + k)</span>
        </p>
      </div>

      {/* Controls Bar */}
      <div className="surface-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['inorder', 'preorder', 'postorder'] as const).map((m) => {
            const active = traversal?.mode === m;
            return (
              <Button
                key={m}
                variant={active ? 'primary' : 'subtle'}
                size="sm"
                onClick={() => runTraversal(m)}
              >
                <Route size={13} />
                <span className="font-mono-num">{m.charAt(0).toUpperCase() + m.slice(1)}</span>
              </Button>
            );
          })}
          {traversal && traversal.sequence_ids.length > 0 && (
            <div className="flex items-center gap-1 mr-1">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (animIdx >= traversal.sequence_ids.length - 1) setAnimIdx(0);
                  setAnimPlaying((p) => !p);
                }}
              >
                {animPlaying ? <Pause size={13} /> : <Play size={13} />}
                <span>{animPlaying ? 'توقف' : 'پخش انیمیشن'}</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAnimIdx(0);
                  setAnimPlaying(true);
                }}
                title="شروع مجدد"
              >
                <RotateCcw size={13} />
              </Button>
            </div>
          )}
        </div>

        {/* Range Search Inputs */}
        <div className="flex flex-wrap items-center gap-2 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl px-2.5 py-1.5">
          <SlidersHorizontal size={13} className="text-[var(--ink-muted)]" />
          <span className="text-xs text-[var(--ink-secondary)]">بازه:</span>
          <input
            type="number"
            value={lowId}
            onChange={(e) => setLowId(e.target.value)}
            className="w-20 h-7 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border)] text-xs font-mono-num text-center"
          />
          <span className="text-xs text-[var(--ink-muted)]">تا</span>
          <input
            type="number"
            value={highId}
            onChange={(e) => setHighId(e.target.value)}
            className="w-20 h-7 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border)] text-xs font-mono-num text-center"
          />
          <Button variant="primary" size="sm" onClick={() => runRange()}>
            جست‌وجوی بازه‌ای
          </Button>
        </div>
      </div>

      {/* Live Visual Tree */}
      <RBTreeCanvas
        rootId={state.tree.root_id}
        nodes={state.tree.nodes}
        truncated={state.tree.truncated}
        totalCount={state.total}
        limit={state.tree.limit}
        height={320}
        compact
        activePulseId={activePulseId}
        pathIds={traversal && animIdx >= 0 ? traversal.sequence_ids.slice(0, animIdx + 1) : []}
        matchIds={rangeRes ? rangeRes.match_ids : []}
        prunedIds={rangeRes ? rangeRes.pruned_ids : []}
        onNodeClick={onSelectWizard}
      />

      {/* Result Ribbon + Stats */}
      {(traversal || rangeRes) && (
        <div className="surface-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[var(--ink)]">
                {traversal
                  ? modeLabels[traversal.mode]
                  : `نتیجه جست‌وجوی بازه‌ای [${rangeRes!.low_id} تا ${rangeRes!.high_id}]`}
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                {traversal
                  ? `${traversal.total} جادوگر در ${traversal.elapsed_us} میکروثانیه`
                  : `${rangeRes!.total} جادوگر منطبق • ${rangeRes!.visited_ids.length} گره بازدید شده • ${rangeRes!.pruned_ids.length} زیردرخت هرس‌شده (${rangeRes!.elapsed_us} µs)`}
              </p>
            </div>
          </div>

          {/* Sequence Chips Ribbon */}
          <div className="flex flex-wrap items-center gap-1.5 max-h-[120px] overflow-y-auto p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)]">
            {traversal
              ? traversal.items.slice(0, 80).map((item, i) => {
                  const visited = i <= animIdx;
                  const current = i === animIdx;
                  return (
                    <button
                      key={`${item.wizard_id}-${i}`}
                      onClick={() => onSelectWizard(item.wizard_id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                        current
                          ? 'bg-[var(--amber)] text-white border-transparent scale-105'
                          : visited
                            ? 'bg-[var(--indigo-soft)] text-[var(--indigo)] border-[var(--indigo)]/40'
                            : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border-[var(--border)]'
                      }`}
                    >
                      <span className="font-mono-num font-bold">#{item.wizard_id}</span>{' '}
                      <span>{item.name.split(' ')[0]}</span>
                    </button>
                  );
                })
              : rangeRes!.matches.length === 0 ? (
                  <span className="text-xs text-[var(--ink-muted)]">
                    هیچ جادوگری در این بازه قرار ندارد.
                  </span>
                ) : (
                  rangeRes!.matches.map((w) => (
                    <button
                      key={w.wizard_id}
                      onClick={() => onSelectWizard(w.wizard_id)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--emerald-soft)] text-[var(--emerald)] border border-[var(--emerald)]/30 cursor-pointer hover:opacity-85"
                    >
                      <span className="font-mono-num">#{w.wizard_id}</span> {w.name}
                    </button>
                  ))
                )}
          </div>

          {/* Clean Results Table */}
          <div className="overflow-x-auto max-h-[290px] overflow-y-auto border border-[var(--border)] rounded-xl">
            <table className="w-full text-right text-xs">
              <thead className="sticky top-0 bg-[var(--bg-subtle)] border-b border-[var(--border)] text-[var(--ink-muted)] font-bold">
                <tr>
                  <th className="py-2.5 px-3">ترتیب</th>
                  <th className="py-2.5 px-3">شناسه</th>
                  <th className="py-2.5 px-3">نام جادوگر</th>
                  <th className="py-2.5 px-3">گروه</th>
                  {traversal && <th className="py-2.5 px-3">رنگ گره</th>}
                  <th className="py-2.5 px-3">قدرت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {traversal
                  ? traversal.items.map((item) => (
                      <tr
                        key={item.wizard_id}
                        onClick={() => onSelectWizard(item.wizard_id)}
                        className="hover:bg-[var(--bg-subtle)]/55 cursor-pointer"
                      >
                        <td className="py-2 px-3 font-mono-num text-[var(--ink-muted)]">
                          {item.order}
                        </td>
                        <td className="py-2 px-3 font-mono-num font-bold">#{item.wizard_id}</td>
                        <td className="py-2 px-3 font-semibold text-[var(--ink)]">{item.name}</td>
                        <td className="py-2 px-3">
                          <HousePill house={item.house} />
                        </td>
                        <td className="py-2 px-3">
                          <NodeColorChip color={item.color} />
                        </td>
                        <td className="py-2 px-3 font-mono-num font-bold">{item.power_level}</td>
                      </tr>
                    ))
                  : rangeRes!.matches.map((w, idx) => (
                      <tr
                        key={w.wizard_id}
                        onClick={() => onSelectWizard(w.wizard_id)}
                        className="hover:bg-[var(--bg-subtle)]/55 cursor-pointer"
                      >
                        <td className="py-2 px-3 font-mono-num text-[var(--ink-muted)]">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3 font-mono-num font-bold">#{w.wizard_id}</td>
                        <td className="py-2 px-3 font-semibold text-[var(--ink)]">{w.name}</td>
                        <td className="py-2 px-3">
                          <HousePill house={w.house} />
                        </td>
                        <td className="py-2 px-3 font-mono-num font-bold">{w.power_level}</td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
