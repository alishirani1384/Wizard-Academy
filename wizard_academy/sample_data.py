"""Deterministic sample and benchmark dataset generators (no dict or set)."""

from __future__ import annotations

import random

from .algorithms import fisher_yates_shuffle
from .models import HOUSES, MAGIC_TYPES, Wizard

_FIRST_NAMES: tuple[str, ...] = (
    "Armin", "Daria", "Elina", "Farhad", "Kiana", "Liora", "Mahan", "Nadia",
    "Omid", "Parisa", "Ramin", "Sara", "Taha", "Yalda", "Zara", "Soren",
    "Lyra", "Caspian", "Freya", "Alaric", "Rowan", "Selene", "Orion", "Mira",
    "Kael", "Nyx", "Theron", "Vesper", "Aurelia", "Dorian", "Seraphina", "Gideon",
)

_LAST_NAMES: tuple[str, ...] = (
    "Ashborn", "Stormweaver", "Mooncrest", "Embervale", "Frostwind", "Shadowmere",
    "Starfall", "Ironroot", "Dawnbreaker", "Nightbloom", "Silverthorn", "Sunspire",
    "Thornbrook", "Mistral", "Pyrelight", "Deepwater", "Skyward", "Stonehelm",
    "Vanguard", "Everflame", "Brightleaf", "Gloomveil", "Runecaster", "Zephyr",
)

_FA_FIRST_NAMES: tuple[str, ...] = (
    "آرمین", "داریا", "النا", "فرهاد", "کیانا", "لیورا", "ماهان", "نادیا",
    "امید", "پریسا", "رامین", "سارا", "طاها", "یلدا", "زهرا", "سورن",
    "آرش", "آوا", "بردیا", "پارسا", "ترانه", "جهان", "رادین", "روژان",
    "سپهر", "شیرین", "عرشیا", "فریبا", "کامران", "مائده", "نیما", "هستی",
)

_FA_LAST_NAMES: tuple[str, ...] = (
    "آتش‌پور", "طوفان‌باف", "ماه‌نشان", "اخگرزاد", "برف‌باد", "سایه‌گر",
    "ستاره‌ریز", "آهن‌ریشه", "سپیده‌دم", "شب‌شکوفه", "نقره‌خار", "خورشیدبرج",
    "سنگ‌سپر", "آسمان‌پیما", "رمزنویس", "بادپیما", "درخشنده", "ژرف‌آب",
    "جاویدشعله", "سبزبرگ", "مه‌باف", "رازداری", "کهکشانی", "زرین‌چشم",
)

_SPELL_POOL: tuple[str, ...] = (
    "Fireball", "Solar Flare", "Ignis Shield", "Healing Mist", "Lifebloom",
    "Lunar Mend", "Shadow Bolt", "Void Step", "Night Curse", "Tidal Wave",
    "Frost Lance", "Aqua Barrier", "Stone Spike", "Earthquake", "Iron Bark",
    "Gale Force", "Tempest Surge", "Sky Walk", "Arcane Beam", "Time Freeze",
    "Starlight Nova", "Mirror Image", "Phantom Veil", "Mind Spark",
)

_FA_SPELL_POOL: tuple[str, ...] = (
    "گلوله آتشین", "شعله خورشید", "سپر اخگر", "مه شفابخش", "شکوفه جان",
    "مرهم مهتاب", "پیکان سایه", "گام تهی", "نفرین شب", "موج سهمگین",
    "نیزه یخ", "حصار آب", "میخ سنگین", "زلزله خاموش", "پوست آهنین",
    "تندباد", "خیزش طوفان", "گام آسمانی", "پرتو رمزی", "توقف زمان",
    "نواختر ستاره", "تصویر آینه", "پرده خیال", "جرقه ذهن",
)


def _rank_for_power(power_level: int, experience: int) -> str:
    combined = 0.7 * power_level + 0.3 * min(experience / 100.0, 100.0)
    if combined >= 82:
        return "Master"
    if combined >= 65:
        return "Advanced"
    if combined >= 40:
        return "Intermediate"
    return "Beginner"


