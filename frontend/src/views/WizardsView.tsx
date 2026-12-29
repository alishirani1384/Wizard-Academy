import { useMemo, useState } from 'react';
import {
  Search,
  UserPlus,
  GitBranch,
  Pencil,
  Trash2,
  Swords,
  Database,
  Users,
} from 'lucide-react';
import type { AcademyState, Wizard } from '../types';
import { houseFa, magicFa, rankFa } from '../labels';
import { Button, EmptyState, HousePill, RankBadge } from '../components/ui/Primitives';

export function WizardsView({
  state,
  onOpenAdd,
  onSelectWizard,
  onEditWizard,
  onRequestDelete,
  onFocusTree,
  onChallenge,
  onGenerateBulk,
  onLoadSample,
}: {
  state: AcademyState;
  onOpenAdd: () => void;
  onSelectWizard: (wid: number) => void;
  onEditWizard: (w: Wizard) => void;
  onRequestDelete: (wid: number) => void;
  onFocusTree: (wid: number) => void;
  onChallenge: (wid: number) => void;
  onGenerateBulk: (count: number, replace: boolean, sequential: boolean) => void;
  onLoadSample: () => void;
}) {
  const [query, setQuery] = useState('');
  const [houseFilter, setHouseFilter] = useState('ALL');
  const [rankFilter, setRankFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.wizards.filter((w) => {
      if (houseFilter !== 'ALL' && w.house !== houseFilter) return false;
      if (rankFilter !== 'ALL' && w.rank !== rankFilter) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        String(w.wizard_id).includes(q) ||
        magicFa(w.magic_type).includes(q) ||
        w.magic_type.toLowerCase().includes(q)
      );
    });
  }, [state.wizards, query, houseFilter, rankFilter]);

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
            فهرست جادوگران
          </h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            نمایش مرتب صعودی بر اساس شناسه (خروجی مستقیم پیمایش{' '}
            <span className="font-mono-num">Inorder</span> درخت قرمز-سیاه)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => onGenerateBulk(100, false, false)}>
            <Database size={13} />
            <span>+100 تصادفی</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onGenerateBulk(1000, false, false)}>
            <Database size={13} />
            <span>+1000 تصادفی</span>
          </Button>
          <Button variant="primary" size="md" onClick={onOpenAdd}>
            <UserPlus size={15} />
            <span>ثبت جادوگر جدید</span>
          </Button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="surface-card rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[220px] max-w-md bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl px-3 h-10">
          <Search size={15} className="text-[var(--ink-muted)] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجو بر اساس نام، شناسه یا تخصص..."
            className="flex-1 bg-transparent text-xs text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', 'Fire', 'Water', 'Earth', 'Air'].map((h) => {
            const active = houseFilter === h;
            return (
              <button
                key={h}
                onClick={() => setHouseFilter(h)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--bg-surface)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-inset)]'
                }`}
              >
                {h === 'ALL' ? 'همه گروه‌ها' : houseFa(h)}
              </button>
            );
          })}

          <select
            value={rankFilter}
            onChange={(e) => setRankFilter(e.target.value)}
            className="h-8 px-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-medium text-[var(--ink)] cursor-pointer outline-none"
          >
            <option value="ALL">همه رتبه‌ها</option>
            {['Beginner', 'Intermediate', 'Advanced', 'Master'].map((r) => (
              <option key={r} value={r}>
                {rankFa(r)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table Card */}
      <div className="surface-card rounded-2xl overflow-hidden">
        {state.total === 0 ? (
          <EmptyState
            icon={<Users size={22} />}
            title="هنوز جادوگری در آکادمی ثبت نشده"
            description="برای شروع می‌توانید فرم گام‌به‌گام ثبت‌نام را باز کنید یا ۲۰ جادوگر نمونه را بارگذاری نمایید."
            action={
              <div className="flex items-center gap-2">
                <Button variant="primary" onClick={onOpenAdd}>
                  <UserPlus size={15} />
                  <span>ثبت اولین جادوگر</span>
                </Button>
                <Button variant="secondary" onClick={onLoadSample}>
                  بارگذاری ۲۰ جادوگر نمونه
                </Button>
              </div>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Search size={20} />}
            title="نتیجه‌ای مطابق فیلترها پیدا نشد"
            description="عبارت جست‌وجو یا فیلتر گروه/رتبه را تغییر دهید."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setHouseFilter('ALL');
                  setRankFilter('ALL');
                }}
              >
                پاک کردن فیلترها
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[var(--bg-subtle)]/70 border-b border-[var(--border)] text-[11px] font-bold text-[var(--ink-muted)]">
                <tr>
                  <th className="py-3 px-4">شناسه</th>
                  <th className="py-3 px-4">نام و تخصص</th>
                  <th className="py-3 px-4">گروه</th>
                  <th className="py-3 px-4">سطح قدرت</th>
                  <th className="py-3 px-4">تجربه</th>
                  <th className="py-3 px-4">رتبه</th>
                  <th className="py-3 px-4">برد / باخت</th>
                  <th className="py-3 px-4 text-left">اقدامات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((w) => (
                  <tr
                    key={w.wizard_id}
                    onClick={() => onSelectWizard(w.wizard_id)}
                    className="group hover:bg-[var(--bg-subtle)]/55 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--ink)]">
                        #{w.wizard_id}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-[var(--ink)] text-sm">{w.name}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                        {magicFa(w.magic_type)} • {w.age} ساله
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <HousePill house={w.house} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 min-w-[110px]">
                        <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-inset)] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${w.power_level}%`,
                              backgroundColor:
                                w.power_level >= 85
                                  ? 'var(--crimson)'
                                  : w.power_level >= 65
                                    ? 'var(--indigo)'
                                    : 'var(--emerald)',
                            }}
                          />
                        </div>
                        <span className="font-mono-num text-xs font-bold text-[var(--ink)] w-7">
                          {w.power_level}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-num text-xs text-[var(--ink-secondary)]">
                      {w.experience.toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <RankBadge rank={w.rank} />
                    </td>
                    <td className="py-3 px-4 font-mono-num text-xs text-[var(--ink-secondary)]">
                      {w.wins} / {w.losses} / {w.draws}
                    </td>
                    <td
                      className="py-3 px-4 text-left"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1 opacity-75 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => onFocusTree(w.wizard_id)}
                          className="w-7 h-7 rounded-lg hover:bg-[var(--indigo-soft)] text-[var(--ink-muted)] hover:text-[var(--indigo)] flex items-center justify-center cursor-pointer"
                          title="نمایش در درخت"
                        >
                          <GitBranch size={14} />
                        </button>
                        <button
                          onClick={() => onChallenge(w.wizard_id)}
                          className="w-7 h-7 rounded-lg hover:bg-[var(--amber-soft)] text-[var(--ink-muted)] hover:text-[var(--amber)] flex items-center justify-center cursor-pointer"
                          title="دعوت به مسابقه"
                        >
                          <Swords size={14} />
                        </button>
                        <button
                          onClick={() => onEditWizard(w)}
                          className="w-7 h-7 rounded-lg hover:bg-[var(--bg-inset)] text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
                          title="ویرایش"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => onRequestDelete(w.wizard_id)}
                          className="w-7 h-7 rounded-lg hover:bg-[var(--crimson-soft)] text-[var(--ink-muted)] hover:text-[var(--crimson)] flex items-center justify-center cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {state.wizards_truncated && (
              <div className="px-4 py-3 text-xs text-[var(--ink-muted)] bg-[var(--bg-subtle)] border-t border-[var(--border)]">
                برای حفظ سرعت جدول، ۵۰۰ رکورد اول نمایش داده شده‌اند. از مجموع{' '}
                <span className="font-mono-num font-bold">{state.total.toLocaleString()}</span>{' '}
                جادوگر می‌توانید با جست‌وجوی شناسه در آزمایشگاه درخت یا <kbd className="font-mono-num">Ctrl+K</kbd> هر رکورد را فوری بیابید.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
