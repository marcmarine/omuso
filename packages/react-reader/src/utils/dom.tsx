import type * as omuso from 'omuso'
import React from 'react'

export function highlightMatches(text: string, query?: string) {
	if (!query?.trim()) return text

	const escaped = escapeRegExp(query)
	const regex = new RegExp(`(${escaped})`, 'gi')
	const parts = text.split(regex)
	let offset = 0

	return parts.map((part) => {
		const start = offset
		offset += part.length

		const isMatch = part.toLowerCase() === query.toLowerCase()

		if (isMatch) {
			return <mark key={`${start}-${part.length}`}>{part}</mark>
		}

		return part
	})
}

const SAFE_PROTOCOLS = ['http:', 'https:', 'mailto:', 'tel:']

// The parser doesn't check `href`. `URL` reads the protocol as the browser
// does, so it also catches variants like `java\nscript:`.
function isSafeHref(href: string) {
	try {
		return SAFE_PROTOCOLS.includes(
			new URL(href, 'https://base.invalid').protocol,
		)
	} catch {
		return false
	}
}

function renderMark(
	mark: omuso.InlineMark,
	key: number,
	children: React.ReactNode,
) {
	switch (mark.type) {
		case 'emphasis':
			return <i key={key}>{children}</i>
		case 'strong':
			return <b key={key}>{children}</b>
		case 'code':
			return (
				<code key={key} className="om-inline-code">
					{children}
				</code>
			)
		case 'link':
			if (!isSafeHref(mark.href)) break
			return (
				<a key={key} href={mark.href} className="om-link">
					{children}
				</a>
			)
	}

	return <React.Fragment key={key}>{children}</React.Fragment>
}

export function applyMarks(
	value: string,
	marks: omuso.InlineMark[] = [],
	query?: string,
): React.ReactNode {
	if (!marks.length) return highlightMatches(value, query)

	return renderRange(value, marks, 0, value.length, query)
}

// Marks come ordered with the outer one first, so the ones that start inside
// a mark are nested in it.
function renderRange(
	value: string,
	marks: omuso.InlineMark[],
	from: number,
	to: number,
	query?: string,
): React.ReactNode[] {
	const nodes: React.ReactNode[] = []
	let cursor = from
	let index = 0

	while (index < marks.length) {
		const mark = marks[index++] as omuso.InlineMark
		const start = Math.max(mark.start, cursor)
		const end = Math.min(mark.end, to)
		if (end <= start) continue

		const firstInner = index
		while (index < marks.length && (marks[index]?.start ?? end) < end) index++
		const inner = marks.slice(firstInner, index)

		if (start > cursor) {
			nodes.push(highlightMatches(value.slice(cursor, start), query))
		}
		nodes.push(
			renderMark(mark, start, renderRange(value, inner, start, end, query)),
		)
		cursor = end
	}

	if (cursor < to) {
		nodes.push(highlightMatches(value.slice(cursor, to), query))
	}

	return nodes
}

function escapeRegExp(str: string) {
	return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
