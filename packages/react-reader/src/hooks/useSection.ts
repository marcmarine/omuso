import type { Section } from 'omuso'
import React from 'react'
import { useReader } from '../providers/BookContextProvider'
import { filterContent } from '../utils/content'

/**
 * A section of the book in the active language, by its path, with its
 * content filtered like the current page's. Returns it even when the
 * filter hides it (check with `state.isVisible`), and `null` when the path
 * isn't a section.
 */
export function useSection(path: string): Section | null {
	const {
		state: { language, isVisible },
		meta: { book },
	} = useReader()

	return React.useMemo(() => {
		const section = book.session(path, '', language).currentSection
		if (!section) return null
		return { ...section, content: filterContent(section.content, isVisible) }
	}, [book, path, language, isVisible])
}
