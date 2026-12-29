import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  GitBranch,
  Users,
  Route,
  Trophy,
  Swords,
  Gauge,
  Search,
  UserPlus,
  Sun,
  Moon,
  Save,
  FolderOpen,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import type {
  AcademyState,
  NodeMeta,
  TreeStepSnapshot,
  ViewId,
  Wizard,
} from './types';
import { desktopApi, type TreeMutationResult } from './api';
import { formatDeleteCase } from './labels';
import { Button, ToastStack, type ToastItem } from './components/ui/Primitives';
import { CommandPalette } from './components/CommandPalette';
import { WelcomeFunnel } from './components/WelcomeFunnel';
import { EnrollmentDrawer } from './components/EnrollmentDrawer';
import { WizardProfileDrawer } from './components/WizardProfileDrawer';
import { DeletePreviewModal } from './components/DeletePreviewModal';
import { OverviewView, type DefenseStep } from './views/OverviewView';
import { TreeLabView } from './views/TreeLabView';
import { WizardsView } from './views/WizardsView';
import { TraversalsView } from './views/TraversalsView';
import { RankingsView } from './views/RankingsView';
import { ArenaView } from './views/ArenaView';
import { BenchmarksView } from './views/BenchmarksView';

const NAV_ITEMS: { id: ViewId; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'نمای کلی', icon: <LayoutDashboard size={17} /> },
  { id: 'tree', label: 'آزمایشگاه درخت', icon: <GitBranch size={17} /> },
  { id: 'wizards', label: 'جادوگران', icon: <Users size={17} /> },
  { id: 'traversals', label: 'پیمایش و بازه', icon: <Route size={17} /> },
  { id: 'rankings', label: 'رتبه‌بندی و فیلتر', icon: <Trophy size={17} /> },
  { id: 'arena', label: 'میدان مسابقات', icon: <Swords size={17} /> },
  { id: 'benchmarks', label: 'آزمایش کارایی', icon: <Gauge size={17} /> },
];

