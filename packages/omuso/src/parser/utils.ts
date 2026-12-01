import { slugify } from '../common/utils'
import type { InlineMark, Paragraph, Root, Section, SlugStyle } from './types'

export function createSectionBuilder(
	root: Root,
	slugStyle: SlugStyle = 'kebab',
) {
	const sections: Section[] = []
	const sectionCounts = new Map<Section | Root, number>()

	function getCurrentParent(): Section | Root {
		return sections.at(-1) ?? root
	}

	function pushSection(title: string, depth: number): void {
		while (sections.length > 0 && (sections.at(-1) as Section).depth >= depth) {
			sections.pop()
		}

		const parent = getCurrentParent()
		const index = sectionCounts.get(parent) ?? 0
		sectionCounts.set(parent, index + 1)
		const section: Section = {
			type: 'section',
			title,
			...(slugStyle !== 'none' && {
				slug: buildSlug(parent, title, index, slugStyle),
			}),
			path: buildPath(parent, index, '.'),
			depth,
			content: [],
		}

		parent.content.push(section)
		sections.push(section)
	}

	function addContent(value: string, marks: InlineMark[]): void {
		const parent = getCurrentParent()
		const index = parent.content.length
		const paragraph: Paragraph = {
			type: 'paragraph',
			...(slugStyle !== 'none' && { slug: buildSlug(parent, null, index) }),
			path: buildPath(parent, index, '_'),
			value,
			marks,
		}

		parent.content.push(paragraph)
	}

	return { pushSection, addContent }
}

function buildPath(
	parent: Section | Root,
	index: number,
	separator: string,
): string {
	const num = index + 1
	return parent.type === 'root'
		? separator === '.'
			? `${num}`
			: `${separator}${num}`
		: `${parent.path}${separator}${num}`
}

function buildSlug(
	parent: Section | Root,
	title: string | null,
	index: number,
	slugStyle?: Exclude<SlugStyle, 'none'>,
): string {
	const suffix = title ? `/${slugify(title, slugStyle)}` : `#${index + 1}`
	return parent.type === 'root' ? suffix : `${parent.slug}${suffix}`
}
