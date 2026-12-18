import { defineConfig } from 'astro/config';

const isGitHubPages = process.env.GITHUB_ACTIONS === 'true';
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1] || 'suma-teologica';

export default defineConfig({
  output: 'static',
  site: process.env.SITE_URL || 'https://murilo140891.github.io',
  base: process.env.BASE_PATH ?? (isGitHubPages ? `/${repoName}` : '/'),
  build: {
    format: 'directory',
  },
  vite: {
    build: {
      assetsInlineLimit: 0,
    },
  },
});
