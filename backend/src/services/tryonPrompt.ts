import type { DressSpec } from '../types/tryon';

// Words that mean the dress really has a slit or opening, so the prompt must not forbid it.
const SLIT_WORDS = /\b(slit|split|leg opening|high[- ]?leg)\b/i;
const SHORT_WORDS = /\b(mini|midi|tea[- ]?length|knee|short|cocktail)\b/i;

function clean(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function joinList(values: string[] | null | undefined): string | null {
  const items = (values ?? []).map((v) => v.trim()).filter((v) => v.length > 0);
  return items.length > 0 ? items.join(', ') : null;
}

function describeDress(dress: DressSpec | null): string[] {
  if (!dress) return [];
  const facts: Array<[string, string | null]> = [
    ['Name', clean(dress.title)],
    ['Silhouette', clean(dress.silhouette)],
    ['Length', clean(dress.length)],
    ['Train', clean(dress.train)],
    ['Neckline', clean(dress.neckline)],
    ['Sleeves', clean(dress.sleeve)],
    ['Back', clean(dress.back_style)],
    ['Colour', clean(dress.color_name)],
    ['Fabric', joinList(dress.fabric)],
    ['Details', joinList(dress.details)],
  ];
  return facts.filter(([, v]) => v !== null).map(([k, v]) => `- ${k}: ${v}`);
}

function allText(dress: DressSpec | null): string {
  if (!dress) return '';
  return [
    dress.title,
    dress.silhouette,
    dress.length,
    dress.back_style,
    ...(dress.details ?? []),
  ]
    .filter((v): v is string => typeof v === 'string')
    .join(' ');
}

export function buildTryOnPrompt(dress: DressSpec | null, dressImageCount: number): string {
  const text = allText(dress);
  const hasSlit = SLIT_WORDS.test(text);
  const isShort = SHORT_WORDS.test(text);
  const facts = describeDress(dress);

  const imageGuide =
    dressImageCount > 1
      ? `Image 1 is the bride. Images 2 to ${dressImageCount + 1} are the SAME wedding dress from different views; image 2 is the main reference.`
      : 'Image 1 is the bride. Image 2 is the wedding dress.';

  const lines: string[] = [
    'Virtual try-on for a bridal boutique. Dress the bride in exactly this wedding dress.',
    imageGuide,
    '',
    'IMPORTANT: Completely REPLACE whatever the bride is wearing in image 1. Ignore the length, hemline, shape, slits and style of her current clothes; they must not influence the result in any way. Take the dress ONLY from the dress photos.',
    '',
    'The dress must be an exact copy of the reference. This is a real dress for sale, so any change misleads the bride:',
    '- Keep the exact length and hemline. Do not shorten or lengthen the skirt.',
    hasSlit
      ? '- Keep the slit exactly where and as high as it is in the reference.'
      : '- Do not add any slit, split, cut-out or leg opening. Only show one if it is clearly visible in the dress photos.',
    '- Keep the silhouette, skirt volume, train, neckline, straps, sleeves, back, lace and beading placement, fabric, sheerness and colour.',
    '- Do not add, remove or redesign any part of the dress.',
  ];

  if (!isShort) {
    lines.push('- If the reference dress reaches the floor, the result must reach the floor too, with the hem visible.');
  }

  if (facts.length > 0) {
    lines.push('', 'Catalogue facts about this dress (follow them):', ...facts);
  }

  lines.push(
    '',
    'From image 1 keep only the bride herself: same face, skin tone, hair, body shape and proportions. Natural, realistic standing pose. If her legs or feet are hidden by her current clothes, draw them naturally under the new dress.',
    'Show her full body from head to feet so the whole dress, including the hem and any train, is in frame. Clean, neutral background. Photorealistic.',
  );

  return lines.join('\n');
}
