"""JSON-serializable Desktop API bridge for pywebview.

This module sits strictly at the UI boundary (just like storage.py). All core
data structures, searches, sorting, top-k heap selection, and tournament logic
execute inside WizardAcademy / RedBlackTree / algorithms.py without dict/set,
sort(), sorted(), or heapq.
"""

from __future__ import annotations

import gc
import math
import random
import time
from pathlib import Path
from typing import Any, Optional

from .academy import WizardAcademy
from .algorithms import fisher_yates_shuffle
from .models import (
    HOUSES,
    MAGIC_TYPES,
    RANKS,
    DuplicateWizardError,
    MatchRecord,
    Wizard,
    WizardNotFoundError,
)
from .rb_tree import RedBlackTree, SnapshotNode, TreeStepSnapshot
from .sample_data import build_curated_persian_sample, generate_wizards
from .storage import load_academy_json, save_academy_json

DEFAULT_SAMPLE_FA_PATH = (
    Path(__file__).resolve().parent.parent / "data" / "sample_wizards_fa.json"
)


def _wizard_dto(w: Wizard) -> dict[str, Any]:
    return {
        "wizard_id": w.wizard_id,
        "name": w.name,
        "age": w.age,
        "house": w.house,
        "magic_type": w.magic_type,
        "power_level": w.power_level,
        "experience": w.experience,
        "experience_level": round(w.experience_level, 2),
        "tournament_score": round(w.tournament_score, 2),
        "rank": w.rank,
        "spells": list(w.spells),
        "wins": w.wins,
        "losses": w.losses,
        "draws": w.draws,
    }


def _match_dto(m: MatchRecord) -> dict[str, Any]:
    return {
        "match_number": m.match_number,
        "timestamp": m.timestamp,
        "wizard1_id": m.wizard1_id,
        "wizard1_name": m.wizard1_name,
        "wizard1_power": m.wizard1_power,
        "wizard1_exp_level": round(m.wizard1_exp_level, 2),
        "wizard1_score": round(m.wizard1_score, 2),
        "wizard2_id": m.wizard2_id,
        "wizard2_name": m.wizard2_name,
        "wizard2_power": m.wizard2_power,
        "wizard2_exp_level": round(m.wizard2_exp_level, 2),
        "wizard2_score": round(m.wizard2_score, 2),
        "winner_id": m.winner_id,
        "winner_name": m.winner_name,
        "is_draw": m.is_draw,
    }


def _snap_node_dto(n: SnapshotNode) -> dict[str, Any]:
    return {
        "id": n.wizard_id,
        "name": n.name,
        "color": n.color,
        "left": n.left_id,
        "right": n.right_id,
        "parent": n.parent_id,
        "house": n.house,
        "power": n.power_level,
    }


def _step_dto(s: TreeStepSnapshot) -> dict[str, Any]:
    return {
        "step_index": s.step_index,
        "action": s.action,
        "title_fa": s.title_fa,
        "detail_fa": s.detail_fa,
        "focus_ids": list(s.focus_ids),
        "root_id": s.root_id,
        "nodes": [_snap_node_dto(n) for n in s.nodes],
    }


def _ok(data: Any) -> dict[str, Any]:
    return {"ok": True, "data": data}


def _err(message: str) -> dict[str, Any]:
    return {"ok": False, "error": message}


