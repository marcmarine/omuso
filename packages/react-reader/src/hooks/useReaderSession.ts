import type { BookContext, Manifest, SectionFilter, Session } from 'omuso'
import React from 'react'
import { filterContent } from '../utils/content'
import { COVER_PATH } from '../utils/routes'
import { getFirstSection } from '../utils/sections'
import { createVisibility } from '../utils/visibility'

/**
 * Builds the manifest and session for the current location. Search and
 * navigation are memoized apart, so moving between sections does not
 * repeat the search. On the cover, `nextSection` is the first section
 * prev/next lists. The current section's content leaves out the sections
 * `filter` hides.
 */
function useReaderSession(
	context: BookContext,
	path: string,
	query: string | undefined,
	language: string,
	filter?: SectionFilter,
): { manifest: Manifest; session: Session } {
	const manifest = React.useMemo(
		() => context.manifest(language) as Manifest,
		[context, language],
	)
	const searchState = React.useMemo(
		() => context.search(query || '', language, { filter }),
		[context, query, language, filter],
	)
	const navigation = React.useMemo(() => {
		const session = context.session(path, '', language, { filter })
		if (path === COVER_PATH) {
			return {
				...session,
				nextSection: getFirstSection(context, language, filter),
			}
		}
		const { currentSection } = session
		if (!filter || !currentSection) return session
		return {
			...session,
			currentSection: {
				...currentSection,
				content: filterContent(
					currentSection.content,
					createVisibility(context, filter),
				),
			},
		}
	}, [context, path, language, filter])
	const session = React.useMemo<Session>(
		() => ({ ...navigation, search: searchState }),
		[navigation, searchState],
	)

	return { manifest, session }
}

export default useReaderSession
