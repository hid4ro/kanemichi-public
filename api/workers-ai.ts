const MODEL = '@cf/google/gemma-4-26b-a4b-it';
const TIMEOUT_MS = 8500;

export type WorkersAiReason = 'no-key' | 'quota' | 'busy' | 'refused' | 'failed';
export type WorkersAiMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export class WorkersAiError extends Error {
  constructor(readonly reason: WorkersAiReason) {
    super(reason);
  }
}

export function workersAiConfigured() {
  return Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_AI_TOKEN);
}

export async function runWorkersAi(
  messages: WorkersAiMessage[],
  { maxTokens, signal }: { maxTokens: number; signal?: AbortSignal },
  fetchImpl = fetch,
) {
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_AI_TOKEN: token } = process.env;
  if (!account || !token) throw new WorkersAiError('no-key');
  if (!/^[0-9a-f]{32}$/.test(account)) throw new WorkersAiError('failed');

  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  try {
    const response = await fetchImpl(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${MODEL}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages,
        chat_template_kwargs: { enable_thinking: false },
        max_tokens: maxTokens,
        options: { rejectIfBusy: true },
      }),
      redirect: 'error',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    const body = await response.json().catch(error => {
      if (timeout.aborted || signal?.aborted) throw error;
      return null;
    });
    const codes = Array.isArray(body?.errors) ? body.errors.map((error: { code?: number } | null) => error?.code) : [];
    if (codes.includes(3036)) throw new WorkersAiError('quota');
    if (codes.includes(3040)) throw new WorkersAiError('busy');
    if (codes.includes(5035)) throw new WorkersAiError('refused');
    if (response.status === 429) throw new WorkersAiError('busy');
    if (response.status >= 400 && response.status < 500) throw new WorkersAiError('refused');
    const result = body?.result;
    const content: unknown = result?.choices?.[0]?.message?.content;
    let answer: unknown = result?.response;
    if (typeof content === 'string') {
      answer = content;
    } else if (Array.isArray(content)) {
      answer = content
        .flatMap(part => part?.type === 'text' && typeof part.text === 'string' ? [part.text] : [])
        .join('');
    }
    if (!response.ok || body?.success !== true || typeof answer !== 'string' || !answer.trim()
        || answer.includes(token) || answer.includes(account)) throw new WorkersAiError('failed');
    return answer;
  } catch (error) {
    if (error instanceof WorkersAiError) throw error;
    const timedOut = timeout.aborted || signal?.reason?.name === 'TimeoutError'
      || (error instanceof Error && error.name === 'TimeoutError');
    throw new WorkersAiError(timedOut ? 'busy' : 'failed');
  }
}
