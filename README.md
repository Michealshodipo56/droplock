<div align="center">

# DropLock

**Private notes. Password-protected lockers. Simple file sharing.**

[![Visit DropLock](https://img.shields.io/badge/Live%20application-DropLock-0F766E?style=for-the-badge)](https://droplock.vercel.app)
![HTML](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)

<a href="https://droplock.vercel.app/"><img src="og-image.png" alt="DropLock project preview" width="900"></a>

</div>

## At a glance

| Explore | What it does |
| --- | --- |
| **Lockers** | Keep notes behind a locker password without an account. |
| **Transfer** | Share a file peer-to-peer or through an expiring code. |
| **Reopen** | Return to an existing locker from another session and sync saved notes. |

## Overview

DropLock is a privacy-oriented web application for storing notes and files in named, password-protected lockers and transferring files between devices. It avoids conventional account registration: the locker name and password are the primary access mechanism.

This repository contains the static HTML, CSS and JavaScript frontend. Storage, authentication and transfer coordination depend on a separate [Go backend](https://github.com/Michealshodipo56/droplock-backend).

## User journey

```mermaid
flowchart LR
  A[Create or unlock locker] --> B[Authenticated workspace]
  B --> C[Notes and attachments]
  B --> D[File vault]
  B --> E[Device transfer]
```

> **Security scope:** password protection is not proof of end-to-end encryption or an independent security audit. Use HTTPS, a strong unique password and a trusted backend. Browser-side caches and session storage are part of the current design; review the privacy implications before storing sensitive information.

## What DropLock Does

DropLock gives users a simple way to keep private notes and files in named lockers they control entirely through a password.

| Capability | Description |
|------------|-------------|
| **Private lockers** | Create or open a locker with a name and password. Each locker is an isolated vault for notes and files. |
| **Note editor** | Write and format notes in a dedicated editor with per-note file attachments. Unsaved edits autosave once per minute; Save and Ctrl+S save immediately. |
| **File vault** | Upload, download, and manage encrypted files inside a locker. |
| **Secure transfer** | Send files directly between devices or via short-lived share codes. |
| **Account recovery** | Optional recovery email for password reset when access is lost. |

DropLock is designed around ephemeral, user-owned sessions rather than traditional accounts. The frontend communicates with a separate backend API for storage, authentication tokens, and transfer relay.

---

## Core Principles

- **No accounts** — Access is gated by locker name and password only.
- **Password-protected access** — Locker and note pages require authentication before content is shown.
- **Minimal tracking** — No analytics layer in the client; session data stays in the browser.
- **Static delivery** — No build step or framework runtime; fast to deploy on any static host.

---

## Application Pages

| Page | File | Purpose |
|------|------|---------|
| Entry | `index.html` | Create or unlock a locker, view recent lockers, recover access |
| Locker | `locker.html` | Note list, file vault, locker settings |
| Note | `note.html` | Full-screen note editor with toolbar and file uploads |
| Transfer | `transfer.html` | Device-to-device transfer and encrypted code sharing |
| About | `about.html` | Product overview and usage guide |
| Privacy | `privacy.html` | Privacy policy |
| Recovery | `recovery.html` | Redirects to the entry page recovery flow |

---

## Project Structure

```
droplock/
├── index.html          # Entry terminal
├── locker.html         # Locker workspace
├── note.html           # Note editor
├── transfer.html       # File transfer
├── about.html
├── privacy.html
├── recovery.html
├── app.js              # Shared UI logic (theme, transfers, modals, tour)
├── config.js           # API base URL and locker session helpers
├── note-content.js     # Safe recovery of previously escaped note formatting
├── purify.min.js       # Locally bundled DOMPurify for offline-safe note rendering
├── style.css           # Design system and component styles
├── robots.txt
├── sitemap.xml
└── images/             # Logos, favicon, and brand assets
```

---

## Architecture

The frontend is a multi-page static application. Each HTML page loads `config.js` for API configuration and, where needed, page-specific inline scripts or `app.js` for shared behaviour.

```
Browser (DropLock frontend)
        │
        │  HTTPS / REST
        ▼
DropLock backend API
        │
        ▼
   Locker storage, notes, files, transfers
```

### Authentication flow

1. User enters a locker name and password on the entry page.
2. The client calls `POST /api/locker/check` to determine whether the locker exists.
3. The client creates or opens the locker via `POST /api/locker/create` or `POST /api/locker/open`.
4. On success, a session token is stored in `sessionStorage` and sent as `X-Locker-Token` on subsequent requests.
5. Direct links to `locker.html` or `note.html` without a valid session redirect to the entry page password modal—cached content is never shown before authentication.

### Client storage

| Key | Storage | Purpose |
|-----|---------|---------|
| `droplock.theme` | localStorage | Dark / light mode preference |
| `droplock.recentVaults` | localStorage | Recently opened locker names |
| `droplock.apiBaseUrl` | localStorage | Optional API endpoint override |
| `droplock.deviceName` | localStorage | Display name for transfer presence |
| `droplock.lockerCache:{name}` | localStorage | Offline cache (post-authentication only) |
| `droplock.lockerToken:{name}` | sessionStorage | Authenticated session token |
| `droplock.lockerPassword:{name}` | sessionStorage | Password retained for change-password flow |
| `droplock.sessionId` | sessionStorage | Transfer presence session ID |

---

## Configuration

API base URL resolution is handled in `config.js`:

1. `?api=` query parameter (persisted to `localStorage`)
2. `localStorage.droplock.apiBaseUrl`
3. Same-origin when served from the backend host or `localhost:8080`
4. Default production API: `https://droplock-backend-vesm.onrender.com`

```javascript
// Available on all pages after config.js loads
window.__DROPLOCK_API_BASE_URL
```

To point a local static server at a backend running on port 8080:

```
http://localhost:3000/?api=local
```

---

## Running Locally

### Option 1 — With the DropLock backend (recommended)

Serve the frontend through the backend so API calls use the same origin:

```bash
# In the droplock-backend repository
go run ./cmd/server

# Open http://localhost:8080
```

### Option 2 — Static server with remote or local API

```bash
npx serve .
# Open http://localhost:3000
# Add ?api=local if your backend runs on localhost:8080
```

No install or build step is required for the frontend.

---

## Deployment

The production frontend is deployed as static files (e.g. Vercel, Netlify, or any static host). Set the backend API URL via `config.js` defaults or environment-specific hosting configuration.

Requirements:

- HTTPS in production
- Backend API reachable from the browser (`connect-src` in CSP allows API origins)
- `images/` and static assets included in the deploy root

---

## Browser Support

| Browser | Support |
|---------|---------|
| Chrome 90+ | Supported |
| Firefox 88+ | Supported |
| Safari 15+ | Supported |
| Edge 90+ | Supported |
| Internet Explorer | Not supported |

---

## Related Repositories

| Repository | Role |
|------------|------|
| **droplock** (this repo) | Public-facing web frontend |
| **droplock-backend** | Go API server, storage, and transfer relay |

---

## License

Proprietary. All rights reserved unless otherwise stated by the project owner.
