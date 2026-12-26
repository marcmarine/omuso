import { slugify } from '../common/utils'
import type {
	Code,
	InlineMark,
	Paragraph,
	Root,
	Section,
	SlugStyle,
} from './types'

export function createSectionBuilder(
	root: Root,
	slugStyle: SlugStyle = 'kebab',
) {
	const sections: Section[] = []
	const sectionCounts = new Map<Section | Root, number>()

	function pushSection(title: string, depth: number): void {
		let parent = sections.at(-1)
		while (parent && parent.depth >= depth) {
			sections.pop()
			parent = sections.at(-1)
		}

		const container = parent ?? root
		const index = sectionCounts.get(container) ?? 0
		sectionCounts.set(container, index + 1)
		const num = index + 1
		const section: Section = {
			type: 'section',
			title,
			// Untitled sections fall back to their position, like paragraphs.
			...(slugStyle !== 'none' && {
				slug: title
					? `${parent?.slug ?? ''}/${slugify(title, slugStyle)}`
					: `${parent?.slug ?? ''}#${num}`,
			}),
			path: parent ? `${parent.path}.${num}` : `${num}`,
			depth,
			content: [],
		}

		container.content.push(section)
		sections.push(section)
	}

	function addParagraph(value: string, marks: InlineMark[]): void {
		const parent = sections.at(-1)
		const container = parent ?? root
		const num = container.content.length + 1
		const paragraph: Paragraph = {
			type: 'paragraph',
			...(slugStyle !== 'none' && { slug: `${parent?.slug ?? ''}#${num}` }),
			path: `${parent?.path ?? ''}_${num}`,
			value,
			marks,
		}

		container.content.push(paragraph)
	}

	function addCode(code: Omit<Code, 'path' | 'slug'>): void {
		const parent = sections.at(-1)
		const container = parent ?? root
		const num = container.content.length + 1

		container.content.push({
			...code,
			...(slugStyle !== 'none' && { slug: `${parent?.slug ?? ''}#${num}` }),
			path: `${parent?.path ?? ''}_${num}`,
		})
	}

	return { pushSection, addParagraph, addCode }
}