def build_curated_sample() -> list[Wizard]:
    """Return a balanced 20-wizard starter roster including IDs in 1010..1050."""
    return [
        Wizard(1035, "Armin Ashborn", 21, "Fire", "Fire Magic", 92, 6800, "Master", ["Fireball", "Solar Flare", "Ignis Shield"]),
        Wizard(1018, "Elina Mooncrest", 19, "Water", "Healing Magic", 84, 5400, "Advanced", ["Healing Mist", "Lifebloom", "Aqua Barrier"]),
        Wizard(1062, "Dorian Shadowmere", 23, "Air", "Dark Magic", 89, 7200, "Master", ["Shadow Bolt", "Void Step", "Night Curse"]),
        Wizard(1010, "Kiana Frostwind", 17, "Water", "Water Magic", 68, 2500, "Intermediate", ["Frost Lance", "Tidal Wave"]),
        Wizard(1024, "Farhad Embervale", 20, "Fire", "Fire Magic", 77, 4100, "Advanced", ["Fireball", "Pyrelight Nova", "Flame Dash"]),
        Wizard(1042, "Nadia Dawnbreaker", 22, "Earth", "Healing Magic", 88, 6200, "Master", ["Lifebloom", "Lunar Mend", "Earth Blessing"]),
        Wizard(1050, "Ramin Ironroot", 24, "Earth", "Earth Magic", 81, 5900, "Advanced", ["Stone Spike", "Earthquake", "Iron Bark"]),
        Wizard(1005, "Soren Starfall", 16, "Air", "Air Magic", 45, 900, "Beginner", ["Gale Force", "Feather Step"]),
        Wizard(1014, "Lyra Silverthorn", 18, "Water", "Healing Magic", 72, 3200, "Intermediate", ["Healing Mist", "Pure Water"]),
        Wizard(1029, "Kael Nightbloom", 21, "Fire", "Dark Magic", 86, 5100, "Advanced", ["Shadow Bolt", "Cinder Hex", "Void Step"]),
        Wizard(1048, "Parisa Sunspire", 20, "Fire", "Arcane Magic", 95, 8300, "Master", ["Arcane Beam", "Starlight Nova", "Time Freeze"]),
        Wizard(1057, "Mahan Skyward", 19, "Air", "Air Magic", 70, 2900, "Intermediate", ["Tempest Surge", "Sky Walk"]),
        Wizard(1071, "Selene Runecaster", 25, "Water", "Arcane Magic", 98, 9600, "Master", ["Time Freeze", "Starlight Nova", "Arcane Ward"]),
        Wizard(1080, "Taha Stonehelm", 18, "Earth", "Earth Magic", 56, 1700, "Intermediate", ["Stone Spike", "Rock Armor"]),
        Wizard(1008, "Mira Brightleaf", 15, "Earth", "Healing Magic", 34, 400, "Beginner", ["Minor Mend", "Seed Shield"]),
        Wizard(1031, "Alaric Gloomveil", 26, "Air", "Dark Magic", 91, 8000, "Master", ["Night Curse", "Phantom Veil", "Void Step"]),
        Wizard(1045, "Yalda Mistweaver", 19, "Water", "Illusion Magic", 75, 3600, "Advanced", ["Mirror Image", "Phantom Veil"]),
        Wizard(1066, "Omid Everflame", 22, "Fire", "Fire Magic", 83, 4900, "Advanced", ["Solar Flare", "Ignis Shield"]),
        Wizard(1088, "Freya Deepwater", 17, "Water", "Water Magic", 61, 2100, "Intermediate", ["Tidal Wave", "Frost Lance"]),
        Wizard(1095, "Zara Zephyr", 16, "Air", "Illusion Magic", 52, 1200, "Beginner", ["Mind Spark", "Mirror Image"]),
    ]


