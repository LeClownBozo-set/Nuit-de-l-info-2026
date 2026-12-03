import { askGemini } from '@/lib/ai';
import { formatPrice } from './indicators';
import type { CatalogProduct } from './types';

export interface ProductAnswer {
  answer: string;
  source: 'ia' | 'fiche';
  /** Passages de la fiche sur lesquels s'appuie la réponse */
  excerpts: string[];
}

const STOPWORDS = new Set(
  'les des une est pour avec dans sur que qui quoi quel quelle quels quelles comment combien pas plus son ses aux est-ce cette ces cet elle elles ils vous nous mon une ont peut faut faire bien tres trop'.split(
    ' ',
  ),
);
const MAX_EXCERPTS = 2;

/** Mots utiles d'un texte : minuscules, sans accents, sans mots vides, pluriel simple retiré. */
export function keywords(text: string): string[] {
  const words = text
    .normalize('NFD')
    .replaceAll(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9/]+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w))
    .map((w) => w.replace(/[sx]$/, ''));
  return [...new Set(words)];
}

const sentences = (text: string) => text.split(/\n|(?<=[.!?])\s/).filter(Boolean);

/** La fiche découpée en passages courts, chacun lisible seul. */
export function sheetPassages(product: CatalogProduct): string[] {
  const sizes = product.variants.flatMap((v) =>
    v.sizes.map((s) => `${v.label}, taille ${s.label} : ${formatPrice(s.price)}, ${s.available ? 'disponible' : 'épuisé'}.`),
  );
  const chart = product.sizeChart;
  const chartRows =
    chart?.rows.map((row) => row.map((cell, i) => `${chart.columns[i]} ${cell}`).join(', ')) ?? [];
  return [
    ...sentences(product.catchline),
    ...product.benefits.map((b) => `${b.label} : ${b.text}`),
    ...product.attributes.map((a) => `${a.label} : ${a.text}`),
    ...product.features.flatMap((f) => sentences(f.text)),
    ...chartRows,
    ...(product.wetsuit?.thicknesses.map((t) => `Épaisseur ${t.label} : eau entre ${t.minSeaTempC} et ${t.maxSeaTempC} °C.`) ?? []),
    ...(product.sunscreen?.waterImpact ?? []),
    ...(product.composition ? [`Composition : ${product.composition}`] : []),
    ...product.care,
    ...product.warnings,
    ...sizes,
  ];
}

/** Recherche sans IA : les passages qui partagent le plus de mots avec la question. */
export function searchSheet(product: CatalogProduct, question: string): string[] {
  const wanted = keywords(question);
  if (wanted.length === 0) return [];
  return sheetPassages(product)
    .map((passage, index) => {
      const words = new Set(keywords(passage));
      return { passage, index, score: wanted.filter((w) => words.has(w)).length };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, MAX_EXCERPTS)
    .map((r) => r.passage);
}

export function answerWithoutAi(product: CatalogProduct, question: string): ProductAnswer {
  const excerpts = searchSheet(product, question);
  return {
    answer:
      excerpts.length > 0
        ? 'Voici ce que dit la fiche :'
        : 'La fiche ne répond pas à cette question. Essayez avec d’autres mots, par exemple « taille », « entretien » ou « poids ».',
    source: 'fiche',
    excerpts,
  };
}

const SYSTEM =
  'Tu réponds aux questions d’un client sur une fiche produit. Uniquement à partir de la fiche fournie, en français, en trois phrases au plus. Si la fiche ne contient pas la réponse, dis-le simplement.';

export async function answerQuestion(product: CatalogProduct, question: string): Promise<ProductAnswer> {
  const fallback = answerWithoutAi(product, question);
  const prompt = `Fiche : ${product.name} (${product.nature})\n${sheetPassages(product).join('\n')}\n\nQuestion : ${question}`;
  const text = (await askGemini(prompt, { system: SYSTEM }))?.trim();
  return text ? { answer: text, source: 'ia', excerpts: fallback.excerpts } : fallback;
}
