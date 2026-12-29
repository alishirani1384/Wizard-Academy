import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Check,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  GitBranch,
  Swords,
  Plus,
  Wand2,
} from 'lucide-react';
import type { TreeMutationResult } from '../api';
import { desktopApi } from '../api';
import type { Wizard } from '../types';
import {
  HOUSE_META,
  MAGIC_META,
  RANK_META,
  SPELL_SUGGESTIONS,
  calcTournamentScore,
  houseColor,
  houseFa,
  magicFa,
  rankFa,
} from '../labels';
import { Button, HouseIcon, HousePill, RankBadge } from './ui/Primitives';

const HOUSES = ['Fire', 'Water', 'Earth', 'Air'];
const MAGIC_TYPES = [
  'Fire Magic',
  'Healing Magic',
  'Dark Magic',
  'Water Magic',
  'Earth Magic',
  'Air Magic',
  'Arcane Magic',
  'Illusion Magic',
];
const RANKS = ['Beginner', 'Intermediate', 'Advanced', 'Master'];

export function EnrollmentDrawer({
  open,
  mode,
  initialWizard,
  suggestedId,
  onClose,
  onEnrolled,
  onEdited,
  onInspectInTree,
  onChallengeWizard,
}: {
  open: boolean;
  mode: 'create' | 'edit';
  initialWizard: Wizard | null;
  suggestedId: number;
  onClose: () => void;
  onEnrolled: (res: TreeMutationResult) => void;
  onEdited: (wizard: Wizard, state: TreeMutationResult['state']) => void;
  onInspectInTree: (wizardId: number, steps: TreeMutationResult['steps']) => void;
  onChallengeWizard: (wizardId: number) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successResult, setSuccessResult] = useState<TreeMutationResult | null>(null);

  const [wizardId, setWizardId] = useState('');
  const [idStatus, setIdStatus] = useState<{
    checked: boolean;
    available: boolean;
    reason: string;
  }>({ checked: false, available: true, reason: '' });

  const [name, setName] = useState('');
  const [age, setAge] = useState('19');
  const [house, setHouse] = useState('Fire');
  const [magicType, setMagicType] = useState('Fire Magic');
  const [rank, setRank] = useState('Intermediate');
  const [power, setPower] = useState(78);
  const [experience, setExperience] = useState(4200);
  const [spells, setSpells] = useState<string[]>(['گلوله آتشین', 'سپر اخگر']);
  const [customSpell, setCustomSpell] = useState('');

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setError('');
    setSuccessResult(null);
    setSubmitting(false);
    setCustomSpell('');

    if (mode === 'edit' && initialWizard) {
      setWizardId(String(initialWizard.wizard_id));
      setIdStatus({ checked: true, available: true, reason: 'شناسه جادوگر قابل تغییر نیست.' });
      setName(initialWizard.name);
      setAge(String(initialWizard.age));
      setHouse(initialWizard.house);
      setMagicType(initialWizard.magic_type);
      setRank(initialWizard.rank);
      setPower(initialWizard.power_level);
      setExperience(initialWizard.experience);
      setSpells([...initialWizard.spells]);
    } else {
      setWizardId(String(suggestedId));
      setIdStatus({ checked: false, available: true, reason: '' });
      setName('');
      setAge('19');
      setHouse('Fire');
      setMagicType('Fire Magic');
      setRank('Intermediate');
      setPower(78);
      setExperience(4200);
      setSpells(['گلوله آتشین', 'سپر اخگر']);
    }
  }, [open, mode, initialWizard, suggestedId]);

  // Live uniqueness check against the actual Red-Black Tree!
  useEffect(() => {
    if (!open || mode === 'edit') return;
    const raw = wizardId.trim();
    if (!raw) {
      setIdStatus({ checked: false, available: false, reason: 'شناسه را وارد کنید.' });
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await desktopApi.checkIdAvailable(raw);
        setIdStatus({ checked: true, available: res.available, reason: res.reason });
      } catch {
        // ignore transient errors
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [open, mode, wizardId]);

  const { expLevel, score } = calcTournamentScore(power, experience);

  const toggleSpell = (spell: string) => {
    setSpells((prev) =>
      prev.includes(spell) ? prev.filter((s) => s !== spell) : [...prev, spell]
    );
  };

  const addCustomSpell = () => {
    const clean = customSpell.trim();
    if (!clean) return;
    if (!spells.includes(clean)) setSpells((prev) => [...prev, clean]);
    setCustomSpell('');
  };

  const validateStep1 = (): boolean => {
    setError('');
    if (mode === 'create' && (!idStatus.available || !wizardId.trim())) {
      setError(idStatus.reason || 'لطفاً یک شناسه یکتا و معتبر وارد کنید.');
      return false;
    }
    if (!name.trim()) {
      setError('نام و نام خانوادگی جادوگر نمی‌تواند خالی باشد.');
      return false;
    }
    const ageNum = Number(age);
    if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 2000) {
      setError('سن باید عدد صحیح بین ۱ تا ۲۰۰۰ باشد.');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        wizard_id: Number(wizardId),
        name: name.trim(),
        age: Number(age),
        house,
        magic_type: magicType,
        power_level: power,
        experience: Math.max(0, Math.round(experience)),
        rank,
        spells,
      };
      if (mode === 'edit' && initialWizard) {
        const res = await desktopApi.editWizard(initialWizard.wizard_id, payload);
        onEdited(res.wizard, res.state);
        onClose();
      } else {
        const res = await desktopApi.addWizard(payload);
        onEnrolled(res);
        setSuccessResult(res);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت جادوگر ناموفق بود.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSuggestId = async () => {
    try {
      const res = await desktopApi.suggestFreeId(1001);
      setWizardId(String(res.id));
    } catch {
      // noop
    }
  };

  const stepsMeta = [
    { num: 1 as const, label: 'هویت و شناسه' },
    { num: 2 as const, label: 'گروه و تخصص' },
    { num: 3 as const, label: 'قدرت و طلسم‌ها' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[85] bg-black/35 backdrop-blur-[2px] flex justify-start"
          onMouseDown={onClose}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-[500px] h-full surface-card border-l border-[var(--border)] shadow-[var(--shadow-lg)] flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-[var(--ink)]">
                  {successResult
                    ? 'ثبت با موفقیت انجام شد!'
                    : mode === 'edit'
                      ? `ویرایش پروفایل #${initialWizard?.wizard_id}`
                      : 'نام‌نویسی جادوگر جدید'}
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  {successResult
                    ? 'گره جدید داخل درخت قرمز-سیاه درج و متوازن شد.'
                    : 'مسیر سریع ۳ مرحله‌ای با بررسی زنده یکتایی شناسه'}
                </p>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
                aria-label="بستن"
              >
                <X size={18} />
              </button>
            </div>

            {/* Progress Rail */}
            {!successResult && (
              <div className="px-6 pt-4 pb-3 border-b border-[var(--border)] bg-[var(--bg-subtle)]/50">
                <div className="flex items-center gap-2">
                  {stepsMeta.map((s, idx) => {
                    const active = step === s.num;
                    const done = step > s.num;
                    return (
                      <div key={s.num} className="flex items-center flex-1 gap-2">
                        <button
                          onClick={() => {
                            if (s.num < step || (s.num === 2 && validateStep1())) setStep(s.num);
                          }}
                          className={`flex items-center gap-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                            active
                              ? 'text-[var(--indigo)]'
                              : done
                                ? 'text-[var(--emerald)]'
                                : 'text-[var(--ink-muted)]'
                          }`}
                        >
                          <span
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-colors"
                            style={{
                              backgroundColor: active
                                ? 'var(--indigo)'
                                : done
                                  ? 'var(--emerald)'
                                  : 'var(--bg-inset)',
                              color: active || done ? '#fff' : 'var(--ink-muted)',
                            }}
                          >
                            {done ? <Check size={13} /> : s.num}
                          </span>
                          <span>{s.label}</span>
                        </button>
                        {idx < stepsMeta.length - 1 && (
                          <div className="flex-1 h-[2px] rounded-full bg-[var(--border)] overflow-hidden">
                            <div
                              className="h-full bg-[var(--emerald)] transition-all duration-300"
                              style={{ width: done ? '100%' : '0%' }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {successResult ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center text-center py-4"
                >
                  <div className="w-16 h-16 rounded-2xl bg-[var(--emerald-soft)] text-[var(--emerald)] flex items-center justify-center mb-4">
                    <CheckCircle2 size={34} />
                  </div>
                  <h3 className="text-xl font-extrabold text-[var(--ink)]">
                    {successResult.wizard.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="font-mono-num text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink)] border border-[var(--border)]">
                      #{successResult.wizard.wizard_id}
                    </span>
                    <HousePill house={successResult.wizard.house} />
                    <RankBadge rank={successResult.wizard.rank} />
                  </div>

                  {/* Live RB-Tree Mutation Summary */}
                  <div className="w-full grid grid-cols-3 gap-2.5 mt-6">
                    <div className="rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] p-3">
                      <div className="text-[11px] text-[var(--ink-muted)]">چرخش چپ / راست</div>
                      <div className="font-mono-num text-base font-bold text-[var(--ink)] mt-1">
                        {successResult.delta_left_rotations} / {successResult.delta_right_rotations}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] p-3">
                      <div className="text-[11px] text-[var(--ink-muted)]">تغییر رنگ‌ها</div>
                      <div className="font-mono-num text-base font-bold text-[var(--crimson)] mt-1">
                        {successResult.delta_recolors}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] p-3">
                      <div className="text-[11px] text-[var(--ink-muted)]">زمان درج</div>
                      <div className="font-mono-num text-base font-bold text-[var(--emerald)] mt-1">
                        {successResult.elapsed_us} µs
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[var(--ink-secondary)] mt-4 leading-7">
                    تعداد <strong className="font-mono-num">{successResult.steps.length}</strong>{' '}
                    گام واقعی از درج و توازن درخت ضبط شده است. می‌توانید اکنون آن را به‌صورت
                    انیمیشن گام‌به‌گام تماشا کنید!
                  </p>

                  {/* Post-enrollment funnel CTAs */}
                  <div className="w-full flex flex-col gap-2.5 mt-6">
                    <Button
                      variant="primary"
                      size="lg"
                      className="w-full"
                      onClick={() => {
                        onInspectInTree(successResult.wizard.wizard_id, successResult.steps);
                        onClose();
                      }}
                    >
                      <GitBranch size={17} />
                      <span>پخش انیمیشن درج و چرخش‌ها در درخت</span>
                    </Button>
                    <div className="grid grid-cols-2 gap-2.5">
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => {
                          onChallengeWizard(successResult.wizard.wizard_id);
                          onClose();
                        }}
                      >
                        <Swords size={15} />
                        <span>دعوت به دوئل</span>
                      </Button>
                      <Button
                        variant="subtle"
                        size="md"
                        onClick={() => {
                          setSuccessResult(null);
                          setStep(1);
                          setName('');
                          setWizardId(String(successResult.state.suggested_id));
                        }}
                      >
                        <Plus size={15} />
                        <span>ثبت جادوگر بعدی</span>
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <AnimatePresence mode="wait">
                  {step === 1 && (
                    <motion.div
                      key="step1"
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-5"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-bold text-[var(--ink)]">
                            شناسه یکتای جادوگر (کلید اصلی درخت)
                          </label>
                          {mode === 'create' && (
                            <button
                              type="button"
                              onClick={handleSuggestId}
                              className="text-[11px] font-semibold text-[var(--indigo)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Wand2 size={12} />
                              <span>پیشنهاد شناسه آزاد</span>
                            </button>
                          )}
                        </div>
                        <input
                          type="number"
                          min={1}
                          disabled={mode === 'edit'}
                          value={wizardId}
                          onChange={(e) => setWizardId(e.target.value)}
                          placeholder="مثلاً 1099"
                          className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] focus:border-[var(--indigo)] text-sm font-mono-num text-right text-[var(--ink)] disabled:opacity-60"
                        />
                        {idStatus.reason && (
                          <div
                            className="flex items-center gap-1.5 mt-1.5 text-xs font-medium"
                            style={{
                              color: idStatus.available ? 'var(--emerald)' : 'var(--crimson)',
                            }}
                          >
                            {idStatus.available ? (
                              <CheckCircle2 size={13} />
                            ) : (
                              <AlertCircle size={13} />
                            )}
                            <span>{idStatus.reason}</span>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[var(--ink)] mb-1.5">
                          نام و نام خانوادگی
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="مثلاً آرمین اخگرزاد"
                          className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] focus:border-[var(--indigo)] text-sm text-[var(--ink)]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[var(--ink)] mb-1.5">
                          سن جادوگر
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={2000}
                          value={age}
                          onChange={(e) => setAge(e.target.value)}
                          className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] focus:border-[var(--indigo)] text-sm font-mono-num text-right text-[var(--ink)]"
                        />
                      </div>
                    </motion.div>
                  )}

                  {step === 2 && (
                    <motion.div
                      key="step2"
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-6"
                    >
                      <div>
                        <label className="block text-xs font-bold text-[var(--ink)] mb-2.5">
                          گروه آموزشی (House)
                        </label>
                        <div className="grid grid-cols-2 gap-2.5">
                          {HOUSES.map((h) => {
                            const selected = house === h;
                            const meta = HOUSE_META[h];
                            return (
                              <button
                                key={h}
                                type="button"
                                onClick={() => setHouse(h)}
                                className="text-right p-3.5 rounded-2xl border transition-all cursor-pointer"
                                style={{
                                  borderColor: selected ? meta.colorVar : 'var(--border)',
                                  backgroundColor: selected ? meta.softVar : 'var(--bg-surface)',
                                }}
                              >
                                <div className="flex items-center justify-between mb-1">
                                  <span
                                    className="w-7 h-7 rounded-lg flex items-center justify-center"
                                    style={{
                                      color: meta.colorVar,
                                      backgroundColor: selected
                                        ? 'var(--bg-surface)'
                                        : meta.softVar,
                                    }}
                                  >
                                    <HouseIcon house={h} size={15} />
                                  </span>
                                  <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">
                                    {h}
                                  </span>
                                </div>
                                <div className="text-sm font-bold text-[var(--ink)]">{meta.fa}</div>
                                <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 leading-5">
                                  {meta.desc}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[var(--ink)] mb-2.5">
                          تخصص جادوگری (Magic Type)
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {MAGIC_TYPES.map((mt) => {
                            const selected = magicType === mt;
                            return (
                              <button
                                key={mt}
                                type="button"
                                onClick={() => setMagicType(mt)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                  selected
                                    ? 'bg-[var(--ink)] text-[var(--bg-surface)] border-transparent'
                                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] border-[var(--border)] hover:border-[var(--border-strong)]'
                                }`}
                              >
                                {MAGIC_META[mt] ?? mt}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[var(--ink)] mb-2.5">
                          رتبه جادوگر (Rank)
                        </label>
                        <div className="grid grid-cols-4 gap-2">
                          {RANKS.map((r) => {
                            const selected = rank === r;
                            const rm = RANK_META[r];
                            return (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setRank(r)}
                                className="py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer"
                                style={{
                                  borderColor: selected ? rm.colorVar : 'var(--border)',
                                  backgroundColor: selected ? rm.softVar : 'var(--bg-surface)',
                                  color: selected ? rm.colorVar : 'var(--ink-secondary)',
                                }}
                              >
                                {rm.fa}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {step === 3 && (
                    <motion.div
                      key="step3"
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-5"
                    >
                      {/* Live preview card */}
                      <div
                        className="rounded-2xl p-4 border"
                        style={{
                          borderColor: houseColor(house),
                          backgroundColor: 'var(--bg-subtle)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] text-[var(--ink-muted)] font-semibold mb-0.5">
                              پیش‌نمایش کارت جادوگر
                            </div>
                            <div className="text-base font-extrabold text-[var(--ink)]">
                              {name.trim() || 'نام جادوگر'}{' '}
                              <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                                #{wizardId || '—'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                              <HousePill house={house} />
                              <RankBadge rank={rank} />
                              <span className="text-[11px] text-[var(--ink-secondary)] px-2 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border)]">
                                {magicFa(magicType)}
                              </span>
                            </div>
                          </div>
                          <div className="text-left">
                            <div className="text-[10px] text-[var(--ink-muted)]">امتیاز دوئل</div>
                            <div className="font-mono-num text-2xl font-extrabold text-[var(--indigo)]">
                              {score.toFixed(1)}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-xs font-bold text-[var(--ink)]">
                            سطح قدرت (Power Level)
                          </label>
                          <span className="font-mono-num text-sm font-bold text-[var(--indigo)]">
                            {power} / 100
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={100}
                          value={power}
                          onChange={(e) => setPower(Number(e.target.value))}
                          className="w-full atelier-range"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-xs font-bold text-[var(--ink)]">
                            میزان تجربه (Experience)
                          </label>
                          <span className="text-xs text-[var(--ink-secondary)]">
                            سطح تجربه:{' '}
                            <strong className="font-mono-num text-[var(--emerald)]">
                              {expLevel.toFixed(1)} / 100
                            </strong>
                          </span>
                        </div>
                        <input
                          type="number"
                          min={0}
                          step={100}
                          value={experience}
                          onChange={(e) => setExperience(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full h-10 px-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] text-sm font-mono-num text-right text-[var(--ink)]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[var(--ink)] mb-2">
                          طلسم‌های آموخته‌شده ({spells.length})
                        </label>
                        <div className="flex gap-2 mb-2.5">
                          <input
                            type="text"
                            value={customSpell}
                            onChange={(e) => setCustomSpell(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addCustomSpell();
                              }
                            }}
                            placeholder="نام طلسم دلخواه و Enter..."
                            className="flex-1 h-9 px-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] text-xs text-[var(--ink)]"
                          />
                          <Button variant="secondary" size="sm" onClick={addCustomSpell}>
                            افزودن
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-1.5 max-h-[130px] overflow-y-auto p-1">
                          {Array.from(new Set([...spells, ...SPELL_SUGGESTIONS])).map((sp) => {
                            const active = spells.includes(sp);
                            return (
                              <button
                                key={sp}
                                type="button"
                                onClick={() => toggleSpell(sp)}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[var(--indigo-soft)] text-[var(--indigo)] border-[var(--indigo)]'
                                    : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border-[var(--border)] hover:bg-[var(--bg-subtle)]'
                                }`}
                              >
                                {active ? '✓ ' : '+ '}
                                {sp}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              )}

              {error && (
                <div className="mt-4 p-3 rounded-xl bg-[var(--crimson-soft)] text-[var(--crimson)] text-xs font-medium flex items-center gap-2">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Footer */}
            {!successResult && (
              <div className="px-6 py-4 border-t border-[var(--border)] flex items-center justify-between bg-[var(--bg-subtle)]/40">
                <div>
                  {step > 1 ? (
                    <Button
                      variant="ghost"
                      onClick={() => setStep((step - 1) as 1 | 2 | 3)}
                    >
                      <ArrowRight size={15} />
                      <span>مرحله قبل</span>
                    </Button>
                  ) : (
                    <Button variant="ghost" onClick={onClose}>
                      انصراف
                    </Button>
                  )}
                </div>

                {step < 3 ? (
                  <Button
                    variant="primary"
                    onClick={() => {
                      if (step === 1 && !validateStep1()) return;
                      setStep((step + 1) as 1 | 2 | 3);
                    }}
                  >
                    <span>ادامه</span>
                    <ArrowLeft size={15} />
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    onClick={handleSubmit}
                    disabled={submitting}
                  >
                    <Sparkles size={15} />
                    <span>
                      {submitting
                        ? 'در حال ثبت...'
                        : mode === 'edit'
                          ? 'ذخیره تغییرات'
                          : 'درج در درخت قرمز-سیاه'}
                    </span>
                  </Button>
                )}
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
