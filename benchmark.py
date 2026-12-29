"""Performance benchmark suite for the Red-Black Tree Wizard Academy system.

Tests dataset sizes N = 100, 1000, 5000, 10000 for BOTH:
  - Random ID insertion order
  - Sequential ascending ID insertion order (worst-case for unbalanced BST!)

Measures all 6 required operations:
  1. Insert
  2. Search
  3. Delete
  4. Inorder traversal
  5. Preorder traversal
  6. Postorder traversal

Exports results to benchmarks/results.json, benchmarks/results.csv, and crisp
SVG charts for inclusion in the technical report.
"""

from __future__ import annotations

import csv
import gc
import json
import math
import random
import time
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Callable

from wizard_academy.algorithms import fisher_yates_shuffle
from wizard_academy.rb_tree import RedBlackTree
from wizard_academy.sample_data import generate_wizards

SIZES: tuple[int, ...] = (100, 1000, 5000, 10000)
TRIALS: int = 3
OUTPUT_DIR = Path(__file__).resolve().parent / "benchmarks"


@dataclass
class BenchmarkRow:
    mode: str
    size: int
    height: int
    ideal_log2: float
    rb_upper_bound: float
    black_height: int
    leaves: int
    left_rotations: int
    right_rotations: int
    recolors: int
    invariant_pass: bool
    insert_total_ms: float
    search_total_ms: float
    delete_total_ms: float
    inorder_ms: float
    preorder_ms: float
    postorder_ms: float
    insert_per_op_us: float
    search_per_op_us: float
    delete_per_op_us: float


def _run_single_config(size: int, sequential: bool, trials: int = TRIALS) -> BenchmarkRow:
    insert_sum = 0.0
    search_sum = 0.0
    delete_sum = 0.0
    inorder_sum = 0.0
    preorder_sum = 0.0
    postorder_sum = 0.0

    last_height = 0
    last_bh = 0
    last_leaves = 0
    last_lrot = 0
    last_rrot = 0
    last_recolor = 0
    all_valid = True

    for trial in range(trials):
        seed_base = 1000 * (trial + 1) + size
        wizards = generate_wizards(
            size,
            start_id=1,
            seed=seed_base,
            sequential_ids=sequential,
        )
        search_ids = fisher_yates_shuffle(
            [w.wizard_id for w in wizards],
            random.Random(seed_base + 77),
        )
        delete_ids = fisher_yates_shuffle(
            [w.wizard_id for w in wizards],
            random.Random(seed_base + 155),
        )

        gc.collect()
        tree = RedBlackTree()

        # 1. Insert all N wizards
        t0 = time.perf_counter()
        for w in wizards:
            tree.insert(w)
        insert_sum += (time.perf_counter() - t0) * 1000.0

        valid, _ = tree.verify_invariants()
        if not valid:
            all_valid = False
        last_height = tree.height()
        last_bh = tree.black_height()
        last_leaves = tree.count_leaves()
        last_lrot = tree.left_rotations
        last_rrot = tree.right_rotations
        last_recolor = tree.recolors

        # 2. Search all N wizards
        t0 = time.perf_counter()
        found_count = 0
        for wid in search_ids:
            if tree.search(wid) is not None:
                found_count += 1
        search_sum += (time.perf_counter() - t0) * 1000.0
        if found_count != size:
            all_valid = False

        # 3. Inorder traversal (average over 5 runs for clean sub-ms timing)
        repeats = 5
        t0 = time.perf_counter()
        for _ in range(repeats):
            res_in = tree.inorder()
        inorder_sum += ((time.perf_counter() - t0) * 1000.0) / repeats
        if len(res_in) != size:
            all_valid = False

        # 4. Preorder traversal
        t0 = time.perf_counter()
        for _ in range(repeats):
            res_pre = tree.preorder()
        preorder_sum += ((time.perf_counter() - t0) * 1000.0) / repeats
        if len(res_pre) != size:
            all_valid = False

        # 5. Postorder traversal
        t0 = time.perf_counter()
        for _ in range(repeats):
            res_post = tree.postorder()
        postorder_sum += ((time.perf_counter() - t0) * 1000.0) / repeats
        if len(res_post) != size:
            all_valid = False

        # 6. Delete all N wizards
        t0 = time.perf_counter()
        for wid in delete_ids:
            tree.delete(wid)
        delete_sum += (time.perf_counter() - t0) * 1000.0

        valid_empty, _ = tree.verify_invariants()
        if not valid_empty or len(tree) != 0:
            all_valid = False

    avg_insert = insert_sum / trials
    avg_search = search_sum / trials
    avg_delete = delete_sum / trials
    avg_inorder = inorder_sum / trials
    avg_preorder = preorder_sum / trials
    avg_postorder = postorder_sum / trials

    return BenchmarkRow(
        mode="sequential" if sequential else "random",
        size=size,
        height=last_height,
        ideal_log2=round(math.log2(size + 1), 2),
        rb_upper_bound=round(2.0 * math.log2(size + 1), 2),
        black_height=last_bh,
        leaves=last_leaves,
        left_rotations=last_lrot,
        right_rotations=last_rrot,
        recolors=last_recolor,
        invariant_pass=all_valid,
        insert_total_ms=round(avg_insert, 3),
        search_total_ms=round(avg_search, 3),
        delete_total_ms=round(avg_delete, 3),
        inorder_ms=round(avg_inorder, 3),
        preorder_ms=round(avg_preorder, 3),
        postorder_ms=round(avg_postorder, 3),
        insert_per_op_us=round((avg_insert * 1000.0) / size, 3),
        search_per_op_us=round((avg_search * 1000.0) / size, 3),
        delete_per_op_us=round((avg_delete * 1000.0) / size, 3),
    )


