import { useMemo } from 'react';
import {
  CheckCircle2,
  Circle,
  GitBranch,
  Layers,
  Leaf,
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  UserPlus,
  Trophy,
  Swords,
} from 'lucide-react';
import type { EChartsOption } from 'echarts';
import type { AcademyState, ViewId } from '../types';
import { houseFa, magicFa } from '../labels';
import { Button, HousePill, StatTile } from '../components/ui/Primitives';
import { RBTreeCanvas } from '../components/RBTreeCanvas';
import { EChartBox } from '../components/EChartBox';

export interface DefenseStep {
  id: string;
  title: string;
  desc: string;
  ctaLabel: string;
  done: boolean;
  onAction: () => void;
}

export function OverviewView({
  state,
  theme,
  defenseSteps,
  showDefenseRail,
  onNavigate,
  onOpenAdd,
  onSelectWizard,
}: {
  state: AcademyState;
  theme: 'light' | 'dark';
  defenseSteps: DefenseStep[];
  showDefenseRail: boolean;
  onNavigate: (view: ViewId) => void;
  onOpenAdd: () => void;
  onSelectWizard: (wid: number) => void;
}) {
  const completedCount = defenseSteps.filter((s) => s.done).length;
  const pct = Math.round((completedCount / Math.max(defenseSteps.length, 1)) * 100);

  const chartOption = useMemo<EChartsOption>(() => {
    const isDark = theme === 'dark';
    const colors: Record<string, string> = {
      Fire: isDark ? '#e34c5d' : '#c02d3a',
      Water: isDark ? '#6b93ff' : '#2451d6',
      Earth: isDark ? '#34c38f' : '#0e8359',
      Air: isDark ? '#38bdf8' : '#026aa2',
    };
    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: isDark ? '#1e222d' : '#ffffff',
        borderColor: isDark ? '#262c38' : '#e5dfd3',
        textStyle: { fontFamily: 'Vazirmatn', color: isDark ? '#f3f1ec' : '#16191f', fontSize: 12 },
        formatter: '{b}: {c} نفر ({d}%)',
      },
      series: [
        {
          type: 'pie',
          radius: ['54%', '82%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 6,
            borderColor: isDark ? '#161921' : '#ffffff',
            borderWidth: 3,
          },
          label: {
            show: true,
            fontFamily: 'Vazirmatn',
            fontSize: 11,
            color: isDark ? '#b7bac4' : '#4a4f5c',
            formatter: '{b}',
          },
          data: state.house_counts.map((h) => ({
            name: houseFa(h.house),
            value: h.count,
            itemStyle: { color: colors[h.house] ?? '#6b93ff' },
          })),
        },
      ],
    };
  }, [state.house_counts, theme]);

  return (
    <div className="space-y-6 pb-8">
      {/* Calm editorial header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
            نمای کلی آکادمی
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            وضعیت لحظه‌ای درخت قرمز-سیاه، رتبه‌بندی جادوگران و مسیر سریع ارائه پروژه
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => onNavigate('arena')}>
            <Swords size={15} />
            <span>برگزاری دوئل</span>
          </Button>
          <Button variant="primary" onClick={onOpenAdd}>
            <UserPlus size={15} />
            <span>ثبت جادوگر جدید</span>
          </Button>
        </div>
      </div>

      {/* Interactive Defense & Discovery Funnel Rail */}
      {(showDefenseRail || completedCount < defenseSteps.length) && (
        <div className="surface-card rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="text-sm font-extrabold text-[var(--ink)]">
                مسیر هدایت‌شده آشنایی و جلسه دفاع
              </div>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                برای نمایش تمام الزامات صورت مسئله، مراحل زیر را به ترتیب اجرا کنید.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-32 h-2 rounded-full bg-[var(--bg-inset)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--emerald)] transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="font-mono-num text-xs font-bold text-[var(--ink)]">
                {completedCount}/{defenseSteps.length}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {defenseSteps.map((s) => (
              <button
                key={s.id}
                onClick={s.onAction}
                className={`group text-right p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  s.done
                    ? 'bg-[var(--emerald-soft)]/50 border-[var(--emerald)]/30'
                    : 'bg-[var(--bg-subtle)]/55 border-[var(--border)] hover:border-[var(--indigo)] hover:bg-[var(--indigo-soft)]/45'
                }`}
              >
                <span
                  className="mt-0.5 shrink-0"
                  style={{ color: s.done ? 'var(--emerald)' : 'var(--ink-muted)' }}
                >
                  {s.done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-[var(--ink)]">{s.title}</div>
                  <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 leading-5 truncate">
                    {s.desc}
                  </div>
                  <div
                    className="inline-flex items-center gap-1 text-[11px] font-semibold mt-1.5"
                    style={{ color: s.done ? 'var(--emerald)' : 'var(--indigo)' }}
                  >
                    <span>{s.done ? 'انجام شد • مشاهده دوباره' : s.ctaLabel}</span>
                    <ArrowLeft size={12} className="group-hover:-translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatTile
          label="تعداد کل جادوگران"
          value={state.total.toLocaleString()}
          hint={`${state.leaves} برگ واقعی در درخت`}
          accent="var(--indigo)"
          icon={<Layers size={15} />}
        />
        <StatTile
          label="ارتفاع درخت قرمز-سیاه"
          value={state.height}
          hint={`ارتفاع سیاه (CLRS): ${state.black_height}`}
          accent="var(--crimson)"
          icon={<GitBranch size={15} />}
        />
        <StatTile
          label="چرخش‌های چپ / راست"
          value={`${state.left_rotations} / ${state.right_rotations}`}
          hint={`${state.recolors} تغییر رنگ انجام‌شده`}
          accent="var(--amber)"
          icon={<Leaf size={15} />}
        />
        <StatTile
          label="وضعیت قواعد ۵گانه"
          value={state.invariant_pass ? 'معتبر' : 'خطا'}
          hint={state.invariant_pass ? 'تمام مسیرها هم‌ارتفاع سیاه' : 'نیاز به بررسی'}
          accent={state.invariant_pass ? 'var(--emerald)' : 'var(--crimson)'}
          icon={state.invariant_pass ? <ShieldCheck size={15} /> : <ShieldAlert size={15} />}
        />
      </div>

      {/* Main Split: Mini Live Tree + House Chart & Top 3 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 surface-card rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div>
              <h2 className="text-sm font-extrabold text-[var(--ink)]">
                پیش‌نمایش زنده درخت قرمز-سیاه
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                روی هر گره کلیک کنید یا وارد آزمایشگاه درخت شوید.
              </p>
            </div>
            <Button variant="subtle" size="sm" onClick={() => onNavigate('tree')}>
              <span>آزمایشگاه کامل</span>
              <ArrowLeft size={13} />
            </Button>
          </div>
          <RBTreeCanvas
            rootId={state.tree.root_id}
            nodes={state.tree.nodes}
            truncated={state.tree.truncated}
            totalCount={state.total}
            limit={state.tree.limit}
            height={300}
            compact
            onNodeClick={onSelectWizard}
          />
        </div>

        <div className="xl:col-span-4 flex flex-col gap-4">
          {/* House Distribution */}
          <div className="surface-card rounded-2xl p-5">
            <h2 className="text-sm font-extrabold text-[var(--ink)] mb-1">
              توزیع گروه‌های آموزشی
            </h2>
            {state.house_counts.length === 0 ? (
              <div className="text-xs text-[var(--ink-muted)] py-12 text-center">
                داده‌ای برای نمایش وجود ندارد.
              </div>
            ) : (
              <EChartBox option={chartOption} height={190} />
            )}
          </div>

          {/* Top 3 Preview */}
          <div className="surface-card rounded-2xl p-5 flex-1">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-extrabold text-[var(--ink)] flex items-center gap-1.5">
                <Trophy size={15} className="text-[var(--amber)]" />
                ۳ جادوگر برتر (Max-Heap)
              </h2>
              <button
                onClick={() => onNavigate('rankings')}
                className="text-[11px] font-semibold text-[var(--indigo)] hover:underline cursor-pointer"
              >
                همه ←
              </button>
            </div>
            <div className="space-y-2">
              {state.top_10.slice(0, 3).map((w, idx) => (
                <button
                  key={w.wizard_id}
                  onClick={() => onSelectWizard(w.wizard_id)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer text-right"
                >
                  <span
                    className="w-7 h-7 rounded-lg font-mono-num text-xs font-extrabold flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: idx === 0 ? 'var(--amber-soft)' : 'var(--bg-subtle)',
                      color: idx === 0 ? 'var(--amber)' : 'var(--ink-secondary)',
                    }}
                  >
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-[var(--ink)] truncate">{w.name}</div>
                    <div className="text-[11px] text-[var(--ink-muted)] truncate">
                      {magicFa(w.magic_type)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <HousePill house={w.house} />
                    <span className="font-mono-num text-xs font-extrabold text-[var(--ink)]">
                      {w.power_level}
                    </span>
                  </div>
                </button>
              ))}
              {state.top_10.length === 0 && (
                <div className="text-xs text-[var(--ink-muted)] text-center py-4">
                  هنوز جادوگری ثبت نشده است.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
