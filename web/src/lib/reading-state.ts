export interface BookmarkEntry {
  bookId: string;
  path: string;
  href: string;
  title: string;
  reference: string;
  sectionId?: string;
  sectionLabel?: string;
  scrollPct?: number;
  bookLeaf?: number;
  updatedAt: number;
}

export interface RestoreScrollPayload {
  path: string;
  sectionId?: string;
  scrollPct?: number;
  bookLeaf?: number;
}

export type PaperTone = 'polen' | 'sepia';
export type SerifFont = 'literata' | 'newsreader';
export type MobileBookLayout = 'paged' | 'scroll';

const EVENT_NAME = 'livros:reading-state-change';
const RESTORE_KEY = 'livros:restore-scroll';
const BOOK_MODE_KEY = 'livros:book-mode';
const BOOK_FULLSCREEN_KEY = 'livros:book-fullscreen';
const MOBILE_LAYOUT_KEY = 'livros:mobile-book-layout';
const PAPER_TONE_KEY = 'livros:paper-tone';
const SERIF_FONT_KEY = 'livros:serif-font';

function bookmarkKey(bookId: string): string {
  return `livros:bookmark:${bookId}`;
}

function favoritesKey(bookId: string): string {
  return `livros:favorites:${bookId}`;
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getBookmark(bookId: string): BookmarkEntry | null {
  try {
    return safeParse<BookmarkEntry | null>(localStorage.getItem(bookmarkKey(bookId)), null);
  } catch {
    return null;
  }
}

export function setBookmark(entry: BookmarkEntry): void {
  try {
    localStorage.setItem(bookmarkKey(entry.bookId), JSON.stringify(entry));
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { bookId: entry.bookId } }));
  } catch {}
}

export function clearBookmark(bookId: string): void {
  try {
    localStorage.removeItem(bookmarkKey(bookId));
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { bookId } }));
  } catch {}
}

export function getFavorites(bookId: string): BookmarkEntry[] {
  try {
    const list = safeParse<BookmarkEntry[]>(localStorage.getItem(favoritesKey(bookId)), []);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function isFavorite(bookId: string, path: string): boolean {
  return getFavorites(bookId).some((item) => item.path === path);
}

export function toggleFavorite(entry: BookmarkEntry): boolean {
  const list = getFavorites(entry.bookId);
  const idx = list.findIndex((item) => item.path === entry.path);
  let added = false;

  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.unshift(entry);
    added = true;
  }

  try {
    localStorage.setItem(favoritesKey(entry.bookId), JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { bookId: entry.bookId } }));
  } catch {}

  return added;
}

export function removeFavorite(bookId: string, path: string): void {
  const list = getFavorites(bookId).filter((item) => item.path !== path);
  try {
    localStorage.setItem(favoritesKey(bookId), JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { bookId } }));
  } catch {}
}

export function getAllBookmarks(): BookmarkEntry[] {
  const results: BookmarkEntry[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('livros:bookmark:')) {
        const parsed = safeParse<BookmarkEntry | null>(localStorage.getItem(k), null);
        if (parsed && parsed.href) results.push(parsed);
      }
    }
  } catch {}
  return results.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getAllFavorites(): BookmarkEntry[] {
  const results: BookmarkEntry[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('livros:favorites:')) {
        const parsed = safeParse<BookmarkEntry[]>(localStorage.getItem(k), []);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item && item.href) results.push(item);
          }
        }
      }
    }
  } catch {}
  return results.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function scheduleScrollRestore(payload: RestoreScrollPayload): void {
  try {
    sessionStorage.setItem(RESTORE_KEY, JSON.stringify(payload));
  } catch {}
}

export function consumeScrollRestore(currentPath: string): RestoreScrollPayload | null {
  try {
    const raw = sessionStorage.getItem(RESTORE_KEY);
    if (!raw) return null;
    const payload = safeParse<RestoreScrollPayload | null>(raw, null);
    if (payload && payload.path === currentPath) {
      sessionStorage.removeItem(RESTORE_KEY);
      return payload;
    }
  } catch {}
  return null;
}

