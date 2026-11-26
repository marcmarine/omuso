# OMUSO React Reader

React components and hooks for building reading experiences on top of [OMUSO](../omuso).

[![NPM Version](https://img.shields.io/npm/v/@omuso/react-reader)](https://www.npmjs.com/package/@omuso/react-reader)
[![GitHub License](https://img.shields.io/github/license/marcmarine/omuso)](LICENSE)
[![View Changelog](https://img.shields.io/badge/view-CHANGELOG.md-white.svg)](https://github.com/marcmarine/omuso/blob/main/packages/react-reader/CHANGELOG.md)
![NPM Unpacked Size](https://img.shields.io/npm/unpacked-size/@omuso/react-reader)

## Highlights

- **Reader UI ready to use**: includes cover, table of contents, content view, in-reader search, and previous/next chapter navigation out of the box.
- **Search with URL persistence**: search queries are reflected in `?query=...`, preserved across links, and highlighted in titles and paragraph excerpts.
- **Multi-language reading flow**: built-in language switcher (when multiple manifests are available) with translation-aware navigation and localized UI labels.
- **Configurable content depth**: `maxPageDepth` sets the deepest section level shown as a page (counted in path levels, like `maxNavigationDepth` in `omuso`); deeper sections are rendered inline within their page, and shallower ones list their subsections as a compact index.
- **Section-level curation**: sections left out with `omitPaths` in the `omuso` context are hidden from the table of contents, search and prev/next navigation.
- **Resizable side panels**: TOC and search panels can be resized and toggled, with panel width/open state persisted in local storage.
- **Theme support**: built-in light/dark mode toggle with `prefers-color-scheme` initialization and persisted theme preference.
- **Keyboard shortcuts**: quick toggles for navigation panels (`Cmd/Ctrl + M` for TOC, `Cmd/Ctrl + K` for search/focus).
- **Composable API**: besides `Reader`, the package exports lower-level building blocks (`ReaderContent`, `ReaderContentHeader`, `ReaderHeading`, `ReaderParagraph` , `ReaderLink`) for custom layouts.

## Installation

`omuso` and `react` are peer dependencies — install them alongside the reader:

```
npm install @omuso/react-reader omuso
```

## Setup

### 1. Create a `BookContext`

Create a module that builds your reading context — e.g. `src/omuso.config.ts`:

```ts
import { createContext } from 'omuso'
import en from './content/en.md' with { type: 'text' }

export default createContext({
  markdowns: { en },
})
```

The module must export a `BookContext` created via `createContext({...})` from the `omuso` package.

Use [BCP 47](https://www.rfc-editor.org/info/bcp47) language codes as the keys of `markdowns` (`en`, `ca`, `pt-BR`, `grc`…). The language switcher shows each language by its own name, worked out from the key with `Intl.DisplayNames` (`ca` → `Català`, `pt-BR` → `Português (Brasil)`).

> [!NOTE]
> How markdown is imported as text depends on your bundler: Bun uses `with { type: "text" }` import attributes; Vite needs a `?raw` suffix (`import en from './content/en.md?raw'`); and so on.

### 2. Pass it to the reader

`book` is a required prop:

```tsx
import { Reader } from '@omuso/react-reader'
import omuso from './omuso.config'

export function App() {
  return <Reader book={omuso} defaultLanguage="en" />
}
```

`defaultLanguage` is the book's language when the URL or the stored location don't specify one, or specify one that isn't in `markdowns`. A language missing from `markdowns` falls back to its base language (`pt-BR` → `pt`), then to `en`, and finally to the first language in `markdowns`. Without `defaultLanguage`, the reader starts in the first language in `markdowns`.

`locale` sets the language of the UI labels, with the same fallback. It defaults to `defaultLanguage`, and switching the book's language from the language menu doesn't change it:

```tsx
<Reader book={omuso} defaultLanguage="grc" locale="en" />
```

If your app is mounted under a URL prefix, pass `basePath` so links and history updates stay inside that prefix:

```tsx
<Reader book={omuso} defaultLanguage="en" basePath="/reader" />
```

With `basePath="/reader"`, the reader keeps internal slugs unchanged (for example `/book/ch1`) but exposes them in the browser as `/reader/book/ch1`.

To decide at runtime which sections the reader shows, pass `filter` (see `SectionFilter` in [`omuso`](../omuso#sectionfilter)). It's called with each section's `path` and whether it lies within the context's `omitPaths`:

| | Without `filter` | With `filter` |
| --- | --- | --- |
| Table of contents and prev/next | `!omitted` | `!omitted && filter(path, omitted)` |
| Search | `!omitted` | `filter(path, omitted)` |

In search, the filter replaces the exclusion of `omitPaths`, so return `false` for `omitted` sections unless you want them searched. The filter decides on each section independently, except in the table of contents, where hiding a section hides its branch. To hide a whole subtree everywhere, use `isPathWithin` from `omuso`. Memoize the filter, since the reader recomputes the table of contents, the pager and the search whenever it changes:

```tsx
import { isPathWithin } from 'omuso'

const filter = useCallback(
  (path: string, omitted: boolean) =>
    !omitted && (showPreface || !isPathWithin(path, '1')),
  [showPreface],
)

<Reader book={omuso} defaultLanguage="en" filter={filter} />
```

The search is memoized apart from navigation, so moving between sections does not repeat it.

### 3. Customize the styles

The default styles can be customized with CSS variables and the reader's `.om-*` classes. For example, wrap the reader and set theme tokens on that wrapper:

```css
.my-reader {
  --om-background: #fff;
  --om-foreground: #222;
  --om-dividers: #ddd;
  --om-font-heading: "Iowan Old Style", serif;
  --om-font-body: system-ui, sans-serif;
  --om-content-font-size: 1.125rem;
  --om-ui-font-size: 1rem;
}
```

```tsx
<div className="my-reader">
  <Reader book={omuso} defaultLanguage="en" />
</div>
```

The dark theme sets its colors on `[data-omuso-theme="dark"]`, which the reader adds to `<html>`. Colors you set yourself apply to both themes, so give the dark theme its own values:

```css
.my-reader {
  --om-background: #fff;
  --om-foreground: #222;
  --om-dividers: #ddd;
}

[data-omuso-theme="dark"] .my-reader {
  --om-background: #111;
  --om-foreground: #eee;
  --om-dividers: #333;
}
```

Tokens that don't depend on the theme, like fonts and sizes, only need setting once.

The reader's styles live in the `components.omuso` cascade layer, so any of your CSS outside a layer overrides them, whatever its specificity or load order. That includes global element rules: a `button { … }` or `a { color: … }` in your app also applies inside the reader. To keep them out, move them into the `base` layer (or another layer ordered before `components`).

The reader declares Tailwind v4's layer order (`theme, base, components, utilities`) before its own rules and sits inside `components`. With Tailwind, that places it above the preflight and below the utilities, whichever stylesheet loads first, so you can import `tailwindcss` and the reader in any order and adjust the reader with utilities or your own `@layer components` rules:

```css
/* app.css */
@import "tailwindcss";
```

```tsx
import { Reader } from '@omuso/react-reader'
import './app.css'
```

If your app uses its own layer names, order them around `components` in a `@layer` statement at the top of a stylesheet imported before `@omuso/react-reader`. Layers are ordered by where they are first named.

The layout follows the reader's width, not the window's. From `64rem` up the table of contents and the search sit beside the page; below that, they open over it. A reader embedded in a narrow column gets the narrow layout even on a wide screen.

### 4. Recommended viewport setting (mobile)

When using the reader in mobile/full-screen layouts, include `viewport-fit=cover` in your viewport meta tag so the UI can use the full screen area (including safe-area handling on notched devices):

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

See [`apps/example`](../../apps/example) for a complete working setup.

### Preventing a theme flash

The reader applies the saved theme after React mounts. To avoid briefly showing the default theme first, set `data-omuso-theme` synchronously in the document `<head>`, before the app renders:

```html
<script>
  (() => {
    try {
      const storedTheme = localStorage.getItem('omuso:theme')
      const isDark =
        storedTheme === 'dark' ||
        (storedTheme !== 'light' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches)

      document.documentElement.setAttribute(
        'data-omuso-theme',
        isDark ? 'dark' : 'light',
      )
    } catch {}
  })()
</script>
```

Place this inline script in your HTML `<head>` before the app bundle. It uses the same `omuso:theme` local-storage key as the reader, falls back to the system color-scheme preference, and sets the attribute on `<html>` before the first paint.

## Errors

The `book` prop is required and typed as `BookContext`. If it is missing or has the wrong shape, TypeScript fails at the call site, before anything runs.

## Development

From the repo root, start the reader build (watch mode) and the example app simultaneously:

```
bun run dev
```

That runs `dev` in every workspace that has it: `@omuso/react-reader` rebuilds `dist/` on every change, and `apps/example` serves the app with hot reload — so a change in the reader source picks up automatically.

To build the package only once:

```
bun --filter @omuso/react-reader build
```
