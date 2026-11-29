import type {
	BookContext,
	Manifest,
	Section,
	SectionFilter,
	Session,
} from 'omuso'
import React, { useMemo } from 'react'
import useReaderSession from '../hooks/useReaderSession'
import { resolveLanguage } from '../utils'
import {
	getInitialLocation,
	getInitialSearchQuery,
	isSameLocation,
	type ReaderLocation,
	resolveReaderLocation,
	writeStoredLocation,
} from '../utils/location'
import { createLocationResolver, type ReaderRedirect } from '../utils/redirect'
import {
	COVER_PATH,
	getSearchQuery,
	getWindowRoute,
	hashForAnchor,
	isAnchorWithin,
	normalizeBasePath,
	parseRoute,
	prependBasePath,
	type RouteState,
	slugForPath,
	stripBasePath,
} from '../utils/routes'
import { pruneTableOfContents } from '../utils/toc'

/**
 * Where to navigate: a section of the book or the cover. The reader turns
 * it into a URL with the section's slug.
 */
export type ReaderTarget =
	| {
			path: string
			/**
			 * The path of a subsection of `path` to scroll to. Ignored when it
			 * isn't one.
			 */
			anchor?: string
	  }
	| 'cover'

export type NavigateOptions = {
	/**
	 * Replaces the current history entry instead of adding one, so going
	 * back skips the section navigated from.
	 */
	replace?: boolean
}

/**
 * The reader's live state, the actions that change it and the reference
 * data that doesn't change while reading.
 */
export type ReaderValue = {
	state: {
		/**
		 * The active language of the book.
		 */
		language: string
		/**
		 * The current section, prev/next, breadcrumbs and search. The current
		 * section's content leaves out the sections the filter hides.
		 */
		session: Session
		/**
		 * The path of the subsection the reader was sent to within the
		 * current page, from the URL hash or `navigate`.
		 */
		anchor: string | undefined
		/**
		 * The table of contents of the active language, without the sections
		 * the filter hides.
		 */
		toc: Array<Section>
	}
	actions: {
		/**
		 * Navigates to a section or to the cover. Sections go through their
		 * slug when the book has one, so the URL stays in sync.
		 */
		navigate: (target: ReaderTarget, options?: NavigateOptions) => void
		setQuery: (query: string) => void
		clearQuery: () => void
		setLanguage: (language: string) => void
	}
	meta: {
		book: BookContext
		/**
		 * The manifest of the active language.
		 */
		manifest: Manifest
		languages: Array<string>
		basePath: string
		/**
		 * The deepest section level shown as a page. Deeper sections are
		 * rendered inline within their page.
		 */
		maxPageDepth: number
	}
}

export const ReaderValueContext = React.createContext<ReaderValue | undefined>(
	undefined,
)

type NavigateToUrl = (url: string, options?: NavigateOptions) => void

/**
 * Navigation by URL, for `Link`. Kept out of `useReader()`: the public API
 * navigates to sections, and URLs are an implementation detail.
 */
const NavigateToUrlContext = React.createContext<NavigateToUrl | undefined>(
	undefined,
)

export function useNavigateToUrl(): NavigateToUrl {
	const navigateToUrl = React.useContext(NavigateToUrlContext)
	if (!navigateToUrl) {
		throw new Error('useNavigateToUrl must be used within a reader Root')
	}
	return navigateToUrl
}

