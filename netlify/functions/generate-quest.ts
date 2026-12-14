import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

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

const MODEL_FALLBACKS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash-lite', 'gemini-1.5-flash'];

function isModelNotFoundError(err: unknown): boolean {
  const e = err as { status?: number; code?: string; message?: string } | undefined;
  const msg = (e?.message ?? String(err)).toLowerCase();
  const code = e?.code;
  const status = e?.status;
  return (
    code === 'unknown_model' ||
    status === 404 ||
    /unknown_model|model not found|unsupported model|unable to find suitable provider/i.test(msg)
  );
}

async function generateContentWithFallback(
  ai: GoogleGenAI,
  contents: any,
  config?: any,
): Promise<{ text?: string }> {
  let lastError: unknown;
  for (const model of MODEL_FALLBACKS) {
    try {
      return await withRetry(() => ai.models.generateContent({ model, contents, config }), 3);
    } catch (err) {
      lastError = err;
      if (isModelNotFoundError(err)) continue;
      throw err;
    }
  }
  throw lastError;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured.');
  }
  const config: { apiKey: string; baseUrl?: string; httpOptions?: { headers: Record<string, string> } } = {
    apiKey,
  };
  if (process.env.GEMINI_BASE_URL) {
    config.baseUrl = process.env.GEMINI_BASE_URL;
  } else {
    config.httpOptions = { headers: { 'User-Agent': 'aistudio-build' } };
  }
  return new GoogleGenAI(config);
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (isModelNotFoundError(err)) throw err;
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
  ai: GoogleGenAI,
  demon: GeneratedDemon,
  subjectContext: string,
): Promise<GeneratedDemon> {
  try {
    const response = await generateContentWithFallback(ai, [
        `Rewrite this quiz trial so it tests direct subject-matter knowledge with ZERO references to documents, pages, slides, notes, or text.`,
        `Original question: ${demon.question}`,
        `Original options: ${demon.options.join(' | ')}`,
        `Original hint: ${demon.hint}`,
        `Domain context: ${subjectContext.slice(0, 1800)}`,
      ].join('\n'), {
        systemInstruction: ANTI_META_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctIndex: { type: Type.INTEGER },
            hint: { type: Type.STRING },
          },
          required: ['question', 'options', 'correctIndex', 'hint'],
        },
      });
    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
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
  ai: GoogleGenAI,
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

  const prompt = [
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
  ].join('\n');

  const response = await generateContentWithFallback(ai, prompt, {
    systemInstruction: ANTI_META_SYSTEM_INSTRUCTION,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        sageTitle: {
          type: Type.STRING,
          description: `Title formatted as "Chapter ${section.sectionIndex}: Sage of <Subject Topic>"`,
        },
        sageBlessingText: {
          type: Type.STRING,
          description: 'A 1-2 sentence inspiring blessing from the Ancient Sage to King Aldric.',
        },
        sourceRange: {
          type: Type.STRING,
          description: '2-4 word summary of the core domain topics in this chapter.',
        },
        demons: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              role: { type: Type.STRING },
              sourceRef: {
                type: Type.STRING,
                description: 'Short 1-3 word subject subtopic (never Page X or Slide X).',
              },
              question: { type: Type.STRING },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              correctIndex: { type: Type.INTEGER },
              hint: { type: Type.STRING },
              passLine: { type: Type.STRING },
            },
            required: [
              'name',
              'role',
              'sourceRef',
              'question',
              'options',
              'correctIndex',
              'hint',
              'passLine',
            ],
          },
        },
      },
      required: ['sageTitle', 'sageBlessingText', 'sourceRange', 'demons'],
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as {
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
      return violated ? rewriteMetaDemon(ai, demon, combinedText) : Promise.resolve(demon);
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

async function generateQuestTitle(ai: GoogleGenAI, fileName: string, chapters: GeneratedChapter[]) {
  const chapterSummary = chapters.map((c) => c.sageTitle).join(', ');
  try {
    const response = await generateContentWithFallback(ai, `Create a short, evocative 3-7 word fantasy quest title for a study game covering these chapters: ${chapterSummary}. Return ONLY the title string, no quotes.`);
    const text = (response.text ?? '').replace(/^["']|["']$/g, '').trim();
    return text || `Chronicles of ${fileName.replace(/\.[^.]+$/, '')}`;
  } catch {
    return `Chronicles of ${fileName.replace(/\.[^.]+$/, '')}`;
  }
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let ai: GoogleGenAI | undefined = undefined;
  try {
    const body = (await req.json()) as GenerateQuestBody;
    const fileName = typeof body.fileName === 'string' ? body.fileName.trim() : 'Study_Notes';
    const sections = Array.isArray(body.sections) ? body.sections : [];

    if (sections.length === 0) {
      return new Response(JSON.stringify({ error: 'No parsed document sections were provided.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const url = new URL(req.url);
    if (url.searchParams.get('debug') === 'models') {
      const ai = getGeminiClient();
      try {
        const models = await ai.models.list();
        const modelIds = (models as { models?: Array<{ name?: string }> }).models?.map((m) => m.name) || [];
        return new Response(JSON.stringify({ models: modelIds }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    ai = getGeminiClient();
    const totalChapters = sections.length;

    const chapters: GeneratedChapter[] = new Array(totalChapters);
    const concurrency = 3;

    for (let i = 0; i < totalChapters; i += concurrency) {
      const batch = sections.slice(i, i + concurrency);
      const results = await Promise.all(
        batch.map((sec, offset) =>
          generateChapterFromSection(
            ai!,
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

    const questTitle = await generateQuestTitle(ai!, fileName, chapters);

    return new Response(JSON.stringify({
      questTitle,
      documentName: fileName,
      totalSourceUnits:
        typeof body.totalUnits === 'number'
          ? body.totalUnits
          : sections.reduce((sum, s) => sum + s.units.length, 0),
      chapters,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const errObj = error as { status?: number; message?: string };
    let message =
      errObj?.message || 'Failed to generate quest trials from your study document.';
    const status = typeof errObj?.status === 'number' && errObj.status >= 400 ? errObj.status : 500;
    try {
      if (ai) {
        const models = await ai.models.list();
        const modelIds = (models as { models?: Array<{ name?: string }> }).models?.map((m) => m.name) || [];
        message += ` | Supported models: ${modelIds.join(', ')}`;
      }
    } catch {
      // ignore model-list errors
    }
    return new Response(JSON.stringify({ error: message }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
