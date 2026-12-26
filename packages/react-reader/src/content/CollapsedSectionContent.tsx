import type * as omuso from 'omuso'
import { splitContent } from '../utils'
import { BlockNode } from './BlockNode'
import { useContentComponents } from './ContentComponents'

export function CollapsedSectionContent({
	section,
	query,
}: {
	section: omuso.Section
	query?: string
}) {
	const { blocks, sections } = splitContent(section.content)
	const { sectionIndex: SectionIndex } = useContentComponents()

	return (
		<>
			{blocks.map((block) => (
				<BlockNode key={block.path} block={block} query={query} />
			))}

			{sections.length > 0 && (
				<SectionIndex sections={sections} query={query} />
			)}
		</>
	)
}
