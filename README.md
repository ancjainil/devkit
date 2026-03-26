# ⚡ DevKit

**23 developer tools in one fast, client-side toolkit.**

[![Deploy](https://github.com/ancjainil/devkit/actions/workflows/deploy.yml/badge.svg)](https://github.com/ancjainil/devkit/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> Zero tracking. Zero backend. Everything runs in your browser.

## 🛠 Tools

| Category | Tools |
|----------|-------|
| **Transform** | JSON Formatter, SQL Formatter, CSS Minifier, Number Base Converter, YAML ↔ JSON |
| **Encode** | Base64 Codec, URL Codec, HTML Encode, String Escape (JSON/HTML/URL/Shell) |
| **Crypto** | Hash Generator (SHA-1/256/512), Password Generator with entropy scoring |
| **Text** | Regex Tester, Text Diff, Markdown Preview, String Inspector |
| **Time** | Unix Timestamp, Cron Parser, Epoch Batch Converter |
| **Generate** | UUID Generator, Lorem Generator |
| **Decode** | JWT Inspector with expiry detection |
| **Design** | Color Converter (HEX/RGB/HSL/Tailwind) |
| **Reference** | HTTP Status Codes |

## ✨ Features

- **23 tools** — everything a developer needs daily
- **100% client-side** — your data never leaves your browser
- **Keyboard shortcuts** — `⌘K` to search, `⌘1-9` for quick access
- **Instant search** — fuzzy search across all tools
- **Zero dependencies on external APIs** — works offline after first load
- **Mobile responsive** — works on any screen size
- **Dark theme** — easy on the eyes for long sessions

## 🚀 Quick Start

```bash
# Clone the repo
git clone https://github.com/ancjainil/devkit.git
cd devkit

# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

## 📦 Deploy

The repo includes a GitHub Actions workflow that auto-deploys to GitHub Pages on every push to `main`.

To enable:
1. Go to repo **Settings → Pages**
2. Set Source to **GitHub Actions**
3. Push to `main` — it deploys automatically

Live at: `https://ancjainil.github.io/devkit/`

## 🏗 Tech Stack

- **React 18** — UI framework
- **Vite 6** — Build tool
- **IBM Plex** — Typography
- **Web Crypto API** — Hashing & UUID generation
- **GitHub Pages** — Hosting (free)

## 📄 License

MIT — use it however you want.

---

Built by [Jainil Rana](https://github.com/ancjainil)
