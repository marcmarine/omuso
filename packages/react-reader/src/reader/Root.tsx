import type { BookContext, SectionFilter } from 'omuso'
import { createContext, useContext, useEffect } from 'react'
import {
	BookContextProvider,
	type ReaderRouter,
} from '../providers/BookContextProvider'
import { I18nProvider } from '../providers/I18nProvider'
import { LayoutProvider } from '../providers/LayoutProvider'
import { RoutingProvider } from '../providers/RoutingProvider'
import { ThemeProvider } from '../providers/ThemeProvider'
import type { ReaderRedirect } from '../utils/redirect'
import Layout from './Layout'

export interface ReaderRootProps {
	/**
	 * The `BookContext` backing this reader, created via
	 * `createContext({...})` from the `omuso` package.
	 */
	book: BookContext
	/**
	 * The book's language when the URL or the stored location don't give one.
	 * Defaults to the first language of `book`.
	 */
	defaultLanguage?: string
	/**
	 * The language of the interface labels, independent of the book's: it
	 * doesn't follow the language menu. Defaults to `defaultLanguage`.
	 */
	locale?: string
	/**
	 * The URL prefix the reader is mounted under.
	 */
	basePath?: string
	/**
	 * Hands the URL to an external router (e.g. Next or react-router):
	 * the reader follows `router.location` and writes every URL change
	 * through `router.navigate`. Without it, the reader uses
	 * `window.history`.
	 */
	router?: ReaderRouter
	/**
	 * The deepest section level shown as a page, counted in path levels
	 * (`'1'` → 1, `'1.2'` → 2) like `maxNavigationDepth` in `omuso`. Deeper
	 * sections are rendered inline within their page. Keep the context's
	 * `maxNavigationDepth` at or below it, or prev/next lead to sections
	 * already shown inline.
	 */
	maxPageDepth?: number
	/**
	 * Decides at runtime which sections the reader shows (see `SectionFilter`
	 * in `omuso`). The table of contents and prev/next keep leaving out the
	 * context's `omitPaths` and also leave out what it hides; search uses
	 * only the filter. It decides on each section, except in the table of
	 * contents, where hiding a section hides its branch. Memoize it (e.g.
	 * with `useCallback`), or the reader recomputes on every render.
	 */
	filter?: SectionFilter
	/**
	 * Sends the reader elsewhere when it would open a section: called with
	 * the section as requested, before the default rules. Return a target,
	 * `null` for the next visible section, or `undefined` to let the default
	 * rules apply: sections `filter` hides go to the next visible one, and
	 * sections deeper than `maxPageDepth` to their page, at their anchor.
	 * Redirects replace the history entry, and are reevaluated when the
	 * location, `filter` or `redirect` change. Memoize it, like `filter`.
	 */
	redirect?: ReaderRedirect
	/**
	 * The pieces to render. Without them, the complete reader.
	 */
	children?: React.ReactNode
}

const RootContext = createContext(false)

/**
 * Holds the reader's state and renders no DOM of its own: the pieces inside
 * it, and any other component, read the state through the hooks.
 */
export default function Root({
	book,
	defaultLanguage,
	locale,
	router,
	basePath,
	maxPageDepth,
	filter,
	redirect,
	children,
}: ReaderRootProps) {
	const isNested = useContext(RootContext)
	const language = defaultLanguage ?? book.languages[0]

	useEffect(() => {
		if (!isNested) return
		console.warn(
			'A reader Root is rendered inside another one. Each Root keeps its own state and URL sync, so the inner one ignores the outer one: compose the pieces inside a single Root instead.',
		)
	}, [isNested])

	return (
		<RootContext.Provider value={true}>
			<I18nProvider locale={locale ?? language}>
				<BookContextProvider
					defaultLanguage={language}
					book={book}
					router={router}
					basePath={basePath}
					filter={filter}
					redirect={redirect}
					maxPageDepth={maxPageDepth}
				>
					<RoutingProvider linkComponent={router?.Link}>
						<LayoutProvider>
							<ThemeProvider>{children ?? <Layout />}</ThemeProvider>
						</LayoutProvider>
					</RoutingProvider>
				</BookContextProvider>
			</I18nProvider>
		</RootContext.Provider>
	)
}
