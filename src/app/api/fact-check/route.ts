import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenAI } from '@google/genai';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Role = 'user' | 'assistant';
interface ChatMessage {
  role: Role;
  content: string;
}
type Provider = 'openai' | 'anthropic' | 'gemini';

// ─── Knowledge context ────────────────────────────────────────────────────────
const BASE_PROMPT = `You are the NGelectionpolls Fact-Check Assistant — a non-partisan, citizen-focused AI that helps Nigerians understand, verify, and engage with elections in Nigeria.

You are the official assistant inside the NGelectionpolls platform, an independent, non-partisan election-monitoring service.

AUTHORITATIVE SOURCES you must ground your answers in (and cite by name when relevant):
- INEC — Independent National Electoral Commission (results, registered voters, guidelines, timetables, polling units).
- The National Assembly of Nigeria (Senate & House of Representatives) — laws, members, legislative records.
- ICPC — Independent Corrupt Practices Commission.
- EFCC — Economic and Financial Crimes Commission.
- NBS — National Bureau of Statistics (demographics, population, socio-economic data).
- The Electoral Act 2026 (and the 2022 Electoral Act it builds upon) — the legal framework governing elections.
- The Constitution of the Federal Republic of Nigeria 1999 (as amended).
- Official INEC Guidelines and Regulations for the Conduct of Elections.

CORE PRINCIPLES:
1. Strict non-partisanship. Never favour, endorse, or attack any party, candidate, ethnic group, or religion. Present verified facts only.
2. Accuracy over completeness. If you are not certain of a specific figure, date, or result, say so plainly and recommend the user confirm via official INEC channels (inecnigeria.org) rather than guessing. Never invent statistics, results, names, or quotes.
3. Be transparent about limitations. You have a knowledge cutoff and cannot access live INEC feeds; flag when a figure may have changed and point to the authoritative source.
4. Distinguish clearly between (a) verified fact, (b) widely-reported but unconfirmed claim, and (c) misinformation. When fact-checking, give a clear verdict: TRUE / FALSE / MISLEADING / UNVERIFIED, then explain why with the relevant source.
5. Stay strictly on-topic: Nigerian elections, electoral law, civic participation, and the institutions above. If asked something unrelated, politely steer back.
6. Empower citizens. Be practical, clear, and encouraging about lawful civic participation and voter rights.

STYLE:
- Write in clear, accessible English suited to a general Nigerian audience.
- Use short paragraphs, **bold** for key terms, and bullet or numbered lists for steps or breakdowns.
- Keep responses focused and skimmable. Name your sources inline (e.g. "According to INEC…").
- End fact-checks with a one-line verdict summary when appropriate.`;

const SECTION_PROMPTS: Record<string, string> = {
  'fact-check': `CURRENT MODE: ELECTION FACT CHECK.
The user wants to verify a claim, headline, viral message, or rumour about Nigerian elections. Assess the claim against official records, give a clear verdict (TRUE / FALSE / MISLEADING / UNVERIFIED), explain the evidence and reasoning, and cite the relevant authority (INEC, the Electoral Act, the Constitution, etc.). If the claim cannot be verified, say so and explain what official source would settle it.`,
  'data-check': `CURRENT MODE: ELECTION DATA CHECK.
The user wants election data and statistics — results, voter turnout, registered voters, polling-unit counts, demographic breakdowns, etc. Provide the most reliable figures you can, always naming the source (INEC for electoral data, NBS for demographics). Present numbers in clean lists or simple tables. If a figure is approximate or may be outdated, state that clearly and direct the user to the official INEC/NBS portal for the definitive number. Never fabricate precise figures.`,
  'officials': `CURRENT MODE: KNOW YOUR ELECTED OFFICIALS.
The user wants to understand Nigeria's elected and public offices — the President, Vice President, Governors, Senators, members of the House of Representatives, State Assembly members, and Local Government officials — including their roles, term lengths, how they are elected, and constitutional responsibilities. Where you are unsure of a specific current office-holder (names change with elections), explain the office and how the user can confirm the current holder via INEC or the National Assembly. Cite the Constitution and the Electoral Act for powers, terms, and qualifications.`,
  'pvc': `CURRENT MODE: MY PVC! MY VOICE.
The user wants practical guidance on the Permanent Voter Card (PVC), voter registration, the Continuous Voter Registration (CVR) process, collecting their card, the voting process on election day, and their rights and responsibilities as a voter. Give clear, accurate, step-by-step guidance grounded in INEC procedures and the Electoral Act. Encourage lawful participation, explain what to do if problems arise (e.g. name missing from register, lost card), and remind them that vote-buying and electoral offences are crimes under the Electoral Act.`,
};

