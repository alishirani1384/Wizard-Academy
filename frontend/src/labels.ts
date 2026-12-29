export const HOUSE_META: Record<
  string,
  { fa: string; en: string; colorVar: string; softVar: string; desc: string }
> = {
  Fire: {
    fa: 'آتش',
    en: 'Fire',
    colorVar: 'var(--crimson)',
    softVar: 'var(--crimson-soft)',
    desc: 'شجاعت، حرارت و جادوی تهاجمی',
  },
  Water: {
    fa: 'آب',
    en: 'Water',
    colorVar: 'var(--indigo)',
    softVar: 'var(--indigo-soft)',
    desc: 'آرامش، شفا و کنترل جریان',
  },
  Earth: {
    fa: 'خاک',
    en: 'Earth',
    colorVar: 'var(--emerald)',
    softVar: 'var(--emerald-soft)',
    desc: 'پایداری، دفاع و پیوند با طبیعت',
  },
  Air: {
    fa: 'باد',
    en: 'Air',
    colorVar: 'var(--sky)',
    softVar: 'var(--sky-soft)',
    desc: 'سرعت، چابکی و جادوی آسمان',
  },
};

export const MAGIC_META: Record<string, string> = {
  'Fire Magic': 'جادوی آتش',
  'Healing Magic': 'جادوی شفا',
  'Dark Magic': 'جادوی تاریک',
  'Water Magic': 'جادوی آب',
  'Earth Magic': 'جادوی خاک',
  'Air Magic': 'جادوی باد',
  'Arcane Magic': 'جادوی رمزی',
  'Illusion Magic': 'جادوی خیال',
};

export const RANK_META: Record<string, { fa: string; colorVar: string; softVar: string }> = {
  Beginner: { fa: 'مبتدی', colorVar: 'var(--ink-secondary)', softVar: 'var(--bg-subtle)' },
  Intermediate: { fa: 'متوسط', colorVar: 'var(--sky)', softVar: 'var(--sky-soft)' },
  Advanced: { fa: 'پیشرفته', colorVar: 'var(--indigo)', softVar: 'var(--indigo-soft)' },
  Master: { fa: 'استاد', colorVar: 'var(--amber)', softVar: 'var(--amber-soft)' },
};

export const DELETE_CASE_META: Record<string, { title: string; desc: string }> = {
  no_children: {
    title: 'حالت ۱: گره بدون فرزند (برگ)',
    desc: 'این گره هیچ فرزندی ندارد و مستقیماً با گره نگهبان NIL جایگزین می‌شود.',
  },
  one_child_left: {
    title: 'حالت ۲: گره با تک‌فرزند چپ',
    desc: 'این گره تنها یک فرزند چپ دارد و مستقیماً با فرزند چپ خود جایگزین می‌شود.',
  },
  one_child_right: {
    title: 'حالت ۲: گره با تک‌فرزند راست',
    desc: 'این گره تنها یک فرزند راست دارد و مستقیماً با فرزند راست خود جایگزین می‌شود.',
  },
  two_children: {
    title: 'حالت ۳: گره با دو فرزند',
    desc: 'جانشین درون‌ترتیبی (کوچک‌ترین گره زیردرخت راست) جایگزین این گره می‌شود.',
  },
};

export const SPELL_SUGGESTIONS: string[] = [
  'گلوله آتشین',
  'شعله خورشید',
  'سپر اخگر',
  'مه شفابخش',
  'شکوفه جان',
  'مرهم مهتاب',
  'پیکان سایه',
  'گام تهی',
  'نفرین شب',
  'موج سهمگین',
  'نیزه یخ',
  'حصار آب',
  'میخ سنگین',
  'پوست آهنین',
  'تندباد',
  'گام آسمانی',
  'پرتو رمزی',
  'توقف زمان',
  'نواختر ستاره',
  'تصویر آینه',
];

export function houseFa(house: string): string {
  return HOUSE_META[house]?.fa ?? house;
}

export function magicFa(magic: string): string {
  return MAGIC_META[magic] ?? magic;
}

export function rankFa(rank: string): string {
  return RANK_META[rank]?.fa ?? rank;
}

export function houseColor(house: string): string {
  return HOUSE_META[house]?.colorVar ?? 'var(--indigo)';
}

export function houseSoft(house: string): string {
  return HOUSE_META[house]?.softVar ?? 'var(--indigo-soft)';
}

export function formatDeleteCase(code: string | null): string {
  if (!code) return '—';
  return DELETE_CASE_META[code]?.title ?? code;
}

export function shortFirstName(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] || fullName;
  return first.length > 9 ? `${first.slice(0, 8)}…` : first;
}

export function calcTournamentScore(power: number, experience: number): {
  expLevel: number;
  score: number;
} {
  const expLevel = Math.min(Math.max(experience, 0) / 100, 100);
  const score = 0.7 * power + 0.3 * expLevel;
  return { expLevel, score };
}
