# Learn AI Engineering

An interactive, browser-based course for building a practical understanding of modern AI systems, one focused step at a time.

Built for newcomers, the app turns a large collection of study notes into a guided route map. Pick a starting point, follow a clear next step, answer questions as you go, and keep your place in the browser.

[![Svelte](https://img.shields.io/badge/Svelte-5-FF3E00?logo=svelte&logoColor=white)](https://svelte.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/tested%20with-Vitest-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)

## Contents

- [Overview](#overview)
- [Highlights](#highlights)
- [How it works](#how-it-works)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Routes](#routes)
- [Project structure](#project-structure)
- [Content pipeline](#content-pipeline)
- [Practice questions](#practice-questions)
- [Testing](#testing)
- [Deployment](#deployment)
- [Notes](#notes)
- [Roadmap](#roadmap)

## Overview

The course contains **176 lessons across 12 modules**, covering foundational modeling, modern sequence architectures, quality measurement, retrieval, tool-using systems, and production deployment.

Rather than presenting every lesson as a long article, the app breaks each one into short stops:

- Read a focused part of the lesson.
- Work through examples and definitions.
- Check understanding with interactive questions.
- Review the key ideas at the end.
- Move directly to the next stop.

Progress is stored locally, so returning learners can resume where they left off without creating an account.

## Highlights

- **Guided route map** — choose a starting point based on experience, then follow a route through the material.
- **Step-by-step lessons** — read one part at a time or switch to the full-page view.
- **Interactive practice** — multiple-choice questions with explanations and hints for checked answers.
- **Content-aware search** — search across lesson text from the course index.
- **Responsive design** — works on phones, tablets, and desktops with keyboard and screen-reader support.
- **Fast static build** — outputs plain files that can be hosted anywhere.
- **Local-first progress** — no backend, accounts, or tracking required.

## How it works

1. **Choose where you are starting from.** The welcome screen asks about your background and suggests a route.
2. **Follow the map.** Each visit shows where you are and the clearest next step.
3. **Take one stop at a time.** Lessons are split into short sections with examples, figures, code, and questions.
4. **Check yourself.** Some questions have reviewed answers; others record your choice while indicating that no answer key is available yet.
5. **Review and continue.** Recap stops collect the key points, glossary terms, and additional reading.

Your progress is saved in browser storage under `ai-engineering-app-v1`. Clearing site data resets progress.

## Getting started

### Prerequisites

- Node.js 20 or newer
- npm
- `bash` and `git` for the command-level test suite

### Install and run

```bash
npm install
npm run dev
```

Open the local URL shown by Vite (usually `http://localhost:5173`).

### Production build

```bash
npm run build
npm run preview
```

The production site is written to `dist/`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run check` | Run Svelte and TypeScript checks |
| `npm run test` | Run the Vitest suite |
| `npm run test:watch` | Run tests in watch mode |
| `npm run content` | Rebuild lesson JSON from the source archive |

## Routes

| Route | Description |
| --- | --- |
| `#/` | Welcome flow on first visit; route map on return visits |
| `#/lessons` | Searchable index of every module and lesson |
| `#/ai/<module>` | Module overview with lesson list and prerequisites |
| `#/ai/<module>/<lesson>` | Step-by-step lesson view |
| `#/ai/<module>/<lesson>?part=<stop>` | Deep link to a specific lesson stop |
| `#/python` | Primer pointing to external Python learning resources |

## Project structure

```text
.
├── docs/                  Design specs and implementation notes
├── public/                Static assets, favicon, and robots.txt
├── scripts/               Content build and verification scripts
├── src/
│   ├── content/           Schema, parsers, answers, and generated lessons
│   │   ├── __fixtures__/  Parser test fixtures
│   │   ├── answers/       Checked answer data
│   │   └── generated/     Generated lesson index, search data, and JSON
│   ├── lib/
│   │   ├── blocks/        Lesson block renderers
│   │   ├── figures/       Interactive figures and illustrations
│   │   └── ...            Navigation, routing, progress, and map logic
│   ├── routes/            Page components
│   ├── styles/            Design tokens and global styles
│   ├── App.svelte         Application shell
│   └── main.ts            Entry point
├── index.html
├── package.json
└── vite.config.ts
```

## Content pipeline

Lesson data is generated ahead of time and committed under `src/content/generated/`.

The source archive is expected at `../Course Content/` and contains:

- `.txt` lesson bodies
- `Study Library.html` with module and lesson metadata

Rebuild generated content with:

```bash
npm run content
```

To use an archive stored elsewhere:

```bash
ARCHIVE_DIR=/path/to/archive npm run content
```

The build extracts lesson structure, headings, examples, definitions, figures, code blocks, questions, recaps, and glossary entries. Generated files should not be edited by hand.

## Practice questions

Reviewed answer data is stored in `src/content/answers/`. Each entry can include:

- the correct option
- an explanation
- hints for incorrect options

Questions without a reviewed answer remain usable: the app saves the selected option without marking it right or wrong. Ambiguous questions are tracked separately so they can be clarified later.

The answer tests verify that each answer maps to a real question and option. Some tests execute shell, Git, and SQL examples in temporary directories to check their results.

## Testing

```bash
npm run check
npm run test
```

The test suite covers:

- lesson and code parsing
- content indexing and search
- rendering every generated lesson
- progress persistence
- route and navigation behavior
- answer data integrity
- shell and toolkit examples

## Deployment

`npm run build` emits a static site in `dist/`. Deploy that folder to any static host.

The app is intended to be shared privately. Before publishing publicly:

- confirm you have the right to share all course material
- place the site behind authentication or a password gate
- keep `noindex` and `robots.txt` rules in place if the site should stay out of search engines

## Notes

- No backend is required.
- Progress does not sync between browsers or devices.
- Lesson data and checked answers are versioned with the repository.
- The interface uses Overpass for body text and JetBrains Mono for code, with tokens defined in `src/styles/tokens.css`.

## Roadmap

- Expand checked answers across the remaining modules
- Add illustrations for figures that currently have written descriptions
- Fill in incomplete short lessons
- Add a dark theme
- Add optional accounts and cross-device progress sync
