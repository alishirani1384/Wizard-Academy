"""Optional JSON persistence for Wizard Academy.

JSON dicts are used strictly as the serialization format at the file I/O
boundary. On load, every wizard is re-inserted into the Red-Black Tree so the
tree remains the single source of truth at runtime.
"""

from __future__ import annotations

import json
from pathlib import Path

from .academy import WizardAcademy
from .models import MatchRecord, Wizard


def _wizard_to_json_obj(wizard: Wizard) -> dict[str, object]:
    return {
        "wizard_id": wizard.wizard_id,
        "name": wizard.name,
        "age": wizard.age,
        "house": wizard.house,
        "magic_type": wizard.magic_type,
        "power_level": wizard.power_level,
        "experience": wizard.experience,
        "rank": wizard.rank,
        "spells": list(wizard.spells),
        "wins": wizard.wins,
        "losses": wizard.losses,
        "draws": wizard.draws,
    }


def _wizard_from_json_obj(raw: dict[str, object]) -> Wizard:
    return Wizard(
        wizard_id=int(raw["wizard_id"]),  # type: ignore[arg-type]
        name=str(raw["name"]),
        age=int(raw["age"]),  # type: ignore[arg-type]
        house=str(raw["house"]),
        magic_type=str(raw["magic_type"]),
        power_level=int(raw["power_level"]),  # type: ignore[arg-type]
        experience=int(raw["experience"]),  # type: ignore[arg-type]
        rank=str(raw["rank"]),
        spells=[str(s) for s in raw.get("spells", [])],  # type: ignore[union-attr]
        wins=int(raw.get("wins", 0)),  # type: ignore[arg-type]
        losses=int(raw.get("losses", 0)),  # type: ignore[arg-type]
        draws=int(raw.get("draws", 0)),  # type: ignore[arg-type]
    )


def _match_to_json_obj(match: MatchRecord) -> dict[str, object]:
    return {
        "match_number": match.match_number,
        "timestamp": match.timestamp,
        "wizard1_id": match.wizard1_id,
        "wizard1_name": match.wizard1_name,
        "wizard1_power": match.wizard1_power,
        "wizard1_exp_level": match.wizard1_exp_level,
        "wizard1_score": match.wizard1_score,
        "wizard2_id": match.wizard2_id,
        "wizard2_name": match.wizard2_name,
        "wizard2_power": match.wizard2_power,
        "wizard2_exp_level": match.wizard2_exp_level,
        "wizard2_score": match.wizard2_score,
        "winner_id": match.winner_id,
        "winner_name": match.winner_name,
    }


def _match_from_json_obj(raw: dict[str, object]) -> MatchRecord:
    winner_id_raw = raw.get("winner_id")
    winner_name_raw = raw.get("winner_name")
    return MatchRecord(
        match_number=int(raw["match_number"]),  # type: ignore[arg-type]
        timestamp=str(raw["timestamp"]),
        wizard1_id=int(raw["wizard1_id"]),  # type: ignore[arg-type]
        wizard1_name=str(raw["wizard1_name"]),
        wizard1_power=int(raw["wizard1_power"]),  # type: ignore[arg-type]
        wizard1_exp_level=float(raw["wizard1_exp_level"]),  # type: ignore[arg-type]
        wizard1_score=float(raw["wizard1_score"]),  # type: ignore[arg-type]
        wizard2_id=int(raw["wizard2_id"]),  # type: ignore[arg-type]
        wizard2_name=str(raw["wizard2_name"]),
        wizard2_power=int(raw["wizard2_power"]),  # type: ignore[arg-type]
        wizard2_exp_level=float(raw["wizard2_exp_level"]),  # type: ignore[arg-type]
        wizard2_score=float(raw["wizard2_score"]),  # type: ignore[arg-type]
        winner_id=None if winner_id_raw is None else int(winner_id_raw),  # type: ignore[arg-type]
        winner_name=None if winner_name_raw is None else str(winner_name_raw),
    )


def save_academy_json(academy: WizardAcademy, filepath: str | Path) -> Path:
    """Save all wizards (in preorder to reflect tree structure) and matches."""
    target = Path(filepath)
    target.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "schema_version": 1,
        "wizards": [_wizard_to_json_obj(w) for w in academy.tree.inorder()],
        "matches": [_match_to_json_obj(m) for m in academy.match_history],
    }
    target.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return target


def load_academy_json(filepath: str | Path, academy: WizardAcademy | None = None) -> WizardAcademy:
    """Load wizards and match history from JSON, inserting wizards into RedBlackTree."""
    source = Path(filepath)
    raw_text = source.read_text(encoding="utf-8")
    payload = json.loads(raw_text)

    if not isinstance(payload, dict) or "wizards" not in payload:
        raise ValueError("Invalid Wizard Academy JSON file format.")

    target_academy = WizardAcademy()
    for raw_wizard in payload["wizards"]:
        wizard = _wizard_from_json_obj(raw_wizard)
        target_academy.add_wizard(wizard)

    for raw_match in payload.get("matches", []):
        target_academy.match_history.append(_match_from_json_obj(raw_match))

    if academy is not None:
        academy.tree = target_academy.tree
        academy.match_history = target_academy.match_history
        return academy
    return target_academy
