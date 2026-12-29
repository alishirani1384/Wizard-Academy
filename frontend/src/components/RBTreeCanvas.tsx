import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Play,
  Pause,
  ChevronRight,
  ChevronLeft,
  X,
} from 'lucide-react';
import type { SnapshotNode, TreeStepSnapshot } from '../types';
import { houseFa, shortFirstName } from '../labels';

interface TreeLayoutDatum {
  key: string;
  isNil: boolean;
  node?: SnapshotNode;
  children?: TreeLayoutDatum[];
}

interface PositionedNode {
  key: string;
  id: number | null;
  isNil: boolean;
  x: number;
  y: number;
  node?: SnapshotNode;
}

interface PositionedLink {
  key: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  targetId: number | null;
  sourceId: number | null;
  isNil: boolean;
}

function buildHierarchy(
  rootId: number | null,
  nodes: SnapshotNode[],
  showNil: boolean
): TreeLayoutDatum | null {
  if (rootId === null || nodes.length === 0) return null;
  const byId = new Map<number, SnapshotNode>();
  nodes.forEach((n) => byId.set(n.id, n));

  const build = (id: number | null, parentKey: string, side: 'L' | 'R' | 'ROOT'): TreeLayoutDatum | null => {
    if (id === null) {
      if (!showNil) return null;
      return { key: `${parentKey}-${side}-NIL`, isNil: true };
    }
    const n = byId.get(id);
    if (!n) return null;
    const kids: TreeLayoutDatum[] = [];
    const hasEither = n.left !== null || n.right !== null;
    if (hasEither || showNil) {
      if (n.left !== null) {
        const l = build(n.left, String(id), 'L');
        if (l) kids.push(l);
      } else {
        kids.push({ key: `${id}-L-PH`, isNil: true });
      }
      if (n.right !== null) {
        const r = build(n.right, String(id), 'R');
        if (r) kids.push(r);
      } else {
        kids.push({ key: `${id}-R-PH`, isNil: true });
      }
    }
    return {
      key: String(id),
      isNil: false,
      node: n,
      children: kids.length ? kids : undefined,
    };
  };

  return build(rootId, 'R', 'ROOT');
}

