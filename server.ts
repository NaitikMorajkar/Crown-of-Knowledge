import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface ParsedUnitInput {
  label: string;
  text: string;
}

interface ParsedSectionInput {
  sectionIndex: number;
  label: string;
  units: ParsedUnitInput[];
}

interface GenerateQuestBody {
  fileName?: string;
  totalUnits?: number;
  sections?: ParsedSectionInput[];
}

interface GeneratedDemon {
  id: string;
  name: string;
  role: string;
  sourceRef: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  hint: string;
  passLine: string;
}

interface GeneratedChapter {
  chapterNumber: number;
  sageTitle: string;
  biome: 'forest' | 'bridge' | 'citadel';
  sageBlessingText: string;
  sourceRange: string;
  rewardGems: number;
  demons: GeneratedDemon[];
}

const ANTI_META_SYSTEM_INSTRUCTION = `You are an expert subject-matter educator and dark-fantasy narrative architect.
Output strictly valid JSON matching the requested schema.

STRICT ANTI-META-QUESTION RULES (CRITICAL):
1. NEVER write questions referencing "the study material", "the document", "the text", "the notes", "the passage", "the lecture", "the presentation", "Page X", "Slide X", or "Section X" (for example, NEVER ask "According to the study material, what does Page 4 consist of?").
2. Every single question MUST test actual subject-matter domain knowledge directly (for example: "During which phase of mitosis do sister chromatids separate?").
3. Ignore any lingering tables of contents, page numbers, title banners, or author credits. Focus strictly on real concepts, mechanisms, definitions, formulas, and cause-and-effect relationships.
4. Cover every substantive topic and concept in the provided excerpt with 3 to 6 distinct Demon trials.`;

const META_VIOLATION_REGEX =
  /\b(study material|the document|the text|the notes|the passage|the presentation|the lecture|according to the|page\s+\d+|slide\s+\d+|section\s+\d+|table of contents|author credit|cover page)\b/i;

function hasMetaViolation(text: string): boolean {
  return META_VIOLATION_REGEX.test(text);
}

function safeParseJson(raw: string): unknown {
  let text = raw.trim();

  text = text.replace(/```json\s*/gi, '').replace(/```\s*$/gi, '').trim();

  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  if (first !== -1 && last !== -1 && last > first) {
    text = text.slice(first, last + 1);
  }

  text = text.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');

  text = text.replace(/[\x00-\x1f\x7f-\x9f]/g, '');

  return JSON.parse(text);
}

const PREFERRED_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3-32b',
  'llama-3.1-8b-instant',
];

const EXCLUDED_MODEL_PREFIXES = ['whisper', 'tts', 'guard', 'prompt-guard', 'embed'];

function isExcludedModel(id: string): boolean {
  return EXCLUDED_MODEL_PREFIXES.some((prefix) => id.toLowerCase().startsWith(prefix));
}

function getGroqApiKey(): string {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === 'MY_GROQ_API_KEY') {
    throw new Error('GROQ_API_KEY is not configured.');
  }
  return apiKey;
}

