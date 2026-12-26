# OMUSO React Reader

React components and hooks for building reading experiences on top of [OMUSO](../omuso).

[![NPM Version](https://img.shields.io/npm/v/@omuso/react-reader)](https://www.npmjs.com/package/@omuso/react-reader)
[![GitHub License](https://img.shields.io/github/license/marcmarine/omuso)](LICENSE)
[![View Changelog](https://img.shields.io/badge/view-CHANGELOG.md-white.svg)](https://github.com/marcmarine/omuso/blob/main/packages/react-reader/CHANGELOG.md)
![NPM Unpacked Size](https://img.shields.io/npm/unpacked-size/@omuso/react-reader)

## Highlights

- **A complete reader in one line**: `<Reader book={book} />` renders the cover, table of contents, content, search and previous/next navigation.
- **Composable**: every part is a piece you can rearrange, replace or leave out, inside a `Root` that holds the state. Hooks give your own pieces the same data and actions.
- **The URL is the state**: sections, search (`?query=…`) and anchors (`#…`) live in the URL, under an optional `basePath`, with your own router if you have one.
- **Runtime visibility**: `filter` decides which sections the reader shows, and `redirect` where it goes instead, for content that depends on the reader.
- **Multi-language**: a language menu when the book has several, translation-aware navigation and interface labels in their own language.
- **Configurable page depth**: `maxPageDepth` sets the deepest level shown as a page; deeper sections render inline and open at their anchor.
- **Themeable**: CSS variables, a light/dark theme that follows the system, and styles in a cascade layer your CSS overrides.
- **Keyboard shortcuts**: `⌘/Ctrl + M` toggles the table of contents and `⌘/Ctrl + K` the search.

## Installation

`omuso` and `react` are peer dependencies — install them alongside the reader:

```
npm install @omuso/react-reader omuso
```

## Quick start

### 1. Create a `BookContext`

Create a module that builds your reading context — e.g. `src/omuso.config.ts`:

```ts
import { createContext } from 'omuso'
import en from './content/en.md' with { type: 'text' }

export const book = createContext({
  markdowns: { en },
})
```

Use [BCP 47](https://www.rfc-editor.org/info/bcp47) language codes as the keys of `markdowns` (`en`, `ca`, `pt-BR`, `grc`…). The language menu shows each language by its own name, worked out from the key with `Intl.DisplayNames` (`ca` → `Català`, `pt-BR` → `Português (Brasil)`).

> [!NOTE]
> How markdown is imported as text depends on your bundler: Bun uses `with { type: "text" }` import attributes; Vite needs a `?raw` suffix (`import en from './content/en.md?raw'`); and so on.

### 2. Render the reader

```tsx
import { Reader } from '@omuso/react-reader'
import { book } from './omuso.config'

export function App() {
  return <Reader book={book} defaultLanguage="en" />
}
```

`defaultLanguage` is the book's language when the URL or the stored location don't specify one, or specify one that isn't in `markdowns`. A language missing from `markdowns` falls back to its base language (`pt-BR` → `pt`), then to `en`, and finally to the first language in `markdowns`. Without `defaultLanguage`, the reader starts in the first language in `markdowns`.

`locale` sets the language of the interface labels, with the same fallback. It defaults to `defaultLanguage`, and switching the book's language from the language menu doesn't change it:

```tsx
<Reader book={book} defaultLanguage="grc" locale="en" />
```

If your app is mounted under a URL prefix, pass `basePath` so links and history updates stay inside it. With `basePath="/reader"`, the section at `/book/ch1` shows in the browser as `/reader/book/ch1`.

See [`apps/example`](../../apps/example) for a complete working setup, and [Root props](#root-props) for every option.

## Composing the reader

`Reader` is the same component as `Root`: without children, it renders the complete reader. To change its parts, import the package as a namespace and compose the pieces inside `Reader.Root`. This is what `<Reader />` renders:

```tsx
import * as Reader from '@omuso/react-reader'

<Reader.Root book={book} defaultLanguage="en">
  <Reader.Layout>
    <Reader.Header />
    <Reader.Sidebar side="left">
      <Reader.TableOfContents />
    </Reader.Sidebar>

    <Reader.Page>
      <Reader.Cover />
      <Reader.Content />
    </Reader.Page>

    <Reader.Sidebar side="right">
      <Reader.Search />
    </Reader.Sidebar>

    <Reader.Toolbar>
      <div className="om-toolbar__group">
        <Reader.TocToggle />
        <Reader.LanguageSelect />
      </div>
      <div className="om-toolbar__group">
        <Reader.ThemeToggle />
        <Reader.SearchToggle />
        <Reader.Navigation />
      </div>
    </Reader.Toolbar>
  </Reader.Layout>
</Reader.Root>
```

Use `<Reader />` when you don't compose, and `import * as Reader` with `<Reader.Root>` when you do.

- **`Root` holds the state and renders no DOM.** It can wrap more of your app than the reader: anything inside it can use the [hooks](#hooks). Don't nest a `Root` inside another one; the reader warns if you do.
- **Pieces decide whether they render.** `Cover` only shows without a current section and `Content` only with one, so both go inside `Page`.
- **Order doesn't matter inside `Layout`.** It places its pieces by their class, so leave out the ones you don't want and add your own.
- **Pieces render their default content without children**, so `<Reader.Sidebar side="left" />` shows the table of contents and `<Reader.Toolbar />` the default buttons.

| Piece | What it renders |
| --- | --- |
| `Root` (or `Reader`) | The state, the URL sync and the providers; the complete reader without children |
| `Layout` | The reader's frame and grid. The panel policy (below) applies inside it |
| `Header` | The sticky header; `HeaderTitle` (links to the cover) and `HeaderAuthor` by default |
| `Sidebar` | A resizable side panel (`side="left"` or `"right"`); the table of contents or the search by default |
| `TableOfContents`, `Search` | The table of contents and the search panel |
| `Page` | The scrollable area. It scrolls to the anchor, or to the top, on every page change |
| `Cover` | The cover, when there is no current section; `CoverTitle`, `CoverAuthor`, `CoverDate` and `CoverTranslator` by default |
| `Content` | The current section: breadcrumb, title and content |
| `Toolbar` | The bottom bar with the buttons below by default |
| `TocToggle`, `SearchToggle`, `ThemeToggle`, `LanguageSelect`, `Navigation` | The toolbar buttons; the language menu only shows with several languages |
| `Link` | A link to a section (`path`) or a URL (`to`) that keeps `basePath`, the search and the router |
| `Heading`, `Paragraph` | The reader's heading and paragraph elements, styled like its content |

When the layout is narrow, the side panels cover the page, so opening one closes the other, and a page change closes both, whatever led to it: a link, the pager or the browser history. Your own toggles get this policy through [`useReaderPanels`](#hooks).

### Cover and header

`Cover` and `Header` keep their frame (the cover only shows without a current section, and the header stays sticky) and take your content as children. Recompose them with their parts, which read the metadata and render nothing when it's missing:

```tsx
<Reader.Cover>
  <img src="/logo.svg" alt="" />
  <Reader.CoverTitle />
  <p className="subtitle">Critical edition</p>
  <Reader.CoverAuthor />
</Reader.Cover>

<Reader.Header>
  <Reader.HeaderTitle />
  <span className="badge">Draft</span>
</Reader.Header>
```

Or write them yourself with the hooks:

```tsx
import * as Reader from '@omuso/react-reader'
import { formatYear } from '@omuso/react-reader/utils'

function MyCover() {
  const { title, author, date } = Reader.useReaderMetadata()
  const { state, actions } = Reader.useReader()
  const first = state.session.nextSection // on the cover: the first section to read

  return (
    <Reader.Cover>
      <h1>{title}</h1>
      <p>{author} · {formatYear(date, state.language)}</p>
      <button type="button" onClick={() => first && actions.navigate(first)}>
        Start reading
      </button>
    </Reader.Cover>
  )
}
```

The metadata includes the rest of the book's frontmatter in `extra` (`subtitle`, `cover`…).

### Toolbar

Inside `Toolbar`, each element with the `om-toolbar__group` class keeps its buttons together, one group at each end of the bar. Children without a group spread across it.

### Content

`Content` takes a `components` map to replace how paragraphs, code blocks, headings and subsection indexes render. Keys left out keep the default, and the search highlight is applied before your component gets `children`:

```tsx
<Reader.Content
  components={{
    paragraph: ({ paragraph, children }) => (
      <p data-verse={paragraph.path}>{children}</p>
    ),
    code: ({ code }) => <MyCodeBlock language={code.language}>{code.value}</MyCodeBlock>, // `children` has the search highlight
    heading: MyHeading, // { section, depth, id, children }
    sectionIndex: CardGrid, // { sections, query }: the subsections of a page that doesn't render them inline
  }}
/>
```

Define the map outside the component, or memoize it, so it keeps its identity between renders.

Links in the text render as plain `<a>` elements with their `href` as written: `basePath` and the router don't apply to them. Those with a protocol other than `http`, `https`, `mailto` or `tel` render as text.

### Your own pieces

Pieces of your own read the reader's data and actions through the [hooks](#hooks). Use `Reader.Link` for links, so they keep `basePath`, the search and the router, and `useShortcut` for keyboard shortcuts:

```tsx
function NextChapterButton() {
  const { state, actions } = Reader.useReader()
  const next = state.session.nextSection
  Reader.useShortcut('shift+n', () => next && actions.navigate(next))

  return next ? <Reader.Link path={next.path}>{next.title}</Reader.Link> : null
}
```

`useShortcut(keys, handler)` takes keys like `'mod+k'` (⌘ or Ctrl), `'shift+?'` or `'escape'`. Shortcuts of a single character without ⌘, Ctrl or Alt (`'j'`, `'shift+n'`) don't fire while typing in a field.

## Hooks

Every hook but `useShortcut`, which works anywhere, throws a clear error outside a `Root`.

| Hook | Returns |
| --- | --- |
| `useReader()` | `state`, `actions` and `meta` (below) |
| `useReaderMetadata()` | `title`, `author`, `date`, `translator`, `language` and `extra` of the active language |
| `useReaderI18n()` | `locale` and `t(key)`, the interface labels |
| `useReaderPanels()` | `left` and `right`, each with `isOpen`, `open()`, `close()`, `toggle()`, `width` and `setWidth()`, following the panel policy |
| `useReaderTheme()` | `theme` (`'light'` or `'dark'`) and `toggle()` |
| `useSection(path)` | The section at `path` in the active language, with its content filtered like the page's; `null` if there's none. It returns hidden sections too: check `state.isVisible` |
| `useSiblings(path)` | `{ siblings, index, prev, next }`: the visible sections with the same parent, for a pager of your own (e.g. between the quotes of a chapter) |
| `useShortcut(keys, handler)` | Registers a keyboard shortcut while the component is mounted |

`useReader()` groups what changes while reading, what changes it, and what doesn't:

| | |
| --- | --- |
| `state.language` | The book's active language |
| `state.session` | The current section, `prevSection`, `nextSection`, `breadcrumbs` and `search`, from `omuso`. The current section's content leaves out what `filter` hides. On the cover, `nextSection` is the first section to read |
| `state.anchor` | The path of the section the reader was sent to within the page, if any |
| `state.toc` | The table of contents, without what `filter` hides |
| `state.isVisible(path)` | Whether `filter` lets the reader open a section |
| `actions.navigate(target, { replace })` | Goes to `{ path, anchor? }` or `'cover'`. `replace` replaces the history entry |
| `actions.setQuery(query)`, `actions.clearQuery()` | Search, written to `?query` |
| `actions.setLanguage(language)` | Switches the book's language, staying on the same section |
| `meta.book`, `meta.manifest` | The `BookContext` and the manifest of the active language |
| `meta.languages`, `meta.basePath`, `meta.maxPageDepth` | As configured |

Navigation targets are section paths, never URLs: the reader turns them into URLs with the section's slug. The `prevSection`, `nextSection` and `breadcrumbs` of the session work as targets as they are.

## Structure and visibility

Four settings decide how each section is treated, each with a single source:

| Setting | Decides | Where |
| --- | --- | --- |
| `omitPaths` | Whether a section is listed: in the table of contents, the pager and, without `filter`, the search | `createContext` in `omuso` |
| `maxNavigationDepth` | Whether prev/next go through it | `createContext` in `omuso` |
| `maxPageDepth` | Whether it's a page, or renders inline in its page | `Root` |
| `filter` | Whether it exists for the reader, at runtime | `Root` |

### Page depth

`maxPageDepth` is the deepest section level shown as a page, counted in path levels (`'1'` → 1, `'1.2'` → 2) like `maxNavigationDepth`. It defaults to `Infinity`.

- A section at `maxPageDepth` renders its subsections inline. Shallower sections list theirs as a compact index.
- A deeper section has no page of its own: the reader opens its page at its anchor, replacing the history entry (`/chapter-3/section-2` → `/chapter-3#section-2`). Links from the table of contents, the search and `navigate` lead to sections, and the reader decides whether they're pages or anchors.

Keep `maxNavigationDepth` at or below `maxPageDepth`. Otherwise prev/next lead to sections without a page of their own and can get stuck on their page; the reader warns about it.

### Filter

`filter` decides at runtime which sections the reader shows. It's a `SectionFilter` from [`omuso`](../omuso#context): called with each section's `path` and whether it lies within the context's `omitPaths`.

| | Without `filter` | With `filter` |
| --- | --- | --- |
| Table of contents and prev/next | `!omitted` | `!omitted && filter(path, omitted)` |
| Search | `!omitted` | `filter(path, omitted)` |
| Opening it (URL, links, `navigate`), the page content and `useSiblings` | always | `filter(path, omitted)` |

Without a filter, this is the behaviour of `omitPaths` alone: an omitted section leaves the table of contents, the pager and the search, but still opens by URL. With one, the search and access depend on the filter only, so return `false` for `omitted` sections unless you want them searched. A section the filter hides opens the next visible one instead (see [Redirects](#redirects)).

The filter decides on each section independently, except in the table of contents, where hiding a section hides its branch. In a page's content, a hidden section loses its title, paragraphs and code, and its visible subsections take its place. To hide a whole subtree, use `isPathWithin` from `omuso`. Memoize the filter: the reader recomputes the table of contents, the pager and the search whenever it changes, without parsing the book again.

```tsx
import { isPathWithin } from 'omuso'

const filter = useCallback(
  (path: string, omitted: boolean) =>
    !omitted && (showPreface || !isPathWithin(path, '1')),
  [showPreface],
)

<Reader book={book} defaultLanguage="en" filter={filter} />
```

### Redirects

`redirect` sends the reader elsewhere when it would open a section. It's called with the section as requested and whether it's visible, and returns:

- a target (`{ path, anchor? }` or `'cover'`) to go there;
- `null` to go to the next visible section;
- `undefined` to apply the default rules: a section the filter hides goes to the next visible one, and a section deeper than `maxPageDepth` to its page, at its anchor.

The next visible section is the next visible page in document order; if there's none, the previous one, and else the cover. Redirects always replace the history entry, apply from the first render, so a redirected section never shows, and are reevaluated when the location, `filter` or `redirect` change. If they don't settle after 5 steps, the reader stays on the requested section and warns. Memoize `redirect`, like `filter`.

For example, to show some sections as anchors in another page, and skip an empty preface:

```tsx
const redirect = useCallback(
  (section: Section, { visible }: { visible: boolean }) => {
    if (!visible) return null // the next visible section
    const chapter = chapterOf.get(section.path)
    if (chapter) return { path: chapter, anchor: section.path }
    return undefined // the default rules
  },
  [chapterOf],
)
```

### Anchors

An anchor is a section shown within the current page. `navigate({ path, anchor })` takes its path, and the URL shows its slug relative to the page's (`/chapter-3` and `/chapter-3/section-2` → `/chapter-3#section-2`). `Page` scrolls to it after rendering, leaving the section's `scroll-margin-top` above it, or to the top if it isn't rendered (for example, in a page that lists its subsections).

## Routing

The URL is the source of truth: the path is the section, `?query` the search and the hash the anchor. Navigating adds a history entry, while redirects, the search and switching languages replace it. Without a section in the URL, the reader opens the last location it stored.

### With your router

By default the reader reads and writes `window.history`. To hand the URL to your router, pass `router`:

- `location` is the current URL. The reader follows it whenever it changes.
- `navigate(url, { replace })` gets every URL change the reader makes (navigation, redirects, language and search), with the full public URL, `basePath` included.
- `Link`, optional, renders the reader's links. It receives `href`, like an `<a>` or `next/link`.

With react-router:

```tsx
import { Reader, type ReaderRouter } from '@omuso/react-reader'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'

// react-router's `Link` takes `to`; the reader passes `href`.
const Link = ({ href, ...props }: React.ComponentProps<'a'> & { href: string }) => (
  <RouterLink to={href} {...props} />
)

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const router = useMemo<ReaderRouter>(
    () => ({
      location,
      navigate: (url, { replace }) => navigate(url, { replace }),
      Link,
    }),
    [location, navigate],
  )

  return <Reader book={book} basePath="/reader" router={router} />
}
```

With the Next App Router, replace through the History API, which the router keeps in sync, so a search doesn't trigger a navigation on every query:

```tsx
'use client'
import { Reader, type ReaderRouter } from '@omuso/react-reader'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

export function MyReader({ children }: { children?: React.ReactNode }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const nextRouter = useRouter()
  const search = searchParams.size > 0 ? `?${searchParams}` : ''

  const router = useMemo<ReaderRouter>(
    () => ({
      location: { pathname, search },
      navigate: (url, { replace }) =>
        replace
          ? window.history.replaceState(null, '', url)
          : nextRouter.push(url, { scroll: false }),
      Link,
    }),
    [pathname, search, nextRouter],
  )

  return <Reader book={book} router={router}>{children}</Reader>
}
```

Use a catch-all route (`app/[[...slug]]/page.tsx`) so every section renders on the server, also on reload.

## Server Components

The pieces can be composed from a Server Component with `import * as Reader`. `Root` (or `Reader`) can't be rendered from one: its props (`book`, `filter`, `redirect`, `router`) hold functions, which can't cross to a client component. Render it in a client component of your own and compose the rest wherever you like:

```tsx
// my-reader.tsx
'use client'
import { Reader } from '@omuso/react-reader'
import { book } from './omuso.config'

export function MyReader({ children }: { children?: React.ReactNode }) {
  return <Reader book={book} defaultLanguage="en">{children}</Reader>
}

// page.tsx (Server Component)
import * as Reader from '@omuso/react-reader'
import { MyReader } from './my-reader'

export default function Page() {
  return (
    <MyReader>
      <Reader.Layout>
        <Reader.Header />
        <Reader.Page>
          <Reader.Cover />
          <Reader.Content />
        </Reader.Page>
      </Reader.Layout>
    </MyReader>
  )
}
```

The same applies to any prop that's a function: from a Server Component, the values of the `components` map of `Content` must be imported client components, not inline functions.

The reader renders the same markup on the server and on the client's first render. What only the browser knows (the stored theme, panels and location, and the system theme) applies right after hydration. To avoid a flash of the default theme, see [Preventing a theme flash](#preventing-a-theme-flash).

The pure helpers are in `@omuso/react-reader/utils`, without `'use client'`, so Server Components can call them:

| Helper | Does |
| --- | --- |
| `formatYear(date, language)` | The year of a date, as the cover shows it: `1900-01-01` → `1900`, and `-000800-01-01` → `801 BC` in English |
| `highlightMatches(text, query)` | Wraps the matches of `query` in `<mark>` |
| `applyMarks(value, marks, query)` | Renders a paragraph's marks (emphasis, code, links…) with the search highlight |

## Root props

| Prop | Type | Default |
| --- | --- | --- |
| `book` | `BookContext`, from `createContext` in `omuso` | Required |
| `defaultLanguage` | The book's language when the URL or the stored location don't give one | The first language of `book` |
| `locale` | The language of the interface labels | `defaultLanguage` |
| `maxPageDepth` | The deepest level shown as a page ([Page depth](#page-depth)) | `Infinity` |
| `filter` | `(path, omitted) => boolean` ([Filter](#filter)) | — |
| `redirect` | `(section, { visible }) => target \| null \| undefined` ([Redirects](#redirects)) | — |
| `basePath` | The URL prefix the reader is mounted under | — |
| `router` | `{ location, navigate, Link? }` ([With your router](#with-your-router)) | `window.history` |
| `children` | The pieces | The complete reader |

## Styles

The default styles can be customized with CSS variables and the reader's `.om-*` classes. For example, wrap the reader and set theme tokens on that wrapper:

```css
.my-reader {
  --om-background: #fff;
  --om-foreground: #222;
  --om-dividers: #ddd;
  --om-font-heading: "Iowan Old Style", serif;
  --om-font-body: system-ui, sans-serif;
  --om-font-code: ui-monospace, monospace;
  --om-content-font-size: 1.125rem;
  --om-ui-font-size: 1rem;
}
```

```tsx
<div className="my-reader">
  <Reader book={book} defaultLanguage="en" />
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

### Recommended viewport setting (mobile)

When using the reader in mobile/full-screen layouts, include `viewport-fit=cover` in your viewport meta tag so the UI can use the full screen area (including safe-area handling on notched devices):

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

### Preventing a theme flash

The reader applies the saved theme after React mounts (or hydrates). To avoid briefly showing the default theme first, set `data-omuso-theme` synchronously in the document `<head>`, before the app renders:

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

The `book` prop is required and typed as `BookContext`. If it is missing or has the wrong shape, TypeScript fails at the call site, before anything runs. The reader's hooks throw if they're used outside a `Root`, and the reader warns in the console about a `Root` nested inside another, prev/next leading to sections without a page of their own, and redirects that don't settle.

## Migrating from 0.5

`<Reader book={book} … />` keeps working. If you use more than that:

- **`searchFilter` is now `filter`**, with the same signature (`SearchFilter` is now `SectionFilter`). Besides the search, it now applies to the table of contents, prev/next and opening sections: a section it hides opens the next visible one ([Filter](#filter)).
- **`location` and `linkComponent` are now `router`**, which also gets every URL change the reader makes, so the reader no longer writes to `window.history` when you pass it. Your link component now receives `href` instead of `to` ([With your router](#with-your-router)):

  ```tsx
  // 0.5
  <Reader book={book} location={location} linkComponent={RouterLink} />

  // now
  <Reader book={book} router={{ location, navigate, Link }} />
  ```

- **`contentComponent` is gone.** Compose the reader with your component inside `Reader.Page` ([Composing the reader](#composing-the-reader)), or change paragraphs and headings with the `components` map of `Content`.
- **The pieces drop their `Reader` prefix:** `ReaderRoot` → `Root`, `ReaderContent` → `Content`, `ReaderLink` → `Link`, `ReaderHeading` → `Heading` and `ReaderParagraph` → `Paragraph`, for `import * as Reader`. `ReaderContentHeader` is gone, and the `ReaderContext` type is now `ReaderValue`.
- **`highlightMatches` and `applyMarks`** moved to `@omuso/react-reader/utils`.
- **`actions.navigate` takes targets, not URLs:** `navigate({ path })`, `navigate({ path, anchor })` or `navigate('cover')`.
- **The styles' cascade layer is now `components.omuso`**, instead of `omuso`. If your `@layer` statement names `omuso`, name `components` instead ([Styles](#styles)).
- **The table of contents lists second-level sections whatever `maxPageDepth` is.** Sections deeper than `maxPageDepth` open at their page's anchor, so their URLs become `/chapter#section` ([Page depth](#page-depth)).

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
