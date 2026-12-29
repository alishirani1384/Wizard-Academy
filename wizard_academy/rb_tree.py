"""From-scratch Red-Black Tree implementation keyed by Wizard ID.

Red-Black Tree Invariants (CLRS Chapter 13):
1. Every node is either RED or BLACK.
2. The root is BLACK.
3. Every NIL leaf sentinel is BLACK.
4. If a node is RED, both of its children are BLACK (no consecutive red nodes).
5. Every path from any node down to a descendant NIL sentinel contains the same
   number of BLACK nodes (equal black-height).

Includes an optional step-by-step snapshot recorder (disabled by default for
zero benchmark overhead) so the desktop UI can smoothly animate real rotations,
recolors, insertions, and deletions.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

from .models import DuplicateWizardError, Wizard

RED = "RED"
BLACK = "BLACK"


@dataclass(frozen=True)
class SnapshotNode:
    """Immutable node representation captured for visual replay."""

    wizard_id: int
    name: str
    color: str
    left_id: Optional[int]
    right_id: Optional[int]
    parent_id: Optional[int]
    house: str
    power_level: int


@dataclass(frozen=True)
class TreeStepSnapshot:
    """Single step captured during an insert or delete operation."""

    step_index: int
    action: str
    title_fa: str
    detail_fa: str
    focus_ids: tuple[int, ...]
    root_id: Optional[int]
    nodes: tuple[SnapshotNode, ...]


class RBNode:
    """Single node of the Red-Black Tree."""

    __slots__ = ("wizard", "color", "left", "right", "parent")

    def __init__(
        self,
        wizard: Optional[Wizard],
        color: str = RED,
        left: Optional[RBNode] = None,
        right: Optional[RBNode] = None,
        parent: Optional[RBNode] = None,
    ) -> None:
        self.wizard = wizard
        self.color = color
        self.left: RBNode = left  # type: ignore[assignment]
        self.right: RBNode = right  # type: ignore[assignment]
        self.parent: RBNode = parent  # type: ignore[assignment]

    @property
    def key(self) -> int:
        if self.wizard is None:
            raise ValueError("Sentinel NIL node does not have a wizard key.")
        return self.wizard.wizard_id


class RedBlackTree:
    """Self-balancing Red-Black Tree storing Wizard records keyed by wizard_id."""

    def __init__(self) -> None:
        # Shared BLACK sentinel representing all empty child pointers.
        self.NIL: RBNode = RBNode(wizard=None, color=BLACK)
        self.NIL.left = self.NIL
        self.NIL.right = self.NIL
        self.NIL.parent = self.NIL
        self.root: RBNode = self.NIL
        self._size: int = 0

        # Diagnostic counters useful for demos, defense, and analysis.
        self.left_rotations: int = 0
        self.right_rotations: int = 0
        self.recolors: int = 0
        self.last_delete_case: Optional[str] = None

        # Optional replay recorder (off by default for maximum benchmark speed).
        self.record_steps: bool = False
        self.recorded_steps: list[TreeStepSnapshot] = []
        self._max_recorded_nodes: int = 80

    def __len__(self) -> int:
        return self._size

    def is_empty(self) -> bool:
        return self.root is self.NIL

    def clear(self) -> None:
        """Remove all nodes from the tree."""
        self.root = self.NIL
        self.NIL.parent = self.NIL
        self._size = 0
        self.reset_stats()
        self.recorded_steps.clear()

    def reset_stats(self) -> None:
        """Reset rotation, recolor, and deletion-case diagnostics."""
        self.left_rotations = 0
        self.right_rotations = 0
        self.recolors = 0
        self.last_delete_case = None

    def _node_id(self, node: RBNode) -> Optional[int]:
        if node is self.NIL or node.wizard is None:
            return None
        return node.wizard.wizard_id

    def _capture_step(
        self,
        action: str,
        title_fa: str,
        detail_fa: str,
        focus_ids: tuple[int, ...] = (),
    ) -> None:
        if not self.record_steps or self._size > self._max_recorded_nodes:
            return

        nodes: list[SnapshotNode] = []

        def _collect(node: RBNode) -> None:
            if node is self.NIL or node.wizard is None:
                return
            w = node.wizard
            nodes.append(
                SnapshotNode(
                    wizard_id=w.wizard_id,
                    name=w.name,
                    color=node.color,
                    left_id=self._node_id(node.left),
                    right_id=self._node_id(node.right),
                    parent_id=self._node_id(node.parent),
                    house=w.house,
                    power_level=w.power_level,
                )
            )
            _collect(node.left)
            _collect(node.right)

        _collect(self.root)
        self.recorded_steps.append(
            TreeStepSnapshot(
                step_index=len(self.recorded_steps),
                action=action,
                title_fa=title_fa,
                detail_fa=detail_fa,
                focus_ids=focus_ids,
                root_id=self._node_id(self.root),
                nodes=tuple(nodes),
            )
        )

    def snapshot_nodes(self) -> tuple[Optional[int], list[SnapshotNode]]:
        """Return current (root_id, nodes) snapshot for UI rendering."""
        nodes: list[SnapshotNode] = []

        def _collect(node: RBNode) -> None:
            if node is self.NIL or node.wizard is None:
                return
            w = node.wizard
            nodes.append(
                SnapshotNode(
                    wizard_id=w.wizard_id,
                    name=w.name,
                    color=node.color,
                    left_id=self._node_id(node.left),
                    right_id=self._node_id(node.right),
                    parent_id=self._node_id(node.parent),
                    house=w.house,
                    power_level=w.power_level,
                )
            )
            _collect(node.left)
            _collect(node.right)

        _collect(self.root)
        return self._node_id(self.root), nodes

    def _set_color(self, node: RBNode, color: str) -> None:
        if node.color != color:
            node.color = color
            self.recolors += 1

    # ------------------------------------------------------------------
    # Rotations
    # ------------------------------------------------------------------
    def _left_rotate(self, x: RBNode) -> None:
        """Rotate subtree rooted at x to the left, promoting x.right (y)."""
        y = x.right
        if y is self.NIL:
            return

        x.right = y.left
        if y.left is not self.NIL:
            y.left.parent = x

        y.parent = x.parent
        if x.parent is self.NIL:
            self.root = y
        elif x is x.parent.left:
            x.parent.left = y
        else:
            x.parent.right = y

        y.left = x
        x.parent = y
        self.left_rotations += 1

    def _right_rotate(self, y: RBNode) -> None:
        """Rotate subtree rooted at y to the right, promoting y.left (x)."""
        x = y.left
        if x is self.NIL:
            return

        y.left = x.right
        if x.right is not self.NIL:
            x.right.parent = y

        x.parent = y.parent
        if y.parent is self.NIL:
            self.root = x
        elif y is y.parent.right:
            y.parent.right = x
        else:
            y.parent.left = x

        x.right = y
        y.parent = x
        self.right_rotations += 1

    # ------------------------------------------------------------------
    # Core BST/RBT Operations: Insert, Search, Delete
    # ------------------------------------------------------------------
    def insert(self, wizard: Wizard) -> None:
        """Insert a wizard into the tree, rejecting duplicate IDs."""
        if self.record_steps:
            self.recorded_steps.clear()

        key = wizard.wizard_id
        parent = self.NIL
        current = self.root

        while current is not self.NIL:
            parent = current
            if key == current.wizard.wizard_id:  # type: ignore[union-attr]
                raise DuplicateWizardError(
                    f"Wizard with ID {key} already exists in the academy."
                )
            elif key < current.wizard.wizard_id:  # type: ignore[union-attr]
                current = current.left
            else:
                current = current.right

        new_node = RBNode(
            wizard=wizard,
            color=RED,
            left=self.NIL,
            right=self.NIL,
            parent=parent,
        )

        if parent is self.NIL:
            self.root = new_node
        elif key < parent.wizard.wizard_id:  # type: ignore[union-attr]
            parent.left = new_node
        else:
            parent.right = new_node

        self._size += 1
        self._capture_step(
            "insert_attach",
            f"درج اولیه گره قرمز #{key}",
            (
                f"جادوگر {wizard.name} به‌عنوان ریشه جدید درج شد."
                if parent is self.NIL
                else f"جادوگر {wizard.name} با رنگ قرمز زیر گره #{parent.wizard.wizard_id} قرار گرفت."  # type: ignore[union-attr]
            ),
            (key,),
        )
        self._insert_fixup(new_node)

    def _insert_fixup(self, z: RBNode) -> None:
        """Restore Red-Black invariants after inserting RED node z."""
        while z.parent.color == RED:
            if z.parent is z.parent.parent.left:
                uncle = z.parent.parent.right
                if uncle.color == RED:
                    # Case 1: Uncle is RED -> recolor parent, uncle, grandparent.
                    p_id = z.parent.wizard.wizard_id  # type: ignore[union-attr]
                    u_id = uncle.wizard.wizard_id  # type: ignore[union-attr]
                    g_id = z.parent.parent.wizard.wizard_id  # type: ignore[union-attr]
                    self._set_color(z.parent, BLACK)
                    self._set_color(uncle, BLACK)
                    self._set_color(z.parent.parent, RED)
                    self._capture_step(
                        "recolor",
                        "حالت ۱: تغییر رنگ (عمو قرمز)",
                        f"والد #{p_id} و عمو #{u_id} سیاه شدند و پدربزرگ #{g_id} قرمز شد.",
                        (p_id, u_id, g_id),
                    )
                    z = z.parent.parent
                else:
                    if z is z.parent.right:
                        # Case 2: Triangle -> left-rotate parent to form a line.
                        z = z.parent
                        rot_id = z.wizard.wizard_id  # type: ignore[union-attr]
                        self._left_rotate(z)
                        self._capture_step(
                            "rotate_left",
                            f"حالت ۲: چرخش چپ حول #{rot_id}",
                            "پیکربندی مثلثی به مسیر خطی تبدیل شد تا آماده چرخش پدربزرگ شود.",
                            (rot_id,),
                        )
                    # Case 3: Line -> recolor and right-rotate grandparent.
                    p_id = z.parent.wizard.wizard_id  # type: ignore[union-attr]
                    g_id = z.parent.parent.wizard.wizard_id  # type: ignore[union-attr]
                    self._set_color(z.parent, BLACK)
                    self._set_color(z.parent.parent, RED)
                    self._right_rotate(z.parent.parent)
                    self._capture_step(
                        "rotate_right",
                        f"حالت ۳: تغییر رنگ و چرخش راست حول #{g_id}",
                        f"والد #{p_id} سیاه و پدربزرگ #{g_id} قرمز شد، سپس چرخش راست انجام گردید.",
                        (p_id, g_id),
                    )
            else:
                uncle = z.parent.parent.left
                if uncle.color == RED:
                    # Mirror Case 1
                    p_id = z.parent.wizard.wizard_id  # type: ignore[union-attr]
                    u_id = uncle.wizard.wizard_id  # type: ignore[union-attr]
                    g_id = z.parent.parent.wizard.wizard_id  # type: ignore[union-attr]
                    self._set_color(z.parent, BLACK)
                    self._set_color(uncle, BLACK)
                    self._set_color(z.parent.parent, RED)
                    self._capture_step(
                        "recolor",
                        "حالت ۱ (متقارن): تغییر رنگ (عمو قرمز)",
                        f"والد #{p_id} و عمو #{u_id} سیاه شدند و پدربزرگ #{g_id} قرمز شد.",
                        (p_id, u_id, g_id),
                    )
                    z = z.parent.parent
                else:
                    if z is z.parent.left:
                        # Mirror Case 2
                        z = z.parent
                        rot_id = z.wizard.wizard_id  # type: ignore[union-attr]
                        self._right_rotate(z)
                        self._capture_step(
                            "rotate_right",
                            f"حالت ۲ (متقارن): چرخش راست حول #{rot_id}",
                            "پیکربندی مثلثی به مسیر خطی تبدیل شد تا آماده چرخش پدربزرگ شود.",
                            (rot_id,),
                        )
                    # Mirror Case 3
                    p_id = z.parent.wizard.wizard_id  # type: ignore[union-attr]
                    g_id = z.parent.parent.wizard.wizard_id  # type: ignore[union-attr]
                    self._set_color(z.parent, BLACK)
                    self._set_color(z.parent.parent, RED)
                    self._left_rotate(z.parent.parent)
                    self._capture_step(
                        "rotate_left",
                        f"حالت ۳ (متقارن): تغییر رنگ و چرخش چپ حول #{g_id}",
                        f"والد #{p_id} سیاه و پدربزرگ #{g_id} قرمز شد، سپس چرخش چپ انجام گردید.",
                        (p_id, g_id),
                    )

        root_was_red = self.root.color == RED
        self._set_color(self.root, BLACK)
        if root_was_red and self.root is not self.NIL:
            r_id = self.root.wizard.wizard_id  # type: ignore[union-attr]
            self._capture_step(
                "root_black",
                "سیاه کردن ریشه درخت",
                f"طبق قانون دوم درخت قرمز-سیاه، ریشه #{r_id} همیشه باید سیاه باشد.",
                (r_id,),
            )

    def _find_node(self, wizard_id: int) -> RBNode:
        """Locate the RBNode matching wizard_id, or self.NIL if absent."""
        current = self.root
        while current is not self.NIL:
            cur_id = current.wizard.wizard_id  # type: ignore[union-attr]
            if wizard_id == cur_id:
                return current
            elif wizard_id < cur_id:
                current = current.left
            else:
                current = current.right
        return self.NIL

    def search(self, wizard_id: int) -> Optional[Wizard]:
        """Search for a wizard by ID in O(log n) time."""
        node = self._find_node(wizard_id)
        return None if node is self.NIL else node.wizard

    def search_path(self, wizard_id: int) -> tuple[Optional[Wizard], list[int]]:
        """Search for wizard_id and return (wizard_or_None, visited_ids_from_root)."""
        visited: list[int] = []
        current = self.root
        while current is not self.NIL:
            cur_id = current.wizard.wizard_id  # type: ignore[union-attr]
            visited.append(cur_id)
            if wizard_id == cur_id:
                return current.wizard, visited
            elif wizard_id < cur_id:
                current = current.left
            else:
                current = current.right
        return None, visited

    def find_node_info(
        self, wizard_id: int
    ) -> Optional[tuple[Wizard, str, Optional[int], Optional[int], Optional[int], int]]:
        """Return (wizard, color, parent_id, left_id, right_id, depth) or None."""
        depth = 0
        current = self.root
        while current is not self.NIL:
            cur_id = current.wizard.wizard_id  # type: ignore[union-attr]
            if wizard_id == cur_id:
                return (
                    current.wizard,  # type: ignore[return-value]
                    current.color,
                    self._node_id(current.parent),
                    self._node_id(current.left),
                    self._node_id(current.right),
                    depth,
                )
            current = current.left if wizard_id < cur_id else current.right
            depth += 1
        return None

    def predict_delete_case(
        self, wizard_id: int
    ) -> Optional[tuple[str, str, Optional[int]]]:
        """Preview (case_code, node_color, successor_id) before deleting wizard_id."""
        z = self._find_node(wizard_id)
        if z is self.NIL:
            return None
        if z.left is self.NIL and z.right is self.NIL:
            return "no_children", z.color, None
        if z.left is self.NIL:
            return "one_child_right", z.color, self._node_id(z.right)
        if z.right is self.NIL:
            return "one_child_left", z.color, self._node_id(z.left)
        succ = self._minimum_node(z.right)
        return "two_children", z.color, self._node_id(succ)

    def suggest_free_id(self, start_id: int = 1001) -> int:
        """Suggest the smallest free positive integer ID >= start_id."""
        max_w = self.maximum()
        candidate = (max_w.wizard_id + 1) if (max_w is not None and max_w.wizard_id >= start_id) else start_id
        while self.search(candidate) is not None:
            candidate += 1
        return candidate

    def _transplant(self, u: RBNode, v: RBNode) -> None:
        """Replace subtree rooted at u with subtree rooted at v."""
        if u.parent is self.NIL:
            self.root = v
        elif u is u.parent.left:
            u.parent.left = v
        else:
            u.parent.right = v
        v.parent = u.parent

    def _minimum_node(self, node: RBNode) -> RBNode:
        while node.left is not self.NIL:
            node = node.left
        return node

    def _maximum_node(self, node: RBNode) -> RBNode:
        while node.right is not self.NIL:
            node = node.right
        return node

    def delete(self, wizard_id: int) -> Optional[Wizard]:
        """Delete a wizard by ID, handling all 3 BST cases and RBT fixup.

        Returns the removed Wizard object if found, otherwise None.
        """
        if self.record_steps:
            self.recorded_steps.clear()

        z = self._find_node(wizard_id)
        if z is self.NIL:
            self.last_delete_case = None
            return None

        removed_wizard = z.wizard
        y = z
        y_original_color = y.color

        if z.left is self.NIL and z.right is self.NIL:
            # BST Deletion Case 1: Node has no children (leaf node).
            self.last_delete_case = "no_children"
            self._capture_step(
                "delete_locate",
                f"حالت ۱ حذف: گره برگ #{wizard_id}",
                f"گره #{wizard_id} بدون فرزند است و مستقیماً حذف می‌شود.",
                (wizard_id,),
            )
            x = self.NIL
            self._transplant(z, self.NIL)
        elif z.left is self.NIL:
            # BST Deletion Case 2a: Node has only a right child.
            self.last_delete_case = "one_child_right"
            child_id = z.right.wizard.wizard_id  # type: ignore[union-attr]
            self._capture_step(
                "delete_locate",
                f"حالت ۲ حذف: تک‌فرزند راست (#{wizard_id})",
                f"گره #{wizard_id} با تنها فرزند راستش (#{child_id}) جایگزین می‌شود.",
                (wizard_id, child_id),
            )
            x = z.right
            self._transplant(z, z.right)
        elif z.right is self.NIL:
            # BST Deletion Case 2b: Node has only a left child.
            self.last_delete_case = "one_child_left"
            child_id = z.left.wizard.wizard_id  # type: ignore[union-attr]
            self._capture_step(
                "delete_locate",
                f"حالت ۲ حذف: تک‌فرزند چپ (#{wizard_id})",
                f"گره #{wizard_id} با تنها فرزند چپش (#{child_id}) جایگزین می‌شود.",
                (wizard_id, child_id),
            )
            x = z.left
            self._transplant(z, z.left)
        else:
            # BST Deletion Case 3: Node has two children (replace with inorder successor).
            self.last_delete_case = "two_children"
            y = self._minimum_node(z.right)
            succ_id = y.wizard.wizard_id  # type: ignore[union-attr]
            self._capture_step(
                "delete_locate",
                f"حالت ۳ حذف: دو فرزند (#{wizard_id})",
                f"جانشین درون‌ترتیبی #{succ_id} پیدا شد و به جای #{wizard_id} منتقل می‌شود.",
                (wizard_id, succ_id),
            )
            y_original_color = y.color
            x = y.right
            if y.parent is z:
                x.parent = y
            else:
                self._transplant(y, y.right)
                y.right = z.right
                y.right.parent = y
            self._transplant(z, y)
            y.left = z.left
            y.left.parent = y
            if y.color != z.color:
                self._set_color(y, z.color)

        self._size -= 1

        focus_after = () if x is self.NIL else (x.wizard.wizard_id,)  # type: ignore[union-attr]
        self._capture_step(
            "delete_spliced",
            "حذف ساختاری BST انجام شد",
            (
                "گره حذف‌شده سیاه بود؛ اصلاح ارتفاع سیاه آغاز می‌شود."
                if y_original_color == BLACK
                else "گره حذف‌شده قرمز بود؛ نیازی به چرخش یا تغییر رنگ نیست."
            ),
            focus_after,
        )

        if y_original_color == BLACK:
            self._delete_fixup(x)

        # Keep sentinel parent clean after fixup.
        self.NIL.parent = self.NIL
        self._capture_step(
            "delete_done",
            "حذف و توازن مجدد کامل شد",
            f"گره #{wizard_id} حذف شد و تمام قوانین درخت قرمز-سیاه برقرار هستند.",
            (),
        )
        return removed_wizard

    def _delete_fixup(self, x: RBNode) -> None:
        """Restore Red-Black invariants after deleting a BLACK node."""
        while x is not self.root and x.color == BLACK:
            if x is x.parent.left:
                w = x.parent.right
                if w.color == RED:
                    # Case 1: Sibling w is RED.
                    p_id = x.parent.wizard.wizard_id  # type: ignore[union-attr]
                    w_id = w.wizard.wizard_id  # type: ignore[union-attr]
                    self._set_color(w, BLACK)
                    self._set_color(x.parent, RED)
                    self._left_rotate(x.parent)
                    self._capture_step(
                        "delete_fix_1",
                        f"اصلاح حذف — حالت ۱ (چرخش چپ حول #{p_id})",
                        f"خواهر/برادر #{w_id} قرمز بود؛ تغییر رنگ و چرخش چپ انجام شد.",
                        (p_id, w_id),
                    )
                    w = x.parent.right

                if w.left.color == BLACK and w.right.color == BLACK:
                    # Case 2: Sibling w and both its children are BLACK.
                    w_id = w.wizard.wizard_id  # type: ignore[union-attr]
                    self._set_color(w, RED)
                    self._capture_step(
                        "delete_fix_2",
                        f"اصلاح حذف — حالت ۲ (قرمز کردن #{w_id})",
                        f"هر دو فرزند #{w_id} سیاه بودند؛ گره #{w_id} قرمز شد و بررسی به والد رفت.",
                        (w_id,),
                    )
                    x = x.parent
                else:
                    if w.right.color == BLACK:
                        # Case 3: Sibling's far child is BLACK, near child is RED.
                        w_id = w.wizard.wizard_id  # type: ignore[union-attr]
                        self._set_color(w.left, BLACK)
                        self._set_color(w, RED)
                        self._right_rotate(w)
                        self._capture_step(
                            "delete_fix_3",
                            f"اصلاح حذف — حالت ۳ (چرخش راست حول #{w_id})",
                            "فرزند دورتر سیاه بود؛ با چرخش راست به حالت ۴ تبدیل شد.",
                            (w_id,),
                        )
                        w = x.parent.right
                    # Case 4: Sibling's far child is RED.
                    p_id = x.parent.wizard.wizard_id  # type: ignore[union-attr]
                    w_id = w.wizard.wizard_id  # type: ignore[union-attr]
                    self._set_color(w, x.parent.color)
                    self._set_color(x.parent, BLACK)
                    self._set_color(w.right, BLACK)
                    self._left_rotate(x.parent)
                    self._capture_step(
                        "delete_fix_4",
                        f"اصلاح حذف — حالت ۴ (چرخش چپ نهایی حول #{p_id})",
                        f"رنگ‌ها تنظیم شدند و با چرخش چپ حول #{p_id} توازن بازگردانده شد.",
                        (p_id, w_id),
                    )
                    x = self.root
            else:
                w = x.parent.left
                if w.color == RED:
                    # Mirror Case 1
                    p_id = x.parent.wizard.wizard_id  # type: ignore[union-attr]
                    w_id = w.wizard.wizard_id  # type: ignore[union-attr]
                    self._set_color(w, BLACK)
                    self._set_color(x.parent, RED)
                    self._right_rotate(x.parent)
                    self._capture_step(
                        "delete_fix_1",
                        f"اصلاح حذف — حالت ۱ متقارن (چرخش راست حول #{p_id})",
                        f"خواهر/برادر #{w_id} قرمز بود؛ تغییر رنگ و چرخش راست انجام شد.",
                        (p_id, w_id),
                    )
                    w = x.parent.left

                if w.right.color == BLACK and w.left.color == BLACK:
                    # Mirror Case 2
                    w_id = w.wizard.wizard_id  # type: ignore[union-attr]
                    self._set_color(w, RED)
                    self._capture_step(
                        "delete_fix_2",
                        f"اصلاح حذف — حالت ۲ متقارن (قرمز کردن #{w_id})",
                        f"هر دو فرزند #{w_id} سیاه بودند؛ گره #{w_id} قرمز شد و بررسی به والد رفت.",
                        (w_id,),
                    )
                    x = x.parent
                else:
                    if w.left.color == BLACK:
                        # Mirror Case 3
                        w_id = w.wizard.wizard_id  # type: ignore[union-attr]
                        self._set_color(w.right, BLACK)
                        self._set_color(w, RED)
                        self._left_rotate(w)
                        self._capture_step(
                            "delete_fix_3",
                            f"اصلاح حذف — حالت ۳ متقارن (چرخش چپ حول #{w_id})",
                            "فرزند دورتر سیاه بود؛ با چرخش چپ به حالت ۴ تبدیل شد.",
                            (w_id,),
                        )
                        w = x.parent.left
                    # Mirror Case 4
                    p_id = x.parent.wizard.wizard_id  # type: ignore[union-attr]
                    w_id = w.wizard.wizard_id  # type: ignore[union-attr]
                    self._set_color(w, x.parent.color)
                    self._set_color(x.parent, BLACK)
                    self._set_color(w.left, BLACK)
                    self._right_rotate(x.parent)
                    self._capture_step(
                        "delete_fix_4",
                        f"اصلاح حذف — حالت ۴ متقارن (چرخش راست نهایی حول #{p_id})",
                        f"رنگ‌ها تنظیم شدند و با چرخش راست حول #{p_id} توازن بازگردانده شد.",
                        (p_id, w_id),
                    )
                    x = self.root

        self._set_color(x, BLACK)

    # ------------------------------------------------------------------
    # Minimum, Maximum, Height, Counts
    # ------------------------------------------------------------------
    def minimum(self) -> Optional[Wizard]:
        """Return the wizard with the smallest ID, or None if tree is empty."""
        if self.root is self.NIL:
            return None
        return self._minimum_node(self.root).wizard

    def maximum(self) -> Optional[Wizard]:
        """Return the wizard with the largest ID, or None if tree is empty."""
        if self.root is self.NIL:
            return None
        return self._maximum_node(self.root).wizard

    def height(self) -> int:
        """Compute tree height measured in nodes (empty=0, single root=1)."""
        def _height(node: RBNode) -> int:
            if node is self.NIL:
                return 0
            left_h = _height(node.left)
            right_h = _height(node.right)
            return (left_h if left_h >= right_h else right_h) + 1

        return _height(self.root)

    def edge_height(self) -> int:
        """Compute tree height measured in edges (empty=-1, single root=0)."""
        return self.height() - 1

    def black_height(self) -> int:
        """Compute the CLRS black-height from root (excluded) to NIL (included)."""
        if self.root is self.NIL:
            return 0
        bh = 0
        current = self.root.left
        while current is not self.NIL:
            if current.color == BLACK:
                bh += 1
            current = current.left
        return bh + 1  # Include the BLACK NIL sentinel.

    def count_nodes(self) -> int:
        """Count total non-sentinel nodes by traversing the tree."""
        def _count(node: RBNode) -> int:
            if node is self.NIL:
                return 0
            return 1 + _count(node.left) + _count(node.right)

        return _count(self.root)

    def count_leaves(self) -> int:
        """Count leaf nodes (real nodes whose left and right are both NIL)."""
        def _leaves(node: RBNode) -> int:
            if node is self.NIL:
                return 0
            if node.left is self.NIL and node.right is self.NIL:
                return 1
            return _leaves(node.left) + _leaves(node.right)

        return _leaves(self.root)

    # ------------------------------------------------------------------
    # Traversals: Inorder, Preorder, Postorder
    # ------------------------------------------------------------------
    def inorder(self) -> list[Wizard]:
        """Return wizards in Left-Root-Right order (ascending wizard_id)."""
        result: list[Wizard] = []

        def _walk(node: RBNode) -> None:
            if node is self.NIL:
                return
            _walk(node.left)
            result.append(node.wizard)  # type: ignore[arg-type]
            _walk(node.right)

        _walk(self.root)
        return result

    def preorder(self) -> list[Wizard]:
        """Return wizards in Root-Left-Right order."""
        result: list[Wizard] = []

        def _walk(node: RBNode) -> None:
            if node is self.NIL:
                return
            result.append(node.wizard)  # type: ignore[arg-type]
            _walk(node.left)
            _walk(node.right)

        _walk(self.root)
        return result

    def postorder(self) -> list[Wizard]:
        """Return wizards in Left-Right-Root order."""
        result: list[Wizard] = []

        def _walk(node: RBNode) -> None:
            if node is self.NIL:
                return
            _walk(node.left)
            _walk(node.right)
            result.append(node.wizard)  # type: ignore[arg-type]

        _walk(self.root)
        return result

    # ------------------------------------------------------------------
    # Range Search
    # ------------------------------------------------------------------
    def range_search(self, low_id: int, high_id: int) -> list[Wizard]:
        """Return all wizards with low_id <= wizard_id <= high_id, sorted ascending.

        Uses pruned inorder traversal achieving O(log n + k) time complexity.
        """
        if low_id > high_id:
            raise ValueError("Lower bound must be less than or equal to upper bound.")

        result: list[Wizard] = []

        def _search(node: RBNode) -> None:
            if node is self.NIL:
                return
            key = node.wizard.wizard_id  # type: ignore[union-attr]
            if key > low_id:
                _search(node.left)
            if low_id <= key <= high_id:
                result.append(node.wizard)  # type: ignore[arg-type]
            if key < high_id:
                _search(node.right)

        _search(self.root)
        return result

    def range_search_trace(
        self, low_id: int, high_id: int
    ) -> tuple[list[Wizard], list[int], list[int]]:
        """Return (matches, visited_ids, pruned_root_ids) for visual explanation."""
        if low_id > high_id:
            raise ValueError("Lower bound must be less than or equal to upper bound.")

        matches: list[Wizard] = []
        visited: list[int] = []
        pruned: list[int] = []

        def _search(node: RBNode) -> None:
            if node is self.NIL:
                return
            key = node.wizard.wizard_id  # type: ignore[union-attr]
            visited.append(key)
            if key > low_id:
                _search(node.left)
            elif node.left is not self.NIL:
                pruned.append(node.left.wizard.wizard_id)  # type: ignore[union-attr]

            if low_id <= key <= high_id:
                matches.append(node.wizard)  # type: ignore[arg-type]

            if key < high_id:
                _search(node.right)
            elif node.right is not self.NIL:
                pruned.append(node.right.wizard.wizard_id)  # type: ignore[union-attr]

        _search(self.root)
        return matches, visited, pruned

    # ------------------------------------------------------------------
    # Structural Verification (for tests & defense demos)
    # ------------------------------------------------------------------
    def verify_invariants(self) -> tuple[bool, str]:
        """Verify all BST ordering, parent pointer, size, and Red-Black invariants."""
        if self.NIL.color != BLACK:
            return False, "Sentinel NIL node is not BLACK."
        if self.root is self.NIL:
            if self._size != 0:
                return False, f"Empty tree reports size {self._size} instead of 0."
            return True, "Valid empty Red-Black Tree."
        if self.root.color != BLACK:
            return False, "Root node must be BLACK."
        if self.root.parent is not self.NIL:
            return False, "Root parent must be NIL sentinel."

        expected_bh = -1
        visited_count = 0

        def _check(
            node: RBNode,
            min_key: Optional[int],
            max_key: Optional[int],
            black_count: int,
        ) -> tuple[bool, str]:
            nonlocal expected_bh, visited_count
            if node is self.NIL:
                total_bh = black_count + 1  # NIL counts as BLACK.
                if expected_bh == -1:
                    expected_bh = total_bh
                elif total_bh != expected_bh:
                    return (
                        False,
                        f"Black-height mismatch: expected {expected_bh}, got {total_bh}.",
                    )
                return True, ""

            if node.color not in (RED, BLACK):
                return False, f"Invalid color {node.color} on node."

            key = node.wizard.wizard_id  # type: ignore[union-attr]
            if min_key is not None and key <= min_key:
                return False, f"BST order violation: {key} <= {min_key}."
            if max_key is not None and key >= max_key:
                return False, f"BST order violation: {key} >= {max_key}."

            if node.left is not self.NIL and node.left.parent is not node:
                return False, f"Left child parent mismatch at node {key}."
            if node.right is not self.NIL and node.right.parent is not node:
                return False, f"Right child parent mismatch at node {key}."

            if node.color == RED:
                if node.left.color == RED or node.right.color == RED:
                    return False, f"Consecutive RED nodes detected at node {key}."
                next_black = black_count
            else:
                # Exclude the root itself to match CLRS black-height bh(root).
                next_black = black_count if node is self.root else black_count + 1

            visited_count += 1

            ok, msg = _check(node.left, min_key, key, next_black)
            if not ok:
                return False, msg
            return _check(node.right, key, max_key, next_black)

        ok, msg = _check(self.root, None, None, 0)
        if not ok:
            return False, msg
        if visited_count != self._size:
            return (
                False,
                f"Size mismatch: tracked={self._size}, traversed={visited_count}.",
            )
        return (
            True,
            f"Valid Red-Black Tree (nodes={visited_count}, height={self.height()}, "
            f"black_height={expected_bh}).",
        )
