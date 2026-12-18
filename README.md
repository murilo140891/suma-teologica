# Suma Teológica (*Summa Theologiae*) — Santo Tomás de Aquino

Edição digital aberta e navegável da **Suma Teológica** integral em língua portuguesa, acompanhada do texto crítico latino (**Edição Leonina, 1888** + *Supplementum*) sob demanda e do Glossário Técnico Tomista.

## Portal Web

- **Leitor Online (GitHub Pages):** https://murilo140891.github.io/suma-teologica/
- **Recursos:**
  - Navegação estruturada por Parte → Tratado → Questão → Artigo
  - Consulta sob demanda ao original em Latim por seção (e atalho global `L`)
  - Busca rápida e salto direto por referência via `Cmd+K` / `Ctrl+K` (ex.: `I q2 a3`, `II-II 23 1`)
  - Busca full-text em Português, Latim e Glossário com **Pagefind**
  - Temas **Linear Dark** e **Light Paper** com contraste APCA e tipografia Serif / Sans alternável

## Estrutura do Repositório

- [`suma-teologica/`](./suma-teologica/README.md) — Corpus integral em português e latim (`suma-teologica/latim/`)
  - [`GLOSSARIO.md`](./suma-teologica/GLOSSARIO.md) — Glossário Técnico Filosófico-Teológico Tomista
  - [`RELATORIO_REVISAO.md`](./suma-teologica/RELATORIO_REVISAO.md) — Relatório de revisão e integridade
- [`web/`](./web/) — Aplicação estática em **Astro** (Atomic Design, arquitetura multi-livros extensível, Pagefind)
- [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) — Build e deploy automático no GitHub Pages

## Desenvolvimento Local

```bash
cd web
pnpm install
pnpm dev
```

Para gerar o build de produção e o índice de busca local:

```bash
cd web
pnpm build
pnpm preview
```
