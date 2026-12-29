"""From-scratch sorting and heap algorithms (no built-in sort/sorted/heapq)."""

from __future__ import annotations

import random
from typing import Callable, Generic, Optional, TypeVar

T = TypeVar("T")


def merge_sort(
    items: list[T],
    key: Optional[Callable[[T], object]] = None,
    reverse: bool = False,
    compare: Optional[Callable[[T, T], int]] = None,
) -> list[T]:
    """Stable O(n log n) Merge Sort implemented completely from scratch.

    Parameters
    ----------
    items:
        Input list (left unmodified).
    key:
        Optional key extraction function.
    reverse:
        If True, sorts in descending order (ignored when custom ``compare`` is given).
    compare:
        Optional comparator returning <0 if a precedes b, 0 if tied, >0 if b precedes a.
    """
    n = len(items)
    if n <= 1:
        return list(items)

    def _comes_before_or_equal(left_item: T, right_item: T) -> bool:
        if compare is not None:
            return compare(left_item, right_item) <= 0
        left_val = key(left_item) if key is not None else left_item
        right_val = key(right_item) if key is not None else right_item
        if reverse:
            return left_val >= right_val  # type: ignore[operator]
        return left_val <= right_val  # type: ignore[operator]

    def _sort(seq: list[T]) -> list[T]:
        length = len(seq)
        if length <= 1:
            return seq
        mid = length // 2
        left_half = _sort(seq[:mid])
        right_half = _sort(seq[mid:])
        return _merge(left_half, right_half)

    def _merge(left: list[T], right: list[T]) -> list[T]:
        merged: list[T] = []
        i = 0
        j = 0
        len_l = len(left)
        len_r = len(right)

        while i < len_l and j < len_r:
            if _comes_before_or_equal(left[i], right[j]):
                merged.append(left[i])
                i += 1
            else:
                merged.append(right[j])
                j += 1

        while i < len_l:
            merged.append(left[i])
            i += 1
        while j < len_r:
            merged.append(right[j])
            j += 1

        return merged

    return _sort(list(items))


class CustomMaxHeap(Generic[T]):
    """Binary Max-Heap implemented from scratch without heapq.

    Stores entries as ``(priority, seq_index, item)`` tuples so ties remain
    deterministic without comparing ``item`` objects directly.
    """

    def __init__(self, key: Callable[[T], int | float]) -> None:
        self._key = key
        self._data: list[tuple[int | float, int, T]] = []
        self._seq: int = 0

    def __len__(self) -> int:
        return len(self._data)

    def is_empty(self) -> bool:
        return len(self._data) == 0

    def _is_higher(self, idx_a: int, idx_b: int) -> bool:
        """Return True if entry at idx_a has higher priority than idx_b."""
        pa, sa, _ = self._data[idx_a]
        pb, sb, _ = self._data[idx_b]
        if pa != pb:
            return pa > pb
        # Lower sequence index wins ties for stable FIFO ordering.
        return sa < sb

    def _swap(self, i: int, j: int) -> None:
        self._data[i], self._data[j] = self._data[j], self._data[i]

    def _sift_up(self, index: int) -> None:
        while index > 0:
            parent = (index - 1) // 2
            if self._is_higher(index, parent):
                self._swap(index, parent)
                index = parent
            else:
                break

    def _sift_down(self, index: int) -> None:
        size = len(self._data)
        while True:
            left = 2 * index + 1
            right = 2 * index + 2
            largest = index

            if left < size and self._is_higher(left, largest):
                largest = left
            if right < size and self._is_higher(right, largest):
                largest = right

            if largest != index:
                self._swap(index, largest)
                index = largest
            else:
                break

    def push(self, item: T) -> None:
        """Insert a single item into the max-heap in O(log n) time."""
        priority = self._key(item)
        entry = (priority, self._seq, item)
        self._seq += 1
        self._data.append(entry)
        self._sift_up(len(self._data) - 1)

    def build_heap(self, items: list[T]) -> None:
        """Build the heap in O(n) time using Floyd's bottom-up heapify."""
        self._data = []
        self._seq = 0
        for item in items:
            self._data.append((self._key(item), self._seq, item))
            self._seq += 1

        start = (len(self._data) // 2) - 1
        for i in range(start, -1, -1):
            self._sift_down(i)

    def peek(self) -> Optional[T]:
        """Return the highest-priority item without removing it."""
        if not self._data:
            return None
        return self._data[0][2]

    def pop(self) -> Optional[T]:
        """Remove and return the highest-priority item in O(log n) time."""
        if not self._data:
            return None
        top_item = self._data[0][2]
        last = self._data.pop()
        if self._data:
            self._data[0] = last
            self._sift_down(0)
        return top_item


def top_k_items(items: list[T], k: int, key: Callable[[T], int | float]) -> list[T]:
    """Return the top k items using CustomMaxHeap in O(n + k log n) time."""
    if k <= 0 or not items:
        return []
    heap: CustomMaxHeap[T] = CustomMaxHeap(key=key)
    heap.build_heap(items)
    result: list[T] = []
    limit = k if k < len(items) else len(items)
    for _ in range(limit):
        item = heap.pop()
        if item is not None:
            result.append(item)
    return result


def find_max_by(items: list[T], key: Callable[[T], int | float]) -> Optional[T]:
    """Return the item with the largest key in O(n) time."""
    if not items:
        return None
    best = items[0]
    best_val = key(best)
    for item in items[1:]:
        val = key(item)
        if val > best_val:
            best = item
            best_val = val
    return best


def find_min_by(items: list[T], key: Callable[[T], int | float]) -> Optional[T]:
    """Return the item with the smallest key in O(n) time."""
    if not items:
        return None
    best = items[0]
    best_val = key(best)
    for item in items[1:]:
        val = key(item)
        if val < best_val:
            best = item
            best_val = val
    return best


def fisher_yates_shuffle(items: list[T], rng: random.Random) -> list[T]:
    """Return a shuffled copy of items using the Fisher-Yates algorithm."""
    out = list(items)
    for i in range(len(out) - 1, 0, -1):
        j = rng.randint(0, i)
        out[i], out[j] = out[j], out[i]
    return out