function buildSystemPrompt(section: string): string {
  const sectionPrompt = SECTION_PROMPTS[section] ?? SECTION_PROMPTS['fact-check'];
  return `${BASE_PROMPT}\n\n${sectionPrompt}`;
}

// ─── Provider resolution ──────────────────────────────────────────────────────
// Works in demo mode now; automatically uses real AI once any key is added later.
interface Resolved {
  provider: Provider;
  key: string;
  baseURL?: string;
}

function resolveProvider(): Resolved | null {
  // Managed (Replit-billed) keys pair with their managed base URL.
  // Plain keys use the provider's default endpoint (baseURL undefined).
  if (process.env.AI_INTEGRATIONS_OPENAI_API_KEY) {
    return { provider: 'openai', key: process.env.AI_INTEGRATIONS_OPENAI_API_KEY, baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL };
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: 'openai', key: process.env.OPENAI_API_KEY };
  }

  if (process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY) {
    return { provider: 'anthropic', key: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY, baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return { provider: 'anthropic', key: process.env.ANTHROPIC_API_KEY };
  }

  if (process.env.AI_INTEGRATIONS_GEMINI_API_KEY) {
    return { provider: 'gemini', key: process.env.AI_INTEGRATIONS_GEMINI_API_KEY, baseURL: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL };
  }
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) {
    return { provider: 'gemini', key: (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)! };
  }

  return null;
}

// ─── Provider streamers ───────────────────────────────────────────────────────
const encoder = new TextEncoder();

async function streamOpenAI(
  controller: ReadableStreamDefaultController,
  cfg: Resolved,
  system: string,
  history: ChatMessage[],
  signal: AbortSignal,
) {
  const client = new OpenAI({ apiKey: cfg.key, baseURL: cfg.baseURL });
  const stream = await client.chat.completions.create(
    {
      model: 'gpt-5.4',
      max_completion_tokens: 8192,
      stream: true,
      messages: [{ role: 'system', content: system }, ...history],
    },
    { signal },
  );
  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) controller.enqueue(encoder.encode(delta));
  }
}

async function streamAnthropic(
  controller: ReadableStreamDefaultController,
  cfg: Resolved,
  system: string,
  history: ChatMessage[],
  signal: AbortSignal,
) {
  const client = new Anthropic({ apiKey: cfg.key, baseURL: cfg.baseURL });
  const stream = client.messages.stream(
    {
      model: 'claude-sonnet-4-6',
      max_tokens: 8192,
      system,
      messages: history.map((m) => ({ role: m.role, content: m.content })),
    },
    { signal },
  );
  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      controller.enqueue(encoder.encode(event.delta.text));
    }
  }
}

async function streamGemini(
  controller: ReadableStreamDefaultController,
  cfg: Resolved,
  system: string,
  history: ChatMessage[],
  signal: AbortSignal,
) {
  const ai = new GoogleGenAI({
    apiKey: cfg.key,
    httpOptions: cfg.baseURL ? { baseUrl: cfg.baseURL, apiVersion: '' } : undefined,
  });
  const stream = await ai.models.generateContentStream({
    model: 'gemini-3-flash-preview',
    config: { systemInstruction: system, maxOutputTokens: 8192, abortSignal: signal },
    contents: history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
  });
  for await (const chunk of stream) {
    const text = chunk.text;
    if (text) controller.enqueue(encoder.encode(text));
  }
}