export function RBTreeCanvas({
  rootId,
  nodes,
  truncated = false,
  totalCount = 0,
  limit = 80,
  height = 500,
  showNil = false,
  selectedId = null,
  focusIds = [],
  pathIds = [],
  matchIds = [],
  prunedIds = [],
  activePulseId = null,
  replaySteps = null,
  onClearReplay,
  onNodeClick,
  compact = false,
  onToggleNil,
}: {
  rootId: number | null;
  nodes: SnapshotNode[];
  truncated?: boolean;
  totalCount?: number;
  limit?: number;
  height?: number;
  showNil?: boolean;
  selectedId?: number | null;
  focusIds?: number[];
  pathIds?: number[];
  matchIds?: number[];
  prunedIds?: number[];
  activePulseId?: number | null;
  replaySteps?: TreeStepSnapshot[] | null;
  onClearReplay?: () => void;
  onNodeClick?: (id: number) => void;
  compact?: boolean;
  onToggleNil?: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomLayerRef = useRef<SVGGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const [hovered, setHovered] = useState<{
    node: SnapshotNode;
    x: number;
    y: number;
  } | null>(null);

  // Step-by-step replay state
  const [replayIndex, setReplayIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (replaySteps && replaySteps.length > 0) {
      setReplayIndex(0);
      setPlaying(replaySteps.length > 1);
    } else {
      setPlaying(false);
    }
  }, [replaySteps]);

  useEffect(() => {
    if (!playing || !replaySteps || replaySteps.length === 0) return;
    if (replayIndex >= replaySteps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setReplayIndex((i) => Math.min(i + 1, replaySteps.length - 1));
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [playing, replayIndex, replaySteps]);

  const activeStep = replaySteps && replaySteps.length > 0 ? replaySteps[replayIndex] : null;
  const effRootId = activeStep ? activeStep.root_id : rootId;
  const effNodes = activeStep ? activeStep.nodes : nodes;
  const effFocusIds = useMemo(() => {
    const s = new Set<number>(focusIds);
    activeStep?.focus_ids.forEach((id) => s.add(id));
    return s;
  }, [focusIds, activeStep]);

  const pathSet = useMemo(() => new Set(pathIds), [pathIds]);
  const matchSet = useMemo(() => new Set(matchIds), [matchIds]);
  const prunedSet = useMemo(() => new Set(prunedIds), [prunedIds]);

  // Compute exact clean BST layout preserving left/right ordering!
  const layout = useMemo(() => {
    const hierarchyData = buildHierarchy(effRootId, effNodes, showNil);
    if (!hierarchyData) {
      return {
        nodes: [] as PositionedNode[],
        links: [] as PositionedLink[],
        bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0 },
      };
    }

    // Use inorder indexing for X to prevent overlapping & preserve strict left < root < right!
    const rootH = d3.hierarchy(hierarchyData);
    const xGap = showNil ? 46 : compact ? 52 : 66;
    const yGap = compact ? 68 : 88;
    let cursor = 0;

    // Assign X via inorder traversal strictly matching BST structure
    const inorderAssign = (n: d3.HierarchyNode<TreeLayoutDatum>) => {
      const ch = n.children ?? [];
      if (ch.length === 0) {
        n.x = cursor * xGap;
        cursor += 1;
      } else if (ch.length === 2) {
        inorderAssign(ch[0]);
        n.x = cursor * xGap;
        cursor += 1;
        inorderAssign(ch[1]);
      } else {
        inorderAssign(ch[0]);
        n.x = ch[0].x;
      }
      n.y = n.depth * yGap;
    };
    inorderAssign(rootH);

    // Filter out placeholder NIL nodes when showNil is false
    const visibleNodes: PositionedNode[] = [];
    const visibleLinks: PositionedLink[] = [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    rootH.each((hn) => {
      if (hn.data.isNil && !showNil) return;
      const px = hn.x ?? 0;
      const py = hn.y ?? 0;
      minX = Math.min(minX, px);
      maxX = Math.max(maxX, px);
      minY = Math.min(minY, py);
      maxY = Math.max(maxY, py);

      visibleNodes.push({
        key: hn.data.key,
        id: hn.data.node?.id ?? null,
        isNil: hn.data.isNil,
        x: px,
        y: py,
        node: hn.data.node,
      });

      if (hn.parent && (!hn.data.isNil || showNil)) {
        visibleLinks.push({
          key: `${hn.parent.data.key}->${hn.data.key}`,
          sourceX: hn.parent.x ?? 0,
          sourceY: hn.parent.y ?? 0,
          targetX: px,
          targetY: py,
          sourceId: hn.parent.data.node?.id ?? null,
          targetId: hn.data.node?.id ?? null,
          isNil: hn.data.isNil,
        });
      }
    });

    if (!Number.isFinite(minX)) {
      minX = 0;
      maxX = 0;
      minY = 0;
      maxY = 0;
    }

    return { nodes: visibleNodes, links: visibleLinks, bounds: { minX, maxX, minY, maxY } };
  }, [effRootId, effNodes, showNil, compact]);

  // Setup D3 Zoom behavior once
  useEffect(() => {
    const svgEl = svgRef.current;
    const gEl = zoomLayerRef.current;
    if (!svgEl || !gEl) return;

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.28, 2.6])
      .on('zoom', (event) => {
        d3.select(gEl).attr('transform', event.transform.toString());
      });

    zoomBehaviorRef.current = zoom;
    d3.select(svgEl).call(zoom);

    return () => {
      d3.select(svgEl).on('.zoom', null);
    };
  }, []);

  const fitToView = (animated = true) => {
    const svgEl = svgRef.current;
    const wrapEl = wrapRef.current;
    const zoom = zoomBehaviorRef.current;
    if (!svgEl || !wrapEl || !zoom || layout.nodes.length === 0) return;

    const w = wrapEl.clientWidth || 800;
    const h = wrapEl.clientHeight || height;
    const padX = compact ? 42 : 76;
    const padY = compact ? 46 : 74;
    const treeW = Math.max(layout.bounds.maxX - layout.bounds.minX, 60) + padX * 2;
    const treeH = Math.max(layout.bounds.maxY - layout.bounds.minY, 60) + padY * 2;

    const scale = Math.min(Math.max(Math.min(w / treeW, h / treeH), 0.3), compact ? 1.1 : 1.18);
    const centerX = (layout.bounds.minX + layout.bounds.maxX) / 2;
    const centerY = (layout.bounds.minY + layout.bounds.maxY) / 2;

    const tx = w / 2 - centerX * scale;
    const ty = (compact ? h / 2 : h / 2 - (activeStep ? 24 : 0)) - centerY * scale;

    const transform = d3.zoomIdentity.translate(tx, ty).scale(scale);
    const sel = d3.select(svgEl);
    if (animated) {
      sel.transition().duration(380).ease(d3.easeCubicOut).call(zoom.transform, transform);
    } else {
      sel.call(zoom.transform, transform);
    }
  };

  // Auto-fit when tree structure changes significantly
  useEffect(() => {
    if (layout.nodes.length > 0) {
      const t = window.setTimeout(() => fitToView(true), 40);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effNodes.length, showNil, height, compact, activeStep?.step_index]);

  const zoomBy = (factor: number) => {
    const svgEl = svgRef.current;
    const zoom = zoomBehaviorRef.current;
    if (!svgEl || !zoom) return;
    d3.select(svgEl).transition().duration(200).call(zoom.scaleBy, factor);
  };

  const radius = compact ? 19 : 23;
  const hasFilteringOverlay = matchSet.size > 0 || pathSet.size > 0 || prunedSet.size > 0;

  return (
    <div
      ref={wrapRef}
      style={{ height: `${height}px` }}
      className="relative w-full rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/55 dot-grid-bg overflow-hidden select-none"
    >
      {truncated ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <div className="surface-card rounded-2xl p-6 max-w-md">
            <h4 className="text-base font-extrabold text-[var(--ink)] mb-1.5">
              درخت دارای <span className="font-mono-num">{totalCount.toLocaleString()}</span> گره است
            </h4>
            <p className="text-xs text-[var(--ink-secondary)] leading-7">
              برای حفظ خوانایی و نرمی انیمیشن، نمایش بصری گره‌به‌گره تا حداکثر{' '}
              <span className="font-mono-num font-bold">{limit}</span> گره فعال است.
              تمام عملیات جست‌وجو، درج، حذف، پیمایش، رتبه‌بندی و بنچمارک همچنان با سرعت کامل روی
              کل درخت کار می‌کنند.
            </p>
          </div>
        </div>
      ) : layout.nodes.length === 0 ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 text-[var(--ink-muted)]">
          <div className="text-sm font-bold text-[var(--ink)] mb-1">درخت در حال حاضر خالی است</div>
          <div className="text-xs leading-6">
            اولین جادوگر را درج کنید تا به‌عنوان ریشه سیاه نمایش داده شود.
          </div>
        </div>
      ) : (
        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          style={{ direction: 'ltr' }}
        >
          <g ref={zoomLayerRef}>
            {/* Curved Bezier Links */}
            {layout.links.map((lk) => {
              const midY = (lk.sourceY + lk.targetY) / 2;
              const d = `M ${lk.sourceX} ${lk.sourceY} C ${lk.sourceX} ${midY}, ${lk.targetX} ${midY}, ${lk.targetX} ${lk.targetY}`;
              const onPath =
                lk.sourceId !== null &&
                lk.targetId !== null &&
                pathSet.has(lk.sourceId) &&
                pathSet.has(lk.targetId);
              const isPruned = lk.targetId !== null && prunedSet.has(lk.targetId);
              return (
                <path
                  key={lk.key}
                  d={d}
                  fill="none"
                  stroke={
                    onPath
                      ? 'var(--indigo)'
                      : isPruned
                        ? 'var(--border)'
                        : lk.isNil
                          ? 'var(--border)'
                          : 'var(--border-strong)'
                  }
                  strokeWidth={onPath ? 3.2 : lk.isNil ? 1.2 : 2}
                  strokeDasharray={isPruned || lk.isNil ? '4 4' : undefined}
                  style={{
                    transition:
                      'd 420ms cubic-bezier(0.22, 1, 0.36, 1), stroke 260ms ease, stroke-width 260ms ease',
                  }}
                />
              );
            })}

            {/* Nodes with smooth position & color transitions */}
            {layout.nodes.map((pn) => {
              if (pn.isNil) {
                return (
                  <g
                    key={pn.key}
                    style={{
                      transform: `translate(${pn.x}px, ${pn.y}px)`,
                      transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    <rect
                      x={-13}
                      y={-8}
                      width={26}
                      height={16}
                      rx={4}
                      fill="var(--obsidian)"
                      stroke="var(--obsidian-ring)"
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      y={3}
                      fill="#e2e8f0"
                      fontSize="7"
                      fontFamily="JetBrains Mono"
                    >
                      NIL
                    </text>
                  </g>
                );
              }

              const n = pn.node!;
              const isRed = n.color === 'RED';
              const isSelected = selectedId === n.id;
              const isFocused = effFocusIds.has(n.id);
              const isOnPath = pathSet.has(n.id);
              const isMatch = matchSet.has(n.id);
              const isPruned = prunedSet.has(n.id);
              const isPulse = activePulseId === n.id;

              const dimmed =
                hasFilteringOverlay && !isMatch && !isOnPath && !isPulse && !isFocused && !isSelected;

              return (
                <g
                  key={pn.key}
                  style={{
                    transform: `translate(${pn.x}px, ${pn.y}px)`,
                    transition:
                      'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 250ms ease',
                    opacity: isPruned ? 0.25 : dimmed ? 0.45 : 1,
                    cursor: onNodeClick ? 'pointer' : 'default',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onNodeClick?.(n.id);
                  }}
                  onMouseEnter={(e) => {
                    const rect = wrapRef.current?.getBoundingClientRect();
                    if (rect) {
                      setHovered({
                        node: n,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                      });
                    }
                  }}
                  onMouseMove={(e) => {
                    const rect = wrapRef.current?.getBoundingClientRect();
                    if (rect) {
                      setHovered({
                        node: n,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                      });
                    }
                  }}
                  onMouseLeave={() => setHovered(null)}
                >
                  {(isFocused || isPulse || isMatch || isSelected) && (
                    <circle
                      r={radius + 7}
                      fill="none"
                      stroke={
                        isMatch
                          ? 'var(--emerald)'
                          : isPulse
                            ? 'var(--amber)'
                            : isFocused
                              ? 'var(--indigo)'
                              : 'var(--indigo)'
                      }
                      strokeWidth={3}
                      className={isFocused || isPulse ? 'pulse-ring' : undefined}
                    />
                  )}
                  <circle
                    r={radius}
                    fill={isRed ? 'var(--crimson)' : 'var(--obsidian)'}
                    stroke={
                      isOnPath
                        ? 'var(--indigo)'
                        : isMatch
                          ? 'var(--emerald)'
                          : isRed
                            ? '#ffffff55'
                            : 'var(--obsidian-ring)'
                    }
                    strokeWidth={isOnPath || isMatch ? 3 : 2}
                    style={{
                      transition: 'fill 360ms ease, stroke 260ms ease',
                      filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.16))',
                    }}
                  />
                  <text
                    textAnchor="middle"
                    y={4}
                    fill="#ffffff"
                    fontSize={compact ? 10 : 11}
                    fontWeight={700}
                    fontFamily="JetBrains Mono"
                  >
                    {n.id}
                  </text>
                  {!compact && (
                    <text
                      textAnchor="middle"
                      y={radius + 15}
                      fill="var(--ink-secondary)"
                      fontSize="10"
                      fontFamily="Vazirmatn"
                      fontWeight={600}
                      style={{ direction: 'rtl' }}
                    >
                      {shortFirstName(n.name)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      )}

      {/* Minimal corner controls */}
      {!truncated && (
        <div className="absolute top-3 left-3 flex items-center gap-1.5 surface-glass border rounded-xl p-1 shadow-[var(--shadow-xs)]">
          <button
            onClick={() => zoomBy(1.25)}
            className="w-7 h-7 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
            title="بزرگ‌نمایی"
          >
            <ZoomIn size={14} />
          </button>
          <button
            onClick={() => zoomBy(0.8)}
            className="w-7 h-7 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
            title="کوچک‌نمایی"
          >
            <ZoomOut size={14} />
          </button>
          <button
            onClick={() => fitToView(true)}
            className="w-7 h-7 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
            title="تنظیم در کادر"
          >
            <Maximize2 size={14} />
          </button>
          {onToggleNil && (
            <button
              onClick={onToggleNil}
              className={`px-2 h-7 rounded-lg text-[10px] font-mono-num font-bold cursor-pointer transition-colors ${
                showNil
                  ? 'bg-[var(--ink)] text-[var(--bg-surface)]'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
              }`}
              title="نمایش/مخفی کردن برگ‌های نگهبان NIL"
            >
              NIL
            </button>
          )}
        </div>
      )}

      {/* Subtle Legend */}
      {!compact && !truncated && (
        <div className="absolute top-3 right-3 flex items-center gap-3 surface-glass border rounded-xl px-3 py-1.5 text-[11px] font-medium text-[var(--ink-secondary)] shadow-[var(--shadow-xs)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--crimson)]" />
            قرمز
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--obsidian)] ring-1 ring-[var(--obsidian-ring)]" />
            سیاه
          </span>
        </div>
      )}

      {/* Hover Tooltip */}
      {hovered && (
        <div
          className="pointer-events-none absolute z-20 surface-card rounded-xl px-3 py-2 shadow-[var(--shadow-lg)] text-xs min-w-[160px]"
          style={{
            left: Math.min(hovered.x + 14, (wrapRef.current?.clientWidth || 600) - 180),
            top: Math.max(hovered.y - 68, 12),
          }}
        >
          <div className="font-bold text-[var(--ink)] flex items-center justify-between gap-2">
            <span>{hovered.node.name}</span>
            <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">
              #{hovered.node.id}
            </span>
          </div>
          <div className="text-[11px] text-[var(--ink-secondary)] mt-0.5 flex items-center justify-between gap-2">
            <span>{houseFa(hovered.node.house)}</span>
            <span>قدرت {hovered.node.power}</span>
            <span style={{ color: hovered.node.color === 'RED' ? 'var(--crimson)' : 'var(--ink)' }}>
              {hovered.node.color === 'RED' ? 'قرمز' : 'سیاه'}
            </span>
          </div>
        </div>
      )}

      {/* Floating Step-by-Step Replay Bar */}
      {activeStep && replaySteps && (
        <div className="absolute bottom-3 right-3 left-3 z-20 surface-card rounded-2xl px-4 py-3 shadow-[var(--shadow-lg)] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--indigo-soft)] text-[var(--indigo)]">
                گام {replayIndex + 1} / {replaySteps.length}
              </span>
              <span className="text-xs font-extrabold text-[var(--ink)] truncate">
                {activeStep.title_fa}
              </span>
            </div>
            <p className="text-[11px] text-[var(--ink-secondary)] mt-0.5 truncate">
              {activeStep.detail_fa}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                setPlaying(false);
                setReplayIndex((i) => Math.max(0, i - 1));
              }}
              disabled={replayIndex === 0}
              className="w-8 h-8 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-inset)] text-[var(--ink)] disabled:opacity-35 flex items-center justify-center cursor-pointer"
              title="گام قبل"
            >
              <ChevronRight size={15} />
            </button>
            <button
              onClick={() => {
                if (replayIndex >= replaySteps.length - 1) setReplayIndex(0);
                setPlaying((p) => !p);
              }}
              className="w-8 h-8 rounded-lg bg-[var(--ink)] text-[var(--bg-surface)] flex items-center justify-center cursor-pointer"
              title={playing ? 'توقف' : 'پخش'}
            >
              {playing ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button
              onClick={() => {
                setPlaying(false);
                setReplayIndex((i) => Math.min(replaySteps.length - 1, i + 1));
              }}
              disabled={replayIndex >= replaySteps.length - 1}
              className="w-8 h-8 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-inset)] text-[var(--ink)] disabled:opacity-35 flex items-center justify-center cursor-pointer"
              title="گام بعد"
            >
              <ChevronLeft size={15} />
            </button>
            {onClearReplay && (
              <button
                onClick={() => {
                  setPlaying(false);
                  onClearReplay();
                }}
                className="w-8 h-8 rounded-lg hover:bg-[var(--crimson-soft)] text-[var(--ink-muted)] hover:text-[var(--crimson)] flex items-center justify-center cursor-pointer mr-1"
                title="بستن بازپخش"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
