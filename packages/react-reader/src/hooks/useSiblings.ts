import type { SectionReference } from 'omuso'
import React from 'react'
import { useReader } from '../providers/BookContextProvider'

export type Siblings = {
	/**
	 * The visible sections that share the section's parent, in document
	 * order, the section included.
	 */
	siblings: Array<SectionReference>
	/**
	 * The section's position in `siblings`, or `-1` when it isn't visible.
	 */
	index: number
	prev: SectionReference | null
	next: SectionReference | null
}

const parentOf = (path: string) => path.split('.').slice(0, -1).join('.')

/**
 * The visible sections next to a section, for a pager of its own (e.g.
 * between the quotes of a chapter). Unlike the reader's prev/next, it
 * doesn't leave the parent or follow `maxNavigationDepth`.
 */
export function useSiblings(path: string): Siblings {
	const {
		state: { isVisible },
		meta: { manifest },
	} = useReader()

	return React.useMemo(() => {
		const parent = parentOf(path)
		const siblings = manifest.paths
			.filter((candidate) => parentOf(candidate) === parent)
			.filter((candidate) => isVisible(candidate))
			.map((candidate) => manifest.references[candidate])
			.filter((reference) => reference !== undefined)
		const index = siblings.findIndex((sibling) => sibling.path === path)

		return {
			siblings,
			index,
			prev: index > 0 ? (siblings[index - 1] ?? null) : null,
			next: index >= 0 ? (siblings[index + 1] ?? null) : null,
		}
	}, [manifest, path, isVisible])
}
