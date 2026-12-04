# Aravind Shajan — Portfolio

A single-page portfolio: a 3D retro-computer hero, a plain readable layout, and an interactive in-page terminal for anyone who wants to poke around. Dark and light themes, responsive.

**Live:** https://aravind.sapper.top (mirror: https://aravindshajan6.github.io/react-portfolio)

## Stack

- **React 18 + Vite** — app framework
- **anime.js v4** — the single motion engine: timelines, `onScroll`, `splitText`, `createDraggable` (terminal window), `createScope` (React-safe cleanup) and the **Three.js adapter** (`animejs/adapters/three`) that animates meshes, materials, lights and the camera directly
- **Three.js + React Three Fiber + drei** — 3D hero (retro CRT computer with a live typing terminal, keyboard, floppy disk, grid floor, particles)
- **Lenis** — smooth scrolling (window-based, so anime's `onScroll` reads it natively)

## Features

- 3D hero: a retro CRT computer with a live typing terminal, keyboard and floppy disk, animated with anime.js; fits every breakpoint
- **Interactive terminal** (`` ` ``, `~`, Ctrl/Cmd+K, or the Terminal button): `help`, `neofetch`, `ls`, `projects`, `open <n>`, `skills`, `git log`, `goto <section>`, `theme`, `cv`… draggable window on desktop, bottom sheet on mobile
- Nav with scroll progress bar and active-section highlighting
- Skills as a plain list grouped by use
- Work: horizontal project row with filter chips — the wheel scrolls the projects while the pointer is over the cards and the page everywhere else; native snap-swipe with dots on touch
- Journey: scroll-driven git-graph timeline, certificate lightbox with focus management
- Contact: web3forms delivery (mailto fallback)
- Dark/light theme (persisted, no flash), `prefers-reduced-motion` respected
- SEO: Open Graph / Twitter card image, JSON-LD Person, canonical, robots + sitemap; WebP images

## Development

```bash
npm install
npm run dev      # http://localhost:8000/react-portfolio/
npm run lint
npm run build
npm run deploy   # publish to GitHub Pages
```

## Editing content

All personal content (bio, projects, skills, timeline, certifications, socials) lives in [`src/content.js`](src/content.js). Design tokens (colors, fonts, spacing, both themes) live in [`src/styles/global.css`](src/styles/global.css).

## Animation conventions

- Every animated component builds its motion inside `useAnimeScope` ([`src/hooks/useAnimeScope.js`](src/hooks/useAnimeScope.js)); the scope reverts all animations, observers, splitters and draggables on unmount and re-runs when `prefers-reduced-motion`, pointer type or breakpoint changes (`scope.matches.reduce / fine / desktop / mobile`).
- Scroll-triggered reveals use `.reveal` + `--reveal-delay` via [`src/hooks/useReveal.js`](src/hooks/useReveal.js).
- Cross-component actions go through `src/lib/motion.js` (`scrollToSection`, `EVENTS.themeToggle`, `EVENTS.terminalToggle`).
