/**
 * How section titles are turned into slugs:
 * - `kebab`: lowercase, without diacritics, words joined by `-` (`/ix-capitulo-primero`).
 * - `wiki`: keeps case and diacritics, words joined by `_` (`/IX_Capítulo_primero`).
 * - `none`: no slugs are generated; sections and paragraphs have no `slug`.
 */
export type SlugStyle = 'kebab' | 'wiki' | 'none'

export interface ParseOptions {
	/**
	 * The slug style for sections (optional, defaults to `kebab`).
	 */
	slugStyle?: SlugStyle
}

export interface BaseElement {
	type: string
}

interface Location {
	path: string
	/**
	 * Absent when the document is parsed with `slugStyle: 'none'`.
	 */
	slug?: string
}

export type ContentElement = Section | Paragraph | Code
export type Content = Array<ContentElement>

export interface ParentNode extends BaseElement {
	content: Content
}

export interface Root extends ParentNode {
	type: 'root'
	title?: string
	author?: string
	language?: string
	translator?: string
	date?: string
	/**
	 * Frontmatter keys other than the five above, with their values as
	 * written. Present only when there is at least one.
	 */
	extra?: Record<string, string>
}

export interface Section extends Location, ParentNode {
	type: 'section'
	title: string
	depth: number
}

export type InlineMarkType = 'emphasis' | 'strong' | 'code' | 'link'

interface MarkRange {
	start: number
	end: number
}

export interface TextMark extends MarkRange {
	type: Exclude<InlineMarkType, 'link'>
}

export interface LinkMark extends MarkRange {
	type: 'link'
	/**
	 * The destination as written: it isn't checked or resolved.
	 */
	href: string
}

export type InlineMark = TextMark | LinkMark

export interface Paragraph extends Location, BaseElement {
	type: 'paragraph'
	value: string
	marks: InlineMark[]
}

export interface Code extends Location, BaseElement {
	type: 'code'
	value: string
	/**
	 * The first word after the opening ```, e.g. `js`.
	 */
	language?: string
	/**
	 * The text after the language, e.g. `preview=sun`.
	 */
	meta?: string
}

/**
 * @deprecated No longer used by the parser. It will be removed in the next
 * major version.
 */
export interface InlineMarkRule {
	type: InlineMarkType
	delimiter: string
}
