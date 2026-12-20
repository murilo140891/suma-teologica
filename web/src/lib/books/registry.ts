import type { BookAdapter, BookMeta } from './types';
import { sumaTeologicaAdapter } from './adapters/suma-teologica';
import {
  hasTeologiaMoralCorpus,
  teologiaMoralAdapter,
} from './adapters/teologia-moral';

const ADAPTERS: BookAdapter[] = [
  sumaTeologicaAdapter,
  ...(hasTeologiaMoralCorpus() ? [teologiaMoralAdapter] : []),
  // Futuros livros (ex.: biblia-cnbb) serão registrados aqui
];

export function getAllBookAdapters(): BookAdapter[] {
  return ADAPTERS;
}

export function getAllBookMetas(): BookMeta[] {
  return ADAPTERS.map((a) => a.meta);
}

export function getBookAdapter(id: string): BookAdapter | undefined {
  return ADAPTERS.find((a) => a.meta.id === id || a.meta.slug === id);
}
