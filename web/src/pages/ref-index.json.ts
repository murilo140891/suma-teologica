import type { APIRoute } from 'astro';
import { getAllBookAdapters } from '@lib/books/registry';

export const GET: APIRoute = async () => {
  const adapters = getAllBookAdapters();
  const entries = (await Promise.all(adapters.map((a) => a.getReferenceIndex()))).flat();

  return new Response(JSON.stringify(entries), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
