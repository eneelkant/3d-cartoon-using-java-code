# Premium Showcase Website Redesign

**Branch:** `feature/premium-showcase-website`  
**Base:** `main` @ `e7a79cf`  
**Live Pages:** https://eneelkant.github.io/3d-cartoon-using-java-code/

## Goals

Replace the developer-dashboard first impression with an original premium 3D product showcase for **3D Cartoon Animator Pro**, while preserving the full Studio app behind **Launch Studio**.

## Constraints

- Independent assets only — no copy from siddhantgour.com / animated-3d-character-maker media or code.
- GitHub Pages = static SPA under `/3d-cartoon-using-java-code/` (not API/MCP).
- Use procedural characters from `@cartoon/character-engine` + our own renders.
- Honest AI integration badges from existing docs.

## Architecture

| Surface | Implementation |
| --- | --- |
| Public homepage | `view: 'showcase'` (default) — `ShowcaseHome` |
| Launch Studio | `setView('dashboard')` then existing Studio entry points |
| Interactive viewer | Live Three.js + `createCharacter` / clips / expressions + OrbitControls |
| Assets | `apps/studio/public/showcase/**` generated from our engine/renderer |
| Routing | Hash sections `#characters` `#films` etc. + Zustand views |

## Sections

1. Hero (poster + motion loop)  
2. Capability strip  
3. Meet the characters  
4. Interactive viewer  
5. Animation gallery  
6. Facial expressions  
7. Film showcase  
8. How it works  
9. AI agents  
10. Architecture + sample code  
11. Final CTA + footer  

## Related docs

- [SHOWCASE-ASSET-PIPELINE.md](./SHOWCASE-ASSET-PIPELINE.md)
- [SHOWCASE-CHARACTER-GALLERY.md](./SHOWCASE-CHARACTER-GALLERY.md)
- [GITHUB-PAGES-DEPLOYMENT.md](./GITHUB-PAGES-DEPLOYMENT.md)
