import express from "express";
import dotenv from "dotenv";
import { pathToFileURL } from "node:url";
import { advicePrompt, demoTask, reconciliationPrompt, reconciliationSample, reconciliationSchema, validReconciliationResult } from "./demo-ai.js";
import { matchByAmount } from "../src/ledger-shared.js";
import { personalAi } from './personal-ai.js';
import { workersAiConfigured } from './workers-ai.js';
import { FinishReason, GoogleGenAI, ThinkingLevel } from "@google/genai";

dotenv.config();

const AI_TIMEOUT_MS = 8500;
// Gemini answers 503 when it is busy. Reconciliation asks once more after a short wait,
// only when enough of the time limit is left for a second answer.
const RETRY_DELAY_MS = 500;
const MIN_RETRY_MS = 3000;

const withTimeout = <T,>(promise: Promise<T>, ms: number, label = 'AI request'): Promise<T> => {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    })
  ]);
};

const createAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'kanemichi'
      }
    }
  });
};

export function createApp(
  makeClient: () => { models: Pick<GoogleGenAI['models'], 'generateContent'> } = createAiClient,
  fetchImpl: typeof fetch = fetch,
) {
  const app = express();

  // Keep the free key for this site: same-origin requests only, with a small hourly budget.
  const hour = 60 * 60 * 1000;
  const recent: { ip: string; time: number }[] = [];
  app.use('/api/ai', (req, res, next) => {
    const origin = req.headers.origin;
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
    if (origin) {
      let same = false;
      try { same = new URL(origin).host.toLowerCase() === host; } catch { same = false; }
      if (!same) return res.status(403).json({ error: 'origin' });
    }
    if (req.path === '/') {
      if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'AI unavailable', reason: 'no-key' });
    } else if (!workersAiConfigured()) {
      return res.status(503).json({ reason: 'no-key' });
    }
    const now = Date.now();
    while (recent.length && now - recent[0].time > hour) recent.shift();
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
    if (recent.length >= 300 || recent.filter(entry => entry.ip === ip).length >= 30) return res.status(429).json(req.path === '/' ? { error: 'busy' } : { reason: 'busy' });
    recent.push({ ip, time: now });
    next();
  });

  app.get('/api/ai-status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ personal: workersAiConfigured() });
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  const parseJson = express.json({ limit: '2mb' });
  app.use('/api/ai', (req, res, next) => {
    parseJson(req, res, error => {
      if (error) {
        res.status(error.status === 413 ? 413 : 400).json({ error: 'Invalid request' });
        return;
      }
      next();
    });
  });

  app.post('/api/ai', async (req, res) => {
    const input = demoTask(req.body);
    if (!input) return res.status(400).json({ error: 'Invalid request' });

    const sample = input.task === 'p14-reconcile' ? reconciliationSample(input.month) : undefined;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
    try {
      const started = Date.now();
      const call = (ms: number) => withTimeout(makeClient().models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: sample ? reconciliationPrompt(sample) : advicePrompt(input.month, 'question' in input ? input.question : undefined),
        config: {
          abortSignal: controller.signal,
          // Both tasks are short and must answer within the time limit, so keep thinking at the lowest level.
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          ...(sample ? { responseMimeType: 'application/json', responseSchema: reconciliationSchema }
            : { maxOutputTokens: 256 }),
        },
      }), ms);
      let response;
      try {
        response = await call(AI_TIMEOUT_MS);
      } catch (error) {
        const left = AI_TIMEOUT_MS - (Date.now() - started);
        if (!sample || (error as { status?: unknown } | null)?.status !== 503
            || left < RETRY_DELAY_MS + MIN_RETRY_MS) throw error;
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
        // The wait itself can run long; check the time again before the second call.
        const leftAfterWait = AI_TIMEOUT_MS - (Date.now() - started);
        if (controller.signal.aborted || leftAfterWait < MIN_RETRY_MS) throw error;
        res.setHeader('X-AI-Retried', '1');
        response = await call(leftAfterWait);
      }
      if (sample) {
        const result = JSON.parse(response.text ?? '');
        if (!validReconciliationResult(result, sample)) throw new Error('Invalid reconciliation result');
        return res.json(result);
      }
      if (response.candidates?.[0]?.finishReason === FinishReason.MAX_TOKENS) throw new Error('Cut off');
      if (!response.text?.trim()) throw new Error('Empty response');
      return res.json({ mode: 'ai', model: 'Gemini', text: response.text });
    } catch (error) {
      // Say why the AI was not used: the upstream HTTP status, or a short word. Never the message body.
      const status = Number((error as { status?: unknown } | null)?.status);
      const message = error instanceof Error ? error.message : '';
      const reason = Number.isInteger(status) && status >= 100 && status <= 599 ? String(status)
        : controller.signal.aborted || message.includes('timed out') ? 'timeout'
        : message === 'Invalid reconciliation result' || error instanceof SyntaxError ? 'invalid-answer'
        : message === 'Empty response' ? 'empty' : message === 'Cut off' ? 'cut-off' : 'error';
      console.error('demo ai fallback', input.task, reason, error instanceof Error ? error.name : typeof error);
      res.setHeader('X-AI-Fallback-Reason', reason);
      if (sample) {
        return res.setHeader('X-Reconcile-Mode', 'fallback')
          .json(matchByAmount(sample.simplifiedCsv, sample.currentExpenses));
      }
      return res.json({ mode: 'fallback', text: '今月の支出履歴を開いて、固定費と日々の買い物を見比べてみましょう。' });
    } finally {
      clearTimeout(timeout);
    }
  });

  app.use(personalAi(fetchImpl));
  return app;
}

// For local dev, we still need to listen
const app = createApp();

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
    && process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

export default app;
