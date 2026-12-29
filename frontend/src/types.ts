export type NodeColor = 'RED' | 'BLACK';

export type ViewId =
  | 'overview'
  | 'tree'
  | 'wizards'
  | 'traversals'
  | 'rankings'
  | 'arena'
  | 'benchmarks';

export interface Wizard {
  wizard_id: number;
  name: string;
  age: number;
  house: string;
  magic_type: string;
  power_level: number;
  experience: number;
  experience_level: number;
  tournament_score: number;
  rank: string;
  spells: string[];
  wins: number;
  losses: number;
  draws: number;
}

export interface NodeMeta {
  color: NodeColor;
  parent_id: number | null;
  left_id: number | null;
  right_id: number | null;
  depth: number;
}

export interface SnapshotNode {
  id: number;
  name: string;
  color: NodeColor;
  left: number | null;
  right: number | null;
  parent: number | null;
  house: string;
  power: number;
}

export interface TreeStepSnapshot {
  step_index: number;
  action: string;
  title_fa: string;
  detail_fa: string;
  focus_ids: number[];
  root_id: number | null;
  nodes: SnapshotNode[];
}

export interface MatchRecord {
  match_number: number;
  timestamp: string;
  wizard1_id: number;
  wizard1_name: string;
  wizard1_power: number;
  wizard1_exp_level: number;
  wizard1_score: number;
  wizard2_id: number;
  wizard2_name: string;
  wizard2_power: number;
  wizard2_exp_level: number;
  wizard2_score: number;
  winner_id: number | null;
  winner_name: string | null;
  is_draw: boolean;
}

export interface HouseCount {
  house: string;
  count: number;
}

export interface AcademyState {
  total: number;
  height: number;
  edge_height: number;
  black_height: number;
  leaves: number;
  left_rotations: number;
  right_rotations: number;
  recolors: number;
  last_delete_case: string | null;
  invariant_pass: boolean;
  invariant_msg: string;
  min_wizard: Wizard | null;
  max_wizard: Wizard | null;
  strongest_wizard: Wizard | null;
  weakest_wizard: Wizard | null;
  tree: {
    root_id: number | null;
    nodes: SnapshotNode[];
    truncated: boolean;
    limit: number;
  };
  wizards: Wizard[];
  wizards_truncated: boolean;
  house_counts: HouseCount[];
  distinct_houses: string[];
  distinct_magic_types: string[];
  constants: {
    houses: string[];
    magic_types: string[];
    ranks: string[];
  };
  top_10: Wizard[];
  leaderboard: Wizard[];
  matches: MatchRecord[];
  suggested_id: number;
}

export interface TraversalItem {
  order: number;
  wizard_id: number;
  name: string;
  house: string;
  power_level: number;
  color: NodeColor;
}

export interface TraversalResult {
  mode: 'inorder' | 'preorder' | 'postorder';
  total: number;
  elapsed_us: number;
  items: TraversalItem[];
  sequence_ids: number[];
}

export interface RangeResult {
  low_id: number;
  high_id: number;
  total: number;
  elapsed_us: number;
  matches: Wizard[];
  match_ids: number[];
  visited_ids: number[];
  pruned_ids: number[];
}

export interface RankingResult {
  mode: string;
  algorithm: string;
  total: number;
  elapsed_us: number;
  wizards: Wizard[];
}

export interface BenchmarkRow {
  mode: 'random' | 'sequential';
  size: number;
  height: number;
  ideal_log2: number;
  rb_upper_bound: number;
  black_height: number;
  leaves: number;
  left_rotations: number;
  right_rotations: number;
  recolors: number;
  invariant_pass: boolean;
  insert_ms: number;
  search_ms: number;
  delete_ms: number;
  inorder_ms: number;
  preorder_ms: number;
  postorder_ms: number;
  insert_us: number;
  search_us: number;
  delete_us: number;
}

export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
}
