# Privacy

Arc has no server, no accounts of its own, no analytics and no ads. Its makers receive nothing from it.

## What stays in your browser

Companies, facts, notes, decisions, your thesis, your profile and photo, and your Claude and OpenAI API keys. They are kept in Chrome's local storage for the extension. Removing Arc from Chrome deletes them. Backups are files you save yourself, and never include the keys.

Keys are not encrypted beyond what Chrome and your computer provide. Anyone who can use your browser profile could reach them, so give each one a spending limit.

## What leaves your browser, and when

| When | What is sent | To |
|---|---|---|
| You ask for a profile, recommendation, answer, or draft | The page text, a deck you added, saved facts, your notes on that company, your thesis, and past decisions that look similar | Anthropic or OpenAI, whichever model you chose, with your key |
| You look for similar companies, or a new company is sorted into a folder | A short description of the company, your thesis or your folder names | Anthropic or OpenAI, whichever model you chose, with your key |
| Web search is on | Search queries with the company's name, website, people and what it does | Firecrawl, or Parallel when you add its key, or your model provider's own web search when neither can be reached |
| You add a search key | The key, with each search | Parallel or Firecrawl, whichever issued it |
| You screen a company from the full app | An ordinary visit to that website | That website |
| You open a link such as LinkedIn or Crunchbase | The company's name, in the search address | That website |
| You choose to sign in with Google | A sign-in request. Google returns your name, email and photo | Google |

Your name, role, firm and email are added to email drafts on your computer, and are not sent to Claude or OpenAI. If you type them into a note or a thesis, they are part of that text.

## Share With MCP

This is off until you turn it on. Arc then keeps a copy of your saved companies, notes, decisions, thesis and folders in one file on your computer (`~/.arc-pool/pool.json`), readable only by your user account. Claude Code, Codex and the Claude and ChatGPT desktop apps can read it through Arc's own connection, which does not use the network. They can also suggest companies. They wait in the same folder until Arc opens, and join your pool only when you add them. When an assistant sources for you, it searches the web itself, so its searches can reflect your thesis. The copy also lists companies you were shown or passed on, so they are not suggested twice. What it reads in a chat goes to Anthropic or OpenAI under the account you use there. The copy never holds your API keys, name or email. Turning it off deletes the copy.

ChatGPT on the web is different. If you run `mcp/chatgpt.sh`, what ChatGPT asks for travels through a tunnel run by OpenAI, until you stop it.

Anthropic and OpenAI handle what they receive under their own terms ([Anthropic](https://www.anthropic.com/legal), [OpenAI](https://openai.com/policies)). SEC filings are looked up in a copy that ships with Arc, so no one sees which companies you check there.

## The website

[Arc's website](https://anaidu117.github.io/arc-site/) is a set of plain pages on GitHub Pages, which sees visits as any web host does. It has no analytics. An account made there is a name and an email kept in that browser. It is not sent anywhere, and Log Out deletes it. If Arc is installed, the site can ask it to open your dashboard, which fills in your name and email if they are blank. The site cannot read anything from Arc.

## Permissions

- **anaidu117.github.io/arc-site:** a small script on Arc's own website, so Get Started can open your dashboard.
- **activeTab, scripting:** read the page you are on, only when you press Arc.
- **storage, unlimitedStorage:** keep your pool.
- **sidePanel:** show Arc beside a page.
- **identity:** Google sign-in, if you use it.
- **nativeMessaging (optional):** asked for only when you turn on Share With MCP.
- **All websites (optional):** asked for only when you have the full app read a site.
