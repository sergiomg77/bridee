// Bridal DNA ranking for the Discover feed.
//
// Scores each candidate dress against the bride's Bridal DNA quiz answers
// (bridal_dna_responses) and the attributes of dresses she has liked
// (user_swipes.direction = 'like'). Pure functions only: no DB access, no AI.
//
// Quiz answers are stored as the English option labels from
// app/src/screens/profile/BridalDNAScreen.tsx; dress attributes use the
// catalogue values from app/src/constants/dress.ts. All comparisons are
// case-insensitive.

export type DnaAnswers = {
  energy_anchor: string | null;
  construction_priority: string | null;
  budget_range: string | null;
  silhouette: string[] | null;
  detail_draw: string[] | null;
  inspiration_source: string[] | null;
  non_negotiables: string[] | null;
  soul_weight: string | null;
};

export type RankableDress = {
  silhouette?: string | null;
  neckline?: string | null;
  sleeve?: string | null;
  back_style?: string | null;
  length?: string | null;
  train?: string | null;
  color_name?: string | null;
  designer?: string | null;
  fabric?: string[] | null;
  details?: string[] | null;
  style_tags?: string[] | null;
};

export type RankablePricing = {
  price_sale?: number | null;
  price_rental?: number | null;
  deal_price?: number | null;
  deal_active?: boolean | null;
  price_currency?: string | null;
};

export type RankableCandidate = RankablePricing & {
  created_at?: string | null;
  dresses: RankableDress | null;
};

// ── Matching rules ────────────────────────────────────────────────────────────

type Field = 'silhouette' | 'neckline' | 'sleeve' | 'back_style' | 'length' | 'train' | 'fabric' | 'details' | 'style_tags';

// A rule matches when any listed field of the dress holds any listed value.
type Rule = Partial<Record<Field, string[]>>;

const SILHOUETTE_RULES: Record<string, Rule> = {
  'ball gown': { silhouette: ['Ball Gown', 'Princess'] },
  'a-line': { silhouette: ['A-Line', 'Princess', 'Empire'] },
  'mermaid / trumpet': { silhouette: ['Mermaid', 'Trumpet', 'Fit-and-Flare'] },
  'sheath / column': { silhouette: ['Sheath', 'Empire'] },
  'tea-length': { silhouette: ['Tea-length', 'Midi'], length: ['Tea'] },
  'jumpsuit / two-piece': { silhouette: ['Jumpsuit', 'Separates', 'Suit'] },
  'mini': { silhouette: ['Mini'], length: ['Mini', 'Knee'] },
};

const ENERGY_RULES: Record<string, Rule> = {
  'ethereal & dreamy': { style_tags: ['Ethereal', 'Romantic'] },
  'bold & powerful': { style_tags: ['Glamorous', 'Modern'] },
  'romantic & tender': { style_tags: ['Romantic', 'Vintage'] },
  'playful & whimsical': { style_tags: ['Boho'] },
  'timeless & classic': { style_tags: ['Classic', 'Vintage'] },
  'modern & chic': { style_tags: ['Modern', 'Minimalist'] },
  'free & natural': { style_tags: ['Boho', 'Rustic'] },
};

const DETAIL_RULES: Record<string, Rule> = {
  'lace & embroidery': { details: ['Embroidery', 'Appliqué'], fabric: ['Lace'] },
  'beading & crystals': { details: ['Beading', 'Sequins'] },
  'ruffles & layers': { details: ['Ruching', 'Pleating'], fabric: ['Tulle', 'Organza'] },
  'clean & minimal': { style_tags: ['Minimalist'], fabric: ['Crepe', 'Mikado'] },
  'dramatic train': { train: ['Court', 'Chapel', 'Cathedral', 'Royal'] },
  'open back': { back_style: ['Open Back', 'V-Back', 'Illusion Back'] },
  'statement sleeves': { sleeve: ['Long Sleeve', '3/4 Sleeve', 'Off-Shoulder'] },
};