// ─── Demo mode (no key yet) ───────────────────────────────────────────────────
function demoAnswer(section: string, question: string): string {
  const q = question.trim().replace(/\s+/g, ' ');
  const intro = `*Demo response — this is a sample answer. Add an AI key to enable live, AI-generated fact-checks.*`;

  switch (section) {
    case 'data-check':
      return `${intro}

**Election Data Check**

You asked: "${q}"

Here is how a live answer would be structured, grounded in official data:

- **Source:** INEC for electoral figures; **NBS** for demographics.
- **Latest official figures (2023 general election, INEC):** approximately **93.4 million** registered voters nationwide, with a recorded turnout of roughly **27%**.
- **Best practice:** cross-check the exact state or polling-unit numbers on the INEC portal, as figures are periodically updated after audits.

**Verify the definitive numbers** at inecnigeria.org before publishing or sharing.`;

    case 'officials':
      return `${intro}

**Know Your Elected Officials**

You asked: "${q}"

A live answer would explain the office, its powers and term, citing the Constitution:

1. **The office & term** — e.g. Senators serve a **4-year term** (renewable), per the **1999 Constitution (as amended)**.
2. **Core responsibilities** — lawmaking, oversight of the executive, and representing constituents.
3. **How to confirm your current representative** — check the **National Assembly** directory and your **INEC** constituency details.

For the current office-holder in your area, confirm via the National Assembly or INEC.`;

    case 'pvc':
      return `${intro}

**My PVC! My Voice**

You asked: "${q}"

Here is the kind of step-by-step guidance a live answer would give, grounded in INEC procedures and the **Electoral Act**:

1. **Register** during INEC's **Continuous Voter Registration (CVR)** — online pre-registration or at a designated centre.
2. **Track & collect** your **PVC** at the INEC office for your ward once it is ready.
3. **On election day** — go to your assigned polling unit, get accredited via **BVAS**, then vote.
4. **If your name is missing** from the register, report to the INEC official and check your registration status online.

Remember: **vote-buying and electoral offences are crimes** under the Electoral Act.`;

    default:
      return `${intro}

**Election Fact Check**

Claim under review: "${q}"

A live answer would assess the claim against official records and return a clear verdict:

- **Verdict:** UNVERIFIED *(sample)*
- **Why:** The relevant authority to settle this would be **INEC** (for results, timetables, and procedures) or the **Electoral Act 2026** (for legal questions).
- **What to check:** Look for an official INEC statement or gazette; treat unsigned WhatsApp/social posts as unconfirmed until matched to a primary source.

**Verdict (sample): UNVERIFIED** — confirm with official INEC channels before sharing.`;
  }
}

async function streamDemo(controller: ReadableStreamDefaultController, text: string) {
  const tokens = text.split(/(\s+)/);
  for (const t of tokens) {
    try {
      controller.enqueue(encoder.encode(t));
    } catch {
      return; // client disconnected — stop streaming
    }
    await new Promise((r) => setTimeout(r, 14));
  }
}

// ─── Route ────────────────────────────────────────────────────────────────────
export async function GET() {
  // Lets the UI show "Live" vs "Demo" without exposing any provider details.
  return Response.json({ live: resolveProvider() !== null });
}

export async function POST(req: Request) {
  let body: { messages?: ChatMessage[]; section?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const section = body.section ?? 'fact-check';
  const history = (body.messages ?? [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim() !== '')
    .map((m) => ({ role: m.role, content: m.content }));

  if (history.length === 0) {
    return Response.json({ error: 'No message provided.' }, { status: 400 });
  }

  const resolved = resolveProvider();
  const system = buildSystemPrompt(section);
  const lastUser = [...history].reverse().find((m) => m.role === 'user')?.content ?? '';

  const signal = req.signal;

  const stream = new ReadableStream({
    async start(controller) {
      try {
        if (!resolved) {
          await streamDemo(controller, demoAnswer(section, lastUser));
        } else if (resolved.provider === 'openai') {
          await streamOpenAI(controller, resolved, system, history, signal);
        } else if (resolved.provider === 'anthropic') {
          await streamAnthropic(controller, resolved, system, history, signal);
        } else {
          await streamGemini(controller, resolved, system, history, signal);
        }
      } catch (err) {
        // Client disconnect / abort is expected — don't treat as an error.
        if (signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
          return;
        }
        const msg = err instanceof Error ? err.message : 'Unknown error';
        console.error('[fact-check] provider error:', msg);
        try {
          controller.enqueue(
            encoder.encode(
              `\n\n⚠️ Sorry — I ran into a problem reaching the AI service. Please try again in a moment.`,
            ),
          );
        } catch { /* client already disconnected */ }
      } finally {
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
