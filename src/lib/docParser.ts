import JSZip from 'jszip';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import type { ParsedDocumentResult, ParsedSection, ParsedUnit } from './types';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

function cleanRawLine(line: string): string {
  return line
    .replace(/\[\s*(?:page|slide|section)\s*\d+\s*\]/gi, '')
    .replace(/\b(?:page|slide)\s+\d+(?:\s*(?:of|\/)\s*\d+)?\b/gi, '')
    .replace(/\bcopyright\s*(?:©|\(c\))?\s*\d{4}.*$/i, '')
    .replace(/\ball rights reserved\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripRepeatedHeadersAndFooters(rawPages: string[][]): string[] {
  const lineFreq = new Map<string, number>();

  for (const lines of rawPages) {
    const uniqueLines = new Set(
      lines.map((l) => cleanRawLine(l)).filter((l) => l.length > 0 && l.length <= 90),
    );
    uniqueLines.forEach((line) => {
      lineFreq.set(line, (lineFreq.get(line) ?? 0) + 1);
    });
  }

  const repeatThreshold = Math.max(3, Math.ceil(rawPages.length * 0.45));

  return rawPages.map((lines) => {
    const kept = lines
      .map((l) => cleanRawLine(l))
      .filter((cleaned) => {
        if (!cleaned) return false;
        if (/^\d{1,4}$/.test(cleaned)) return false;
        if (rawPages.length >= 3 && (lineFreq.get(cleaned) ?? 0) >= repeatThreshold) {
          return false;
        }
        return true;
      });
    return kept.join(' ').replace(/\s+/g, ' ').trim();
  });
}

function isBoilerplateUnit(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 35) return true;

  const lower = trimmed.toLowerCase();
  const wordCount = trimmed.split(/\s+/).length;

  const boilerplateSignals = [
    'table of contents',
    'thank you for listening',
    'thank you!',
    'any questions?',
    'questions & answers',
    'q & a',
    'references cited',
    'bibliography',
    'syllabus & schedule',
    'course outline',
    'lecture agenda',
  ];

  if (wordCount < 30 && boilerplateSignals.some((sig) => lower.includes(sig))) {
    return true;
  }

  // Detect pure cover page / author credit slides with very low substantive content
  if (
    wordCount < 18 &&
    (/\b(prof\.|professor|dr\.|presented by|prepared by|university|department of)\b/i.test(lower) ||
      /\b(spring|fall|winter|summer)\s+20\d{2}\b/i.test(lower))
  ) {
    return true;
  }

  return false;
}

function groupUnitsIntoSections(units: ParsedUnit[], chunkSize = 3): ParsedSection[] {
  const substantive = units.filter((u) => !isBoilerplateUnit(u.text));
  const pool = substantive.length > 0 ? substantive : units.filter((u) => u.text.trim().length > 0);

  if (pool.length === 0) {
    throw new Error('No substantive study content could be extracted from this file.');
  }

  const sections: ParsedSection[] = [];
  for (let i = 0; i < pool.length; i += chunkSize) {
    const slice = pool.slice(i, i + chunkSize);
    const firstLabel = slice[0].label;
    const lastLabel = slice[slice.length - 1].label;
    const label = slice.length === 1 ? firstLabel : `${firstLabel} – ${lastLabel}`;
    sections.push({
      sectionIndex: sections.length + 1,
      label,
      units: slice,
    });
  }
  return sections;
}

async function parsePdf(file: File): Promise<ParsedUnit[]> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const rawPages: string[][] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = '';

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const str = item.str;
      if (str.trim().length > 0) {
        currentLine += (currentLine ? ' ' : '') + str;
      }
      if ('hasEOL' in item && item.hasEOL && currentLine.trim()) {
        lines.push(currentLine.trim());
        currentLine = '';
      }
    }
    if (currentLine.trim()) {
      lines.push(currentLine.trim());
    }
    rawPages.push(lines);
  }

  const cleanedPages = stripRepeatedHeadersAndFooters(rawPages);
  return cleanedPages.map((text, idx) => ({
    label: `Topic ${idx + 1}`,
    text,
  }));
}

