<div align="center">

<img src="docs/banner.svg" alt="My Portfolio banner" width="100%" />

<br />

# ✨ My Portfolio ✨

**Um portfólio moderno, tipado e com avatar 3D procedural.** 🧑‍💻🚀

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind](https://img.shields.io/badge/Tailwind-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Three.js](https://img.shields.io/badge/Three.js-3D-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org)
[![MDX](https://img.shields.io/badge/MDX-Content-FCB32C?style=for-the-badge&logo=mdx&logoColor=black)](https://mdxjs.com)
[![Vitest](https://img.shields.io/badge/Tested_with-Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev)
[![OpenSpec](https://img.shields.io/badge/Spec--Driven-OpenSpec-8A2BE2?style=for-the-badge)](https://github.com/Fission-AI/OpenSpec)

[🚀 Quick start](#-quick-start) •
[🧰 Comandos](#-comandos) •
[📝 Conteúdo](#-atualizar-o-conteúdo) •
[🗺️ Rotas](#️-rotas) •
[📐 Specs](#-specs-com-openspec) •
[🌍 Deploy](#-deploy)

</div>

---

## 🌟 Destaques

| | Funcionalidade | Detalhes |
| :-: | --- | --- |
| ⚡ | **Vite + React 19** | Dev server instantâneo e build otimizado |
| 🎨 | **Tailwind CSS v4** | Estilo utilitário com componentes `ui/` reutilizáveis |
| 📄 | **Conteúdo em MDX** | Projetos, artigos, cursos e skills versionados no Git |
| 🛡️ | **Frontmatter validado** | Schemas Zod — conteúdo inválido quebra o build |
| 🧑‍🎤 | **Avatar 3D procedural** | Three.js / react-three-fiber, configurável por traços; acompanha o visitante pelas secções da homepage, sorri quando ele clica e dá piscadelas |
| 🧭 | **Rotas baseadas em ficheiros** | Routing com o **ts-file-router**, tecnologia desenvolvida por mim |
| ✉️ | **Formulário de contacto** | Web3Forms + honeypot, sem expor o email no site |
| 📐 | **Spec-driven development** | Propostas e specs geridas com OpenSpec |
| 🤖 | **CI/CD** | GitHub Actions + deploy em GitHub Pages |

## 🖼️ Preview

<div align="center">
  <img src="public/avatar.png" alt="Avatar do portfólio" width="220" />
  <br />
  <sub>🧔 O avatar do portfólio — o modelo 3D é gerado proceduralmente a partir do <code>profile.mdx</code></sub>
</div>

## 🚀 Quick start

```bash
# 1️⃣ Instalar dependências
npm install

# 2️⃣ Arrancar o servidor de desenvolvimento
npm run dev

# 3️⃣ Gerar o build de produção
npm run build
```

> 💡 O `npm run dev` regenera automaticamente `src/pages/routes.ts`.

## 🧰 Comandos

| Comando | O que faz |
| --- | --- |
| 🔥 `npm run dev` | Servidor de desenvolvimento (regenera `src/pages/routes.ts`) |
| 📦 `npm run build` | Valida conteúdo, gera rotas, faz typecheck e build |
| 🧪 `npm test` | Corre os testes (Vitest) |
| 🧹 `npm run lint` | Lint com oxlint |
| 🔎 `npm run typecheck` | Verificação de tipos |
| 🆕 `npm run new -- articles my-slug` | Cria um MDX em rascunho (`projects`, `articles`, `courses`, `skills`) |
| ✅ `npm run validate:content` | Valida todo o frontmatter contra os schemas Zod |
| 📐 `npm run validate:specs` | Valida as specs do OpenSpec |

## 🏗️ Arquitetura

```mermaid
flowchart LR
    A[📝 content/*.mdx] -->|Zod schemas| B{✅ validate:content}
    B --> C[⚙️ Vite + MDX]
    D[🧭 src/pages/**/page.tsx] -->|ts-file-router| E[🗺️ routes.ts]
    E --> C
    F[🧑‍🎤 Avatar 3D<br/>Three.js] --> C
    C --> G[📦 Build estático]
    G --> H[🌍 GitHub Pages]
```

### 📁 Estrutura

```text
my-portfolio/
├── 📝 content/            # Conteúdo em MDX (fonte da verdade)
│   ├── profile.mdx        #   perfil + traços do avatar
│   ├── projects/          #   💼 projetos
│   ├── articles/          #   📰 artigos
│   ├── courses/           #   🎓 cursos
│   └── skills/            #   🛠️ skills
├── 🧩 src/
│   ├── components/        # ui, layout, sections, cards, common, routing, mdx
│   ├── features/avatar/   # 🧑‍🎤 avatar 3D (model/ geometria, behavior/ expressões, view/ canvas)
│   ├── pages/             # 🧭 rotas (page.tsx / layout.tsx)
│   ├── content/           # schemas Zod + loaders
│   ├── types/             # declarações (mdx.d.ts)
│   ├── hooks/             # hooks React (useMeta, useSlidingIndicator)
│   └── lib/               # utilitários (router, theme, splash…)
├── 📐 openspec/           # propostas e specs
├── 🖼️ public/             # assets estáticos
├── 📜 scripts/            # validação e scaffolding
└── 🤖 .github/workflows/  # CI + deploy
```

## 📝 Atualizar o conteúdo

Edita ou adiciona ficheiros em `content/` e faz commit. Os schemas vivem em `src/content/schemas.ts`; frontmatter inválido faz falhar o `npm run build`. ❌

> 🙈 `draft: true` esconde a entrada das listas e rotas nos builds de produção.

- 👤 `content/profile.mdx` — nome, headline, links, bio e os traços do `avatar`
  (`skinTone`, `hairStyle`, `hairColor`, `glasses`, `beard`, `outfitColor`)
- 💼 `content/projects/*.mdx`
- 🛠️ `content/skills/*.mdx`
- 🎓 `content/courses/*.mdx`
- 📰 `content/articles/*.mdx`

## 🗺️ Rotas

> 🛠️ O routing usa o **ts-file-router**, uma tecnologia que desenvolvi para tornar o sistema de rotas mais ágil e **opinativo**: a estrutura de pastas define as rotas.

As páginas são `src/pages/**/page.tsx` (+ `layout.tsx`); pastas `$slug` são segmentos dinâmicos. O ficheiro `src/pages/routes.ts` é **gerado** e está no `.gitignore`. 🪄

| Rota | Origem |
| --- | --- |
| `/` | 🏠 `src/pages/page.tsx` |
| `/projects`, `/projects/:slug` | 💼 `src/pages/projects/` |
| `/skills` | 🛠️ `src/pages/skills/` |
| `/courses` | 🎓 `src/pages/courses/` |
| `/articles`, `/articles/:slug` | 📰 `src/pages/articles/` |
| `*` | 🧭 `NotFound.tsx` |

## 📐 Specs com OpenSpec

`openspec/` contém as propostas de alteração (`npx openspec list`). Valida com `npm run validate:specs`. ✅

## 🌍 Deploy

Deploy em **GitHub Pages** via `.github/workflows/deploy.yml`. 🚢

- 👤 Define o teu username em `.github/CODEOWNERS`
- 🔒 Ativa a branch protection
- 🌐 Usa `VITE_BASE` para configurar o *base path* (por omissão `/`)
- ✉️ Formulário de contacto: cria uma chave em [Web3Forms](https://web3forms.com) (o destino do email fica configurado lá) e guarda-a como variável do repositório `WEB3FORMS_KEY` (Settings → Variables). Em local, copia `.env.example` para `.env.local`. Sem chave, o formulário não aparece e ficam só os links sociais.

---

<div align="center">

Feito com 💜, ☕ e muito TypeScript.

<sub>⭐ Se gostaste, deixa uma estrela!</sub>

</div>