def build_curated_persian_sample() -> list[Wizard]:
    """Return a rich 20-wizard Persian roster with IDs spanning 1005..1095."""
    return [
        Wizard(1035, "آرمین آتش‌پور", 21, "Fire", "Fire Magic", 92, 6800, "Master", ["گلوله آتشین", "شعله خورشید", "سپر اخگر"]),
        Wizard(1018, "النا ماه‌نشان", 19, "Water", "Healing Magic", 84, 5400, "Advanced", ["مه شفابخش", "شکوفه جان", "حصار آب"]),
        Wizard(1062, "داریا سایه‌گر", 23, "Air", "Dark Magic", 89, 7200, "Master", ["پیکان سایه", "گام تهی", "نفرین شب"]),
        Wizard(1010, "کیانا برف‌باد", 17, "Water", "Water Magic", 68, 2500, "Intermediate", ["نیزه یخ", "موج سهمگین"]),
        Wizard(1024, "فرهاد اخگرزاد", 20, "Fire", "Fire Magic", 77, 4100, "Advanced", ["گلوله آتشین", "نواختر اخگر", "شعله خورشید"]),
        Wizard(1042, "نادیا سپیده‌دم", 22, "Earth", "Healing Magic", 88, 6200, "Master", ["شکوفه جان", "مرهم مهتاب", "پوست آهنین"]),
        Wizard(1050, "رامین آهن‌ریشه", 24, "Earth", "Earth Magic", 81, 5900, "Advanced", ["میخ سنگین", "زلزله خاموش", "پوست آهنین"]),
        Wizard(1005, "سورن ستاره‌ریز", 16, "Air", "Air Magic", 45, 900, "Beginner", ["تندباد", "گام آسمانی"]),
        Wizard(1014, "لیورا نقره‌خار", 18, "Water", "Healing Magic", 72, 3200, "Intermediate", ["مه شفابخش", "حصار آب"]),
        Wizard(1029, "آرش شب‌شکوفه", 21, "Fire", "Dark Magic", 86, 5100, "Advanced", ["پیکان سایه", "گام تهی", "سپر اخگر"]),
        Wizard(1048, "پریسا خورشیدبرج", 20, "Fire", "Arcane Magic", 95, 8300, "Master", ["پرتو رمزی", "نواختر ستاره", "توقف زمان"]),
        Wizard(1057, "ماهان آسمان‌پیما", 19, "Air", "Air Magic", 70, 2900, "Intermediate", ["خیزش طوفان", "گام آسمانی"]),
        Wizard(1071, "سلنا رمزنویس", 25, "Water", "Arcane Magic", 98, 9600, "Master", ["توقف زمان", "نواختر ستاره", "حصار آب"]),
        Wizard(1080, "طاها سنگ‌سپر", 18, "Earth", "Earth Magic", 56, 1700, "Intermediate", ["میخ سنگین", "پوست آهنین"]),
        Wizard(1008, "آوا سبزبرگ", 15, "Earth", "Healing Magic", 34, 400, "Beginner", ["مرهم مهتاب", "شکوفه جان"]),
        Wizard(1031, "بردیا مه‌باف", 26, "Air", "Dark Magic", 91, 8000, "Master", ["نفرین شب", "پرده خیال", "گام تهی"]),
        Wizard(1045, "یلدا رازداری", 19, "Water", "Illusion Magic", 75, 3600, "Advanced", ["تصویر آینه", "پرده خیال"]),
        Wizard(1066, "امید جاویدشعله", 22, "Fire", "Fire Magic", 83, 4900, "Advanced", ["شعله خورشید", "سپر اخگر"]),
        Wizard(1088, "روژان ژرف‌آب", 17, "Water", "Water Magic", 61, 2100, "Intermediate", ["موج سهمگین", "نیزه یخ"]),
        Wizard(1095, "زهرا بادپیما", 16, "Air", "Illusion Magic", 52, 1200, "Beginner", ["جرقه ذهن", "تصویر آینه"]),
    ]


def generate_wizards(
    count: int,
    start_id: int = 1001,
    seed: int = 42,
    sequential_ids: bool = False,
    persian: bool = False,
) -> list[Wizard]:
    """Generate ``count`` unique wizards deterministically without dict/set."""
    if count < 0:
        raise ValueError("Count must be non-negative.")

    rng = random.Random(seed)
    ids = list(range(start_id, start_id + count))
    if not sequential_ids:
        ids = fisher_yates_shuffle(ids, rng)

    first_pool = _FA_FIRST_NAMES if persian else _FIRST_NAMES
    last_pool = _FA_LAST_NAMES if persian else _LAST_NAMES
    spell_pool = _FA_SPELL_POOL if persian else _SPELL_POOL

    wizards: list[Wizard] = []
    for wid in ids:
        first = first_pool[rng.randint(0, len(first_pool) - 1)]
        last = last_pool[rng.randint(0, len(last_pool) - 1)]
        house = HOUSES[rng.randint(0, len(HOUSES) - 1)]
        magic_type = MAGIC_TYPES[rng.randint(0, len(MAGIC_TYPES) - 1)]
        age = rng.randint(14, 45)
        power_level = rng.randint(1, 100)
        experience = rng.randint(0, 12000)
        rank = _rank_for_power(power_level, experience)

        spell_count = rng.randint(1, 4)
        spells: list[str] = []
        attempts = 0
        while len(spells) < spell_count and attempts < 20:
            candidate = spell_pool[rng.randint(0, len(spell_pool) - 1)]
            if candidate not in spells:
                spells.append(candidate)
            attempts += 1

        wizards.append(
            Wizard(
                wizard_id=wid,
                name=f"{first} {last}",
                age=age,
                house=house,
                magic_type=magic_type,
                power_level=power_level,
                experience=experience,
                rank=rank,
                spells=spells,
            )
        )
    return wizards