async function parseDocx(file: File): Promise<ParsedUnit[]> {
  const buffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  const raw = result.value.replace(/\r\n/g, '\n').trim();
  if (!raw) {
    throw new Error('This DOCX document appears to be empty.');
  }

  const paragraphs = raw
    .split(/\n+/)
    .map((p) => cleanRawLine(p))
    .filter((p) => p.length > 0 && !/^\d{1,4}$/.test(p));

  const units: ParsedUnit[] = [];
  let currentChunk = '';
  let topicNum = 1;

  for (const para of paragraphs) {
    if (currentChunk.length > 0 && currentChunk.length + para.length > 950) {
      units.push({
        label: `Topic ${topicNum}`,
        text: currentChunk.trim(),
      });
      topicNum += 1;
      currentChunk = para;
    } else {
      currentChunk += (currentChunk ? '\n' : '') + para;
    }
  }

  if (currentChunk.trim().length > 0) {
    units.push({
      label: `Topic ${topicNum}`,
      text: currentChunk.trim(),
    });
  }

  return units;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

async function parsePptx(file: File): Promise<ParsedUnit[]> {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  const slideEntries: Array<{ num: number; path: string }> = [];

  zip.forEach((relativePath) => {
    const match = /^ppt\/slides\/slide(\d+)\.xml$/i.exec(relativePath);
    if (match) {
      slideEntries.push({
        num: Number.parseInt(match[1], 10),
        path: relativePath,
      });
    }
  });

  slideEntries.sort((a, b) => a.num - b.num);
  if (slideEntries.length === 0) {
    throw new Error('No slides found inside this PPTX presentation.');
  }

  const rawSlides: string[][] = [];
  for (const entry of slideEntries) {
    const xml = await zip.file(entry.path)?.async('string');
    if (!xml) {
      rawSlides.push([]);
      continue;
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, 'application/xml');
    const paraNodes = Array.from(doc.getElementsByTagNameNS('*', 'p'));
    let lines = paraNodes
      .map((pNode) =>
        Array.from(pNode.getElementsByTagNameNS('*', 't'))
          .map((t) => t.textContent ?? '')
          .join(' ')
          .trim(),
      )
      .filter((t) => t.length > 0);

    if (lines.length === 0) {
      const fallbackMatches = xml.match(/<a:t[^>]*>([^<]*)<\/a:t>/g) ?? [];
      lines = fallbackMatches
        .map((m) => decodeXmlEntities(m.replace(/<\/?a:t[^>]*>/g, '')).trim())
        .filter((t) => t.length > 0);
    }

    rawSlides.push(lines);
  }

  const cleanedSlides = stripRepeatedHeadersAndFooters(rawSlides);
  return cleanedSlides.map((text, idx) => ({
    label: `Concept ${idx + 1}`,
    text,
  }));
}

async function parseTextFile(file: File): Promise<ParsedUnit[]> {
  const raw = (await file.text()).trim();
  if (!raw) {
    throw new Error('This text file appears to be empty.');
  }
  const paragraphs = raw
    .split(/\n{2,}/)
    .map((p) => cleanRawLine(p))
    .filter((p) => p.length > 0);

  const units: ParsedUnit[] = [];
  let current = '';
  let idx = 1;
  for (const p of paragraphs) {
    if (current.length > 0 && current.length + p.length > 950) {
      units.push({ label: `Topic ${idx}`, text: current.trim() });
      idx += 1;
      current = p;
    } else {
      current += (current ? '\n\n' : '') + p;
    }
  }
  if (current.trim().length > 0) {
    units.push({ label: `Topic ${idx}`, text: current.trim() });
  }
  return units;
}

export async function parseStudyDocument(file: File): Promise<ParsedDocumentResult> {
  const lower = file.name.toLowerCase();
  let units: ParsedUnit[] = [];
  let fileType: ParsedDocumentResult['fileType'] = 'pdf';

  if (lower.endsWith('.pdf')) {
    fileType = 'pdf';
    units = await parsePdf(file);
  } else if (lower.endsWith('.docx')) {
    fileType = 'docx';
    units = await parseDocx(file);
  } else if (lower.endsWith('.pptx')) {
    fileType = 'pptx';
    units = await parsePptx(file);
  } else if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    fileType = 'txt';
    units = await parseTextFile(file);
  } else {
    throw new Error('Unsupported file format. Please upload a .pdf, .docx, or .pptx file.');
  }

  const sections = groupUnitsIntoSections(units, 3);
  return {
    fileName: file.name,
    fileType,
    totalUnits: sections.reduce((sum, s) => sum + s.units.length, 0),
    sections,
  };
}
