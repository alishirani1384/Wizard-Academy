import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Swords, Trophy, RotateCcw, Equal } from 'lucide-react';
import type { AcademyState, MatchRecord, Wizard } from '../types';
import { desktopApi } from '../api';
import { calcTournamentScore, houseColor, houseFa, magicFa } from '../labels';
import { Button, HousePill } from '../components/ui/Primitives';

function ChallengerCard({
  label,
  wizards,
  selectedId,
  onChange,
  isWinner,
  isDraw,
  revealedScore,
}: {
  label: string;
  wizards: Wizard[];
  selectedId: string;
  onChange: (id: string) => void;
  isWinner: boolean;
  isDraw: boolean;
  revealedScore: number | null;
}) {
  const wizard = wizards.find((w) => String(w.wizard_id) === selectedId) ?? null;
  const calc = wizard ? calcTournamentScore(wizard.power_level, wizard.experience) : null;

  return (
    <div
      className="rounded-2xl p-5 border-2 transition-all duration-300"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: isWinner
          ? 'var(--emerald)'
          : isDraw
            ? 'var(--amber)'
            : wizard
              ? `color-mix(in srgb, ${houseColor(wizard.house)} 45%, var(--border))`
              : 'var(--border)',
        boxShadow: isWinner ? '0 12px 32px -12px rgba(14,131,89,0.28)' : 'var(--shadow-sm)',
      }}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-bold text-[var(--ink-muted)]">{label}</span>
        {isWinner && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--emerald-soft)] text-[var(--emerald)] text-[11px] font-bold">
            <Trophy size={12} /> برنده نبرد
          </span>
        )}
        {isDraw && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--amber-soft)] text-[var(--amber)] text-[11px] font-bold">
            <Equal size={12} /> مساوی
          </span>
        )}
      </div>

      <select
        value={selectedId}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-11 px-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] text-sm font-semibold text-[var(--ink)] outline-none cursor-pointer mb-4"
      >
        <option value="">انتخاب جادوگر...</option>
        {wizards.map((w) => (
          <option key={w.wizard_id} value={String(w.wizard_id)}>
            #{w.wizard_id} — {w.name} (قدرت {w.power_level})
          </option>
        ))}
      </select>

      {wizard && calc ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-base font-extrabold text-[var(--ink)]">{wizard.name}</div>
              <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                {magicFa(wizard.magic_type)} • {houseFa(wizard.house)}
              </div>
            </div>
            <HousePill house={wizard.house} />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-[var(--border)]">
            <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)]">
              <div className="text-[10px] text-[var(--ink-muted)]">سطح قدرت (×0.7)</div>
              <div className="font-mono-num text-sm font-bold text-[var(--ink)] mt-0.5">
                {wizard.power_level} → {(0.7 * wizard.power_level).toFixed(1)}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)]">
              <div className="text-[10px] text-[var(--ink-muted)]">سطح تجربه (×0.3)</div>
              <div className="font-mono-num text-sm font-bold text-[var(--ink)] mt-0.5">
                {calc.expLevel.toFixed(1)} → {(0.3 * calc.expLevel).toFixed(1)}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[var(--bg-inset)] p-3 flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--ink-secondary)]">
              امتیاز نهایی مسابقه
            </span>
            <span
              className="font-mono-num text-2xl font-black transition-all"
              style={{ color: isWinner ? 'var(--emerald)' : 'var(--indigo)' }}
            >
              {(revealedScore ?? calc.score).toFixed(2)}
            </span>
          </div>

          <div className="text-[11px] text-[var(--ink-muted)] flex items-center justify-between">
            <span>کارنامه فعلی:</span>
            <span className="font-mono-num font-bold text-[var(--ink-secondary)]">
              {wizard.wins}W / {wizard.losses}L / {wizard.draws}D
            </span>
          </div>
        </div>
      ) : (
        <div className="py-10 text-center text-xs text-[var(--ink-muted)]">
          یک جادوگر را برای مقایسه انتخاب کنید.
        </div>
      )}
    </div>
  );
}

