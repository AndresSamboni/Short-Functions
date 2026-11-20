# Short Functions

A Windows desktop application (Electron) that brings small, everyday file utilities together in one attractive place. **Every file is processed locally — nothing is ever sent over the network.**

Available tools:

- **Images to PDF** — turn PNG, JPG and WEBP images (any mix) into one PDF: drag and drop or pick files, reorder with thumbnails, fit pages to each image or use A4/Letter with margins, preview the result and save it with "Save as".

Next: Merge PDFs. See `specs/` for the roadmap.

## Prerequisites

- Windows 10/11 x64
- Node.js ≥ 22 LTS
- pnpm (`corepack enable`) — npm and yarn are refused
- Git

## Getting started

```bash
pnpm install
pnpm dev
```

> pnpm ≥ 10 blocks dependency build scripts; `pnpm-workspace.yaml` already allows the ones this project needs (`electron`, `electron-winstaller`, `esbuild`). If the Electron binary is still missing after install, run `node node_modules/electron/install.js`.

## Commands

| Command                             | Purpose                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------- |
| `pnpm install`                      | Install dependencies                                                      |
| `pnpm dev`                          | Run the Electron app in development mode (HMR)                            |
| `pnpm build`                        | Type-check and build main, preload and renderer                           |
| `pnpm package`                      | Build the Windows NSIS x64 installer into `release/`                      |
| `pnpm lint`                         | ESLint (TypeScript, React hooks, jsx-a11y)                                |
| `pnpm format` / `pnpm format:check` | Prettier                                                                  |
| `pnpm typecheck`                    | `tsc --noEmit` for the Node and web projects                              |
| `pnpm test`                         | Vitest unit and component tests                                           |
| `pnpm test:e2e`                     | Builds, then runs Playwright E2E tests against Electron                   |
| `pnpm icons`                        | Regenerate `build/icon.png` / `build/icon.ico` from `src/assets/logo.svg` |

## Project structure

```text
electron/main       Main process: frameless window, window state, security, IPC handlers
electron/preload    Typed contextBridge API exposed as window.shortFunctions
src/                Renderer (React + Tailwind CSS + shadcn/ui)
  app/              App providers, layout, registry-generated routes, focus management
  components/ui/    shadcn/ui components
  components/shell/ Title bar, window controls, theme/language toggles, About, footer
  components/shared/ Reusable file components: drop zone, sortable thumbnail grid, dialogs,
                    PDF preview, save panel, live announcer, toaster
  features/         Dashboard, tool page layout, 404 and one self-contained module per tool
  i18n/             i18next setup and es/en translations
  lib/              Framework-agnostic helpers (file validation, ordering, file names, pdf.js
                    wrapper, worker clients, preferences, language detection)
  providers/        Theme and tool-registry providers
  public/           theme-init.js (applies the theme before first paint)
  test/             Test setup, mocks and fixtures
  workers/          Web Workers (image probing/thumbnails, PDF generation)
  styles/           Global styles and design tokens
  tools.registry.ts Tool catalog: the single source for the dashboard and routes
tests/e2e           Playwright tests (Electron)
tests/fixtures      Test files (see its README; regenerate with scripts/generate-fixtures.py)
scripts/            Developer scripts (icon rendering, test fixtures)
build/              Installer resources (icon)
```

## Adding a tool

The dashboard and the router are generated from `src/tools.registry.ts` — never edit them to add a tool.

1. Write and get approval for the tool's spec in `specs/<NNN-tool>/`.
2. Create `src/features/<tool-id>/` with the tool page component and its logic.
3. Add `title` / `description` keys for the tool in `src/i18n/locales/{es,en}/tools.json`.
4. In `src/tools.registry.ts`, set the tool's `status: 'available'` and
   `component: lazy(() => import('./features/<tool-id>/<Page>'))`.

The page is rendered inside `ToolPageLayout` (back button, breadcrumb, header). Reuse the
components in `src/components/shared` (contract: `specs/002-images-to-pdf/contracts/shared-components.md`). Full contract:
`specs/001-app-shell/contracts/tool-registry.md`.

## Security and privacy

- Context isolation, sandbox, no Node.js integration in the renderer.
- Navigation, new windows and permission requests are denied.
- Strict Content-Security-Policy and a network block for every `http(s)`/`ws(s)` request.
- Files are processed in the renderer and its Web Workers; the only file-system write is
  `files.savePdf`, which saves to the location chosen in the native "Save as" dialog.