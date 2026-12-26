import type { InlineMark } from './types'

const MARK_START = /[*_`[]/g
const EMPHASIS_START = /[*_]/g
const CODE_OR_LINK_START = /[`[]/
const LABEL_DELIMITER = /[`[\]]/g

// `(href)`, `(<href>)` or `(href "title")`. The title is discarded.
const LINK_TARGET =
	/\([ \t\n]*(?:<([^<>\n]*)>|((?:[^\s()<]|\([^\s()]*\))(?:[^\s()]|\([^\s()]*\))*))?(?:[ \t\n]+(?:"[^"]*"|'[^']*'))?[ \t\n]*\)/y

interface CodeSpan {
	value: string
	end: number
}

interface LinkSpan {
	labelEnd: number
	href: string
	end: number
}

export function parseInlineMarks(text: string): {
	value: string
	marks: InlineMark[]
} {
	const marks: InlineMark[] = []
	const value = appendInline(text, '', marks, true, true)

	return { value, marks }
}

function appendInline(
	text: string,
	value: string,
	marks: InlineMark[],
	allowEmphasis: boolean,
	allowLinks: boolean,
): string {
	// Fast path: most paragraphs have neither.
	const hasCodeOrLinks = text.includes('`') || text.includes('[')
	const pattern = hasCodeOrLinks ? MARK_START : EMPHASIS_START
	let copied = 0
	let position = 0

	while (position < text.length) {
		pattern.lastIndex = position
		const match = pattern.exec(text)
		if (!match) break

		const openIndex = match.index
		const char = match[0]

		if (char === '`') {
			const code = readCode(text, openIndex)
			if (!code) {
				position = skipBackticks(text, openIndex)
				continue
			}

			value += text.slice(copied, openIndex)
			const start = value.length
			value += code.value
			marks.push({ type: 'code', start, end: value.length })
			copied = position = code.end
			continue
		}

		if (char === '[') {
			const link = readLink(text, openIndex)
			if (!link) {
				position = openIndex + 1
				continue
			}
			// Images are kept as text.
			if (text[openIndex - 1] === '!') {
				position = link.end
				continue
			}
			if (!allowLinks) {
				position = openIndex + 1
				continue
			}

			value += text.slice(copied, openIndex)
			const mark: InlineMark = {
				type: 'link',
				href: link.href,
				start: value.length,
				end: value.length,
			}
			marks.push(mark)
			const label = text.slice(openIndex + 1, link.labelEnd)
			value = appendInline(label, value, marks, allowEmphasis, false)
			mark.end = value.length
			copied = position = link.end
			continue
		}

		if (!allowEmphasis) {
			position = openIndex + 1
			continue
		}

		const delimiter = text[openIndex + 1] === char ? char + char : char
		const contentStart = openIndex + delimiter.length
		const closeIndex = hasCodeOrLinks
			? findClosingDelimiter(text, delimiter, contentStart)
			: text.indexOf(delimiter, contentStart)

		if (closeIndex === -1) {
			position = contentStart
			continue
		}

		value += text.slice(copied, openIndex)
		const content = text.slice(contentStart, closeIndex)
		const type = delimiter.length === 2 ? 'strong' : 'emphasis'
		const start = value.length
		if (hasCodeOrLinks) {
			const mark: InlineMark = { type, start, end: start }
			marks.push(mark)
			value = appendInline(content, value, marks, false, allowLinks)
			mark.end = value.length
		} else {
			value += content
			marks.push({ type, start, end: value.length })
		}
		copied = position = closeIndex + delimiter.length
	}

	return value + text.slice(copied)
}

function findClosingDelimiter(
	text: string,
	delimiter: string,
	from: number,
): number {
	let closeIndex = text.indexOf(delimiter, from)
	let position = from

	while (closeIndex !== -1) {
		const offset = text.slice(position, closeIndex).search(CODE_OR_LINK_START)
		if (offset === -1) return closeIndex

		const index = position + offset
		if (text[index] === '`') {
			position = readCode(text, index)?.end ?? skipBackticks(text, index)
		} else {
			position = readLink(text, index)?.end ?? index + 1
		}
		if (position > closeIndex) closeIndex = text.indexOf(delimiter, position)
	}

	return -1
}

function skipBackticks(text: string, index: number): number {
	let end = index
	while (text[end] === '`') end++
	return end
}

function readCode(text: string, openIndex: number): CodeSpan | null {
	const contentStart = skipBackticks(text, openIndex)
	const length = contentStart - openIndex

	let closeIndex = text.indexOf('`', contentStart)
	while (closeIndex !== -1) {
		const end = skipBackticks(text, closeIndex)
		if (end - closeIndex === length) {
			const content = text.slice(contentStart, closeIndex)
			// The padding in `` `a` `` isn't part of the code.
			const isPadded =
				content.startsWith(' ') &&
				content.endsWith(' ') &&
				content.trim() !== ''
			return { value: isPadded ? content.slice(1, -1) : content, end }
		}
		closeIndex = text.indexOf('`', end)
	}

	return null
}

function readLink(text: string, openIndex: number): LinkSpan | null {
	if (text.indexOf('](', openIndex) === -1) return null

	let depth = 0
	let position = openIndex

	while (position < text.length) {
		LABEL_DELIMITER.lastIndex = position
		const match = LABEL_DELIMITER.exec(text)
		if (!match) return null

		const index = match.index
		position = index + 1
		if (match[0] === '`') {
			position = readCode(text, index)?.end ?? skipBackticks(text, index)
		} else if (match[0] === '[') {
			depth++
		} else if (--depth === 0) {
			LINK_TARGET.lastIndex = position
			const target = LINK_TARGET.exec(text)
			if (!target) return null

			return {
				labelEnd: index,
				href: target[1] ?? target[2] ?? '',
				end: LINK_TARGET.lastIndex,
			}
		}
	}

	return null
}
