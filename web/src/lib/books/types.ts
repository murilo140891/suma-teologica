export interface BookStats {
  label: string;
  value: string;
}

export interface BookMeta {
  id: string;
  slug: string;
  title: string;
  originalTitle?: string;
  author: string;
  language: string;
  originalLanguage?: string;
  description: string;
  baseEdition?: string;
  stats: BookStats[];
  entryPath: string;
}

export type TreeNodeKind =
  | 'book'
  | 'part'
  | 'treaty'
  | 'question'
  | 'article'
  | 'prooemium'
  | 'prologue'
  | 'editorial'
  | 'glossary';

export interface TreeNode {
  id: string;
  slug: string;
  path: string;
  title: string;
  latinTitle?: string;
  code?: string;
  kind: TreeNodeKind;
  order: number;
  children?: TreeNode[];
}

export type SectionKind =
  | 'objections'
  | 'sed_contra'
  | 'respondeo'
  | 'replies'
  | 'body';

export interface ParsedSection {
  id: string;
  kind: SectionKind;
  title: string;
  latinLabel?: string;
  ptHtml: string;
  laHtml?: string;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface NavLink {
  title: string;
  reference?: string;
  href: string;
}

export interface BookPageData {
  bookId: string;
  slug: string;
  path: string;
  kind: TreeNodeKind;
  title: string;
  latinTitle?: string;
  reference: string;
  partCode?: string;
  partTitle?: string;
  treatyTitle?: string;
  questionTitle?: string;
  edition?: string;
  breadcrumbs: BreadcrumbItem[];
  sections: ParsedSection[];
  hasLatin: boolean;
  prev?: NavLink;
  next?: NavLink;
  bookPageStart?: number;
  bookPageEnd?: number;
  bookTotalPages?: number;
  childItems?: {
    title: string;
    latinTitle?: string;
    code?: string;
    href: string;
    kind: TreeNodeKind;
    countLabel?: string;
  }[];
  meta?: Record<string, string | number | boolean>;
}

export interface ReferenceIndexEntry {
  ref: string;
  norm: string;
  title: string;
  latinTitle?: string;
  href: string;
  part?: string;
}

export interface BookAdapter {
  meta: BookMeta;
  getTree(): Promise<TreeNode[]>;
  getAllPages(): Promise<BookPageData[]>;
  getReferenceIndex(): Promise<ReferenceIndexEntry[]>;
}
