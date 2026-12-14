# Toolyverse SEO plan

Written 14 December 2026. Research done 11–14 December 2026.

This plan says what to change on every tool page so that Toolyverse can rank higher in Google, mainly in India. Every change comes from what people actually search for and what the pages that rank today do. Nothing here asks for fake reviews, keyword stuffing or thin pages, and no page address (URL) changes.

## 1. What we found, in short

1. **Google does not show Toolyverse yet.** A `site:toolyverse.com` search found no pages. Bing India does list us: #3 for "gstr 1 pdf to excel", #7 for "tally journal entry excel format" and #10 for "gstr 3b pdf to excel". So the site can rank; Google first has to crawl and index it. Submitting the sitemap in Google Search Console is the most important single step (section 7).
2. **Big brands own the short searches.** iLovePDF, Smallpdf, Adobe, PDF24, Sejda and 11zon hold "merge pdf", "compress pdf", "jpg to pdf". iLovePDF's pages have only 40–50 words of text: they win on brand and links, not content. A new site wins first on longer, more exact searches.
3. **Indian searches name a size, an exam or a font.** "compress image to 20kb", "jpg to pdf 200kb", "pdf to jpg 100 kb", "signature 10–20 kb in pixels", "hindi typing test mangal font", "bigha to acre statewise". Pages that answer these exact needs rank well even without a big brand: Pi7 has no structured data at all and is #2 for "compress image to 20kb".
4. **"No upload" is a real selling point, and others use it too.** embedpdf.com, gstrecopro.in, pixkaro and wiqrcode put "no upload" or "private" in their titles. Toolyverse really works this way, so it should say so in titles where it fits.
5. **Hinglish and Hindi searches are common.** "pdf edit kaise kare mobile se", "photo se text copy kaise kare", "do pdf ko ek kaise kare". Google's "People also ask" boxes in Hindi include "मोबाइल से PDF कैसे बनाएं?", "PDF बनाने के लिए कौन सा ऐप चाहिए?" and "पासपोर्ट साइज फोटो कैसे प्रिंट करें?". Pages that use these words, in a natural way, show up for them (rjlok.com's title "PDF Jodne Wala Tool, Bina Login").
6. **Some pages are thin.** 13 core pages have only 150–200 words and two FAQs (Rotate PDF, JPG to PDF, PDF to JPG, Protect PDF, Resize Image, Crop Image, the five converters, and others). Four GST pages have no help sections at all. These need real content that answers the questions people ask.
7. **Two facts on our pages were wrong or did not match the tool:**
   - Unit Converter said the 1,600-square-yard bigha is "common in Rajasthan and Punjab". Published tables give that size (14,400 sq ft) for West Bengal and Assam; Rajasthan's pucca bigha is about 27,225 sq ft and Punjab's about 9,000 sq ft.
   - Word Counter said it shows speaking time; the tool shows reading time only.
8. **Structured data is mostly fine, with gaps.** Tool pages point to an Organization (`publisher`) that is only defined on the home page, so Google cannot connect them. FAQ rich results ended for every site on 7 May 2026, but Google says it still reads FAQ markup to understand pages, so it stays. There are no ratings, and there must not be any made up: the SoftwareApplication rich result needs real ratings, so we do without it.

## 2. How the research was done

- **Google India** (google.co.in, English, India region), in the built-in browser, about 45 searches: the main search for each tool type, plus Hindi and Hinglish searches. For each: the top 10 pages, their titles, "People also ask" and "People also search for". Google then blocked further automatic searches (an "unusual traffic" page), so we stopped there and did not try to get around it.
- **Bing India** (`cc=IN`, `setlang=en-IN`), about 30 searches for GST, Tally, QR, typing, converters and Hindi pages, recording where Toolyverse appears.
- **Competitor pages read in full:** Pi7 (compress to 20 KB, passport photo), convert.town signature resizer, iLovePDF compress and JPG to PDF, Smallpdf PDF to Word, gstrecopro.in, labnol UPI QR, governmenttyping.com SSC CHSL, numbersinwords.in. Their structured data was read in the browser (Smallpdf, Pi7, governmenttyping.com, Cloudinary).
- **Fact checks:** Google's FAQ rich result change; TallyPrime's own Excel and PDF bank statement import; bigha sizes by state.
- **Our own pages:** the rendered `<head>`, JSON-LD, sitemap, robots.txt, hreflang links, H1s and word counts of all 127 tools.

