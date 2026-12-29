# Contributing

Bug reports and small, focused changes are welcome. For something large, open an issue first.

## Run the tests

You need Node 22 or later and OpenSSL.

```bash
npm install
npx playwright-core install chromium
npm test
```

`npm run test:unit` checks the rules alone, in a second or two. The browser tests open a separate test browser with made-up companies and a stand-in for Claude and OpenAI. They need no key and cost nothing. To use another Chromium, set `CHROME=/path/to/chromium`.

## Ground rules

- `core.js` and `org.js` stay free of browser and network code.
- Only `sw.js` changes saved data. Only `ai.js` talks to Claude or OpenAI.
- A fact needs its exact words on the page. Do not loosen that check.
- Escape anything that came from a page before showing it.
- Nothing a person paid for or wrote is deleted by one click.
- Never add real deal information, private documents or API keys, in code, tests or issues.
- Add a test for each change in behavior, and run `npm run format`.

## Google sign-in

It is off in this copy. To turn it on for your own build, make a web client in Google Cloud, allow `https://<your extension id>.chromiumapp.org/google` as a redirect address, and put its ID in `extension/config.js`.

By contributing, you agree that your work is shared under the project's license, AGPL-3.0.
