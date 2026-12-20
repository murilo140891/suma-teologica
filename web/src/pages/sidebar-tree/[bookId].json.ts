import type { APIRoute, GetStaticPaths } from 'astro';
import { getAllBookAdapters } from '@lib/books/registry';
import type { TreeNode } from '@lib/books/types';

interface CompactTreeNode {
  t: string;
  p: string;
  c?: string;
  k?: CompactTreeNode[];
}

function compactNodes(nodes: TreeNode[]): CompactTreeNode[] {
  return nodes.map((node) => {
    const out: CompactTreeNode = {
      t: node.title,
      p: node.path,
    };
    if (node.code) out.c = node.code;
    if (node.children && node.children.length > 0) {
      out.k = compactNodes(node.children);
    }
    return out;
  });
}

export const getStaticPaths: GetStaticPaths = () => {
  return getAllBookAdapters().map((adapter) => ({
    params: { bookId: adapter.meta.id },
    props: { adapter },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const { adapter } = props as { adapter: ReturnType<typeof getAllBookAdapters>[number] };
  const tree = await adapter.getTree();
  return new Response(JSON.stringify(compactNodes(tree)), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
