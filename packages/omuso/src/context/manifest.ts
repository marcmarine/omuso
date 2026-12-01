import type { Root, SlugStyle } from '../parser/types'
import { buildSectionIndex, buildTableOfContents } from './navigation'
import type { Manifest } from './types'

export const buildManifest = (
	data: Root,
	omittedPaths: Array<string> = [],
	slugStyle: SlugStyle = 'kebab',
): Manifest => ({
	...buildSectionIndex(data.content),
	slugStyle,
	tableOfContents: buildTableOfContents(data.content, omittedPaths),
	metadata: {
		title: data.title ?? '',
		author: data.author ?? '',
		language: data.language ?? '',
		translator: data.translator ?? '',
		date: data.date ?? '',
		extra: data.extra ?? {},
	},
})
