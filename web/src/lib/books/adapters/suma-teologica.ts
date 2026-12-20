import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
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

marked.setOptions({
  breaks: false,
  gfm: true,
});

function resolveCorpusRoot(): string {
  const candidates = [
    path.resolve(process.cwd(), '..', 'suma-teologica'),
    path.resolve(process.cwd(), 'suma-teologica'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  throw new Error('Diretório suma-teologica não encontrado.');
}

const CORPUS_ROOT = resolveCorpusRoot();

const PART_DIRS = [
  { slug: '01-prima-pars', code: 'ST I', title: 'Primeira Parte', latin: 'Prima Pars', order: 1 },
  { slug: '02-prima-secundae', code: 'ST I-II', title: 'Primeira Seção da Segunda Parte', latin: 'Prima Secundae', order: 2 },
  { slug: '03-secunda-secundae', code: 'ST II-II', title: 'Segunda Seção da Segunda Parte', latin: 'Secunda Secundae', order: 3 },
  { slug: '04-tertia-pars', code: 'ST III', title: 'Terceira Parte', latin: 'Tertia Pars', order: 4 },
  { slug: '05-supplementum', code: 'ST Suppl.', title: 'Suplemento da Terceira Parte', latin: 'Supplementum', order: 5 },
];

interface RawDoc {
  relPath: string; // relative to suma-teologica, e.g. 01-prima-pars/02-deus-uno/q002/artigo-03.md
  slug: string; // without .md, e.g. 01-prima-pars/02-deus-uno/q002/artigo-03
  frontmatter: Record<string, any>;
  body: string;
  latinBody?: string;
}

interface ParsedCorpus {
  tree: TreeNode[];
  pages: BookPageData[];
  refIndex: ReferenceIndexEntry[];
}

let cachedCorpusPromise: Promise<ParsedCorpus> | null = null;

function stripLeadingMetadata(md: string): string {
  let text = md.replace(/^\uFEFF/, '').trim();
  // Remove leading H1 (# ...)
  text = text.replace(/^#\s+[^\n]+\n+/, '');
  // Remove leading reference/latin blockquote lines
  text = text.replace(/^(?:>\s*\*\*(?:Referência|Texto original em Latim|Edição|Fonte)[^]*?\n)+\n*/i, '');
  return text.trim();
}

function stripLatinHeader(md: string): string {
  let text = md.replace(/^\uFEFF/, '').trim();
  text = text.replace(/^<!--[\s\S]*?-->\s*/m, '');
  text = text.replace(/^#\s+[^\n]+\n+/, '');
  text = text.replace(/^\*\*\*[^*\n]+\*\*\*\s*\n+/, '');
  return text.trim();
}

function segmentLatinArticle(latinRaw: string): {
  objections?: string;
  sed_contra?: string;
  respondeo?: string;
  replies?: string;
  full: string;
} {
  const cleaned = stripLatinHeader(latinRaw);
  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const objections: string[] = [];
  const sedContra: string[] = [];
  const respondeo: string[] = [];
  const replies: string[] = [];

  let state: 'objections' | 'sed_contra' | 'respondeo' | 'replies' = 'objections';

  for (const p of paragraphs) {
    if (state === 'objections' && /^(?:Sed contra|In contrarium)\b/i.test(p)) {
      state = 'sed_contra';
      sedContra.push(p);
      continue;
    }
    if (
      (state === 'objections' || state === 'sed_contra') &&
      /^(?:Respondeo|Responsio)\b/i.test(p)
    ) {
      state = 'respondeo';
      respondeo.push(p);
      continue;
    }
    if (
      state === 'respondeo' &&
      /^Ad\s+(?:primum|secundum|tertium|quartum|quintum|sextum|septimum|octavum|nonum|decimum|undecimum|duodecimum|terti[au]mdecimum|quart[au]mdecimum|quint[au]mdecimum|sext[au]mdecimum|\d+|objectionem|obiectionem|aliud|id quod|primam|secundam|tertiam)\b/i.test(
        p
      )
    ) {
      state = 'replies';
      replies.push(p);
      continue;
    }

    if (state === 'objections') objections.push(p);
    else if (state === 'sed_contra') {
      // Sometimes Sed contra has 1+ paragraphs before Respondeo
      sedContra.push(p);
    } else if (state === 'respondeo') respondeo.push(p);
    else replies.push(p);
  }

  return {
    objections: objections.length ? objections.join('\n\n') : undefined,
    sed_contra: sedContra.length ? sedContra.join('\n\n') : undefined,
    respondeo: respondeo.length ? respondeo.join('\n\n') : undefined,
    replies: replies.length ? replies.join('\n\n') : undefined,
    full: cleaned,
  };
}

function parseArticleSections(ptBody: string, latinRaw?: string): ParsedSection[] {
  const cleanedPt = stripLeadingMetadata(ptBody);
  const laParts = latinRaw ? segmentLatinArticle(latinRaw) : undefined;

  // Split by ## headings
  const headingRegex = /^##\s+(.+)$/gm;
  const matches = [...cleanedPt.matchAll(headingRegex)];

  if (matches.length === 0) {
    return [
      {
        id: 'texto',
        kind: 'body',
        title: 'Texto',
        ptHtml: marked.parse(cleanedPt) as string,
        laHtml: laParts ? (marked.parse(laParts.full) as string) : undefined,
      },
    ];
  }

  const sections: ParsedSection[] = [];
  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const heading = match[1].trim();
    const start = (match.index ?? 0) + match[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : cleanedPt.length;
    const content = cleanedPt.slice(start, end).trim();

    let kind: ParsedSection['kind'] = 'body';
    let id = `sec-${i}`;
    let latinLabel: string | undefined;
    let laMd: string | undefined;

    if (/^Objeções/i.test(heading)) {
      kind = 'objections';
      id = 'objecoes';
      latinLabel = 'Obiectiones';
      laMd = laParts?.objections;
    } else if (/Em contrário|Sed contra/i.test(heading)) {
      kind = 'sed_contra';
      id = 'sed-contra';
      latinLabel = 'Sed contra';
      laMd = laParts?.sed_contra;
    } else if (/^Resposta\s*\(\*?Respondeo/i.test(heading) || /^Resposta$/i.test(heading)) {
      kind = 'respondeo';
      id = 'respondeo';
      latinLabel = 'Respondeo';
      laMd = laParts?.respondeo;
    } else if (/Respostas às objeções/i.test(heading)) {
      kind = 'replies';
      id = 'respostas';
      latinLabel = 'Ad obiecta';
      laMd = laParts?.replies;
    }

    sections.push({
      id,
      kind,
      title: heading.replace(/\s*\(\*[^*]+\*\)\s*/g, '').trim(),
      latinLabel,
      ptHtml: marked.parse(content) as string,
      laHtml: laMd ? (marked.parse(laMd) as string) : undefined,
    });
  }

  // Fallback: if Latin had sections that didn't map cleanly, attach full Latin to body if no laHtml matched
  if (laParts && sections.every((s) => !s.laHtml)) {
    sections[0].laHtml = marked.parse(laParts.full) as string;
  }

  return sections;
}

function parseProseSections(ptBody: string, latinRaw?: string): ParsedSection[] {
  const cleanedPt = stripLeadingMetadata(ptBody);
  const cleanedLa = latinRaw ? stripLatinHeader(latinRaw) : undefined;
  return [
    {
      id: 'texto',
      kind: 'body',
      title: 'Texto',
      ptHtml: marked.parse(cleanedPt) as string,
      laHtml: cleanedLa ? (marked.parse(cleanedLa) as string) : undefined,
    },
  ];
}

function readRawDoc(absPath: string, relPath: string): RawDoc {
  const raw = fs.readFileSync(absPath, 'utf-8');
  const parsed = matter(raw);
  const fm = parsed.data || {};
  let latinBody: string | undefined;

  if (typeof fm.fonte_latim === 'string' && fm.fonte_latim.trim()) {
    const latinPath = path.resolve(CORPUS_ROOT, fm.fonte_latim.trim());
    if (fs.existsSync(latinPath)) {
      latinBody = fs.readFileSync(latinPath, 'utf-8');
    }
  }

  return {
    relPath,
    slug: relPath.replace(/\.md$/, ''),
    frontmatter: fm,
    body: parsed.content,
    latinBody,
  };
}

function sortQuestionEntries(entries: string[]): string[] {
  return [...entries].sort((a, b) => {
    if (a === 'prooemium.md') return -1;
    if (b === 'prooemium.md') return 1;
    return a.localeCompare(b, 'pt-BR', { numeric: true });
  });
}

function normalizeRefKey(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,;:*()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function buildCorpus(): Promise<ParsedCorpus> {
  const tree: TreeNode[] = [];
  const pages: BookPageData[] = [];
  const readingOrderPages: BookPageData[] = [];
  const refIndex: ReferenceIndexEntry[] = [];

  for (const partInfo of PART_DIRS) {
    const partDir = path.join(CORPUS_ROOT, partInfo.slug);
    if (!fs.existsSync(partDir)) continue;

    const partPath = `/suma-teologica/${partInfo.slug}`;
    const partNode: TreeNode = {
      id: partInfo.slug,
      slug: partInfo.slug,
      path: partPath,
      title: partInfo.title,
      latinTitle: partInfo.latin,
      code: partInfo.code,
      kind: 'part',
      order: partInfo.order,
      children: [],
    };

    const partEntries = fs
      .readdirSync(partDir, { withFileTypes: true })
      .sort((a: fs.Dirent, b: fs.Dirent) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true }));

    // Check prologo.md or nota-editorial.md at part root
    for (const specialFile of ['prologo.md', 'nota-editorial.md']) {
      const specialAbs = path.join(partDir, specialFile);
      if (fs.existsSync(specialAbs)) {
        const relPath = `${partInfo.slug}/${specialFile}`;
        const doc = readRawDoc(specialAbs, relPath);
        const kind: TreeNodeKind = specialFile === 'prologo.md' ? 'prologue' : 'editorial';
        const title =
          kind === 'prologue'
            ? `Prólogo — ${partInfo.title}`
            : 'Nota Editorial — Suplemento';
        const pagePath = `/suma-teologica/${doc.slug}`;
        const page: BookPageData = {
          bookId: 'suma-teologica',
          slug: doc.slug,
          path: pagePath,
          kind,
          title,
          latinTitle: kind === 'prologue' ? `Prologus — ${partInfo.latin}` : undefined,
          reference: doc.frontmatter.referencia || `${partInfo.code}, ${title}`,
          partCode: partInfo.code,
          partTitle: partInfo.title,
          edition: doc.frontmatter.edicao_base,
          breadcrumbs: [
            { label: 'Biblioteca', href: '/' },
            { label: 'Suma Teológica', href: '/suma-teologica' },
            { label: partInfo.title, href: partPath },
            { label: kind === 'prologue' ? 'Prólogo' : 'Nota Editorial' },
          ],
          sections: parseProseSections(doc.body, doc.latinBody),
          hasLatin: Boolean(doc.latinBody),
          meta: doc.frontmatter,
        };
        readingOrderPages.push(page);
        pages.push(page);
        partNode.children!.push({
          id: doc.slug,
          slug: doc.slug,
          path: pagePath,
          title: kind === 'prologue' ? 'Prólogo' : 'Nota Editorial',
          kind,
          order: 0,
        });
        refIndex.push({
          ref: page.reference,
          norm: normalizeRefKey(page.reference),
          title: page.title,
          latinTitle: page.latinTitle,
          href: pagePath,
          part: partInfo.code,
          bookId: 'suma-teologica',
        });
      }
    }

    // Treaties inside part
    let treatyOrder = 1;
    for (const entry of partEntries) {
      if (!entry.isDirectory()) continue;
      const treatyDir = path.join(partDir, entry.name);
      const treatySlug = `${partInfo.slug}/${entry.name}`;
      const treatyPath = `/suma-teologica/${treatySlug}`;

      let treatyTitle = entry.name.replace(/^\d+-/, '').replace(/-/g, ' ');
      let treatyLatin = '';
      const treatyNode: TreeNode = {
        id: treatySlug,
        slug: treatySlug,
        path: treatyPath,
        title: treatyTitle,
        kind: 'treaty',
        order: treatyOrder++,
        children: [],
      };

      const questionDirs = fs
        .readdirSync(treatyDir, { withFileTypes: true })
        .filter((d: fs.Dirent) => d.isDirectory())
        .sort((a: fs.Dirent, b: fs.Dirent) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true }));

      let qOrder = 1;
      for (const qDir of questionDirs) {
        const qAbsDir = path.join(treatyDir, qDir.name);
        const qSlug = `${treatySlug}/${qDir.name}`;
        const qPath = `/suma-teologica/${qSlug}`;

        const mdFiles = sortQuestionEntries(
          fs.readdirSync(qAbsDir).filter((f: string) => f.endsWith('.md'))
        );

        let qTitle = qDir.name.toUpperCase();
        let qNumLabel = qDir.name.startsWith('q')
          ? `q. ${parseInt(qDir.name.slice(1), 10)}`
          : qDir.name.replace(/-/g, ' ');

        const qNode: TreeNode = {
          id: qSlug,
          slug: qSlug,
          path: qPath,
          title: qTitle,
          code: qNumLabel,
          kind: 'question',
          order: qOrder++,
          children: [],
        };

        let aOrder = 0;
        for (const mdFile of mdFiles) {
          const relPath = `${qSlug}/${mdFile}`;
          const doc = readRawDoc(path.join(qAbsDir, mdFile), relPath);
          const fm = doc.frontmatter;

          if (fm.tratado_titulo) treatyTitle = fm.tratado_titulo;
          if (fm.tratado_latim) treatyLatin = fm.tratado_latim;
          if (fm.questao_titulo) qTitle = fm.questao_titulo;
          if (fm.questao_numero) qNumLabel = `q. ${fm.questao_numero}`;

          const isProoemium = mdFile === 'prooemium.md' || fm.tipo === 'prooemium';
          const kind: TreeNodeKind = isProoemium ? 'prooemium' : 'article';
          const artTitle = isProoemium
            ? `Proêmio — ${fm.questao_titulo || qTitle}`
            : `Artigo ${fm.artigo_numero ?? ''} — ${fm.artigo_titulo || doc.slug}`.trim();
          const shortTitle = isProoemium
            ? 'Proêmio'
            : `${fm.artigo_numero ?? ''}. ${fm.artigo_titulo || ''}`.trim();

          const pagePath = `/suma-teologica/${doc.slug}`;
          const page: BookPageData = {
            bookId: 'suma-teologica',
            slug: doc.slug,
            path: pagePath,
            kind,
            title: isProoemium ? fm.questao_titulo || qTitle : fm.artigo_titulo || artTitle,
            latinTitle: fm.artigo_latim || undefined,
            reference: fm.referencia || `${partInfo.code}, ${qNumLabel}`,
            partCode: partInfo.code,
            partTitle: partInfo.title,
            treatyTitle,
            questionTitle: `${qNumLabel} — ${qTitle}`,
            edition: fm.edicao_base,
            breadcrumbs: [
              { label: 'Biblioteca', href: '/' },
              { label: 'Suma Teológica', href: '/suma-teologica' },
              { label: partInfo.code, href: partPath },
              { label: treatyTitle, href: treatyPath },
              { label: qNumLabel, href: qPath },
              { label: isProoemium ? 'Proêmio' : `a. ${fm.artigo_numero}` },
            ],
            sections: isProoemium
              ? parseProseSections(doc.body, doc.latinBody)
              : parseArticleSections(doc.body, doc.latinBody),
            hasLatin: Boolean(doc.latinBody),
            meta: fm,
          };

          readingOrderPages.push(page);
          pages.push(page);

          qNode.children!.push({
            id: doc.slug,
            slug: doc.slug,
            path: pagePath,
            title: shortTitle,
            latinTitle: fm.artigo_latim,
            code: isProoemium ? 'Proêmio' : `a. ${fm.artigo_numero}`,
            kind,
            order: aOrder++,
          });

          refIndex.push({
            ref: page.reference,
            norm: normalizeRefKey(page.reference),
            title: page.title,
            latinTitle: page.latinTitle,
            href: pagePath,
            part: partInfo.code,
            bookId: 'suma-teologica',
          });
        }

        qNode.title = qTitle;
        qNode.code = qNumLabel;
        treatyNode.children!.push(qNode);

        // Question index page
        pages.push({
          bookId: 'suma-teologica',
          slug: qSlug,
          path: qPath,
          kind: 'question',
          title: `${qNumLabel} — ${qTitle}`,
          reference: `${partInfo.code}, ${qNumLabel}`,
          partCode: partInfo.code,
          partTitle: partInfo.title,
          treatyTitle,
          breadcrumbs: [
            { label: 'Biblioteca', href: '/' },
            { label: 'Suma Teológica', href: '/suma-teologica' },
            { label: partInfo.code, href: partPath },
            { label: treatyTitle, href: treatyPath },
            { label: qNumLabel },
          ],
          sections: [],
          hasLatin: false,
          childItems: qNode.children!.map((c) => ({
            title: c.title,
            latinTitle: c.latinTitle,
            code: c.code,
            href: c.path,
            kind: c.kind,
          })),
        });
      }

      treatyNode.title = treatyTitle;
      treatyNode.latinTitle = treatyLatin || undefined;
      partNode.children!.push(treatyNode);

      // Treaty index page
      pages.push({
        bookId: 'suma-teologica',
        slug: treatySlug,
        path: treatyPath,
        kind: 'treaty',
        title: treatyTitle,
        latinTitle: treatyLatin || undefined,
        reference: `${partInfo.code} · ${treatyTitle}`,
        partCode: partInfo.code,
        partTitle: partInfo.title,
        breadcrumbs: [
          { label: 'Biblioteca', href: '/' },
          { label: 'Suma Teológica', href: '/suma-teologica' },
          { label: partInfo.code, href: partPath },
          { label: treatyTitle },
        ],
        sections: [],
        hasLatin: false,
        childItems: treatyNode.children!.map((q) => ({
          title: q.title,
          code: q.code,
          href: q.path,
          kind: q.kind,
          countLabel: `${q.children?.filter((c) => c.kind === 'article').length || 0} artigos`,
        })),
      });
    }

    tree.push(partNode);

    // Part index page
    pages.push({
      bookId: 'suma-teologica',
      slug: partInfo.slug,
      path: partPath,
      kind: 'part',
      title: partInfo.title,
      latinTitle: partInfo.latin,
      reference: partInfo.code,
      partCode: partInfo.code,
      partTitle: partInfo.title,
      breadcrumbs: [
        { label: 'Biblioteca', href: '/' },
        { label: 'Suma Teológica', href: '/suma-teologica' },
        { label: partInfo.title },
      ],
      sections: [],
      hasLatin: false,
      childItems: partNode.children!.map((t) => ({
        title: t.title,
        latinTitle: t.latinTitle,
        code: t.code,
        href: t.path,
        kind: t.kind,
        countLabel:
          t.kind === 'treaty'
            ? `${t.children?.length || 0} questões`
            : undefined,
      })),
    });
  }

  // Link prev/next and compute deterministic global book pagination across all reading pages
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

  refIndex.push({
    ref: 'Glossário Tomista',
    norm: 'glossario tomista termos latinos dicionario',
    title: 'Glossário Técnico Filosófico-Teológico Tomista',
    href: '/suma-teologica/glossario',
    part: 'Glossário',
    bookId: 'suma-teologica',
  });

  return { tree, pages, refIndex };
}

export async function getSumaCorpus(): Promise<ParsedCorpus> {
  if (!cachedCorpusPromise) {
    cachedCorpusPromise = buildCorpus();
  }
  return cachedCorpusPromise;
}

export async function getGlossaryData(): Promise<{
  title: string;
  html: string;
  sections: { title: string; html: string }[];
}> {
  const glossaryPath = path.join(CORPUS_ROOT, 'GLOSSARIO.md');
  const raw = fs.readFileSync(glossaryPath, 'utf-8');
  const cleaned = raw.replace(/^#\s+[^\n]+\n+/, '').trim();
  const rawHtml = marked.parse(cleaned) as string;
  const html = rawHtml
    .replace(/<table>/g, '<div class="table-scroll"><table>')
    .replace(/<\/table>/g, '</table></div>');
  return {
    title: 'Glossário Técnico Filosófico-Teológico Tomista',
    html,
    sections: [],
  };
}

export const sumaTeologicaMeta: BookMeta = {
  id: 'suma-teologica',
  slug: 'suma-teologica',
  title: 'Suma Teológica',
  originalTitle: 'Summa Theologiae',
  author: 'Santo Tomás de Aquino',
  language: 'Português (pt-BR)',
  originalLanguage: 'Latim (Edição Leonina, 1888)',
  description:
    'Tradução integral e fiel da Summa Theologiae em português, estruturada por Parte, Tratado, Questão e Artigo, com consulta sob demanda ao texto crítico latino.',
  baseEdition: 'Edição Leonina (1888) + Supplementum',
  stats: [
    { label: 'Partes', value: '5' },
    { label: 'Questões', value: '611 + 2 apêndices' },
    { label: 'Artigos', value: '3.125' },
  ],
  entryPath: '/suma-teologica',
  glossaryPath: '/suma-teologica/glossario',
  glossaryLabel: 'Glossário Tomista',
  glossaryTooltip: 'Glossário Técnico Tomista',
  searchFilters: [
    { label: 'ST I', part: 'ST I' },
    { label: 'ST I-II', part: 'ST I-II' },
    { label: 'ST II-II', part: 'ST II-II' },
    { label: 'ST III', part: 'ST III' },
    { label: 'ST Suppl.', part: 'ST Suppl.' },
  ],
  navUnitLabel: 'Artigo',
  tocHeading: 'Estrutura do Artigo',
  latinEditionLabel: 'Edição Leonina (Latim)',
};

export const sumaTeologicaAdapter: BookAdapter = {
  meta: sumaTeologicaMeta,
  async getTree() {
    const corpus = await getSumaCorpus();
    return corpus.tree;
  },
  async getAllPages() {
    const corpus = await getSumaCorpus();
    return corpus.pages;
  },
  async getReferenceIndex() {
    const corpus = await getSumaCorpus();
    return corpus.refIndex;
  },
};