class DesktopAPI:
    """RPC bridge exposed to the React frontend via window.pywebview.api."""

    def __init__(self, load_sample: bool = True) -> None:
        self._academy = WizardAcademy()
        self._academy.tree.record_steps = True
        self._window: Any = None
        if load_sample:
            self._populate_persian_sample()

    def attach_window(self, window: Any) -> None:
        self._window = window

    def _populate_persian_sample(self) -> None:
        prev_rec = self._academy.tree.record_steps
        self._academy.tree.record_steps = False
        self._academy.clear()
        if DEFAULT_SAMPLE_FA_PATH.exists():
            try:
                load_academy_json(DEFAULT_SAMPLE_FA_PATH, self._academy)
                self._academy.tree.record_steps = prev_rec
                return
            except (OSError, ValueError, DuplicateWizardError):
                self._academy.clear()
        for wizard in build_curated_persian_sample():
            self._academy.add_wizard(wizard)
        self._academy.tree.record_steps = prev_rec

    def _build_state_payload(self) -> dict[str, Any]:
        tree = self._academy.tree
        total = tree.count_nodes()
        valid, valid_msg = tree.verify_invariants()
        min_w = self._academy.min_wizard()
        max_w = self._academy.max_wizard()
        strongest = self._academy.strongest_wizard()
        weakest = self._academy.weakest_wizard()

        max_tree_render = 80
        root_id: Optional[int] = None
        tree_nodes: list[dict[str, Any]] = []
        if total <= max_tree_render:
            raw_root, raw_nodes = tree.snapshot_nodes()
            root_id = raw_root
            tree_nodes = [_snap_node_dto(n) for n in raw_nodes]

        all_inorder = self._academy.inorder_wizards()
        # Keep UI table responsive on huge benchmark rosters (still searchable!)
        table_cap = 500
        return {
            "total": total,
            "height": tree.height(),
            "edge_height": tree.edge_height(),
            "black_height": tree.black_height(),
            "leaves": tree.count_leaves(),
            "left_rotations": tree.left_rotations,
            "right_rotations": tree.right_rotations,
            "recolors": tree.recolors,
            "last_delete_case": tree.last_delete_case,
            "invariant_pass": valid,
            "invariant_msg": valid_msg,
            "min_wizard": _wizard_dto(min_w) if min_w else None,
            "max_wizard": _wizard_dto(max_w) if max_w else None,
            "strongest_wizard": _wizard_dto(strongest) if strongest else None,
            "weakest_wizard": _wizard_dto(weakest) if weakest else None,
            "tree": {
                "root_id": root_id,
                "nodes": tree_nodes,
                "truncated": total > max_tree_render,
                "limit": max_tree_render,
            },
            "wizards": [_wizard_dto(w) for w in all_inorder[:table_cap]],
            "wizards_truncated": total > table_cap,
            "house_counts": [
                {"house": h, "count": c} for h, c in self._academy.house_counts()
            ],
            "distinct_houses": self._academy.distinct_houses(),
            "distinct_magic_types": self._academy.distinct_magic_types(),
            "constants": {
                "houses": list(HOUSES),
                "magic_types": list(MAGIC_TYPES),
                "ranks": list(RANKS),
            },
            "top_10": [_wizard_dto(w) for w in self._academy.top_strongest(10)],
            "leaderboard": [_wizard_dto(w) for w in self._academy.rank_by_wins()[:50]],
            "matches": [_match_dto(m) for m in self._academy.get_match_history()],
            "suggested_id": tree.suggest_free_id(1001),
        }

    # ------------------------------------------------------------------
    # State & Setup Funnel Actions
    # ------------------------------------------------------------------
    def get_state(self) -> dict[str, Any]:
        return _ok(self._build_state_payload())

    def load_sample_data(self) -> dict[str, Any]:
        try:
            self._populate_persian_sample()
            return _ok(self._build_state_payload())
        except Exception as exc:
            return _err(str(exc))

    def clear_academy(self) -> dict[str, Any]:
        self._academy.clear()
        return _ok(self._build_state_payload())

    def suggest_free_id(self, start_id: int = 1001) -> dict[str, Any]:
        try:
            return _ok({"id": self._academy.tree.suggest_free_id(int(start_id))})
        except Exception as exc:
            return _err(str(exc))

    def check_id_available(self, wizard_id: Any) -> dict[str, Any]:
        try:
            wid = int(wizard_id)
            if wid <= 0:
                return _ok({"available": False, "reason": "شناسه باید عدد صحیح مثبت باشد."})
        except (TypeError, ValueError):
            return _ok({"available": False, "reason": "لطفاً یک عدد صحیح معتبر وارد کنید."})

        existing = self._academy.search_wizard(wid)
        if existing is not None:
            return _ok(
                {
                    "available": False,
                    "reason": f"شناسه {wid} قبلاً برای «{existing.name}» ثبت شده است.",
                }
            )
        return _ok({"available": True, "reason": "این شناسه آزاد و قابل ثبت است."})

    # ------------------------------------------------------------------
    # CRUD with Step-by-Step Replay
    # ------------------------------------------------------------------
    def add_wizard(self, payload: dict[str, Any]) -> dict[str, Any]:
        try:
            wid = int(payload["wizard_id"])
            name = str(payload["name"])
            age = int(payload["age"])
            house = str(payload["house"])
            magic_type = str(payload["magic_type"])
            power = int(payload["power_level"])
            exp = int(payload["experience"])
            rank = str(payload["rank"])
            raw_spells = payload.get("spells", [])
            spells = [str(s).strip() for s in raw_spells if str(s).strip()]

            tree = self._academy.tree
            l_before = tree.left_rotations
            r_before = tree.right_rotations
            c_before = tree.recolors
            tree.record_steps = True

            t0 = time.perf_counter()
            wizard = self._academy.create_and_add_wizard(
                wizard_id=wid,
                name=name,
                age=age,
                house=house,
                magic_type=magic_type,
                power_level=power,
                experience=exp,
                rank=rank,
                spells=spells,
            )
            elapsed_us = round((time.perf_counter() - t0) * 1_000_000, 1)
            steps = [_step_dto(s) for s in tree.recorded_steps]

            return _ok(
                {
                    "wizard": _wizard_dto(wizard),
                    "elapsed_us": elapsed_us,
                    "delta_left_rotations": tree.left_rotations - l_before,
                    "delta_right_rotations": tree.right_rotations - r_before,
                    "delta_recolors": tree.recolors - c_before,
                    "steps": steps,
                    "state": self._build_state_payload(),
                }
            )
        except DuplicateWizardError:
            return _err(f"جادوگری با شناسه {payload.get('wizard_id')} قبلاً در آکادمی ثبت شده است.")
        except (ValueError, KeyError, TypeError) as exc:
            return _err(f"خطای اعتبارسنجی: {exc}")

    def edit_wizard(self, wizard_id: int, payload: dict[str, Any]) -> dict[str, Any]:
        try:
            wid = int(wizard_id)
            raw_spells = payload.get("spells")
            spells = (
                [str(s).strip() for s in raw_spells if str(s).strip()]
                if raw_spells is not None
                else None
            )
            updated = self._academy.edit_wizard(
                wid,
                name=str(payload["name"]) if "name" in payload else None,
                age=int(payload["age"]) if "age" in payload else None,
                house=str(payload["house"]) if "house" in payload else None,
                magic_type=str(payload["magic_type"]) if "magic_type" in payload else None,
                power_level=int(payload["power_level"]) if "power_level" in payload else None,
                experience=int(payload["experience"]) if "experience" in payload else None,
                rank=str(payload["rank"]) if "rank" in payload else None,
                spells=spells,
            )
            return _ok({"wizard": _wizard_dto(updated), "state": self._build_state_payload()})
        except WizardNotFoundError:
            return _err(f"جادوگری با شناسه {wizard_id} یافت نشد.")
        except (ValueError, TypeError) as exc:
            return _err(f"خطای اعتبارسنجی: {exc}")

    def preview_delete(self, wizard_id: int) -> dict[str, Any]:
        try:
            wid = int(wizard_id)
            w = self._academy.search_wizard(wid)
            pred = self._academy.tree.predict_delete_case(wid)
            if w is None or pred is None:
                return _err(f"جادوگری با شناسه {wid} یافت نشد.")
            case_code, color, succ_id = pred
            return _ok(
                {
                    "wizard": _wizard_dto(w),
                    "case_code": case_code,
                    "node_color": color,
                    "replacement_id": succ_id,
                }
            )
        except (ValueError, TypeError) as exc:
            return _err(str(exc))

    def delete_wizard(self, wizard_id: int) -> dict[str, Any]:
        try:
            wid = int(wizard_id)
            tree = self._academy.tree
            l_before = tree.left_rotations
            r_before = tree.right_rotations
            c_before = tree.recolors
            tree.record_steps = True

            t0 = time.perf_counter()
            removed = self._academy.delete_wizard(wid)
            elapsed_us = round((time.perf_counter() - t0) * 1_000_000, 1)
            steps = [_step_dto(s) for s in tree.recorded_steps]

            return _ok(
                {
                    "wizard": _wizard_dto(removed),
                    "delete_case": tree.last_delete_case,
                    "elapsed_us": elapsed_us,
                    "delta_left_rotations": tree.left_rotations - l_before,
                    "delta_right_rotations": tree.right_rotations - r_before,
                    "delta_recolors": tree.recolors - c_before,
                    "steps": steps,
                    "state": self._build_state_payload(),
                }
            )
        except WizardNotFoundError:
            return _err(f"جادوگری با شناسه {wizard_id} یافت نشد.")
        except (ValueError, TypeError) as exc:
            return _err(str(exc))

    # ------------------------------------------------------------------
    # Search Trace, Node Info, Traversals & Range Search
    # ------------------------------------------------------------------
    def get_wizard_detail(self, wizard_id: int) -> dict[str, Any]:
        try:
            info = self._academy.tree.find_node_info(int(wizard_id))
            if info is None:
                return _err(f"جادوگری با شناسه {wizard_id} یافت نشد.")
            w, color, parent_id, left_id, right_id, depth = info
            return _ok(
                {
                    "wizard": _wizard_dto(w),
                    "node": {
                        "color": color,
                        "parent_id": parent_id,
                        "left_id": left_id,
                        "right_id": right_id,
                        "depth": depth,
                    },
                }
            )
        except (ValueError, TypeError) as exc:
            return _err(str(exc))

    def search_wizard_trace(self, wizard_id: int) -> dict[str, Any]:
        try:
            wid = int(wizard_id)
            t0 = time.perf_counter()
            found, path = self._academy.tree.search_path(wid)
            elapsed_us = round((time.perf_counter() - t0) * 1_000_000, 2)
            node_info = self._academy.tree.find_node_info(wid) if found else None
            return _ok(
                {
                    "found": found is not None,
                    "wizard": _wizard_dto(found) if found else None,
                    "node": (
                        {
                            "color": node_info[1],
                            "parent_id": node_info[2],
                            "left_id": node_info[3],
                            "right_id": node_info[4],
                            "depth": node_info[5],
                        }
                        if node_info
                        else None
                    ),
                    "visited_ids": path,
                    "comparisons": len(path),
                    "elapsed_us": elapsed_us,
                }
            )
        except (ValueError, TypeError):
            return _err("لطفاً یک شناسه عددی صحیح وارد کنید.")

    def get_traversal(self, mode: str) -> dict[str, Any]:
        t0 = time.perf_counter()
        if mode == "inorder":
            wizards = self._academy.inorder_wizards()
        elif mode == "preorder":
            wizards = self._academy.preorder_wizards()
        elif mode == "postorder":
            wizards = self._academy.postorder_wizards()
        else:
            return _err("نوع پیمایش نامعتبر است.")
        elapsed_us = round((time.perf_counter() - t0) * 1_000_000, 1)

        items: list[dict[str, Any]] = []
        for idx, w in enumerate(wizards[:400], start=1):
            info = self._academy.tree.find_node_info(w.wizard_id)
            items.append(
                {
                    "order": idx,
                    "wizard_id": w.wizard_id,
                    "name": w.name,
                    "house": w.house,
                    "power_level": w.power_level,
                    "color": info[1] if info else "BLACK",
                }
            )
        return _ok(
            {
                "mode": mode,
                "total": len(wizards),
                "elapsed_us": elapsed_us,
                "items": items,
                "sequence_ids": [w.wizard_id for w in wizards[:120]],
            }
        )

    def range_search_trace(self, low_id: int, high_id: int) -> dict[str, Any]:
        try:
            low = int(low_id)
            high = int(high_id)
            t0 = time.perf_counter()
            matches, visited, pruned = self._academy.tree.range_search_trace(low, high)
            elapsed_us = round((time.perf_counter() - t0) * 1_000_000, 1)
            return _ok(
                {
                    "low_id": low,
                    "high_id": high,
                    "total": len(matches),
                    "elapsed_us": elapsed_us,
                    "matches": [_wizard_dto(w) for w in matches[:400]],
                    "match_ids": [w.wizard_id for w in matches],
                    "visited_ids": visited,
                    "pruned_ids": pruned,
                }
            )
        except ValueError:
            return _err("کران پایین باید کوچک‌تر یا مساوی کران بالا باشد.")
        except TypeError:
            return _err("لطفاً بازه عددی معتبر وارد کنید.")

    # ------------------------------------------------------------------
    # Rankings & Filtering
    # ------------------------------------------------------------------
    def get_rankings(self, mode: str, value: str = "") -> dict[str, Any]:
        t0 = time.perf_counter()
        if mode == "top10":
            wizards = self._academy.top_strongest(10)
            algo = "CustomMaxHeap — O(n + k log n)"
        elif mode == "power_desc":
            wizards = self._academy.sort_by_power(descending=True)
            algo = "Merge Sort (دستی و پایدار) — O(n log n)"
        elif mode == "power_asc":
            wizards = self._academy.sort_by_power(descending=False)
            algo = "Merge Sort (دستی و پایدار) — O(n log n)"
        elif mode == "house":
            wizards = self._academy.filter_by_house(value)
            algo = "پیمایش درون‌ترتیبی + فیلتر گروه"
        elif mode == "magic":
            wizards = self._academy.filter_by_magic_type(value)
            algo = "پیمایش درون‌ترتیبی + فیلتر تخصص"
        elif mode == "wins":
            wizards = self._academy.rank_by_wins()
            algo = "Merge Sort بر اساس تعداد برد"
        else:
            return _err("نوع رتبه‌بندی نامعتبر است.")
        elapsed_us = round((time.perf_counter() - t0) * 1_000_000, 1)

        return _ok(
            {
                "mode": mode,
                "algorithm": algo,
                "total": len(wizards),
                "elapsed_us": elapsed_us,
                "wizards": [_wizard_dto(w) for w in wizards[:400]],
            }
        )

    # ------------------------------------------------------------------
    # Tournament Arena
    # ------------------------------------------------------------------
    def run_duel(self, id1: int, id2: int) -> dict[str, Any]:
        try:
            rec = self._academy.run_tournament_match(int(id1), int(id2))
            return _ok({"match": _match_dto(rec), "state": self._build_state_payload()})
        except WizardNotFoundError as exc:
            return _err(f"جادوگر یافت نشد: {exc}")
        except ValueError:
            return _err("برای برگزاری مسابقه باید دو جادوگر متفاوت انتخاب شوند.")

    # ------------------------------------------------------------------
    # Bulk Generation & Benchmarks
    # ------------------------------------------------------------------
    def generate_bulk(
        self, count: int, replace: bool = False, sequential: bool = False
    ) -> dict[str, Any]:
        try:
            n = int(count)
            if n <= 0 or n > 20000:
                return _err("تعداد تولید باید بین ۱ تا ۲۰٬۰۰۰ باشد.")
            tree = self._academy.tree
            prev_rec = tree.record_steps
            tree.record_steps = False

            if replace:
                self._academy.clear()
                start_id = 1001
            else:
                max_w = self._academy.max_wizard()
                start_id = (max_w.wizard_id + 1) if max_w else 1001

            wizards = generate_wizards(
                n,
                start_id=start_id,
                seed=42 + n + (7 if sequential else 0),
                sequential_ids=bool(sequential),
                persian=True,
            )
            t0 = time.perf_counter()
            for w in wizards:
                self._academy.add_wizard(w)
            elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
            tree.record_steps = prev_rec

            return _ok(
                {
                    "generated": n,
                    "elapsed_ms": elapsed_ms,
                    "state": self._build_state_payload(),
                }
            )
        except Exception as exc:
            return _err(str(exc))

    def run_benchmarks(self, mode: str = "both") -> dict[str, Any]:
        sizes = (100, 1000, 5000, 10000)
        modes = (
            [False, True]
            if mode == "both"
            else ([True] if mode == "sequential" else [False])
        )
        rows: list[dict[str, Any]] = []

        for sequential in modes:
            for size in sizes:
                wizards = generate_wizards(
                    size,
                    start_id=1,
                    seed=2026 + size,
                    sequential_ids=sequential,
                    persian=False,
                )
                search_ids = fisher_yates_shuffle(
                    [w.wizard_id for w in wizards],
                    random.Random(77 + size),
                )
                delete_ids = fisher_yates_shuffle(
                    [w.wizard_id for w in wizards],
                    random.Random(155 + size),
                )

                gc.collect()
                tree = RedBlackTree()

                t0 = time.perf_counter()
                for w in wizards:
                    tree.insert(w)
                insert_ms = (time.perf_counter() - t0) * 1000.0

                valid, _ = tree.verify_invariants()
                height = tree.height()
                bh = tree.black_height()
                leaves = tree.count_leaves()
                lrot = tree.left_rotations
                rrot = tree.right_rotations
                recolors = tree.recolors

                t0 = time.perf_counter()
                for wid in search_ids:
                    tree.search(wid)
                search_ms = (time.perf_counter() - t0) * 1000.0

                repeats = 3
                t0 = time.perf_counter()
                for _ in range(repeats):
                    tree.inorder()
                inorder_ms = ((time.perf_counter() - t0) * 1000.0) / repeats

                t0 = time.perf_counter()
                for _ in range(repeats):
                    tree.preorder()
                preorder_ms = ((time.perf_counter() - t0) * 1000.0) / repeats

                t0 = time.perf_counter()
                for _ in range(repeats):
                    tree.postorder()
                postorder_ms = ((time.perf_counter() - t0) * 1000.0) / repeats

                t0 = time.perf_counter()
                for wid in delete_ids:
                    tree.delete(wid)
                delete_ms = (time.perf_counter() - t0) * 1000.0

                rows.append(
                    {
                        "mode": "sequential" if sequential else "random",
                        "size": size,
                        "height": height,
                        "ideal_log2": round(math.log2(size + 1), 2),
                        "rb_upper_bound": round(2.0 * math.log2(size + 1), 2),
                        "black_height": bh,
                        "leaves": leaves,
                        "left_rotations": lrot,
                        "right_rotations": rrot,
                        "recolors": recolors,
                        "invariant_pass": valid,
                        "insert_ms": round(insert_ms, 2),
                        "search_ms": round(search_ms, 2),
                        "delete_ms": round(delete_ms, 2),
                        "inorder_ms": round(inorder_ms, 2),
                        "preorder_ms": round(preorder_ms, 2),
                        "postorder_ms": round(postorder_ms, 2),
                        "insert_us": round((insert_ms * 1000.0) / size, 2),
                        "search_us": round((search_ms * 1000.0) / size, 2),
                        "delete_us": round((delete_ms * 1000.0) / size, 2),
                    }
                )

        return _ok({"rows": rows})

    # ------------------------------------------------------------------
    # JSON Persistence (Native File Dialogs)
    # ------------------------------------------------------------------
    def save_json_dialog(self) -> dict[str, Any]:
        if self._window is None:
            saved = save_academy_json(self._academy, DEFAULT_SAMPLE_FA_PATH)
            return _ok({"path": str(saved)})
        try:
            import webview  # type: ignore[import-not-found]

            result = self._window.create_file_dialog(
                webview.SAVE_DIALOG,
                directory=str(DEFAULT_SAMPLE_FA_PATH.parent),
                save_filename="wizard_academy_backup.json",
                file_types=("JSON Files (*.json)",),
            )
            if not result:
                return _ok({"cancelled": True})
            target = result[0] if isinstance(result, (list, tuple)) else str(result)
            if not str(target).lower().endswith(".json"):
                target = f"{target}.json"
            saved = save_academy_json(self._academy, target)
            return _ok({"cancelled": False, "path": str(saved)})
        except Exception as exc:
            return _err(f"ذخیره فایل ناموفق بود: {exc}")

    def load_json_dialog(self) -> dict[str, Any]:
        if self._window is None:
            return _err("پنجره دسکتاپ آماده نیست.")
        try:
            import webview  # type: ignore[import-not-found]

            result = self._window.create_file_dialog(
                webview.OPEN_DIALOG,
                directory=str(DEFAULT_SAMPLE_FA_PATH.parent),
                file_types=("JSON Files (*.json)",),
            )
            if not result:
                return _ok({"cancelled": True})
            source = result[0] if isinstance(result, (list, tuple)) else str(result)
            prev_rec = self._academy.tree.record_steps
            self._academy.tree.record_steps = False
            load_academy_json(source, self._academy)
            self._academy.tree.record_steps = prev_rec
            return _ok(
                {
                    "cancelled": False,
                    "path": str(source),
                    "state": self._build_state_payload(),
                }
            )
        except Exception as exc:
            return _err(f"بارگذاری فایل ناموفق بود: {exc}")
