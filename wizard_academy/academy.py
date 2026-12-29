"""High-level Wizard Academy service strictly backed by RedBlackTree.

No dict or set is used for wizard indexing, lookup, filtering, or ranking.
All lookups go through ``self.tree.search(wizard_id)``, all sorting uses
``merge_sort``, and top-k strongest uses ``CustomMaxHeap``.
"""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from .algorithms import find_max_by, find_min_by, merge_sort, top_k_items
from .models import (
    MatchRecord,
    Wizard,
    WizardNotFoundError,
    validate_wizard_fields,
)
from .rb_tree import RedBlackTree

_DRAW_EPSILON = 1e-9


def _compare_by_power_desc(a: Wizard, b: Wizard) -> int:
    if a.power_level != b.power_level:
        return -1 if a.power_level > b.power_level else 1
    if a.experience != b.experience:
        return -1 if a.experience > b.experience else 1
    if a.wizard_id != b.wizard_id:
        return -1 if a.wizard_id < b.wizard_id else 1
    return 0


def _compare_by_power_asc(a: Wizard, b: Wizard) -> int:
    if a.power_level != b.power_level:
        return -1 if a.power_level < b.power_level else 1
    if a.experience != b.experience:
        return -1 if a.experience < b.experience else 1
    if a.wizard_id != b.wizard_id:
        return -1 if a.wizard_id < b.wizard_id else 1
    return 0


def _compare_by_wins_desc(a: Wizard, b: Wizard) -> int:
    if a.wins != b.wins:
        return -1 if a.wins > b.wins else 1
    if a.losses != b.losses:
        return -1 if a.losses < b.losses else 1
    if a.draws != b.draws:
        return -1 if a.draws > b.draws else 1
    if a.power_level != b.power_level:
        return -1 if a.power_level > b.power_level else 1
    if a.wizard_id != b.wizard_id:
        return -1 if a.wizard_id < b.wizard_id else 1
    return 0