const CONSTRUCTION_RULES: Record<string, Rule> = {
  'a corset that sculpts my silhouette': { back_style: ['Lace-Up'], silhouette: ['Mermaid', 'Trumpet'] },
  'fabric that drapes and flows beautifully': { fabric: ['Chiffon', 'Silk', 'Georgette', 'Crepe'] },
  'coverage that makes me feel comfortable': { sleeve: ['Long Sleeve', '3/4 Sleeve'], neckline: ['Bateau', 'Illusion', 'Portrait'] },
  'structure that holds everything in place': { fabric: ['Mikado', 'Satin'], silhouette: ['Ball Gown', 'Princess'] },
  'freedom of movement above all': { silhouette: ['A-Line', 'Sheath', 'Jumpsuit', 'Separates', 'Suit', 'Mini'] },
};

const NON_NEGOTIABLE_RULES: Record<string, Rule> = {
  'pockets': { details: ['Pockets'] },
  'modest coverage': { sleeve: ['Long Sleeve', '3/4 Sleeve'], neckline: ['Bateau', 'Illusion', 'Portrait'] },
  'breathable fabric (for hot weather)': { fabric: ['Chiffon', 'Georgette', 'Silk'] },
  'under 5kg weight': { fabric: ['Chiffon', 'Georgette', 'Crepe', 'Silk'], silhouette: ['Sheath', 'A-Line', 'Mini'] },
  // 'Detachable Skirt' and 'Easy to Alter' have no catalogue field yet.
};

const SOUL_RULES: Record<string, Rule> = {
  'light & airy — i want to float': { fabric: ['Chiffon', 'Tulle', 'Organza', 'Georgette'], silhouette: ['A-Line', 'Sheath'] },
  'substantial — i want to feel the weight of the moment': {
    fabric: ['Mikado', 'Satin', 'Velvet'],
    silhouette: ['Ball Gown'],
    train: ['Cathedral', 'Royal'],
  },
};

// Budget bands in VND, matching the quiz options.
const BUDGET_BANDS: Record<string, [number, number]> = {
  'under 10 million vnd': [0, 10_000_000],
  '10–20 million vnd': [10_000_000, 20_000_000],
  '20–50 million vnd': [20_000_000, 50_000_000],
  '50–100 million vnd': [50_000_000, 100_000_000],
  '100 million vnd+': [100_000_000, Number.POSITIVE_INFINITY],
};

export const WEIGHTS = {
  silhouette: 3,
  energy: 2,
  detail: 1.5,
  construction: 1,
  nonNegotiable: 2,
  designerLabel: 2,
  soul: 1,
  budgetFit: 2,
  budgetOver: -2,
  likes: 4,
} as const;

// ── Helpers ───────────────────────────────────────────────────────────────────

const norm = (v: string): string => v.trim().toLowerCase();

function fieldValues(dress: RankableDress, field: Field): string[] {
  const raw = dress[field];
  if (raw === null || raw === undefined) return [];
  const list = Array.isArray(raw) ? raw : [raw];
  return list.filter((v): v is string => typeof v === 'string' && v.trim() !== '').map(norm);
}

function matchesRule(dress: RankableDress, rule: Rule): boolean {
  return (Object.keys(rule) as Field[]).some((field) => {
    const wanted = (rule[field] ?? []).map(norm);
    return fieldValues(dress, field).some((v) => wanted.includes(v));
  });
}

function ruleFor(table: Record<string, Rule>, answer: string | null | undefined): Rule | null {
  if (!answer) return null;
  return table[norm(answer)] ?? null;
}

function lowestPrice(p: RankablePricing): number | null {
  const prices = [
    p.deal_active ? p.deal_price : null,
    p.price_sale,
    p.price_rental,
  ].filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);
  return prices.length > 0 ? Math.min(...prices) : null;
}

// ── Like profile ──────────────────────────────────────────────────────────────

const LIKE_FIELDS: Array<Field | 'color_name'> = ['silhouette', 'neckline', 'sleeve', 'back_style', 'length', 'fabric', 'details', 'style_tags', 'color_name'];

// Share of liked dresses that carry each field:value, e.g. "silhouette:a-line" → 0.6.
export type LikeProfile = { total: number; shares: Map<string, number> };

