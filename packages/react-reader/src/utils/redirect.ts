import {
	type BookContext,
	isPathWithin,
	type Section,
	type SectionFilter,
} from 'omuso'
import type { ReaderTarget } from '../providers/BookContextProvider'
import { sectionLevel } from '.'
import { isSameLocation, type ReaderLocation, toPageLocation } from './location'
import { COVER_PATH, isAnchorWithin } from './routes'

/**
 * Decides where the reader goes instead of a section: a `ReaderTarget`,
 * `null` for the next visible section, or `undefined` to apply the default
 * rules (hidden sections go to the next visible one, and sections deeper
 * than `maxPageDepth` to their page's anchor).
 */
export type ReaderRedirect = (
	section: Section,
	info: {
		/**
		 * Whether `filter` lets the reader access the section.
		 */
		visible: boolean
	},
) => ReaderTarget | null | undefined

const MAX_REDIRECTS = 5

/**
 * Returns a function that resolves a location to the one the reader shows,
 * following `redirect` and the default rules until the location is stable.
 * It returns the same object when nothing changes, and also when the
 * redirects don't settle: the requested location is the only one known to
 * be stable, so the reader doesn't keep resolving.
 */
export function createLocationResolver({
	book,
	filter,
	redirect,
	maxPageDepth,
}: {
	book: BookContext
	filter?: SectionFilter
	redirect?: ReaderRedirect
	maxPageDepth: number
}): (location: ReaderLocation) => ReaderLocation {
	const isVisible = (path: string) =>
		!filter ||
		filter(
			path,
			book.omittedPaths.some((omitted) => isPathWithin(path, omitted)),
		)

	// The next page the reader can access in document order, else the
	// previous one, else the cover.
	const nextVisible = (location: ReaderLocation): ReaderLocation => {
		const { paths, references } = book.manifest(location.language)
		const pages = paths.filter(
			(path) => references[path] && sectionLevel(path) <= maxPageDepth,
		)
		const index = paths.indexOf(location.path)
		const page =
			pages.find((path) => paths.indexOf(path) > index && isVisible(path)) ??
			pages.findLast(
				(path) => paths.indexOf(path) < index && isVisible(path),
			) ??
			COVER_PATH
		return { language: location.language, path: page }
	}

	const toLocation = (
		target: ReaderTarget,
		language: string,
	): ReaderLocation => {
		if (target === 'cover') return { language, path: COVER_PATH }
		const { path, anchor } = target
		return anchor && isAnchorWithin(anchor, path)
			? { language, path, anchor }
			: { language, path }
	}

	const step = (location: ReaderLocation): ReaderLocation => {
		if (location.path === COVER_PATH) return location

		const visible = isVisible(location.path)
		if (redirect) {
			const section = book.session(
				location.path,
				'',
				location.language,
			).currentSection
			const target = section ? redirect(section, { visible }) : undefined
			if (target === null) return nextVisible(location)
			if (target !== undefined) return toLocation(target, location.language)
		}

		if (!visible) return nextVisible(location)
		return toPageLocation(location, maxPageDepth)
	}

	return (location) => {
		let current = location
		for (let count = 0; count < MAX_REDIRECTS; count++) {
			const next = step(current)
			if (isSameLocation(next, current)) return current
			current = next
		}
		console.warn(
			`Redirects from "${location.path}" did not settle after ${MAX_REDIRECTS} steps, so the reader stays there. Check that redirect and filter don't send sections to each other.`,
		)
		return location
	}
}
