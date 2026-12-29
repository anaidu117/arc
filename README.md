<p align="center"><img src="extension/assets/icon128.png" width="96" alt=""></p>
<h1 align="center">Arc</h1>
<p align="center">A sourcing engine for private companies, built into Chrome.<br>Free, open source, and your data stays in your browser.</p>
<p align="center"><a href="https://anaidu117.github.io/arc/"><b>Open Arc's Website</b></a></p>

![Arc's deal pool](docs/pool.png)

Press Arc on any company's website. It reads the public pages, checks SEC filings, looks for what is missing on the web, and shows each fact with its source. Then it judges the company against your own thesis: take the call, keep watching, or pass, and why.

## What it does

- **Profiles with sources.** A fact is kept only if its words are on the page it came from. When two sources disagree, you see both.
- **Recommendations by fixed rules.** Claude or an OpenAI model rates the evidence. The rules in [`extension/core.js`](extension/core.js) make the call, so you can read exactly why.
- **Your thesis.** Stages, sectors, regions, deal breakers, preferences and what matters most.
- **A memory.** Your calls, your reasons and past deals shape what Arc says next.
- **New raises.** Recent private rounds from SEC Form D filings, ready to screen.
- **A pool.** Folders, saved views, a table, and what needs you today.

![A company in Arc, with each fact and its source](docs/company.png)

The companies in these pictures are real, with facts from public pages read in December 2026. The investor and the recommendations are made up, and none of the companies has a link to Arc.

## Install

There is no store version yet. The [website](https://anaidu117.github.io/arc/add.html) walks through these steps with pictures.

1. Download [Arc.zip](https://anaidu117.github.io/arc/arc.zip) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `Arc` folder.
4. Pin Arc, open a company's website, and press it.
5. Paste a [Claude](https://platform.claude.com/settings/keys) or [OpenAI](https://platform.openai.com/api-keys) API key. Set a spending limit on it first. You can add both and switch models.

Arc is free. You pay Anthropic or OpenAI for what you use, apart from any Claude or ChatGPT plan. We expect well under 1 cent a company with Claude's light model, from profile to recommendation. OpenAI's light model has the same listed prices, but has not been measured on real companies yet. Web searches go through Firecrawl, which is free for a few companies a day. Add your own Parallel or Firecrawl key in Your Profile for more. Arc stops at a weekly limit you set.

## Connect Claude Or ChatGPT

Have either one source for you over MCP. It searches thousands of recent raises on your computer and the web against your thesis, skips companies you have seen, and leaves the good ones in Arc under Discover, MCP Suggestions. It can also answer questions about your pool.

1. With [Node](https://nodejs.org) 22 or later, run `node mcp/install.js` inside the folder Chrome loads. It adds Arc to Claude Code and Codex, whichever you have. The ChatGPT desktop app shares its MCP settings with Codex.
2. In Arc, open Your Profile and turn on Share With MCP.
3. Start a new chat and say “Source 20 companies for me with Arc.” For the desktop apps, the first step prints settings to paste if Arc is not there yet.

ChatGPT on the web cannot reach your computer by itself. `bash mcp/chatgpt.sh` connects it through OpenAI's [tunnel client](https://github.com/openai/tunnel-client/releases/latest), with your own tunnel and runtime key. This route has not been tested end to end.

Found a post, article or list worth checking? Paste it under Discover, MCP Suggestions and copy the request, or use the `source_from` prompt. It takes every company named, skips the ones you have seen, and saves only those that fit.

Ask “Check the AI visibility of Acme with Arc” to see whether AI names a company in your pool when a buyer asks what to use, and who it names instead. `node mcp/visibility.js "Acme"` does it with a new Claude session for each question. It is a hint, and never affects a recommendation.

Nothing joins your pool until you add it. On a Mac, `node mcp/install.js --daily 8` has Claude source every weekday at 8, and `--daily off` stops it. It uses your Claude Code plan. `node mcp/install.js --remove` undoes it.

## Your data

Everything you save stays in your browser. There is no Arc server and no tracking. When you ask for a profile or a recommendation, the company's public pages, its saved facts, your notes on it and your thesis go to Anthropic or OpenAI, whichever model you chose, with your own key. [PRIVACY.md](PRIVACY.md) has the details.

## What to know before relying on it

- It is a first pass, not advice. It works from public information, and young companies publish little.
- The same company can be rated differently on different runs. The rules are fixed, the model's ratings are not.
- In a small test, Arc said to take the call on 3 of 10 companies one seed fund had backed, and on none of 7 that were poor fits. Expect it to miss good companies.
- Filings are a saved copy, through 4 December 2026.

## How it is built

Plain JavaScript, with no build step. Edit a file, press reload in `chrome://extensions`, and see it.

| File | What it does |
|---|---|
| `core.js`, `org.js` | Records and rules: sources, the recommendation, folders, taste. No browser code |
| `ai.js` | Every question sent to Claude or OpenAI, and the checks on every reply |
| `sw.js` | The only place that changes saved data |
| `reader.js` | Reads a company's public pages |
| `filings.js`, `filings/` | Looks companies up in saved SEC filings, offline |
| `mcp/` | The connection to Claude and ChatGPT, and its setup |
| `ui.js`, `panel.js`, `site.js`, `motion.js`, `app.css` | The pop-up and the full app |

See [CONTRIBUTING.md](CONTRIBUTING.md) to run the tests.

## License

[AGPL-3.0](LICENSE). You may use, change and share Arc. If you offer a changed version to others, including over a network, share your changes under the same license. Third-party parts are listed in [`extension/NOTICE.txt`](extension/NOTICE.txt).

Arc is an independent project. It is not connected to Anthropic, OpenAI, Google, the SEC, or the Arc browser.
