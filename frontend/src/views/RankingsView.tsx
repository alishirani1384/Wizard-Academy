import { useEffect, useMemo, useState } from 'react';
import { Trophy, TrendingDown, ArrowDownWideNarrow, ArrowUpNarrowWide, Crown } from 'lucide-react';
import type { EChartsOption } from 'echarts';
import type { AcademyState, RankingResult } from '../types';
import { desktopApi } from '../api';
import { houseFa, magicFa } from '../labels';
import { Button, HousePill, RankBadge } from '../components/ui/Primitives';
import { EChartBox } from '../components/EChartBox';

export function RankingsView({
  state,
  theme,
  onSelectWizard,
  onVisited,
}: {
  state: AcademyState;
  theme: 'light' | 'dark';
  onSelectWizard: (wid: number) => void;
  onVisited: () => void;
}) {
  const [mode, setMode] = useState<'top10' | 'power_desc' | 'power_asc' | 'house' | 'magic'>('top10');
  const [selectedHouse, setSelectedHouse] = useState(state.distinct_houses[0] ?? 'Fire');
  const [selectedMagic, setSelectedMagic] = useState(
    state.distinct_magic_types[0] ?? 'Fire Magic'
  );
  const [result, setResult] = useState<RankingResult | null>(null);

  const load = async (m: typeof mode, val = '') => {
    setMode(m);
    try {
      const res = await desktopApi.getRankings(m, val);
      setResult(res);
      onVisited();
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    load('top10');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.total]);

  const powerHistOption = useMemo<EChartsOption>(() => {
    const isDark = theme === 'dark';
    const buckets = ['1-25', '26-50', '51-75', '76-100'];
    const counts = [0, 0, 0, 0];
    state.wizards.forEach((w) => {
      if (w.power_level <= 25) counts[0] += 1;
      else if (w.power_level <= 50) counts[1] += 1;
      else if (w.power_level <= 75) counts[2] += 1;
      else counts[3] += 1;
    });

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#1e222d' : '#ffffff',
        borderColor: isDark ? '#262c38' : '#e5dfd3',
        textStyle: { fontFamily: 'Vazirmatn', color: isDark ? '#f3f1ec' : '#16191f', fontSize: 12 },
      },
      grid: { left: 32, right: 16, top: 20, bottom: 28 },
      xAxis: {
        type: 'category',
        data: buckets,
        axisLabel: { color: isDark ? '#7f8596' : '#787e8c', fontFamily: 'JetBrains Mono', fontSize: 11 },
        axisLine: { lineStyle: { color: isDark ? '#262c38' : '#e5dfd3' } },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: isDark ? '#7f8596' : '#787e8c', fontFamily: 'JetBrains Mono', fontSize: 10 },
        splitLine: { lineStyle: { color: isDark ? '#1e222d' : '#f3efe8' } },
      },
      series: [
        {
          name: 'تعداد جادوگر',
          type: 'bar',
          barWidth: '52%',
          data: counts,
          itemStyle: {
            borderRadius: [8, 8, 0, 0],
            color: isDark ? '#6b93ff' : '#2451d6',
          },
        },
      ],
    };
  }, [state.wizards, theme]);

  const top3 = state.top_10.slice(0, 3);

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
          رتبه‌بندی و فیلتر جادوگران
        </h1>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          استخراج ۱۰ نفر برتر با <span className="font-mono-num">CustomMaxHeap</span> و مرتب‌سازی
          کامل با <span className="font-mono-num">Merge Sort</span> دست‌ساز
        </p>
      </div>

      {/* Strongest / Weakest Hero Pair */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <button
          onClick={() => state.strongest_wizard && onSelectWizard(state.strongest_wizard.wizard_id)}
          className="surface-card rounded-2xl p-5 text-right hover:border-[var(--amber)] transition-all cursor-pointer flex items-center justify-between gap-4"
        >
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--amber)] mb-1">
              <Crown size={14} />
              <span>قدرتمندترین جادوگر آکادمی</span>
            </div>
            <div className="text-lg font-extrabold text-[var(--ink)]">
              {state.strongest_wizard?.name ?? '—'}
            </div>
            <div className="text-xs text-[var(--ink-muted)] mt-0.5">
              {state.strongest_wizard
                ? `${magicFa(state.strongest_wizard.magic_type)} • ${houseFa(state.strongest_wizard.house)} • #${state.strongest_wizard.wizard_id}`
                : 'آکادمی خالی است'}
            </div>
          </div>
          <div className="text-center px-4 py-2 rounded-2xl bg-[var(--amber-soft)]">
            <div className="text-[10px] font-semibold text-[var(--amber)]">قدرت</div>
            <div className="font-mono-num text-2xl font-extrabold text-[var(--amber)]">
              {state.strongest_wizard?.power_level ?? '—'}
            </div>
          </div>
        </button>

        <button
          onClick={() => state.weakest_wizard && onSelectWizard(state.weakest_wizard.wizard_id)}
          className="surface-card rounded-2xl p-5 text-right hover:border-[var(--sky)] transition-all cursor-pointer flex items-center justify-between gap-4"
        >
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--sky)] mb-1">
              <TrendingDown size={14} />
              <span>کم‌ترین سطح قدرت</span>
            </div>
            <div className="text-lg font-extrabold text-[var(--ink)]">
              {state.weakest_wizard?.name ?? '—'}
            </div>
            <div className="text-xs text-[var(--ink-muted)] mt-0.5">
              {state.weakest_wizard
                ? `${magicFa(state.weakest_wizard.magic_type)} • ${houseFa(state.weakest_wizard.house)} • #${state.weakest_wizard.wizard_id}`
                : 'آکادمی خالی است'}
            </div>
          </div>
          <div className="text-center px-4 py-2 rounded-2xl bg-[var(--sky-soft)]">
            <div className="text-[10px] font-semibold text-[var(--sky)]">قدرت</div>
            <div className="font-mono-num text-2xl font-extrabold text-[var(--sky)]">
              {state.weakest_wizard?.power_level ?? '—'}
            </div>
          </div>
        </button>
      </div>

      {/* Mode Switcher & Filters */}
      <div className="surface-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={mode === 'top10' ? 'primary' : 'subtle'}
            size="sm"
            onClick={() => load('top10')}
          >
            <Trophy size={13} />
            <span>۱۰ جادوگر برتر (Max-Heap)</span>
          </Button>
          <Button
            variant={mode === 'power_desc' ? 'primary' : 'subtle'}
            size="sm"
            onClick={() => load('power_desc')}
          >
            <ArrowDownWideNarrow size={13} />
            <span>مرتب نزولی (Merge Sort)</span>
          </Button>
          <Button
            variant={mode === 'power_asc' ? 'primary' : 'subtle'}
            size="sm"
            onClick={() => load('power_asc')}
          >
            <ArrowUpNarrowWide size={13} />
            <span>مرتب صعودی (Merge Sort)</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <select
              value={selectedHouse}
              onChange={(e) => {
                setSelectedHouse(e.target.value);
                load('house', e.target.value);
              }}
              className="h-8 px-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-medium text-[var(--ink)] outline-none cursor-pointer"
            >
              {(state.distinct_houses.length ? state.distinct_houses : state.constants.houses).map(
                (h) => (
                  <option key={h} value={h}>
                    گروه {houseFa(h)}
                  </option>
                )
              )}
            </select>
            <Button
              variant={mode === 'house' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => load('house', selectedHouse)}
            >
              فیلتر گروه
            </Button>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              value={selectedMagic}
              onChange={(e) => {
                setSelectedMagic(e.target.value);
                load('magic', e.target.value);
              }}
              className="h-8 px-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-medium text-[var(--ink)] outline-none cursor-pointer"
            >
              {(state.distinct_magic_types.length
                ? state.distinct_magic_types
                : state.constants.magic_types
              ).map((m) => (
                <option key={m} value={m}>
                  {magicFa(m)}
                </option>
              ))}
            </select>
            <Button
              variant={mode === 'magic' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => load('magic', selectedMagic)}
            >
              فیلتر تخصص
            </Button>
          </div>
        </div>
      </div>

      {/* Podium + Chart */}
      {mode === 'top10' && top3.length === 3 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 surface-card rounded-2xl p-5 flex items-end justify-center gap-3 min-h-[245px]">
            {[
              { w: top3[1], place: 2, h: 'h-[126px]', color: 'var(--indigo)', bg: 'var(--indigo-soft)' },
              { w: top3[0], place: 1, h: 'h-[164px]', color: 'var(--amber)', bg: 'var(--amber-soft)' },
              { w: top3[2], place: 3, h: 'h-[104px]', color: 'var(--emerald)', bg: 'var(--emerald-soft)' },
            ].map(({ w, place, h, color, bg }) => (
              <button
                key={w.wizard_id}
                onClick={() => onSelectWizard(w.wizard_id)}
                className="flex-1 max-w-[175px] flex flex-col items-center cursor-pointer group"
              >
                <div className="text-xs font-extrabold text-[var(--ink)] truncate max-w-full group-hover:text-[var(--indigo)]">
                  {w.name}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] mb-2">
                  قدرت <strong className="font-mono-num">{w.power_level}</strong>
                </div>
                <div
                  className={`w-full ${h} rounded-t-2xl border border-b-0 flex flex-col items-center justify-center gap-1 transition-transform group-hover:-translate-y-1`}
                  style={{ backgroundColor: bg, borderColor: color }}
                >
                  <span className="font-mono-num text-2xl font-black" style={{ color }}>
                    #{place}
                  </span>
                  <span className="text-[11px] text-[var(--ink-secondary)]">
                    {houseFa(w.house)}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="xl:col-span-5 surface-card rounded-2xl p-5">
            <h3 className="text-sm font-extrabold text-[var(--ink)] mb-1">
              توزیع سطح قدرت در آکادمی
            </h3>
            <p className="text-[11px] text-[var(--ink-muted)] mb-2">
              فراوانی جادوگران در ۴ بازه قدرت (۱ تا ۱۰۰)
            </p>
            <EChartBox option={powerHistOption} height={190} />
          </div>
        </div>
      )}

      {/* Results Table */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-subtle)]/45">
          <div className="text-sm font-bold text-[var(--ink)]">
            نتایج رتبه‌بندی ({result?.total ?? 0} جادوگر)
          </div>
          {result && (
            <div className="text-[11px] text-[var(--ink-muted)] font-mono-num">
              {result.algorithm} • {result.elapsed_us} µs
            </div>
          )}
        </div>
        <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-right text-sm">
            <thead className="sticky top-0 bg-[var(--bg-subtle)] border-b border-[var(--border)] text-[11px] font-bold text-[var(--ink-muted)]">
              <tr>
                <th className="py-2.5 px-4">رتبه</th>
                <th className="py-2.5 px-4">شناسه</th>
                <th className="py-2.5 px-4">نام جادوگر</th>
                <th className="py-2.5 px-4">گروه</th>
                <th className="py-2.5 px-4">تخصص</th>
                <th className="py-2.5 px-4">قدرت</th>
                <th className="py-2.5 px-4">تجربه</th>
                <th className="py-2.5 px-4">رده</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {(result?.wizards ?? []).map((w, idx) => (
                <tr
                  key={w.wizard_id}
                  onClick={() => onSelectWizard(w.wizard_id)}
                  className="hover:bg-[var(--bg-subtle)]/55 transition-colors cursor-pointer"
                >
                  <td className="py-2.5 px-4 font-mono-num font-bold text-[var(--ink-muted)]">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-4 font-mono-num font-bold text-xs">#{w.wizard_id}</td>
                  <td className="py-2.5 px-4 font-bold text-[var(--ink)]">{w.name}</td>
                  <td className="py-2.5 px-4">
                    <HousePill house={w.house} />
                  </td>
                  <td className="py-2.5 px-4 text-xs text-[var(--ink-secondary)]">
                    {magicFa(w.magic_type)}
                  </td>
                  <td className="py-2.5 px-4 font-mono-num font-extrabold text-[var(--indigo)]">
                    {w.power_level}
                  </td>
                  <td className="py-2.5 px-4 font-mono-num text-xs text-[var(--ink-secondary)]">
                    {w.experience.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4">
                    <RankBadge rank={w.rank} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