export function BookContextProvider({
	children,
	defaultLanguage,
	book,
	location: externalLocation,
	basePath,
	filter,
	redirect,
	maxPageDepth = Infinity,
}: {
	children: React.ReactNode
	defaultLanguage?: string
	book: BookContext
	location?: Partial<Location>
	basePath?: string
	filter?: SectionFilter
	redirect?: ReaderRedirect
	maxPageDepth?: number
}) {
	useDepthWarning(book, maxPageDepth)

	const manifests = React.useMemo(() => book.manifests, [book])
	const manifestMap = manifests as Record<string, Manifest>
	const availableLanguages = useMemo(() => Object.keys(manifests), [manifests])
	const normalizedBasePath = useMemo(
		() => normalizeBasePath(basePath),
		[basePath],
	)

	// The location as requested (URL, `navigate`), and the one the reader
	// shows after `redirect` and the default rules. Deriving it on render
	// means a redirected section is never shown, not even on the first
	// render, and it is reevaluated whenever `filter` or `redirect` change.
	const [requestedLocation, setLocationState] = React.useState<ReaderLocation>(
		() =>
			getInitialLocation(
				externalLocation,
				normalizedBasePath,
				defaultLanguage,
				availableLanguages,
				manifestMap,
			),
	)
	const resolveLocation = React.useMemo(
		() => createLocationResolver({ book, filter, redirect, maxPageDepth }),
		[book, filter, redirect, maxPageDepth],
	)
	const location = React.useMemo(
		() => resolveLocation(requestedLocation),
		[resolveLocation, requestedLocation],
	)
	const [searchQuery, setSearchQuery] = React.useState<string | undefined>(() =>
		getInitialSearchQuery(externalLocation, normalizedBasePath),
	)

	const setLocation = React.useCallback((nextLocation: ReaderLocation) => {
		setLocationState((previousLocation) =>
			isSameLocation(previousLocation, nextLocation)
				? previousLocation
				: nextLocation,
		)
	}, [])

	const validatedLanguage = useMemo(
		() =>
			resolveLanguage([location.language, defaultLanguage], availableLanguages),
		[location.language, availableLanguages, defaultLanguage],
	)

	const { manifest, session } = useReaderSession(
		book,
		location.path,
		searchQuery,
		validatedLanguage,
		filter,
	)

	/**
	 * The route of the location the reader shows for a route: the same
	 * route, or the one `redirect` and the default rules lead to.
	 */
	const toResolvedRoute = React.useCallback(
		(route: RouteState, preferredLanguage: string): RouteState => {
			const requested = resolveReaderLocation(
				route,
				preferredLanguage,
				availableLanguages,
				manifestMap,
			)
			if (!requested) return route
			const resolved = resolveLocation(requested)
			if (resolved === requested) return route

			const resolvedManifest = manifestMap[resolved.language] as Manifest
			return {
				...route,
				pathname:
					slugForPath(resolved.path, resolvedManifest) ?? route.pathname,
				hash: hashForAnchor(resolved.path, resolved.anchor, resolvedManifest),
			}
		},
		[availableLanguages, manifestMap, resolveLocation],
	)

	const syncFromRoute = React.useCallback(
		(route: RouteState, preferredLanguage: string) => {
			// The URL is the source of truth: a route without `?query` clears
			// the search.
			const nextQuery = getSearchQuery(route)
			setSearchQuery((previousQuery) =>
				previousQuery === nextQuery ? previousQuery : nextQuery,
			)

			const nextLocation = resolveReaderLocation(
				route,
				preferredLanguage,
				availableLanguages,
				manifestMap,
			)
			if (!nextLocation) {
				if (route.pathname && route.pathname !== '/') {
					console.warn(`Slug not found: ${route.pathname}`)
				}
				return
			}

			setLocation(nextLocation)
		},
		[availableLanguages, manifestMap, setLocation],
	)

	React.useEffect(() => {
		writeStoredLocation(location)
	}, [location])

	const externalPathname = externalLocation?.pathname
	const externalSearch = externalLocation?.search
	const externalHash = externalLocation?.hash
	const hasExternalLocation =
		externalPathname !== undefined || externalSearch !== undefined
	const routeSyncInitializedRef = React.useRef(false)

	React.useEffect(() => {
		if (!hasExternalLocation) return
		if (!routeSyncInitializedRef.current) {
			routeSyncInitializedRef.current = true
			return
		}

		const publicRoute = parseRoute({
			pathname: externalPathname,
			search: externalSearch,
			hash: externalHash,
		})
		const readerPathname = stripBasePath(
			publicRoute.pathname,
			normalizedBasePath,
		)
		if (readerPathname === undefined) return

		syncFromRoute(
			{ ...publicRoute, pathname: readerPathname },
			validatedLanguage,
		)
	}, [
		hasExternalLocation,
		externalPathname,
		externalSearch,
		externalHash,
		normalizedBasePath,
		syncFromRoute,
		validatedLanguage,
	])

	// When the reader shows another location than the requested one, keep
	// it as the state and bring the URL in line, replacing the history
	// entry: going back skips the section redirected from.
	React.useEffect(() => {
		if (location === requestedLocation) return
		setLocation(location)

		if (hasExternalLocation || typeof window === 'undefined') return
		const resolvedManifest = manifestMap[location.language]
		if (!resolvedManifest) return
		const slug = slugForPath(location.path, resolvedManifest)
		if (slug === undefined) return

		const pathname = prependBasePath(slug, normalizedBasePath)
		const hash = hashForAnchor(location.path, location.anchor, resolvedManifest)
		window.history.replaceState(
			{},
			'',
			`${pathname}${window.location.search}${hash}`,
		)
	}, [
		hasExternalLocation,
		location,
		manifestMap,
		normalizedBasePath,
		requestedLocation,
		setLocation,
	])

	React.useEffect(() => {
		if (typeof window === 'undefined') return

		const handlePopState = () => {
			const publicRoute = getWindowRoute()
			const readerPathname = stripBasePath(
				publicRoute.pathname,
				normalizedBasePath,
			)
			if (readerPathname === undefined) return

			syncFromRoute(
				{ ...publicRoute, pathname: readerPathname },
				validatedLanguage,
			)
		}

		window.addEventListener('popstate', handlePopState)
		return () => window.removeEventListener('popstate', handlePopState)
	}, [normalizedBasePath, syncFromRoute, validatedLanguage])

	const navigateToUrl = React.useCallback<NavigateToUrl>(
		(url, { replace = false } = {}) => {
			const parsedRoute = parseRoute(url)
			const strippedPathname = stripBasePath(
				parsedRoute.pathname,
				normalizedBasePath,
			)
			// Write the resolved URL directly, so the requested one, if
			// redirected, never becomes a history entry.
			const route = toResolvedRoute(
				{
					...parsedRoute,
					pathname: strippedPathname ?? parsedRoute.pathname,
				},
				validatedLanguage,
			)

			if (!route.search && typeof window !== 'undefined') {
				const currentQuery = getSearchQuery(getWindowRoute())
				if (currentQuery) {
					route.search = `?query=${encodeURIComponent(currentQuery)}`
				}
			}

			syncFromRoute(route, validatedLanguage)

			if (hasExternalLocation || typeof window === 'undefined') {
				return
			}

			const nextPathname = prependBasePath(route.pathname, normalizedBasePath)
			const nextUrl = `${nextPathname}${route.search}${route.hash}`
			const { pathname, search, hash } = window.location
			if (nextUrl === `${pathname}${search}${hash}`) return
			if (replace) window.history.replaceState({}, '', nextUrl)
			else window.history.pushState({}, '', nextUrl)
		},
		[
			hasExternalLocation,
			normalizedBasePath,
			syncFromRoute,
			toResolvedRoute,
			validatedLanguage,
		],
	)

	const navigate = React.useCallback<ReaderValue['actions']['navigate']>(
		(target, options) => {
			const path = target === 'cover' ? COVER_PATH : target.path
			const anchor =
				target !== 'cover' &&
				target.anchor &&
				isAnchorWithin(target.anchor, path)
					? target.anchor
					: undefined
			const slug = slugForPath(path, manifest)

			// Without slugs there is no URL to write: only the state changes.
			if (manifest.slugStyle === 'none') {
				setLocation({ language: validatedLanguage, path, anchor })
				return
			}
			if (slug === undefined) return

			navigateToUrl(`${slug}${hashForAnchor(path, anchor, manifest)}`, options)
		},
		[manifest, navigateToUrl, setLocation, validatedLanguage],
	)

	const setQuery = React.useCallback((value: string) => {
		setSearchQuery((previousValue) =>
			previousValue === value ? previousValue : value,
		)
	}, [])

	const clearQuery = React.useCallback(() => {
		setSearchQuery((previousValue) =>
			previousValue === undefined ? previousValue : undefined,
		)
	}, [])

	const setLanguage = React.useCallback(
		(newLanguage: string) => {
			setLocation({ ...location, language: newLanguage })

			if (hasExternalLocation || typeof window === 'undefined') return

			// Keep the URL on the same section, using its slug in the new
			// language, so a reload does not resolve back to the old one.
			const newManifest = manifestMap[newLanguage]
			if (!newManifest) return
			const slug = slugForPath(location.path, newManifest)
			if (slug === undefined) return

			const nextPathname = prependBasePath(slug, normalizedBasePath)
			const hash = hashForAnchor(location.path, location.anchor, newManifest)
			const nextUrl = `${nextPathname}${window.location.search}${hash}`
			const { pathname, search } = window.location
			if (nextUrl !== `${pathname}${search}${window.location.hash}`) {
				window.history.replaceState({}, '', nextUrl)
			}
		},
		[
			hasExternalLocation,
			location,
			manifestMap,
			normalizedBasePath,
			setLocation,
		],
	)

	const toc = React.useMemo(
		() => pruneTableOfContents(manifest.tableOfContents, filter),
		[manifest, filter],
	)

	const state = React.useMemo<ReaderValue['state']>(
		() => ({
			language: validatedLanguage,
			session,
			anchor: location.anchor,
			toc,
		}),
		[validatedLanguage, session, location.anchor, toc],
	)
	const actions = React.useMemo<ReaderValue['actions']>(
		() => ({ navigate, setQuery, clearQuery, setLanguage }),
		[navigate, setQuery, clearQuery, setLanguage],
	)
	const meta = React.useMemo<ReaderValue['meta']>(
		() => ({
			book,
			manifest,
			languages: availableLanguages,
			basePath: normalizedBasePath,
			maxPageDepth,
		}),
		[book, manifest, availableLanguages, normalizedBasePath, maxPageDepth],
	)
	const value = React.useMemo<ReaderValue>(
		() => ({ state, actions, meta }),
		[state, actions, meta],
	)

	return (
		<ReaderValueContext.Provider value={value}>
			<NavigateToUrlContext.Provider value={navigateToUrl}>
				{children}
			</NavigateToUrlContext.Provider>
		</ReaderValueContext.Provider>
	)
}

/**
 * Warns when prev/next can lead to sections without a page of their own.
 * They open at their ancestor's page, whose next section is that same
 * section again.
 */
function useDepthWarning(book: BookContext, maxPageDepth: number) {
	const navigationDepth = book.maxNavigationDepth ?? Infinity

	React.useEffect(() => {
		if (navigationDepth <= maxPageDepth) return
		console.warn(
			`maxNavigationDepth (${navigationDepth}) is deeper than the reader's maxPageDepth (${maxPageDepth}): prev/next will lead to sections without a page of their own, and can get stuck on their ancestor's page.`,
		)
	}, [navigationDepth, maxPageDepth])
}

/**
 * The reader's state, actions and reference data.
 */
export function useReader(): ReaderValue {
	const value = React.useContext(ReaderValueContext)
	if (!value) {
		throw new Error('useReader must be used within a reader Root')
	}
	return value
}

/**
 * The metadata of the book in the active language, with the rest of its
 * frontmatter in `extra`.
 */
export function useReaderMetadata(): Manifest['metadata'] {
	return useReader().meta.manifest.metadata
}
