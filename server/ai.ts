/**
 * AI question writer. Two interchangeable providers:
 *   - Anthropic, through the official SDK (ANTHROPIC_API_KEY)
 *   - any endpoint that speaks the chat-completions format, e.g. a free tier (AI_BASE_URL + AI_API_KEY + AI_MODEL)
 * Output is always validated here; on any doubt the caller falls back to the built-in bank.
 */
import Anthropic from '@anthropic-ai/sdk';
import { randomInt } from 'node:crypto';
import { cleanQuestion } from '../shared/questions.ts';
import { CATEGORIES, DIFFICULTIES, type Category, type CategoryChoice, type Difficulty, type DifficultyChoice, type Lang, type RoundQuestion } from '../shared/types.ts';

export interface AiRequest { category: CategoryChoice; difficulty: DifficultyChoice; language: Lang; avoid: string[] }
export interface QuestionWriter { name: string; write(req: AiRequest): Promise<RoundQuestion> }

const TIMEOUT_MS = 30_000;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['question', 'answer', 'unit', 'explanation', 'source', 'integer_only', 'unambiguous', 'confidence'],
  properties: {
    question: { type: 'string', description: 'The question, under 250 characters. Never contains the answer.' },
    answer: { type: 'number', description: 'The single correct numerical answer.' },
    unit: { type: 'string', description: 'Unit of the answer in the question language; empty string if it has none.' },
    explanation: { type: 'string', description: 'One or two sentences on why the answer is right.' },
    source: { type: 'string', description: 'A well-known reference where the answer can be checked; empty string if unsure.' },
    integer_only: { type: 'boolean', description: 'True only if a fractional answer would make no sense.' },
    unambiguous: { type: 'boolean', description: 'True if reliable references agree on exactly one answer.' },
    confidence: { type: 'string', enum: ['low', 'medium', 'high'] },
  },
};

const SYSTEM = `You write one trivia question for a party game where friends guess a number. The closest guess that does not go over wins.

A good question:
- has exactly one correct numerical answer that reputable references agree on, and that you are sure of
- is fun to guess at: people should have a hunch but rarely know the exact value
- states the unit, and a date or reference point for anything that changes over time or could be measured differently
- is friendly and uncontroversial: no politics, religion, tragedy, or anything adult
Difficulty: easy = most people get close; normal = a reasonable guess is possible; hard = wide range of guesses; expert = specialist knowledge.
If you are not sure of the answer, pick a different question. Reply with JSON only.`;

const CATEGORY_NAMES: Record<Category, string> = {
  general: 'general knowledge', history: 'history', geography: 'geography', science: 'science', technology: 'technology', sports: 'sports',
  entertainment: 'entertainment (film, TV, music, games)', food: 'food and drink', lifestyle: 'lifestyle and everyday life', business: 'business and economics', art: 'art and culture',
};

const pickOne = <T>(list: readonly T[]): T => list[randomInt(list.length)];

function userPrompt(req: AiRequest, category: Category, difficulty: Difficulty): string {
  const avoid = req.avoid.length ? `\nDo not repeat or closely resemble these earlier questions:\n${req.avoid.map((q) => `- ${q}`).join('\n')}` : '';
  return `Category: ${CATEGORY_NAMES[category]}\nDifficulty: ${difficulty}\nWrite the question, unit and explanation in ${req.language === 'th' ? 'natural Thai (use Common Era years, ค.ศ.)' : 'English'}.${avoid}`;
}

/** Turn a raw model reply into a safe question, or throw. */
export function validateReply(raw: string, category: Category, difficulty: Difficulty, avoid: string[]): RoundQuestion {
  const json = raw.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
  const data = JSON.parse(json) as Record<string, unknown>;
  if (data.unambiguous !== true) throw new Error('ambiguous question');
  if (data.confidence !== 'high' && data.confidence !== 'medium') throw new Error('low confidence');
  if (typeof data.answer !== 'number') throw new Error('answer is not a number');
  const res = cleanQuestion({ ...data, text: data.question, integerOnly: data.integer_only === true, category, difficulty });
  if (!res.ok) throw new Error(res.error);
  const q = res.question;
  const numbers = (q.text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, '')));
  if (numbers.includes(q.answer)) throw new Error('question gives the answer away');
  const key = (s: string): string => s.toLowerCase().replace(/[\s\p{P}]/gu, '');
  if (avoid.some((a) => key(a) === key(q.text))) throw new Error('repeated question');
  return { ...q, origin: 'ai' };
}

type Complete = (system: string, user: string) => Promise<string>;

export function makeWriter(name: string, complete: Complete): QuestionWriter {
  return {
    name,
    async write(req) {
      let last: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        const category = req.category === 'random' ? pickOne(CATEGORIES) : req.category;
        const difficulty = req.difficulty === 'mixed' ? pickOne(DIFFICULTIES) : req.difficulty;
        try {
          return validateReply(await complete(SYSTEM, userPrompt(req, category, difficulty)), category, difficulty, req.avoid);
        } catch (e) { last = e; }
      }
      throw last;
    },
  };
}

/** Models that accept server-side refusal fallbacks (`fallbacks: 'default'`). Others run without them. */
const FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-5', 'claude-fable-5-1', 'claude-fable-5-2']);

function anthropicComplete(apiKey: string, model: string, baseURL?: string): Complete {
  const client = new Anthropic({ apiKey, baseURL: baseURL || undefined, timeout: TIMEOUT_MS, maxRetries: 1 });
  const fallback = FALLBACK_MODELS.has(model);
  return async (system, user) => {
    // If the model declines, the API retries on a fallback model in the same call; a remaining refusal uses the bank.
    const res = await client.beta.messages.create({
      model, max_tokens: 8000, system, messages: [{ role: 'user', content: user }],
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      ...(fallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
    });
    if (res.stop_reason !== 'end_turn') throw new Error(`stopped: ${res.stop_reason}`);
    return res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  };
}

export function chatCompletionsComplete(baseUrl: string, apiKey: string, model: string): Complete {
  return async (system, user) => {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}) },
      body: JSON.stringify({
        model, response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: `${system}\nThe JSON must match this schema: ${JSON.stringify(SCHEMA)}` }, { role: 'user', content: user }],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? '';
  };
}

/** Null when no provider is configured: the game then runs on the built-in bank. */
export function writerFromEnv(env: NodeJS.ProcessEnv): QuestionWriter | null {
  if (env.ANTHROPIC_API_KEY) {
    const model = env.AI_MODEL || 'claude-opus-5-5';
    return makeWriter(`anthropic:${model}`, anthropicComplete(env.ANTHROPIC_API_KEY, model, env.ANTHROPIC_BASE_URL));
  }
  if (env.AI_BASE_URL && env.AI_MODEL) return makeWriter(`chat:${env.AI_MODEL}`, chatCompletionsComplete(env.AI_BASE_URL, env.AI_API_KEY ?? '', env.AI_MODEL));
  return null;
}
