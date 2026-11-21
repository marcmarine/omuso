import type { Section, SectionFilter } from 'omuso'

/**
 * Leaves out the sections that `filter` hides, with their subsections: the
 * table of contents is a tree, so hiding a section hides its branch. The
 * table of contents already excludes `omitPaths`, so `omitted` is `false`.
 */
export function pruneTableOfContents(
	sections: Array<Section>,
	filter: SectionFilter | undefined,
): Array<Section> {
	if (!filter) return sections

	const prune = (items: Array<Section>): Array<Section> =>
		items
			.filter((section) => filter(section.path, false))
			.map((section) => ({
				...section,
				content: prune(
					section.content.filter(
						(item): item is Section => item.type === 'section',
					),
				),
			}))

	return prune(sections)
}
