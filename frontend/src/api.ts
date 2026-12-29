import type {
  AcademyState,
  ApiResponse,
  BenchmarkRow,
  MatchRecord,
  NodeMeta,
  RangeResult,
  RankingResult,
  TraversalResult,
  TreeStepSnapshot,
  Wizard,
} from './types';

interface PyWebViewBridge {
  api: Record<string, (...args: unknown[]) => Promise<ApiResponse<unknown>>>;
}

declare global {
  interface Window {
    pywebview?: PyWebViewBridge;
  }
}

export async function waitForBridge(timeoutMs = 5000): Promise<boolean> {
  if (window.pywebview?.api) return true;
  return new Promise((resolve) => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      if (window.pywebview?.api) {
        window.clearInterval(timer);
        resolve(true);
      } else if (Date.now() - start > timeoutMs) {
        window.clearInterval(timer);
        resolve(false);
      }
    }, 40);
  });
}

async function call<T>(method: string, ...args: unknown[]): Promise<T> {
  const ready = await waitForBridge();
  if (!ready || !window.pywebview?.api) {
    throw new Error('ارتباط با هسته پایتون برقرار نشد. لطفاً برنامه را با python main.py اجرا کنید.');
  }
  const fn = window.pywebview.api[method];
  if (!fn) {
    throw new Error(`متد ${method} در پل پایتون یافت نشد.`);
  }
  const res = (await fn(...args)) as ApiResponse<T>;
  if (!res || !res.ok) {
    throw new Error(res?.error || 'خطای نامشخص در پردازش درخواست.');
  }
  return res.data as T;
}

export interface AddWizardPayload {
  wizard_id: number;
  name: string;
  age: number;
  house: string;
  magic_type: string;
  power_level: number;
  experience: number;
  rank: string;
  spells: string[];
}

export interface TreeMutationResult {
  wizard: Wizard;
  elapsed_us: number;
  delta_left_rotations: number;
  delta_right_rotations: number;
  delta_recolors: number;
  steps: TreeStepSnapshot[];
  state: AcademyState;
  delete_case?: string | null;
}

export const desktopApi = {
  getState: () => call<AcademyState>('get_state'),
  loadSampleData: () => call<AcademyState>('load_sample_data'),
  clearAcademy: () => call<AcademyState>('clear_academy'),
  suggestFreeId: (startId = 1001) => call<{ id: number }>('suggest_free_id', startId),
  checkIdAvailable: (wizardId: string | number) =>
    call<{ available: boolean; reason: string }>('check_id_available', wizardId),
  addWizard: (payload: AddWizardPayload) => call<TreeMutationResult>('add_wizard', payload),
  editWizard: (wizardId: number, payload: Partial<AddWizardPayload>) =>
    call<{ wizard: Wizard; state: AcademyState }>('edit_wizard', wizardId, payload),
  previewDelete: (wizardId: number) =>
    call<{
      wizard: Wizard;
      case_code: string;
      node_color: 'RED' | 'BLACK';
      replacement_id: number | null;
    }>('preview_delete', wizardId),
  deleteWizard: (wizardId: number) => call<TreeMutationResult>('delete_wizard', wizardId),
  getWizardDetail: (wizardId: number) =>
    call<{ wizard: Wizard; node: NodeMeta }>('get_wizard_detail', wizardId),
  searchWizardTrace: (wizardId: number) =>
    call<{
      found: boolean;
      wizard: Wizard | null;
      node: NodeMeta | null;
      visited_ids: number[];
      comparisons: number;
      elapsed_us: number;
    }>('search_wizard_trace', wizardId),
  getTraversal: (mode: 'inorder' | 'preorder' | 'postorder') =>
    call<TraversalResult>('get_traversal', mode),
  rangeSearchTrace: (lowId: number, highId: number) =>
    call<RangeResult>('range_search_trace', lowId, highId),
  getRankings: (mode: string, value = '') =>
    call<RankingResult>('get_rankings', mode, value),
  runDuel: (id1: number, id2: number) =>
    call<{ match: MatchRecord; state: AcademyState }>('run_duel', id1, id2),
  generateBulk: (count: number, replace = false, sequential = false) =>
    call<{ generated: number; elapsed_ms: number; state: AcademyState }>(
      'generate_bulk',
      count,
      replace,
      sequential
    ),
  runBenchmarks: (mode: 'random' | 'sequential' | 'both' = 'both') =>
    call<{ rows: BenchmarkRow[] }>('run_benchmarks', mode),
  saveJsonDialog: () =>
    call<{ cancelled?: boolean; path?: string }>('save_json_dialog'),
  loadJsonDialog: () =>
    call<{ cancelled?: boolean; path?: string; state?: AcademyState }>('load_json_dialog'),
};
