# DropLock — Frontend

The DropLock frontend is a static HTML/CSS/JavaScript application. It communicates with the Go backend over a REST API and requires no build step or JavaScript framework.

For the full project overview, architecture, and deployment guide, see the [root README](../README.md).

**Production:** [https://droplock-backend-vesm.onrender.com](https://droplock-backend-vesm.onrender.com)

---

## Table of Contents

- [Pages](#pages)
- [Directory Structure](#directory-structure)
- [Configuration](#configuration)
- [Client Storage](#client-storage)
- [Authentication Flow](#authentication-flow)
- [API Integration](#api-integration)
- [Design System](#design-system)
- [Running Locally](#running-locally)

---

## Pages

| Page | File | Purpose |
|------|------|---------|
| Entry | `index.html` | Create or open a locker; recent vaults; account recovery |
| Locker | `locker.html` | Note vault, file vault, settings, sync status |
| Note | `note.html` | Full-screen note editor with toolbar and per-note file uploads |
| Transfer | `transfer.html` | Device radar, inbox transfers, encrypted code mode |
| About | `about.html` | Platform overview and how-to guide |
| Privacy | `privacy.html` | Privacy policy |
| Recovery | `recovery.html` | Standalone password recovery flow |

### Entry (`index.html`)

Users enter a locker name and password. The app checks whether the locker exists, then either creates a new vault or opens an existing one. Includes a recent-vaults panel, password modal, recovery flow, and an optional onboarding tour (Driver.js).

### Locker (`locker.html`)

Three-panel workspace after authentication:

| Panel | Contents |
|-------|----------|
| Sidebar | Navigation (Notes / Files / Settings), theme toggle |
| Centre | Note cards; opens `note.html` for editing |
| Right | File vault with drag-and-drop upload zone |

Features include local cache for instant load, optimistic delete tombstones, recovery-email nudge, and mobile-responsive stacked layout.

### Note (`note.html`)

Dedicated editor page with rich-text toolbar, Ctrl+S / Cmd+S save, auto-save, and a per-note file drop zone. On mobile, the editor sits above the file panel with internal scrolling.

### Transfer (`transfer.html`)

Two modes:

1. **Direct** — scan for online devices and send files via server relay
2. **Code** — upload files, receive a shareable code, auto-expires after 5 minutes

---

## Directory Structure

```
droplock/
├── index.html
├── locker.html
├── note.html
├── transfer.html
├── about.html
├── privacy.html
├── manifesto.html          # redirects to privacy.html
├── recovery.html
├── app.js                  # shared logic — theme, transfers, transitions, tour
├── style.css               # design system (~4800 lines)
├── config.js               # API base URL resolution
└── images/
    ├── DropLock_logo-.webp
    ├── droplock-black-logo.webp
    ├── droplock-icon.png
    └── favicon.ico
```

---

## Configuration

API base URL resolution (`config.js`):

1. `?api=` query parameter → saved to `localStorage`
2. `localStorage.droplock.apiBaseUrl`
3. Same-origin when hosted on Render or `localhost:8080`
4. Fallback: `https://droplock-backend-vesm.onrender.com`

```javascript
// Used by all pages after config.js loads
window.__DROPLOCK_API_BASE_URL
```

Force local backend when using a static dev server:

```
http://localhost:3000/?api=local
```

---

## Client Storage

| Key | Storage | Purpose |
|-----|---------|---------|
| `droplock.theme` | localStorage | Dark / light mode |
| `droplock.recentVaults` | localStorage | Recent locker names on entry page |
| `droplock.apiBaseUrl` | localStorage | API override |
| `droplock.deviceName` | localStorage | P2P device display name |
| `droplock.lockerCache:{name}` | localStorage | Notes, files, tombstones for instant load |
| `droplock.lockerToken:{name}` | sessionStorage | Post-login session token |
| `droplock.lockerPassword:{name}` | sessionStorage | Password for change-password flow |
| `droplock.sessionId` | sessionStorage | P2P presence session ID |
| `droplock.hasEmail:{name}` | sessionStorage | Recovery email nudge visibility |

---

## Authentication Flow

1. User submits locker name and password on `index.html`
2. `POST /api/locker/check` determines create vs unlock
3. `POST /api/locker/create` or `POST /api/locker/open`
4. On success, `lockerToken` is stored in `sessionStorage`
5. Subsequent requests send `X-Locker-Token` — password is not resent
6. Redirect to `locker.html?name={name}`

---

## API Integration

All requests use `fetch()` with JSON bodies unless uploading files (multipart/form-data).

### Locker

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/locker/check` | POST | Check if locker exists |
| `/api/locker/create` | POST | Create locker |
| `/api/locker/open` | POST | Authenticate and receive token |
| `/api/locker/notes` | GET / POST | List or save notes |
| `/api/locker/notes/delete` | POST | Delete note |
| `/api/locker/files` | GET | List files |
| `/api/locker/files/upload` | POST | Upload file |
| `/api/locker/files/download` | GET / POST | Download file |
| `/api/locker/files/delete` | POST | Delete file |
| `/api/locker/change-password` | POST | Change password |
| `/api/locker/set-email` | POST | Set recovery email |
| `/api/locker/delete` | POST | Delete locker |

### Transfer

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/presence/register` | POST | Register device session |
| `/api/presence/heartbeat` | POST | Keep session alive |
| `/api/devices/online` | GET | List online devices |
| `/api/transfers` | POST | Send files to a device |
| `/api/transfers/inbox` | GET | Poll incoming transfers |
| `/api/transfers/encrypted/upload` | POST | Upload for code transfer |
| `/api/transfers/encrypted/check` | GET | Check code metadata |
| `/api/transfers/encrypted/download` | GET | Download via code |

### Recovery

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/locker/recover/send-code` | POST | Send OTP to recovery email |
| `/api/locker/recover/verify-code` | POST | Verify OTP |
| `/api/locker/recover/reset-password` | POST | Reset password |

Full API reference: [`droplock-backend/README.md`](../droplock-backend/README.md) and [`XP`](../XP).

---

## Design System

CSS custom properties in `style.css`:

```css
--cyan: #00e5ff;
--bg-dark: #070707;
--card-bg: rgba(15, 15, 15, 0.85);
--border-color: #333;
--text-main: #ffffff;
--font-mono: 'Space Mono', monospace;
--font-sans: 'Inter', sans-serif;
```

Light mode (`body.light-mode`) swaps to a high-contrast brutalist palette with black borders on white cards.

Shared behaviour in `app.js`:

- Animated canvas background
- Theme persistence and logo swap
- Page fade transitions on internal navigation
- P2P radar and encrypted transfer UI
- Driver.js onboarding tour

---

## Running Locally

**Option 1 — via the Go backend (recommended)**

```bash
cd ../droplock-backend
go run ./cmd/server
# Open http://localhost:8080
```

**Option 2 — static server with remote API**

```bash
npx serve .
# Open http://localhost:3000/?api=local  (if backend runs on :8080)
```

No install or build step is required for the frontend itself.

---

## Browser Support

| Browser | Support |
|---------|---------|
| Chrome 90+ | Full |
| Firefox 88+ | Full |
| Safari 15+ | Full |
| Edge 90+ | Full |
| IE 11 | Not supported |
