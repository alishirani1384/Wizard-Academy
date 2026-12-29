"""Wizard Academy Management System backed by a custom Red-Black Tree."""

from .academy import WizardAcademy
from .algorithms import CustomMaxHeap, merge_sort
from .models import (
    HOUSES,
    MAGIC_TYPES,
    RANKS,
    DuplicateWizardError,
    MatchRecord,
    Wizard,
    WizardNotFoundError,
)
from .rb_tree import BLACK, RED, RBNode, RedBlackTree

__all__ = [
    "BLACK",
    "HOUSES",
    "MAGIC_TYPES",
    "RANKS",
    "RED",
    "CustomMaxHeap",
    "DuplicateWizardError",
    "MatchRecord",
    "RBNode",
    "RedBlackTree",
    "Wizard",
    "WizardAcademy",
    "WizardNotFoundError",
    "merge_sort",
]