Limits: no Google Search Console data yet, so we do not know which searches already bring visitors. Search volumes are not known exactly; the order of priority comes from what Google suggests and what competitors target.

## 3. Rules followed for every change

- Text describes only what the tool really does. Every new claim was checked against the tool's code.
- Answers to "People also ask" questions are written as FAQs on the page that matches them, in plain English (or Hindi on Hindi pages).
- No keyword lists in the text, no hidden text, no near-copies of a page for another keyword.
- Titles stay within 60 characters, descriptions within 90–160 characters, and every title, description and H1 stays unique (the registry tests check this).
- Every page keeps its URL. No slug changes are proposed.
- Pages whose text changes get `updated: '2026-12-14'`, so the sitemap's lastmod tells Google which pages changed.

## 4. Site-wide technical changes

| Change | Why | Where |
|---|---|---|
| Every tool and category page carries the same small `WebSite` and `Organization` nodes as the home page, with the same `@id`s. | Tool pages say `publisher: {@id: /#org}` but that node only existed on the home page, so the link was broken on every tool page. | `src/lib/seo.ts`, `src/app/[slug]/page.tsx`, `src/app/page.tsx` |
| Every tool page gets a `WebPage` node (`@id` `…#webpage`) that links the breadcrumb, the web application, the website and the page's picture, with `inLanguage` and `dateModified`. Every node gets an `@id`. | Gives Google one connected description of the page instead of loose parts. Typing pages already had a WebPage; now all pages are built the same way. | `src/app/[slug]/page.tsx` |
| FAQPage markup is kept on all pages with FAQs, including the typing pages (they had none). | Google no longer shows FAQ rich results (since 7 May 2026) but still uses the markup to understand the page; Bing and AI assistants read it too. The answers are visible on the page, as the rules require. | `src/app/[slug]/page.tsx` |
| Category pages: `CollectionPage` gets an `@id`, `isPartOf`, `breadcrumb`, `dateModified` and an `ItemList` of its tools. | Shows Google the tools that belong to each category. | `src/app/[slug]/page.tsx` |
| No ratings or review counts anywhere. | Google's rules forbid made-up ratings. Competitors that show ratings collect real votes on the page. | — |
| Hindi pages and their English twins also say `hreflang="x-default"` (the English page), in the page head and the sitemap. | Google recommends an x-default for visitors whose language matches neither version. | `src/app/[slug]/page.tsx`, `src/app/sitemap.ts` |
| Categories can carry their own `updated` date, used in the sitemap. | So a changed category page gets a new lastmod without marking all 127 tools as changed. | `registry.ts`, `sitemap.ts` |
| IndexNow script: read `<lastmod>` even when a page has hreflang links or pictures before it. | 21 pages (the 16 Hindi and English twin pages, and 5 pages with pictures) never had their lastmod read, so their changes were never re-sent to Bing. | `scripts/indexnow.mjs` |
| Category pages get better H1s and 3 FAQs each (Tally already had 6). | Category pages are linked from every page's header, so they are strong pages for short searches such as "free pdf tools" and "gst tools". | `registry.ts` |
| Keep: canonical tags, the sitemap (139 pages, with images and hreflang), robots.txt, per-page Open Graph pictures, the footer linking every tool, "Often used next" links. | These were checked and are correct. | — |
| Keep the `keywords` field. | Google ignores the keywords meta tag, so it neither helps nor hurts there, and the home page search uses the same words to find tools. | — |

**Page speed.** Pages are built on each request because the header shows who is signed in and the admin can switch tools off. Tool settings are cached for 30 seconds, so each request costs one or two small database reads. The production build was measured after the changes; results are in section 9. A bigger change, such as building tool pages ahead of time and loading the signed-in part in the browser, would cut the server time further. It changes how the whole site is built, so it is a proposal, not part of this work.

## 5. Per-tool plan

"Keep" means the page already matches what people search for and what top pages offer; it only gets the site-wide structured data changes. Main searches are the ones seen in Google or Bing India during the research.

### 5.1 PDF tools