def build_line_chart_svg(
    title: str,
    y_label: str,
    rows: list[BenchmarkRow],
    series: list[tuple[str, str, Callable[[BenchmarkRow], float]]],
    width: int = 760,
    height: int = 380,
) -> str:
    """Generate a clean standalone SVG line chart with zero external deps."""
    pad_l, pad_r, pad_t, pad_b = 76, 170, 52, 54
    plot_w = width - pad_l - pad_r
    plot_h = height - pad_t - pad_b

    max_val = 0.0
    for r in rows:
        for _, _, getter in series:
            v = getter(r)
            if v > max_val:
                max_val = v
    max_val = max(max_val * 1.15, 0.1)

    lines: list[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="100%" style="max-width:{width}px;font-family:Segoe UI,Tahoma,sans-serif;background:#0f1728;border-radius:10px;">',
        f'<text x="{pad_l}" y="30" fill="#f5b841" font-size="15" font-weight="bold">{title}</text>',
        f'<text x="18" y="{pad_t + plot_h // 2}" fill="#94a3bf" font-size="11" '
        f'transform="rotate(-90 18 {pad_t + plot_h // 2})" text-anchor="middle">{y_label}</text>',
    ]

    # Grid & Y ticks
    for i in range(6):
        frac = i / 5.0
        y = pad_t + plot_h * (1.0 - frac)
        val = max_val * frac
        lines.append(
            f'<line x1="{pad_l}" y1="{y:.1f}" x2="{pad_l + plot_w}" y2="{y:.1f}" '
            f'stroke="#23324f" stroke-width="1"/>'
        )
        lines.append(
            f'<text x="{pad_l - 10}" y="{y + 4:.1f}" fill="#94a3bf" font-size="10" text-anchor="end">{val:.2f}</text>'
        )

    # X ticks (evenly spaced categories for readability across 100..10000)
    n = len(rows)
    x_coords: list[float] = []
    for idx, r in enumerate(rows):
        x = pad_l + (plot_w * idx / max(n - 1, 1)) if n > 1 else pad_l + plot_w / 2
        x_coords.append(x)
        lines.append(
            f'<line x1="{x:.1f}" y1="{pad_t}" x2="{x:.1f}" y2="{pad_t + plot_h}" '
            f'stroke="#1a263d" stroke-width="1"/>'
        )
        lines.append(
            f'<text x="{x:.1f}" y="{pad_t + plot_h + 24}" fill="#eef2fa" font-size="11" text-anchor="middle">N = {r.size}</text>'
        )

    # Axes
    lines.append(
        f'<line x1="{pad_l}" y1="{pad_t}" x2="{pad_l}" y2="{pad_t + plot_h}" stroke="#4b638d" stroke-width="1.5"/>'
    )
    lines.append(
        f'<line x1="{pad_l}" y1="{pad_t + plot_h}" x2="{pad_l + plot_w}" y2="{pad_t + plot_h}" stroke="#4b638d" stroke-width="1.5"/>'
    )

    # Series polylines, markers, legend
    for s_idx, (name, color, getter) in enumerate(series):
        pts = []
        for idx, r in enumerate(rows):
            x = x_coords[idx]
            y = pad_t + plot_h * (1.0 - getter(r) / max_val)
            pts.append(f"{x:.1f},{y:.1f}")
        lines.append(
            f'<polyline fill="none" stroke="{color}" stroke-width="2.6" points="{" ".join(pts)}"/>'
        )
        for idx, r in enumerate(rows):
            x = x_coords[idx]
            v = getter(r)
            y = pad_t + plot_h * (1.0 - v / max_val)
            lines.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4.2" fill="{color}" stroke="#0f1728" stroke-width="1.2"/>')
            lines.append(
                f'<text x="{x:.1f}" y="{y - 9:.1f}" fill="{color}" font-size="9" text-anchor="middle">{v:.2f}</text>'
            )

        ly = pad_t + 20 + s_idx * 24
        lx = pad_l + plot_w + 18
        lines.append(f'<line x1="{lx}" y1="{ly}" x2="{lx + 22}" y2="{ly}" stroke="{color}" stroke-width="3"/>')
        lines.append(f'<text x="{lx + 28}" y="{ly + 4}" fill="#eef2fa" font-size="11">{name}</text>')

    lines.append("</svg>")
    return "\n".join(lines)


