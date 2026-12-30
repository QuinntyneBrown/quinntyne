# Browser screenshots

Generated with `npm run screenshots` using the Playwright CLI (`npx --no-install playwright screenshot --browser chromium --viewport-size 1280,800`) against live loopback servers built from this repository.

Run all sites together with `npm run start:all` (`http://127.0.0.1:4280/today` and `http://127.0.0.1:4281/`).

| Site | Build | Start | Default URL | Screenshot |
|---|---|---|---|---|
| Life OS Workspace (`/today`) | `npm run build:workspace` | `npm run start:workspace` | `http://127.0.0.1:4280/today` | [workspace.png](workspace.png) |
| Coaching Public Website | `npm run build -- coaching` | `node scripts/dev.js start coaching` | `http://127.0.0.1:4284/coaching/` | [coaching.png](coaching.png) |
| Toronto Events | `npm run build -- events` | `node scripts/dev.js start events` | `http://127.0.0.1:4287/events/` | [events.png](events.png) |
| Local CAD Marketplace | `npm run build -- marketplace` | `node scripts/dev.js start marketplace` | `http://127.0.0.1:4285/marketplace/` | [marketplace.png](marketplace.png) |
| Personal Public Website | `npm run build -- personal` | `node scripts/dev.js start personal` | `http://127.0.0.1:4282/personal/` | [personal.png](personal.png) |
| Photography Portfolio | `npm run build -- portfolio` | `node scripts/dev.js start portfolio` | `http://127.0.0.1:4283/portfolio/` | [portfolio.png](portfolio.png) |
| Spin App | `npm run build -- spin` | `node scripts/dev.js start spin` | `http://127.0.0.1:4286/spin/` | [spin.png](spin.png) |

## Life OS Workspace (`/today`)

- Build: `npm run build:workspace`
- Start: `npm run start:workspace` (`http://127.0.0.1:4280/today`)

![Life OS Workspace (`/today`)](workspace.png)

## Coaching Public Website

- Build: `npm run build -- coaching`
- Start: `node scripts/dev.js start coaching` (`http://127.0.0.1:4284/coaching/`)

![Coaching Public Website](coaching.png)

## Toronto Events

- Build: `npm run build -- events`
- Start: `node scripts/dev.js start events` (`http://127.0.0.1:4287/events/`)

![Toronto Events](events.png)

## Local CAD Marketplace

- Build: `npm run build -- marketplace`
- Start: `node scripts/dev.js start marketplace` (`http://127.0.0.1:4285/marketplace/`)

![Local CAD Marketplace](marketplace.png)

## Personal Public Website

- Build: `npm run build -- personal`
- Start: `node scripts/dev.js start personal` (`http://127.0.0.1:4282/personal/`)

![Personal Public Website](personal.png)

## Photography Portfolio

- Build: `npm run build -- portfolio`
- Start: `node scripts/dev.js start portfolio` (`http://127.0.0.1:4283/portfolio/`)

![Photography Portfolio](portfolio.png)

## Spin App

- Build: `npm run build -- spin`
- Start: `node scripts/dev.js start spin` (`http://127.0.0.1:4286/spin/`)

![Spin App](spin.png)
