import { INDIAN_FOOD_ITEMS } from '@/features/ai-wellness/engine/wellnessTools';

export interface VisionPrediction {
  label: string;
  probability: number;
}

export interface FoodScanDetectionResult {
  engineUsed: 'browser_mobilenet' | 'ollama_vision' | 'manual_fallback';
  rawPredictions: VisionPrediction[];
  suggestedItemIds: string[];
  requiresHumanConfirmation: true;
  note: string;
}

const KEYWORD_TO_FOOD_IDS: Array<{ keywords: RegExp; ids: string[] }> = [
  { keywords: /\b(soup|stew|lentil|dal|broth|potpie)\b/i, ids: ['dal-1b'] },
  { keywords: /\b(rice|risotto|pilaf|biryani|grain)\b/i, ids: ['rice-1c'] },
  { keywords: /\b(burrito|tortilla|flatbread|naan|chapati|roti|pita|wrap|bagel|pretzel)\b/i, ids: ['roti-2'] },
  { keywords: /\b(pancake|crepe|dosa)\b/i, ids: ['dosa-1'] },
  { keywords: /\b(salad|cucumber|cabbage|lettuce|spinach|zucchini|bell\s*pepper|tomato)\b/i, ids: ['kachumber', 'veg-sabzi'] },
  { keywords: /\b(broccoli|cauliflower|okra|carrot|vegetable|squash|artichoke|mushroom)\b/i, ids: ['veg-sabzi'] },
  { keywords: /\b(egg|omelet|custard)\b/i, ids: ['eggs-2'] },
  { keywords: /\b(cheese|tofu|paneer)\b/i, ids: ['paneer-75g'] },
  { keywords: /\b(yogurt|curd|ice\s*cream|milk)\b/i, ids: ['curd-1b'] },
  { keywords: /\b(chicken|turkey|fish|salmon|meat|drumstick)\b/i, ids: ['chicken-100g'] },
  { keywords: /\b(banana|apple|orange|pomegranate|fig|mango|pineapple|strawberry|fruit)\b/i, ids: ['fruit-1'] },
  { keywords: /\b(almond|walnut|nut|peanut|seed)\b/i, ids: ['nuts-10g'] },
  { keywords: /\b(french\s*fries|burger|pizza|doughnut|cake|pastry|cookie|chocolate|ice\s*lolly|samosa)\b/i, ids: ['fried-snack'] },
  { keywords: /\b(plate|tray|dish|dining|menu|meal)\b/i, ids: ['roti-2', 'dal-1b', 'veg-sabzi'] },
];

export function mapPredictionsToIndianFoodIds(predictions: VisionPrediction[]): string[] {
  const matched = new Set<string>();
  for (const pred of predictions) {
    if (pred.probability < 0.04) continue;
    const normalizedLabel = pred.label.replace(/_/g, ' ');
    for (const rule of KEYWORD_TO_FOOD_IDS) {
      if (rule.keywords.test(normalizedLabel)) {
        for (const id of rule.ids) {
          if (INDIAN_FOOD_ITEMS.some((i) => i.id === id)) {
            matched.add(id);
          }
        }
      }
    }
  }
  return Array.from(matched);
}

let cachedMobileNet: { classify: (img: HTMLImageElement, topk?: number) => Promise<Array<{ className: string; probability: number }>> } | null = null;

async function loadImageElement(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode food plate image.'));
    img.src = dataUrl;
  });
}

async function tryOllamaVision(base64DataUrl: string): Promise<FoodScanDetectionResult | null> {
  const baseUrl = import.meta.env.VITE_OLLAMA_BASE_URL as string | undefined;
  const visionModel = import.meta.env.VITE_OLLAMA_VISION_MODEL as string | undefined;
  if (!baseUrl || !visionModel) return null;

  const base64Only = base64DataUrl.split(',')[1] ?? '';
  if (!base64Only) return null;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);
  try {
    const catalogIds = INDIAN_FOOD_ITEMS.map((i) => `${i.id}: ${i.name}`).join(', ');
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: visionModel,
        stream: false,
        messages: [
          {
            role: 'user',
            content: `Identify Indian food items in this photo using ONLY IDs from this list: [${catalogIds}]. Reply with comma-separated IDs only.`,
            images: [base64Only],
          },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { message?: { content?: string } };
    const text = json.message?.content ?? '';
    const ids = INDIAN_FOOD_ITEMS.map((i) => i.id).filter((id) => text.includes(id));
    if (ids.length === 0) return null;
    return {
      engineUsed: 'ollama_vision',
      rawPredictions: ids.map((id) => ({ label: id, probability: 0.85 })),
      suggestedItemIds: ids,
      requiresHumanConfirmation: true,
      note: `Detected locally via Ollama (${visionModel}) with zero external API rate limits. Confirm or adjust items below.`,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * Cross-device, zero-rate-limit food plate scanner.
 * Runs 100% inside the browser (mobile, tablet, laptop, desktop) via TensorFlow.js MobileNet
 * or optional local Ollama Vision — zero third-party API keys or per-request rate limits.
 */
export async function scanFoodPlateOnDevice(imageDataUrl: string): Promise<FoodScanDetectionResult> {
  // 1. Try optional local Ollama Vision if explicitly configured
  const ollamaResult = await tryOllamaVision(imageDataUrl);
  if (ollamaResult) return ollamaResult;

  // 2. Run 100% browser-side TensorFlow.js MobileNet (works on phone/tab/laptop/desktop, zero rate limits)
  try {
    if (!cachedMobileNet) {
      await import('@tensorflow/tfjs');
      const mobilenet = await import('@tensorflow-models/mobilenet');
      cachedMobileNet = await mobilenet.load({ version: 2, alpha: 1.0 });
    }
    const imgEl = await loadImageElement(imageDataUrl);
    const preds = await cachedMobileNet.classify(imgEl, 6);
    const rawPredictions: VisionPrediction[] = preds.map((p) => ({
      label: p.className,
      probability: p.probability,
    }));
    const suggestedItemIds = mapPredictionsToIndianFoodIds(rawPredictions);

    return {
      engineUsed: 'browser_mobilenet',
      rawPredictions,
      suggestedItemIds,
      requiresHumanConfirmation: true,
      note:
        suggestedItemIds.length > 0
          ? 'Scanned 100% on your device (zero API rate limits). Review & adjust detected Indian plate items before saving.'
          : 'On-device scan completed. Multi-item Indian thalis often need manual confirmation—tick or adjust the items on your plate below.',
    };
  } catch {
    return {
      engineUsed: 'manual_fallback',
      rawPredictions: [],
      suggestedItemIds: [],
      requiresHumanConfirmation: true,
      note: 'On-device vision model could not load offline; select the items on your plate manually below (zero rate limits).',
    };
  }
}
