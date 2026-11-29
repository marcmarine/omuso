import {
	type Content,
	type ContentElement,
	isPathWithin,
	type SectionFilter,
} from 'omuso'

/**
 * Leaves out the sections that `filter` hides from a page's content, so
 * neither the inline content nor the subsection index shows them. Unlike
 * the table of contents, it decides on each section independently: a
 * hidden section loses its title and paragraphs, but its visible
 * subsections take its place.
 */
export function filterContent(
	content: Content,
	filter: SectionFilter,
	omittedPaths: Array<string>,
): Content {
	return content.flatMap<ContentElement>((node) => {
		if (node.type !== 'section') return [node]

		const children = filterContent(node.content, filter, omittedPaths)
		const omitted = omittedPaths.some((path) => isPathWithin(node.path, path))
		if (filter(node.path, omitted)) return [{ ...node, content: children }]

		return children.filter((child) => child.type === 'section')
	})
}
