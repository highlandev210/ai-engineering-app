# AI Engineering

A web app for learning AI engineering one short step at a time. It's made for people
who are new to the subject and shared privately.

There are 176 lessons in 12 modules, drawn as stops on a route map. A learner says
where they're starting from, and the app always shows one clear next step.

## Pages

| Page | Address | What it does |
|---|---|---|
| Welcome | `#/` (first visit) | Asks where you're starting from |
| Map | `#/` (after that) | Shows where you are, with a Continue button |
| All lessons | `#/lessons` | Every module and lesson, with search |
| Module | `#/ai/<module>` | One line of lessons, and what each one needs |
| Lesson | `#/ai/<module>/<lesson>?part=<stop>` | One stop at a time, or the full page |
| A little Python | `#/python` | What to learn before the first machine learning lesson |

Progress is saved in the browser (`ai-engineering-app-v1` in local storage). There are no
accounts, so it doesn't follow anyone to another device.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # makes the site in dist/
npm run preview    # serves dist/
npm run check      # type checks
npm run test       # all tests
npm run content    # remakes the lessons from the archive
```

Built with Svelte 5, Vite, TypeScript and `svelte-spa-router`. `npm run build` makes plain
files, so any web host can serve them. Text is set in Overpass, and code in JetBrains Mono.
Colours and fonts are in `src/styles/tokens.css`.

The tests in `scripts/toolkitAnswers.test.ts` run real commands in a temporary folder, so
they need `bash` and `git`.

## Lessons

The lesson text comes from the `.txt` files in `../Course Content/`. Order, titles and
modules come from the data inside that folder's `Study Library.html`. `npm run content`
joins the two and writes `src/content/generated/`, which is committed, so don't edit it by
hand. To use another archive, run `ARCHIVE_DIR=/path npm run content`.

## Answers

The archive has no answer key. Answers for the two beginner modules, Classical Machine
Learning (98) and Engineering Toolkit (63), were worked out from the lessons and are in
`src/content/answers/<module>.json`. Each has the right option, an explanation, and a hint
for every wrong option.

- Every question was solved twice, the second time without seeing the first answers. The
  two agreed on all 161.
- `src/content/answers.test.ts` checks that each answer matches a real question and option.
- `src/content/answers.math.test.ts` works out the sums again.
- `scripts/toolkitAnswers.test.ts` tries the shell, Git and SQL answers for real.
- If two solves disagree, or the lesson doesn't settle it, the question goes in
  `unsettled.json`, and the app doesn't mark it right or wrong.

Questions without a checked answer still work: the app saves the choice and says there's
no checked answer yet.

## Before sharing it

- Confirm you own the lessons or have permission to share them.
- Put the site behind a password or sign-in. `index.html` and `public/robots.txt` ask
  search engines to stay away, but that doesn't keep anyone out.

## Left for later

- Checked answers for the other ten modules
- Drawings for the 253 figures that only have a written description
- The missing parts of the 29 short lessons
- A dark theme
- Accounts, or progress that follows someone between devices
