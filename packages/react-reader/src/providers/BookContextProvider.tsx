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
import { createVisibility } from '../utils/visibility'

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

/**
 * An external router the reader delegates the URL to, instead of reading
 * and writing `window.history` itself.
 */
export interface ReaderRouter {
	/**
	 * The current URL. The reader follows it whenever it changes.
	 */
	location: Partial<Location>
	/**
	 * Called for every URL change the reader makes (navigation, redirects,
	 * language and search), with the full public URL, `basePath` included.
	 */
	navigate: (url: string, options: { replace: boolean }) => void
	/**
	 * Renders the reader's links. It receives `href`, like `next/link` or an
	 * `<a>`. Defaults to an `<a>` whose clicks go through `navigate`.
	 */
	Link?: React.ElementType
}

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
		 * Whether `filter` lets the reader open a section. Always `true`
		 * without a filter, even for `omitPaths`.
		 */
		isVisible: (path: string) => boolean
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
	router,
	basePath,
	filter,
	redirect,
	maxPageDepth = Infinity,
}: {
	children: React.ReactNode
	defaultLanguage?: string
	book: BookContext
	router?: ReaderRouter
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

	const externalLocation = router?.location
	const hasRouter = router !== undefined
	// Apps often pass the router as an object literal: read it through a
	// ref so the actions keep their identity across renders.
	const routerRef = React.useRef(router)
	routerRef.current = router

	/**
	 * The current public URL, from the router or the window.
	 */
	const getCurrentRoute = React.useCallback(
		(): RouteState =>
			routerRef.current
				? parseRoute(routerRef.current.location)
				: getWindowRoute(),
		[],
	)

	/**
	 * Every URL change goes through here: to the router when there is one,
	 * else to `window.history`.
	 */
	const writeUrl = React.useCallback(
		(url: string, { replace }: { replace: boolean }) => {
			const { pathname, search, hash } = getCurrentRoute()
			if (url === `${pathname}${search}${hash}`) return
			if (routerRef.current) {
				routerRef.current.navigate(url, { replace })
				return
			}
			if (typeof window === 'undefined') return
			if (replace) window.history.replaceState({}, '', url)
			else window.history.pushState({}, '', url)
		},
		[getCurrentRoute],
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
				false,
			),
	)
	const isVisible = React.useMemo(
		() => createVisibility(book, filter),
		[book, filter],
	)
	const resolveLocation = React.useMemo(
		() => createLocationResolver({ book, isVisible, redirect, maxPageDepth }),
		[book, isVisible, redirect, maxPageDepth],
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

	// The stored location applies after the first render, which ignores it
	// to match server-rendered markup. A layout effect runs before paint, so
	// without SSR the change isn't seen.
	// biome-ignore lint/correctness/useExhaustiveDependencies: on mount only
	React.useLayoutEffect(() => {
		setLocation(
			getInitialLocation(
				externalLocation,
				normalizedBasePath,
				defaultLanguage,
				availableLanguages,
				manifestMap,
			),
		)
	}, [])

	React.useEffect(() => {
		writeStoredLocation(location)
	}, [location])

	const externalPathname = externalLocation?.pathname
	const externalSearch = externalLocation?.search
	const externalHash = externalLocation?.hash
	const routeSyncInitializedRef = React.useRef(false)

	React.useEffect(() => {
		if (!hasRouter) return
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
		hasRouter,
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

		const resolvedManifest = manifestMap[location.language]
		if (!resolvedManifest) return
		const slug = slugForPath(location.path, resolvedManifest)
		if (slug === undefined) return

		const pathname = prependBasePath(slug, normalizedBasePath)
		const hash = hashForAnchor(location.path, location.anchor, resolvedManifest)
		writeUrl(`${pathname}${getCurrentRoute().search}${hash}`, {
			replace: true,
		})
	}, [
		getCurrentRoute,
		location,
		manifestMap,
		normalizedBasePath,
		requestedLocation,
		setLocation,
		writeUrl,
	])

	// With a router, the reader follows `router.location` instead.
	React.useEffect(() => {
		if (hasRouter || typeof window === 'undefined') return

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
	}, [hasRouter, normalizedBasePath, syncFromRoute, validatedLanguage])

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

			if (!route.search) {
				const currentQuery = getSearchQuery(getCurrentRoute())
				if (currentQuery) {
					route.search = `?query=${encodeURIComponent(currentQuery)}`
				}
			}

			syncFromRoute(route, validatedLanguage)

			const nextPathname = prependBasePath(route.pathname, normalizedBasePath)
			writeUrl(`${nextPathname}${route.search}${route.hash}`, { replace })
		},
		[
			getCurrentRoute,
			normalizedBasePath,
			syncFromRoute,
			toResolvedRoute,
			validatedLanguage,
			writeUrl,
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

	// The query lives in `?query`, replacing the history entry: each search
	// is not a step to go back to.
	const writeQuery = React.useCallback(
		(query: string | undefined) => {
			const { pathname, search, hash } = getCurrentRoute()
			const params = new URLSearchParams(search)
			if (query) params.set('query', query)
			else params.delete('query')
			const encoded = params.toString()
			const nextSearch = encoded ? `?${encoded}` : ''
			writeUrl(`${pathname}${nextSearch}${hash}`, { replace: true })
		},
		[getCurrentRoute, writeUrl],
	)

	const setQuery = React.useCallback(
		(value: string) => {
			setSearchQuery((previousValue) =>
				previousValue === value ? previousValue : value,
			)
			writeQuery(value)
		},
		[writeQuery],
	)

	const clearQuery = React.useCallback(() => {
		setSearchQuery((previousValue) =>
			previousValue === undefined ? previousValue : undefined,
		)
		writeQuery(undefined)
	}, [writeQuery])

	const setLanguage = React.useCallback(
		(newLanguage: string) => {
			setLocation({ ...location, language: newLanguage })

			// Keep the URL on the same section, using its slug in the new
			// language, so a reload does not resolve back to the old one.
			const newManifest = manifestMap[newLanguage]
			if (!newManifest) return
			const slug = slugForPath(location.path, newManifest)
			if (slug === undefined) return

			const nextPathname = prependBasePath(slug, normalizedBasePath)
			const hash = hashForAnchor(location.path, location.anchor, newManifest)
			writeUrl(`${nextPathname}${getCurrentRoute().search}${hash}`, {
				replace: true,
			})
		},
		[
			getCurrentRoute,
			location,
			manifestMap,
			normalizedBasePath,
			setLocation,
			writeUrl,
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
			isVisible,
			toc,
		}),
		[validatedLanguage, session, location.anchor, isVisible, toc],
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
