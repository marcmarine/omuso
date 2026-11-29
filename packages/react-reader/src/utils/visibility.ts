import { type BookContext, isPathWithin, type SectionFilter } from 'omuso'

/**
 * The access rule of `filter`, with `omitted` resolved from `omitPaths`.
 * Without a filter, every section is accessible, omitted ones included.
 */
export function createVisibility(
	book: BookContext,
	filter: SectionFilter | undefined,
): (path: string) => boolean {
	if (!filter) return () => true
	return (path) =>
		filter(
			path,
			book.omittedPaths.some((omitted) => isPathWithin(path, omitted)),
		)
}
