import type { Root, Section, SlugStyle } from '../parser/types'

/**
 * Represents the context for a book, containing roots, manifests, and session management.
 */
export type BookContext = {
	/**
	 * A record of root objects keyed by language.
	 */
	roots: Record<string, Root>

	/**
	 * A record of manifest objects keyed by language.
	 */
	manifests: Record<string, Manifest>

	/**
	 * The maximum depth for navigation in the book.
	 */
	maxNavigationDepth: number | undefined

	/**
	 * An array of supported languages for the book.
	 */
	languages: Array<string>

	/**
	 * An array of section paths to omit from the book context.
	 */
	omittedPaths: Array<string>

	/**
	 * Initializes the BookContext with the provided configuration.
	 * @param config - Configuration object for initialization.
	 * @returns The initialized BookContext.
	 * @deprecated Pass the config to `createContext(config)` instead.
	 * Re-initializing keeps the same object, so consumers that memoize on it
	 * (like the React reader) keep showing the previous book, and options
	 * left out keep their previous values. Will be removed in the next major
	 * version.
	 */
	init(config: BookContextConfig): BookContext

	/**
	 * Retrieves the manifest for a specific language.
	 * @param lang - The language code for the manifest.
	 * @returns The manifest for the specified language.
	 */
	manifest(lang: string): Manifest

	/**
	 * Creates a new session for the given path, query, and language.
	 * @param path - The path to the current section.
	 * @param query - The search query (if any).
	 * @param lang - The language code for the session.
	 * @param options - Session options (optional).
	 * @returns A new Session object.
	 */
	session(
		path: string,
		query: string,
		lang: string,
		options?: SessionOptions,
	): Session

	/**
	 * Searches the book in a language without building a session.
	 * @param query - The search query.
	 * @param lang - The language code to search in.
	 * @param options - Search options (optional).
	 * @returns The search state for the query.
	 */
	search(query: string, lang: string, options?: SearchOptions): SearchState

	/**
	 * The first section prev/next list: where reading starts, e.g. from a
	 * cover. It follows the pager's rules: within `maxNavigationDepth`,
	 * outside `omitPaths` and kept by the filter.
	 * @param lang - The language code.
	 * @param options - Session options (optional), with the same filter as
	 * `session`.
	 * @returns The first section, or `null` when there is none.
	 */
	firstSection(lang: string, options?: SessionOptions): SectionReference | null
}

/**
 * Configuration options for initializing a BookContext.
 */
export type BookContextConfig = {
	/**
	 * A record of markdown content keyed by language.
	 */
	markdowns: Record<string, string>

	/**
	 * The maximum navigation depth (optional).
	 */
	maxNavigationDepth?: number

	/**
	 * An array of section paths to omit from the book context (optional).
	 */
	omitPaths?: Array<string>

	/**
	 * The slug style for sections (optional, defaults to `kebab`).
	 */
	slugStyle?: SlugStyle
}

interface BaseResult {
	path: string
	type: 'section' | 'paragraph' | 'code'
	parentSection: SectionReference | null
}

export interface SectionReference {
	path: string
	title: string
	depth: number
	/**
	 * Absent when the document is parsed with `slugStyle: 'none'`.
	 */
	slug?: string
}

export interface SectionResult extends SectionReference, BaseResult {
	type: 'section'
	titleMatchCount: number
	totalMatchCount: number
	/**
	 * The section's matching paragraphs and code blocks.
	 */
	paragraphs: ParagraphResult[]
}

export interface ParagraphResult {
	type: 'paragraph' | 'code'
	path: string
	value: string
	matchCount: number
	hasMatch: boolean
}

export interface OrphanParagraphResult extends BaseResult {
	type: 'paragraph' | 'code'
	value: string
	matchCount: number
	parentSection: null
}

export type SearchResult = SectionResult | OrphanParagraphResult

/**
 * Decides whether a section is listed. `omitted` tells whether the path lies
 * within `omitPaths`, so the default behaviour can be reused.
 *
 * It decides on each section independently: excluding a section does not
 * exclude its children. To hide a subtree, use `isPathWithin`.
 *
 * - In search, it replaces the exclusion of `omitPaths` and decides whether
 *   a section's title and direct paragraphs are searched. It is called once
 *   per section, in document order.
 * - In the pager (`session`), it is combined with `maxNavigationDepth` and
 *   the exclusion of `omitPaths`, and only called for sections that pass
 *   both, so `omitted` is always `false`. It is called lazily, and maybe more
 *   than once for the same section across calls.
 *
 * It should return the same result for the same path and do no other work:
 * prepare anything expensive beforehand (e.g. a `Set` of visible paths) and
 * only look it up here, since it runs once per section on every search.
 */
export type SectionFilter = (path: string, omitted: boolean) => boolean

/**
 * @deprecated Use `SectionFilter` instead. Will be removed in the next major
 * version.
 */
export type SearchFilter = SectionFilter

export interface SearchOptions {
	/**
	 * Replaces the default exclusion of `omitPaths`, in search only.
	 */
	filter?: SectionFilter
}

export interface SessionOptions {
	/**
	 * Hides sections from `prevSection` and `nextSection`, on top of
	 * `omitPaths` and `maxNavigationDepth`, and decides which sections are
	 * searched, as in `SearchOptions`.
	 */
	filter?: SectionFilter
}

export interface SearchState {
	query: string
	results: Array<SearchResult>
	totalMatches: number
}

export interface Manifest {
	/**
	 * Metadata about the document.
	 */
	metadata: {
		title: string
		author: string
		language: string
		translator: string
		date: string
		/**
		 * Frontmatter keys other than the five above, with their values as
		 * written. Empty when there are none.
		 */
		extra: Record<string, string>
	}

	/**
	 * The table of contents as an array of omuso.Section objects.
	 */
	tableOfContents: Array<Section>

	/**
	 * An array of all paths in the document.
	 */
	paths: Array<string>

	/**
	 * The slug style the document was parsed with. Use it to tell whether
	 * slugs are available instead of checking if `slugs` is empty.
	 */
	slugStyle: SlugStyle

	/**
	 * A record mapping paths to their slugs. Empty when `slugStyle` is `none`.
	 */
	slugs: Record<string, string>

	/**
	 * A record mapping slugs to their corresponding paths. Empty when `slugStyle` is `none`.
	 */
	pathBySlug: Record<string, string>

	/**
	 * A record mapping paths to their breadcrumb trail as an array of SectionReference objects.
	 */
	breadcrumbIndex: Record<string, Array<SectionReference>>

	/**
	 * A record mapping paths to the SectionReference of the section itself.
	 */
	references: Record<string, SectionReference>

	/**
	 * A record mapping paths to their position in `paths`.
	 */
	pathIndex: Record<string, number>
}

/**
 * Represents the current reading session state.
 */
export interface Session {
	/**
	 * The currently viewed section, including its slug.
	 * @type {omuso.Section | null}
	 */
	currentSection: Section | null

	/**
	 * Information about the next section to navigate to.
	 * @type {SectionReference | null}
	 */
	nextSection: SectionReference | null

	/**
	 * Information about the previous section to navigate to.
	 * @type {SectionReference | null}
	 */
	prevSection: SectionReference | null

	/**
	 * Breadcrumb trail for the current location.
	 * @type {Array<SectionReference>}
	 */
	breadcrumbs: Array<SectionReference>

	/**
	 * Search-related state.
	 * @type {SearchState}
	 */
	search: SearchState

	/**
	 * The current language setting for the session.
	 * @type {string}
	 */
	language: string
}
