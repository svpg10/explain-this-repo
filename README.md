# Explain This Repo

**A route to your first pull request on any public GitHub repository.**

Paste a repo link. It tells you what the project does, how to run it, which files to read first and which issue to pick.

> **Summaries and first PR ideas are written by AI and can be wrong.** Check them against the repository before you rely on them. This project is not affiliated with GitHub or Google.

![Explain This Repo home page](docs/screenshot.png)

## Contents

- [Why it exists](#why-it-exists)
- [What you get](#what-you-get)
- [Quick start](#quick-start)
- [How it stays honest](#how-it-stays-honest)
- [Project structure](#project-structure)
- [Status and limits](#status-and-limits)
- [Contributing](#contributing)
- [License](#license)

## Why it exists

Opening an unfamiliar codebase is the hardest part of contributing to it. A newcomer has to work out what it is, how to start it, where to look and what a maintainer would actually accept. Explain This Repo puts those answers on one page, in the order you need them.

## What you get

| Stop | What it answers |
|---|---|
| What it does | What is this project, and who is it for? |
| How to run it | Which commands does the README give? |
| Where to start reading | Which 3 to 5 files explain the most? |
| Good first issues | Which open issues did maintainers label for newcomers? |
| First PR idea | What could you try if there is no labelled issue? (AI suggestion) |
| Tech stack | What is it built with? |

The page also shows stars, forks, last push, license and whether the repo is archived. You can ask follow-up questions in a chat, copy the whole summary, or share a `?repo=owner/name` link. Results are saved in your browser, so reopening one costs no API calls.

## Quick start

You need [Node.js](https://nodejs.org) 20 or later and a [Gemini API key](https://aistudio.google.com/apikey) with restrictions applied.

```bash
git clone https://github.com/svpg10/explain-this-repo.git
cd explain-this-repo
npm install
```

Create a file called `.env.local` in the project folder:

```
GEMINI_API_KEY=your-key-here
```

Then start it:

```bash
npm run dev        # open http://localhost:3000
```

GitHub allows 60 requests an hour without a token. To get 5,000, add a read-only token to the same file:

```
GITHUB_READ_TOKEN=your-token-here
```

| Command | What it does |
|---|---|
| `npm run lint` | Type-checks the code |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves the built site |

## How it stays honest

- Good first issues come straight from GitHub. Pull requests are filtered out.
- A run command is shown only if it appears as code in the README.
- A file is suggested only if it exists in the repository's file list.
- "No labelled issues", "issues turned off" and "request failed" are shown as different things.
- Failed GitHub requests are not saved as results.

## Project structure

```
src/components/   the page: form, route map, results, chat
src/services/     GitHub requests, Gemini calls, saved results
src/types.ts      shared types
docs/             screenshot
```

Built with React 19, TypeScript, Vite, Tailwind CSS and the Google Gen AI SDK. No backend and no database.

## Status and limits

- **Run it on your own computer. Do not deploy it with a key.** There is no backend, so any key or token in `.env.local` is built into the browser code.
- Public repositories only.
- Only the first 4,000 characters of the README and up to 150 entries of the file list are read.
- The chat sees the README and file names, not the contents of the files.
- The site is not hosted.

## Contributing

Bug reports and pull requests are welcome. Run `npm run lint` and `npm run build` before opening a pull request.

## License

[MIT](LICENSE)

Made by [SVPG](https://github.com/svpg10).