export function ArenaView({
  state,
  preselectedChallenger,
  onClearPreselected,
  onMatchFinished,
  onSelectWizard,
  onToast,
}: {
  state: AcademyState;
  preselectedChallenger: number | null;
  onClearPreselected: () => void;
  onMatchFinished: (newState: AcademyState) => void;
  onSelectWizard: (wid: number) => void;
  onToast: (t: { tone: 'success' | 'error' | 'info'; title: string; detail?: string }) => void;
}) {
  const [id1, setId1] = useState('');
  const [id2, setId2] = useState('');
  const [lastMatch, setLastMatch] = useState<MatchRecord | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (preselectedChallenger !== null) {
      setId1(String(preselectedChallenger));
      const other = state.wizards.find((w) => w.wizard_id !== preselectedChallenger);
      if (other && (!id2 || id2 === String(preselectedChallenger))) {
        setId2(String(other.wizard_id));
      }
      onClearPreselected();
    } else if (!id1 && !id2 && state.wizards.length >= 2) {
      setId1(String(state.top_10[0]?.wizard_id ?? state.wizards[0].wizard_id));
      setId2(String(state.top_10[1]?.wizard_id ?? state.wizards[1].wizard_id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedChallenger, state.wizards.length]);

  const handleDuel = async () => {
    if (!id1 || !id2) {
      onToast({ tone: 'info', title: 'ابتدا دو جادوگر را انتخاب کنید.' });
      return;
    }
    setRunning(true);
    try {
      const res = await desktopApi.runDuel(Number(id1), Number(id2));
      setLastMatch(res.match);
      onMatchFinished(res.state);
      onToast({
        tone: 'success',
        title: res.match.is_draw
          ? 'نتیجه مسابقه: مساوی!'
          : `برنده نبرد: ${res.match.winner_name}`,
        detail: `${res.match.wizard1_score.toFixed(2)} در برابر ${res.match.wizard2_score.toFixed(2)}`,
      });
    } catch (err) {
      onToast({
        tone: 'error',
        title: 'خطا در برگزاری مسابقه',
        detail: err instanceof Error ? err.message : '',
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
            میدان مسابقات جادوگری
          </h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            فرمول امتیاز:{' '}
            <span className="font-mono-num font-semibold text-[var(--ink)]">
              Score = 0.7 × Power + 0.3 × min(Exp / 100, 100)
            </span>
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setLastMatch(null);
            if (state.wizards.length >= 2) {
              const a = Math.floor(Math.random() * state.wizards.length);
              let b = Math.floor(Math.random() * state.wizards.length);
              if (b === a) b = (a + 1) % state.wizards.length;
              setId1(String(state.wizards[a].wizard_id));
              setId2(String(state.wizards[b].wizard_id));
            }
          }}
        >
          <RotateCcw size={13} />
          <span>قرعه‌کشی تصادفی</span>
        </Button>
      </div>

      {/* Duel Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-center">
        <ChallengerCard
          label="مبارز اول"
          wizards={state.wizards}
          selectedId={id1}
          onChange={(v) => {
            setId1(v);
            setLastMatch(null);
          }}
          isWinner={Boolean(lastMatch && !lastMatch.is_draw && lastMatch.winner_id === Number(id1))}
          isDraw={Boolean(lastMatch && lastMatch.is_draw && lastMatch.wizard1_id === Number(id1))}
          revealedScore={
            lastMatch && lastMatch.wizard1_id === Number(id1) ? lastMatch.wizard1_score : null
          }
        />

        <div className="flex flex-col items-center gap-3 py-2">
          <div className="w-12 h-12 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border)] flex items-center justify-center font-mono-num font-black text-[var(--crimson)]">
            VS
          </div>
          <Button
            variant="primary"
            size="lg"
            onClick={handleDuel}
            disabled={running || !id1 || !id2}
          >
            <Swords size={16} />
            <span>{running ? 'در حال محاسبه...' : 'شروع نبرد'}</span>
          </Button>
        </div>

        <ChallengerCard
          label="مبارز دوم"
          wizards={state.wizards}
          selectedId={id2}
          onChange={(v) => {
            setId2(v);
            setLastMatch(null);
          }}
          isWinner={Boolean(lastMatch && !lastMatch.is_draw && lastMatch.winner_id === Number(id2))}
          isDraw={Boolean(lastMatch && lastMatch.is_draw && lastMatch.wizard2_id === Number(id2))}
          revealedScore={
            lastMatch && lastMatch.wizard2_id === Number(id2) ? lastMatch.wizard2_score : null
          }
        />
      </div>

      <AnimatePresence>
        {lastMatch && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3"
            style={{
              backgroundColor: lastMatch.is_draw ? 'var(--amber-soft)' : 'var(--emerald-soft)',
              borderColor: lastMatch.is_draw ? 'var(--amber)' : 'var(--emerald)',
            }}
          >
            <div className="flex items-center gap-3">
              <Trophy
                size={22}
                style={{ color: lastMatch.is_draw ? 'var(--amber)' : 'var(--emerald)' }}
              />
              <div>
                <div className="text-sm font-extrabold text-[var(--ink)]">
                  {lastMatch.is_draw
                    ? `مسابقه #${lastMatch.match_number} با نتیجه مساوی به پایان رسید!`
                    : `برنده مسابقه #${lastMatch.match_number}: ${lastMatch.winner_name} (#${lastMatch.winner_id})`}
                </div>
                <div className="text-xs text-[var(--ink-secondary)] mt-0.5 font-mono-num">
                  {lastMatch.wizard1_score.toFixed(2)} vs {lastMatch.wizard2_score.toFixed(2)}
                </div>
              </div>
            </div>
            {!lastMatch.is_draw && lastMatch.winner_id && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onSelectWizard(lastMatch.winner_id!)}
              >
                مشاهده پروفایل برنده
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Leaderboard & History Split */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="surface-card rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border)] bg-[var(--bg-subtle)]/45 text-sm font-bold text-[var(--ink)]">
            رده‌بندی بر اساس تعداد برد (Merge Sort)
          </div>
          <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
            <table className="w-full text-right text-xs">
              <thead className="sticky top-0 bg-[var(--bg-subtle)] border-b border-[var(--border)] text-[var(--ink-muted)] font-bold">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">جادوگر</th>
                  <th className="py-2.5 px-3">برد</th>
                  <th className="py-2.5 px-3">باخت</th>
                  <th className="py-2.5 px-3">مساوی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {state.leaderboard.slice(0, 15).map((w, idx) => (
                  <tr
                    key={w.wizard_id}
                    onClick={() => onSelectWizard(w.wizard_id)}
                    className="hover:bg-[var(--bg-subtle)]/55 cursor-pointer"
                  >
                    <td className="py-2.5 px-3 font-mono-num text-[var(--ink-muted)]">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-bold text-[var(--ink)]">
                      {w.name}{' '}
                      <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">
                        #{w.wizard_id}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono-num font-bold text-[var(--emerald)]">
                      {w.wins}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-[var(--crimson)]">{w.losses}</td>
                    <td className="py-2.5 px-3 font-mono-num text-[var(--ink-secondary)]">
                      {w.draws}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="surface-card rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border)] bg-[var(--bg-subtle)]/45 text-sm font-bold text-[var(--ink)]">
            تاریخچه مسابقات ({state.matches.length})
          </div>
          {state.matches.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--ink-muted)]">
              هنوز مسابقه‌ای برگزار نشده است. اولین دوئل را از بالا شروع کنید!
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[340px] overflow-y-auto divide-y divide-[var(--border)]">
              {[...state.matches].reverse().map((m) => (
                <div key={m.match_number} className="px-4 py-3 text-xs flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-[var(--ink)]">
                      {m.wizard1_name}{' '}
                      <span className="font-mono-num text-[var(--indigo)]">
                        ({m.wizard1_score.toFixed(1)})
                      </span>{' '}
                      <span className="text-[var(--ink-muted)]">مقابل</span> {m.wizard2_name}{' '}
                      <span className="font-mono-num text-[var(--indigo)]">
                        ({m.wizard2_score.toFixed(1)})
                      </span>
                    </div>
                    <div className="text-[10px] text-[var(--ink-muted)] mt-0.5 font-mono-num">
                      #{m.match_number} • {m.timestamp}
                    </div>
                  </div>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0"
                    style={{
                      backgroundColor: m.is_draw ? 'var(--amber-soft)' : 'var(--emerald-soft)',
                      color: m.is_draw ? 'var(--amber)' : 'var(--emerald)',
                    }}
                  >
                    {m.is_draw ? 'مساوی' : m.winner_name?.split(' ')[0]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
