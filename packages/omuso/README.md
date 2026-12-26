# OMUSO Markdown

A lightweight TypeScript library that converts Markdown into structured data for building reading-focused applications.

[![NPM Version](https://img.shields.io/npm/v/omuso)](https://www.npmjs.com/package/omuso)
[![GitHub License](https://img.shields.io/github/license/marcmarine/omuso)](LICENSE)
[![View Changelog](https://img.shields.io/badge/view-CHANGELOG.md-red.svg)](https://github.com/marcmarine/omuso/blob/main/packages/omuso/CHANGELOG.md)
![NPM Unpacked Size](https://img.shields.io/npm/unpacked-size/omuso)

OMUSO is designed for apps where Markdown represents document structure, not just formatting, such as books, essays, documentation, or long-form reading experiences.

[Parser](#parser) · [Context](#context)

## Parser

The parser turns Markdown into a hierarchical, typed JSON structure that mirrors how people actually read documents.

[Go to definitions ↓](#parser-types-definitions)

### Key Features

- **Hierarchical structure**: Headings (#, ##, etc.) create nested sections, forming a clear document tree.
- **Text formatting preservation**: Inline emphasis, strong text, code and links are preserved as positional marks instead of raw Markdown.
- **Code blocks**: Fenced code is kept as written, with its language and metadata.
- **Frontmatter support**: YAML frontmatter is extracted and exposed as document metadata.
- **TypeScript-first**: Fully typed output for a smooth developer experience.
- **Lightweight**: Zero runtime dependencies.

### Why another parser?

Most Markdown parsers focus on producing a detailed syntax tree. **OMUSO focuses on meaning and navigation**.

Headings define logical sections, each becoming a node with its own content, path, and slug. The result is a structured representation that reflects the author’s intended layout and is easy to use for:

- Table of contents
- Pagination and navigation
- Breadcrumbs
- Reading sessions
- Multi-language documents

The output is optimized for apps, not renderers.

### Installation

```bash
npm install omuso
```

### Quick Start

```typescript
import { parse } from 'omuso/parser'

const markdown = `# Hello World

This is a simple paragraph.

## Section 1

Another paragraph with *italic text*.
`

const result = parse(markdown)
```

Example output:

```json
{
  "type": "root",
  "title": "Hello World",
  "content": [
    {
      "path": "1",
      "type": "section",
      "title": "Hello World",
      "slug": "/hello-world",
      "depth": 1,
      "content": [
        {
          "path": "1_1",
          "type": "paragraph",
          "value": "This is a simple paragraph.",
          "slug": "/hello-world#1",
          "marks": []
        },
        {
          "path": "1.1",
          "type": "section",
          "title": "Section 1",
          "slug": "/hello-world/section-1",
          "depth": 2,
          "content": [
            {
              "path": "1.1_1",
              "type": "paragraph",
              "value": "Another paragraph with italic text.",
              "slug": "/hello-world/section-1#1",
              "marks": [
                {
                  "type": "emphasis",
                  "start": 23,
                  "end": 34
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

### API Reference

#### `parse(text: string, options?: ParseOptions): Root`

Converts a Markdown string into a structured document tree.

**Parameters:**
- `text`: Markdown source
- `options.slugStyle` (optional): How section titles become slugs. Defaults to `'kebab'`.

| `slugStyle` | `IX. Capítulo primero` |
|---|---|
| `'kebab'` | `/ix-capitulo-primero` |
| `'wiki'` | `/IX_Capítulo_primero` |
| `'none'` | — |

`wiki` keeps case and diacritics, so its slugs are case-sensitive and get percent-encoded in URLs. With `none`, sections, paragraphs and code blocks have no `slug`; use `path` to identify them.

**Returns:**
- `Root`: The parsed document

#### Parser Types Definitions

##### `Root`

The top-level document node.

```typescript
interface Root {
  type: 'root'
  title?: string
  author?: string
  language?: string
  translator?: string
  date?: string
  extra?: Record<string, string> // other frontmatter keys, only if there are any
  content: (Section | Paragraph | Code)[]
}
```

##### `Section`

Represents a heading and its nested content.

```typescript
interface Section {
  type: 'section'
  path: string
  title: string
  slug?: string // absent with slugStyle: 'none'
  depth: number
  content: (Section | Paragraph | Code)[]
}
```

##### `Paragraph`

A paragraph with inline formatting marks.

```typescript
interface Paragraph {
  type: 'paragraph'
  path: string
  value: string
  slug?: string // absent with slugStyle: 'none'
  marks: InlineMark[]
}
```

##### `Code`

A fenced code block, with its content as written.

```typescript
interface Code {
  type: 'code'
  path: string
  value: string
  language?: string // first word after the opening fence
  meta?: string // the rest of the text after the language
  slug?: string // absent with slugStyle: 'none'
}
```

##### `InlineMark`

Inline text formatting metadata.

```typescript
type InlineMark =
  | { type: 'emphasis' | 'strong' | 'code'; start: number; end: number }
  | { type: 'link'; href: string; start: number; end: number }
```

#### Frontmatter Example

```typescript
const markdown = `---
title: La Iliada
author: Homer
language: ca
translator: Conrad Roure i Bofill
date: 1879-01-01
subtitle: Poema èpic
---

## Cant I

Canta, deesa, la cólera d'Aquiles, fill de Peleo, cólera fatal que abocá un sens fí de mals...
`

const result = parse(markdown)

console.log(result.title)      // "La Iliada"
console.log(result.author)     // "Homer"
console.log(result.language)   // "ca"
console.log(result.extra)      // { subtitle: "Poema èpic" }
```

Keys other than `title`, `author`, `language`, `translator` and `date` go to `extra`, with their values as written. `extra` is only present when there is at least one such key.

#### Text Formatting

The library supports emphasis formatting using both `*` and `_` delimiters:

```typescript
const markdown = `Paragraph with *asterisk emphasis* and _underscore emphasis_.`

const result = parse(markdown)
const paragraph = result.content[0] as Paragraph

console.log(paragraph.content) // "Paragraph with asterisk emphasis and underscore emphasis."
console.log(paragraph.marks)   // [
                               //   { type: 'emphasis', start: 15, end: 33 },
                               //   { type: 'emphasis', start: 38, end: 57 }
                               // ]
```

Strong text uses `**` or `__`:

```typescript
const result = parse('A **bold** word.')
const paragraph = result.content[0] as Paragraph

console.log(paragraph.value) // "A bold word."
console.log(paragraph.marks) // [{ type: 'strong', start: 2, end: 6 }]
```

Inline code is kept as written, and links carry their `href`:

```typescript
const result = parse('See [`parse`](/api) first.')
const paragraph = result.content[0] as Paragraph

console.log(paragraph.value) // "See parse first."
console.log(paragraph.marks) // [
                             //   { type: 'link', href: '/api', start: 4, end: 9 },
                             //   { type: 'code', start: 4, end: 9 }
                             // ]
```

Links and code can be inside other marks, and links can contain any of them but another link. The outer mark always comes first. Emphasis and strong don't nest in each other: inside `**…**`, a single `*` is kept as literal text.

The `href` is not sanitized. Check its protocol before rendering content you don't trust.

#### Code Blocks

Blocks fenced with three or more backticks or tildes become `code` nodes. Nothing inside them is parsed:

````typescript
const markdown = `
~~~js preview=sun
# not a heading

const a = 2 * 3 * 4
~~~
`

const result = parse(markdown)
const code = result.content[0] as Code

console.log(code.value)    // "# not a heading\n\nconst a = 2 * 3 * 4"
console.log(code.language) // "js"
console.log(code.meta)     // "preview=sun"
````

A block without a closing fence runs to the end of the document.

### Supported Markdown Features

- ✅ Headings (H1-H6)
- ✅ Paragraphs
- ✅ Emphasis (`*italic*`, `_italic_`)
- ✅ Strong (`**bold**`, `__bold__`)
- ✅ Inline code (`` `code` ``)
- ✅ Links (`[text](href)`)
- ✅ Fenced code blocks (```` ``` ````, `~~~`)
- ✅ YAML frontmatter
- 
Planned / not yet supported:

- ❌ Lists
- ❌ Images

## Context

The context layer builds on top of the parser to support reading workflows.

It lets you:

- Load one or more Markdown sources (typically per language).
- Generate navigation manifests.
- Create reading sessions with next/previous navigation, breadcrumbs and search.

[Go to definitions ↓](#context-types-definitions)

### `createContext(config)`

Creates an isolated context instance from its configuration.

```typescript
import { createContext } from 'omuso'

const ctx = createContext({
  markdowns: {
    en: '# Title\n\n## Chapter 1\n\nHello'
  }
})
```

The config also accepts `maxNavigationDepth`, `omitPaths` and `slugStyle` (see [`parse`](#parsetext-string-options-parseoptions-root)). It is fixed at creation: to change it, create a new context.

> [!NOTE]
> `createContext().init(config)` still works but is deprecated and will be removed in the next major version. Calling `init` again on the same context keeps the same object, so consumers that memoize on it (like `@omuso/react-reader`) keep showing the previous book, and options left out keep their previous values.

Once created:

- `ctx.languages` → Available languages
- `ctx.roots[lang]` → Parsed document
- `ctx.manifests[lang]` → Navigation metadata

Each language is parsed the first time it is used. Reading every value of `roots` or `manifests` (e.g. with `Object.values`) parses them all; `ctx.languages` doesn't.

#### `ctx.manifest(lang: string)`

Returns the manifest for a language.

```javascript
const manifest = ctx.manifest('en')
console.log(manifest?.paths)
```

#### `ctx.session(path: string, query = '', lang: string, options?: SessionOptions)`

Creates a reading session for a specific section.

```javascript
const session = ctx.session('1.1', '', 'en')

console.log(session.currentSection?.title)
console.log(session.breadcrumbs.map(b => b.title))
console.log(session.nextSection?.path)
```

A session includes:

- Current section content
- Breadcrumbs
- Previous / Next section
- Search state

Pass `filter` to hide sections at runtime, for example the ones a reader can't access yet. It takes the same [`SectionFilter`](#sectionfilter) as `ctx.search`:

```javascript
const session = ctx.session(path, query, lang, {
  filter: (path) => unlocked.has(path),
})
```

- **Previous / Next:** the filter hides sections on top of `omitPaths` and `maxNavigationDepth`. It is only called for sections that pass both, so `omitted` is always `false` there.
- **Search:** it works as in [`ctx.search`](#ctxsearchquery---lang-string-options-searchoptions): it replaces the exclusion of `omitPaths`.

`currentSection` and `breadcrumbs` are returned even when the current section is hidden: deciding whether it can be read is up to you.

#### `ctx.firstSection(lang: string, options?: SessionOptions)`

Returns the first section prev/next list: where reading starts, for example from a cover. It follows the same rules as the pager: within `maxNavigationDepth`, outside `omitPaths` and, with `filter`, kept by it.

```javascript
const first = ctx.firstSection('en', { filter: (path) => unlocked.has(path) })

console.log(first?.path)
```

It returns `null` when no section qualifies.

#### `ctx.search(query = '', lang: string, options?: SearchOptions)`

Searches the book in a language without building a session. It returns the same `SearchState` as `session.search`, so you can run the search apart from navigation (e.g. to avoid repeating it on every page change).

```javascript
const { results, totalMatches } = ctx.search('love', 'en')
```

Code blocks are searched too. In a section's result they are listed in `paragraphs`, along with its paragraphs, and each entry's `type` (`'paragraph'` or `'code'`) tells them apart.

By default, sections in `omitPaths` are left out of the results. Pass `filter` to decide yourself which sections are searched; it replaces that exclusion in search only (the table of contents and navigation still use `omitPaths`). It is called once per section with its `path` and whether the path is omitted:

```javascript
ctx.search(query, lang, {
  filter: (path, omitted) => !omitted || visible.has(path),
})
```

The filter decides on each section independently: excluding a section skips its title and paragraphs, but not its child sections, which are filtered on their own. A child result keeps its `depth` and its `parentSection`, even when that parent is excluded. Root paragraphs are not filtered.

To hide a whole subtree from a filter, use `isPathWithin(path, ancestor)`. It tells whether `path` is the section `ancestor` or lies under it (`'3'`, `'3.1'` and `'3.10'` are within `'3'`; `'31'` is not). For example, to leave a preface at `'1'` and all its subsections out of the results:

```javascript
import { isPathWithin } from 'omuso'

ctx.search(query, lang, {
  filter: (path, omitted) => !omitted && !isPathWithin(path, '1'),
})
```

Each instance keeps its own state, so you can load several books in the same process. Methods don’t depend on `this`, so they can be destructured:

```javascript
const { session, manifest } = createContext({ markdowns })
```

### Singleton `context` (deprecated)

> [!WARNING]
> The singleton is shared by every module in the process: initializing it for a second book overwrites the first. Use `createContext()` instead. The singleton will be removed in the next major version.

```javascript
import { context } from 'omuso'

context.init({
  markdowns: { en: '# Title\n\n## Chapter 1\n\nHello' }
})

const session = context.session('1', '', 'en')
```

> [!TIP]
> The parsed section data is available at `session.currentSection`.

### Context Types Definitions

#### `Manifest`

Derived metadata used for navigation and lookup.

```typescript
interface Manifest {
  metadata: {
    title: string
    author: string
    language: string
    translator: string
    date: string
    extra: Record<string, string> // other frontmatter keys; {} if there are none
  }
  tableOfContents: Section[]
  paths: string[]
  slugStyle: 'kebab' | 'wiki' | 'none'
  slugs: Record<string, string> // empty with slugStyle: 'none'
  pathBySlug: Record<string, string> // empty with slugStyle: 'none'
  breadcrumbIndex: Record<string, SectionReference[]>
  references: Record<string, SectionReference>
  pathIndex: Record<string, number>
}
```

#### `Session`

Represents the current “reading state” for a given section path.

```typescript
interface Session {
  currentSection: Section | null
  nextSection: SectionReference | null
  prevSection: SectionReference | null
  breadcrumbs: SectionReference[]
  search: SearchState
  language: string
}
```

#### `SessionOptions`

Options for `ctx.session`.

```typescript
interface SessionOptions {
  // Hides sections from prev/next and decides which ones are searched
  filter?: SectionFilter
}
```

#### `SearchState`

The result of a search, returned by `ctx.search` and available at `session.search`.

```typescript
interface SearchState {
  query: string
  results: SearchResult[]
  totalMatches: number
}
```

#### `SearchOptions`

Options for `ctx.search`.

```typescript
interface SearchOptions {
  // Replaces the default exclusion of `omitPaths`, in search only
  filter?: SectionFilter
}

```

#### `SectionFilter`

Decides whether a section is listed, given its `path` and whether it lies within `omitPaths`. It decides on each section independently: excluding a section does not exclude its children. It should return the same result for the same path and stay cheap, since it runs once per section: prepare anything expensive beforehand (e.g. a `Set` of visible paths) and only look it up in the filter.

> [!NOTE]
> `SearchFilter` is a deprecated alias of `SectionFilter` and will be removed in the next major version.

```typescript
type SectionFilter = (path: string, omitted: boolean) => boolean
```

#### `SectionReference`

A lightweight reference to a section, used for breadcrumbs and navigation.

```typescript
interface SectionReference {
  path: string
  title: string
  depth: number
  slug?: string // absent with slugStyle: 'none'
}
```

#### `SearchResult`

Under development...

## Development

```bash
bun install
bun dev
bun test
bun run build
```

## License

MIT - see [LICENSE ↗](LICENSE).
