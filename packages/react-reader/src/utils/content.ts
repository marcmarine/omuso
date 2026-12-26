import type { Content, ContentElement } from 'omuso'

/**
 * Leaves out the sections `isVisible` rejects from a page's content, so
 * neither the inline content nor the subsection index shows them. Unlike
 * the table of contents, it decides on each section independently: a
 * hidden section loses its title, paragraphs and code, but its
 * visible subsections take its place.
 */
export function filterContent(
	content: Content,
	isVisible: (path: string) => boolean,
): Content {
	return content.flatMap<ContentElement>((node) => {
		if (node.type !== 'section') return [node]

		const children = filterContent(node.content, isVisible)
		if (isVisible(node.path)) return [{ ...node, content: children }]

		return children.filter((child) => child.type === 'section')
	})
}
