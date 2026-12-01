import type { Content, ContentElement, Section } from '../parser/types'
import type { Manifest, SectionReference } from './types'
import { isPathOmitted, isPathWithin } from './utils'

export function findSection(content: Content, path: string): Section | null {
	for (const node of content) {
		if (node.type !== 'section') continue
		if (node.path === path) return node
		// Paths are hierarchical, so only the branch containing `path` can hold it.
		if (isPathWithin(path, node.path)) return findSection(node.content, path)
	}
	return null
}

export type SectionIndex = Pick<
	Manifest,
	| 'paths'
	| 'pathIndex'
	| 'breadcrumbIndex'
	| 'references'
	| 'slugs'
	| 'pathBySlug'
>

/**
 * Indexes every section in a single depth-first pass, so `paths` follows
 * document order.
 */
export function buildSectionIndex(content: Content): SectionIndex {
	const index: SectionIndex = {
		paths: [],
		pathIndex: {},
		breadcrumbIndex: {},
		references: {},
		slugs: {},
		pathBySlug: {},
	}

	const visit = (nodes: Content, ancestors: SectionReference[]) => {
		for (const node of nodes) {
			if (node.type !== 'section') continue

			const { path, title, depth, slug } = node
			const reference: SectionReference = { title, path, depth, slug }
			const trail = [...ancestors, reference]

			index.pathIndex[path] = index.paths.length
			index.paths.push(path)
			index.breadcrumbIndex[path] = trail
			index.references[path] = reference
			if (slug !== undefined) {
				index.slugs[path] = slug
				index.pathBySlug[slug] = path
			}

			visit(node.content, trail)
		}
	}

	visit(content, [])
	return index
}

export function buildTableOfContents(
	content: Content,
	omittedPaths: Array<string> = [],
): Section[] {
	const collect = (elements: Array<ContentElement>): Section[] => {
		const tableOfContents: Section[] = []

		for (const element of elements) {
			if (
				element.type !== 'section' ||
				isPathOmitted(element.path, omittedPaths)
			)
				continue

			tableOfContents.push({
				...element,
				content: collect(element.content),
			})
		}

		return tableOfContents
	}

	return collect(content)
}
