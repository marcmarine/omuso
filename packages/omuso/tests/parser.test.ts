import { describe, expect, test } from 'bun:test'
import {
	type Code,
	type InlineMark,
	type Paragraph,
	parse,
	type Section,
} from '../src/index'

describe('parser', () => {
	test('parses simple markdown with section and emphasis', async () => {
		const markdown = await Bun.file('./tests/fixtures/simple.md').text()
		const result = parse(markdown)
		expect(result.type).toBe('root')
		expect(result.title).toBe('Hello World')
		expect(result.content.length).toBe(1)

		const topLevelSection = result.content[0] as Section
		const firstParagraph = topLevelSection.content[0] as Paragraph
		expect(firstParagraph.type).toBe('paragraph')
		expect(firstParagraph.value).toBe('This is a simple paragraph.')
		expect(firstParagraph.marks.length).toBe(0)

		const section = topLevelSection.content[1] as Section
		expect(section.type).toBe('section')
		expect(section.title).toBe('Section 1')
		expect(section.depth).toBe(2)
		expect(section.content.length).toBe(1)

		const sectionParagraph = section.content[0] as Paragraph
		expect(sectionParagraph.type).toBe('paragraph')
		expect(sectionParagraph.value).toBe('Another paragraph with italic text.')
		expect(sectionParagraph.marks.length).toBe(1)

		const emphasisMark = sectionParagraph.marks[0] as InlineMark
		expect(emphasisMark.type).toBe('emphasis')
		expect(emphasisMark.start).toBe(23)
		expect(emphasisMark.end).toBe(34)
	})

	test('splits frontmatter and parse metadata', async () => {
		const markdown = await Bun.file('./tests/fixtures/frontmatter.md').text()
		const root = parse(markdown)

		expect(root.type).toBe('root')
		expect(root.title).toBe('La Iliada')
		expect(root.author).toBe('Homer')
		expect(root.language).toBe('ca')
	})

	test('keeps unknown frontmatter keys in extra', () => {
		const root = parse(
			'---\ntitle: Libro\nauthor: Ana\nlanguage: es\ntranslator: Luis\ndate: 2020\nsubtitle: Un subtítulo\ncover: /cover.jpg\n---\n\nUno.',
		)

		expect(root.extra).toEqual({
			subtitle: 'Un subtítulo',
			cover: '/cover.jpg',
		})
		expect(root.title).toBe('Libro')
	})

	test('leaves extra out without unknown frontmatter keys', async () => {
		const markdown = await Bun.file('./tests/fixtures/frontmatter.md').text()

		expect('extra' in parse(markdown)).toBe(false)
		expect('extra' in parse('# Sin frontmatter\n\nUno.')).toBe(false)
		expect('extra' in parse('---\ntitle: Libro\ncover: ~\n---\n\nUno.')).toBe(
			false,
		)
	})

	test('treats null-like frontmatter values as missing', () => {
		const root = parse(
			'---\ntitle: Libro\nauthor: ~\ntranslator: null\ndate: NULL\n---\n\nUno.',
		)

		expect(root.title).toBe('Libro')
		expect(root.author).toBeUndefined()
		expect(root.translator).toBeUndefined()
		expect(root.date).toBeUndefined()
	})

	test('keeps the frontmatter title over level-1 headings', () => {
		const root = parse(
			'---\ntitle: Libro\n---\n\n# Cap 1\n\nUno.\n\n# Cap 2\n\nDos.',
		)

		expect(root.title).toBe('Libro')
	})

	test('uses the first level-1 heading as title when there is no frontmatter title', () => {
		const root = parse('# Cap 1\n\nUno.\n\n# Cap 2\n\nDos.')

		expect(root.title).toBe('Cap 1')
	})

	test('parses sections hierarchy', async () => {
		const markdown = await Bun.file('./tests/fixtures/frontmatter.md').text()
		const root = parse(markdown)

		expect(root.content.length).toBe(1)
		const section = root.content[0] as Section
		expect(section.type).toBe('section')

		expect(section.title).toBe('Section A')
		expect(section.content.length).toBe(3)

		const subsection = section.content.find((n) => n.type === 'section')
		expect(subsection).toBeDefined()
		if (subsection && subsection.type === 'section') {
			expect(subsection.title).toBe('Subsection A1')
			expect(subsection.depth).toBe(3)
			expect(subsection.content.length).toBe(2)
		}
	})

	test('parses paragraphs with emphasis markup (*)', async () => {
		const markdown = await Bun.file('./tests/fixtures/frontmatter.md').text()
		const root = parse(markdown)

		const section = root.content[0] as Section
		if (section.type === 'section') {
			const paragraph = section.content[0] as Paragraph
			expect(paragraph.type).toBe('paragraph')
			if (paragraph.type === 'paragraph') {
				expect(paragraph.value).toContain('Text in italics and more text.')
				expect(paragraph.marks.length).toBe(1)
				const mark = paragraph.marks[0] as InlineMark
				expect(mark.type).toBe('emphasis')
				expect(paragraph.value.slice(mark.start, mark.end)).toBe('italics')
			}
		}
	})

	test('parses paragraphs with emphasis markup (_)', async () => {
		const markdown = await Bun.file('./tests/fixtures/frontmatter.md').text()
		const root = parse(markdown)

		const section = root.content[0] as Section
		if (section.type === 'section') {
			const paragraph = section.content[1] as Paragraph
			expect(paragraph.type).toBe('paragraph')
			if (paragraph.type === 'paragraph') {
				expect(paragraph.value).toContain('Text in italics with underscore.')
				expect(paragraph.marks.length).toBe(1)
				const mark = paragraph.marks[0] as InlineMark
				expect(mark.type).toBe('emphasis')
				expect(paragraph.value.slice(mark.start, mark.end)).toBe('italics')
			}
		}
	})

	test('parses strong markup (** and __)', () => {
		const root = parse('A **bold** word and a __strong__ one.')

		const paragraph = root.content[0] as Paragraph
		expect(paragraph.value).toBe('A bold word and a strong one.')
		expect(paragraph.marks.length).toBe(2)

		const [first, second] = paragraph.marks as [InlineMark, InlineMark]
		expect(first.type).toBe('strong')
		expect(paragraph.value.slice(first.start, first.end)).toBe('bold')
		expect(second.type).toBe('strong')
		expect(paragraph.value.slice(second.start, second.end)).toBe('strong')
	})

	test('does not produce empty emphasis marks for strong text', () => {
		const root = parse('**Bold**')

		const paragraph = root.content[0] as Paragraph
		expect(paragraph.value).toBe('Bold')
		expect(paragraph.marks).toEqual([{ type: 'strong', start: 0, end: 4 }])
	})

	test('parses strong and emphasis in the same paragraph', () => {
		const root = parse('Mix of **strong** and *emphasis* and _more_.')

		const paragraph = root.content[0] as Paragraph
		expect(paragraph.value).toBe('Mix of strong and emphasis and more.')
		expect(
			paragraph.marks.map((m) => [
				m.type,
				paragraph.value.slice(m.start, m.end),
			]),
		).toEqual([
			['strong', 'strong'],
			['emphasis', 'emphasis'],
			['emphasis', 'more'],
		])
	})

	test('keeps unclosed strong delimiters as text', () => {
		const root = parse('Text with **unclosed strong')

		const paragraph = root.content[0] as Paragraph
		expect(paragraph.marks).toEqual([])
		expect(paragraph.value).toBe('Text with **unclosed strong')
	})

	test('handles unclosed marks gracefully', async () => {
		const markdown = await Bun.file('./tests/fixtures/frontmatter.md').text()
		const root = parse(markdown)

		const section = root.content[0] as Section
		if (section.type === 'section') {
			const subsection = section.content.find((n) => n.type === 'section')
			if (subsection && subsection.type === 'section') {
				const paragraph = subsection.content[1] as Paragraph
				expect(paragraph.type).toBe('paragraph')
				if (paragraph.type === 'paragraph') {
					expect(paragraph.marks.length).toBe(0)
					expect(paragraph.value).toContain('Text with *unclosed mark')
				}
			}
		}
	})

	test('parses deeply nested sections', async () => {
		const markdown = await Bun.file('./tests/fixtures/nested.md').text()
		const root = parse(markdown)

		expect(root.type).toBe('root')
		expect(root.content.length).toBe(3)

		const introParagraph = root.content[0] as Paragraph
		expect(introParagraph.type).toBe('paragraph')
		expect(introParagraph.value).toBe('Introduction paragraph.')
		expect(introParagraph.marks.length).toBe(0)
		expect(introParagraph.path).toBe('_1')

		const chapter1 = root.content[1] as Section
		expect(chapter1.type).toBe('section')
		expect(chapter1.title).toBe('Chapter 1')
		expect(chapter1.depth).toBe(2)
		expect(chapter1.content.length).toBe(3)
		expect(chapter1.path).toBe('1')

		const chapter1Intro = chapter1.content[0] as Paragraph
		expect(chapter1Intro.type).toBe('paragraph')
		expect(chapter1Intro.value).toBe('Introduction paragraph.')
		expect(chapter1Intro.path).toBe('1_1')

		const section1_1 = chapter1.content[1] as Section
		expect(section1_1.type).toBe('section')
		expect(section1_1.title).toBe('Section 1.1')
		expect(section1_1.depth).toBe(3)
		expect(section1_1.content.length).toBe(2)
		expect(section1_1.path).toBe('1.1')

		const subsection1_1_1 = section1_1.content[1] as Section
		expect(subsection1_1_1.type).toBe('section')
		expect(subsection1_1_1.title).toBe('Section 1.1.1')
		expect(subsection1_1_1.depth).toBe(4)
		expect(subsection1_1_1.content.length).toBe(1)
		expect(subsection1_1_1.path).toBe('1.1.1')

		const paragraph1_1_1 = subsection1_1_1.content[0] as Paragraph
		expect(paragraph1_1_1.path).toBe('1.1.1_1')

		const section1_2 = chapter1.content[2] as Section
		expect(section1_2.type).toBe('section')
		expect(section1_2.title).toBe('Section 1.2')
		expect(section1_2.depth).toBe(3)
		expect(section1_2.content.length).toBe(1)
		expect(section1_2.path).toBe('1.2')

		const chapter2 = root.content[2] as Section
		expect(chapter2.type).toBe('section')
		expect(chapter2.title).toBe('Chapter 2')
		expect(chapter2.depth).toBe(2)
		expect(chapter2.content.length).toBe(1)
		expect(chapter2.path).toBe('2')
	})

	test('generates correct slugs for sections and paragraphs', async () => {
		const markdown = await Bun.file('./tests/fixtures/nested.md').text()
		const root = parse(markdown)

		const introParagraph = root.content[0] as Paragraph
		expect(introParagraph.slug).toBe('#1')

		const chapter1 = root.content[1] as Section
		expect(chapter1.slug).toBe('/chapter-1')

		const chapter1Intro = chapter1.content[0] as Paragraph
		expect(chapter1Intro.slug).toBe('/chapter-1#1')

		const section1_1 = chapter1.content[1] as Section
		expect(section1_1.slug).toBe('/chapter-1/section-1-1')

		const subsection1_1_1 = section1_1.content[1] as Section
		expect(subsection1_1_1.slug).toBe('/chapter-1/section-1-1/section-1-1-1')

		const paragraph1_1_1 = subsection1_1_1.content[0] as Paragraph
		expect(paragraph1_1_1.slug).toBe('/chapter-1/section-1-1/section-1-1-1#1')

		const section1_2 = chapter1.content[2] as Section
		expect(section1_2.slug).toBe('/chapter-1/section-1-2')

		const chapter2 = root.content[2] as Section
		expect(chapter2.slug).toBe('/chapter-2')
	})

	test('omits slugs when slugStyle is none', async () => {
		const markdown = await Bun.file('./tests/fixtures/nested.md').text()
		const root = parse(markdown, { slugStyle: 'none' })

		const introParagraph = root.content[0] as Paragraph
		expect('slug' in introParagraph).toBe(false)

		const chapter1 = root.content[1] as Section
		expect('slug' in chapter1).toBe(false)
		expect(chapter1.path).toBe('1')

		const section1_1 = chapter1.content[1] as Section
		const subsection1_1_1 = section1_1.content[1] as Section
		expect('slug' in subsection1_1_1).toBe(false)
		expect(subsection1_1_1.path).toBe('1.1.1')
	})

	test('generates wiki-style slugs when slugStyle is wiki', async () => {
		const markdown = await Bun.file('./tests/fixtures/nested.md').text()
		const root = parse(markdown, { slugStyle: 'wiki' })

		const chapter1 = root.content[1] as Section
		expect(chapter1.slug).toBe('/Chapter_1')

		const chapter1Intro = chapter1.content[0] as Paragraph
		expect(chapter1Intro.slug).toBe('/Chapter_1#1')

		const section1_1 = chapter1.content[1] as Section
		const subsection1_1_1 = section1_1.content[1] as Section
		expect(subsection1_1_1.slug).toBe('/Chapter_1/Section_1_1/Section_1_1_1')
	})

	test('keeps a single line break inside a paragraph', () => {
		const root = parse('First line.\nSecond line.')

		expect(root.content.length).toBe(1)
		const paragraph = root.content[0] as Paragraph
		expect(paragraph.type).toBe('paragraph')
		expect(paragraph.value).toBe('First line.\nSecond line.')
		expect(paragraph.path).toBe('_1')
		expect(paragraph.slug).toBe('#1')
		expect(paragraph.marks).toEqual([])
	})

	test('splits paragraphs on two consecutive line breaks', () => {
		const root = parse('a\n\nb')

		expect(root.content.length).toBe(2)
		expect((root.content[0] as Paragraph).value).toBe('a')
		expect((root.content[1] as Paragraph).value).toBe('b')
	})

	test('does not create empty paragraphs from extra line breaks', () => {
		const root = parse('a\n\n\nb')

		expect(root.content.length).toBe(2)
		expect((root.content[0] as Paragraph).value).toBe('a')
		expect((root.content[1] as Paragraph).value).toBe('b')
	})

	test('splits paragraphs on four consecutive line breaks', () => {
		const root = parse('a\n\n\n\nb')

		expect(root.content.length).toBe(2)
	})

	test('parses multiple multi-line paragraphs', () => {
		const root = parse(
			`First line.\nSecond line.\n\nThird paragraph.\nFourth line.`,
		)

		expect(root.content.length).toBe(2)
		expect((root.content[0] as Paragraph).value).toBe(
			'First line.\nSecond line.',
		)
		expect((root.content[1] as Paragraph).value).toBe(
			'Third paragraph.\nFourth line.',
		)
	})

	test('headings interrupt paragraphs without a blank line', () => {
		const root = parse('Intro text.\n## Heading\nMore text.')

		expect(root.content.length).toBe(2)
		expect((root.content[0] as Paragraph).value).toBe('Intro text.')

		const section = root.content[1] as Section
		expect(section.type).toBe('section')
		expect(section.title).toBe('Heading')
		expect((section.content[0] as Paragraph).value).toBe('More text.')
	})

	test('does not treat # without a following space as a heading', () => {
		const root = parse('#hashtag\n#1 en ventas')

		expect(root.content.length).toBe(1)
		const paragraph = root.content[0] as Paragraph
		expect(paragraph.type).toBe('paragraph')
		expect(paragraph.value).toBe('#hashtag\n#1 en ventas')
		expect(root.title).toBeUndefined()
	})

	test('does not treat more than six # as a heading', () => {
		const root = parse('####### Not a heading')

		expect(root.content.length).toBe(1)
		const paragraph = root.content[0] as Paragraph
		expect(paragraph.type).toBe('paragraph')
		expect(paragraph.value).toBe('####### Not a heading')
	})

	test('#hashtag lines do not interrupt a paragraph', () => {
		const root = parse('Intro text.\n#hashtag')

		expect(root.content.length).toBe(1)
		expect((root.content[0] as Paragraph).value).toBe('Intro text.\n#hashtag')
	})

	test('parses headings of depth 6 and empty headings', () => {
		const root = parse('###### Deep\n\n#')

		const deep = root.content[0] as Section
		expect(deep.type).toBe('section')
		expect(deep.depth).toBe(6)
		expect(deep.title).toBe('Deep')

		const empty = root.content[1] as Section
		expect(empty.type).toBe('section')
		expect(empty.depth).toBe(1)
		expect(empty.title).toBe('')
	})

	test('parses frontmatter and content with CRLF line endings', () => {
		const root = parse(
			'---\r\ntitle: My Book\r\nauthor: Jane\r\n---\r\n\r\n## Chapter\r\n\r\nFirst line.\r\nSecond line.\r\n\r\nNext.',
		)

		expect(root.title).toBe('My Book')
		expect(root.author).toBe('Jane')
		expect(root.content.length).toBe(1)

		const section = root.content[0] as Section
		expect(section.title).toBe('Chapter')
		expect(section.content.length).toBe(2)
		expect((section.content[0] as Paragraph).value).toBe(
			'First line.\nSecond line.',
		)
		expect((section.content[1] as Paragraph).value).toBe('Next.')
	})

	test('keeps inline marks across a multi-line paragraph', () => {
		const root = parse('Text with *emphasis*\ncontinues here.')

		expect(root.content.length).toBe(1)
		const paragraph = root.content[0] as Paragraph
		expect(paragraph.value).toBe('Text with emphasis\ncontinues here.')
		expect(paragraph.marks.length).toBe(1)
		const mark = paragraph.marks[0] as InlineMark
		expect(paragraph.value.slice(mark.start, mark.end)).toBe('emphasis')
	})

	test('parses fenced code blocks with language and meta', () => {
		const root = parse('```js preview=sun size=2\nconst a = 1\n```')

		expect(root.content).toEqual([
			{
				type: 'code',
				value: 'const a = 1',
				language: 'js',
				meta: 'preview=sun size=2',
				path: '_1',
				slug: '#1',
			},
		])
	})

	test('keeps the content of code blocks as written', () => {
		const code = '# install\n\n\nls *.ts *.js\n  __init__  '
		const root = parse(`## Guide\n\n~~~bash\n${code}\n~~~\n\nAfter`)

		expect(root.content.length).toBe(1)
		const section = root.content[0] as Section
		expect(section.content.length).toBe(2)
		expect((section.content[0] as Code).value).toBe(code)
		expect(section.content[1]).toMatchObject({
			type: 'paragraph',
			value: 'After',
			path: '1_2',
			slug: '/guide#2',
		})
	})

	test('closes code blocks only with a matching fence', () => {
		const root = parse('````md\n```js\n~~~~\n```\n```` js\n`````\nAfter')

		expect(root.content.length).toBe(2)
		expect((root.content[0] as Code).value).toBe('```js\n~~~~\n```\n```` js')
	})

	test('runs unclosed code blocks to the end of the document', () => {
		const root = parse('```\ncode\n\n## Not a section\n')

		expect(root.content.length).toBe(1)
		expect((root.content[0] as Code).value).toBe('code\n\n## Not a section')
	})

	const parseParagraph = (markdown: string) => {
		const { value, marks } = parse(markdown).content[0] as Paragraph
		return { value, marks }
	}

	test('parses inline code without reading marks inside it', () => {
		expect(parseParagraph('Use `a*b*c` or `` `x` ``')).toEqual({
			value: 'Use a*b*c or `x`',
			marks: [
				{ type: 'code', start: 4, end: 9 },
				{ type: 'code', start: 13, end: 16 },
			],
		})
	})

	test('parses links with their href', () => {
		expect(
			parseParagraph('_See_ [docs](https://x.com/a_b_(c) "Title") ![i](a_b_c)'),
		).toEqual({
			value: 'See docs ![i](a_b_c)',
			marks: [
				{ type: 'emphasis', start: 0, end: 3 },
				{ type: 'link', href: 'https://x.com/a_b_(c)', start: 4, end: 8 },
			],
		})
	})

	test('nests marks around links and code, outer first', () => {
		expect(parseParagraph('**See [`a**b`](/x)** *b*')).toEqual({
			value: 'See a**b b',
			marks: [
				{ type: 'strong', start: 0, end: 8 },
				{ type: 'link', href: '/x', start: 4, end: 8 },
				{ type: 'code', start: 4, end: 8 },
				{ type: 'emphasis', start: 9, end: 10 },
			],
		})
	})

	test('unclosed delimiters do not hide later marks', () => {
		expect(parseParagraph('snake_case, [x], ``y` and **bold**')).toEqual({
			value: 'snake_case, [x], ``y` and bold',
			marks: [{ type: 'strong', start: 26, end: 30 }],
		})
	})
})
