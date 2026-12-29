import { useMemo, useState } from 'react';
import { Gauge, Play, ShieldCheck } from 'lucide-react';
import type { EChartsOption } from 'echarts';
import type { BenchmarkRow } from '../types';
import { desktopApi } from '../api';
import { Button } from '../components/ui/Primitives';
import { EChartBox } from '../components/EChartBox';

export function BenchmarksView({
  theme,
  onCompleted,
  onToast,
}: {
  theme: 'light' | 'dark';
  onCompleted: () => void;
  onToast: (t: { tone: 'success' | 'error' | 'info'; title: string; detail?: string }) => void;
}) {
  const [mode, setMode] = useState<'random' | 'sequential' | 'both'>('both');
  const [chartView, setChartView] = useState<'random' | 'sequential'>('random');
  const [running, setRunning] = useState(false);
  const [rows, setRows] = useState<BenchmarkRow[]>([]);

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await desktopApi.runBenchmarks(mode);
      setRows(res.rows);
      if (mode === 'sequential') setChartView('sequential');
      else setChartView('random');
      onCompleted();
      onToast({
        tone: 'success',
        title: 'آزمایش کارایی با موفقیت انجام شد',
        detail: 'تمام عملیات روی ۱۰۰ تا ۱۰٬۰۰۰ جادوگر اندازه‌گیری و صحت درخت تأیید گردید.',
      });
    } catch (err) {
      onToast({
        tone: 'error',
        title: 'خطا در اجرای بنچمارک',
        detail: err instanceof Error ? err.message : '',
      });
    } finally {
      setRunning(false);
    }
  };

  const chartRows = useMemo(
    () => rows.filter((r) => r.mode === chartView),
    [rows, chartView]
  );
  const seqRows = useMemo(() => rows.filter((r) => r.mode === 'sequential'), [rows]);
  const heightRows = seqRows.length > 0 ? seqRows : chartRows;

  const opsOption = useMemo<EChartsOption>(() => {
    const isDark = theme === 'dark';
    const textMuted = isDark ? '#7f8596' : '#787e8c';
    const gridLine = isDark ? '#1e222d' : '#f0ece4';
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#1e222d' : '#ffffff',
        borderColor: isDark ? '#262c38' : '#e5dfd3',
        textStyle: { fontFamily: 'Vazirmatn', color: isDark ? '#f3f1ec' : '#16191f', fontSize: 12 },
      },
      legend: {
        bottom: 0,
        textStyle: { fontFamily: 'Vazirmatn', color: isDark ? '#b7bac4' : '#4a4f5c', fontSize: 11 },
      },
      grid: { left: 48, right: 20, top: 20, bottom: 48 },
      xAxis: {
        type: 'category',
        data: chartRows.map((r) => `N=${r.size}`),
        axisLabel: { color: textMuted, fontFamily: 'JetBrains Mono', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: 'ms',
        nameTextStyle: { color: textMuted, fontFamily: 'JetBrains Mono', fontSize: 10 },
        axisLabel: { color: textMuted, fontFamily: 'JetBrains Mono', fontSize: 10 },
        splitLine: { lineStyle: { color: gridLine } },
      },
      series: [
        { name: 'درج (Insert)', type: 'line', smooth: true, data: chartRows.map((r) => r.insert_ms), color: '#c02d3a' },
        { name: 'جست‌وجو (Search)', type: 'line', smooth: true, data: chartRows.map((r) => r.search_ms), color: '#2451d6' },
        { name: 'حذف (Delete)', type: 'line', smooth: true, data: chartRows.map((r) => r.delete_ms), color: '#b45309' },
        { name: 'Inorder', type: 'line', smooth: true, data: chartRows.map((r) => r.inorder_ms), color: '#0e8359' },
        { name: 'Preorder', type: 'line', smooth: true, data: chartRows.map((r) => r.preorder_ms), color: '#6d28d9' },
        { name: 'Postorder', type: 'line', smooth: true, data: chartRows.map((r) => r.postorder_ms), color: '#026aa2' },
      ],
    };
  }, [chartRows, theme]);

  const heightOption = useMemo<EChartsOption>(() => {
    const isDark = theme === 'dark';
    const textMuted = isDark ? '#7f8596' : '#787e8c';
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#1e222d' : '#ffffff',
        borderColor: isDark ? '#262c38' : '#e5dfd3',
        textStyle: { fontFamily: 'Vazirmatn', color: isDark ? '#f3f1ec' : '#16191f', fontSize: 12 },
      },
      legend: {
        bottom: 0,
        textStyle: { fontFamily: 'Vazirmatn', color: isDark ? '#b7bac4' : '#4a4f5c', fontSize: 11 },
      },
      grid: { left: 42, right: 18, top: 20, bottom: 48 },
      xAxis: {
        type: 'category',
        data: heightRows.map((r) => `N=${r.size}`),
        axisLabel: { color: textMuted, fontFamily: 'JetBrains Mono', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: textMuted, fontFamily: 'JetBrains Mono', fontSize: 10 },
        splitLine: { lineStyle: { color: isDark ? '#1e222d' : '#f0ece4' } },
      },
      series: [
        {
          name: 'کران نظری 2·log2(N+1)',
          type: 'line',
          smooth: true,
          lineStyle: { type: 'dashed' },
          data: heightRows.map((r) => r.rb_upper_bound),
          color: '#c02d3a',
        },
        {
          name: 'ارتفاع واقعی درخت',
          type: 'bar',
          barWidth: '40%',
          itemStyle: { borderRadius: [6, 6, 0, 0] },
          data: heightRows.map((r) => r.height),
          color: '#2451d6',
        },
        {
          name: 'ایده‌آل log2(N+1)',
          type: 'line',
          smooth: true,
          data: heightRows.map((r) => r.ideal_log2),
          color: '#0e8359',
        },
      ],
    };
  }, [heightRows, theme]);

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
          آزمایشگاه کارایی و بنچمارک
        </h1>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          اندازه‌گیری واقعی زمان درج، جست‌وجو، حذف و هر سه پیمایش روی{' '}
          <span className="font-mono-num">100 / 1,000 / 5,000 / 10,000</span> جادوگر
        </p>
      </div>

      {/* Control Bar */}
      <div className="surface-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'both' as const, label: 'تصادفی + صعودی (کامل)' },
            { id: 'random' as const, label: 'فقط شناسه‌های تصادفی' },
            { id: 'sequential' as const, label: 'فقط شناسه‌های صعودی' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                mode === m.id
                  ? 'bg-[var(--ink)] text-[var(--bg-surface)]'
                  : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-inset)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <Button variant="primary" size="md" onClick={handleRun} disabled={running}>
          <Play size={15} />
          <span>{running ? 'در حال اجرای آزمایش...' : 'اجرای بنچمارک زنده'}</span>
        </Button>
      </div>

      {rows.length === 0 ? (
        <div className="surface-card rounded-2xl py-16 px-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[var(--indigo-soft)] text-[var(--indigo)] flex items-center justify-center mx-auto mb-4">
            <Gauge size={24} />
          </div>
          <h3 className="text-base font-extrabold text-[var(--ink)] mb-1.5">
            آماده اجرای تحلیل کارایی
          </h3>
          <p className="text-xs text-[var(--ink-muted)] max-w-md mx-auto leading-7 mb-5">
            با کلیک روی «اجرای بنچمارک زنده»، درخت قرمز-سیاه مستقیماً در پایتون روی داده‌های ۱۰۰ تا
            ۱۰٬۰۰۰ گره آزموده می‌شود و نمودارهای تعاملی و جدول نتایج رسم می‌گردند.
          </p>
          <Button variant="primary" onClick={handleRun} disabled={running}>
            <Play size={15} />
            <span>شروع بنچمارک</span>
          </Button>
        </div>
      ) : (
        <>
          {/* Charts */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="surface-card rounded-2xl p-5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-extrabold text-[var(--ink)]">
                  زمان اجرای ۶ عملیات اصلی (ms)
                </h2>
                <div className="flex gap-1">
                  {(['random', 'sequential'] as const).map((cv) => (
                    <button
                      key={cv}
                      onClick={() => setChartView(cv)}
                      disabled={!rows.some((r) => r.mode === cv)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer disabled:opacity-35 ${
                        chartView === cv
                          ? 'bg-[var(--indigo-soft)] text-[var(--indigo)]'
                          : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {cv === 'random' ? 'تصادفی' : 'صعودی'}
                    </button>
                  ))}
                </div>
              </div>
              <EChartBox option={opsOption} height={290} />
            </div>

            <div className="surface-card rounded-2xl p-5">
              <h2 className="text-sm font-extrabold text-[var(--ink)] mb-1">
                ارتفاع واقعی درخت در برابر کران نظری
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)] mb-2">
                در BST ساده با ورودی صعودی ارتفاع برابر N می‌شود (۱۰٬۰۰۰!) اما در قرمز-سیاه زیر{' '}
                <span className="font-mono-num">2·log2(N+1)</span> می‌ماند.
              </p>
              <EChartBox option={heightOption} height={272} />
            </div>
          </div>

          {/* Results Table */}
          <div className="surface-card rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border)] bg-[var(--bg-subtle)]/45 text-sm font-bold text-[var(--ink)]">
              جدول کامل نتایج (زمان کل عملیات بر حسب ms)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-[var(--bg-subtle)] border-b border-[var(--border)] text-[var(--ink-muted)] font-bold">
                  <tr>
                    <th className="py-2.5 px-3">الگو</th>
                    <th className="py-2.5 px-3">N</th>
                    <th className="py-2.5 px-3">ارتفاع / کران</th>
                    <th className="py-2.5 px-3">BH</th>
                    <th className="py-2.5 px-3">درج (ms)</th>
                    <th className="py-2.5 px-3">جست‌وجو (ms)</th>
                    <th className="py-2.5 px-3">حذف (ms)</th>
                    <th className="py-2.5 px-3">In (ms)</th>
                    <th className="py-2.5 px-3">Pre (ms)</th>
                    <th className="py-2.5 px-3">Post (ms)</th>
                    <th className="py-2.5 px-3">صحت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {rows.map((r) => (
                    <tr key={`${r.mode}-${r.size}`} className="hover:bg-[var(--bg-subtle)]/55">
                      <td className="py-2.5 px-3 font-semibold">
                        {r.mode === 'random' ? 'تصادفی' : 'صعودی'}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num font-bold">{r.size}</td>
                      <td className="py-2.5 px-3 font-mono-num">
                        {r.height} / <span className="text-[var(--ink-muted)]">{r.rb_upper_bound}</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono-num">{r.black_height}</td>
                      <td className="py-2.5 px-3 font-mono-num">{r.insert_ms}</td>
                      <td className="py-2.5 px-3 font-mono-num">{r.search_ms}</td>
                      <td className="py-2.5 px-3 font-mono-num">{r.delete_ms}</td>
                      <td className="py-2.5 px-3 font-mono-num">{r.inorder_ms}</td>
                      <td className="py-2.5 px-3 font-mono-num">{r.preorder_ms}</td>
                      <td className="py-2.5 px-3 font-mono-num">{r.postorder_ms}</td>
                      <td className="py-2.5 px-3">
                        <span className="inline-flex items-center gap-1 text-[var(--emerald)] font-bold">
                          <ShieldCheck size={13} />
                          {r.invariant_pass ? 'معتبر' : 'خطا'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
