// The pieces, meant for `import * as Reader from '@omuso/react-reader'`.
// Pure helpers live in `@omuso/react-reader/utils`.
export type { BookContext, SectionFilter } from 'omuso'
export { Link } from './components/Link'
export type {
	CodeProps,
	ContentComponents,
	HeadingProps,
	ParagraphProps,
	SectionIndexProps,
} from './content/ContentComponents'
export { HeadingElement as Heading } from './content/HeadingElement'
export { ParagraphElement as Paragraph } from './content/ParagraphElement'
export { useSection } from './hooks/useSection'
export { useShortcut } from './hooks/useShortcut'
export { type Siblings, useSiblings } from './hooks/useSiblings'
export {
	type NavigateOptions,
	type ReaderRouter,
	type ReaderTarget,
	type ReaderValue,
	useReader,
	useReaderMetadata,
} from './providers/BookContextProvider'
export { type ReaderI18n, useReaderI18n } from './providers/I18nProvider'
export {
	type PanelState,
	type Panels as ReaderPanels,
	useReaderPanels,
} from './providers/LayoutProvider'
export {
	type ThemeState as ReaderTheme,
	useReaderTheme,
} from './providers/ThemeProvider'
export { default as Content } from './reader/Content'
export {
	CoverAuthor,
	CoverDate,
	CoverTitle,
	CoverTranslator,
	default as Cover,
} from './reader/Cover'
export { default as Header, HeaderAuthor, HeaderTitle } from './reader/Header'
export { default as LanguageSelect } from './reader/LanguageSelect'
export { default as Layout } from './reader/Layout'
export { default as Navigation } from './reader/Navigation'
export { default as Page } from './reader/Page'
// `Reader` is `Root` under the name that reads best without pieces inside:
// `<Reader book={book} />` renders the complete reader.
export {
	default as Reader,
	default as Root,
	type ReaderRootProps,
} from './reader/Root'
export { default as Search } from './reader/Search'
export { default as SearchToggle } from './reader/SearchToggle'
export { default as Sidebar } from './reader/Sidebar'
export { default as TableOfContents } from './reader/TableOfContents'
export { default as ThemeToggle } from './reader/ThemeToggle'
export { default as TocToggle } from './reader/TocToggle'
export { default as Toolbar } from './reader/Toolbar'
export type { ReaderRedirect } from './utils/redirect'