export function detectCurrentSection(): { sectionId?: string; sectionLabel?: string; scrollPct: number } {
  const docEl = document.documentElement;
  const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
  const scrollPct = Math.min(100, Math.max(0, Math.round((window.scrollY / maxScroll) * 100)));

  const headings = Array.from(document.querySelectorAll<HTMLElement>('.org-article__section h2[id]'));
  if (headings.length === 0) {
    return { scrollPct };
  }

  let active: HTMLElement | undefined = headings[0];
  const threshold = window.scrollY + 140;
  for (const h of headings) {
    const top = h.getBoundingClientRect().top + window.scrollY;
    if (top <= threshold) {
      active = h;
    } else {
      break;
    }
  }

  return {
    sectionId: active?.id,
    sectionLabel: active?.textContent?.trim() || undefined,
    scrollPct,
  };
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function onReadingStateChange(handler: (bookId?: string) => void): () => void {
  const listener = (e: Event) => {
    const custom = e as CustomEvent<{ bookId?: string }>;
    handler(custom.detail?.bookId);
  };
  window.addEventListener(EVENT_NAME, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(EVENT_NAME, listener);
    window.removeEventListener('storage', listener);
  };
}

export function getBookMode(): boolean {
  try {
    return localStorage.getItem(BOOK_MODE_KEY) === 'on';
  } catch {
    return false;
  }
}

export function setBookMode(enabled: boolean): void {
  try {
    localStorage.setItem(BOOK_MODE_KEY, enabled ? 'on' : 'off');
  } catch {}
  document.documentElement.setAttribute('data-book-mode', enabled ? 'on' : 'off');
  window.dispatchEvent(new CustomEvent('livros:book-mode-change', { detail: { enabled } }));
}

export function getPaperTone(): PaperTone {
  try {
    return localStorage.getItem(PAPER_TONE_KEY) === 'sepia' ? 'sepia' : 'polen';
  } catch {
    return 'polen';
  }
}

export function setPaperTone(tone: PaperTone): void {
  try {
    localStorage.setItem(PAPER_TONE_KEY, tone);
  } catch {}
  document.documentElement.setAttribute('data-paper-tone', tone);
  window.dispatchEvent(new CustomEvent('livros:paper-tone-change', { detail: { tone } }));
}

export function getSerifFont(): SerifFont {
  try {
    return localStorage.getItem(SERIF_FONT_KEY) === 'newsreader' ? 'newsreader' : 'literata';
  } catch {
    return 'literata';
  }
}

export function setSerifFont(font: SerifFont): void {
  try {
    localStorage.setItem(SERIF_FONT_KEY, font);
  } catch {}
  document.documentElement.setAttribute('data-serif-font', font);
  window.dispatchEvent(new CustomEvent('livros:serif-font-change', { detail: { font } }));
}

export function getBookFullscreen(): boolean {
  try {
    return localStorage.getItem(BOOK_FULLSCREEN_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setBookFullscreen(enabled: boolean): void {
  try {
    localStorage.setItem(BOOK_FULLSCREEN_KEY, enabled ? 'on' : 'off');
  } catch {}
  document.documentElement.setAttribute('data-book-fullscreen', enabled ? 'on' : 'off');
  window.dispatchEvent(new CustomEvent('livros:fullscreen-change', { detail: { active: enabled } }));
}

export function getMobileBookLayout(): MobileBookLayout {
  try {
    return localStorage.getItem(MOBILE_LAYOUT_KEY) === 'scroll' ? 'scroll' : 'paged';
  } catch {
    return 'paged';
  }
}

export function setMobileBookLayout(layout: MobileBookLayout): void {
  try {
    localStorage.setItem(MOBILE_LAYOUT_KEY, layout);
  } catch {}
  document.documentElement.setAttribute('data-mobile-book-layout', layout);
  window.dispatchEvent(new CustomEvent('livros:mobile-layout-change', { detail: { layout } }));
}

