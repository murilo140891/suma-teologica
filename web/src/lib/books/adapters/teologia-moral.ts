import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { Marked } from 'marked';
import type {
  BookAdapter,
  BookMeta,
  BookPageData,
  BreadcrumbItem,
  ParsedSection,
  ReferenceIndexEntry,
  TreeNode,
  TreeNodeKind,
} from '../types';

const BOOK_ID = 'teologia-moral-santo-afonso';
const BOOK_ENTRY = `/${BOOK_ID}`;
const GLOSSARY_PATH = `${BOOK_ENTRY}/glossario`;

const localMarked = new Marked({
  breaks: false,
  gfm: true,
});

function resolveCorpusRoot(): string | null {
  const candidates = [
    path.resolve(process.cwd(), '..', 'teologia-moral-santo-afonso'),
    path.resolve(process.cwd(), 'teologia-moral-santo-afonso'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir) && fs.existsSync(path.join(dir, 'pt'))) {
      return dir;
    }
  }
  return null;
}

export function hasTeologiaMoralCorpus(): boolean {
  return resolveCorpusRoot() !== null;
}

function applyBase(route: string): string {
  const envBase =
    (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
  const normalizedBase = envBase.endsWith('/') ? envBase : `${envBase}/`;
  const cleanPath = route.startsWith('/') ? route.slice(1) : route;
  return `${normalizedBase}${cleanPath}`;
}

const PART_SPECS = [
  {
    slug: 'prolegomena',
    partCode: 'TM Prol.',
    shortCode: 'Prol.',
    fallbackTitle: 'Prolegômenos',
    fallbackLatin: 'Prolegomena',
    order: 0,
  },
  {
    slug: 'liber-1',
    partCode: 'TM I',
    shortCode: 'L. I',
    fallbackTitle: 'Livro I — Da Regra dos Atos Humanos',
    fallbackLatin: 'Liber I — De Regula Actuum Humanorum',
    order: 1,
  },
  {
    slug: 'liber-2',
    partCode: 'TM II',
    shortCode: 'L. II',
    fallbackTitle: 'Livro II — Dos Preceitos das Virtudes Teologais',
    fallbackLatin: 'Liber II — De Praeceptis Virtutum Theologicarum',
    order: 2,
  },
  {
    slug: 'liber-3',
    partCode: 'TM III',
    shortCode: 'L. III',
    fallbackTitle: 'Livro III — Dos Preceitos do Decálogo e da Igreja',
    fallbackLatin: 'Liber III — De Praeceptis Decalogi et Ecclesiae',
    order: 3,
  },
  {
    slug: 'liber-4',
    partCode: 'TM IV',
    shortCode: 'L. IV',
    fallbackTitle:
      'Livro IV — Dos Preceitos Particulares Próprios de Certo Estado dos Homens',
    fallbackLatin:
      'Liber IV — De Praeceptis Particularibus Propriis Certo Hominum Statui',
    order: 4,
  },
  {
    slug: 'liber-5',
    partCode: 'TM V',
    shortCode: 'L. V',
    fallbackTitle: 'Livro V — Da Razão de Conhecer e Discernir os Pecados',
    fallbackLatin: 'Liber V — De Ratione Cognoscendi et Discernendi Peccata',
    order: 5,
  },
  {
    slug: 'liber-6',
    partCode: 'TM VI',
    shortCode: 'L. VI',
    fallbackTitle: 'Livro VI — Dos Sacramentos',
    fallbackLatin: 'Liber VI — De Sacramentis',
    order: 6,
  },
  {
    slug: 'liber-7',
    partCode: 'TM VII',
    shortCode: 'L. VII',
    fallbackTitle: 'Livro VII — Das Censuras Eclesiásticas e Irregularidades',
    fallbackLatin: 'Liber VII — De Censuris et Irregularitatibus',
    order: 7,
  },
  {
    slug: 'praxis-confessarii',
    partCode: 'TM Prax.',
    shortCode: 'Prax.',
    fallbackTitle: 'Prática do Confessor',
    fallbackLatin: 'Praxis Confessarii',
    order: 8,
  },
  {
    slug: 'examen-ordinandorum',
    partCode: 'TM Exam.',
    shortCode: 'Exam.',
    fallbackTitle: 'Exame dos Ordenandos',
    fallbackLatin: 'Examen Ordinandorum',
    order: 9,
  },
  {
    slug: 'indices-generales',
    partCode: 'TM Índ.',
    shortCode: 'Índ.',
    fallbackTitle: 'Índices Gerais e Errata',
    fallbackLatin: 'Indices Generales',
    order: 10,
  },
] as const;

const TREATY_CHILD_ORDER_OVERRIDES: Record<string, string[]> = {
  'liber-3/tractatus-2-de-secundo-praecepto': [
    'caput-1',
    'appendix-epistola-responsiva',
    'caput-2',
    'appendix-de-adjuratione',
    'caput-3',
  ],
};

const APPENDIX_REF_LABELS: Record<string, { ref: string; code: string }> = {
  'appendix-1-de-dispensationibus': { ref: 'app. 1', code: 'App. 1' },
  'appendix-2-de-privilegiis': { ref: 'app. 2', code: 'App. 2' },
  'appendix-3-de-prohibitione-librorum': { ref: 'app. 3', code: 'App. 3' },
  'appendix-epistola-responsiva': { ref: 'app. Ep. Resp.', code: 'Ep. Resp.' },
  'appendix-de-adjuratione': { ref: 'app. Adj.', code: 'Adj.' },
  'appendix-editoris': { ref: 'app. Ed.', code: 'App. Ed.' },
  'appendix-de-confessariis-sollicitantibus': { ref: 'app. Conf. Soll.', code: 'App. Conf.' },
};

const EMBEDDED_FOOTER_RE =
  /\n+---\s*\n+\[[^\n]+\]\([^\n]+\)(?:\s*·\s*\[[^\n]+\]\([^\n]+\))*\s*$/;

const ROMAN_NUMERALS: [number, string][] = [
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

function toRoman(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return String(num);
  let n = Math.floor(num);
  let out = '';
  for (const [val, sym] of ROMAN_NUMERALS) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeRefKey(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,;:*()\-–—/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugifyId(str: string): string {
  return (
    str
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'secao'
  );
}

function stripInlineMarkdown(str: string): string {
  return str
    .replace(/\*+([^*]+)\*+/g, '$1')
    .replace(/_+([^_]+)_+/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

function stripH1AndFooter(md: string): string {
  let text = md.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  text = text.replace(EMBEDDED_FOOTER_RE, '').trim();
  text = text.replace(/^#\s+[^\n]+\n+/, '');
  return text.trim();
}

function rewriteMdLinks(
  md: string,
  baseLangRelDir: string,
  options?: { unwrapMissingRootDocs?: boolean }
): string {
  return md.replace(
    /(?<!!)\[([^\]]+)\]\(([^)\s]+)\)/g,
    (full, label: string, rawTarget: string) => {
      const target = rawTarget.trim();
      if (
        /^https?:\/\//i.test(target) ||
        /^mailto:/i.test(target) ||
        target.startsWith('#')
      ) {
        return full;
      }

      const [targetPath, hashPart] = target.split('#');
      if (!targetPath.endsWith('.md')) return full;

      const joined = baseLangRelDir
        ? path.posix.normalize(path.posix.join(baseLangRelDir, targetPath))
        : path.posix.normalize(targetPath);

      if (
        options?.unwrapMissingRootDocs &&
        (joined === 'definicoes.md' || joined === 'log.md')
      ) {
        return label;
      }

      let relFromLang = joined;
      if (joined === 'index.md') {
        relFromLang = '';
      } else if (joined.startsWith('pt/')) {
        relFromLang = joined.slice(3);
      } else if (joined.startsWith('la/')) {
        relFromLang = joined.slice(3);
      }

      relFromLang = relFromLang
        .replace(/(?:^|\/)index\.md$/, '')
        .replace(/\.md$/, '')
        .replace(/^\/+|\/+$/g, '');

      const route = relFromLang ? `${BOOK_ENTRY}/${relFromLang}` : BOOK_ENTRY;
      const hash = hashPart ? `#${hashPart}` : '';
      return `[${label}](${applyBase(route)}${hash})`;
    }
  );
}

interface ExtractedFootnotes {
  bodyMd: string;
  defs: Map<string, string>;
}

function extractFootnotes(md: string): ExtractedFootnotes {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const bodyLines: string[] = [];
  const defs = new Map<string, string>();

  let i = 0;
  while (i < lines.length) {
    const defMatch = lines[i].match(/^\[\^([^\]]+)\]:[ \t]*(.*)$/);
    if (!defMatch) {
      bodyLines.push(lines[i]);
      i++;
      continue;
    }

    const id = defMatch[1].trim();
    const contentLines: string[] = [defMatch[2]];
    i++;

    while (i < lines.length) {
      const line = lines[i];
      if (/^(?: {2,}|\t)/.test(line)) {
        contentLines.push(line.replace(/^(?: {1,4}|\t)/, ''));
        i++;
        continue;
      }
      if (line.trim() === '') {
        let j = i + 1;
        while (j < lines.length && lines[j].trim() === '') j++;
        if (j < lines.length && /^(?: {2,}|\t)/.test(lines[j])) {
          while (i < j) {
            contentLines.push('');
            i++;
          }
          continue;
        }
      }
      break;
    }

    defs.set(id, contentLines.join('\n').trim());
  }

  return {
    bodyMd: bodyLines.join('\n').trim(),
    defs,
  };
}

function postProcessHtml(html: string): string {
  return html
    .replace(
      /<blockquote>(\s*<p>\s*<strong>Gloss?a:)/gi,
      '<blockquote class="tm-glosa">$1'
    )
    .replace(/<table>/g, '<div class="table-scroll"><table>')
    .replace(/<\/table>/g, '</table></div>');
}

function renderMarkdownSegment(
  md: string,
  defs: Map<string, string>,
  pfx: string,
  baseLangRelDir: string,
  refCounts: Map<string, number>,
  extraIds?: string[]
): { html: string; usedIds: string[] } {
  const rewritten = rewriteMdLinks(md, baseLangRelDir);
  const placeholders: { token: string; html: string }[] = [];
  const usedIds: string[] = [];
  const usedSet = new Set<string>();

  // Avoid replacing footnote syntax inside fenced code blocks or inline code spans
  const lines = rewritten.split('\n');
  let inFence = false;
  const processedLines = lines.map((line) => {
    if (/^```/.test(line.trim())) {
      inFence = !inFence;
      return line;
    }
    if (inFence) return line;
    const parts = line.split(/(`[^`]*`)/g);
    return parts
      .map((part, idx) => {
        if (idx % 2 === 1) return part; // inline code
        return part.replace(/\[\^([^\]]+)\]/g, (full, rawId: string) => {
          const id = rawId.trim();
          if (!defs.has(id)) return full;
          const slug = slugifyId(id);
          const occ = (refCounts.get(id) ?? 0) + 1;
          refCounts.set(id, occ);
          const refId =
            occ === 1 ? `${pfx}-fnref-${slug}` : `${pfx}-fnref-${slug}-${occ}`;
          if (!usedSet.has(id)) {
            usedSet.add(id);
            usedIds.push(id);
          }
          const token = `TMFNREFTOKEN${placeholders.length}END`;
          placeholders.push({
            token,
            html: `<sup class="tm-fn-ref"><a href="#${pfx}-fn-${slug}" id="${refId}">${escapeHtml(id)}</a></sup>`,
          });
          return token;
        });
      })
      .join('');
  });

  let html = localMarked.parse(processedLines.join('\n')) as string;
  for (const ph of placeholders) {
    html = html.replace(ph.token, ph.html);
  }
  html = postProcessHtml(html);

  const noteIds = [...usedIds];
  if (extraIds) {
    for (const id of extraIds) {
      if (!usedSet.has(id) && defs.has(id)) {
        usedSet.add(id);
        noteIds.push(id);
      }
    }
  }

  if (noteIds.length > 0) {
    const items = noteIds.map((id) => {
      const slug = slugifyId(id);
      const rawDef = rewriteMdLinks(defs.get(id) || '', baseLangRelDir);
      let defHtml = postProcessHtml(localMarked.parse(rawDef) as string).trim();
      const backref =
        refCounts.get(id) && refCounts.get(id)! > 0
          ? ` <a href="#${pfx}-fnref-${slug}" class="tm-fn-backref" aria-label="Voltar ao texto">↩</a>`
          : '';
      if (backref) {
        const lastCloseP = defHtml.lastIndexOf('</p>');
        if (lastCloseP !== -1) {
          defHtml =
            defHtml.slice(0, lastCloseP) + backref + defHtml.slice(lastCloseP);
        } else {
          defHtml += backref;
        }
      }
      return `<li id="${pfx}-fn-${slug}" data-fn-label="${escapeHtml(id)}"><span class="tm-fn-label">${escapeHtml(id)}</span>${defHtml}</li>`;
    });
    html += `\n<section class="tm-footnotes" aria-label="Notas"><ol class="tm-fn-list">\n${items.join('\n')}\n</ol></section>`;
  }

  return { html, usedIds };
}

interface H2Chunk {
  heading?: string;
  body: string;
}

function splitByH2(md: string): H2Chunk[] {
  const regex = /^##\s+(.+)$/gm;
  const matches = [...md.matchAll(regex)];
  if (matches.length === 0) return [{ body: md }];

  const chunks: H2Chunk[] = [];
  const intro = md.slice(0, matches[0].index ?? 0).trim();
  if (intro) {
    chunks.push({ body: intro });
  }
  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const start = (match.index ?? 0) + match[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : md.length;
    chunks.push({
      heading: match[1].trim(),
      body: md.slice(start, end).trim(),
    });
  }
  return chunks;
}

function parseTmSections(
  ptContent: string,
  laContent: string | undefined,
  relPath: string
): ParsedSection[] {
  const ptBaseDir = path.posix.dirname(`pt/${relPath}`);
  const laBaseDir = path.posix.dirname(`la/${relPath}`);

  const ptExtracted = extractFootnotes(stripH1AndFooter(ptContent));
  const laExtracted = laContent
    ? extractFootnotes(stripH1AndFooter(laContent))
    : undefined;

  const ptChunks = splitByH2(ptExtracted.bodyMd);
  const laChunks = laExtracted ? splitByH2(laExtracted.bodyMd) : undefined;
  const ptH2Count = ptChunks.filter((c) => c.heading).length;
  const laH2Count = laChunks ? laChunks.filter((c) => c.heading).length : 0;

  if (ptH2Count >= 2 && laChunks && ptChunks.length === laChunks.length && ptH2Count === laH2Count) {
    const ptRefCounts = new Map<string, number>();
    const laRefCounts = new Map<string, number>();
    const ptUsedAll = new Set<string>();
    const laUsedAll = new Set<string>();
    const sections: ParsedSection[] = [];

    for (let i = 0; i < ptChunks.length; i++) {
      const ptChunk = ptChunks[i];
      const laChunk = laChunks[i];
      const isLast = i === ptChunks.length - 1;
      const ptExtra = isLast
        ? [...ptExtracted.defs.keys()].filter((id) => !ptUsedAll.has(id))
        : undefined;
      const laExtra =
        isLast && laExtracted
          ? [...laExtracted.defs.keys()].filter((id) => !laUsedAll.has(id))
          : undefined;

      const ptRes = renderMarkdownSegment(
        ptChunk.body,
        ptExtracted.defs,
        `pt-s${i}`,
        ptBaseDir,
        ptRefCounts,
        ptExtra
      );
      ptRes.usedIds.forEach((id) => ptUsedAll.add(id));

      const laRes = laExtracted
        ? renderMarkdownSegment(
            laChunk.body,
            laExtracted.defs,
            `la-s${i}`,
            laBaseDir,
            laRefCounts,
            laExtra
          )
        : undefined;
      laRes?.usedIds.forEach((id) => laUsedAll.add(id));

      const cleanTitle = ptChunk.heading
        ? stripInlineMarkdown(ptChunk.heading)
        : 'Introdução';
      const cleanLatin = laChunk.heading
        ? stripInlineMarkdown(laChunk.heading)
        : undefined;

      sections.push({
        id: ptChunk.heading ? slugifyId(cleanTitle).slice(0, 48) : 'intro',
        kind: 'body',
        title: cleanTitle,
        latinLabel: cleanLatin,
        ptHtml: ptRes.html,
        laHtml: laRes?.html,
      });
    }

    return sections;
  }

  // Fallback: single body section so zero PT or LA content is ever dropped
  const ptRefCounts = new Map<string, number>();
  const ptRes = renderMarkdownSegment(
    ptExtracted.bodyMd,
    ptExtracted.defs,
    'pt',
    ptBaseDir,
    ptRefCounts,
    [...ptExtracted.defs.keys()]
  );

  let laHtml: string | undefined;
  if (laExtracted) {
    const laRefCounts = new Map<string, number>();
    const laRes = renderMarkdownSegment(
      laExtracted.bodyMd,
      laExtracted.defs,
      'la',
      laBaseDir,
      laRefCounts,
      [...laExtracted.defs.keys()]
    );
    laHtml = laRes.html;
  }

  return [
    {
      id: 'texto',
      kind: 'body',
      title: 'Texto',
      ptHtml: ptRes.html,
      laHtml,
    },
  ];
}

function readFrontmatterFile(absPath: string): {
  data: Record<string, any>;
  content: string;
} {
  const raw = fs.readFileSync(absPath, 'utf-8');
  const parsed = matter(raw);
  return {
    data: (parsed.data || {}) as Record<string, any>,
    content: parsed.content,
  };
}

function readDocPair(
  corpusRoot: string,
  relPath: string
): {
  relPath: string;
  slug: string;
  fm: Record<string, any>;
  laFm?: Record<string, any>;
  ptBody: string;
  laBody?: string;
} {
  const absPt = path.join(corpusRoot, 'pt', relPath);
  const pt = readFrontmatterFile(absPt);
  const parRel =
    typeof pt.data['x-tm-par'] === 'string' && pt.data['x-tm-par'].trim()
      ? pt.data['x-tm-par'].trim()
      : undefined;
  const candidates = [
    ...(parRel ? [path.resolve(path.dirname(absPt), parRel)] : []),
    path.join(corpusRoot, 'la', relPath),
  ];

  let la: { data: Record<string, any>; content: string } | undefined;
  for (const cand of candidates) {
    if (fs.existsSync(cand)) {
      la = readFrontmatterFile(cand);
      break;
    }
  }

  return {
    relPath,
    slug: relPath.replace(/\.md$/, ''),
    fm: pt.data,
    laFm: la?.data,
    ptBody: pt.content,
    laBody: la?.content,
  };
}

function readIndexMeta(
  corpusRoot: string,
  dirRel: string
): { ptFm: Record<string, any>; laFm?: Record<string, any> } | null {
  const ptIndex = path.join(corpusRoot, 'pt', dirRel, 'index.md');
  if (!fs.existsSync(ptIndex)) return null;
  const ptFm = readFrontmatterFile(ptIndex).data;
  const laIndex = path.join(corpusRoot, 'la', dirRel, 'index.md');
  const laFm = fs.existsSync(laIndex)
    ? readFrontmatterFile(laIndex).data
    : undefined;
  return { ptFm, laFm };
}

function sortReadingFiles(files: string[]): string[] {
  const rank = (name: string): number => {
    if (name === 'monitum-auctoris.md') return 0;
    if (name === 'praefatio-editorum.md') return 0;
    if (name === 'prooemium.md') return 1;
    if (/^n-\d+\.md$/.test(name)) return 2;
    return 3;
  };

  return [...files].sort((a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    if (ra === 2) {
      const na = parseInt(a.slice(2, -3), 10);
      const nb = parseInt(b.slice(2, -3), 10);
      return na - nb;
    }
    return a.localeCompare(b, 'pt-BR', { numeric: true });
  });
}

function sortChildDirs(parentRel: string, dirs: string[]): string[] {
  const override = TREATY_CHILD_ORDER_OVERRIDES[parentRel];
  if (override) {
    return [...dirs].sort((a, b) => {
      const ia = override.indexOf(a);
      const ib = override.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b, 'pt-BR', { numeric: true });
    });
  }

  const dirRank = (name: string): number => {
    if (name.startsWith('tractatus-')) return 0;
    if (name.startsWith('caput-')) return 1;
    if (name.startsWith('appendix-')) return 2;
    return 3;
  };

  return [...dirs].sort((a, b) => {
    const ra = dirRank(a);
    const rb = dirRank(b);
    if (ra !== rb) return ra - rb;
    return a.localeCompare(b, 'pt-BR', { numeric: true });
  });
}

function formatEdition(fm: Record<string, any>): string {
  const tomo = Number(fm['x-tm-tomo']);
  const paginas =
    typeof fm['x-tm-paginas-gaude'] === 'string'
      ? fm['x-tm-paginas-gaude'].trim()
      : '';
  const tomoLabel =
    tomo === 1
      ? 't. I'
      : tomo === 2
        ? 't. II'
        : tomo === 3
          ? 't. III'
          : tomo === 4
            ? 't. IV'
            : tomo
              ? `t. ${toRoman(tomo)}`
              : '';
  const tomoYear =
    tomo === 1
      ? '1905'
      : tomo === 2
        ? '1907'
        : tomo === 3
          ? '1909'
          : tomo === 4
            ? '1912'
            : '1905–1912';
  const pagePrefix = paginas && /[-–,]/.test(paginas) ? 'pp. ' : 'p. ';
  if (tomoLabel && paginas) {
    return `Ed. Gaudé, ${tomoLabel}, ${pagePrefix}${paginas}`;
  }
  if (tomoLabel) {
    return `Ed. Gaudé, ${tomoLabel} (${tomoYear})`;
  }
  return 'Ed. Gaudé (1905–1912)';
}

function buildReference(
  relPath: string,
  partCode: string,
  fm: Record<string, any>
): { reference: string; shortCode: string; kind: TreeNodeKind } {
  const parts = relPath.split('/');
  const fileName = parts[parts.length - 1];

  if (parts[0] === 'prolegomena') {
    const numMatch = fileName.match(/^(\d+)-/);
    const numStr = numMatch ? numMatch[1].padStart(2, '0') : '00';
    return {
      reference: `TM Prol. ${numStr}`,
      shortCode: numStr,
      kind: 'prolegomena',
    };
  }

  if (parts[0] === 'indices-generales') {
    const numMatch = fileName.match(/^(\d+)-/);
    const numStr = numMatch ? numMatch[1].padStart(2, '0') : '00';
    return {
      reference: `TM Índ. ${numStr}`,
      shortCode: numStr,
      kind: 'section',
    };
  }

  const tokens: string[] = [partCode];
  let kind: TreeNodeKind = 'section';
  let shortCode = '';

  for (let i = 1; i < parts.length - 1; i++) {
    const seg = parts[i];
    if (seg.startsWith('tractatus-')) {
      const m = seg.match(/^tractatus-(\d+)/);
      if (m) tokens.push(`tr. ${parseInt(m[1], 10)}`);
    } else if (APPENDIX_REF_LABELS[seg]) {
      tokens.push(APPENDIX_REF_LABELS[seg].ref);
    } else if (seg === 'caput-unicum') {
      tokens.push('c. ún.');
    } else if (seg.startsWith('caput-')) {
      const m = seg.match(/^caput-(\d+)/);
      if (m) tokens.push(`c. ${parseInt(m[1], 10)}`);
    }
  }

  if (fileName === 'monitum-auctoris.md') {
    tokens.push('Monitum');
    shortCode = 'Monitum';
    kind = 'monitum';
  } else if (fileName === 'praefatio-editorum.md') {
    tokens.push('Praef.');
    shortCode = 'Praef.';
    kind = 'prooemium';
  } else if (fileName === 'prooemium.md') {
    if (parts.includes('appendix-epistola-responsiva')) {
      shortCode = 'Ep. Resp.';
    } else {
      tokens.push('Prooem.');
      shortCode = 'Prooem.';
    }
    kind = 'prooemium';
  } else if (fileName === 'elenchus-1.md') {
    tokens.push('Elench. I');
    shortCode = 'Elench. I';
    kind = 'appendix';
  } else if (fileName === 'elenchus-2.md') {
    tokens.push('Elench. II');
    shortCode = 'Elench. II';
    kind = 'appendix';
  } else {
    const nMatch = fileName.match(/^n-(\d+)\.md$/);
    if (nMatch) {
      const n = parseInt(nMatch[1], 10);
      tokens.push(`n. ${n}`);
      shortCode = `n. ${n}`;
    } else {
      const n = fm['x-tm-numero'];
      shortCode = n !== undefined ? `n. ${n}` : fileName.replace(/\.md$/, '');
      tokens.push(shortCode);
    }
  }

  return { reference: tokens.join(', '), shortCode, kind };
}

function buildQuestionContext(fm: Record<string, any>): string | undefined {
  const parts: string[] = [];
  if (fm['x-tm-capitulo-titulo']) {
    const capNum = Number(fm['x-tm-capitulo']);
    const capLabel =
      Number.isFinite(capNum) && capNum > 0
        ? `Cap. ${toRoman(capNum)} — ${fm['x-tm-capitulo-titulo']}`
        : String(fm['x-tm-capitulo-titulo']);
    parts.push(capLabel);
  }
  if (fm['x-tm-dubium']) {
    const dNum = Number(fm['x-tm-dubium']);
    const dLabel = Number.isFinite(dNum) ? `Dúvida ${toRoman(dNum)}` : `Dúvida ${fm['x-tm-dubium']}`;
    parts.push(
      fm['x-tm-dubium-titulo'] ? `${dLabel} — ${fm['x-tm-dubium-titulo']}` : dLabel
    );
  }
  if (fm['x-tm-articulus']) {
    const aNum = Number(fm['x-tm-articulus']);
    const aLabel = Number.isFinite(aNum) ? `Art. ${toRoman(aNum)}` : `Art. ${fm['x-tm-articulus']}`;
    parts.push(
      fm['x-tm-articulus-titulo'] ? `${aLabel} — ${fm['x-tm-articulus-titulo']}` : aLabel
    );
  }
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

function buildRefNorm(
  reference: string,
  partCode: string,
  fm: Record<string, any>
): string {
  const extras: string[] = [reference];
  const livro = Number(fm['x-tm-livro']);
  const numero = Number(fm['x-tm-numero']);
  const cap = Number(fm['x-tm-capitulo']);

  if (Number.isFinite(livro) && livro >= 1 && Number.isFinite(numero) && numero > 0) {
    extras.push(`${partCode} ${numero}`);
    if (Number.isFinite(cap) && cap > 0) {
      extras.push(`L ${livro} c ${cap} n ${numero}`);
    } else {
      extras.push(`L ${livro} n ${numero}`);
    }
  } else if (
    (partCode === 'TM Prax.' || partCode === 'TM Exam.') &&
    Number.isFinite(numero) &&
    numero > 0
  ) {
    extras.push(`${partCode} ${numero}`);
    if (partCode === 'TM Prax.') extras.push(`praxis ${numero}`);
    if (partCode === 'TM Exam.') extras.push(`examen ${numero}`);
  } else if (partCode === 'TM Índ.') {
    extras.push('indices generales');
  }
  if (typeof fm['x-tm-paginas-gaude'] === 'string' && fm['x-tm-paginas-gaude'].trim()) {
    extras.push(`p ${fm['x-tm-paginas-gaude'].trim()}`);
  }
  return normalizeRefKey(extras.join(' '));
}

function getDirBadgeAndKind(
  dirName: string,
  ptFm: Record<string, any>
): { code: string; refLabel: string; kind: TreeNodeKind; title: string } {
  if (APPENDIX_REF_LABELS[dirName]) {
    const info = APPENDIX_REF_LABELS[dirName];
    return {
      code: info.code,
      refLabel: info.ref,
      kind: 'appendix',
      title: ptFm['x-tm-apendice-titulo'] || ptFm.title || dirName,
    };
  }
  if (dirName.startsWith('tractatus-')) {
    const m = dirName.match(/^tractatus-(\d+)/);
    const num = m ? parseInt(m[1], 10) : 0;
    const isPraeambulus = dirName === 'tractatus-0-praeambulus';
    return {
      code: `Tr. ${num}`,
      refLabel: `tr. ${num}`,
      kind: 'treaty',
      title:
        ptFm.title ||
        (isPraeambulus
          ? `Tratado Preâmbulo — ${ptFm['x-tm-tratado-titulo'] || ''}`
          : ptFm['x-tm-tratado-titulo'] || dirName),
    };
  }
  if (dirName === 'caput-unicum') {
    return {
      code: 'c. ún.',
      refLabel: 'c. ún.',
      kind: 'chapter',
      title: ptFm['x-tm-capitulo-titulo'] || ptFm.title || 'Capítulo Único',
    };
  }
  if (dirName.startsWith('caput-')) {
    const m = dirName.match(/^caput-(\d+)/);
    const num = m ? parseInt(m[1], 10) : 0;
    return {
      code: `c. ${num}`,
      refLabel: `c. ${num}`,
      kind: 'chapter',
      title: ptFm['x-tm-capitulo-titulo'] || ptFm.title || dirName,
    };
  }
  return {
    code: dirName,
    refLabel: dirName,
    kind: 'section',
    title: ptFm.title || dirName,
  };
}

function getDirLatinTitle(dirName: string, laFm?: Record<string, any>): string | undefined {
  if (!laFm) return undefined;
  if (dirName.startsWith('appendix-')) {
    return laFm['x-tm-apendice-titulo'] || laFm.title;
  }
  if (dirName.startsWith('tractatus-')) {
    return laFm['x-tm-tratado-titulo'] || laFm.title;
  }
  if (dirName.startsWith('caput-')) {
    return laFm['x-tm-capitulo-titulo'] || laFm.title;
  }
  return laFm.title;
}

function countLabelForNode(node: TreeNode): string | undefined {
  const children = node.children || [];
  if (children.length === 0) return undefined;
  const hasChapters = children.some((c) => c.kind === 'chapter');
  const hasAppendices = children.some((c) => c.kind === 'appendix');
  if (hasChapters || hasAppendices) {
    return `${children.length} ${children.length === 1 ? 'divisão' : 'divisões'}`;
  }
  return `${children.length} ${children.length === 1 ? 'seção' : 'seções'}`;
}

export interface ParsedCorpus {
  tree: TreeNode[];
  pages: BookPageData[];
  refIndex: ReferenceIndexEntry[];
}

let cachedCorpusPromise: Promise<ParsedCorpus> | null = null;

async function buildCorpus(): Promise<ParsedCorpus> {
  const corpusRoot = resolveCorpusRoot();
  if (!corpusRoot) {
    return { tree: [], pages: [], refIndex: [] };
  }

  const tree: TreeNode[] = [];
  const pages: BookPageData[] = [];
  const readingOrderPages: BookPageData[] = [];
  const refIndex: ReferenceIndexEntry[] = [];

  for (const partSpec of PART_SPECS) {
    const partAbs = path.join(corpusRoot, 'pt', partSpec.slug);
    if (!fs.existsSync(partAbs)) continue;

    const partIdx = readIndexMeta(corpusRoot, partSpec.slug);
    const partTitle = partIdx?.ptFm.title || partSpec.fallbackTitle;
    const partLatin =
      partIdx?.laFm?.['x-tm-livro-titulo'] ||
      partIdx?.laFm?.title ||
      partSpec.fallbackLatin;
    const partPath = `${BOOK_ENTRY}/${partSpec.slug}`;

    const partNode: TreeNode = {
      id: partSpec.slug,
      slug: partSpec.slug,
      path: partPath,
      title: partTitle,
      latinTitle: partLatin,
      code: partSpec.shortCode,
      kind: 'part',
      order: partSpec.order,
      children: [],
    };

    const addReadingFile = (
      relFile: string,
      breadcrumbsBase: BreadcrumbItem[],
      treatyTitle?: string,
      order = 0
    ): TreeNode => {
      const doc = readDocPair(corpusRoot, relFile);
      const { reference, shortCode, kind } = buildReference(
        relFile,
        partSpec.partCode,
        doc.fm
      );
      const pagePath = `${BOOK_ENTRY}/${doc.slug}`;
      const title = doc.fm.title || doc.slug;
      const latinTitle =
        typeof doc.laFm?.title === 'string' ? doc.laFm.title : undefined;

      const page: BookPageData = {
        bookId: BOOK_ID,
        slug: doc.slug,
        path: pagePath,
        kind,
        title,
        latinTitle,
        reference,
        partCode: partSpec.partCode,
        partTitle,
        treatyTitle,
        questionTitle: buildQuestionContext(doc.fm),
        edition: formatEdition(doc.fm),
        breadcrumbs: [...breadcrumbsBase, { label: shortCode }],
        sections: parseTmSections(doc.ptBody, doc.laBody, relFile),
        hasLatin: Boolean(doc.laBody),
        meta: {
          tomo: doc.fm['x-tm-tomo'],
          paginasGaude: doc.fm['x-tm-paginas-gaude'] ?? '',
          numero: doc.fm['x-tm-numero'] ?? '',
        },
      };

      readingOrderPages.push(page);
      pages.push(page);

      refIndex.push({
        ref: reference,
        norm: buildRefNorm(reference, partSpec.partCode, doc.fm),
        title,
        latinTitle,
        href: pagePath,
        part: partSpec.partCode,
        bookId: BOOK_ID,
      });

      return {
        id: doc.slug,
        slug: doc.slug,
        path: pagePath,
        title,
        latinTitle,
        code: shortCode,
        kind,
        order,
      };
    };

    const processDir = (
      dirRel: string,
      dirName: string,
      breadcrumbsBase: BreadcrumbItem[],
      refPrefix: string,
      treatyTitle: string | undefined,
      order: number,
      isRootPart: boolean
    ): TreeNode => {
      const absDir = path.join(corpusRoot, 'pt', dirRel);
      const entries = fs.readdirSync(absDir, { withFileTypes: true });
      const subDirNames = sortChildDirs(
        dirRel,
        entries.filter((e) => e.isDirectory()).map((e) => e.name)
      );
      const mdFiles = sortReadingFiles(
        entries
          .filter((e) => e.isFile() && e.name.endsWith('.md') && e.name !== 'index.md')
          .map((e) => e.name)
      );

      const dirIdx = readIndexMeta(corpusRoot, dirRel);
      const info = isRootPart
        ? {
            code: partSpec.shortCode,
            refLabel: partSpec.partCode,
            kind: 'part' as TreeNodeKind,
            title: partTitle,
          }
        : getDirBadgeAndKind(dirName, dirIdx?.ptFm || {});
      const dirLatin = isRootPart
        ? partLatin
        : getDirLatinTitle(dirName, dirIdx?.laFm);
      const dirPath = `${BOOK_ENTRY}/${dirRel}`;
      const dirRef = isRootPart ? partSpec.partCode : `${refPrefix}, ${info.refLabel}`;
      const nextTreatyTitle =
        info.kind === 'treaty' || info.kind === 'appendix'
          ? info.title
          : treatyTitle;
      const childBreadcrumbs: BreadcrumbItem[] = isRootPart
        ? [
            { label: 'Biblioteca', href: '/' },
            { label: 'Teologia Moral', href: BOOK_ENTRY },
            { label: partSpec.shortCode, href: partPath },
          ]
        : [...breadcrumbsBase, { label: info.code, href: dirPath }];

      // Keep reading files (e.g., monitum-auctoris, prooemium) and subdirectories in canonical order
      const nodeChildren: TreeNode[] = [];
      let childOrder = 0;

      const isPreSubdir = (f: string) =>
        f === 'monitum-auctoris.md' ||
        f === 'prooemium.md' ||
        f === 'praefatio-editorum.md' ||
        (dirRel === 'praxis-confessarii' && f === 'n-001.md');

      const preSubdirFiles = mdFiles.filter(isPreSubdir);
      const otherFiles = mdFiles.filter((f) => !isPreSubdir(f));

      for (const f of preSubdirFiles) {
        nodeChildren.push(
          addReadingFile(`${dirRel}/${f}`, childBreadcrumbs, nextTreatyTitle, childOrder++)
        );
      }

      for (const sub of subDirNames) {
        nodeChildren.push(
          processDir(
            `${dirRel}/${sub}`,
            sub,
            childBreadcrumbs,
            dirRef,
            nextTreatyTitle,
            childOrder++,
            false
          )
        );
      }

      for (const f of otherFiles) {
        nodeChildren.push(
          addReadingFile(`${dirRel}/${f}`, childBreadcrumbs, nextTreatyTitle, childOrder++)
        );
      }

      const dirNode: TreeNode = {
        id: dirRel,
        slug: dirRel,
        path: dirPath,
        title: info.title,
        latinTitle: dirLatin,
        code: info.code,
        kind: info.kind,
        order,
        children: nodeChildren,
      };

      pages.push({
        bookId: BOOK_ID,
        slug: dirRel,
        path: dirPath,
        kind: info.kind,
        title: info.title,
        latinTitle: dirLatin,
        reference: dirRef,
        partCode: partSpec.partCode,
        partTitle,
        treatyTitle: isRootPart ? undefined : treatyTitle,
        breadcrumbs: isRootPart
          ? [
              { label: 'Biblioteca', href: '/' },
              { label: 'Teologia Moral', href: BOOK_ENTRY },
              { label: partTitle },
            ]
          : [...breadcrumbsBase, { label: info.title }],
        sections: [],
        hasLatin: false,
        childItems: nodeChildren.map((c) => ({
          title: c.title,
          latinTitle: c.latinTitle,
          code: c.code,
          href: c.path,
          kind: c.kind,
          countLabel: countLabelForNode(c),
        })),
      });

      return dirNode;
    };

    const builtPartNode = processDir(
      partSpec.slug,
      partSpec.slug,
      [],
      partSpec.partCode,
      undefined,
      partSpec.order,
      true
    );
    partNode.children = builtPartNode.children;
    tree.push(partNode);
  }

  // Link prev/next and compute deterministic global book pagination across reading pages
  let runningPage = 1;
  for (let i = 0; i < readingOrderPages.length; i++) {
    const cur = readingOrderPages[i];
    if (i > 0) {
      const p = readingOrderPages[i - 1];
      cur.prev = { title: p.title, reference: p.reference, href: p.path };
    }
    if (i + 1 < readingOrderPages.length) {
      const n = readingOrderPages[i + 1];
      cur.next = { title: n.title, reference: n.reference, href: n.path };
    }

    const plainPt = cur.sections
      .map((s) => s.ptHtml.replace(/<[^>]+>/g, ' '))
      .join(' ')
      .trim();
    const wordCount = plainPt ? plainPt.split(/\s+/).length : 0;
    const estPages = Math.max(1, Math.ceil((wordCount + 65) / 180));
    cur.bookPageStart = runningPage;
    cur.bookPageEnd = runningPage + estPages - 1;
    runningPage += estPages;
  }

  const totalBookPages = Math.max(1, runningPage - 1);
  for (const cur of readingOrderPages) {
    cur.bookTotalPages = totalBookPages;
  }

  // Append glossary hub entry to reference index
  refIndex.push({
    ref: 'Glossário Afonsiano',
    norm: 'glossario afonsiano vocabulario tecnico termos latinos autores abreviaturas dicionario',
    title: 'Glossário Técnico Escolástico-Moral Afonsiano',
    href: GLOSSARY_PATH,
    part: 'Glossário',
    bookId: BOOK_ID,
  });

  return { tree, pages, refIndex };
}

export async function getTeologiaMoralCorpus(): Promise<ParsedCorpus> {
  if (!cachedCorpusPromise) {
    cachedCorpusPromise = buildCorpus();
  }
  return cachedCorpusPromise;
}

export interface TeologiaMoralGlossaryLetter {
  key: string;
  label: string;
  count: number;
  html: string;
}

export interface TeologiaMoralGlossaryData {
  title: string;
  introHtml: string;
  letters: TeologiaMoralGlossaryLetter[];
  totalTerms: number;
  connectivesHtml: string;
  authorsHtml: string;
  authorsCount: number;
  abbreviationsHtml: string;
}

let cachedGlossaryPromise: Promise<TeologiaMoralGlossaryData> | null = null;

function renderGlossaryMarkdown(md: string, unwrapMissingRootDocs = false): string {
  const rewritten = rewriteMdLinks(md, '', { unwrapMissingRootDocs });
  const rawHtml = localMarked.parse(rewritten) as string;
  return postProcessHtml(rawHtml);
}

function getFirstNormalizedLetter(row: string): string {
  const cells = row.split('|');
  const firstCell = (cells[1] || '').trim();
  const stripped = firstCell
    .replace(/^\*+|\*+$/g, '')
    .replace(/^[^a-zA-ZÀ-ÿ]+/, '');
  if (!stripped) return 'A';
  const ch = stripped[0]
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  return /^[A-Z]$/.test(ch) ? ch : 'A';
}

async function parseGlossary(): Promise<TeologiaMoralGlossaryData> {
  const corpusRoot = resolveCorpusRoot();
  if (!corpusRoot) {
    return {
      title: 'Glossário Técnico Escolástico-Moral Afonsiano',
      introHtml: '',
      letters: [],
      totalTerms: 0,
      connectivesHtml: '',
      authorsHtml: '',
      authorsCount: 0,
      abbreviationsHtml: '',
    };
  }

  const glossaryFile = path.join(corpusRoot, 'glossario.md');
  const { content } = readFrontmatterFile(glossaryFile);
  const lines = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split('\n');
  const h2Indices = lines
    .map((l, idx) => (/^##\s+/.test(l) ? idx : -1))
    .filter((idx) => idx >= 0);

  const introRaw = lines
    .slice(0, h2Indices[0] ?? lines.length)
    .join('\n')
    .replace(/^#\s+[^\n]+\n+/, '')
    .replace(/\n+---\s*$/, '')
    .trim();

  const sec1Lines =
    h2Indices.length >= 1
      ? lines.slice(h2Indices[0] + 1, h2Indices[1] ?? lines.length)
      : [];
  const sec2Lines =
    h2Indices.length >= 2
      ? lines.slice(h2Indices[1] + 1, h2Indices[2] ?? lines.length)
      : [];
  const sec3Lines =
    h2Indices.length >= 3
      ? lines.slice(h2Indices[2] + 1, h2Indices[3] ?? lines.length)
      : [];
  const sec4Lines = h2Indices.length >= 4 ? lines.slice(h2Indices[3] + 1) : [];

  // Split §1 Vocabulário Técnico table rows by normalized initial letter A–Z
  const sec1TableLines = sec1Lines.filter((l) => /^\|/.test(l));
  const tableHeader = sec1TableLines[0] || '';
  const tableSep = sec1TableLines[1] || '';
  const dataRows = sec1TableLines.slice(2);

  const buckets = new Map<string, string[]>();
  for (const row of dataRows) {
    const letter = getFirstNormalizedLetter(row);
    const list = buckets.get(letter);
    if (list) list.push(row);
    else buckets.set(letter, [row]);
  }

  const letters: TeologiaMoralGlossaryLetter[] = [...buckets.keys()]
    .sort((a, b) => a.localeCompare(b, 'en'))
    .map((label) => {
      const rows = buckets.get(label)!;
      const mdTable = [tableHeader, tableSep, ...rows].join('\n');
      return {
        key: label.toLowerCase(),
        label,
        count: rows.length,
        html: renderGlossaryMarkdown(mdTable),
      };
    });

  const stripTrailingHr = (ls: string[]) =>
    ls.join('\n').replace(/\n+---\s*$/, '').trim();

  const authorsTableRows = sec3Lines.filter((l) => /^\|/.test(l));
  const authorsCount = Math.max(0, authorsTableRows.length - 2);

  return {
    title: 'Glossário Técnico Escolástico-Moral Afonsiano',
    introHtml: renderGlossaryMarkdown(introRaw, true),
    letters,
    totalTerms: dataRows.length,
    connectivesHtml: renderGlossaryMarkdown(stripTrailingHr(sec2Lines)),
    authorsHtml: renderGlossaryMarkdown(stripTrailingHr(sec3Lines)),
    authorsCount,
    abbreviationsHtml: renderGlossaryMarkdown(stripTrailingHr(sec4Lines)),
  };
}

export async function getTeologiaMoralGlossary(): Promise<TeologiaMoralGlossaryData> {
  if (!cachedGlossaryPromise) {
    cachedGlossaryPromise = parseGlossary();
  }
  return cachedGlossaryPromise;
}

export const teologiaMoralMeta: BookMeta = {
  id: BOOK_ID,
  slug: BOOK_ID,
  title: 'Teologia Moral',
  originalTitle: 'Theologia Moralis',
  author: 'Santo Afonso Maria de Ligório',
  language: 'Português (pt-BR)',
  originalLanguage: 'Latim (Edição Gaudé, 1905–1912)',
  description:
    'Tradução integral e fiel dos Tomos I–IV da Theologia Moralis (Prolegômenos, Livros I–VII, Prática do Confessor, Exame dos Ordenandos e Índices Gerais), com consulta sob demanda ao texto crítico latino.',
  baseEdition: 'Edição crítica P. Leonardo Gaudé, C.SS.R. (Tomos I–IV, 1905–1912)',
  stats: [
    { label: 'Livros', value: '7 + Apêndices' },
    { label: 'Questões (nn.)', value: '4.016' },
    { label: 'Seções', value: '4.051' },
  ],
  entryPath: BOOK_ENTRY,
  glossaryPath: GLOSSARY_PATH,
  glossaryLabel: 'Glossário Afonsiano',
  glossaryTooltip: 'Glossário Técnico Afonsiano',
  navUnitLabel: 'Seção',
  tocHeading: 'Nesta seção',
  latinEditionLabel: 'Edição Gaudé (Latim)',
  searchFilters: [
    { label: 'Prol.', part: 'TM Prol.' },
    { label: 'L. I', part: 'TM I' },
    { label: 'L. II', part: 'TM II' },
    { label: 'L. III', part: 'TM III' },
    { label: 'L. IV', part: 'TM IV' },
    { label: 'L. V', part: 'TM V' },
    { label: 'L. VI', part: 'TM VI' },
    { label: 'L. VII', part: 'TM VII' },
    { label: 'Prax.', part: 'TM Prax.' },
    { label: 'Exam.', part: 'TM Exam.' },
    { label: 'Índ.', part: 'TM Índ.' },
  ],
};

export const teologiaMoralAdapter: BookAdapter = {
  meta: teologiaMoralMeta,
  async getTree() {
    const corpus = await getTeologiaMoralCorpus();
    return corpus.tree;
  },
  async getAllPages() {
    const corpus = await getTeologiaMoralCorpus();
    return corpus.pages;
  },
  async getReferenceIndex() {
    const corpus = await getTeologiaMoralCorpus();
    return corpus.refIndex;
  },
};