def run_and_export_benchmarks(sizes: tuple[int, ...] = SIZES, trials: int = TRIALS) -> list[BenchmarkRow]:
    """Run all benchmarks, print summary table, and save JSON, CSV, and SVG charts."""
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    all_rows: list[BenchmarkRow] = []

    print("=" * 98)
    print(f"Red-Black Tree Benchmark ({trials} trial avg per size, sizes={sizes})")
    print("=" * 98)

    for sequential in (False, True):
        mode_name = "Sequential IDs" if sequential else "Random IDs"
        print(f"\n--- Mode: {mode_name} ---")
        header = (
            f"{'N':>6} | {'H':>3} | {'BH':>2} | {'Ins(ms)':>8} | {'Src(ms)':>8} | "
            f"{'Del(ms)':>8} | {'In(ms)':>7} | {'Pre(ms)':>7} | {'Post(ms)':>8} | {'Valid'}"
        )
        print(header)
        print("-" * len(header))
        for n in sizes:
            row = _run_single_config(n, sequential=sequential, trials=trials)
            all_rows.append(row)
            print(
                f"{row.size:>6} | {row.height:>3} | {row.black_height:>2} | "
                f"{row.insert_total_ms:>8.2f} | {row.search_total_ms:>8.2f} | "
                f"{row.delete_total_ms:>8.2f} | {row.inorder_ms:>7.2f} | "
                f"{row.preorder_ms:>7.2f} | {row.postorder_ms:>8.2f} | "
                f"{'PASS' if row.invariant_pass else 'FAIL'}"
            )

    # Save JSON
    json_path = OUTPUT_DIR / "results.json"
    json_path.write_text(
        json.dumps([asdict(r) for r in all_rows], indent=2),
        encoding="utf-8",
    )

    # Save CSV
    csv_path = OUTPUT_DIR / "results.csv"
    fieldnames = list(asdict(all_rows[0]).keys())
    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        for r in all_rows:
            writer.writerow(asdict(r))

    # Export SVG charts
    rand_rows = [r for r in all_rows if r.mode == "random"]
    seq_rows = [r for r in all_rows if r.mode == "sequential"]

    (OUTPUT_DIR / "rbt_operations_random.svg").write_text(
        build_line_chart_svg(
            "Red-Black Tree Operations — Random IDs (Total Time, ms)",
            "Total Batch Time (ms)",
            rand_rows,
            [
                ("Insert (N ops)", "#f5b841", lambda r: r.insert_total_ms),
                ("Search (N ops)", "#4da3ff", lambda r: r.search_total_ms),
                ("Delete (N ops)", "#e05353", lambda r: r.delete_total_ms),
            ],
        ),
        encoding="utf-8",
    )
    (OUTPUT_DIR / "rbt_operations_sequential.svg").write_text(
        build_line_chart_svg(
            "Red-Black Tree Operations — Sequential IDs (Total Time, ms)",
            "Total Batch Time (ms)",
            seq_rows,
            [
                ("Insert (N ops)", "#f5b841", lambda r: r.insert_total_ms),
                ("Search (N ops)", "#4da3ff", lambda r: r.search_total_ms),
                ("Delete (N ops)", "#e05353", lambda r: r.delete_total_ms),
            ],
        ),
        encoding="utf-8",
    )
    (OUTPUT_DIR / "rbt_traversals.svg").write_text(
        build_line_chart_svg(
            "Tree Traversals — Random IDs (Average Time per Run, ms)",
            "Time per Traversal (ms)",
            rand_rows,
            [
                ("Inorder", "#2ec486", lambda r: r.inorder_ms),
                ("Preorder", "#9f7aea", lambda r: r.preorder_ms),
                ("Postorder", "#ff9b54", lambda r: r.postorder_ms),
            ],
        ),
        encoding="utf-8",
    )
    (OUTPUT_DIR / "rbt_height_vs_bound.svg").write_text(
        build_line_chart_svg(
            "Actual Red-Black Tree Height vs Theoretical Bounds",
            "Tree Height (nodes)",
            seq_rows,
            [
                ("2 log2(N+1) Bound", "#e05353", lambda r: r.rb_upper_bound),
                ("Sequential Height", "#f5b841", lambda r: float(r.height)),
                ("Ideal log2(N+1)", "#2ec486", lambda r: r.ideal_log2),
            ],
        ),
        encoding="utf-8",
    )

    print(f"\nExported JSON, CSV, and SVG charts to {OUTPUT_DIR}")
    return all_rows


if __name__ == "__main__":
    run_and_export_benchmarks()
