"""Domain models, constants, and validation rules for Wizard Academy."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Optional

HOUSES: tuple[str, ...] = ("Fire", "Water", "Earth", "Air")

MAGIC_TYPES: tuple[str, ...] = (
    "Fire Magic",
    "Healing Magic",
    "Dark Magic",
    "Water Magic",
    "Earth Magic",
    "Air Magic",
    "Arcane Magic",
    "Illusion Magic",
)

RANKS: tuple[str, ...] = ("Beginner", "Intermediate", "Advanced", "Master")


class WizardAcademyError(Exception):
    """Base exception for Wizard Academy domain errors."""


class DuplicateWizardError(WizardAcademyError):
    """Raised when attempting to insert a wizard with an existing ID."""


class WizardNotFoundError(WizardAcademyError):
    """Raised when a wizard with the requested ID cannot be found."""


def _is_strict_int(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def validate_wizard_fields(
    wizard_id: int,
    name: str,
    age: int,
    house: str,
    magic_type: str,
    power_level: int,
    experience: int,
    rank: str,
    spells: list[str] | tuple[str, ...],
) -> tuple[int, str, int, str, str, int, int, str, list[str]]:
    """Validate and normalize wizard attributes."""
    if not _is_strict_int(wizard_id) or wizard_id <= 0:
        raise ValueError("Wizard ID must be a positive integer.")

    clean_name = name.strip() if isinstance(name, str) else ""
    if not clean_name:
        raise ValueError("Wizard name cannot be empty.")

    if not _is_strict_int(age) or age <= 0 or age > 2000:
        raise ValueError("Age must be an integer between 1 and 2000.")

    clean_house = house.strip() if isinstance(house, str) else ""
    if not clean_house:
        raise ValueError("House cannot be empty.")

    clean_magic = magic_type.strip() if isinstance(magic_type, str) else ""
    if not clean_magic:
        raise ValueError("Magic type cannot be empty.")

    if not _is_strict_int(power_level) or not (1 <= power_level <= 100):
        raise ValueError("Power Level must be an integer between 1 and 100.")

    if not _is_strict_int(experience) or experience < 0:
        raise ValueError("Experience must be a non-negative integer.")

    clean_rank = rank.strip() if isinstance(rank, str) else ""
    if not clean_rank:
        raise ValueError("Rank cannot be empty.")

    if not isinstance(spells, (list, tuple)):
        raise ValueError("Spells must be a list of spell names.")

    clean_spells: list[str] = []
    for spell in spells:
        if not isinstance(spell, str):
            raise ValueError("Each spell must be a string.")
        s = spell.strip()
        if s:
            clean_spells.append(s)

    return (
        wizard_id,
        clean_name,
        age,
        clean_house,
        clean_magic,
        power_level,
        experience,
        clean_rank,
        clean_spells,
    )


@dataclass
class Wizard:
    """Represents a single student/wizard in the academy."""

    wizard_id: int
    name: str
    age: int
    house: str
    magic_type: str
    power_level: int
    experience: int
    rank: str
    spells: list[str] = field(default_factory=list)
    wins: int = 0
    losses: int = 0
    draws: int = 0

    def __post_init__(self) -> None:
        (
            self.wizard_id,
            self.name,
            self.age,
            self.house,
            self.magic_type,
            self.power_level,
            self.experience,
            self.rank,
            self.spells,
        ) = validate_wizard_fields(
            self.wizard_id,
            self.name,
            self.age,
            self.house,
            self.magic_type,
            self.power_level,
            self.experience,
            self.rank,
            self.spells,
        )
        if not _is_strict_int(self.wins) or self.wins < 0:
            raise ValueError("Wins must be a non-negative integer.")
        if not _is_strict_int(self.losses) or self.losses < 0:
            raise ValueError("Losses must be a non-negative integer.")
        if not _is_strict_int(self.draws) or self.draws < 0:
            raise ValueError("Draws must be a non-negative integer.")

    @property
    def experience_level(self) -> float:
        """Normalize experience to [0, 100]: 100 experience units = 1 level, capped at 100."""
        level = self.experience / 100.0
        return 100.0 if level > 100.0 else level

    @property
    def tournament_score(self) -> float:
        """Compute tournament score = 0.7 * Power Level + 0.3 * Experience Level."""
        return 0.7 * self.power_level + 0.3 * self.experience_level

    def format_spells(self) -> str:
        return ", ".join(self.spells) if self.spells else "None"

    def summary(self) -> str:
        return (
            f"[{self.wizard_id}] {self.name} | Age: {self.age} | House: {self.house} | "
            f"Magic: {self.magic_type} | Power: {self.power_level} | Exp: {self.experience} "
            f"(Lv {self.experience_level:.1f}) | Rank: {self.rank} | "
            f"W/L/D: {self.wins}/{self.losses}/{self.draws} | Spells: {self.format_spells()}"
        )

    def copy(self) -> Wizard:
        """Return an independent copy of this wizard record."""
        return Wizard(
            wizard_id=self.wizard_id,
            name=self.name,
            age=self.age,
            house=self.house,
            magic_type=self.magic_type,
            power_level=self.power_level,
            experience=self.experience,
            rank=self.rank,
            spells=list(self.spells),
            wins=self.wins,
            losses=self.losses,
            draws=self.draws,
        )


@dataclass
class MatchRecord:
    """Stores the outcome of a single Wizard Tournament match."""

    match_number: int
    timestamp: str
    wizard1_id: int
    wizard1_name: str
    wizard1_power: int
    wizard1_exp_level: float
    wizard1_score: float
    wizard2_id: int
    wizard2_name: str
    wizard2_power: int
    wizard2_exp_level: float
    wizard2_score: float
    winner_id: Optional[int]
    winner_name: Optional[str]

    @property
    def is_draw(self) -> bool:
        return self.winner_id is None

    def summary(self) -> str:
        if self.is_draw:
            outcome = "DRAW"
        else:
            outcome = f"Winner: {self.winner_name} (#{self.winner_id})"
        return (
            f"Match #{self.match_number} ({self.timestamp}): "
            f"{self.wizard1_name} (#{self.wizard1_id}) [{self.wizard1_score:.2f}] vs "
            f"{self.wizard2_name} (#{self.wizard2_id}) [{self.wizard2_score:.2f}] -> {outcome}"
        )
