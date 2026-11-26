import {
	type BookContext,
	isPathWithin,
	type SectionFilter,
	type SectionReference,
} from 'omuso'

/**
 * The first section prev/next lists: within `maxNavigationDepth`, outside
 * `omitPaths` and kept by `filter`. It repeats the pager rule in `omuso`
 * (`scan` in `session.ts`), so keep them in sync.
 *
 * Meant to move to `omuso` as `session.firstSection`; then this file goes
 * and `useReaderSession` reads the field instead.
 */
export function getFirstSection(
	book: BookContext,
	language: string,
	filter?: SectionFilter,
): SectionReference | null {
	const { paths, references } = book.manifest(language)
	const maxDepth = book.maxNavigationDepth ?? Infinity

	for (const path of paths) {
		if (
			path.split('.').length <= maxDepth &&
			!book.omittedPaths.some((omitted) => isPathWithin(path, omitted)) &&
			(filter === undefined || filter(path, false))
		) {
			return references[path] ?? null
		}
	}
	return null
}