class WizardAcademy:
    """Facade coordinating wizard management, rankings, and tournaments."""

    def __init__(self) -> None:
        self.tree: RedBlackTree = RedBlackTree()
        self.match_history: list[MatchRecord] = []

    # ------------------------------------------------------------------
    # Part 1: Wizard Management
    # ------------------------------------------------------------------
    def add_wizard(self, wizard: Wizard) -> None:
        """Insert a new wizard into the academy tree (rejects duplicate IDs)."""
        self.tree.insert(wizard)

    def create_and_add_wizard(
        self,
        wizard_id: int,
        name: str,
        age: int,
        house: str,
        magic_type: str,
        power_level: int,
        experience: int,
        rank: str,
        spells: list[str],
    ) -> Wizard:
        """Construct, validate, and insert a new wizard."""
        wizard = Wizard(
            wizard_id=wizard_id,
            name=name,
            age=age,
            house=house,
            magic_type=magic_type,
            power_level=power_level,
            experience=experience,
            rank=rank,
            spells=spells,
        )
        self.tree.insert(wizard)
        return wizard

    def delete_wizard(self, wizard_id: int) -> Wizard:
        """Remove a wizard by ID; raises WizardNotFoundError if absent."""
        removed = self.tree.delete(wizard_id)
        if removed is None:
            raise WizardNotFoundError(f"No wizard found with ID {wizard_id}.")
        return removed

    def search_wizard(self, wizard_id: int) -> Optional[Wizard]:
        """Look up a wizard by ID in the Red-Black Tree."""
        return self.tree.search(wizard_id)

    def edit_wizard(
        self,
        wizard_id: int,
        *,
        name: Optional[str] = None,
        age: Optional[int] = None,
        house: Optional[str] = None,
        magic_type: Optional[str] = None,
        power_level: Optional[int] = None,
        experience: Optional[int] = None,
        rank: Optional[str] = None,
        spells: Optional[list[str]] = None,
    ) -> Wizard:
        """Update editable attributes of an existing wizard without changing ID."""
        wizard = self.tree.search(wizard_id)
        if wizard is None:
            raise WizardNotFoundError(f"No wizard found with ID {wizard_id}.")

        new_name = wizard.name if name is None else name
        new_age = wizard.age if age is None else age
        new_house = wizard.house if house is None else house
        new_magic = wizard.magic_type if magic_type is None else magic_type
        new_power = wizard.power_level if power_level is None else power_level
        new_exp = wizard.experience if experience is None else experience
        new_rank = wizard.rank if rank is None else rank
        new_spells = wizard.spells if spells is None else spells

        (
            _,
            valid_name,
            valid_age,
            valid_house,
            valid_magic,
            valid_power,
            valid_exp,
            valid_rank,
            valid_spells,
        ) = validate_wizard_fields(
            wizard.wizard_id,
            new_name,
            new_age,
            new_house,
            new_magic,
            new_power,
            new_exp,
            new_rank,
            new_spells,
        )

        wizard.name = valid_name
        wizard.age = valid_age
        wizard.house = valid_house
        wizard.magic_type = valid_magic
        wizard.power_level = valid_power
        wizard.experience = valid_exp
        wizard.rank = valid_rank
        wizard.spells = valid_spells
        return wizard

    def total_wizards(self) -> int:
        """Return total number of registered wizards (via tree node count)."""
        return self.tree.count_nodes()

    def clear(self) -> None:
        """Clear all wizards and match history."""
        self.tree.clear()
        self.match_history.clear()

    # ------------------------------------------------------------------
    # Part 2 & 3: Tree Metrics & Traversals
    # ------------------------------------------------------------------
    def min_wizard(self) -> Optional[Wizard]:
        return self.tree.minimum()

    def max_wizard(self) -> Optional[Wizard]:
        return self.tree.maximum()

    def tree_height(self) -> int:
        return self.tree.height()

    def tree_edge_height(self) -> int:
        return self.tree.edge_height()

    def tree_black_height(self) -> int:
        return self.tree.black_height()

    def count_leaves(self) -> int:
        return self.tree.count_leaves()

    def inorder_wizards(self) -> list[Wizard]:
        return self.tree.inorder()

    def preorder_wizards(self) -> list[Wizard]:
        return self.tree.preorder()

    def postorder_wizards(self) -> list[Wizard]:
        return self.tree.postorder()

    def verify_tree(self) -> tuple[bool, str]:
        return self.tree.verify_invariants()

    # ------------------------------------------------------------------
    # Part 4: Range Search
    # ------------------------------------------------------------------
    def range_search(self, low_id: int, high_id: int) -> list[Wizard]:
        return self.tree.range_search(low_id, high_id)

    # ------------------------------------------------------------------
    # Part 5: Ranking & Filtering (no sort/sorted/heapq/dict/set)
    # ------------------------------------------------------------------
    def strongest_wizard(self) -> Optional[Wizard]:
        wizards = self.tree.inorder()
        return find_max_by(wizards, key=lambda w: w.power_level)

    def weakest_wizard(self) -> Optional[Wizard]:
        wizards = self.tree.inorder()
        return find_min_by(wizards, key=lambda w: w.power_level)

    def top_strongest(self, k: int = 10) -> list[Wizard]:
        """Return top k strongest wizards using CustomMaxHeap (O(n + k log n))."""
        wizards = self.tree.inorder()
        return top_k_items(wizards, k=k, key=lambda w: w.power_level)

    def sort_by_power(self, descending: bool = True) -> list[Wizard]:
        """Return all wizards sorted by power level using custom Merge Sort."""
        wizards = self.tree.inorder()
        comparator = _compare_by_power_desc if descending else _compare_by_power_asc
        return merge_sort(wizards, compare=comparator)

    def filter_by_house(self, house: str) -> list[Wizard]:
        """Return wizards belonging to a house (case-insensitive), sorted by ID."""
        target = house.strip().lower()
        if not target:
            return []
        result: list[Wizard] = []
        for wizard in self.tree.inorder():
            if wizard.house.lower() == target:
                result.append(wizard)
        return result

    def filter_by_magic_type(self, magic_type: str) -> list[Wizard]:
        """Return wizards with a given magic specialization (case-insensitive)."""
        target = magic_type.strip().lower()
        if not target:
            return []
        result: list[Wizard] = []
        for wizard in self.tree.inorder():
            if wizard.magic_type.lower() == target:
                result.append(wizard)
        return result

    def distinct_houses(self) -> list[str]:
        """Return sorted distinct house names without using set or sorted."""
        houses: list[str] = []
        for wizard in self.tree.inorder():
            if not any(existing.lower() == wizard.house.lower() for existing in houses):
                houses.append(wizard.house)
        return merge_sort(houses, key=lambda h: h.lower())

    def distinct_magic_types(self) -> list[str]:
        """Return sorted distinct magic types without using set or sorted."""
        types: list[str] = []
        for wizard in self.tree.inorder():
            if not any(existing.lower() == wizard.magic_type.lower() for existing in types):
                types.append(wizard.magic_type)
        return merge_sort(types, key=lambda m: m.lower())

    def house_counts(self) -> list[tuple[str, int]]:
        """Return (house, count) pairs using only lists (no dict)."""
        labels: list[str] = []
        counts: list[int] = []
        for wizard in self.tree.inorder():
            found_idx = -1
            for i, label in enumerate(labels):
                if label.lower() == wizard.house.lower():
                    found_idx = i
                    break
            if found_idx == -1:
                labels.append(wizard.house)
                counts.append(1)
            else:
                counts[found_idx] += 1

        pairs: list[tuple[str, int]] = []
        for i in range(len(labels)):
            pairs.append((labels[i], counts[i]))
        return merge_sort(pairs, key=lambda p: p[0].lower())

    # ------------------------------------------------------------------
    # Part 6: Wizard Tournament
    # ------------------------------------------------------------------
    def run_tournament_match(self, wizard1_id: int, wizard2_id: int) -> MatchRecord:
        """Hold a tournament duel between two distinct wizards.

        Score = 0.7 * Power Level + 0.3 * Experience Level
        Experience Level = min(experience / 100.0, 100.0)
        """
        if wizard1_id == wizard2_id:
            raise ValueError("Please select two different wizards for a match.")

        w1 = self.tree.search(wizard1_id)
        if w1 is None:
            raise WizardNotFoundError(f"Wizard with ID {wizard1_id} was not found.")
        w2 = self.tree.search(wizard2_id)
        if w2 is None:
            raise WizardNotFoundError(f"Wizard with ID {wizard2_id} was not found.")

        exp1 = w1.experience_level
        exp2 = w2.experience_level
        score1 = 0.7 * w1.power_level + 0.3 * exp1
        score2 = 0.7 * w2.power_level + 0.3 * exp2

        if abs(score1 - score2) < _DRAW_EPSILON:
            winner_id: Optional[int] = None
            winner_name: Optional[str] = None
            w1.draws += 1
            w2.draws += 1
        elif score1 > score2:
            winner_id = w1.wizard_id
            winner_name = w1.name
            w1.wins += 1
            w2.losses += 1
        else:
            winner_id = w2.wizard_id
            winner_name = w2.name
            w2.wins += 1
            w1.losses += 1

        record = MatchRecord(
            match_number=len(self.match_history) + 1,
            timestamp=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            wizard1_id=w1.wizard_id,
            wizard1_name=w1.name,
            wizard1_power=w1.power_level,
            wizard1_exp_level=exp1,
            wizard1_score=score1,
            wizard2_id=w2.wizard_id,
            wizard2_name=w2.name,
            wizard2_power=w2.power_level,
            wizard2_exp_level=exp2,
            wizard2_score=score2,
            winner_id=winner_id,
            winner_name=winner_name,
        )
        self.match_history.append(record)
        return record

    def rank_by_wins(self) -> list[Wizard]:
        """Rank all wizards by tournament wins using custom Merge Sort."""
        wizards = self.tree.inorder()
        return merge_sort(wizards, compare=_compare_by_wins_desc)

    def get_match_history(self) -> list[MatchRecord]:
        return list(self.match_history)
