import type {
	InlineMark,
	Paragraph,
	ParseOptions,
	Root,
	Section,
} from './types'
import { createSectionBuilder, type SectionBuilder } from './utils'

/**
 * Parses a Markdown string into a structured document tree.
 *
 * @param {string} text The Markdown text to parse
 * @param {ParseOptions} options Parsing options, such as the slug style
 * @returns {Root} A Root object representing the parsed document structure
 *
 * @example
 * ```typescript
 * import { parse } from 'omuso'
 *
 * const markdown = `---
 * title: My Document
 * author: John Doe
 * ---
 *
 * # My Document
 *
 * ## Introduction
 *
 * This is a paragraph with *emphasis* text.
 * `
 *
 * const result = parse(markdown)
 * console.log(JSON.stringify(result, null, 2))
 * ```
 */
export function parse(text: string, options: ParseOptions = {}): Root {
	const { frontmatter, content } = splitFrontmatter(text.replace(/\r\n/g, '\n'))
	const metadata = frontmatter ? parseFrontmatterMetadata(frontmatter) : {}

	const root = createInitialRoot(metadata)
	const builder = createSectionBuilder(root, options.slugStyle)

	for (const block of splitBlocks(content)) {
		if (isHeading(block)) {
			processHeading(block, builder, root)
		} else {
			processParagraph(block, builder)
		}
	}

	return root
}

/**
 * ATX heading per CommonMark: 1–6 `#` followed by whitespace or end of line.
 * Lines like `#hashtag` or `####### seven` are regular paragraph text.
 */
const HEADING_PATTERN = /^#{1,6}(\s|$)/

function isHeading(line: string): boolean {
	return HEADING_PATTERN.test(line)
}

/**
 * Splits Markdown content into blocks (paragraphs and headings) following
 * standard Markdown paragraph semantics:
 * - A single newline keeps consecutive lines in the same paragraph.
 * - Two or more consecutive newlines separate paragraphs (extra blank lines never produce empty paragraphs).
 * - Heading lines always start a new block, since an ATX heading interrupts a paragraph even without a preceding blank line.
 */
function splitBlocks(content: string): string[] {
	const blocks: string[] = []
	let paragraphLines: string[] = []

	const flushParagraph = (): void => {
		if (paragraphLines.length > 0) {
			blocks.push(paragraphLines.join('\n'))
			paragraphLines = []
		}
	}

	for (const line of content.split('\n')) {
		if (line.trim() === '' || isHeading(line)) {
			flushParagraph()
			if (line.trim() !== '') {
				blocks.push(line)
			}
		} else {
			paragraphLines.push(line)
		}
	}

	flushParagraph()

	return blocks
}

function createInitialRoot(metadata: Record<string, string>): Root {
	const { title, author, language, translator, date, ...extra } = metadata

	const root: Root = {
		type: 'root',
		title: title || undefined,
		author: author || undefined,
		language: language || undefined,
		translator: translator || undefined,
		date: date || undefined,
		content: [],
	}

	// Only when there are extra keys, so documents without them keep the
	// same shape.
	if (Object.keys(extra).length > 0) root.extra = extra

	return root
}

const FRONTMATTER_DELIMITER = '---\n'
const FRONTMATTER_END_DELIMITER = '\n---'

function splitFrontmatter(text: string): {
	frontmatter: string
	content: string
} {
	const startIndex = text.indexOf(FRONTMATTER_DELIMITER)
	if (startIndex !== 0) {
		return { frontmatter: '', content: text }
	}

	const endIndex = text.indexOf(
		FRONTMATTER_END_DELIMITER,
		startIndex + FRONTMATTER_DELIMITER.length,
	)
	if (endIndex === -1) {
		return { frontmatter: '', content: text }
	}

	const frontmatter = text
		.slice(startIndex + FRONTMATTER_DELIMITER.length, endIndex)
		.trim()

	const content = text
		.slice(endIndex + FRONTMATTER_END_DELIMITER.length)
		.trimStart()

	return { frontmatter, content }
}

const FRONTMATTER_NULL_VALUES = new Set(['', 'null', '~'])

function parseFrontmatterMetadata(frontmatter: string): Record<string, string> {
	const metadata: Record<string, string> = {}
	const lines = frontmatter.split(/\r?\n/)

	for (const line of lines) {
		const separatorIndex = line.indexOf(':')
		if (separatorIndex === -1) continue

		const key = line.slice(0, separatorIndex).trim()
		const value = line.slice(separatorIndex + 1).trim()

		if (key && !FRONTMATTER_NULL_VALUES.has(value.toLowerCase())) {
			metadata[key] = value
		}
	}

	return metadata
}

function processHeading(
	line: string,
	builder: SectionBuilder,
	root: Root,
): void {
	let depth = 0
	while (line[depth] === '#') {
		depth++
	}
	const title = line.slice(depth).trim()

	if (depth === 1 && !root.title) {
		root.title = title
	}

	builder.pushSection(createSection(title, depth))
}

function createSection(title: string, markdownDepth: number): Section {
	return {
		path: '',
		type: 'section',
		title,
		depth: markdownDepth,
		content: [],
	}
}

function processParagraph(line: string, builder: SectionBuilder): void {
	const { value, marks } = parseInlineMarks(line)
	builder.addContent(createParagraph(value, marks))
}

function createParagraph(value: string, marks: InlineMark[]): Paragraph {
	return {
		path: '',
		type: 'paragraph',
		value,
		marks,
	}
}

// Every delimiter starts with one of these characters, so the text between
// two matches can be copied as-is.
const DELIMITER_START = /[*_]/g

function parseInlineMarks(text: string): {
	value: string
	marks: InlineMark[]
} {
	let value = ''
	const marks: InlineMark[] = []
	let i = 0

	while (i < text.length) {
		DELIMITER_START.lastIndex = i
		const match = DELIMITER_START.exec(text)
		if (!match) break

		const openIndex = match.index
		const char = text[openIndex]
		// A doubled character is read as strong, not as two emphasis marks.
		const delimiter = text[openIndex + 1] === char ? char + char : char
		const contentStart = openIndex + delimiter.length
		const closeIndex = text.indexOf(delimiter, contentStart)

		// Unclosed delimiters are kept as plain text, along with the rest.
		if (closeIndex === -1) break

		value += text.slice(i, openIndex)
		const start = value.length
		value += text.slice(contentStart, closeIndex)
		marks.push({
			type: delimiter.length === 2 ? 'strong' : 'emphasis',
			start,
			end: value.length,
		})

		i = closeIndex + delimiter.length
	}

	value += text.slice(i)

	return { value, marks }
}
