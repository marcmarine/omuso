# Changelog

## [0.6.0](https://github.com/marcmarine/omuso/compare/react-reader-v0.5.0...react-reader-v0.6.0) (2026-12-01)


### ⚠ BREAKING CHANGES

* Remove contentComponent and old reader aliases

### Features

* Add filter prop to Root ([91c64ba](https://github.com/marcmarine/omuso/commit/91c64ba06ca5e8be089b91674c4091cc522114bd))
* Add router prop to Root ([d29aa89](https://github.com/marcmarine/omuso/commit/d29aa89ce72a7c83c5ab43fb81ba66e9a15e5cfd))
* Add useSection and useSiblings hooks ([922883a](https://github.com/marcmarine/omuso/commit/922883a4470e5985d474961fe698dff7e6ab1589))
* Export pieces as named modules ([17282dc](https://github.com/marcmarine/omuso/commit/17282dcbc93ee1de9671708ec9d5017f8c288abc))
* Hide filtered sections from page content ([0f30373](https://github.com/marcmarine/omuso/commit/0f30373ad0108a6e10675c98fb6b8272b4b774ab))
* Link table of contents entries to anchors ([435ee87](https://github.com/marcmarine/omuso/commit/435ee87a43f6dc62086cf5ff1c34adae39d23107))
* Navigate to section targets ([bd47cc6](https://github.com/marcmarine/omuso/commit/bd47cc6d5167bef7f00d47c0201c7acdba4c23e2))
* Open deep sections at ancestor anchor ([21f582a](https://github.com/marcmarine/omuso/commit/21f582a8f968feadf4e22fc00d969e655e95279b))
* Redirect hidden and deep sections ([c95cd05](https://github.com/marcmarine/omuso/commit/c95cd05a54cf1713b07ebbe3e976b856cbe9a69e))
* Support anchors in reader routes ([b3bcf6f](https://github.com/marcmarine/omuso/commit/b3bcf6fd063d533818ef580022b67d67c88d65d4))


### Bug Fixes

* Build reader with production JSX runtime ([c7e1d59](https://github.com/marcmarine/omuso/commit/c7e1d5967a991e5d2b67ad937556520206906512))
* Match server-rendered markup on hydration ([fda67bd](https://github.com/marcmarine/omuso/commit/fda67bd8a0bf6f31f06698f7cea4ca8271fc6efa))
* Nest reader styles in components layer ([8cd01cc](https://github.com/marcmarine/omuso/commit/8cd01cc22354f9b0b9934722d8cf660ffd2ae43f))
* Start reading at first visible section ([ef84ec1](https://github.com/marcmarine/omuso/commit/ef84ec1f30d4cdaaf5730f62ece374bd8490ad86))


### Code Refactoring

* Remove contentComponent and old reader aliases ([1d544fe](https://github.com/marcmarine/omuso/commit/1d544fe3d8ad4922c743a7667f5571a07b65d260))

## [0.6.0](https://github.com/marcmarine/omuso/compare/react-reader-v0.5.0...react-reader-v0.6.0) (2026-12-01)


### ⚠ BREAKING CHANGES

* Remove contentComponent and old reader aliases

### Features

* Add filter prop to Root ([91c64ba](https://github.com/marcmarine/omuso/commit/91c64ba06ca5e8be089b91674c4091cc522114bd))
* Add router prop to Root ([d29aa89](https://github.com/marcmarine/omuso/commit/d29aa89ce72a7c83c5ab43fb81ba66e9a15e5cfd))
* Add useSection and useSiblings hooks ([922883a](https://github.com/marcmarine/omuso/commit/922883a4470e5985d474961fe698dff7e6ab1589))
* Export pieces as named modules ([17282dc](https://github.com/marcmarine/omuso/commit/17282dcbc93ee1de9671708ec9d5017f8c288abc))
* Hide filtered sections from page content ([0f30373](https://github.com/marcmarine/omuso/commit/0f30373ad0108a6e10675c98fb6b8272b4b774ab))
* Link table of contents entries to anchors ([435ee87](https://github.com/marcmarine/omuso/commit/435ee87a43f6dc62086cf5ff1c34adae39d23107))
* Navigate to section targets ([bd47cc6](https://github.com/marcmarine/omuso/commit/bd47cc6d5167bef7f00d47c0201c7acdba4c23e2))
* Open deep sections at ancestor anchor ([21f582a](https://github.com/marcmarine/omuso/commit/21f582a8f968feadf4e22fc00d969e655e95279b))
* Redirect hidden and deep sections ([c95cd05](https://github.com/marcmarine/omuso/commit/c95cd05a54cf1713b07ebbe3e976b856cbe9a69e))
* Support anchors in reader routes ([b3bcf6f](https://github.com/marcmarine/omuso/commit/b3bcf6fd063d533818ef580022b67d67c88d65d4))


### Bug Fixes

* Build reader with production JSX runtime ([c7e1d59](https://github.com/marcmarine/omuso/commit/c7e1d5967a991e5d2b67ad937556520206906512))
* Match server-rendered markup on hydration ([fda67bd](https://github.com/marcmarine/omuso/commit/fda67bd8a0bf6f31f06698f7cea4ca8271fc6efa))
* Nest reader styles in components layer ([8cd01cc](https://github.com/marcmarine/omuso/commit/8cd01cc22354f9b0b9934722d8cf660ffd2ae43f))
* Start reading at first visible section ([ef84ec1](https://github.com/marcmarine/omuso/commit/ef84ec1f30d4cdaaf5730f62ece374bd8490ad86))


### Code Refactoring

* Remove contentComponent and old reader aliases ([1d544fe](https://github.com/marcmarine/omuso/commit/1d544fe3d8ad4922c743a7667f5571a07b65d260))

## [0.5.0](https://github.com/marcmarine/omuso/compare/react-reader-v0.4.2...react-reader-v0.5.0) (2026-11-21)


### Features

* Add components map to Content ([e3c762c](https://github.com/marcmarine/omuso/commit/e3c762cc65b1f055500c5ed41af09cd9a42bdcfa))
* Add Root component and public hooks ([10bb5ff](https://github.com/marcmarine/omuso/commit/10bb5ff2d92879c6a4ebbb1caecf8ee752d50eea))
* Add useShortcut hook ([cccdf13](https://github.com/marcmarine/omuso/commit/cccdf1343baee9c5efc10ee9151b673b272f218d))
* Compose layout from named pieces ([f59c2e7](https://github.com/marcmarine/omuso/commit/f59c2e7ba60605aee11616d54834b163cbecdd57))
* Make Root children optional ([8ad55a0](https://github.com/marcmarine/omuso/commit/8ad55a0aeb5a103ba20b1813fdfd6e3031a7402e))
* Rename reader props to book and locale ([211abf4](https://github.com/marcmarine/omuso/commit/211abf41989a9978715d4049554c75790cbd6947))
* Wrap package styles in cascade layers ([8a57eb8](https://github.com/marcmarine/omuso/commit/8a57eb81907e79d69231048e4929207c66c6e0e4))


### Bug Fixes

* Apply border-box to reset pseudo-elements ([3e19555](https://github.com/marcmarine/omuso/commit/3e1955516a32f953507cea998b8656f9049b3b06))
* Close panels on page change when narrow ([e2bc610](https://github.com/marcmarine/omuso/commit/e2bc610f514624476033c5dde00335bb3ec73f49))
* Focus search input when opened with ⌘K ([ca7538b](https://github.com/marcmarine/omuso/commit/ca7538b4a9b2b8d1455c83a5dc9652be253666be))

## [0.4.2](https://github.com/marcmarine/omuso/compare/react-reader-v0.4.1...react-reader-v0.4.2) (2026-10-31)


### Bug Fixes

* Refresh Safari bar color on page change ([2f63f8f](https://github.com/marcmarine/omuso/commit/2f63f8f0926b347d539a78911517d778f2a0bbae))

## [0.4.1](https://github.com/marcmarine/omuso/compare/react-reader-v0.4.0...react-reader-v0.4.1) (2026-10-31)


### Bug Fixes

* Avoid Safari blur on header title ([82340a1](https://github.com/marcmarine/omuso/commit/82340a1fc6417b0758c16f5dd86d57caaba2d951))
* Keep scroll to top with custom content ([5915b38](https://github.com/marcmarine/omuso/commit/5915b385edce0ef7da4ba0dab04c918056be4f7f))
* Prevent mobile Safari input zooming ([fe90496](https://github.com/marcmarine/omuso/commit/fe90496d20b1d14094bc892f29cc4abc8b856cf7))
* Refine search input focus styling ([6423703](https://github.com/marcmarine/omuso/commit/6423703cb90523befe291d14ea55f1f586ff87c8))
* Use highlight token for search mark ([0ff978e](https://github.com/marcmarine/omuso/commit/0ff978e1ea32b0f6b9c9ed6b005396b6dcafc857))

## [0.4.0](https://github.com/marcmarine/omuso/compare/react-reader-v0.3.1...react-reader-v0.4.0) (2026-10-30)


### Features

* Accept config in createContext and deprecate init ([f70dd1c](https://github.com/marcmarine/omuso/commit/f70dd1c9a51e838727d375ff985c1a4e56da276e))
* Add search filter prop to reader ([b6d7a7a](https://github.com/marcmarine/omuso/commit/b6d7a7ab6750c32fbf1cfbf0529fc91dc71c9012))


### Bug Fixes

* Add configurable content and UI font sizes ([9813520](https://github.com/marcmarine/omuso/commit/9813520b2f56741bd1cfcaf370d9ab7ddf51afbb))
* Add customizable heading and body fonts ([ab93dc5](https://github.com/marcmarine/omuso/commit/ab93dc58c0d530c962e967d6387208ccf4c7830c))
* Add language fallback resolution ([2fb6fd0](https://github.com/marcmarine/omuso/commit/2fb6fd048d124297a238d7f1f0f8e9d432bdd42b))
* Adjust reader content spacing and font size ([a5aa4fa](https://github.com/marcmarine/omuso/commit/a5aa4fa1691dbc748df88bd436bbae6f3f3859d9))
* Align reader depth with section path levels ([2350059](https://github.com/marcmarine/omuso/commit/23500598707fe6d41d60923688b15e59046f9df2))
* Display publication year on book covers ([5b6c9e6](https://github.com/marcmarine/omuso/commit/5b6c9e6a663432ab125a5fbaf8770a75abe6e953))
* Make omuso a peer dependency ([5c7f244](https://github.com/marcmarine/omuso/commit/5c7f2445f29641fceecc6f21608d045f3504bd1c))
* Name languages with Intl.DisplayNames ([0ff449a](https://github.com/marcmarine/omuso/commit/0ff449a1e1948733d99dd28bc1d5c9edaa4f491f))
* Refine reader typography styles ([4059c50](https://github.com/marcmarine/omuso/commit/4059c502b0e125304f1367d0a30f0f47ad5a708f))
* Remove bold font from content styles ([b912194](https://github.com/marcmarine/omuso/commit/b9121943b5552580f64588ac8152694403dbd0e1))
* Remove links from inline section headings ([8cd3f0a](https://github.com/marcmarine/omuso/commit/8cd3f0a7e819337d7c9a514786a62375536aa8d2))
* Remove omitSections prop form reader ([cca51f7](https://github.com/marcmarine/omuso/commit/cca51f7c47e476729fc7767d5c923ed573b1b023))
* Remove start reading link from cover ([298a7c1](https://github.com/marcmarine/omuso/commit/298a7c1a37aead3957dcdd2e77d6f71facb03584))
* Rename maxDepth to maxPageDepth ([dcd9467](https://github.com/marcmarine/omuso/commit/dcd946753fa2654f6f2ad82be7e48fba682d7394))
* Show second-level table of contents entries ([58ed645](https://github.com/marcmarine/omuso/commit/58ed6454cb323fed317d2926747286b49a0127ed))
* Skip hover on selected TOC entries ([ff87eb3](https://github.com/marcmarine/omuso/commit/ff87eb3b4830ed8ac8965d4858d48ec01416cd1a))
* Use Times New Roman for headings ([2195570](https://github.com/marcmarine/omuso/commit/21955700ad1b1ad047e80e08a2eb3b30e2732552))

## [0.3.1](https://github.com/marcmarine/omuso/compare/react-reader-v0.3.0...react-reader-v0.3.1) (2026-10-06)


### Bug Fixes

* Adjust reader layout and sidebar sizing on mobile ([cb33fdd](https://github.com/marcmarine/omuso/commit/cb33fdd272e3efe61231f2b998754ae334456931))
* Follow system theme changes until overridden ([4e231bb](https://github.com/marcmarine/omuso/commit/4e231bb684a4d1f387b845555493ae2ccff665e5))
* Make reader markup semantic and accessible ([ac7a501](https://github.com/marcmarine/omuso/commit/ac7a50139d589f173b8e8d5de9a90711d1d57af3))
* Match table of contents sections by path ([86d10eb](https://github.com/marcmarine/omuso/commit/86d10eb220c64bb3772944adad9b1e26235bc965))
* Namespace reader local storage keys ([672bdef](https://github.com/marcmarine/omuso/commit/672bdefa3ffdc71ddc39506442b32947a08694ce))
* Refine typography and search styling ([6d60a96](https://github.com/marcmarine/omuso/commit/6d60a9672d19fea7e8979c1a5bf8b50cb9f4f219))
* Remove unnecessary article layout wrapper ([d3bbb47](https://github.com/marcmarine/omuso/commit/d3bbb47a8fe87f475faf20d9c2f3fe3e89591090))
* Rename reader classes and reorganize layout styles ([a3dd7a9](https://github.com/marcmarine/omuso/commit/a3dd7a910de28a22fa009ecae173824b56a057f7))
* Sync search state with URL navigation ([783f575](https://github.com/marcmarine/omuso/commit/783f57538893c6667f9fa36113137e3a3ee9aa55))
* Update URL when changing book language ([3c463e5](https://github.com/marcmarine/omuso/commit/3c463e5a32345b14d601a2d50e8d7668114c7136))
* Use serif font for reader title and author ([a45a300](https://github.com/marcmarine/omuso/commit/a45a300908bb95ca54ba455d11e8359ad80709de))

## [0.3.0](https://github.com/marcmarine/omuso/compare/react-reader-v0.2.4...react-reader-v0.3.0) (2026-10-04)


### Features

* Add strong text parsing and rendering support ([b4193d4](https://github.com/marcmarine/omuso/commit/b4193d401caf3b0aa7854465c0d211c3c735a63a))
* Support path-based navigation without slugs ([70f0c21](https://github.com/marcmarine/omuso/commit/70f0c218f873de8346a898f49ff8938f7ffd65cc))


### Bug Fixes

* Clamp panel widths and adjust default sizes ([e3fbc88](https://github.com/marcmarine/omuso/commit/e3fbc88bb8fce5a49a04fc9d0f3240760b03dce8))
* Link search results to their own titles ([b0177b1](https://github.com/marcmarine/omuso/commit/b0177b1efafb54b92b5e5b21cec7f95134b044eb))
* Memoize provider values and callbacks ([dd08dab](https://github.com/marcmarine/omuso/commit/dd08dab27a84d019fa1b4c1833dbd6b39c8ddca9))
* Move TypeScript to devDependencies ([5077c5c](https://github.com/marcmarine/omuso/commit/5077c5cefa5721bf013236afd3afee681f9fa78f))
* Optimize panel resizing without re-renders during drag ([aba3eca](https://github.com/marcmarine/omuso/commit/aba3eca6ce3e1dc8cdad983cd10a15bd1e9d44fa))
* Prevent search metadata text overflow ([1de1a9a](https://github.com/marcmarine/omuso/commit/1de1a9aa43be2ddff959c8eed57d9403afca18a3))
* Refine reader content typography ([e0c2e70](https://github.com/marcmarine/omuso/commit/e0c2e70dbed88fbdc8606ce5cbbf29552efe56bf))
* Update omuso dependency to 1.7.0 ([f52c91d](https://github.com/marcmarine/omuso/commit/f52c91df1c4b97788996c92ea80ef38d8626d643))
* Use a shared wide viewport check ([351673a](https://github.com/marcmarine/omuso/commit/351673a42f1269eae676eaa22e5fec5887089c2a))

## [0.2.4](https://github.com/marcmarine/omuso/compare/react-reader-v0.2.3...react-reader-v0.2.4) (2026-09-30)


### Bug Fixes

* Add base path support to reader routing ([9733e33](https://github.com/marcmarine/omuso/commit/9733e33bb7041e4eef454dbf1685da38a52a603c))
* Adjust panel width constraints ([1567796](https://github.com/marcmarine/omuso/commit/1567796eeed9f080f787888d33ba4e151d5e4e99))
* Bundle reader styles automatically ([1bf5c3d](https://github.com/marcmarine/omuso/commit/1bf5c3deee734e2f3dcdb908c417f0c0c8b4dbc4))
* Define reader tokens globally ([8a1eada](https://github.com/marcmarine/omuso/commit/8a1eada782b4715a8b4b7ba91195f34bf7243351))

## [0.2.3](https://github.com/marcmarine/omuso/compare/react-reader-v0.2.2...react-reader-v0.2.3) (2026-09-25)


### Bug Fixes

* Add fallback navigation routes ([b0ee58b](https://github.com/marcmarine/omuso/commit/b0ee58b8fb471622292dfa9377747a0bc6d9557a))
* Add horizontal padding to cover sections ([8a895bf](https://github.com/marcmarine/omuso/commit/8a895bf1dc115603f935b90d934a198033d96527))
* Export ReaderLink component ([b633e45](https://github.com/marcmarine/omuso/commit/b633e45018aa6a64f1fa875b90aa7adde3c00803))
* Improve reader layout spacing and alignment ([a8aba1b](https://github.com/marcmarine/omuso/commit/a8aba1b0c1f5a7cf7afdddf89c4105d463ee40a1))
* Reorder ReaderLink export alphabetically ([34b16eb](https://github.com/marcmarine/omuso/commit/34b16eb11c6967ae7ffb2898e9f9bce7aa425ba1))
* Support encoded paths in language resolution ([3105950](https://github.com/marcmarine/omuso/commit/3105950a5bf94071358947dea0ab23bbc444b168))
* Use percentage height for reader layout ([50b4d49](https://github.com/marcmarine/omuso/commit/50b4d49d6db8de9652be505780b75ec3af0e3199))

## [0.2.2](https://github.com/marcmarine/omuso/compare/react-reader-v0.2.1...react-reader-v0.2.2) (2026-09-23)


### Bug Fixes

* Adjust reader layout breakpoints and safe-area padding ([a179802](https://github.com/marcmarine/omuso/commit/a1798022989dd9e773c38022c85984b397ce9f40))
* Clean up reader formatting and CSS overrides ([1079b91](https://github.com/marcmarine/omuso/commit/1079b916bcbf3d2bdc0a357911b562e85273b6f1))
* Handle safe-area insets across layouts ([1d584b8](https://github.com/marcmarine/omuso/commit/1d584b81b0a47f56d81017dcd1029e6cd6be74d0))
* Normalize reader heading hierarchy and breadcrumbs ([b63598b](https://github.com/marcmarine/omuso/commit/b63598b104e473503b7d40700b7446b9dfd9df22))
* Prevent layout overflow on small screens ([345608d](https://github.com/marcmarine/omuso/commit/345608d9127d3ffa510c3348a5a4d352bf6d2afb))
* Refine panel resizer hover transition ([951f066](https://github.com/marcmarine/omuso/commit/951f06672024e5d0f639ee7911b0d83301604c98))
* Refine responsive reader styles ([06227ed](https://github.com/marcmarine/omuso/commit/06227ed9398610c2a81f68a2e0df0cd09ff153b9))
* Remove controls from cover page layout ([0cf2a9f](https://github.com/marcmarine/omuso/commit/0cf2a9f7fc8f3732327aa9727b56bbe39ed98044))
* Remove heading from table of contents links ([e349498](https://github.com/marcmarine/omuso/commit/e3494987af20ceafdd680ebd0f60340727d85ad7))
* Scroll to top when navigating sections ([7db4dd7](https://github.com/marcmarine/omuso/commit/7db4dd76aa4bb12a7eaee6c8ddd8ea4fab856de8))
* Synchronize reader navigation with browser routes ([45608a9](https://github.com/marcmarine/omuso/commit/45608a99d081fe16db0ef7cc5c277720fd151a2d))
* Use document-level theme attributes for dark mode ([0b8ff13](https://github.com/marcmarine/omuso/commit/0b8ff13b2a9fd3cbf68bc5fe290d21ab3a5f349b))

## [0.2.1](https://github.com/marcmarine/omuso/compare/react-reader-v0.2.0...react-reader-v0.2.1) (2026-09-19)


### Bug Fixes

* Add singular and plural chapter translations ([652a102](https://github.com/marcmarine/omuso/commit/652a1027b0f53657a83e6bac450210417dddeef5))
* Adjust reader layout spacing on larger screens ([99f3f4e](https://github.com/marcmarine/omuso/commit/99f3f4e2a094d919c62a8b1931a6184727177d0b))
* Apply theme classes to reader element ([7531a64](https://github.com/marcmarine/omuso/commit/7531a648efd52160f7f3e70f50fb0d9b1437eb44))
* Centralize divider and resizer tokens ([dfdc4bd](https://github.com/marcmarine/omuso/commit/dfdc4bdfcf2d7beb172b83b23dd716c3593f0c51))
* Remove redundant reader class from cover container ([b719013](https://github.com/marcmarine/omuso/commit/b7190139cfbe2868caaf287d80e71d412384a4d0))
* Replace workspace dependency with semver ([d509760](https://github.com/marcmarine/omuso/commit/d5097607edc351a0d8daf239c6f4db560ef89008))

## [0.2.0](https://github.com/marcmarine/omuso/compare/react-reader-v0.1.0...react-reader-v0.2.0) (2026-09-18)


### Features

* Release @omuso/react-reader package ([c89f259](https://github.com/marcmarine/omuso/commit/c89f25988bc4da01440f1214419dde86dab9f466))


### Bug Fixes

* Refine reader layout and search styles ([10aca59](https://github.com/marcmarine/omuso/commit/10aca599389cab086b5f4a83c822a45c402df5c3))