| Page | Main searches (India) | Changes |
|---|---|---|
| pdf-editor | pdf editor, edit pdf text, pdf edit kaise kare | Keep (1,100 words, 10 FAQs, comparison table). |
| merge-pdf | merge pdf, combine pdf, pdf jodne wala | Title adds "No Upload": `Merge PDF Online – Combine PDF Files Free, No Upload`. H1 `Merge PDF files into one`. |
| split-pdf | split pdf, split pdf free no limit | FAQ: is there a page or file limit? |
| compress-pdf | compress pdf, compress pdf to 100kb / 200kb / 50kb | H1 `Compress PDF: reduce the file size`. The 100/200 KB FAQ also says any other limit, such as 50 KB, can be typed. |
| rotate-pdf | rotate pdf, rotate pdf pages and save, landscape to portrait | H1 `Rotate PDF pages and save them`; longer description. FAQs: why a PDF reader's rotate does not stay, any angle such as 45°, landscape to portrait, on a phone, is it uploaded. |
| jpg-to-pdf | jpg to pdf, jpg to pdf 200kb / 100kb / 500kb, mobile se pdf kaise banaye | H1 `JPG to PDF: turn photos into one PDF`. New section: making the PDF under 100, 200 or 500 KB. FAQs: under 200 KB, page size and margins (each page takes the picture's shape, A4 at most), on a phone, adding photos to an existing PDF. |
| pdf-to-jpg | pdf to jpg, pdf to jpg 100 kb / 200 kb, extract images | H1 `PDF to JPG: save pages as images`. FAQs: getting a page under 100 or 200 KB, taking the photos out of a PDF (it saves whole pages; crop after), password-protected PDFs, is it uploaded. |
| protect-pdf | password protect pdf, protect pdf from editing, without Acrobat | H1 `Protect a PDF with a password`. New section: sending a protected PDF (send the password another way, a strong password). FAQs: stop editing or copying (what the limits do and do not do), no Acrobat needed, removing the password later, on a phone. |
| organize-pdf, delete-pages-from-pdf, rearrange-pdf-pages, extract-pages-from-pdf | delete / rearrange / extract pages | Keep. |
| unlock-pdf | unlock pdf, remove password, unlock pdf without password | Keep (already answers "forgot the password"). |
| pdf-to-word | pdf to word, editable, OCR | Keep. |
| pdf-to-excel | pdf to excel; PAA "Can I convert a PDF to Excel without Adobe?" | FAQ answering that question. |
| sign-pdf, fill-pdf-form | sign pdf online free, fill pdf form on mobile | Keep (phone, saved signature and validity are covered). |
| add-text-to-pdf | add text to pdf; PAA "How do I add text to a PDF without Adobe?" | FAQs: without Adobe Acrobat, on a phone. |
| edit-scanned-pdf | edit scanned pdf, OCR | FAQ: turning a scan into Word (link to PDF to Word). |
| redact-pdf | redact pdf; PAA "What is redact in PDF?", "How can I redact a PDF for free?" | FAQs: what redacting means, redacting without Acrobat Pro. |
| watermark-pdf, add-image-to-pdf | logo watermark, add image to pdf | Keep (logo watermark is answered). |
| hindi-pdf-editor | pdf edit kaise kare mobile se, Hindi PDF editor | FAQ in Hinglish words with a Hindi answer: "Mobile se PDF edit kaise kare?" |
| hindi-compress-pdf | pdf ka size kaise kam kare | FAQ: "Mobile se PDF ka size kaise kam kare?" |
| hindi-merge-pdf | pdf jodne wala, do pdf ko ek kaise kare | FAQ: "Do PDF ko ek kaise kare?" |
| hindi-jpg-to-pdf | PAA "मोबाइल से PDF कैसे बनाएं?", "PDF बनाने के लिए कौन सा ऐप चाहिए?" | FAQs answering both. |
| compress-pdf-to-100kb / 200kb / 500kb / 1mb, pdf-to-png, png-to-pdf, excel-to-pdf, word-to-pdf | size searches, format searches | Keep. |

### 5.2 Image tools

| Page | Main searches (India) | Changes |
|---|---|---|
| compress-image | compress image, to 10 / 20 / 30 / 40 / 50 kb, without blur | H1 `Compress image: reduce photo size in KB`. FAQ: any other size such as 10, 30 or 40 KB can be typed. |
| resize-image | resize image, resize image to 20 / 50 / 100 kb, 20kb to 50kb, width and height | H1 `Resize image: pixels, cm or percent`. New sections: pixels for common print sizes at 200 and 300 DPI (table); resizing vs KB. FAQs: from 20 KB to 50 KB, losing quality, on a phone. |
| crop-image | crop image, crop image circle, crop to size | H1 `Crop image online, freehand or to a ratio`. FAQs: a circle (no; crop 1:1, apps show it round), exact pixels, which formats, is it uploaded. |
| png-to-jpg | PAA "Can I rename PNG to JPG?", "Does PNG to JPG reduce size?" | FAQs answering both. |
| passport-size-photo | passport size photo, size in cm, 4x6 | FAQ: printing on a 4 × 6 inch sheet (up to 8 photos; we make one photo, not a sheet). |
| image-to-text | image to text Word / Excel | FAQ: getting the text into Word or Excel. |
| hindi-image-to-text | photo se text copy kaise kare; PAA "तस्वीर से टेक्स्ट कैसे कॉपी करें?" | FAQ: "Photo se text copy kaise kare?" |
| hindi-compress-image | photo ka size kaise kam kare mobile se | FAQ: "Mobile se photo ka size kaise kam kare?" |
| hindi-resize-image | photo resize, 20kb to 50kb | FAQ: making a 20 KB photo 50 KB (link to Increase Image Size in KB). |
| hindi-passport-size-photo | PAA "मोबाइल में पासपोर्ट साइज फोटो कैसे बनाएं?", "पासपोर्ट साइज फोटो कैसे प्रिंट करें?" | FAQs answering both. |
| compress-image-to-20kb / 50kb / 100kb / 200kb, convert-image, jpg-to-png, webp-to-jpg, screenshot-to-text, photo-with-name-and-date, signature-resizer, increase-image-size-in-kb, change-image-dpi, remove-background | exam-form searches, format searches | Keep (already answer the searched questions: 10–20 KB, 140 × 60 px, DOP, DPI check). |

### 5.3 GST tools

| Page | Main searches (India) | Changes |
|---|---|---|
| gst-calculator | gst calculator, formula, 18 percent | H1 `GST calculator: add or remove GST`. Content keep (new rates are a strength: some competitors still show 12% and 28%). |
| gstin-validator | gst number check, gstin verification, checksum, state code | H1 `GSTIN checker: check a GST number's format`. FAQ: how to see the name and active status (the GST portal's Search Taxpayer; this tool checks the format only). |
| gst-invoice-generator | gst invoice generator, gst bill format | H1 `GST invoice generator: make a tax invoice`. |
| gstr1-to-excel | gstr 1 pdf to excel (Bing #3), gstr 1 json to excel, download gstr 1 | New sections: what the workbook holds, which GSTR-1 tables are read, how each return is checked. FAQs: quarterly (QRMP), how many files at once, JSON or Excel from the portal (it needs the PDFs). |
| gstr3b-to-excel | gstr 3b pdf to excel (Bing #10) | New sections: what is read from each return, the checks. FAQs: where to download filed GSTR-3B PDFs, old and new GSTR-3B formats (3.1.1). |
| gstr1-vs-gstr3b | PAA "How to reconcile GSTR 3B and GSTR 1?", "Where can I download the GSTR-3B and GSTR-1 reconciliation in Excel format for free?" | New sections: how to reconcile, step by step; why the two returns differ (common reasons); what the Excel report holds. FAQs answering the PAA questions and quarterly returns. |
| gstr2b-merger | merge gstr 2b excel files, across months or years | New sections: what the merged workbook holds, refreshing a month. FAQs: a whole year or several GSTINs, JSON files (use the Excel download, or GSTR-2B vs Purchase Register, which reads JSON). |
| gstr2b-vs-purchase-register, gst-late-fee-calculator, gst-interest-calculator, hsn-code-finder | reconciliation, late fee, interest, HSN | Keep (already answer the PAA questions, including "maximum late fee" and the rate question on HSN). |

### 5.4 Tally tools

| Page | Main searches (India) | Changes |
|---|---|---|
| excel-to-tally-xml-converter | excel to tally xml converter, excel to tally prime | Title names both products, as the top results do: `Excel to Tally XML Converter – TallyPrime & ERP 9, Free`. |
| bank-statement-to-tally | bank statement to tally; Tally's own help pages rank | FAQ: how this differs from TallyPrime's own bank statement import (works with Tally.ERP 9 and any TallyPrime release through standard XML, ledger rules, balance checks, in the browser). |
| all other Tally pages | tally xml import / export, journal entry excel | Keep (pages are already detailed; the category page ranks on Bing). |

### 5.5 QR code tools

| Page | Main searches (India) | Changes |
|---|---|---|
| qr-code-scanner | qr code scanner from image; competitors say "upload, drag or paste" | No change needed: the page already says a screenshot can be pasted with Ctrl+V, in its intro, steps, an FAQ and the feature list. (The description has no room left for it.) |
| upi-qr-code-generator | upi qr code generator, VPA, GPay / PhonePe | FAQ: what a UPI ID (VPA) is, and how this code differs from a merchant QR from a bank or app. |
| all other QR pages | generator, logo, WiFi, WhatsApp, vCard… | Keep (already rich; free, no expiry and no sign-up are stated). |

### 5.6 Typing tools

| Page | Main searches (India) | Changes |
|---|---|---|
| hindi-typing-test | hindi typing test, hindi typing test mangal font | Title `Hindi Typing Test – Mangal (Unicode), InScript, Phonetic`. FAQ: is this the Mangal font test exams ask for (Mangal is the Unicode Hindi font of Windows; such exams often let you choose InScript or Remington GAIL). |
| inscript-keyboard-chart | inscript keyboard chart, mangal hindi typing chart | Title `InScript Hindi Keyboard Chart (Mangal) – Printable PDF`, H1 `InScript Hindi keyboard chart for Mangal (Unicode)` (Mangal is a font, not a layout, so "Mangal layout" would be wrong). FAQ: is this the Mangal keyboard. |
| hindi-typing-practice | hindi typing practice, mangal | The keyboard FAQ names Mangal. |
| all other typing pages | typing test, SSC CHSL, RRB NTPC, finger chart… | Keep. Exam rules (backspace, error limits) were not added: they change with each notification and could not be checked against the current notices. |

### 5.7 Converters

| Page | Main searches (India) | Changes |
|---|---|---|
| unit-converter | unit converter, bigha to acre (state-wise), gaj to sq ft | Title `Unit Converter – Length, Weight, Area, Bigha & Gaj`, H1 `Unit converter: length, weight, area and more`. Fix the bigha FAQ. New sections: bigha in different states (published values, with a warning that sources and districts differ); what it converts. FAQs: bigha in an acre, guntha in an acre, converting your own state's bigha. |
| number-to-words | number to words indian rupees, cheque, paise, lakh to million | H1 `Number to words: amounts in lakh and crore`. New section: lakh, crore, million and billion side by side. FAQs: 1,50,000 in words, paise, lakhs in a million, where the commas go. |
| age-calculator | age calculator, age by date of birth, as on cut-off date | H1 `Age calculator: exact age from date of birth`. New section: how the age is worked out (with an example). FAQs: born on 29 February, is the last day counted. |
| case-converter | case converter, capital to small letters | H1 `Case converter: upper, lower, title and more`; description names all eight cases. List adds snake_case, kebab-case and tOGGLE case. FAQs: capital letters to small letters, changing case in Word or Excel. |
| word-counter | word counter, character counter | H1 `Word counter: count words and characters`. Fix the speaking-time sentence. FAQs: Hindi sentences (।), are numbers words, words on one page. |

### 5.8 Category pages

| Page | New H1 | Added |
|---|---|---|
| pdf-tools | `Free PDF tools: edit, merge, compress, convert` | 3 FAQs: free, uploaded, on a phone. |
| image-tools | `Free image tools: compress, resize, crop, convert` | 3 FAQs: photo to 50 or 20 KB, resize vs compress, uploaded. |
| gst-tools | `Free GST tools: calculator, invoice, returns in Excel` | 3 FAQs: free, does it connect to the GST portal, which rates. |
| qr-code-tools | `Free QR code tools: generators and scanner` | 3 FAQs: business use, expiry, which download format. |
| typing-tools | `Typing tests and practice in English and Hindi` | 3 FAQs: Mangal, sign-up, closest to a government exam. |
| converters | `Free online converters: units, words, age, text` | 3 FAQs: bigha in square feet, amount in words for a cheque, is what I type sent anywhere. |
| tally-journal-entry-generator | Keep | Keep (ranks #7 on Bing). |

## 6. Needs your OK (not done)

These are new pages. Each would answer a search people make, but new pages must be worth having on their own, so they wait for your decision:

1. **Compress image to 10 KB and 30 KB** (`/compress-image-to-10kb`, `/compress-image-to-30kb`): both are "People also search for" suggestions on the 20 KB and 50 KB searches. Same tool with a preset, like the existing 20/50/100/200 KB pages. Each needs its own real advice (what 10 KB is enough for, signatures and thumb impressions), not a copy.
2. **Compress PDF to 50 KB** (`/compress-pdf-to-50kb`): Adobe India has this page. The registry test expects exactly four compress-PDF size pages, so the test would change too.
3. **More Hindi pages** for exam-form tools (signature resizer, photo with name and date): worth researching the Hindi searches first.
4. **A state choice for bigha in the Unit Converter**: the tool uses one bigha (1,600 square yards). A list of states would answer "bigha to acre in my state" directly, but published values disagree, so it needs a careful source for each state.

## 7. Problems found in the tools (follow-ups, not SEO text)

1. **Compress Image counted a KB as 1,024 bytes.** "Compress image to 20 KB" could return up to 20,480 bytes, which a portal that counts 1 KB as 1,000 bytes sees as "20.4 KB" and rejects. **Fixed on 14 December 2026 (commit 464204c):** it now counts 1 KB as 1,000 bytes, like Compress PDF, Signature Resizer and Increase Image Size, so the file passes either way. It also shows the exact size in bytes (`src/tools/compress-image.tsx`).
2. **Word Counter** works out speaking time but does not show it. Either show it, or leave the page text as it is now (it no longer claims it).
3. **Word Counter counted "1,250" as two words.** A comma ended a word, so numbers written with commas counted double (Microsoft Word counts them as one). **Fixed on 14 December 2026 (commit 464204c):** a comma between two digits now stays inside the word, so 1,250 and 12,34,567 are one word each, while one,two is still two. The FAQ says so (`countText` in `src/lib/calc/text.ts`).
4. **Age Calculator and 29 February birthdays.** In a year without 29 February, the age went from "24 years, 11 months, 30 days" on 28 February straight to "25 years, 0 months, 1 day" on 1 March, so no day showed exactly 25 years. **Fixed on 14 December 2026 (commit 464204c):** the age now goes up on 1 March (25 years, 0 months, 0 days), the same day the next birthday is shown. The FAQ says so (`dateDiff` in `src/lib/calc/text.ts`).
5. **Two category descriptions are a little long**: GST tools (161 characters) and Tally tools (162). Google may cut the last word. Not changed, as they were not part of this plan.
6. **Age Calculator always wrote plurals**: "1 months", "1 days", and "in 1 days" when the next birthday was tomorrow. **Fixed on 14 December 2026 (commit 1ed5310):** it now writes "1 day", "1 month" and "1 year" (`src/tools/age-calculator.tsx`).

## 8. After the next deploy

1. **Google Search Console** (this is what gets the site into Google):
   - Check that the property for toolyverse.com is verified (the site supports the `GOOGLE_SITE_VERIFICATION` setting).
   - Submit `https://toolyverse.com/sitemap.xml` under Sitemaps.
   - Use URL Inspection → Request indexing for the home page and the most important pages: /pdf-editor, /compress-pdf, /compress-image-to-20kb, /gstr1-to-excel, /bank-statement-to-tally, /hindi-pdf-editor.
2. **Bing Webmaster Tools**: import the site from Search Console (one click) or verify with `BING_SITE_VERIFICATION`, then submit the sitemap.
3. **IndexNow**: run `npm run indexnow` after the deploy so Bing and others recrawl the changed pages.
4. **After 4–6 weeks**: export Search Console → Performance (Queries and Pages, last 3 months) and share it. The next round of changes can then follow what real visitors search for.

## 9. Checks after the changes

All changes in sections 4 and 5 were applied on 14 December 2026. Every changed tool and category carries `updated: '2026-12-14'`, so the sitemap gives Google and Bing a new date for exactly those pages. The changes are in commit 2577888 (SEO), and 464204c and 1ed5310 (the tool fixes in section 7), pushed to main on 14 December 2026.

**Tests and build** (in `toolyverse`):

| Check | Result |
|---|---|
| `npx vitest run` | 28 test files, 313 tests passed (includes the registry rules: title length, description length, unique titles and H1s, links to real pages; 3 of the tests are new and cover the bug fixes in section 7) |
| `npx tsc --noEmit` | No errors |
| `npx eslint` | No problems |
| `npm run build` | Built with no warnings or errors |

**Rendered pages** (production build of the final code on port 3100, read with a script): 57 pages: the home page, all 7 category pages, all 16 English and Hindi twin pages, every tool page changed here, and a few unchanged ones (typing test, QR code scanner, compress image to 20 KB, sign PDF, Tally XML import).

- Title, description, H1, canonical and Open Graph tags are present on every page; titles are 60 characters or less before " | Toolyverse".
- JSON-LD parses on every page. Every `@id` that a node points to (`#website`, `#org`, `#webpage`, `#app`, `#breadcrumb`) exists on the same page, so the broken publisher link is fixed.
- Each type has its required fields: WebPage or CollectionPage, WebApplication, BreadcrumbList (positions 1, 2, 3), FAQPage (each question with an answer), WebSite, Organization.
- Every FAQ question in the markup is also visible on the page, as Google's rules require. No answer still contains link markup.
- No rating, review or review-count fields anywhere.
- The 16 twin pages carry `hreflang` en-IN, hi-IN and x-default (the English page), in the page head and in the sitemap.
- Share pictures: the longest new H1 ("InScript Hindi keyboard chart for Mangal (Unicode)") fits on two lines in the picture.

**Sitemap and IndexNow**: the sitemap has 139 pages. The old IndexNow reading found no date for 21 of them; the new one reads all 139, with the same addresses in the same order. Category pages now show their own date (2026-12-14 for the six changed ones, the old date for Tally).

**Speed** (production build on this computer, five requests per page, after a first visit):

| Page | Time to first byte | HTML size (compressed) |
|---|---|---|
| Home | 25–47 ms | 400 KB (46 KB) |
| /compress-pdf | 14–16 ms | 109 KB (18 KB) |
| /hindi-compress-pdf | 15–16 ms | 123 KB (20 KB) |
| /pdf-tools | 15–22 ms | 161 KB (21 KB) |
| /gst-calculator | 13–24 ms | 113 KB (19 KB) |
| /typing-test | 13–25 ms | 125 KB (21 KB) |

These are fast because the database is on the same computer. On the live server the time depends on where the server and database are; check PageSpeed Insights for a few pages after the deploy.

**Not checked here** (needs the live site): Google's Rich Results Test or Schema Markup Validator on the live pages, Search Console's page indexing report, and speed on a real phone.

**Where the work differs from the plan above**:

- InScript chart H1: `InScript Hindi keyboard chart for Mangal (Unicode)`, because Mangal is a font, not a layout.
- QR code scanner: no change, as it already mentions pasting (section 5.5).
- Resize Image table: passport size, US visa and the 4 × 6 inch print, at 200 and 300 DPI. A signature row was left out: there is no single standard signature size.
- Number to Words: its FAQ on the largest number was wrong ("99,99,99,99,99,99,999 … up to the trillions"). The tool takes 18 digits and goes up to quadrillions; the answer now says so.
- Age Calculator: the "how the age is worked out" list ends with a worked example, computed with the tool's own code.
- Tool behaviour found while writing the text is listed in section 7 (items 3 to 6 are new). Items 1, 3 and 4 were then fixed in a separate session. The tests, type check, lint and build above were run again on the code with those fixes, and the changed pages (Age Calculator, Word Counter, Compress Image and others) were checked again on the production build. Item 6 was fixed after that; the tests, type check and lint pass with it too.

## 10. Sources

- Google India and Bing India results, 11–14 December 2026 (notes kept with the research).
- FAQ rich results ended on 7 May 2026: [Search Engine Land](https://searchengineland.com/google-to-no-longer-support-faq-rich-results-476957), [Search Engine Roundtable](https://www.seroundtable.com/google-drops-faq-rich-results-41298.html).
- TallyPrime's own Excel import: [TallyHelp – Import data using any Excel file](https://help.tallysolutions.com/import-data-using-any-excel-file); PDF bank statements: [TallyHelp – PDF bank statement import](https://help.tallysolutions.com/pdf-bank-statement-import).
- Bigha by state: [Housing.com](https://housing.com/news/bigha-all-about-land-area-measurement-unit), [Square Yards](https://squareyards.com/blog/1-bigha-in-square-feet), [Kotak](https://www.kotak.com/en/stories-in-focus/loans/home-loan/understanding-bigha-in-india-convert-to-square-feet-acres-and-hectares.html), [Aditya Birla Capital](https://www.adityabirlacapital.com/abc-of-money/what-is-bigha). The sources disagree for some states.
- Competitor pages read: image.pi7.org, convert.town/signature-resizer, ilovepdf.com, smallpdf.com/pdf-to-word, gstrecopro.in, labnol.org/upi, governmenttyping.com, numbersinwords.in, embedpdf.com.