export default function App() {
  const [state, setState] = useState<AcademyState | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [view, setView] = useState<ViewId>('overview');

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = window.localStorage.getItem('wa-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  // Funnel / onboarding & defense checklist tracking
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    return window.localStorage.getItem('wa-seen-welcome') !== '1';
  });
  const [showDefenseRail, setShowDefenseRail] = useState(true);
  const [doneFlags, setDoneFlags] = useState({
    insert: false,
    search: false,
    delete: false,
    traversal: false,
    ranking: false,
    arenaOrBench: false,
  });

  // Overlays & interactive cross-flow state
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [editingWizard, setEditingWizard] = useState<Wizard | null>(null);

  const [profileWizard, setProfileWizard] = useState<Wizard | null>(null);
  const [profileNodeMeta, setProfileNodeMeta] = useState<NodeMeta | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    wizard: Wizard;
    case_code: string;
    node_color: 'RED' | 'BLACK';
    replacement_id: number | null;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [replaySteps, setReplaySteps] = useState<TreeStepSnapshot[] | null>(null);
  const [traversalTrigger, setTraversalTrigger] = useState<{
    mode: 'inorder' | 'preorder' | 'postorder' | 'range' | null;
    range: [number, number] | null;
  }>({ mode: null, range: null });
  const [preselectedChallenger, setPreselectedChallenger] = useState<number | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((t: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...t, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Theme sync
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('wa-theme', theme);
  }, [theme]);

  // Global Ctrl+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Initial load from Python pywebview bridge
  useEffect(() => {
    desktopApi
      .getState()
      .then((s) => setState(s))
      .catch((err) => setBootError(err instanceof Error ? err.message : String(err)));
  }, []);

  const markWelcomeSeen = () => {
    setShowWelcome(false);
    window.localStorage.setItem('wa-seen-welcome', '1');
  };

  const openProfile = async (wid: number) => {
    try {
      const detail = await desktopApi.getWizardDetail(wid);
      setProfileWizard(detail.wizard);
      setProfileNodeMeta(detail.node);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'جادوگر یافت نشد',
        detail: err instanceof Error ? err.message : '',
      });
    }
  };

  const requestDelete = async (wid: number) => {
    try {
      const preview = await desktopApi.previewDelete(wid);
      setProfileWizard(null);
      setDeleteTarget(preview);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'حذف ممکن نیست',
        detail: err instanceof Error ? err.message : '',
      });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await desktopApi.deleteWizard(deleteTarget.wizard.wizard_id);
      setState(res.state);
      setDeleteTarget(null);
      setDoneFlags((f) => ({ ...f, delete: true }));
      if (res.steps.length > 0) {
        setReplaySteps(res.steps);
        setView('tree');
      }
      pushToast({
        tone: 'success',
        title: `«${res.wizard.name}» از درخت حذف شد`,
        detail: `${formatDeleteCase(res.delete_case ?? null)} • چرخش: ${res.delta_left_rotations}/${res.delta_right_rotations}`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'خطا در حذف',
        detail: err instanceof Error ? err.message : '',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleEnrolled = (res: TreeMutationResult) => {
    setState(res.state);
    setDoneFlags((f) => ({ ...f, insert: true }));
    pushToast({
      tone: 'success',
      title: `${res.wizard.name} با موفقیت درج شد`,
      detail: `چرخش L/R: ${res.delta_left_rotations}/${res.delta_right_rotations} • تغییر رنگ: ${res.delta_recolors} • ارتفاع: ${res.state.height}`,
      actionLabel: 'تماشای انیمیشن درخت',
      onAction: () => {
        setReplaySteps(res.steps);
        setView('tree');
      },
    });
  };

  const handleLoadSample = async () => {
    try {
      const s = await desktopApi.loadSampleData();
      setState(s);
      setReplaySteps(null);
      pushToast({
        tone: 'success',
        title: '۲۰ جادوگر نمونه بارگذاری شد',
        detail: `ارتفاع درخت قرمز-سیاه: ${s.height} | وضعیت قوانین: معتبر`,
      });
    } catch (err) {
      pushToast({ tone: 'error', title: 'خطا در بارگذاری نمونه', detail: String(err) });
    }
  };

  const handleSaveJson = async () => {
    try {
      const res = await desktopApi.saveJsonDialog();
      if (!res.cancelled && res.path) {
        pushToast({ tone: 'success', title: 'فایل JSON ذخیره شد', detail: res.path });
      }
    } catch (err) {
      pushToast({ tone: 'error', title: 'ذخیره ناموفق بود', detail: String(err) });
    }
  };

  const handleLoadJson = async () => {
    try {
      const res = await desktopApi.loadJsonDialog();
      if (!res.cancelled && res.state) {
        setState(res.state);
        setReplaySteps(null);
        pushToast({
          tone: 'success',
          title: 'اطلاعات از JSON بازیابی شد',
          detail: `${res.state.total} جادوگر در درخت قرمز-سیاه درج شدند.`,
        });
      }
    } catch (err) {
      pushToast({ tone: 'error', title: 'بارگذاری ناموفق بود', detail: String(err) });
    }
  };

  const handleGenerateBulk = async (count: number, replace: boolean, sequential: boolean) => {
    try {
      const res = await desktopApi.generateBulk(count, replace, sequential);
      setState(res.state);
      setReplaySteps(null);
      pushToast({
        tone: 'success',
        title: `${res.generated} جادوگر تولید و درج شد`,
        detail: `زمان: ${res.elapsed_ms} ms | ارتفاع درخت: ${res.state.height}`,
      });
    } catch (err) {
      pushToast({ tone: 'error', title: 'خطا در تولید داده', detail: String(err) });
    }
  };

  const defenseSteps = useMemo<DefenseStep[]>(
    () => [
      {
        id: 'insert',
        title: '۱. درج جادوگر جدید و بازپخش چرخش',
        desc: 'فرم ۳ مرحله‌ای با کنترل زنده شناسه تکراری و انیمیشن توازن',
        ctaLabel: 'ثبت جادوگر',
        done: doneFlags.insert,
        onAction: () => {
          setDrawerMode('create');
          setEditingWizard(null);
          setDrawerOpen(true);
        },
      },
      {
        id: 'search',
        title: '۲. ردیابی مسیر جست‌وجو از ریشه',
        desc: 'مشاهده مقایسه گره‌به‌گره و مسیر O(log n) داخل درخت',
        ctaLabel: 'آزمایشگاه درخت',
        done: doneFlags.search,
        onAction: () => setView('tree'),
      },
      {
        id: 'delete',
        title: '۳. حذف و نمایش حالت BST + _delete_fixup',
        desc: 'پیش‌نمایش برگ / تک‌فرزند / دو فرزند پیش از حذف',
        ctaLabel: 'حذف یکی از گره‌ها',
        done: doneFlags.delete,
        onAction: () => setView('tree'),
      },
      {
        id: 'traversal',
        title: '۴. پیمایش‌های سه‌گانه و بازه 1010–1050',
        desc: 'پخش انیمیشن Inorder / Preorder / Postorder و هرس بازه‌ای',
        ctaLabel: 'مشاهده پیمایش‌ها',
        done: doneFlags.traversal,
        onAction: () => {
          setTraversalTrigger({ mode: 'range', range: [1010, 1050] });
          setView('traversals');
        },
      },
      {
        id: 'ranking',
        title: '۵. رتبه‌بندی با Max-Heap و Merge Sort',
        desc: '۱۰ جادوگر برتر، مرتب‌سازی قدرت و فیلتر گروه/تخصص',
        ctaLabel: 'باز کردن رتبه‌بندی',
        done: doneFlags.ranking,
        onAction: () => setView('rankings'),
      },
      {
        id: 'arena',
        title: '۶. مسابقه جادوگری و بنچمارک ۱۰٬۰۰۰',
        desc: 'محاسبه امتیاز 0.7×قدرت + 0.3×تجربه و تحلیل کارایی',
        ctaLabel: 'میدان مسابقات',
        done: doneFlags.arenaOrBench,
        onAction: () => setView('arena'),
      },
    ],
    [doneFlags]
  );

  if (bootError) {
    return (
      <div className="h-screen flex items-center justify-center p-8 text-center">
        <div className="surface-card rounded-2xl p-8 max-w-md">
          <h1 className="text-lg font-extrabold text-[var(--crimson)] mb-2">
            خطا در راه‌اندازی سامانه
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] leading-7">{bootError}</p>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-3 text-[var(--ink-muted)]">
        <div className="w-10 h-10 rounded-2xl bg-[var(--indigo-soft)] text-[var(--indigo)] flex items-center justify-center animate-pulse">
          <Sparkles size={20} />
        </div>
        <div className="text-sm font-medium">در حال آماده‌سازی درخت قرمز-سیاه...</div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex bg-[var(--bg-canvas)] text-[var(--ink)] overflow-hidden">
      {/* Right-hand RTL Atelier Sidebar */}
      <aside className="w-[244px] shrink-0 h-full border-l border-[var(--border)] bg-[var(--bg-surface)] flex flex-col">
        {/* Brand */}
        <div className="px-5 pt-5 pb-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--ink)] text-[var(--bg-surface)] flex items-center justify-center shadow-sm shrink-0">
            <GitBranch size={18} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold tracking-tight text-[var(--ink)] truncate">
              آکادمی جادوگری
            </div>
            <div className="text-[10px] font-mono-num text-[var(--ink-muted)]">
              Red-Black Tree
            </div>
          </div>
        </div>

        {/* Primary CTA in Sidebar */}
        <div className="px-3.5 mb-3">
          <Button
            variant="primary"
            size="md"
            className="w-full"
            onClick={() => {
              setDrawerMode('create');
              setEditingWizard(null);
              setDrawerOpen(true);
            }}
          >
            <UserPlus size={15} />
            <span>جادوگر جدید</span>
          </Button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-1 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setView(item.id)}
                className={`relative w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--ink)] font-bold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] -z-0"
                  />
                )}
                <span
                  className="relative z-10"
                  style={{ color: active ? 'var(--indigo)' : undefined }}
                >
                  {item.icon}
                </span>
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Workspace Utilities */}
        <div className="p-3 border-t border-[var(--border)] space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={handleSaveJson}
              className="h-8 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-inset)] text-[11px] font-medium text-[var(--ink-secondary)] flex items-center justify-center gap-1 cursor-pointer"
              title="ذخیره JSON"
            >
              <Save size={13} />
              <span>ذخیره</span>
            </button>
            <button
              onClick={handleLoadJson}
              className="h-8 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-inset)] text-[11px] font-medium text-[var(--ink-secondary)] flex items-center justify-center gap-1 cursor-pointer"
              title="بارگذاری JSON"
            >
              <FolderOpen size={13} />
              <span>بارگذاری</span>
            </button>
          </div>
          <div className="flex items-center justify-between px-2 pt-1 text-[11px] text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{
                  backgroundColor: state.invariant_pass ? 'var(--emerald)' : 'var(--crimson)',
                }}
              />
              {state.total} گره • ارتفاع {state.height}
            </span>
            <button
              onClick={() => setShowWelcome(true)}
              className="hover:text-[var(--ink)] cursor-pointer p-1"
              title="صفحه خوش‌آمدگویی و انتخاب مسیر"
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Clean Minimal Topbar */}
        <header className="h-[58px] shrink-0 px-6 border-b border-[var(--border)] surface-glass flex items-center justify-between gap-4">
          <button
            onClick={() => setPaletteOpen(true)}
            className="w-full max-w-[380px] h-9 px-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] hover:border-[var(--border-strong)] flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)] cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search size={14} />
              <span>جست‌وجوی سریع جادوگر، پیمایش یا دستور...</span>
            </span>
            <kbd className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border)] shrink-0">
              Ctrl K
            </kbd>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="ghost" size="sm" onClick={handleLoadSample}>
              <Sparkles size={14} />
              <span className="hidden sm:inline">نمونه ۲۰ نفره</span>
            </Button>
            <button
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="w-9 h-9 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] hover:border-[var(--border-strong)] text-[var(--ink)] flex items-center justify-center cursor-pointer transition-colors"
              title={theme === 'dark' ? 'پوسته روشن' : 'پوسته تیره'}
              aria-label="تغییر پوسته"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </header>

        {/* Scrollable View Stage */}
        <main className="flex-1 overflow-y-auto px-6 pt-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="max-w-[1320px] mx-auto h-full"
            >
              {view === 'overview' && (
                <OverviewView
                  state={state}
                  theme={theme}
                  defenseSteps={defenseSteps}
                  showDefenseRail={showDefenseRail}
                  onNavigate={setView}
                  onOpenAdd={() => {
                    setDrawerMode('create');
                    setEditingWizard(null);
                    setDrawerOpen(true);
                  }}
                  onSelectWizard={openProfile}
                />
              )}
              {view === 'tree' && (
                <TreeLabView
                  state={state}
                  replaySteps={replaySteps}
                  onClearReplay={() => setReplaySteps(null)}
                  onOpenAdd={() => {
                    setDrawerMode('create');
                    setEditingWizard(null);
                    setDrawerOpen(true);
                  }}
                  onRequestDelete={requestDelete}
                  onSelectWizard={openProfile}
                  onSearchCompleted={() => setDoneFlags((f) => ({ ...f, search: true }))}
                  onToast={pushToast}
                />
              )}
              {view === 'wizards' && (
                <WizardsView
                  state={state}
                  onOpenAdd={() => {
                    setDrawerMode('create');
                    setEditingWizard(null);
                    setDrawerOpen(true);
                  }}
                  onSelectWizard={openProfile}
                  onEditWizard={(w) => {
                    setDrawerMode('edit');
                    setEditingWizard(w);
                    setDrawerOpen(true);
                  }}
                  onRequestDelete={requestDelete}
                  onFocusTree={(wid) => {
                    setView('tree');
                    openProfile(wid);
                  }}
                  onChallenge={(wid) => {
                    setPreselectedChallenger(wid);
                    setView('arena');
                  }}
                  onGenerateBulk={handleGenerateBulk}
                  onLoadSample={handleLoadSample}
                />
              )}
              {view === 'traversals' && (
                <TraversalsView
                  state={state}
                  initialMode={traversalTrigger.mode}
                  initialRange={traversalTrigger.range}
                  onSelectWizard={openProfile}
                  onTraversalDone={() => setDoneFlags((f) => ({ ...f, traversal: true }))}
                  onToast={pushToast}
                />
              )}
              {view === 'rankings' && (
                <RankingsView
                  state={state}
                  theme={theme}
                  onSelectWizard={openProfile}
                  onVisited={() => setDoneFlags((f) => ({ ...f, ranking: true }))}
                />
              )}
              {view === 'arena' && (
                <ArenaView
                  state={state}
                  preselectedChallenger={preselectedChallenger}
                  onClearPreselected={() => setPreselectedChallenger(null)}
                  onMatchFinished={(nextState) => {
                    setState(nextState);
                    setDoneFlags((f) => ({ ...f, arenaOrBench: true }));
                  }}
                  onSelectWizard={openProfile}
                  onToast={pushToast}
                />
              )}
              {view === 'benchmarks' && (
                <BenchmarksView
                  theme={theme}
                  onCompleted={() => setDoneFlags((f) => ({ ...f, arenaOrBench: true }))}
                  onToast={pushToast}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Overlays, Drawers & Modals */}
      <WelcomeFunnel
        open={showWelcome}
        hasData={state.total > 0}
        onClose={markWelcomeSeen}
        onStartSample={async () => {
          markWelcomeSeen();
          await handleLoadSample();
          setView('overview');
        }}
        onStartDefense={async () => {
          markWelcomeSeen();
          setShowDefenseRail(true);
          if (state.total === 0) await handleLoadSample();
          setView('overview');
        }}
        onStartEmpty={async () => {
          markWelcomeSeen();
          const s = await desktopApi.clearAcademy();
          setState(s);
          setReplaySteps(null);
          setView('tree');
          setDrawerMode('create');
          setEditingWizard(null);
          setDrawerOpen(true);
        }}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        wizards={state.wizards}
        theme={theme}
        onNavigate={setView}
        onOpenAdd={() => {
          setDrawerMode('create');
          setEditingWizard(null);
          setDrawerOpen(true);
        }}
        onSelectWizard={openProfile}
        onRunTraversal={(m) => {
          setTraversalTrigger({ mode: m, range: null });
          setView('traversals');
        }}
        onQuickRange={(low, high) => {
          setTraversalTrigger({ mode: 'range', range: [low, high] });
          setView('traversals');
        }}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenWelcome={() => setShowWelcome(true)}
      />

      <EnrollmentDrawer
        open={drawerOpen}
        mode={drawerMode}
        initialWizard={editingWizard}
        suggestedId={state.suggested_id}
        onClose={() => setDrawerOpen(false)}
        onEnrolled={handleEnrolled}
        onEdited={(w, nextState) => {
          setState(nextState);
          pushToast({
            tone: 'success',
            title: `پروفایل «${w.name}» ویرایش شد`,
          });
        }}
        onInspectInTree={(_wid, steps) => {
          setReplaySteps(steps);
          setView('tree');
        }}
        onChallengeWizard={(wid) => {
          setPreselectedChallenger(wid);
          setView('arena');
        }}
      />

      <WizardProfileDrawer
        wizard={profileWizard}
        nodeMeta={profileNodeMeta}
        onClose={() => setProfileWizard(null)}
        onEdit={(w) => {
          setDrawerMode('edit');
          setEditingWizard(w);
          setDrawerOpen(true);
        }}
        onDelete={(w) => requestDelete(w.wizard_id)}
        onFocusTree={(wid) => {
          setView('tree');
          setReplaySteps(null);
          openProfile(wid);
        }}
        onChallenge={(wid) => {
          setPreselectedChallenger(wid);
          setView('arena');
        }}
      />

      <DeletePreviewModal
        target={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
