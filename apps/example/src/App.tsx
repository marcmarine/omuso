import * as Reader from '@omuso/react-reader'
import { book } from './omuso.config'

import './index.css'

export function App() {
	return (
		<Reader.Root book={book} defaultLanguage="en" basePath="/reader">
			<Reader.Layout>
				<Reader.Header />
				<Reader.Sidebar side="left">
					<Reader.TableOfContents />
				</Reader.Sidebar>

				<Reader.Page>
					<Reader.Cover />
					<Reader.Content />
				</Reader.Page>

				<Reader.Sidebar side="right">
					<Reader.Search />
				</Reader.Sidebar>

				<Reader.Toolbar>
					<div className="om-toolbar__group">
						<Reader.TocToggle />
						<Reader.LanguageSelect />
					</div>
					<div className="om-toolbar__group">
						<Reader.ThemeToggle />
						<Reader.SearchToggle />
						<Reader.Navigation />
					</div>
				</Reader.Toolbar>
			</Reader.Layout>
		</Reader.Root>
	)
}

export default App
