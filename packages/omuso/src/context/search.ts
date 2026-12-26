import type { Content, Section } from '../parser/types'
import type {
	ParagraphResult,
	SearchResult,
	SearchState,
	SectionFilter,
	SectionReference,
	SectionResult,
} from './types'
import { isPathOmitted } from './utils'

// Matching with the `i` flag avoids lowercasing a copy of every text.
function countOccurrences(text: string, pattern: RegExp): number {
	let count = 0
	pattern.lastIndex = 0
	let match = pattern.exec(text)
	while (match !== null) {
		count++
		// Step over a whole code point: with the `u` flag, an index inside an
		// emoji snaps back to its start and matches it forever.
		const codePoint = text.codePointAt(match.index) as number
		pattern.lastIndex = match.index + (codePoint > 0xffff ? 2 : 1)
		match = pattern.exec(text)
	}
	return count
}

function escapeRegExp(text: string): string {
	return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function findMatchesInSection(
	section: Section,
	pattern: RegExp,
	parent: SectionReference | null,
): SectionResult | null {
	const titleMatchCount = countOccurrences(section.title, pattern)
	const paragraphs: ParagraphResult[] = []
	let totalMatchCount = titleMatchCount

	for (const item of section.content) {
		if (item.type !== 'section') {
			const matchCount = countOccurrences(item.value, pattern)
			if (matchCount > 0) {
				paragraphs.push({
					type: item.type,
					path: item.path,
					value: item.value,
					matchCount,
					hasMatch: true,
				})
			}
			totalMatchCount += matchCount
		}
	}

	if (totalMatchCount === 0) return null

	return {
		path: section.path,
		type: 'section',
		slug: section.slug,
		title: section.title,
		depth: section.depth,
		titleMatchCount,
		totalMatchCount,
		paragraphs,
		parentSection: parent,
	}
}

function findMatchesInContent(
	content: Content,
	pattern: RegExp,
	omittedPaths: Array<string>,
	filter: SectionFilter | undefined,
	parent: SectionReference | null,
	results: SearchResult[],
): void {
	for (const node of content) {
		if (node.type !== 'section') {
			// Paragraphs and code inside a section are counted by findMatchesInSection.
			if (parent !== null) continue

			const matchCount = countOccurrences(node.value, pattern)
			if (matchCount > 0) {
				results.push({
					path: node.path,
					type: node.type,
					value: node.value,
					matchCount,
					parentSection: null,
				})
			}
			continue
		}

		const omitted = isPathOmitted(node.path, omittedPaths)
		const included = filter ? filter(node.path, omitted) : !omitted
		if (included) {
			const sectionResult = findMatchesInSection(node, pattern, parent)
			if (sectionResult) results.push(sectionResult)
		}

		// Children are visited even when this section is excluded: the
		// filter decides on each section independently.
		findMatchesInContent(
			node.content,
			pattern,
			omittedPaths,
			filter,
			{
				path: node.path,
				title: node.title,
				depth: node.depth,
				slug: node.slug,
			},
			results,
		)
	}
}

function sortSearchResults(results: SearchResult[]): SearchResult[] {
	return results.sort((a, b) => {
		const aTitle = a.type === 'section' ? a.titleMatchCount : 0
		const bTitle = b.type === 'section' ? b.titleMatchCount : 0
		if (aTitle !== bTitle) return bTitle - aTitle

		const aTotal = a.type === 'section' ? a.totalMatchCount : a.matchCount
		const bTotal = b.type === 'section' ? b.totalMatchCount : b.matchCount
		return bTotal - aTotal
	})
}

export function buildSearchResponse(
	content: Content,
	query: string,
	omittedPaths: Array<string> = [],
	filter?: SectionFilter,
): SearchResult[] {
	if (!query.trim()) return []

	const pattern = new RegExp(escapeRegExp(query), 'giu')
	const results: SearchResult[] = []
	findMatchesInContent(content, pattern, omittedPaths, filter, null, results)

	return sortSearchResults(results)
}

export function buildSearchState(
	content: Content,
	query: string,
	omittedPaths: Array<string> = [],
	filter?: SectionFilter,
): SearchState {
	const results = buildSearchResponse(content, query, omittedPaths, filter)

	return {
		query,
		results,
		totalMatches: getTotalMatches(results),
	}
}

export function getTotalMatches(results: SearchResult[]) {
	let total = 0
	for (const result of results) {
		total +=
			result.type === 'section' ? result.totalMatchCount : result.matchCount
	}

	return total
}