export function buildLikeProfile(likedDresses: RankableDress[]): LikeProfile {
  const counts = new Map<string, number>();
  for (const dress of likedDresses) {
    const seen = new Set<string>();
    for (const field of LIKE_FIELDS) {
      const values = field === 'color_name'
        ? (dress.color_name ? [norm(dress.color_name)] : [])
        : fieldValues(dress, field);
      for (const v of values) seen.add(`${field}:${v}`);
    }
    for (const key of seen) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const total = likedDresses.length;
  const shares = new Map<string, number>();
  for (const [key, count] of counts) shares.set(key, count / total);
  return { total, shares };
}

function likeAffinity(dress: RankableDress, profile: LikeProfile): number {
  if (profile.total === 0) return 0;
  let sum = 0;
  let fieldsWithData = 0;
  for (const field of LIKE_FIELDS) {
    const values = field === 'color_name'
      ? (dress.color_name ? [norm(dress.color_name)] : [])
      : fieldValues(dress, field);
    if (values.length === 0) continue;
    fieldsWithData += 1;
    sum += Math.max(...values.map((v) => profile.shares.get(`${field}:${v}`) ?? 0));
  }
  // Average over fields the dress fills in, so sparse listings aren't punished twice.
  return fieldsWithData === 0 ? 0 : sum / fieldsWithData;
}

// ── Scoring ───────────────────────────────────────────────────────────────────

export function scoreDress(
  candidate: RankableCandidate,
  dna: DnaAnswers | null,
  likes: LikeProfile,
): number {
  const dress = candidate.dresses;
  if (!dress) return 0;
  let score = 0;

  if (dna) {
    for (const answer of dna.silhouette ?? []) {
      const rule = ruleFor(SILHOUETTE_RULES, answer);
      if (rule && matchesRule(dress, rule)) score += WEIGHTS.silhouette;
    }

    const energy = ruleFor(ENERGY_RULES, dna.energy_anchor);
    if (energy && matchesRule(dress, energy)) score += WEIGHTS.energy;

    for (const answer of dna.detail_draw ?? []) {
      const rule = ruleFor(DETAIL_RULES, answer);
      if (rule && matchesRule(dress, rule)) score += WEIGHTS.detail;
    }

    const construction = ruleFor(CONSTRUCTION_RULES, dna.construction_priority);
    if (construction && matchesRule(dress, construction)) score += WEIGHTS.construction;

    for (const answer of dna.non_negotiables ?? []) {
      if (norm(answer) === 'designer label') {
        if (dress.designer && dress.designer.trim() !== '') score += WEIGHTS.designerLabel;
        continue;
      }
      const rule = ruleFor(NON_NEGOTIABLE_RULES, answer);
      if (rule && matchesRule(dress, rule)) score += WEIGHTS.nonNegotiable;
    }

    const soul = ruleFor(SOUL_RULES, dna.soul_weight);
    if (soul && matchesRule(dress, soul)) score += WEIGHTS.soul;

    const band = dna.budget_range ? BUDGET_BANDS[norm(dna.budget_range)] : undefined;
    const currency = (candidate.price_currency ?? 'VND').toUpperCase();
    const price = lowestPrice(candidate);
    if (band && currency === 'VND' && price !== null) {
      if (price <= band[1]) score += WEIGHTS.budgetFit;
      else if (price > band[1] * 1.5) score += WEIGHTS.budgetOver;
    }
  }

  score += WEIGHTS.likes * likeAffinity(dress, likes);
  return score;
}

// Highest score first; ties keep newest listings first, then the original order.
export function rankCandidates<T extends RankableCandidate>(
  candidates: T[],
  dna: DnaAnswers | null,
  likes: LikeProfile,
): T[] {
  return candidates
    .map((c, index) => ({ c, index, score: scoreDress(c, dna, likes), ts: Date.parse(c.created_at ?? '') || 0 }))
    .sort((a, b) => b.score - a.score || b.ts - a.ts || a.index - b.index)
    .map(({ c }) => c);
}