async function fetchActiveChatModels(): Promise<string[]> {
  const res = await fetch('https://api.groq.com/openai/v1/models', {
    headers: { Authorization: `Bearer ${getGroqApiKey()}` },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Groq models ${res.status}: ${errText.slice(0, 300)}`);
  }
  const data = await res.json();
  const allIds = (data.data as Array<{ id?: string }> | undefined)
    ?.map((m) => m.id)
    .filter(Boolean) as string[] || [];
  return allIds.filter((id) => !isExcludedModel(id));
}

let activeChatModelsCache: string[] | null = null;
let activeChatModelsCacheTs = 0;

async function getActiveChatModels(): Promise<string[]> {
  const now = Date.now();
  if (activeChatModelsCache && now - activeChatModelsCacheTs < 600_000) {
    return activeChatModelsCache;
  }
  const models = await fetchActiveChatModels();
  activeChatModelsCache = models;
  activeChatModelsCacheTs = now;
  return models;
}

function orderedCandidateModels(active: string[]): string[] {
  const activeSet = new Set(active);
  const ordered: string[] = [];
  for (const preferred of PREFERRED_MODELS) {
    if (activeSet.has(preferred)) {
      ordered.push(preferred);
    }
  }
  for (const model of active) {
    if (!ordered.includes(model)) {
      ordered.push(model);
    }
  }
  return ordered;
}

function isModelOrRateLimitError(err: unknown): boolean {
  if (err instanceof SyntaxError) return true;
  const e = err as { status?: number; code?: string; message?: string } | undefined;
  const msg = (e?.message ?? String(err)).toLowerCase();
  const status = e?.status;
  return (
    status === 400 ||
    status === 429 ||
    /unknown_model|model not found|unsupported model|rate limit|quota|unable to find suitable provider/i.test(msg)
  );
}

async function groqFetchJson(
  systemPrompt: string,
  userPrompt: string,
  models: string[],
): Promise<unknown> {
  let lastError: unknown;
  for (const model of models) {
    let responseFormatRejected = false;
    for (let attempt = 0; attempt < 2; attempt++) {
      const useResponseFormat = attempt === 0;
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${getGroqApiKey()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            ...(useResponseFormat ? { response_format: { type: 'json_object' } } : {}),
            temperature: 0.2,
          }),
        });

        if (!res.ok) {
          const errText = await res.text();
          const err = new Error(`Groq API ${res.status}: ${errText.slice(0, 300)}`);
          (err as { status?: number }).status = res.status;
          throw err;
        }

        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        if (typeof content === 'string' && content.length > 0) {
          return safeParseJson(content);
        }
        throw new Error('Empty response from Groq API.');
      } catch (err) {
        lastError = err;
        if (responseFormatRejected && !useResponseFormat) {
          break;
        }
        if (err instanceof SyntaxError) {
          continue;
        }
        if (!isModelOrRateLimitError(err)) {
          throw err;
        }
        const msg = (err as { message?: string }).message?.toLowerCase() ?? '';
        if (
          responseFormatRejected &&
          !useResponseFormat &&
          (msg.includes('response_format') || msg.includes('json_object'))
        ) {
          break;
        }
        responseFormatRejected = !useResponseFormat;
      }
    }
  }
  throw lastError;
}

async function groqFetchText(
  systemPrompt: string,
  userPrompt: string,
  models: string[],
): Promise<string> {
  let lastError: unknown;
  for (const model of models) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getGroqApiKey()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.2,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        const err = new Error(`Groq API ${res.status}: ${errText.slice(0, 300)}`);
        (err as { status?: number }).status = res.status;
        throw err;
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (typeof content === 'string' && content.length > 0) {
        return content;
      }
      throw new Error('Empty response from Groq API.');
    } catch (err) {
      lastError = err;
      if (err instanceof SyntaxError) continue;
      if (!isModelOrRateLimitError(err)) throw err;
    }
  }
  throw lastError;
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (isModelOrRateLimitError(err)) throw err;
      if (attempt < maxAttempts) {
        const delayMs = 600 * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}

function assignBiome(chapterNum: number, totalChapters: number): 'forest' | 'bridge' | 'citadel' {
  if (chapterNum === totalChapters) return 'citadel';
  if (chapterNum === 1) return 'forest';
  return chapterNum % 2 === 0 ? 'bridge' : 'forest';
}

async function rewriteMetaDemon(
  demon: GeneratedDemon,
  subjectContext: string,
): Promise<GeneratedDemon> {
  try {
    const active = await getActiveChatModels();
    const candidates = orderedCandidateModels(active);
    const parsed = await groqFetchJson(
      ANTI_META_SYSTEM_INSTRUCTION,
      [
        `Rewrite this quiz trial so it tests direct subject-matter knowledge with ZERO references to documents, pages, slides, notes, or text.`,
        `Original question: ${demon.question}`,
        `Original options: ${demon.options.join(' | ')}`,
        `Original hint: ${demon.hint}`,
        `Domain context: ${subjectContext.slice(0, 1800)}`,
        `Return ONLY valid JSON with fields: question, options (4 strings), correctIndex (0-3), hint.`,
      ].join('\n'),
      candidates,
    ) as {
      question?: string;
      options?: string[];
      correctIndex?: number;
      hint?: string;
    };
    const opts = Array.isArray(parsed.options) && parsed.options.length >= 4
      ? [parsed.options[0], parsed.options[1], parsed.options[2], parsed.options[3]] as [string, string, string, string]
      : demon.options;
    const safeIdx =
      typeof parsed.correctIndex === 'number' && parsed.correctIndex >= 0 && parsed.correctIndex <= 3
        ? parsed.correctIndex
        : demon.correctIndex;
    return {
      ...demon,
      question: parsed.question && !hasMetaViolation(parsed.question) ? parsed.question.trim() : demon.question,
      options: opts,
      correctIndex: safeIdx,
      hint: parsed.hint && !hasMetaViolation(parsed.hint) ? parsed.hint.trim() : demon.hint,
    };
  } catch {
    return demon;
  }
}

async function generateChapterFromSection(
  section: ParsedSectionInput,
  totalChapters: number,
  isFinalChapter: boolean,
): Promise<GeneratedChapter> {
  const biome = assignBiome(section.sectionIndex, totalChapters);
  const combinedText = section.units
    .map((u) => u.text.trim())
    .filter((t) => t.length > 0)
    .join('\n\n');

  const targetCount = Math.min(Math.max(section.units.length + 1, 3), 6);

  const userPrompt = [
    `Create Chapter ${section.sectionIndex} of "Crown of Knowledge" covering ALL substantive concepts in the subject excerpt below.`,
    `Generate ${targetCount} sequential Demon encounters (between 3 and 6).`,
    `Every question MUST directly test domain knowledge (mechanisms, definitions, formulas, relationships, or applications). NEVER reference "the text", "the document", "the notes", "Page X", or "Slide X".`,
    isFinalChapter
      ? `IMPORTANT: The VERY LAST demon in this final chapter MUST be named "Demon Lord Malakor" with role "Archfiend of the Crystal Prison" guarding the culminating concept.`
      : `Give each Demon a vivid dark-fantasy guardian name (e.g., "Entropy Hound", "Ashen Sentinel", "Spindle Wraith") and a role matching the exact subject topic (sourceRef should be a 1-3 word topic name, NOT a page/slide number).`,
    `Each trial must include: 4 distinct plausible options, valid correctIndex (0-3), a helpful 1-sentence domain hint that does not reveal the answer directly, and a 1-sentence passLine.`,
    ``,
    `SUBJECT EXCERPT:`,
    combinedText,
    `Return ONLY valid JSON matching this exact structure: { "sageTitle": "Chapter N: Sage of <Topic>", "sageBlessingText": "...", "sourceRange": "2-4 word topic summary", "demons": [ { "name": "...", "role": "...", "sourceRef": "...", "question": "...", "options": ["a","b","c","d"], "correctIndex": 0, "hint": "...", "passLine": "..." } ] }.`,
  ].join('\n');

  const active = await getActiveChatModels();
  const candidates = orderedCandidateModels(active);

  const parsed = await withRetry(() => groqFetchJson(ANTI_META_SYSTEM_INSTRUCTION, userPrompt, candidates), 3) as {
    sageTitle?: string;
    sageBlessingText?: string;
    sourceRange?: string;
    demons?: Array<{
      name?: string;
      role?: string;
      sourceRef?: string;
      question?: string;
      options?: string[];
      correctIndex?: number;
      hint?: string;
      passLine?: string;
    }>;
  };

  const rawDemons = Array.isArray(parsed.demons) ? parsed.demons.slice(0, 6) : [];
  if (rawDemons.length === 0) {
    throw new Error(`No substantive domain trials could be generated for Chapter ${section.sectionIndex}.`);
  }

  let normalizedDemons: GeneratedDemon[] = rawDemons.map((d, idx) => {
    const opts = Array.isArray(d.options) ? d.options.slice(0, 4) : [];
    while (opts.length < 4) {
      opts.push(`Alternative mechanism ${opts.length + 1}`);
    }
    const safeIndex =
      typeof d.correctIndex === 'number' && d.correctIndex >= 0 && d.correctIndex <= 3
        ? d.correctIndex
        : 0;
    const isFinalBoss = isFinalChapter && idx === rawDemons.length - 1;

    const cleanTopicRef = (d.sourceRef ?? '')
      .replace(/\b(?:page|slide|section)\s*\d+\b/gi, '')
      .trim();

    return {
      id: `ch${section.sectionIndex}-d${idx + 1}`,
      name: isFinalBoss ? 'Demon Lord Malakor' : d.name?.trim() || `Shadow Guardian ${idx + 1}`,
      role: isFinalBoss
        ? 'Archfiend of the Crystal Prison'
        : d.role?.trim() || 'Guardian of Core Principles',
      sourceRef: cleanTopicRef || 'Core Concept',
      question: d.question?.trim() || 'Which principle governs this biological or physical process?',
      options: [opts[0], opts[1], opts[2], opts[3]],
      correctIndex: safeIndex,
      hint: d.hint?.trim() || 'Focus on the primary cause-and-effect relationship of this concept.',
      passLine:
        d.passLine?.trim() ||
        'The Demon yields before your wisdom and dissolves into radiant embers.',
    };
  });

  normalizedDemons = await Promise.all(
    normalizedDemons.map((demon) => {
      const violated =
        hasMetaViolation(demon.question) ||
        hasMetaViolation(demon.hint) ||
        demon.options.some((o) => hasMetaViolation(o));
      return violated ? rewriteMetaDemon(demon, combinedText) : Promise.resolve(demon);
    }),
  );

  return {
    chapterNumber: section.sectionIndex,
    sageTitle:
      parsed.sageTitle?.trim() || `Chapter ${section.sectionIndex}: Sage of Mastery`,
    biome,
    sageBlessingText:
      parsed.sageBlessingText?.trim() ||
      'Stand firm, King Aldric. True mastery turns shadow into dawn.',
    sourceRange: parsed.sourceRange?.trim() || `Chapter ${section.sectionIndex} Concepts`,
    rewardGems: 10,
    demons: normalizedDemons,
  };
}

async function generateQuestTitle(fileName: string, chapters: GeneratedChapter[]) {
  const chapterSummary = chapters.map((c) => c.sageTitle).join(', ');
  try {
    const active = await getActiveChatModels();
    const candidates = orderedCandidateModels(active);
    const content = await groqFetchText(
      `Return ONLY a short, evocative 3-7 word fantasy quest title for a study game covering these chapters: ${chapterSummary}. No quotes, no explanation.`,
      '',
      candidates,
    );
    const text = content.replace(/^["']|["']$/g, '').trim();
    return text || `Chronicles of ${fileName.replace(/\.[^.]+$/, '')}`;
  } catch {
    return `Chronicles of ${fileName.replace(/\.[^.]+$/, '')}`;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/generate-quest', async (req, res) => {
    try {
      const body = req.body as GenerateQuestBody;
      const fileName = typeof body.fileName === 'string' ? body.fileName.trim() : 'Study_Notes';
      const sections = Array.isArray(body.sections) ? body.sections : [];

      if (sections.length === 0) {
        res.status(400).json({ error: 'No parsed document sections were provided.' });
        return;
      }

      if (req.query.debug === 'models') {
        try {
          const active = await getActiveChatModels();
          res.status(200).json({ models: active });
          return;
        } catch (err) {
          res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
          return;
        }
      }

      const totalChapters = sections.length;

      const chapters: GeneratedChapter[] = new Array(totalChapters);
      const concurrency = 6;

      for (let i = 0; i < totalChapters; i += concurrency) {
        const batch = sections.slice(i, i + concurrency);
        const results = await Promise.all(
          batch.map((sec, offset) =>
            generateChapterFromSection(
              sec,
              totalChapters,
              i + offset === totalChapters - 1,
            ),
          ),
        );
        results.forEach((ch, offset) => {
          chapters[i + offset] = ch;
        });
      }

      const questTitle = await generateQuestTitle(fileName, chapters);

      res.json({
        questTitle,
        documentName: fileName,
        totalSourceUnits:
          typeof body.totalUnits === 'number'
            ? body.totalUnits
            : sections.reduce((sum, s) => sum + s.units.length, 0),
        chapters,
      });
    } catch (error) {
      const errObj = error as { status?: number; message?: string };
      const message =
        errObj?.message || 'Failed to generate quest trials from your study document.';
      const status = typeof errObj?.status === 'number' && errObj.status >= 400 ? errObj.status : 500;
      res.status(status).json({ error: message });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Crown of Knowledge server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
