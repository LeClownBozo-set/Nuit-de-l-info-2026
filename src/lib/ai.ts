import { GoogleGenAI } from '@google/genai';

/**
 * Helper IA commun (Gemini). Côté serveur uniquement.
 * Renvoie null si la clé manque, si l'appel échoue ou dépasse le délai :
 * chaque appelant DOIT prévoir un repli sans IA.
 */

export const DEFAULT_MODEL = process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite';
const DEFAULT_TIMEOUT_MS = 8000;

export interface AskOptions {
  /** Demande une réponse JSON (responseMimeType application/json). */
  json?: boolean;
  /** Instruction système. */
  system?: string;
  timeoutMs?: number;
  model?: string;
}

export interface AiClient {
  generate(prompt: string, options: AskOptions): Promise<string | null>;
}

let client: AiClient | null | undefined;

function createGeminiClient(apiKey: string): AiClient {
  const genai = new GoogleGenAI({ apiKey });
  return {
    async generate(prompt, options) {
      const response = await genai.models.generateContent({
        model: options.model ?? DEFAULT_MODEL,
        contents: prompt,
        config: {
          systemInstruction: options.system,
          responseMimeType: options.json ? 'application/json' : undefined,
        },
      });
      return response.text ?? null;
    },
  };
}

function getClient(): AiClient | null {
  if (client === undefined) {
    const key = process.env.GEMINI_API_KEY;
    client = key ? createGeminiClient(key) : null;
  }
  return client;
}

/** Réservé aux tests : injecte un faux client (ou null pour simuler l'absence de clé). */
export function setAiClient(fake: AiClient | null | undefined): void {
  client = fake;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
    );
  });
}

export async function askGemini(prompt: string, options: AskOptions = {}): Promise<string | null> {
  const ai = getClient();
  if (!ai) return null;
  return withTimeout(ai.generate(prompt, options), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
}

/** Variante JSON : renvoie l'objet parsé, ou null si l'IA est indisponible ou renvoie du JSON invalide. */
export async function askGeminiJson<T>(prompt: string, options: Omit<AskOptions, 'json'> = {}): Promise<T | null> {
  const text = await askGemini(prompt, { ...options, json: true });
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
