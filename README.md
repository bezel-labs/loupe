# @bezel-labs/loupe

Runtime helpers for theme selection, embedded Bezel previews and design-token web fonts.

## Install

```sh
npm install @bezel-labs/loupe
```

## Usage

### `resolveInitialContext` — pick the initial theme context

Resolves which context (theme) to apply on load. Precedence: URL `?context=` → URL
`?globals=context:<name>` (Storybook's format, so an embedded preview host can drive the
theme) → `localStorage` → fallback (`"default"`). A value is only honored when it's in the
known `contexts` list, if one is provided.

```ts
import { resolveInitialContext } from "@bezel-labs/loupe"

const context = resolveInitialContext({ contexts: ["default", "dark", "light"] })
```

### `createThemeSelector`

Use the same theme selection logic in any UI. The app renders its own dropdown
and applies the selected tokens. Use one selector per preview document.

```ts
import { createThemeSelector } from "@bezel-labs/loupe"

const selector = createThemeSelector(["default", "dark"])
const unsubscribe = selector.subscribe(({ themes, selected, live }) => {
  // Render the options and apply the selected theme here.
})
const disconnect = selector.connect(origin => origin === "https://app.bezel.new")
// In your dropdown's change handler, call selector.select(id).
// On teardown, call disconnect() and unsubscribe().
```

Read initial state with `getSnapshot()`. React apps can use `useSyncExternalStore`
with `subscribe` and `getSnapshot`. Only messages from the embedding parent
that pass the origin check can supply the project list. Older hosts can provide
theme names through `setFallbackThemes(names)` after validating incoming CSS.
An explicit list takes precedence, including themes with no overrides. When the
selected theme disappears, the selection returns to Default.

### `loadFonts` — inject design-token web fonts

Injects a webfont stylesheet (plus `preconnect` hints) into `<head>`. Idempotent — safe to
call repeatedly. Supports Google Fonts (default) and Bunny Fonts.

```ts
import { loadFonts } from "@bezel-labs/loupe"

loadFonts([{ family: "Inter", weights: [400, 600] }])
loadFonts(fonts, { provider: "bunny" })
```

## API

`resolveInitialContext`, `loadFonts`, `fontsHref`, `buildHref`, `preconnectHosts`,
`DEFAULT_CONTEXT`, plus the related types (`Context`, `ResolveContextOptions`, `FontDef`,
`FontProvider`, `FontsHrefOptions`, `LoadFontsOptions`).

## Development

```bash
npm install     # install deps
npm run build   # bundle ESM + CJS + types with tsup
npm test        # run the Jest test suite
npm run typecheck
```

## License

[PolyForm Shield 1.0.0](./LICENSE) — free to use, modify, and redistribute for any purpose
**except** building or providing a product that competes with [Bezel](https://bezel.new/?utm_source=github&utm_medium=referral&utm_content=loupe-readme).
Open-source, internal, and commercial use are all permitted within that bound.
