import { EDITOR_PAGES } from './editor-pages';
import { LANDING_PAGES } from './landing-pages';
import { QR_PAGES, QR_SCANNER, QR_TOOL } from './qr-pages';
import { TYPING_PAGES, TYPING_TOOL } from './typing-pages';
import { TALLY_PAGES, TALLY_TOOLS } from './tally-pages';
import { DOC_TOOLS } from './document-pages';
import { PHOTO_TOOLS } from './photo-pages';
import { HINDI_PAGES } from './hindi-pages';

/**
 * Every tool on Toolyverse: its address, what search engines see, the help text on its page
 * and the features an administrator can switch off. The code that does the work lives in
 * src/tools/<slug>.tsx; this file is plain data so both server and browser can read it.
 */

export type CategoryId = 'pdf' | 'image' | 'qr' | 'gst' | 'tally' | 'typing' | 'convert';

export interface Category {
  id: CategoryId;
  slug: string;
  name: string;
  /** Shown on the home page and category page. */
  blurb: string;
  title: string;
  description: string;
  intro: string;
  /** Catalogue mark: two letters printed on the drawer label. */
  mark: string;
  /** Help below the list of tools: which tool for which job. */
  sections?: Section[];
  /** Page heading when it should differ from the name. */
  h1?: string;
  faqs?: { q: string; a: string }[];
  /** When the page text last changed (YYYY-MM-DD), for the sitemap; CONTENT_UPDATED otherwise. */
  updated?: string;
}

export interface Feature {
  key: string;
  label: string;
  /** What switching it off removes, for the admin. */
  hint: string;
  default: boolean;
}

export interface Tool {
  slug: string;
  category: CategoryId;
  /** Catalogue number, printed next to the name. */
  no: number;
  name: string;
  /** One line under the name in lists. */
  short: string;
  /** <title>, under 60 characters. */
  title: string;
  /** Meta description, under 160 characters. */
  description: string;
  h1: string;
  intro: string;
  steps: string[];
  faqs: { q: string; a: string }[];
  features?: Feature[];
  /** File size limits in MB for visitors and for signed-in members; omitted for tools without files. */
  limits?: { publicMb: number; memberMb: number };
  related: string[];
  keywords: string[];
  /** Long-form help below the how-to: what search engines and careful readers both want. */
  sections?: Section[];
  /** Feature list for structured data (WebApplication.featureList). */
  featureList?: string[];
  /** This page runs another tool's code (landing pages that open the PDF editor). */
  opens?: string;
  /** For the PDF editor: which tool to open first once a file is loaded. */
  focus?: 'sign' | 'addtext' | 'edittext' | 'redact' | 'stamp' | 'ocr' | 'image' | 'forms';
  /**
   * Settings the opened tool starts with, for pages made for one search (for example
   * { kb: '20' } on "compress image to 20 KB"). Each tool reads the keys it knows.
   */
  preset?: Record<string, string>;
  /** Language of the page content when it is not English. */
  lang?: 'hi';
  /** The same page in other languages, for hreflang: { 'hi-IN': '/hindi-pdf-editor' }. */
  alternates?: Record<string, string>;
  /** When the page content last changed (YYYY-MM-DD), for the sitemap. */
  updated?: string;
}

/**
 * A block of long-form help. Paragraphs may contain [links](/path). List items written as
 * "Label: text" show the label in bold.
 */
export interface Section {
  h2: string;
  body?: string[];
  list?: string[];
  table?: { head: string[]; rows: string[][] };
  /** Example pictures (files in /public), shown after the text and listed in the image sitemap. `wide` takes the full row (charts). */
  images?: { src: string; alt: string; caption?: string; width: number; height: number; wide?: boolean }[];
  /** Files in /public offered as plain downloads, after the pictures. */
  downloads?: { href: string; label: string; note?: string }[];
}

/** Date the catalogue's text was last revised; pages without their own date use it. */
export const CONTENT_UPDATED = '2026-11-17';

export const CATEGORIES: Category[] = [
  {
    id: 'pdf',
    slug: 'pdf-tools',
    name: 'PDF tools',
    h1: 'Free PDF tools: edit, merge, compress, convert',
    updated: '2026-12-14',
    mark: 'Pd',
    blurb: 'Edit, merge, split, compress and sign PDFs without installing anything.',
    title: 'Free PDF Tools Online – Edit, Merge, Split, Compress',
    description: 'Edit text in a PDF, merge, split, compress, rotate and password-protect PDFs online. Free, no watermark, and your files never leave your browser.',
    intro:
      'Every PDF tool here works inside your browser. Your file is read on your own computer or phone and is never uploaded to us, which is why there is no upload wait and nothing to delete afterwards.',
    sections: [
      {
        h2: 'Which PDF tool do I need?',
        list: [
          'Change what the PDF says: the [PDF Editor](/pdf-editor) edits existing text, adds text and images, and fills forms.',
          'Sign it: [Sign PDF](/sign-pdf) places a drawn or uploaded signature, initials and the date.',
          'Too big to email or upload: [Compress PDF](/compress-pdf) shrinks the photos inside it, to a limit if you have one: [50 KB](/compress-pdf-to-50kb), [100 KB](/compress-pdf-to-100kb), [200 KB](/compress-pdf-to-200kb), [500 KB](/compress-pdf-to-500kb) or [1 MB](/compress-pdf-to-1mb).',
          'Several files into one: [Merge PDF](/merge-pdf); one file into several: [Split PDF](/split-pdf).',
          'Pages in the wrong order, or pages to remove: [Organize PDF](/organize-pdf) reorders, deletes and extracts pages; [Delete Pages from PDF](/delete-pages-from-pdf) goes straight to removing them.',
          'Pages sideways: [Rotate PDF](/rotate-pdf).',
          'Photos or screenshots into a PDF: [JPG to PDF](/jpg-to-pdf) or [PNG to PDF](/png-to-pdf); the other way: [PDF to JPG](/pdf-to-jpg) or [PDF to PNG](/pdf-to-png).',
          'Keep it private: [Protect PDF](/protect-pdf) adds a password, [Unlock PDF](/unlock-pdf) removes one you know, [Redact PDF](/redact-pdf) removes text for good.',
          'A scan you cannot select text in: [Edit Scanned PDF](/edit-scanned-pdf) recognises the text first.',
          'Edit it in Word: [PDF to Word](/pdf-to-word) turns the PDF, scanned or not, into an editable DOCX; tables into a spreadsheet: [PDF to Excel](/pdf-to-excel).',
        ],
      },
      {
        h2: 'Why nothing is uploaded',
        body: [
          'PDFs are often salary slips, bank statements, ID cards and contracts. Most online PDF sites copy them to their servers to work on them. Here the work happens in your browser, so the document never leaves your device and there is nothing to delete afterwards. The tools work the same on a phone, with no app to install and no watermark on the result.',
        ],
      },
    ],
    faqs: [
      { q: 'Are these PDF tools free?', a: 'Yes. Every PDF tool is free to use, with no sign-up and no watermark on the result. A free account raises the file size limit, which each tool shows next to its upload box.' },
      { q: 'Are my PDFs uploaded to a server?', a: 'No. Each PDF is opened and changed by your browser, on your own computer or phone. Nothing is sent to Toolyverse, so there is no upload wait and nothing to delete afterwards.' },
      { q: 'Can I use the PDF tools on my phone?', a: 'Yes. They work in Chrome, Safari and other current browsers on Android and iPhone, with no app to install. For detailed changes in the [PDF Editor](/pdf-editor), a bigger screen is easier.' },
    ],
  },
  {
    id: 'image',
    slug: 'image-tools',
    name: 'Image tools',
    h1: 'Free image tools: compress, resize, crop, convert',
    updated: '2026-12-14',
    mark: 'Im',
    blurb: 'Shrink, resize, crop and convert photos for forms, email and the web.',
    title: 'Free Image Tools Online – Compress, Resize, Crop, Convert',
    description: 'Compress JPG and PNG, resize to exact pixels or KB, crop and convert between JPG, PNG and WebP. Free and private: images stay on your device.',
    intro:
      'Government forms want a photo under 50 KB, email wants something smaller than 10 MB, websites want WebP. These tools do the job in the browser, with a preview before you download.',
    sections: [
      {
        h2: 'Which image tool do I need?',
        list: [
          'Too many KB for a form: [Compress Image](/compress-image), or start from the common limits: [10 KB](/compress-image-to-10kb), [20 KB](/compress-image-to-20kb), [30 KB](/compress-image-to-30kb), [50 KB](/compress-image-to-50kb), [100 KB](/compress-image-to-100kb), [200 KB](/compress-image-to-200kb).',
          'Exact pixels or centimetres: [Resize Image](/resize-image).',
          'Passport shape or a square profile picture: [Passport Size Photo](/passport-size-photo) or [Crop Image](/crop-image).',
          'A form photo with your name and the date under it: [Photo with Name and Date](/photo-with-name-and-date).',
          'A signature, thumb impression or declaration at exact pixels and KB: [Signature Resizer](/signature-resizer).',
          'Too few KB for a form’s minimum: [Increase Image Size in KB](/increase-image-size-in-kb).',
          'Wrong file type: [PNG to JPG](/png-to-jpg), [JPG to PNG](/jpg-to-png), [WebP to JPG](/webp-to-jpg), or any of them in [Convert Image](/convert-image).',
          'Several photos into one document: [JPG to PDF](/jpg-to-pdf).',
          'Text inside a picture: [Image to Text](/image-to-text) copies it out.',
        ],
      },
      {
        h2: 'Photos and signatures for online application forms',
        body: [
          'Recruitment, university and scholarship portals usually set three rules for the photo and the signature: the file type (almost always JPG), a size in KB, and sometimes the dimensions in pixels. A common pattern is a photo of 20 to 50 KB and a signature of 10 to 20 KB, but each notification sets its own numbers, so read it first.',
          'Work in this order for the sharpest result: crop to the face or signature, resize to the pixels asked for, then compress to the KB limit. [Signature Resizer](/signature-resizer) and [Photo with Name and Date](/photo-with-name-and-date) do all three in one step and keep the file between the minimum and maximum KB. Each step runs in your browser, so your photo and signature are never uploaded to Toolyverse.',
        ],
      },
    ],
    faqs: [
      { q: 'How do I reduce a photo to 50 KB or 20 KB for a form?', a: 'Open [Compress Image](/compress-image), choose To a size and type the limit, or start from the [20 KB](/compress-image-to-20kb) or [50 KB](/compress-image-to-50kb) page. If the form also gives the pixels, crop and [resize](/resize-image) the photo first, then compress it.' },
      { q: 'What is the difference between resizing and compressing?', a: 'Resizing changes the width and height in pixels. Compressing makes the file smaller in KB, normally at the same width and height. Forms often set both, so resize to the pixels first and compress to the KB limit last.' },
      { q: 'Are my photos uploaded?', a: 'No. Every image tool works in your browser, so photos, signatures and ID scans stay on your device. Nothing is sent to Toolyverse.' },
    ],
  },
  {
    id: 'gst',
    slug: 'gst-tools',
    name: 'GST tools',
    h1: 'Free GST tools: calculator, invoice, returns in Excel',
    updated: '2026-12-14',
    mark: 'Gs',
    blurb: 'Calculate GST, make invoices, convert GSTR-1 and 3B to Excel, reconcile returns and input tax credit.',
    title: 'GST Tools – Calculator, Invoice, GSTR-1/3B Excel, Reconcile',
    description: 'Free GST tools: calculator, GSTIN checker, invoice maker, GSTR-1/3B PDF to Excel, GSTR-1 vs 3B and GSTR-2B vs purchase register reconciliation. Nothing uploaded.',
    intro:
      'Tools for the GST work that comes up every day and at year end: tax on a price, checking a GSTIN, a clean tax invoice, and turning a year of GSTR-1, GSTR-3B and GSTR-2B files into checked, reconciled Excel workbooks. Returns are read in your browser and never uploaded.',
    sections: [
      {
        h2: 'Which GST tool for which job',
        list: [
          'Tax on a price: [GST Calculator](/gst-calculator) adds or removes GST at 5%, 18%, 40% or any rate and splits it into CGST and SGST or IGST.',
          'Is this GSTIN real-looking: [GSTIN Checker](/gstin-validator) checks the format, state code, PAN and check digit, for many numbers at once.',
          'Filed late: [GST Late Fee Calculator](/gst-late-fee-calculator) works out the late fee and the 18% interest for a late GSTR-3B or GSTR-1.',
          'Bill a customer: [GST Invoice Maker](/gst-invoice-generator) builds a tax invoice with HSN/SAC, the right tax split and the amount in words.',
          'A year of returns into Excel: [GSTR-1 to Excel](/gstr1-to-excel) and [GSTR-3B to Excel](/gstr3b-to-excel) read the filed return PDFs from the portal.',
          'Do the returns agree: [GSTR-1 vs GSTR-3B](/gstr1-vs-gstr3b) compares them month by month and table by table.',
          'Input tax credit statements: [GSTR-2B Merger](/gstr2b-merger) joins the monthly GSTR-2B Excel files into one.',
          'Is the credit in your books really there: [GSTR-2B vs Purchase Register](/gstr2b-vs-purchase-register) matches every bill with what suppliers reported.',
        ],
      },
      {
        h2: 'Year-end checks before the annual return',
        body: [
          'Download the filed GSTR-1 and GSTR-3B PDFs for the financial year from the GST portal and drop them all into the converters at once: each return is read, checked against its own totals, and placed in its month. The GSTR-1 vs GSTR-3B report then shows where declared sales and tax paid differ, which is the first thing to settle before the annual return. Your clients’ returns are read in your browser and are never uploaded.',
        ],
      },
    ],
    faqs: [
      { q: 'Are the GST tools free?', a: 'Yes, with no sign-up. A free account raises the file size limit of the return converters.' },
      { q: 'Do these tools log in to the GST portal?', a: 'No. Nothing here connects to the GST portal or asks for your login. You download the returns from the portal yourself, and the converters read those files in your browser, so client data is never uploaded.' },
      { q: 'Which GST rates do the tools use?', a: 'The rates in force since 22 September 2025: mainly 5% and 18%, with 40% for luxury and sin goods and 3% for gold. Any other rate, such as 12% or 28% for older bills, can be typed into the [GST Calculator](/gst-calculator).' },
    ],
  },
  {
    id: 'tally',
    slug: 'tally-journal-entry-generator',
    name: 'Tally tools',
    h1: 'Universal Tally Journal Entry Generator',
    mark: 'Ty',
    blurb: 'Journal entries in Excel, Excel to Tally XML, Tally XML to Excel, import checks and templates.',
    title: 'Tally Journal Entry Generator – Excel, XML Import & Export',
    description: 'Create Tally journal entries in Excel, convert Excel to Tally XML and Tally XML to Excel, check XML before import, and use 100+ templates. Free, nothing uploaded.',
    intro:
      'Everything between a spreadsheet and Tally in one place: write vouchers in an Excel-style sheet, turn any Excel or XML into Tally import files, open Tally exports in Excel, check a file before importing it, and start from more than a hundred ready accounting entries. All the tools work on files in your browser, for TallyPrime and Tally.ERP 9; nothing is uploaded and nothing connects to your Tally.',
    sections: [
      {
        h2: 'Which Tally tool for which job',
        list: [
          'Write entries yourself: the [Excel Journal Entry Creator](/tally-journal-entry-excel) for journal, payment, receipt, contra, sales, purchase and note vouchers, with cost centres and bill references.',
          'Start from a ready entry: [Journal Entry Templates](/tally-journal-entry-templates) for GST, TDS, payroll, depreciation, provisions, loans and intercompany entries.',
          'Entries already in a spreadsheet: the [Excel to Tally XML Converter](/excel-to-tally-xml-converter) matches your columns; for XML from other software, the [XML to Tally Converter](/xml-to-tally-converter).',
          'A bank statement: [Bank Statement to Tally](/bank-statement-to-tally) reads the PDF, Excel or CSV statement, checks every balance and makes payment, receipt and contra vouchers, with rules that pick the ledgers.',
          'Getting a file into Tally: [XML to Tally Import](/tally-xml-import) checks it, finds missing ledgers and duplicates, and prepares a clean file; [Tally Voucher Import](/tally-voucher-import) covers bulk vouchers from Excel.',
          'Getting data out of Tally: [Tally to XML Export](/tally-xml-export) and [Tally Voucher Export](/tally-voucher-export) filter an export down to what you need; the [Tally XML to Excel Converter](/tally-xml-to-excel-converter) opens any Tally XML as a workbook.',
          'Changing a Tally file: the [Tally XML Converter](/tally-xml-converter) renames ledgers and voucher types, changes the company and removes IDs.',
          'Checking a file: the [Tally XML Validator](/tally-xml-validator) lists every problem with its line number.',
        ],
      },
      {
        h2: 'Journal entries for every kind of transaction',
        body: [
          'The tools are not limited to simple two-line journals. A voucher can have any number of debit and credit lines, and the templates cover the entries accountants post every month: accruals, prepaid and outstanding expenses, provisions, depreciation, bad debts, rectification and reversal; input and output GST, set-off, reverse charge, TDS and TCS; bank charges, loans and EMI splits, cheque returns and exchange differences; salary provisions with PF, ESI and professional tax; asset purchase, capitalisation and disposal; and head office, branch and intercompany entries. Each is editable, and you can save your own.',
        ],
      },
      {
        h2: 'Excel and XML: how the pieces fit',
        table: {
          head: ['From', 'To', 'Tool'],
          rows: [
            ['Typing', 'Excel or Tally XML', '[Excel Journal Entry Creator](/tally-journal-entry-excel)'],
            ['Excel, XLS, CSV', 'Tally XML', '[Excel to Tally XML Converter](/excel-to-tally-xml-converter)'],
            ['Bank statement (PDF, Excel, CSV)', 'Tally XML', '[Bank Statement to Tally](/bank-statement-to-tally)'],
            ['Other software XML', 'Tally XML', '[XML to Tally Converter](/xml-to-tally-converter)'],
            ['Tally XML', 'Excel', '[Tally XML to Excel Converter](/tally-xml-to-excel-converter)'],
            ['Tally XML', 'Tally XML (renamed, other company)', '[Tally XML Converter](/tally-xml-converter)'],
            ['Tally XML', 'Checked import file', '[XML to Tally Import](/tally-xml-import)'],
          ],
        },
      },
      {
        h2: 'Tally versions',
        body: ['The XML follows Tally’s published import format, which TallyPrime and Tally.ERP 9 share for accounting vouchers. Choose the version when downloading: the TallyPrime setting adds the view tags TallyPrime writes itself, the Tally.ERP 9 setting leaves them out, and a custom setting lets you choose each tag.'],
        table: {
          head: ['Product', 'Releases', 'Status'],
          rows: [
            ['TallyPrime', '1.x to 7.x', 'Supported format; not yet tested against each release'],
            ['Tally.ERP 9', '6.x and earlier', 'Supported format (choose Tally.ERP 9); not yet tested against each release'],
            ['Tally 7.2 and older', 'pre-ERP', 'Not supported'],
          ],
        },
      },
      {
        h2: 'How the tools fit into your Tally work',
        list: [
          'Your books stay in your hands: the tools make and check files; you import them in Tally (Gateway of Tally → Import), after a backup.',
          'Missing ledgers and duplicates: export List of Accounts or the Day Book from Tally as XML and compare against it before importing.',
          'Private by design: spreadsheets and XML are read in your browser. Client data is never uploaded to us or anyone else.',
          'Next to GST work: the [GST tools](/gst-tools) turn GSTR-1, GSTR-3B and GSTR-2B returns into Excel for reconciliation with the books.',
        ],
      },
    ],
    faqs: [
      { q: 'Do these tools connect to Tally?', a: 'No. They read and write the Excel and XML files Tally imports and exports. You import the result in Tally yourself, which keeps every change to your books under your control.' },
      { q: 'Are the Tally tools free?', a: 'Yes, with no sign-up and no limit on entries. A free account only raises the file size limit and keeps your saved templates across devices.' },
      { q: 'Which voucher types are supported?', a: 'Journal, Payment, Receipt, Contra, Sales, Purchase, Debit Note and Credit Note, and custom types made from them (such as "Sales GST"), as accounting vouchers with ledgers and amounts.' },
      { q: 'How do I import the XML into TallyPrime?', a: 'Back up the company, then Gateway of Tally → Import → Transactions (Masters for ledgers), give the path of the file and press Enter. Tally.ERP 9: Import of Data → Vouchers.' },
      { q: 'Is my accounting data safe?', a: 'Files are processed in your browser and never uploaded. Drafts stay in your browser; templates you save go to your account only when you are signed in.' },
      { q: 'Are the templates accounting advice?', a: 'No. They are common examples to save typing. Review each entry against the facts and your accounting policies.' },
    ],
  },
  {
    id: 'qr',
    slug: 'qr-code-tools',
    name: 'QR code tools',
    h1: 'Free QR code tools: generators and scanner',
    updated: '2026-12-14',
    mark: 'Qr',
    blurb: 'QR codes for links, WiFi, UPI, WhatsApp and contacts, with or without your logo.',
    title: 'QR Code Tools – Free QR Code Generator & Makers',
    description: 'Free QR code makers for websites, WiFi, UPI payments, WhatsApp, vCards, Google reviews, menus and more. Add a logo, download PNG, SVG or PDF.',
    intro:
      'Every kind of QR code a shop, office or person needs, made in your browser. They are static codes: free, with no sign-up, no scan limits and no expiry date.',
    sections: [
      {
        h2: 'Which QR code do I need?',
        list: [
          'Any link or text, your own design: the [QR Code Generator](/qr-code-generator) does every type, [with a logo](/qr-code-generator-with-logo) or [without](/qr-code-generator-without-logo).',
          'Getting paid: [UPI QR code](/upi-qr-code-generator) for GPay, PhonePe, Paytm and BHIM.',
          'Guests and customers: [WiFi](/wifi-qr-code-generator), [menu](/menu-qr-code-generator), [Google review](/google-review-qr-code-generator) and [WhatsApp](/whatsapp-qr-code-generator) codes.',
          'Contact details: [vCard](/vcard-qr-code-generator) for a person, [Business](/business-qr-code-generator) for a shop or company.',
          'Places and profiles: [Google Maps](/google-maps-qr-code-generator), [Instagram](/instagram-qr-code-generator) and [YouTube](/youtube-qr-code-generator).',
          'Files and pages: [PDF](/pdf-qr-code-generator), [website link](/url-qr-code-generator) and [plain text](/text-qr-code-generator).',
          'Many at once and reading codes: the [Bulk QR Code Generator](/bulk-qr-code-generator) makes up to 500 from a list or Excel, and the [QR Code Scanner](/qr-code-scanner) reads a code from a picture, screenshot or camera.',
        ],
      },
      {
        h2: 'Free, and they never expire',
        body: [
          'Many QR sites make “dynamic” codes that point to their own server and stop working when a free trial ends. Codes made here hold your link or details inside the pattern itself, so they keep working without Toolyverse, for as long as what they point to exists. See the [Free QR Code Generator](/free-qr-code-generator) page for the difference.',
        ],
      },
    ],
    faqs: [
      { q: 'Can I use these QR codes for my business?', a: 'Yes, on products, packaging, menus, invoices and adverts. There is no fee, no sign-up, no watermark and no attribution needed.' },
      { q: 'Do the QR codes expire?', a: 'No. They are static codes: the link or details are stored in the pattern itself, so they keep working without Toolyverse for as long as what they point to exists.' },
      { q: 'Which file format should I download?', a: 'PNG for websites, WhatsApp and documents; SVG for printing and designers, since it stays sharp at any size; PDF for an A4 page ready to print; JPG for forms that only accept JPG.' },
    ],
  },
  {
    id: 'typing',
    slug: 'typing-tools',
    name: 'Typing tools',
    h1: 'Typing tests and practice in English and Hindi',
    updated: '2026-12-14',
    mark: 'Ty',
    blurb: 'English and Hindi typing tests and lessons, from beginner to professional.',
    title: 'Typing Tests & Practice – English and Hindi, Free',
    description: 'Free English and Hindi typing tests and lessons: SSC and railway exam practice, six levels, exercises, InScript and phonetic Hindi, and certificates.',
    intro:
      'Typing tests and lessons that run in your browser, in English and in Hindi. Measure your speed in a timed test, practise for an SSC or railway typing test in its own format, climb six levels from Beginner to Professional, or drill the keys and words that slow you down. No sign-up, and your progress stays on your device.',
    sections: [
      {
        h2: 'Which typing page do I need?',
        list: [
          'Measure your speed: the [Typing Test](/typing-test), a quick [1 Minute Typing Test](/one-minute-typing-test), a [Typing Speed Test](/typing-speed-test) on paragraphs, or the exam-style [5 Minute Typing Test](/five-minute-typing-test).',
          'Government exams: [SSC CHSL](/ssc-chsl-typing-test), [SSC DEST](/ssc-dest-typing-test) and [RRB NTPC](/rrb-ntpc-typing-test) practice in each exam’s format, and the [Government Typing Test](/government-typing-test) guide to the rest.',
          'English: the [English Typing Test](/english-typing-test) and [English Typing Practice](/english-typing-practice) in six levels.',
          'Hindi: the [Hindi Typing Test](/hindi-typing-test) and [Hindi Typing Practice](/hindi-typing-practice), with InScript, phonetic or your own keyboard, a printable [InScript Keyboard Chart](/inscript-keyboard-chart), and [Krutidev vs Unicode](/krutidev-vs-unicode) explained.',
          'Starting out: [Typing Practice for Beginners](/typing-practice-for-beginners), the [Typing Finger Chart](/typing-finger-chart) for where your hands go, then the [Typing Exercises](/typing-exercises) for each keyboard row and your weak letters.',
          'Words you use at work: [English](/english-keyword-typing-practice) and [Hindi](/hindi-keyword-typing-practice) keyword practice.',
          'Guides: [How to Type in Hindi](/how-to-type-in-hindi), [How to Increase Typing Speed](/how-to-increase-typing-speed) and [Average Typing Speed](/average-typing-speed).',
        ],
      },
      {
        h2: 'How speed and accuracy are measured',
        body: [
          'A word is five characters, spaces included. Net WPM counts only the characters you typed correctly; gross WPM counts everything you typed; accuracy is the share typed correctly. Hindi is counted the same way in Unicode characters, so a vowel sign or a halant is a character too. Every test runs in your browser, and nothing you type is sent anywhere.',
        ],
      },
    ],
    faqs: [
      { q: 'Is the Hindi typing test in Mangal font?', a: 'It uses Unicode Hindi, which is what exam notices mean by typing "in Mangal font": Mangal is a Unicode font. Type with InScript, phonetic Roman letters or your own Hindi keyboard. Krutidev is a different, older system; see [Krutidev vs Unicode](/krutidev-vs-unicode).' },
      { q: 'Do I need to sign up?', a: 'No. Every test and lesson works without an account, and your progress is kept in your browser on this device.' },
      { q: 'Which test is closest to a government typing exam?', a: 'The exam pages: [SSC CHSL](/ssc-chsl-typing-test) and [RRB NTPC](/rrb-ntpc-typing-test) give a 10-minute passage checked against the exam speed, and [SSC DEST](/ssc-dest-typing-test) counts key depressions an hour. The [5 Minute Typing Test](/five-minute-typing-test) is a shorter rehearsal.' },
    ],
  },
  {
    id: 'convert',
    slug: 'converters',
    name: 'Converters',
    h1: 'Free online converters: units, words, age, text',
    updated: '2026-12-14',
    mark: 'Cv',
    blurb: 'Units, numbers in words, ages and text, converted instantly.',
    title: 'Free Online Converters – Units, Number to Words, Age, Text',
    description: 'Convert units, write numbers in words in Indian or international style, calculate exact age and change text case. Quick, free and ad-light.',
    intro: 'Quick answers to everyday conversion questions, with the working shown where it helps.',
    sections: [
      {
        h2: 'What each converter is for',
        list: [
          'Measurements: [Unit Converter](/unit-converter) covers length, weight, area, volume and temperature, including Indian land units such as gaj, bigha and guntha.',
          'Amounts for cheques and invoices: [Number to Words](/number-to-words) writes rupees and paise in lakh and crore, or in millions.',
          'Eligibility and dates: [Age Calculator](/age-calculator) gives the exact age on any date, such as an exam’s cut-off date.',
          'Text in the wrong case: [Case Converter](/case-converter) switches between UPPER, lower, Title and Sentence case.',
          'Word limits: [Word Counter](/word-counter) counts words, characters and reading time as you type, in English or Hindi.',
        ],
      },
      {
        h2: 'Answers you can check',
        body: [
          'Each converter shows how it got the answer where that matters: which bigha size is used, how calendar months are counted in an age, which small words stay lower-case in a title. Everything is worked out in your browser as you type, so results appear at once and nothing you enter is sent anywhere.',
        ],
      },
    ],
    faqs: [
      { q: 'How many square feet are in a bigha?', a: 'It depends on the state, and sometimes on the district: 14,400 in West Bengal and Assam, 27,225 where Rajasthan measures with the 165-foot chain, 9,075 in Delhi and Haryana, and about 6,806 in Uttarakhand. In the [Unit Converter](/unit-converter) you choose your state’s size, or type the size used in your village.' },
      { q: 'How do I write an amount in words for a cheque?', a: 'Type it into [Number to Words](/number-to-words) with Rupees chosen: 1,50,000 becomes "Rupees One Lakh Fifty Thousand Only", ready to copy.' },
      { q: 'Is what I type sent anywhere?', a: 'No. Every converter works out the answer in your browser as you type, so nothing you enter leaves your device.' },
    ],
  },
];

export const TOOLS: Tool[] = [
  // ---- PDF ---------------------------------------------------------------------------------------
  {
    slug: 'pdf-editor',
    category: 'pdf',
    no: 1,
    name: 'PDF Editor',
    short: 'Change the text in a PDF, add images, sign and fill forms',
    title: 'PDF Editor: Edit PDF Text Online Free, No Upload',
    description: 'Free online PDF editor that changes the existing text. Add text, images and signatures, fill forms, OCR scans. Runs in your browser: no upload, no watermark.',
    h1: 'PDF Editor: edit PDF text online, free',
    intro:
      'Click any line of a PDF and type. The editor removes the old words and writes yours in the same font where the PDF allows, moving the rest of the paragraph along. Add text, images, signatures, highlights and form fields, fix scanned pages with OCR, then download a normal PDF. Everything happens in your browser: the file is never uploaded.',
    steps: [
      'Open your PDF with the button above or drop it on the editor. It is read on your device, not uploaded.',
      'Choose Edit Text and click the words you want to change, or pick another tool: Add Text, Sign, Highlight, Image, Whiteout, Draw, Shapes, Form or Stamp.',
      'Press Download PDF. Your changes are written into a normal PDF that opens anywhere, with no watermark.',
    ],
    sections: [
      {
        h2: 'What you can do with this PDF editor',
        list: [
          'Edit existing text: change words, numbers, dates and whole paragraphs; the text reflows and keeps its font, size and colour where the PDF includes them.',
          'Add text: type anywhere on the page in the font, size and colour you choose, including Hindi.',
          'Sign: draw or upload your signature once, save it, and drop it on any page with a click; add initials, today’s date, ticks and crosses. See [Sign PDF](/sign-pdf).',
          'Fill and create forms: type into a PDF’s own form fields, or add text fields and check boxes to a PDF that has none. See [Fill PDF form](/fill-pdf-form).',
          'Scanned PDFs: recognise the text of scans and photos (OCR, English and Hindi) so it can be searched, copied and edited. See [Edit scanned PDF](/edit-scanned-pdf).',
          'Images: add photos, logos and stamps; move, resize, replace or delete pictures that are already in the PDF. See [Add image to PDF](/add-image-to-pdf).',
          'Mark up: highlight, underline and strike out text, draw freehand, add shapes, arrows, links, tables and sticky-note comments.',
          'Redact and clean: black out text so it is removed from the file for good, find and redact phone numbers, emails and ID numbers, and strip hidden data. See [Redact PDF](/redact-pdf).',
          'Pages: rotate, reorder, delete, duplicate and insert pages, combine files, split one PDF into several, and add headers, footers, page numbers and watermarks. See [Watermark PDF](/watermark-pdf).',
          'Save and share: password-protect the result, make it smaller, print it, or export pages as JPG/PNG pictures or plain text.',
        ],
      },
      {
        h2: 'How editing the existing text works',
        body: [
          'Most online editors can only put a white box over old text and type on top, so the old words stay in the file and the new ones never quite match. This editor changes the text itself: it removes the original characters from the page content and writes the new ones in the same place.',
          'Where the PDF carries the font, the new text uses that exact font. When a letter is missing from the embedded font (PDFs often include only the characters they use), a close match is chosen and you can see and change it. Paragraphs reflow as you type, so lines stay in their column.',
          'Hindi and other Devanagari text is shaped properly, with joined letters and matras in the right place, both on screen and in the downloaded PDF.',
        ],
      },
      {
        h2: 'Your PDF never leaves your device',
        body: [
          'The editor is a program that runs in your browser tab. Your file is opened from your own disk and the finished PDF is saved back to it; nothing is sent to Toolyverse or anyone else. That is why it is fast even on large files, why it works for confidential documents such as contracts, salary slips, bank statements and ID proofs, and why there is nothing to delete afterwards.',
          'If you turn on auto-save, a copy of your work is kept in your browser’s own storage on this device, so you can close the tab and continue later. You can switch it off at any time.',
        ],
      },
      {
        h2: 'How it compares',
        table: {
          head: ['', 'Toolyverse PDF Editor', 'Typical upload-based online editors', 'Desktop PDF software'],
          rows: [
            ['Change the existing text', 'Yes, in the original font where available', 'Often only cover it and type on top', 'Yes'],
            ['Where your file goes', 'Stays on your device', 'Uploaded to their servers', 'Stays on your computer'],
            ['Price', 'Free; free account for bigger files', 'Free tier with daily limits, then subscription', 'Paid licence or subscription'],
            ['Watermark on the result', 'Never', 'Sometimes on free plans', 'No'],
            ['Install', 'Nothing; any modern browser', 'Nothing', 'Install and update the program'],
            ['Hindi text', 'Shaped correctly', 'Varies', 'Varies'],
          ],
        },
      },
      {
        h2: 'Works on Windows, Mac, Linux, Android and iPhone',
        body: [
          'Use it in Chrome, Edge, Firefox or Safari on any computer. It also works on phones and tablets; for detailed edits a larger screen is easier. There is no app to install and no account needed; a [free account](/signup) raises the file size limit and keeps your saved signatures on every device you log in on.',
        ],
      },
    ],
    faqs: [
      { q: 'Is this PDF editor really free?', a: 'Yes. Every editing feature is free, there is no trial and no watermark. A free account only raises the file size limit and saves your signatures and details across devices.' },
      { q: 'Can I really change the existing text, not just cover it?', a: 'Yes. The old words are removed from the page and the new ones are written in their place, in the same font when the PDF includes it. If the font is missing a letter, a close match is used.' },
      { q: 'Is my document uploaded anywhere?', a: 'No. The editor runs entirely in your browser. Closing the tab removes it unless you turned on auto-save, which keeps a copy only in your own browser.' },
      { q: 'Does it work with scanned PDFs?', a: 'Yes. Use "Recognise text (OCR)" from the File menu first; the scanned words, in English or Hindi, then become searchable and editable.' },
      { q: 'Is there a watermark on the result?', a: 'No. The downloaded PDF contains only your document and your changes.' },
      { q: 'Can I edit a password-protected PDF?', a: 'Yes, if you know the password: the editor asks for it when you open the file. You can keep the protection, change it or remove it when you download.' },
      { q: 'Can I edit Hindi text in a PDF?', a: 'Yes. Hindi text can be edited and added, and are shaped correctly in the downloaded file. There is also a [Hindi version of this page](/hindi-pdf-editor).' },
      { q: 'How big a PDF can I edit?', a: 'Up to 25 MB without an account and 100 MB with a free account. Long documents with hundreds of pages work; very large scans are slower on older phones.' },
      { q: 'Will the edited PDF open in Adobe Reader and on phones?', a: 'Yes. The result is a standard PDF that opens in Adobe Acrobat Reader, browsers, phones and every other PDF viewer.' },
      { q: 'Can I undo a change?', a: 'Yes. Every change can be undone and redone (Ctrl+Z and Ctrl+Y), and the original file on your disk is never changed.' },
    ],
    featureList: [
      'Edit existing PDF text in the original font',
      'Add text, images, shapes and links',
      'Sign PDF with saved signatures, initials and date',
      'Fill and create PDF form fields',
      'OCR for scanned PDFs in English and Hindi',
      'Secure redaction and hidden data removal',
      'Rotate, reorder, delete, combine and split pages',
      'Headers, footers, page numbers and watermarks',
      'Password protection and compression',
      'Works offline in the browser, no upload',
    ],
    alternates: { 'hi-IN': '/hindi-pdf-editor' },
    features: [
      { key: 'editText', label: 'Edit existing text', hint: 'Edit Text tool', default: true },
      { key: 'sign', label: 'Sign and saved signatures', hint: 'Sign menu: signatures, initials, date, ticks, saved details', default: true },
      { key: 'forms', label: 'Form fields', hint: 'Adding text fields and check boxes', default: true },
      { key: 'ocr', label: 'Text recognition (OCR)', hint: 'Recognise text on scanned pages', default: true },
      { key: 'redact', label: 'Redaction and privacy', hint: 'Secure redaction, find and redact, hidden data clean-up', default: true },
      { key: 'protect', label: 'Password protection', hint: 'Protect with a password', default: true },
      { key: 'combine', label: 'Combine and split', hint: 'Combine files, split into several files, add PDF', default: true },
      { key: 'export', label: 'Export as pictures or text', hint: 'Pages as PNG/JPG, text only, smaller file', default: true },
      { key: 'print', label: 'Print', hint: 'Print button and Ctrl+P', default: true },
    ],
    limits: { publicMb: 25, memberMb: 100 },
    related: ['sign-pdf', 'fill-pdf-form', 'edit-scanned-pdf', 'merge-pdf', 'compress-pdf'],
    keywords: ['pdf editor', 'edit pdf', 'edit pdf online', 'edit pdf text', 'pdf editor free', 'online pdf editor', 'free pdf editor no watermark', 'pdf editor online free', 'edit text in pdf', 'pdf editor without uploading'],
  },
  {
    slug: 'merge-pdf',
    category: 'pdf',
    no: 2,
    alternates: { 'hi-IN': '/hindi-merge-pdf' },
    updated: '2026-12-14',
    name: 'Merge PDF',
    short: 'Join several PDFs into one, in the order you want',
    title: 'Merge PDF Online – Combine PDF Files Free, No Upload',
    description: 'Combine several PDF files into one document. Drag to reorder, add images too. Free, no sign-up, and files are merged on your own device.',
    h1: 'Merge PDF files into one',
    intro: 'Put several PDFs, and photos if you like, into one file. Reorder them before joining; form fields stay fillable in the merged copy.',
    steps: ['Add your PDF files (or drop them on the box).', 'Move them up or down until the order is right.', 'Press Merge and download the combined PDF.'],
    faqs: [
      { q: 'How many files can I merge?', a: 'As many as your device can hold in memory; dozens of ordinary PDFs are fine. The size limit per file is shown next to the box.' },
      { q: 'Can I merge a password-protected PDF?', a: 'Remove the password first with [Unlock PDF](/unlock-pdf) (you need to know it), then merge.' },
      { q: 'Will links and form fields survive?', a: 'Form fields do. Bookmarks from the separate files are not combined into one table of contents.' },
      { q: 'Can I merge JPG photos and PDFs together?', a: 'Yes. Add the pictures alongside the PDFs; each picture becomes a page at its place in the list.' },
      { q: 'Does merging reduce the quality?', a: 'No. Pages are copied as they are, so text stays sharp and scans keep their resolution.' },
      { q: 'How do I merge PDFs on my phone?', a: 'Open this page in Chrome or Safari, tap the box to pick the files, put them in order and tap Merge. The merged PDF is saved with your downloads.' },
    ],
    sections: [
      {
        h2: 'How to merge PDF files in the right order',
        list: [
          'Add the files: choose them all at once, or drop them on the box. You can add more before merging.',
          'Set the order: move each file up or down. The first file in the list becomes the first pages of the result.',
          'Add photos too: a JPG or PNG, such as a photo of a signed page, becomes a page of its own.',
          'Merge and download: you get one PDF with every page, in the order you set.',
        ],
      },
      {
        h2: 'What people combine PDFs for',
        list: [
          'Applications and admissions: the form, ID proof, mark sheets and certificates as one upload.',
          'Accounts and tax: a year of bank statements, purchase bills or GST returns in one file for your CA.',
          'Office documents: a cover letter, quotation and terms sent as a single attachment.',
          'Scans: pages scanned one at a time on a phone or printer, joined into one document.',
          'Study material: chapter PDFs or class notes combined into one book.',
        ],
      },
      {
        h2: 'After merging',
        body: [
          'Open the result and check the order and page count. If it is too big to email or upload, make it smaller with [Compress PDF](/compress-pdf). To take a page out again, or to send only some pages, use [Split PDF](/split-pdf); to turn sideways pages upright, use [Rotate PDF](/rotate-pdf).',
          'The files are joined in your browser and never uploaded, so salary slips, statements and ID documents stay on your device. There is no sign-up and no watermark.',
        ],
      },
    ],
    limits: { publicMb: 25, memberMb: 100 },
    related: ['split-pdf', 'compress-pdf', 'jpg-to-pdf', 'pdf-editor'],
    keywords: ['merge pdf', 'combine pdf', 'join pdf files', 'pdf merger'],
  },
  {
    slug: 'split-pdf',
    category: 'pdf',
    no: 3,
    updated: '2026-12-14',
    name: 'Split PDF',
    short: 'Cut a PDF into several files by pages or ranges',
    title: 'Split PDF Online – Extract Pages or Split Every N Pages',
    description: 'Split a PDF every few pages, by page ranges such as 1-3, 4-8, or one file per page. Free, private, and downloaded together as a ZIP.',
    h1: 'Split a PDF into several files',
    intro: 'Choose how to cut: every N pages, one file per page, or your own ranges. You see exactly which files you will get before you download.',
    steps: ['Open the PDF.', 'Pick every N pages, every page, or type ranges like 1-3, 4-8, 9-.', 'Download the parts, together in one ZIP.'],
    faqs: [
      { q: 'How do I take out just a few pages?', a: 'Choose "By page ranges", type the pages you want (for example 4-6) and leave "the pages not listed" unticked. You get one PDF with only those pages.' },
      { q: 'What does 9- mean?', a: 'From page 9 to the last page.' },
      { q: 'Can I split a scanned PDF?', a: 'Yes. Scanned pages are split like any others. To make the parts smaller, run them through [Compress PDF](/compress-pdf) afterwards.' },
      { q: 'How do I join the parts again?', a: 'Use [Merge PDF](/merge-pdf): add the parts in the order you want and download one file.' },
      { q: 'Is there a limit on pages or parts?', a: 'No. Split a PDF of any length into as many parts as you need. The only limit is the file size, shown next to the box, and a free account raises it.' },
      { q: 'Is it free and private?', a: 'Yes. The PDF is split in your browser and never uploaded. There is no sign-up and no watermark.' },
    ],
    sections: [
      {
        h2: 'Three ways to split a PDF',
        table: {
          head: ['Choose', 'You get', 'Example'],
          rows: [
            ['Every N pages', 'Equal parts of N pages each', 'A 30-page statement split every 10 pages gives three PDFs of 10 pages'],
            ['Every page', 'One PDF per page', 'A set of certificates, each as its own file'],
            ['Page ranges', 'One PDF for each range you type', '1-3, 4-8, 9- gives three PDFs; 9- means page 9 to the end'],
          ],
        },
      },
      {
        h2: 'How to extract pages from a PDF',
        list: [
          'Open the PDF and choose “By page ranges”.',
          'Type the pages to keep, for example 4-6.',
          'Leave “the pages not listed” unticked, so only the pages you typed are saved.',
          'Download: you get one PDF with just those pages. Several ranges come together in one ZIP.',
        ],
        body: ['To pick pages by looking at them instead of typing numbers, use [Extract Pages from PDF](/extract-pages-from-pdf): click the pages you want and download them as one PDF.'],
      },
      {
        h2: 'When splitting helps',
        list: [
          'Upload limits: a portal that takes 2 MB per file. Split a long scan into parts that fit, or keep only the pages it asks for.',
          'Bank statements: take out the months a bank, landlord or visa office wants, and leave the rest out.',
          'Sharing: send each customer only their own invoice from one long print-out.',
          'Books and notes: one PDF per chapter for students or colleagues.',
        ],
        body: ['You see the list of files you will get before you download, with the pages in each. Nothing is redrawn: text and scans stay exactly as they were, and each part holds only its own pages, with no hidden copies of the others.'],
      },
    ],
    limits: { publicMb: 25, memberMb: 100 },
    related: ['merge-pdf', 'extract-pages-from-pdf', 'organize-pdf', 'compress-pdf'],
    keywords: ['split pdf', 'split pdf into multiple files', 'separate pdf pages', 'pdf splitter'],
  },
  {
    slug: 'compress-pdf',
    category: 'pdf',
    no: 4,
    alternates: { 'hi-IN': '/hindi-compress-pdf' },
    updated: '2026-12-14',
    name: 'Compress PDF',
    short: 'Make a PDF smaller for email and upload limits',
    title: 'Compress PDF Online – Reduce PDF File Size Free',
    description: 'Reduce PDF file size online: compress to a limit such as 100 KB or 200 KB, or choose balanced or strong compression. Text stays sharp; free and private.',
    h1: 'Compress PDF: reduce the file size',
    intro:
      'Most of a large PDF is usually its photos and scans. This tool redraws them at a sensible resolution and quality, while text and drawings are left exactly as they are. Give it the size limit of the portal you are uploading to, such as 100 KB or 200 KB, and it finds the best quality that fits.',
    steps: ['Open the PDF.', 'Choose To a size and type the limit (for example 100 KB), or choose Balanced (screen quality) or Strong (smallest, for email).', 'Compare the sizes and download.'],
    faqs: [
      { q: 'Why did my file not get much smaller?', a: 'If the PDF has no photos, or they are already small, there is little to gain: text and vector drawings are already compact.' },
      { q: 'Does compression blur the text?', a: 'No. Only photos and scanned page images are reduced; real text is untouched.' },
      {
        q: 'Can I compress a PDF to 100 KB or 200 KB?',
        a: 'Yes, when most of the size is photos or scans: choose To a size and type the limit, or start from [50 KB](/compress-pdf-to-50kb), [100 KB](/compress-pdf-to-100kb), [200 KB](/compress-pdf-to-200kb), [500 KB](/compress-pdf-to-500kb) or [1 MB](/compress-pdf-to-1mb). Any other limit, such as 300 KB, can be typed in the same box. If even the smallest setting is too big, keep only the pages that are needed with [Split PDF](/split-pdf), or scan again at a lower resolution.',
      },
      { q: 'Is the compressed PDF still searchable?', a: 'Yes. Text stays real text, so you can still search, select and copy it, and it prints as sharp as before.' },
      { q: 'Can I compress a password-protected PDF?', a: 'Remove the password first with [Unlock PDF](/unlock-pdf), compress it, and add a password again with [Protect PDF](/protect-pdf) if you need one.' },
    ],
    sections: [
      {
        h2: 'How much smaller will my PDF get?',
        table: {
          head: ['Kind of PDF', 'What to expect'],
          rows: [
            ['Scanned documents', 'Usually the biggest saving, often half the size or more, because every page is a photo'],
            ['Phone photos saved as PDF', 'Large savings: phone photos have far more pixels than a page needs'],
            ['Reports with charts and photos', 'A moderate saving: the photos shrink, while text and charts are already compact'],
            ['Text-only PDFs (from Word, invoices)', 'Little or nothing: there is nothing heavy to reduce'],
          ],
        },
      },
      {
        h2: 'To a size, Balanced or Strong?',
        body: [
          'To a size is for upload limits. It tries settings from gentle to strong and keeps the gentlest one that brings the file under your limit, so the result is as sharp as the limit allows. The limit is counted as 1,000 bytes per KB, so the file passes whether the portal counts a KB as 1,000 or 1,024 bytes.',
          'Balanced redraws each photo at up to 1,600 pixels on its longer side, at JPEG quality 72%. On screen and in ordinary prints it looks the same as the original. Strong goes down to 1,000 pixels and quality 55%: what email attachments usually need. Small print inside scanned pages can look softer, so zoom in on the result before you send it.',
          'A photo that would not get smaller is left as it was, and the tool tells you how many photos it reduced and by how much the file shrank.',
        ],
      },
      {
        h2: 'Getting a PDF under an upload limit',
        list: [
          'Use To a size with the limit the portal gives: it finds the best quality that fits.',
          'Send only what is asked for: take the needed pages out with [Split PDF](/split-pdf).',
          'Scan smarter: 150 to 200 dpi in greyscale is plenty for documents; a 600 dpi colour scan is many times larger.',
          'Phone photos: shrink them with [Compress Image](/compress-image), then make the PDF with [JPG to PDF](/jpg-to-pdf).',
          'Several documents: [merge](/merge-pdf) them first and compress the merged file once.',
        ],
        body: ['The PDF is rewritten in your browser and never uploaded, so bank statements, ID proofs and contracts stay on your device. Text and layout are kept exactly; only the photos are re-encoded.'],
      },
    ],
    limits: { publicMb: 25, memberMb: 150 },
    related: ['compress-pdf-to-50kb', 'compress-pdf-to-100kb', 'compress-pdf-to-200kb', 'merge-pdf', 'compress-image'],
    keywords: ['compress pdf', 'reduce pdf size', 'pdf compressor', 'shrink pdf', 'compress pdf to a specific size', 'reduce pdf size in kb'],
  },
  {
    slug: 'rotate-pdf',
    category: 'pdf',
    no: 5,
    updated: '2026-12-14',
    name: 'Rotate PDF',
    short: 'Turn pages that are sideways or upside down',
    title: 'Rotate PDF Online – Rotate Pages and Save Free',
    description: 'Rotate all pages or just one page of a PDF by 90 or 180 degrees and save it the right way up, on a computer or phone. Free, no upload, no watermark.',
    h1: 'Rotate PDF pages and save them',
    intro: 'Fix scans that came out sideways. Turn every page at once or only the ones that need it, then save the PDF the right way up.',
    steps: ['Open the PDF.', 'Turn all pages, or click the arrows under a single page.', 'Download the rotated PDF.'],
    faqs: [
      { q: 'Is the rotation permanent?', a: 'Yes, the saved PDF opens with the pages turned in every PDF reader.' },
      { q: 'Can I rotate just one page?', a: 'Yes. Use the arrows under that page; the other pages stay as they are.' },
      { q: 'Why do my pages turn back when I open the PDF again?', a: 'Rotating in a PDF reader, such as Rotate View in Adobe Reader or the rotate button in a browser, only turns your view and is not saved. Here the new orientation is written into the file, so the pages open the right way up for everyone.' },
      { q: 'Can I rotate a page by 45 degrees or any other angle?', a: 'No. PDF pages turn in quarter turns only: 90° left, 90° right or 180°. A page that is slightly crooked has to be scanned or photographed again.' },
      { q: 'How do I change a landscape page to portrait?', a: 'Turn it 90° with the arrows under that page: it becomes portrait-shaped and everything on it turns with it. This fixes scans that came out sideways; a page laid out across its width, such as a wide table, will then read sideways, as it would on paper.' },
      { q: 'Can I rotate PDF pages on my phone?', a: 'Yes. Open this page in Chrome or Safari, choose the PDF, tap the arrows under the pages to turn and download. The rotated PDF is saved with your downloads.' },
      { q: 'Is my PDF uploaded?', a: 'No. The pages are turned in your browser and the PDF never leaves your device. There is no sign-up and no watermark.' },
    ],
    limits: { publicMb: 25, memberMb: 100 },
    sections: [
      {
        h2: 'Turning one page or the whole document',
        list: [
          'All pages: Left, Right or 180° at the top turns every page together, for a scan fed in the wrong way round.',
          'Single pages: the arrows under a thumbnail turn only that page, for a landscape table inside a portrait report.',
          'Pages already saved sideways: the turn is added to the page’s current rotation, so they come back upright.',
        ],
        body: [
          'The pages are not redrawn: the PDF records the new orientation, so text stays selectable and nothing loses quality. To delete or reorder pages as well, use [Organize PDF](/organize-pdf), or take pages out with [Split PDF](/split-pdf).',
        ],
      },
    ],
    related: ['organize-pdf', 'split-pdf', 'merge-pdf'],
    keywords: ['rotate pdf', 'turn pdf pages', 'rotate pdf pages and save', 'rotate one page in pdf', 'rotate pdf landscape to portrait'],
  },
  {
    slug: 'organize-pdf',
    category: 'pdf',
    no: 111,
    updated: '2026-12-09',
    name: 'Organize PDF',
    short: 'Reorder, delete, rotate and extract PDF pages',
    title: 'Organize PDF Pages Online – Reorder, Delete, Extract',
    description: 'Rearrange PDF pages by dragging them, delete the pages you do not need, turn sideways ones and save chosen pages as a new PDF. Free, no upload.',
    h1: 'Organize the pages of a PDF',
    intro:
      'See every page of the PDF at once and put it in order: drag pages into place, delete the ones you do not need, turn the sideways ones and pick out the pages to save as a new file. Nothing changes until you download, and the PDF never leaves your device.',
    steps: ['Open the PDF: every page is shown as a small picture.', 'Drag pages into order, click pages to select them, then delete or rotate them.', 'Download the new PDF, or only the selected pages.'],
    faqs: [
      { q: 'How do I delete pages from a PDF?', a: 'Click the pages to remove so they are selected, and press Delete selected (or use ✕ under a page). Deleted pages stay greyed out and can be put back until you download. See [Delete Pages from PDF](/delete-pages-from-pdf).' },
      { q: 'Can I change the order of pages on a phone?', a: 'Yes. Dragging works with a mouse; on a phone, use the ← and → arrows under each page to move it one place at a time. See [Rearrange PDF Pages](/rearrange-pdf-pages).' },
      { q: 'How do I save only some pages as a new PDF?', a: 'Select those pages and press “Only the selected”, or open [Extract Pages from PDF](/extract-pages-from-pdf), which is set up for exactly that.' },
      { q: 'Does it lower the quality?', a: 'No. Pages are copied as they are, so text stays sharp and selectable and scans keep their resolution. Deleting pages also makes the file smaller.' },
      { q: 'Are links, bookmarks and form fields kept?', a: 'Links between the pages you keep still work, and links to deleted pages are removed. Bookmarks are not carried over, and form fields keep what they show but can no longer be filled in, so finish a form with [Fill PDF Form](/fill-pdf-form) before you rearrange it.' },
    ],
    sections: [
      {
        h2: 'What you can do with the pages',
        table: {
          head: ['To', 'Do this'],
          rows: [
            ['Change the order', 'Drag a page to its new place, or use ← and → under it'],
            ['Delete pages', 'Click to select them and press Delete selected, or ✕ under one page'],
            ['Turn sideways pages', '↻ under a page, or select several and press Rotate selected'],
            ['Keep only some pages', 'Select them and download only the selected pages'],
            ['Put a scan the right way round', 'Reverse order, for pages scanned last to first'],
          ],
        },
      },
      {
        h2: 'When it helps',
        list: [
          'Upload limits: send a portal only the pages it asks for, which also makes the file smaller.',
          'Scans out of order: a stack fed into the scanner the wrong way, or double-sided pages scanned in two runs.',
          'Blank or extra pages: delete the empty backs of single-sided originals.',
          'Bank statements and bills: keep the months or pages someone asks to see.',
        ],
        body: [
          'To join several PDFs first, use [Merge PDF](/merge-pdf); to cut one into many files, [Split PDF](/split-pdf). Everything happens in your browser: the PDF is not uploaded and the result has no watermark.',
        ],
      },
    ],
    limits: { publicMb: 25, memberMb: 100 },
    related: ['delete-pages-from-pdf', 'rearrange-pdf-pages', 'extract-pages-from-pdf', 'merge-pdf', 'split-pdf'],
    keywords: ['organize pdf', 'organize pdf pages', 'reorder pdf pages', 'delete pages from pdf', 'remove pages from pdf', 'rearrange pdf pages', 'extract pages from pdf'],
  },
  {
    slug: 'jpg-to-pdf',
    category: 'pdf',
    no: 6,
    alternates: { 'hi-IN': '/hindi-jpg-to-pdf' },
    updated: '2026-12-14',
    name: 'JPG to PDF',
    short: 'Turn photos and scans into one PDF',
    title: 'JPG to PDF Converter – Images to PDF Free',
    description: 'Convert JPG, PNG and WebP images into a single PDF, one page per image, in the order you choose. Free, no watermark, works on phones.',
    h1: 'JPG to PDF: turn photos into one PDF',
    intro: 'Photographed documents, receipts or certificates become one tidy PDF. Pages are A4 at most and each picture fills its page.',
    steps: ['Add your images.', 'Reorder them.', 'Create the PDF and download it.'],
    faqs: [
      { q: 'Which formats can I use?', a: 'JPG, PNG and WebP. HEIC photos from iPhones should be shared as JPG first (iPhone does this when you choose "Most compatible").' },
      { q: 'Is there a watermark or a page limit?', a: 'No watermark, and each image you add becomes one page.' },
      { q: 'How do I make a PDF under 200 KB from photos?', a: 'Create the PDF here, then open it in [Compress PDF to 200 KB](/compress-pdf-to-200kb): it finds the best quality that fits. Cropping the photos first leaves more of the 200 KB for the document itself.' },
      { q: 'Can I choose the page size or margins?', a: 'No. Each page takes the shape of its picture, at most A4, with no margins: a portrait photo gives a portrait page and a landscape photo a landscape page.' },
      { q: 'How do I make a PDF from photos on my phone?', a: 'Open this page in Chrome or Safari, tap Choose images and pick the photos from your gallery, put them in order and tap Create PDF. The PDF is saved with your downloads; no app is needed and nothing is uploaded.' },
      { q: 'Can I add photos to a PDF I already have?', a: 'Yes. Open [Merge PDF](/merge-pdf), add the PDF and the photos, and put them in order: each photo becomes a page at its place in the list.' },
    ],
    limits: { publicMb: 20, memberMb: 60 },
    sections: [
      {
        h2: 'Making one document from phone photos',
        list: [
          'Order: the first image becomes page 1; move images up or down with the arrows before creating the PDF.',
          'Upright pages: photos taken with the phone turned are straightened the way the camera recorded them.',
          'Page size: pages are at most A4 and each picture fills its page without being stretched.',
          'Upload limits: shrink the photos first with [Compress Image](/compress-image), or the finished PDF with [Compress PDF](/compress-pdf).',
        ],
        body: ['Screenshots and PNG files work the same way; see [PNG to PDF](/png-to-pdf). To add these pages to an existing PDF, create the PDF here and join the two with [Merge PDF](/merge-pdf).'],
      },
      {
        h2: 'Getting the PDF under 100, 200 or 500 KB',
        body: ['Portals often cap the PDF at 100, 200 or 500 KB, and a few phone photos easily make several MB. Make the PDF here first, then shrink it:'],
        list: [
          'Compress the finished PDF: open it in [Compress PDF](/compress-pdf), choose To a size and type the limit, or start from [50 KB](/compress-pdf-to-50kb), [100 KB](/compress-pdf-to-100kb), [200 KB](/compress-pdf-to-200kb) or [500 KB](/compress-pdf-to-500kb). It keeps the best quality that fits.',
          'Crop first: cut the table and background away with [Crop Image](/crop-image), so the KB are spent on the document itself.',
          'Only the pages asked for: one clear photo per page is enough, and every extra photo adds KB.',
        ],
      },
    ],
    related: ['merge-pdf', 'compress-pdf', 'compress-image', 'pdf-to-jpg'],
    keywords: ['jpg to pdf', 'image to pdf', 'png to pdf', 'photo to pdf', 'jpg to pdf under 200kb', 'photo to pdf on mobile'],
  },
  {
    slug: 'pdf-to-jpg',
    category: 'pdf',
    no: 7,
    updated: '2026-12-14',
    name: 'PDF to JPG',
    short: 'Save each PDF page as a picture',
    title: 'PDF to JPG Converter – Save PDF Pages as Images',
    description: 'Convert every page of a PDF into a JPG or PNG image at the resolution you choose. Several pages download as one ZIP. Free and private.',
    h1: 'PDF to JPG: save pages as images',
    intro: 'Useful for sharing a page on WhatsApp, putting a page into a presentation, or uploading a document where only images are accepted.',
    steps: ['Open the PDF.', 'Choose JPG or PNG and a resolution.', 'Download one image, or a ZIP for several pages.'],
    faqs: [
      { q: 'Which resolution should I choose?', a: '150 dpi is right for screens and messages; 300 dpi for printing.' },
      { q: 'Can I convert only one page?', a: 'Take that page out with [Split PDF](/split-pdf) first, then convert it; a single page downloads as one image.' },
      { q: 'How do I get a page as a JPG under 100 KB or 200 KB?', a: 'Convert it as JPG at 96 or 150 dpi: the lower the resolution, the smaller the file. If it is still too big, open the image in [Compress Image](/compress-image) and type the limit, or use the [100 KB](/compress-image-to-100kb) or [200 KB](/compress-image-to-200kb) page.' },
      { q: 'Can I take out the photos inside a PDF?', a: 'This tool saves each whole page as a picture; it does not pull out the photos placed on the page. To keep only one photo, convert its page and cut the photo out with [Crop Image](/crop-image).' },
      { q: 'Can I convert a password-protected PDF?', a: 'If it needs a password to open, remove the password first with [Unlock PDF](/unlock-pdf) (you need to know it), then convert the unlocked copy.' },
      { q: 'Is my PDF uploaded?', a: 'No. The pages are drawn as images by your browser, so the PDF stays on your device, and the images carry no watermark.' },
    ],
    limits: { publicMb: 25, memberMb: 100 },
    sections: [
      {
        h2: 'Choosing the format and resolution',
        list: [
          'JPG: the smallest files; right for scanned pages and photos you send on WhatsApp or by email.',
          'PNG: perfectly sharp text and lines; right for slides and documents. See [PDF to PNG](/pdf-to-png).',
          '96 dpi: quick previews. 150 dpi: screens and messages. 300 dpi: printing and zooming in.',
        ],
        body: ['A PDF with several pages comes back as one ZIP with an image per page, named by page number. To convert only a few pages, take them out first with [Split PDF](/split-pdf).'],
      },
    ],
    related: ['jpg-to-pdf', 'compress-image', 'split-pdf'],
    keywords: ['pdf to jpg', 'pdf to image', 'pdf to png', 'convert pdf to jpg'],
  },
  {
    slug: 'protect-pdf',
    category: 'pdf',
    no: 8,
    updated: '2026-12-14',
    name: 'Protect PDF',
    short: 'Add a password to a PDF',
    title: 'Protect PDF with Password – Encrypt PDF Online Free',
    description: 'Lock a PDF with a password using AES-256 encryption. Optionally block printing or copying. Free, and the password never leaves your device.',
    h1: 'Protect a PDF with a password',
    intro: 'Choose a password and the PDF is encrypted with AES-256. Anyone opening it needs the password; without it the contents cannot be read.',
    steps: ['Open the PDF.', 'Type a password (twice).', 'Download the protected copy.'],
    faqs: [
      { q: 'What if I forget the password?', a: 'It cannot be recovered: that is the point of the encryption. Keep it somewhere safe.' },
      { q: 'Is the password sent to Toolyverse?', a: 'No. The encryption happens in your browser.' },
      { q: 'Can I stop people from copying or printing the PDF?', a: 'Tick “Do not allow copying text” or “Do not allow printing”. Most PDF readers obey these limits, but they are rules for the reader rather than locks, and some programs ignore them. The password to open the file is the real protection.' },
      { q: 'Do I need Adobe Acrobat?', a: 'No. The password is added in your browser, and the protected PDF opens in Adobe Reader, web browsers and phone PDF apps, which ask for the password.' },
      { q: 'How do I remove the password later?', a: 'Open the PDF in [Unlock PDF](/unlock-pdf) and type the password once: you get a copy that opens without it.' },
      { q: 'Can I protect a PDF on my phone?', a: 'Yes. Open this page in Chrome or Safari, choose the PDF, type the password twice and download the protected copy.' },
    ],
    limits: { publicMb: 25, memberMb: 100 },
    sections: [
      {
        h2: 'What the protection does',
        list: [
          'Password to open: nobody can read the file without it. Right for salary slips, bank statements, ID copies and contracts.',
          'No printing or no copying: optional extra limits for people who do open it. Most PDF readers respect them.',
          'AES-256 encryption: the strongest standard PDF encryption, opened by Acrobat, browsers and phone PDF apps.',
        ],
        body: ['Keep the password safe: it is used only on your device and never sent to us, so a lost password cannot be recovered by anyone. To take the password off a PDF you can open, use [Unlock PDF](/unlock-pdf).'],
      },
      {
        h2: 'Sending a protected PDF',
        list: [
          'Send the password another way: if the PDF goes by email, give the password by phone or SMS, not in the same email.',
          'Choose a strong password: eight characters or more, with letters and numbers. A date of birth on its own is easy to guess.',
          'Keep the original: the protected copy is a new file, so keep the unprotected one safe in case the password is lost.',
        ],
      },
    ],
    related: ['unlock-pdf', 'pdf-editor', 'compress-pdf', 'merge-pdf'],
    keywords: ['protect pdf', 'password protect pdf', 'encrypt pdf', 'lock pdf'],
  },
  {
    slug: 'unlock-pdf',
    category: 'pdf',
    no: 63,
    updated: '2026-11-18',
    name: 'Unlock PDF',
    short: 'Remove the password from a PDF you can open',
    title: 'Unlock PDF – Remove Password from PDF Online, Free',
    description: 'Remove the password and print or copy restrictions from a PDF you can open: bank statements, salary slips, Aadhaar and e-bills. Free, nothing uploaded.',
    h1: 'Unlock PDF: remove the password',
    intro:
      'Tired of typing the password every time you open your bank statement, salary slip or e-Aadhaar? Enter it once here and download a copy that opens straight away, with printing and copying allowed. PDFs that only block printing or copying are unlocked without any password. Everything happens in your browser, so neither the file nor the password is sent anywhere.',
    steps: [
      'Choose the locked PDF, or several that share the same password.',
      'Type the password you normally use to open it. Files that only block printing or copying are unlocked straight away.',
      'Download the unlocked copy.',
    ],
    sections: [
      {
        h2: 'Common passwords for Indian statements and documents',
        body: [
          'Banks, card companies and government sites lock PDFs with a password made from your own details, and the email or SMS that came with the file usually says how. Some common patterns are below; always check what your sender says, as formats change.',
        ],
        table: {
          head: ['Document', 'Usual password pattern', 'Example'],
          rows: [
            ['e-Aadhaar', 'First 4 letters of your name in CAPITALS + year of birth', 'RAHU1990'],
            ['Bank and credit card statements', 'Often date of birth (DDMMYYYY or DDMM), part of the name, or the last digits of the account or card number', '01011990'],
            ['Form 16 / salary slips', 'Often PAN in capitals, or PAN and date of birth', 'ABCDE1234F'],
            ['Mutual fund CAS (CAMS, KFintech)', 'The password you chose when requesting the statement, often your PAN', 'ABCDE1234F'],
            ['Electricity and phone e-bills', 'Often the consumer or account number', '1234567890'],
          ],
        },
      },
      {
        h2: 'Open password vs restrictions',
        list: [
          'Open password: the PDF asks for a password before showing anything. You need that password to unlock it; enter it once here and the copy you download never asks again.',
          'Restrictions only: the PDF opens normally but will not let you print, copy text, or fill in forms. These are lifted automatically, without a password.',
          'Several files, same password: monthly statements from the same bank usually share one password. Add them all and unlock them in one go.',
        ],
      },
      {
        h2: 'What it cannot do',
        body: [
          'This tool removes a password you already know. It does not guess or break passwords, and nothing can recover a forgotten one: ask the sender for a fresh copy instead. Use it only for documents that are yours or that you are allowed to open. PDFs protected with a digital certificate rather than a password cannot be unlocked here.',
        ],
      },
      {
        h2: 'After unlocking',
        body: [
          'The unlocked copy is an ordinary PDF, so every other tool works on it: [Merge PDF](/merge-pdf) to combine months of statements for a loan or visa application, [Compress PDF](/compress-pdf) to fit an upload limit, the [PDF Editor](/pdf-editor) to fill or sign it, or [Redact PDF](/redact-pdf) to black out account numbers before sharing. To lock it again with your own password, use [Protect PDF](/protect-pdf).',
        ],
      },
    ],
    faqs: [
      { q: 'Is Unlock PDF free?', a: 'Yes, completely free with no sign-up and no watermark. A free account only raises the file size limit.' },
      { q: 'Do I need the password?', a: 'Yes, if the PDF asks for one when you open it. If it opens without a password and only blocks printing or copying, no password is needed.' },
      { q: 'I forgot the password. Can you unlock it?', a: 'No. The tool does not crack passwords, and properly encrypted PDFs cannot be opened without one. Ask the bank or sender for a new copy, or use the password hint in their email.' },
      { q: 'Are my PDF and password uploaded?', a: 'No. The PDF is decrypted inside your browser. The file and the password never leave your device.' },
      { q: 'Will the unlocked PDF look the same?', a: 'Yes. Text, images, links, form fields and bookmarks stay exactly as they were; only the password and restrictions are removed.' },
      { q: 'Can I unlock several PDFs at once?', a: 'Yes. Add all the files; those with the same password are unlocked together, and you can download them one by one or all at once.' },
      { q: 'Which encryption does it support?', a: 'Standard PDF passwords with AES-256, AES-128 and RC4 encryption, which covers files from Acrobat, banks, government sites, Word and other PDF software.' },
    ],
    featureList: [
      'Remove the open password from a PDF you can open',
      'Remove print, copy and edit restrictions without a password',
      'Unlock several PDFs that share a password at once',
      'AES-256, AES-128 and RC4 encrypted PDFs',
      'Runs in the browser: file and password are not uploaded',
    ],
    features: [{ key: 'batch', label: 'Several PDFs at once', hint: 'Unlock many files that share a password in one go', default: true }],
    limits: { publicMb: 25, memberMb: 100 },
    related: ['protect-pdf', 'merge-pdf', 'compress-pdf', 'redact-pdf'],
    keywords: [
      'unlock pdf',
      'remove password from pdf',
      'pdf password remover',
      'unlock pdf online free',
      'remove pdf password',
      'decrypt pdf',
      'unlock bank statement pdf',
      'aadhaar pdf password remove',
      'remove pdf restrictions',
      'pdf unlocker',
    ],
  },

  // ---- Images ------------------------------------------------------------------------------------
  {
    slug: 'compress-image',
    category: 'image',
    no: 9,
    alternates: { 'hi-IN': '/hindi-compress-image' },
    updated: '2026-12-14',
    name: 'Compress Image',
    short: 'Make a JPG or PNG smaller, down to a target KB',
    title: 'Compress Image Online – Reduce JPG Size to 50 KB, 100 KB',
    description: 'Reduce image size to a target such as 20 KB, 50 KB or 100 KB for online forms, or by quality. Compare before and after. Free and private.',
    h1: 'Compress image: reduce photo size in KB',
    intro: 'Set a target size, for example 50 KB for an exam form, and the tool finds the best quality that fits. Or choose the quality yourself and watch the size change.',
    steps: ['Choose an image.', 'Pick a target size in KB, or a quality.', 'Check the preview and download.'],
    faqs: [
      { q: 'Why can\'t it reach my target size?', a: 'A very large photo may need to be made smaller in pixels too. Turn on "Also reduce dimensions" or use Resize Image first.' },
      { q: 'Does it work for PNG?', a: 'Yes. PNGs with photos are saved as JPG or WebP to get small; screenshots and logos stay PNG.' },
      { q: 'Is my photo uploaded anywhere?', a: 'No. It is compressed in your browser, so ID photos, signatures and documents never leave your device.' },
      { q: 'Does compressing change the photo’s width and height?', a: 'Only if you tick “Also reduce dimensions”. Otherwise the pixels stay the same and only the JPG quality changes.' },
      { q: 'Why does my photo look blurry after compressing?', a: 'The target was very small for the photo. Crop away empty background, reduce the dimensions, or allow a few more KB if the form permits.' },
      { q: 'Can I compress to 10 KB, 30 KB or 40 KB?', a: 'Yes. Choose To a size and type any number of KB. Very small targets such as 10 KB suit signatures and small photos; tick “Also reduce dimensions” if a large photo cannot get that small.' },
    ],
    sections: [
      {
        h2: 'Common size limits for online forms',
        list: [
          'Photo: often 20 KB to 50 KB in JPG, sometimes up to 100 KB. One click away: [20 KB](/compress-image-to-20kb), [30 KB](/compress-image-to-30kb) and [50 KB](/compress-image-to-50kb).',
          'Signature: often 10 KB to 20 KB, black or blue ink on a white background; some forms want it under [10 KB](/compress-image-to-10kb).',
          'Certificates and documents: often 100 KB to 300 KB. See [100 KB](/compress-image-to-100kb) and [200 KB](/compress-image-to-200kb).',
          'Read the form’s own notice: it may also fix the dimensions in pixels, the format and the background colour.',
        ],
      },
      {
        h2: 'To a size, or by quality?',
        body: [
          'To a size: type the limit, for example 50 KB, and the tool tries quality settings until the image fits just under it, keeping as much detail as it can. By quality: move the slider and watch the size change, which suits websites and email where there is no fixed limit.',
          'A large phone photo may not reach a small target even at low quality. Tick “Also reduce dimensions”: fewer pixels make a far smaller file, and a form photo shown at a few centimetres still looks sharp.',
        ],
      },
      {
        h2: 'JPG, WebP or PNG?',
        list: [
          'JPG: the safe choice for forms and email; every website accepts it.',
          'WebP: smaller than JPG at the same quality and good for your own website, but some government forms do not accept it.',
          'PNG: right for screenshots and logos with sharp edges. Photos saved as PNG are many times larger.',
        ],
      },
      {
        h2: 'Tips for a sharp, small image',
        list: [
          'Crop first: cut away empty background with [Crop Image](/crop-image), so the KB go to the face or the text.',
          'Match the pixels the form asks for, such as 200 × 230, with [Resize Image](/resize-image).',
          'Start from the original: a photo forwarded on WhatsApp is already compressed and loses more detail when squeezed again.',
          'Check the preview at full size before uploading, especially small text on documents.',
        ],
      },
    ],
    limits: { publicMb: 15, memberMb: 50 },
    related: ['resize-image', 'convert-image', 'crop-image'],
    keywords: ['compress image', 'reduce image size', 'image to 50kb', 'compress jpg'],
  },
  {
    slug: 'remove-background',
    category: 'image',
    no: 125,
    updated: '2026-12-10',
    name: 'Background Remover',
    short: 'Take the background out of a photo of a person',
    title: 'Remove Background from Photo – Free, No Upload',
    description: 'Remove the background from a portrait or passport photo in your browser: get a transparent PNG, or the photo on white or a colour. Free, nothing uploaded.',
    h1: 'Remove the background from a photo',
    intro:
      'Choose a photo of a person. The background remover finds the person, takes everything else out and gives you a transparent PNG, or the same photo on a white or coloured background, ready for a passport photo, a profile picture or a form.',
    steps: [
      'Choose a photo of a person (JPG, PNG or WebP).',
      'Wait a few seconds while the person is found. The first time, the background remover itself loads (about 21 MB).',
      'Keep the background transparent, or choose white or a colour, and download.',
    ],
    faqs: [
      { q: 'Is my photo uploaded?', a: 'No. The model runs in your browser, so the photo never leaves your device. The first time, your browser downloads the background remover itself, about 21 MB, and keeps it for next time.' },
      { q: 'What photos does it work on?', a: 'Photos of people: portraits, passport and ID photos, profile pictures and group photos. It is made for people, so products, animals and objects may not come out cleanly.' },
      { q: 'How do I make a passport photo with a white background?', a: 'Choose White and download the JPG, then crop it to size with the [Passport Size Photo](/passport-size-photo) maker.' },
      { q: 'Why is the edge of the hair not perfect?', a: 'Fine hair against a busy background is the hardest part for any background remover. A plain wall behind the person, even light and a sharp photo give the cleanest edge.' },
      { q: 'Which model does it use?', a: 'MODNet, a portrait matting model by Zhanghan Ke and others (AAAI 2022), released under the Apache License 2.0, in an 8-bit version small enough for the browser.' },
    ],
    sections: [
      {
        h2: 'Getting a clean cut-out',
        list: [
          'Use a photo where the whole head and shoulders are in the picture and in focus.',
          'A plain background behind the person, even if it is not white, separates best.',
          'Larger photos keep more detail: the person is found at about 512 pixels, and the cut is then made at the photo’s full size.',
          'For a document photo, choose White, then crop and size it with the [Passport Size Photo](/passport-size-photo) maker or the [Image Compressor](/compress-image).',
        ],
      },
      {
        h2: 'About the model',
        body: [
          'The background remover runs MODNet (“Trimap-Free Portrait Matting in Real Time”, Ke, Sun, Li, Yan and Lau, AAAI 2022) with ONNX Runtime Web. MODNet’s code and models are released under the Apache License 2.0; the runtime under the MIT License.',
        ],
        downloads: [{ href: '/models/modnet-LICENSE.txt', label: 'MODNet licence (Apache License 2.0)', note: 'text file' }],
      },
    ],
    featureList: ['Transparent PNG of the person', 'White or any colour background as JPG', 'Full-size output', 'Runs in your browser: no upload'],
    limits: { publicMb: 15, memberMb: 50 },
    related: ['passport-size-photo', 'crop-image', 'compress-image'],
    keywords: ['remove background', 'background remover', 'remove background from image', 'transparent background', 'white background photo'],
  },
  {
    slug: 'resize-image',
    category: 'image',
    no: 10,
    alternates: { 'hi-IN': '/hindi-resize-image' },
    updated: '2026-12-14',
    name: 'Resize Image',
    short: 'Change the width and height in pixels, cm or percent',
    title: 'Resize Image Online – Change Pixels, CM or Percent',
    description: 'Resize photos to exact pixels, centimetres at a DPI, or a percentage, keeping the proportions if you want. Free online image resizer.',
    h1: 'Resize image: pixels, cm or percent',
    intro: 'Make a photo exactly 600 × 600 pixels, 3.5 × 4.5 cm for a passport-style photo, or half its size, with a live preview.',
    steps: ['Choose an image.', 'Enter the new size in pixels, cm or percent.', 'Download the resized image.'],
    faqs: [
      { q: 'How do I keep the photo from stretching?', a: 'Leave "Keep proportions" on; changing the width then sets the height for you.' },
      { q: 'How do I resize a photo to a KB size?', a: 'Resize to the pixels first, then use [Compress Image](/compress-image) with the KB limit, for example [50 KB](/compress-image-to-50kb).' },
      { q: 'How do I change a 20 KB photo to 50 KB?', a: 'Open [Increase Image Size in KB](/increase-image-size-in-kb) and type 50 in “Make it at least (KB)”: the file is made larger without changing how the photo looks.' },
      { q: 'Does resizing make the photo blurry?', a: 'Making a photo smaller keeps it sharp. Making it bigger than the original cannot add detail, so a small photo stretched to a large size looks soft; start from the largest original you have.' },
      { q: 'Can I resize a photo on my phone?', a: 'Yes. Open this page in Chrome or Safari, choose the photo from your gallery, type the new size and tap Download. The photo stays on your phone.' },
    ],
    limits: { publicMb: 15, memberMb: 50 },
    sections: [
      {
        h2: 'Pixels, centimetres or percent',
        list: [
          'Pixels: what online forms and websites ask for, for example 200 × 230 for a form photo.',
          'Centimetres: for prints, such as 3.5 × 4.5 cm for a passport-size photo, at the DPI you set (300 for photo prints). Common print sizes are one click away.',
          'Percent: make a photo half or a quarter of its size in one step.',
        ],
        body: ['Resizing changes the pixels, not directly the KB. If the form also gives a maximum file size, finish with [Compress Image](/compress-image). Enlarging a small picture cannot add detail, so start from the biggest original you have.'],
      },
      {
        h2: 'Pixels for common photo sizes',
        body: ['A size in centimetres or inches is a print size: the pixels depend on the DPI. Choose cm, set the DPI, and the tool works out the pixels; these are the results for common sizes.'],
        table: {
          head: ['Size', 'At 200 DPI', 'At 300 DPI'],
          rows: [
            ['3.5 × 4.5 cm (passport size)', '276 × 354 px', '413 × 531 px'],
            ['2 × 2 in (5.08 × 5.08 cm, US visa)', '400 × 400 px', '600 × 600 px'],
            ['4 × 6 in (10.16 × 15.24 cm, standard photo print)', '800 × 1200 px', '1200 × 1800 px'],
          ],
        },
      },
      {
        h2: 'Resizing to a size in KB',
        body: [
          'Resizing sets the pixels and the KB follow from them. When a form gives both, resize to the pixels here, then bring the file under the KB limit with [Compress Image](/compress-image), or start from the [10 KB](/compress-image-to-10kb), [20 KB](/compress-image-to-20kb), [30 KB](/compress-image-to-30kb), [50 KB](/compress-image-to-50kb), [100 KB](/compress-image-to-100kb) or [200 KB](/compress-image-to-200kb) page. If the file is below a form’s minimum instead, such as 20 KB when 50 KB is asked for, use [Increase Image Size in KB](/increase-image-size-in-kb).',
        ],
      },
    ],
    related: ['compress-image', 'crop-image', 'increase-image-size-in-kb', 'convert-image'],
    keywords: ['resize image', 'image resizer', 'resize photo in cm', 'change image size', 'resize image to kb', 'resize image width and height'],
  },
  {
    slug: 'crop-image',
    category: 'image',
    no: 11,
    updated: '2026-12-14',
    name: 'Crop Image',
    short: 'Cut out part of a photo, freely or to a ratio',
    title: 'Crop Image Online – Free Photo Cropper with Ratios',
    description: 'Crop a photo freehand or to 1:1, 4:3, 16:9 or passport ratio, and rotate it. Free online cropper that keeps your images on your device.',
    h1: 'Crop image online, freehand or to a ratio',
    intro: 'Drag the frame over the part you want to keep. Lock it to a ratio for profile pictures, banners or passport photos.',
    steps: ['Choose an image.', 'Drag the frame and pick a ratio if needed.', 'Download the cropped image.'],
    faqs: [
      { q: 'Does cropping reduce quality?', a: 'No, the kept part is saved at its original resolution.' },
      { q: 'Can I crop on my phone?', a: 'Yes. Move the frame and its corners with your finger.' },
      { q: 'Can I crop a photo into a circle?', a: 'No. The frame is always a rectangle. For a round profile picture, crop to 1:1: WhatsApp, Instagram and LinkedIn show square photos as circles themselves.' },
      { q: 'Can I crop to an exact size in pixels?', a: 'The size of the frame is shown in pixels as you drag it. For an exact size such as 600 × 600, crop to the right ratio (1:1 here), then set the pixels with [Resize Image](/resize-image).' },
      { q: 'Which formats can I crop?', a: 'JPG, PNG and WebP. The cropped picture is saved in the same format as the original.' },
      { q: 'Is my photo uploaded?', a: 'No. The photo is cropped in your browser and stays on your device.' },
    ],
    limits: { publicMb: 15, memberMb: 50 },
    sections: [
      {
        h2: 'Which ratio for what',
        list: [
          '1:1: profile pictures for WhatsApp, Instagram and LinkedIn.',
          '4:3 and 3:4: standard photo prints and most phone photos.',
          '16:9: YouTube thumbnails, banners and slides.',
          'Passport 35×45: Indian passport-size photos; see [Passport Size Photo](/passport-size-photo).',
          'Free: any shape you drag.',
        ],
        body: ['Drag inside the frame to move it and drag a corner to resize it; with a ratio chosen the shape stays fixed. Rotate 90° first if the photo is sideways. The kept part is saved at full resolution, so [resize](/resize-image) or [compress](/compress-image) it afterwards if a form needs a smaller file.'],
      },
    ],
    related: ['resize-image', 'compress-image', 'convert-image'],
    keywords: ['crop image', 'crop photo online', 'image cropper'],
  },
  {
    slug: 'convert-image',
    category: 'image',
    no: 12,
    name: 'Convert Image',
    short: 'Change between JPG, PNG and WebP',
    title: 'Image Converter – JPG to PNG, PNG to JPG, WebP to JPG',
    description: 'Convert images between JPG, PNG and WebP, several at once. Choose quality and background colour for transparent images. Free and private.',
    h1: 'Convert image format',
    intro: 'Turn WebP downloads into JPG, screenshots into PNG, or photos into WebP for a faster website. Several images at once come back in one ZIP.',
    steps: ['Add one or more images.', 'Choose the format and quality.', 'Download.'],
    faqs: [
      { q: 'What happens to transparency when converting to JPG?', a: 'JPG has no transparency, so transparent areas are filled with the background colour you pick (white by default).' },
      { q: 'Can I convert many images at once?', a: 'Yes. Add them all; they come back together in one ZIP file.' },
      { q: 'Can I convert HEIC photos from an iPhone?', a: 'Photos you pick in Safari on an iPhone usually arrive as JPG already. On a computer, most browsers cannot open HEIC files; set the iPhone camera to “Most Compatible” to save photos as JPG.' },
      { q: 'Are my images uploaded?', a: 'No. They are converted in your browser and never leave your device. There is no sign-up and no watermark.' },
    ],
    limits: { publicMb: 15, memberMb: 50 },
    sections: [
      {
        h2: 'Which format to choose',
        list: [
          'JPG: photos for forms, email and printing; accepted everywhere.',
          'PNG: screenshots, logos and anything with sharp edges or a transparent background.',
          'WebP: pictures for your own website; about a quarter smaller than JPG at the same quality.',
        ],
        body: ['The common conversions have their own pages: [PNG to JPG](/png-to-jpg), [JPG to PNG](/jpg-to-png) and [WebP to JPG](/webp-to-jpg). The converter also reads GIF, BMP and AVIF files.'],
      },
      {
        h2: 'How to convert an image',
        list: [
          'Add images: one or many, as JPG, PNG, WebP, GIF, BMP or AVIF.',
          'Choose the format: JPG, PNG or WebP, and the quality for JPG and WebP.',
          'Transparent pictures: pick the colour that fills the see-through areas when converting to JPG.',
          'Download: one image directly, several together in a ZIP.',
        ],
      },
      {
        h2: 'Common conversions and why people need them',
        table: {
          head: ['Conversion', 'Why'],
          rows: [
            ['WebP to JPG', 'Pictures saved from websites come as WebP, which many forms, older apps and print shops do not accept'],
            ['PNG to JPG', 'Screenshots and scans saved as PNG are large; as JPG they are far smaller and accepted by every form'],
            ['JPG to PNG', 'An app or website asks for PNG, or you want to edit a logo without adding more compression'],
            ['JPG or PNG to WebP', 'Smaller pictures for your own website or online shop, so pages load faster'],
            ['AVIF, GIF or BMP to JPG', 'Open newer or older formats anywhere, including on old phones and computers'],
          ],
        },
      },
      {
        h2: 'Does converting lose quality?',
        body: [
          'JPG and WebP are compressed formats: at quality 90% and above, the difference is invisible in photos. Converting to PNG never loses detail, but a photo becomes a much larger file. Saving a JPG again and again slowly softens it, so keep your original and convert from that.',
          'Need a smaller file rather than a different format? Use [Compress Image](/compress-image), which can aim at a size such as 50 KB. To change the pixels, use [Resize Image](/resize-image).',
        ],
      },
    ],
    related: ['compress-image', 'resize-image', 'jpg-to-pdf'],
    keywords: ['webp to jpg', 'png to jpg', 'jpg to png', 'image converter'],
  },

  {
    slug: 'image-to-text',
    category: 'image',
    no: 43,
    updated: '2026-12-14',
    name: 'Image to Text',
    short: 'Extract text from photos, scans and screenshots (OCR)',
    title: 'Image to Text Converter – Extract Text from Image, Free',
    description: 'Extract text from images, photos and screenshots online with OCR, in English and Hindi. Copy it or download a .txt file. Free, private, no upload.',
    h1: 'Image to Text: extract text from a picture',
    intro:
      'Turn a photo of a page, a scanned document or a screenshot into text you can copy, edit and search. Drop or paste the image and the text appears beside it in seconds, in English, Hindi or both. Words the reader was unsure about are outlined on the picture, so you know exactly what to check. Everything runs in your browser: your images are never uploaded.',
    steps: [
      'Choose the language of the text (English, Hindi, or both).',
      'Drop images, choose them, or paste a screenshot with Ctrl+V. Several images can be read in one go.',
      'Check the outlined words, edit the text if needed, then copy it or download a .txt file.',
    ],
    sections: [
      {
        h2: 'What you can turn into text',
        list: [
          'Photos of documents: letters, notices, book pages, receipts and bills photographed with a phone.',
          'Screenshots: text in an app, a chat, an error message or a web page that cannot be selected. See [Screenshot to Text](/screenshot-to-text).',
          'Scans: JPG or PNG scans of printed pages. For a scanned PDF, use [Edit Scanned PDF](/edit-scanned-pdf), which keeps the page and adds searchable text to it.',
          'Hindi text: printed Devanagari, including matras and joined letters. See [Hindi Image to Text](/hindi-image-to-text).',
          'Many images at once: read a whole batch and get all the text in one place, each part headed with its file name.',
        ],
      },
      {
        h2: 'How to get the most accurate text',
        list: [
          'Photograph straight on: hold the phone parallel to the page, in good light, without shadows across the text.',
          'Crop to the text: borders, hands and backgrounds can confuse the reader. Use [Crop Image](/crop-image) first if needed.',
          'Pick the right language: choose “English + Hindi” when a page mixes both.',
          'Use “Improve faint text”: it is on by default and helps with pale, coloured or low-contrast print. Turn it off for clean screenshots if results look worse.',
          'Check the outlined words: names, numbers and amounts matter most, so look at those before you rely on the text.',
        ],
      },
      {
        h2: 'Private by design',
        body: [
          'Most image-to-text websites upload your picture to their server and read it there. Here, the text reader (Tesseract OCR, the open-source engine also used by many professional tools) is downloaded to your browser once and runs on your own computer or phone. Your images never leave your device, which matters for bills, letters, ID documents and anything personal.',
        ],
      },
      {
        h2: 'Image to text compared',
        table: {
          head: ['', 'Toolyverse Image to Text', 'Typical online OCR sites', 'Copying the text by hand'],
          rows: [
            ['Where your image goes', 'Stays on your device', 'Uploaded to their server', 'Nowhere'],
            ['Hindi', 'Yes, with English on the same page', 'Often English only', 'Slow to type'],
            ['Several images at once', 'Yes', 'Often one per go, or paid', 'n/a'],
            ['Shows what to check', 'Unsure words outlined on the image', 'Rarely', 'n/a'],
            ['Price', 'Free', 'Free with limits or ads', 'Your time'],
          ],
        },
      },
    ],
    faqs: [
      { q: 'Is this image to text converter free?', a: 'Yes, completely, with no sign-up and no limit on how many images you read. A free account only raises the file size limit.' },
      { q: 'Are my images uploaded?', a: 'No. The text is read inside your browser. Your images stay on your device and nothing is sent to Toolyverse.' },
      { q: 'Which languages can it read?', a: 'English and Hindi, on their own or together on the same image.' },
      { q: 'Can it read handwriting?', a: 'Printed and typed text works best. Neat handwriting is sometimes partly read, but expect mistakes and check the result.' },
      { q: 'How accurate is it?', a: 'Clear printed text and screenshots are usually read almost perfectly. Blurry, angled or low-light photos give more mistakes; the tool shows how sure it was and outlines the words to check.' },
      { q: 'Can I extract text from a PDF?', a: 'Yes, with [Edit Scanned PDF](/edit-scanned-pdf) for scans, which makes the whole PDF searchable. For a single page, [PDF to JPG](/pdf-to-jpg) followed by this tool also works.' },
      { q: 'Does the layout stay the same?', a: 'Lines and paragraphs are kept, and spacing between columns is preserved as spaces. Tables come out as text in rows, not as a spreadsheet.' },
      { q: 'How do I get the text into Word or Excel?', a: 'Copy the text and paste it into Word. To keep a table’s rows and columns, turn the photo into a PDF with [JPG to PDF](/jpg-to-pdf), then open that PDF in [PDF to Excel](/pdf-to-excel) or [PDF to Word](/pdf-to-word): both read scanned pages with OCR and rebuild the table.' },
      { q: 'Why is the first image slower?', a: 'The first time, your browser downloads the text reader and the language data (a few megabytes). After that it is ready at once.' },
    ],
    featureList: [
      'Extract text from JPG, PNG, WebP, BMP and GIF images',
      'Paste screenshots with Ctrl+V',
      'English and Hindi OCR, also mixed',
      'Read many images in one go',
      'Outlines the words to check on the image',
      'Improve faint or low-contrast text',
      'Copy or download as .txt',
      'Runs in the browser, no upload',
    ],
    features: [{ key: 'batch', label: 'Several images at once', hint: 'Choose or paste many images and read them in one go', default: true }],
    limits: { publicMb: 15, memberMb: 50 },
    related: ['screenshot-to-text', 'hindi-image-to-text', 'edit-scanned-pdf', 'crop-image'],
    alternates: { 'hi-IN': '/hindi-image-to-text' },
    keywords: [
      'image to text',
      'image to text converter',
      'extract text from image',
      'photo to text',
      'jpg to text',
      'ocr online',
      'picture to text',
      'copy text from image',
      'screenshot to text',
      'image to text online free',
    ],
  },

  // ---- GST ---------------------------------------------------------------------------------------
  {
    slug: 'gst-calculator',
    category: 'gst',
    no: 13,
    updated: '2026-12-14',
    name: 'GST Calculator',
    short: 'Add or remove GST and split it into CGST, SGST or IGST',
    title: 'GST Calculator – Inclusive & Exclusive, CGST SGST IGST',
    description: 'Calculate GST at the new 5%, 18% and 40% rates or any other. Add or remove GST, find the price before tax and the CGST, SGST or IGST split. Free.',
    h1: 'GST calculator: add or remove GST',
    intro: 'Enter an amount and a rate. "Add GST" gives the price including tax; "Remove GST" works backwards from a price that already includes it. The tax is split into CGST and SGST for a sale within your state, or shown as IGST for another state.',
    steps: ['Type the amount.', 'Choose the GST rate and whether to add or remove GST.', 'Read the tax, the total and the CGST/SGST or IGST split.'],
    faqs: [
      { q: 'How is GST removed from an inclusive price?', a: 'Price before GST = inclusive price × 100 ÷ (100 + rate). For ₹1,180 at 18%: 1,180 × 100 ÷ 118 = ₹1,000, so the GST is ₹180.' },
      { q: 'When is it CGST + SGST and when IGST?', a: 'A sale within the same state carries CGST and SGST, each half of the rate. A sale to another state, or an import, carries IGST at the full rate.' },
      { q: 'Which rates can I use?', a: 'The main rates, 5%, 18% and 40%, are one click away. Type any other in the box: 3% for gold, 0.25% for rough diamonds, or 12% and 28% for bills from before 22 September 2025.' },
      { q: 'What are the GST rates now?', a: 'Since 22 September 2025 the main rates are 5% and 18%, with 40% for luxury and sin goods. Some goods and services are exempt, and gold and jewellery have a special 3% rate. The old 12% and 28% slabs were removed for most goods.' },
      { q: 'How do I calculate 18% GST on ₹500?', a: '500 × 18 ÷ 100 = ₹90, so the price with GST is ₹590. Within your state that is ₹45 CGST and ₹45 SGST; to another state it is ₹90 IGST.' },
    ],
    sections: [
      {
        h2: 'GST formulas, with examples',
        table: {
          head: ['To find', 'Formula', 'Example at 18%'],
          rows: [
            ['GST on a price', 'Price × rate ÷ 100', '₹1,000 × 18 ÷ 100 = ₹180'],
            ['Price including GST', 'Price + GST', '₹1,000 + ₹180 = ₹1,180'],
            ['Price before GST (remove GST)', 'Price with GST × 100 ÷ (100 + rate)', '₹1,180 × 100 ÷ 118 = ₹1,000'],
            ['GST inside an inclusive price', 'Price with GST − price before GST', '₹1,180 − ₹1,000 = ₹180'],
            ['CGST and SGST', 'Half the GST each', '₹90 CGST + ₹90 SGST'],
            ['IGST', 'The whole GST', '₹180 IGST'],
          ],
        },
      },
      {
        h2: 'GST rates from 22 September 2025',
        table: {
          head: ['Rate', 'Examples'],
          rows: [
            ['0% (exempt)', 'Fresh fruit, vegetables and milk; individual life and health insurance'],
            ['5%', 'Many daily-use goods such as packaged food, soap and toothpaste; most medicines; hotel rooms up to ₹7,500 a night'],
            ['18%', 'The standard rate: most services, and goods such as TVs, air conditioners, cement and small cars'],
            ['40%', 'Luxury and sin goods, such as sugary aerated drinks, large cars and motorcycles above 350 cc'],
            ['3% and 0.25%', 'Gold, silver and jewellery (3%); rough diamonds (0.25%)'],
          ],
        },
        body: [
          'These are examples only. The rate depends on the exact item, by its HSN code for goods or SAC code for services, so check the rate notifications on the CBIC website before you bill. Bills dated before 22 September 2025 could also carry 12% or 28%: to check one of those, type its rate in the box.',
        ],
      },
      {
        h2: 'Same state or another state?',
        body: [
          'The place of supply decides the kind of tax. When the seller and the place of supply are in the same state, the invoice shows CGST and SGST, each half the rate (UTGST instead of SGST in a union territory without its own legislature, such as Chandigarh or Ladakh). When they are in different states, the invoice shows IGST at the full rate. Imports carry IGST too.',
          'For example, a shop in Delhi selling an item taxed at 18% to a customer in Delhi charges 9% CGST and 9% SGST; selling the same item to a business in Haryana it charges 18% IGST. The total tax is the same either way; only who collects it changes.',
        ],
      },
      {
        h2: 'Making the invoice',
        body: ['Once the figures are right, the [GST Invoice Maker](/gst-invoice-generator) puts them on a proper tax invoice with the split worked out from the two states and the total in words. To check a customer’s GST number before billing, use the [GSTIN Checker](/gstin-validator).'],
      },
    ],
    related: ['gst-invoice-generator', 'gstin-validator', 'number-to-words'],
    keywords: ['gst calculator', 'gst inclusive calculator', 'reverse gst calculator', 'cgst sgst calculator'],
  },
  {
    slug: 'gst-late-fee-calculator',
    category: 'gst',
    no: 115,
    updated: '2026-12-10',
    name: 'GST Late Fee Calculator',
    short: 'Late fee and interest for a late GSTR-3B or GSTR-1',
    title: 'GST Late Fee Calculator – GSTR-3B & GSTR-1 with Interest',
    description: 'Work out the late fee and 18% interest for a GSTR-3B or GSTR-1 filed late: ₹50 a day, capped by turnover, ₹20 for nil returns. Free, with the formula.',
    h1: 'GST late fee and interest calculator',
    intro:
      'Choose the return and the period, the date you filed and your turnover. You get the late fee under CGST and SGST, the interest at 18% on the tax paid late in cash, and the total, with the working shown, under the rules in force now (Notifications 19/2021 and 20/2021 - Central Tax, and rule 88B).',
    steps: [
      'Choose GSTR-3B or GSTR-1, monthly or quarterly, and the month or quarter.',
      'Check the due date, type the date you filed, and pick your turnover or tick nil return.',
      'For GSTR-3B, type the tax paid in cash for each head to add the interest.',
    ],
    faqs: [
      {
        q: 'What is the late fee for GSTR-3B?',
        a: '₹50 for each day after the due date (₹25 under CGST and ₹25 under SGST or UTGST), or ₹20 a day for a nil return. It stops at ₹2,000 for turnover up to ₹1.5 crore, ₹5,000 up to ₹5 crore and ₹10,000 above that; a nil return pays at most ₹500.',
      },
      { q: 'Is the late fee for GSTR-1 the same?', a: 'Yes: the same ₹50 a day (₹20 for a nil return) and the same caps. GSTR-1 carries no tax, so there is no interest on it, and the portal collects its late fee through your next GSTR-3B.' },
      {
        q: 'How is interest on late GST worked out?',
        a: 'Tax paid in cash × 18% × days late ÷ 365, for each tax head. ₹50,000 of CGST paid 20 days late costs 50,000 × 18% × 20 ÷ 365 = ₹493. Tax set off with input tax credit carries no interest, and since 10 July 2024 neither does cash that was already in your cash ledger on the due date and stayed there until you filed.',
      },
      { q: 'Can the late fee be paid with input tax credit?', a: 'No. Late fee and interest are paid from the electronic cash ledger; input tax credit can only be used to pay tax.' },
      {
        q: 'Is there a late fee waiver now?',
        a: 'In October 2026 the GST Council recommended dropping the GSTR-3B late fee for businesses with turnover up to ₹5 crore that file within the month the return was due. It takes effect only once the government notifies it; until then the fees above apply. The waivers of 2020 and 2021 covered old periods only.',
      },
      { q: 'What if a return is more than three years late?', a: 'It can no longer be filed: the law has barred returns more than three years past their due date since the Finance Act 2023, and the GST portal has enforced it since late 2025. File pending returns before they reach that point.' },
    ],
    sections: [
      {
        h2: 'Late fee by turnover',
        table: {
          head: ['Return, by turnover in the previous year', 'Per day', 'At most'],
          rows: [
            ['Nil return (GSTR-3B or GSTR-1)', '₹20 (₹10 CGST + ₹10 SGST)', '₹500'],
            ['Turnover up to ₹1.5 crore', '₹50 (₹25 CGST + ₹25 SGST)', '₹2,000'],
            ['₹1.5 crore to ₹5 crore', '₹50', '₹5,000'],
            ['Above ₹5 crore', '₹50', '₹10,000'],
          ],
        },
        body: [
          'These are the reduced fees of Notifications 19/2021 (GSTR-3B) and 20/2021 (GSTR-1) - Central Tax, in force since June 2021; the Act itself allows up to ₹200 a day. The days are counted from the day after the due date to the day the return is filed, and the fee is charged half under CGST and half under SGST or UTGST.',
        ],
      },
      {
        h2: 'Due dates',
        table: {
          head: ['Return', 'Monthly', 'Quarterly (QRMP)'],
          rows: [
            ['GSTR-1', '11th of the next month', '13th of the month after the quarter'],
            ['GSTR-3B', '20th of the next month', '22nd or 24th of the month after the quarter, by state'],
          ],
        },
        body: [
          'A quarterly GSTR-3B is due on the 22nd in Chhattisgarh, Madhya Pradesh, Gujarat, Maharashtra, Karnataka, Goa, Kerala, Tamil Nadu, Telangana and Andhra Pradesh, and in Dadra and Nagar Haveli and Daman and Diu, Puducherry, the Andaman and Nicobar Islands and Lakshadweep; everywhere else it is due on the 24th. When the government extends a due date, change the date in the calculator.',
        ],
      },
      {
        h2: 'Interest on tax paid late',
        body: [
          'Interest under section 50 runs at 18% a year, day by day, from the day after the due date until the tax is paid. On a late GSTR-3B it is charged only on the part of the tax paid in cash, not on tax set off with input tax credit (rule 88B). Since 10 July 2024, cash that was already in the electronic cash ledger on the due date and stayed there until the return was filed is left out as well.',
          'Example: GSTR-3B for October 2026 was due on 20 November and filed on 10 December, 20 days late, with ₹60,000 of CGST and ₹60,000 of SGST paid in cash. Interest on each is 60,000 × 18% × 20 ÷ 365 = ₹591.78, so ₹592 each and ₹1,184 in all. With the late fee of ₹1,000 for 20 days, ₹2,184 is payable.',
          'Under QRMP, tax for the first two months of a quarter is due with PMT-06 by the 25th of the following month; if it was not paid by then, interest on it runs from the day after. The calculator counts from the quarterly return’s due date, so work out those months separately.',
        ],
      },
      {
        h2: 'Paying it',
        list: [
          'In cash: late fee and interest are paid from the electronic cash ledger; input tax credit cannot be used for them.',
          'GSTR-3B: the portal works out the late fee itself, and interest for a late return is pre-filled in Table 5.1. Compare its figures with these before you pay.',
          'GSTR-1: there is no interest, and the late fee is added to your next GSTR-3B.',
          'Old returns: a return more than three years past its due date can no longer be filed, so clear the oldest pending returns first.',
        ],
      },
    ],
    featureList: ['Late fee for GSTR-3B and GSTR-1 with turnover caps', 'Nil return late fee', 'Interest at 18% for each tax head', 'Cash ledger balance left out of interest (rule 88B)', 'Due dates for monthly and QRMP filers by state', 'Three-year time limit warning'],
    related: ['gst-interest-calculator', 'gst-calculator', 'gstr3b-to-excel', 'gstr1-vs-gstr3b'],
    keywords: ['gst late fee calculator', 'gstr 3b late fee', 'gstr 1 late fee', 'late fee for gst return', 'gst penalty calculator', 'gstr 3b interest calculator'],
  },
  {
    slug: 'hsn-code-finder',
    category: 'gst',
    no: 124,
    updated: '2026-12-10',
    name: 'HSN & SAC Code Finder',
    short: 'Search the official HSN and SAC list by name or code',
    title: 'HSN Code Finder – Search HSN & SAC Codes for GST',
    description: 'Find the HSN code for goods or the SAC code for services: search the GST portal’s official list of 22,500 codes by name or number. Free, nothing to install.',
    h1: 'Find an HSN or SAC code',
    intro:
      'Type what you sell, in plain words, or the code you have. The finder searches the GST portal’s own list of HSN codes for goods and SAC codes for services, and shows each code with its official description and the chapter and heading it sits under.',
    steps: [
      'Type the goods or the service (laptop, cement, legal services), or a code or the start of one (8471, 9954).',
      'Choose Goods or Services to search only one of the lists.',
      'Read the description and the heading above it, then copy the code.',
    ],
    faqs: [
      {
        q: 'How many digits of the HSN code must an invoice show?',
        a: 'Since 1 April 2021, a business with turnover up to ₹5 crore in the previous year shows at least 4 digits on B2B invoices, and a business above ₹5 crore at least 6 digits on every invoice (Notification 78/2020 - Central Tax). Exports and imports use all 8 digits.',
      },
      { q: 'What is the difference between HSN and SAC?', a: 'HSN codes classify goods and come from the international Harmonized System. SAC codes classify services, all start with 99 and are used only in India. Both go in the same HSN/SAC column of an invoice or a GST return.' },
      { q: 'Does the finder show the GST rate?', a: 'No. The official list has codes and descriptions only. Rates are set by the CBIC’s rate notifications and change from time to time, so check the current rate for your code on cbic-gst.gov.in.' },
      { q: 'Why does 402 show 0402?', a: 'Codes of chapters 1 to 9 start with a 0 (0402 is milk and cream), and spreadsheets drop leading zeros. When a code typed without its zero is not in the list, the finder shows the code with it.' },
      {
        q: 'Where does the list come from?',
        a: 'From HSN_SAC.xlsx, the list the GST portal publishes for filing returns. The finder leaves out about 80 of its lines that are not codes: grouping lines that lost their leading zero, mistyped repeats and a test line.',
      },
    ],
    sections: [
      {
        h2: 'How an HSN code is built',
        table: {
          head: ['Digits', 'Level', 'Example'],
          rows: [
            ['2', 'Chapter', '84: machinery and mechanical appliances'],
            ['4', 'Heading', '8471: computers'],
            ['6', 'Sub-heading', '847130: laptops (portable computers up to 10 kg)'],
            ['8', 'Tariff item', '84713010: personal computers'],
          ],
        },
        body: [
          'Each level narrows the one before it, so the first 4 digits of a 6- or 8-digit code are its heading. When you are not sure which code fits, find the heading first and read the sub-headings under it: the finder shows everything under a code when you search for it or click it.',
        ],
      },
      {
        h2: 'SAC codes for services',
        body: [
          'Services codes start with 99. The next two digits give the group (9954 construction, 9982 legal and accounting services, 9983 other professional services) and the last two the service itself, such as 998222 for accounting and bookkeeping.',
          'Once you have the code, the [GST Calculator](/gst-calculator) works out the tax on a price, and the [GST Invoice Maker](/gst-invoice-generator) puts the code on a proper tax invoice.',
        ],
      },
    ],
    featureList: ['Search the official HSN and SAC list by words or by code', 'Finds codes typed without their leading zero', 'Chapter and heading shown for every code', 'Copy a code with one click'],
    related: ['gst-invoice-generator', 'gst-calculator', 'gstin-validator'],
    keywords: ['hsn code finder', 'hsn code search', 'sac code list', 'find hsn code', 'hsn code list'],
  },
  {
    slug: 'gstin-validator',
    category: 'gst',
    no: 14,
    updated: '2026-12-14',
    name: 'GSTIN Checker',
    short: 'Check a GST number\'s format, state and check digit',
    title: 'GSTIN Validator – Check GST Number Format and State',
    description: 'Verify that a GSTIN is correctly formed: state code, PAN, entity number and check digit. Find the state and PAN in it. Free GST number checker.',
    h1: 'GSTIN checker: check a GST number’s format',
    intro: 'A GSTIN has 15 characters and its last one is a check digit worked out from the others, so most typing mistakes can be caught offline. Paste one or many numbers to check them.',
    steps: ['Paste a GSTIN (or a list, one per line).', 'See whether each one is valid, with its state and PAN.', 'Fix or copy the valid ones.'],
    faqs: [
      { q: 'Does a valid result mean the business is registered?', a: 'It means the number is correctly formed. Whether it is active, and the business name, can only be confirmed on the official GST portal\'s "Search Taxpayer" page.' },
      { q: 'What do the 15 characters mean?', a: 'Two digits for the state, the ten-character PAN, one character for the registration number under that PAN, the letter Z by default, and a check character.' },
      { q: 'How do I see the business name and status of a GSTIN?', a: 'On the GST portal, gst.gov.in, open Search Taxpayer → Search by GSTIN/UIN and type the number: it shows the legal and trade name, the status (active or cancelled) and the date of registration. This tool checks the format only, so use it first to catch typing mistakes.' },
      { q: 'How do I find the PAN in a GSTIN?', a: 'Characters 3 to 12 are the PAN. In 27AAACA1234A1ZK the PAN is AAACA1234A.' },
      { q: 'Can I check many GSTINs at once?', a: 'Yes. Paste a list, one per line, for example from your purchase register or a supplier list. Each is checked, and the valid ones can be copied together.' },
      { q: 'Is the number I paste sent anywhere?', a: 'No. The check runs in your browser using the published GSTIN rules; nothing is looked up or stored.' },
    ],
    sections: [
      {
        h2: 'The GSTIN format, character by character',
        table: {
          head: ['Characters', 'Meaning', 'In 27AAACA1234A1ZK'],
          rows: [
            ['1–2', 'State code of the registration', '27: Maharashtra'],
            ['3–12', 'PAN of the business or person', 'AAACA1234A'],
            ['13', 'Registration number under the same PAN in that state: 1 to 9, then A to Z', '1: the first registration'],
            ['14', 'The letter Z by default', 'Z'],
            ['15', 'Check character, worked out from the first 14', 'K'],
          ],
        },
        body: ['The example is made up but correctly formed. The fourth character of the PAN (the sixth of the GSTIN) tells the kind of taxpayer: C for a company, P for an individual, F for a firm or LLP, H for a HUF, T for a trust, A for an association of persons, and G for a government body.'],
      },
      {
        h2: 'What this check can and cannot tell you',
        list: [
          'It catches: a wrong length, a state code that does not exist, a malformed PAN, and almost every single typing mistake, because the check character no longer matches.',
          'It cannot tell: whether the registration is active, cancelled or suspended, or whose it is. Search the GSTIN on the GST portal (“Search Taxpayer”) for the legal name, status and return filing.',
          'Before claiming input tax credit or paying a new supplier, do both: check the format here, then confirm on the portal. Invented GSTINs on fake invoices usually fail the check character.',
        ],
      },
      {
        h2: 'GST state codes',
        table: {
          head: ['Code', 'State or territory', 'Code', 'State or territory'],
          rows: [
            ['01', 'Jammu and Kashmir', '20', 'Jharkhand'],
            ['02', 'Himachal Pradesh', '21', 'Odisha'],
            ['03', 'Punjab', '22', 'Chhattisgarh'],
            ['04', 'Chandigarh', '23', 'Madhya Pradesh'],
            ['05', 'Uttarakhand', '24', 'Gujarat'],
            ['06', 'Haryana', '26', 'Dadra and Nagar Haveli and Daman and Diu'],
            ['07', 'Delhi', '27', 'Maharashtra'],
            ['08', 'Rajasthan', '29', 'Karnataka'],
            ['09', 'Uttar Pradesh', '30', 'Goa'],
            ['10', 'Bihar', '31', 'Lakshadweep'],
            ['11', 'Sikkim', '32', 'Kerala'],
            ['12', 'Arunachal Pradesh', '33', 'Tamil Nadu'],
            ['13', 'Nagaland', '34', 'Puducherry'],
            ['14', 'Manipur', '35', 'Andaman and Nicobar Islands'],
            ['15', 'Mizoram', '36', 'Telangana'],
            ['16', 'Tripura', '37', 'Andhra Pradesh'],
            ['17', 'Meghalaya', '38', 'Ladakh'],
            ['18', 'Assam', '97', 'Other Territory'],
            ['19', 'West Bengal', '99', 'Centre Jurisdiction'],
          ],
        },
      },
    ],
    related: ['gst-calculator', 'gst-invoice-generator'],
    keywords: ['gstin validator', 'gst number check', 'verify gstin', 'gstin format'],
  },
  {
    slug: 'gst-invoice-generator',
    category: 'gst',
    no: 15,
    updated: '2026-12-14',
    name: 'GST Invoice Maker',
    short: 'Create a GST tax invoice and save it as PDF',
    title: 'GST Invoice Generator – Free Tax Invoice, Print or PDF',
    description: 'Make a GST tax invoice with GSTIN, HSN, CGST/SGST or IGST, totals in words, and print or save it as PDF. Free, no sign-up needed.',
    h1: 'GST invoice generator: make a tax invoice',
    intro: 'Fill in your business, the customer and the items. Tax is split into CGST and SGST or IGST automatically from the two states, and the total is written in words. Print it or save it as a PDF.',
    steps: ['Enter your details and the customer\'s.', 'Add items with HSN/SAC, quantity, rate and GST %.', 'Print, or choose "Save as PDF" in the print dialog.'],
    faqs: [
      { q: 'Does the invoice include everything GST rules ask for?', a: 'It includes the supplier and recipient names, addresses and GSTINs, invoice number and date, place of supply, HSN/SAC, quantities, values, rates and tax amounts. Check any extra requirements for your trade with your accountant.' },
      { q: 'Are my business details saved?', a: 'Signed-in members can save their business details and invoice number sequence. Otherwise they are kept only in this browser.' },
      { q: 'Can I make a GST invoice without a GSTIN?', a: 'No. Only a GST-registered business can issue a tax invoice and charge GST. Without registration, issue an ordinary bill or cash memo with no GST on it.' },
      { q: 'How do I save the invoice as a PDF?', a: 'Press Print and choose “Save as PDF” as the printer. On an Android phone, the print screen has the same option; on an iPhone, share the print preview to Files.' },
      { q: 'Is this an e-invoice?', a: 'No, it is a regular tax invoice. Businesses whose turnover has gone above ₹5 crore must also register B2B invoices on the government e-invoice portal (IRP), which returns an IRN and a QR code to print on them.' },
    ],
    sections: [
      {
        h2: 'What a GST tax invoice must show',
        list: [
          'Supplier: name, address and GSTIN.',
          'Invoice number and date: a serial number of up to 16 characters, unique within the financial year. Letters, digits, hyphens and slashes are allowed, such as INV/2026-27/001.',
          'Customer: name, address and GSTIN if registered. For an unregistered customer and an invoice of ₹50,000 or more, also the delivery address with the state.',
          'Items: description, HSN code for goods or SAC code for services, quantity and unit, and value.',
          'Tax: the taxable value, and the rate and amount of CGST and SGST, or of IGST.',
          'Place of supply: the state, which also decides CGST + SGST or IGST.',
          'Reverse charge: if the buyer pays the tax under reverse charge, say so; the Terms box is a good place.',
          'Signature: of the supplier or an authorised person. Sign the printed copy, or the PDF with [Sign PDF](/sign-pdf).',
        ],
        body: ['This tool fills in all of these from what you type; the CGST and SGST or IGST split follows from the two states, and the total is written in words in lakh and crore.'],
      },
      {
        h2: 'How many HSN digits?',
        body: [
          'With a turnover up to ₹5 crore in the previous year, invoices to registered customers must show at least a 4-digit HSN code. Above ₹5 crore, every invoice must show 6 digits. Services use SAC codes, which begin with 99, for example 998314 for IT design and development services.',
        ],
      },
      {
        h2: 'Tax invoice, bill of supply or e-invoice?',
        table: {
          head: ['Document', 'When it is used'],
          rows: [
            ['Tax invoice', 'A registered business selling taxable goods or services. This is what this tool makes.'],
            ['Bill of supply', 'A composition taxpayer, or a sale of exempt goods or services: no GST is charged on it.'],
            ['E-invoice (IRN and QR code)', 'Businesses above ₹5 crore turnover report each B2B invoice on the e-invoice portal before giving it to the customer.'],
            ['Credit note or debit note', 'To correct an invoice already issued: a lower or a higher value or tax, or goods returned.'],
          ],
        },
      },
      {
        h2: 'Good habits for GST billing',
        list: [
          'Numbering: start a new series each financial year, never skip or reuse a number, and keep cancelled invoices on record.',
          'Copies: for goods, print three copies (original for the buyer, duplicate for the transporter, triplicate for you); for services, two.',
          'Check the customer’s GSTIN with the [GSTIN Checker](/gstin-validator) before billing: a wrong GSTIN costs them the input tax credit.',
          'Use the right rate: the main rates since 22 September 2025 are 5%, 18% and 40%; the [GST Calculator](/gst-calculator) helps with inclusive prices.',
        ],
      },
    ],
    features: [{ key: 'saveBusiness', label: 'Save business details', hint: 'Remember the seller details and next invoice number', default: true }],
    related: ['gst-calculator', 'gstin-validator', 'number-to-words'],
    keywords: ['gst invoice generator', 'gst invoice format', 'tax invoice maker', 'free gst bill'],
  },

  {
    slug: 'gstr1-to-excel',
    category: 'gst',
    no: 21,
    updated: '2026-12-14',
    name: 'GSTR-1 to Excel',
    short: 'Many GSTR-1 PDFs into one checked Excel workbook',
    title: 'GSTR-1 PDF to Excel – Bulk Convert, Month-wise per GSTIN',
    description: 'Convert GSTR-1 PDFs from the GST portal into one Excel: month-wise per GSTIN, all GSTINs for the year, every line. Each return is checked. Free, no upload.',
    h1: 'GSTR-1 PDFs to Excel',
    intro:
      'Drop the GSTR-1 PDFs you downloaded from the portal, for any number of GSTINs and months. Each return is read and checked: its tables must add up to the Total Liability printed in it, and the HSN summary must agree. You get one workbook with a coverage grid, a month-wise sheet per GSTIN and every line of every return.',
    steps: [
      'Download GSTR-1 PDFs from the portal: Returns dashboard → GSTR-1 → View → Download PDF.',
      'Drop them all here together. GSTIN, financial year and month are read from inside each PDF.',
      'Check the coverage grid for missing months and the notes on any return, then download the Excel file.',
    ],
    faqs: [
      { q: 'Are my returns uploaded anywhere?', a: 'No. The PDFs are read by your browser on your own computer. Nothing is sent to Toolyverse or anyone else.' },
      { q: 'What does "Check notes" on a return mean?', a: 'The figures in that return did not add up the way they should, for example the tables differ from the printed Total Liability. Open that return on the portal and look at the sections named in the note.' },
      { q: 'Can it read a scanned GSTR-1?', a: 'No. It needs the PDF as downloaded from the GST portal, which contains real text. A scan or a photo of a return cannot be read.' },
      { q: 'What happens if I load the same month twice?', a: 'Both are listed, and the one with the later ARN date is used, so a revised download replaces the earlier one.' },
      { q: 'Does it work for quarterly (QRMP) returns?', a: 'Yes. The tax period is read from each return, and a quarterly return is placed at the last month of its quarter, so a year of QRMP returns fills four columns.' },
      { q: 'How many returns can I convert at once?', a: 'A whole year for many GSTINs in one go: drop all the PDFs together. There is no limit on the number of files; each one only has to be within the size limit shown by the box.' },
      { q: 'Can it read the GSTR-1 JSON or Excel from the portal?', a: 'No. It reads the PDF of the return as downloaded from the GST portal, which carries every table and the Total Liability that each return is checked against.' },
    ],
    sections: [
      {
        h2: 'What the Excel workbook holds',
        list: [
          'Returns list: every PDF read, with GSTIN, period, ARN and date, and the result of its checks.',
          'Coverage grid: GSTINs against months, so a missing month stands out at once.',
          'All GSTINs for the year: the year total of every table, one column per GSTIN.',
          'Month-wise sheet per GSTIN and year: each table of GSTR-1 down the side, the months across.',
          'Detail: every line of every return, ready to filter and pivot.',
        ],
      },
      {
        h2: 'Which GSTR-1 tables are read',
        list: [
          'Sales: 4A B2B, 4B B2B with reverse charge, 5 B2C large, 7 B2C small.',
          'Exports and SEZ: 6A exports, 6B SEZ supplies, 6C deemed exports.',
          'Table 8: nil rated, exempted and non-GST supplies.',
          'Changes: 9A amendments, 9B credit and debit notes (registered and unregistered), 9C amended notes, 10 B2C small amendments.',
          'Advances: Table 11, advances received and adjusted.',
          'Table 12 HSN summary, Table 13 documents issued, and Tables 14 and 15 for supplies through e-commerce operators.',
        ],
      },
      {
        h2: 'How each return is checked',
        body: [
          'The tables of each return are added up and compared with the Total Liability printed in the same PDF, and the HSN summary (Table 12) is compared with that total too. A return whose figures do not agree is marked “Check notes”, with the tables that differ, so a misread or an error in the return itself is seen before the figures are used. For the comparison with tax paid, load the GSTR-3B PDFs into [GSTR-1 vs GSTR-3B](/gstr1-vs-gstr3b).',
        ],
      },
    ],
    features: [{ key: 'detailSheet', label: 'Detail sheet', hint: 'Offer the sheet with every line of every return', default: true }],
    limits: { publicMb: 10, memberMb: 25 },
    related: ['gstr1-vs-gstr3b', 'gstr3b-to-excel', 'gstr2b-merger'],
    keywords: ['gstr1 to excel', 'gstr-1 pdf to excel', 'gstr1 summary excel', 'gstr 1 annual summary', 'gstr 1 pdf to excel converter'],
  },
  {
    slug: 'gstr3b-to-excel',
    category: 'gst',
    no: 22,
    updated: '2026-12-14',
    name: 'GSTR-3B to Excel',
    short: 'Many GSTR-3B PDFs into one Excel: tax, ITC and cash paid',
    title: 'GSTR-3B PDF to Excel – Bulk Convert, ITC & Tax Paid Monthly',
    description: 'Convert GSTR-3B PDFs into one Excel: outward tax, ITC, interest and tax paid in cash, month-wise per GSTIN. Each return is checked. Free and private.',
    h1: 'GSTR-3B PDFs to Excel',
    intro:
      'Turn a year of GSTR-3B returns into one workbook: outward supplies, input tax credit, interest and tax paid through ITC and in cash, month by month. Every return is checked: 4A − 4B must equal 4C, tax payable must agree with Table 3.1, and ITC used plus cash must equal the tax payable.',
    steps: [
      'Download GSTR-3B PDFs from the portal: Returns dashboard → GSTR-3B → Download filed GSTR-3B.',
      'Drop them all here together; GSTINs, months and years are sorted automatically.',
      'Check the coverage grid and any notes, then download the Excel file.',
    ],
    faqs: [
      { q: 'What is in the Excel file?', a: 'A list of the returns read, a coverage grid, all GSTINs for the year side by side, one month-wise sheet per GSTIN, the tax liability breakup printed in each return, and optionally every figure of every return.' },
      { q: 'Why does a return show "Check notes"?', a: 'Its own figures do not agree, for example net ITC is not 4A minus 4B, or tax paid does not equal tax payable. The note names the heads that differ.' },
      { q: 'Does it work for quarterly (QRMP) returns?', a: 'Yes, the tax period is read from the return; quarterly returns are placed at the last month of their quarter.' },
      { q: 'Where do I download the filed GSTR-3B as a PDF?', a: 'On the GST portal, go to Services → Returns → Returns Dashboard, choose the financial year and the period, and download the filed GSTR-3B from its tile. Do this for each month (or quarter) and drop all the PDFs here together.' },
      { q: 'Does it read older returns without Table 3.1.1?', a: 'Yes. Table 3.1.1, for supplies made through e-commerce operators under section 9(5), was added to GSTR-3B later; in returns that do not have it, those figures are simply left blank.' },
    ],
    sections: [
      {
        h2: 'What is read from each GSTR-3B',
        list: [
          'Table 3.1: outward taxable, zero-rated, nil and exempt and non-GST supplies, and inward supplies under reverse charge, with taxable value, IGST, CGST, SGST and cess.',
          'Table 3.1.1: supplies through e-commerce operators under section 9(5).',
          'Table 3.2: inter-state supplies to unregistered persons, composition taxpayers and UIN holders.',
          'Table 4: ITC available (imports, reverse charge, ISD and all other ITC), ITC reversed, net ITC, and ITC reclaimed or ineligible.',
          'Tables 5 and 5.1: exempt, nil and non-GST inward supplies; interest and late fee.',
          'Table 6.1: tax payable, and how it was paid, through ITC under each head and in cash; plus the breakup of tax liability by period, where the return has it.',
        ],
      },
      {
        h2: 'How each return is checked',
        list: [
          'Net ITC: 4A minus 4B must equal 4C, head by head.',
          'Tax payable: the tax in 6.1 must agree with Table 3.1(a) and (b).',
          'Payment: ITC used plus cash paid must equal the net tax payable.',
          'Missing tables: a return in which Table 3.1 or 6.1 cannot be found is flagged, rather than read as zero.',
        ],
      },
    ],
    features: [{ key: 'detailSheet', label: 'Detail sheet', hint: 'Offer the sheet with every figure of every return', default: true }],
    limits: { publicMb: 10, memberMb: 25 },
    related: ['gstr1-vs-gstr3b', 'gstr1-to-excel', 'gst-calculator'],
    keywords: ['gstr3b to excel', 'gstr-3b pdf to excel', 'gstr3b summary', 'itc summary excel', 'gstr 3b pdf to excel converter'],
  },
  {
    slug: 'gstr1-vs-gstr3b',
    category: 'gst',
    no: 23,
    updated: '2026-12-14',
    name: 'GSTR-1 vs GSTR-3B',
    short: 'Reconcile GSTR-1 with GSTR-3B, month by month and table by table',
    title: 'GSTR-1 vs GSTR-3B Reconciliation – Free, Month-wise, Excel',
    description: 'Reconcile GSTR-1 with GSTR-3B from the portal PDFs: taxable value, IGST, CGST, SGST and cess, month by month with a year view and an Excel of every difference.',
    h1: 'Reconcile GSTR-1 with GSTR-3B',
    intro:
      'Drop GSTR-1 and GSTR-3B PDFs together, for any GSTINs and months. They are paired by GSTIN and month and compared table by table: taxable supplies, zero-rated, nil and exempt, non-GST, e-commerce supplies and total liability, for taxable value, IGST, CGST, SGST and cess. Differences are shown as GSTR-3B minus GSTR-1.',
    steps: [
      'Download both returns for the months you need from the GST portal as PDFs.',
      'Drop them all here together; set the difference you can ignore (₹1 by default).',
      'Click a GSTIN and a month to see both returns side by side, then download the Excel file.',
    ],
    faqs: [
      { q: 'Which figures are compared?', a: '3.1(a) is compared with B2B, B2CL, B2CS and deemed exports including credit/debit notes, amendments and advances; 3.1(b) with exports and SEZ; 3.1(c) and 3.1(e) with Table 8; 3.1.1 with Tables 14 and 15; and the total liability. The full list is shown before you load files.' },
      { q: 'What does a positive difference mean?', a: 'More was reported in GSTR-3B than in GSTR-1 for that head and month. A negative difference means GSTR-1 shows more.' },
      { q: 'Can I reconcile GSTR-2B with GSTR-3B here?', a: 'Not yet. To check the input tax credit in your books against GSTR-2B bill by bill, use [GSTR-2B vs Purchase Register](/gstr2b-vs-purchase-register).' },
      { q: 'How do I reconcile GSTR-1 with GSTR-3B?', a: 'Download both returns as PDFs from the GST portal for every month of the year and drop them here together. They are paired by GSTIN and month, and each head is shown as GSTR-3B minus GSTR-1. Then find the reason for each difference (often timing, amendments or credit notes) and settle it in a later return.' },
      { q: 'Where can I get a GSTR-1 vs GSTR-3B reconciliation in Excel for free?', a: 'Here, with no sign-up. Once the PDFs are read, download the Excel report: a summary for each GSTIN and year, the months loaded, a month-wise comparison sheet and a list of every difference above the amount you choose to ignore.' },
      { q: 'Does it work for quarterly (QRMP) returns?', a: 'Yes. A quarterly GSTR-1 and a quarterly GSTR-3B are both placed at the last month of their quarter, so they are compared quarter against quarter.' },
    ],
    sections: [
      {
        h2: 'How to reconcile GSTR-1 with GSTR-3B',
        list: [
          'Download both returns: the filed GSTR-1 and GSTR-3B of every month (or quarter) of the year, as PDFs from the Returns Dashboard on the GST portal.',
          'Load them together: drop all the PDFs here at once. They are paired by GSTIN and month, and the coverage grid shows any month where one of the two is missing.',
          'Read the differences: each head is shown as GSTR-3B minus GSTR-1, month by month and for the year. Set the amount to ignore (₹1 by default) so that rounding does not show.',
          'Find the reason: most differences come from timing, amendments or credit notes; see the common reasons below.',
          'Settle each gap: sales missing from GSTR-1 can be reported in a later GSTR-1, and tax short-paid in GSTR-3B can be paid in a later GSTR-3B or through DRC-03, with interest. Doing this before the annual return keeps GSTR-9 simple.',
        ],
      },
      {
        h2: 'Why GSTR-1 and GSTR-3B differ',
        list: [
          'Timing: an invoice reported in GSTR-1 of one month and in GSTR-3B of another.',
          'Amendments: an invoice corrected in Table 9A or 10 of a later GSTR-1, while the tax was adjusted in a different month’s GSTR-3B.',
          'Credit and debit notes: a note reported in GSTR-1 of one month and adjusted in GSTR-3B of another.',
          'Advances: tax on advances received (Table 11 of GSTR-1) paid or adjusted in a different month in GSTR-3B.',
          'Tax paid through DRC-03: it does not appear in GSTR-3B, so that month still shows the difference; keep a note of the payment.',
          'E-commerce sales: supplies through operators under section 9(5) go in Table 3.1.1 of GSTR-3B and Tables 14 and 15 of GSTR-1.',
          'Mistakes: a wrong rate, IGST charged where CGST and SGST were due (or the other way round), or an invoice left out.',
        ],
      },
      {
        h2: 'What the Excel report holds',
        list: [
          'Summary: for each GSTIN and year, every comparison with the months compared, the months with a difference and the year difference by head.',
          'Coverage: which returns were loaded for each GSTIN and month.',
          'One sheet per GSTIN and year: GSTR-3B, GSTR-1 and the difference side by side, month by month, with the year total.',
          'Differences: every month-level difference above the amount you chose to ignore, ready to work through.',
        ],
      },
    ],
    limits: { publicMb: 10, memberMb: 25 },
    related: ['gstr1-to-excel', 'gstr3b-to-excel', 'gstr2b-merger'],
    keywords: ['gstr1 vs gstr3b reconciliation', 'gstr 1 and 3b reconciliation', 'gst reconciliation excel', 'gstr3b vs gstr1', 'gstr 1 vs 3b reconciliation format in excel'],
  },
  {
    slug: 'gstr2b-merger',
    category: 'gst',
    no: 24,
    updated: '2026-12-14',
    name: 'GSTR-2B Merger',
    short: 'Add GSTR-2B Excel downloads to one merged workbook',
    title: 'GSTR-2B Merger – Combine GSTR-2B Excel Files (B2B, CDNR)',
    description: 'Merge GSTR-2B Excel downloads from the GST portal into one workbook: B2B, B2BA and B2B-CDNR rows with state and month added. Refresh months safely. Free.',
    h1: 'Merge GSTR-2B Excel files',
    intro:
      'Keep one running workbook of your GSTR-2B data. Drop your merged file (or start fresh) and the GSTR-2B Excel files from the portal, for any months and states. B2B, B2BA and B2B-CDNR rows come across with the State and GSTR-2B Month filled in; a month you load again replaces its old rows instead of doubling them.',
    steps: [
      'Optional: choose your existing merged GSTR-2B workbook.',
      'Add the GSTR-2B Excel downloads exactly as they come from the portal, and name the state for each GSTIN once.',
      'Check the state × month grid, then merge and download.',
    ],
    faqs: [
      { q: 'What if the portal changes the GSTR-2B Excel layout?', a: 'Each sheet is checked for the expected columns. If they moved, that sheet is skipped and flagged rather than putting values in the wrong columns.' },
      { q: 'Do I have to type the state names every time?', a: 'No. They are remembered for each GSTIN; signed-in members keep them on their account, so they work on any device.' },
      { q: 'Are the tax totals shown for checking?', a: 'Yes. The IGST, CGST and SGST of B2B invoices are totalled per file so you can tick them against the ITC Available summary on the portal.' },
      { q: 'Can I merge a whole year, or several GSTINs?', a: 'Yes. Add the downloads for any months and any of your registrations together: each GSTIN is named by its state, and rows are kept apart by state and month. Months of different financial years can sit in the same workbook.' },
      { q: 'Can it read the GSTR-2B JSON file?', a: 'No, the merger takes the Excel download from the portal. To check GSTR-2B against your books, [GSTR-2B vs Purchase Register](/gstr2b-vs-purchase-register) reads both the Excel and the JSON files.' },
    ],
    sections: [
      {
        h2: 'What the merged workbook holds',
        list: [
          'Three sheets, as in the portal download: B2B invoices, B2BA amended invoices and B2B-CDNR credit and debit notes.',
          'Two columns in front: State (of your registration) and GSTR-2B Month, so one sheet holds every month and state and can be filtered or pivoted.',
          'The portal’s columns after them: supplier GSTIN and name, invoice number, type and date, value, place of supply, reverse charge, taxable value, IGST, CGST, SGST and cess.',
        ],
      },
      {
        h2: 'Refreshing a month',
        body: [
          'When you download a month’s GSTR-2B again, choose your merged workbook, add the new download and merge: the rows of that state and month are replaced and every other month stays as it was, so nothing is counted twice. To check the merged data against your purchases, open it in [GSTR-2B vs Purchase Register](/gstr2b-vs-purchase-register).',
        ],
      },
    ],
    features: [{ key: 'saveStateNames', label: 'Remember state names', hint: 'Remember the state name typed for each GSTIN', default: true }],
    limits: { publicMb: 15, memberMb: 50 },
    related: ['gstr2b-vs-purchase-register', 'gstr1-vs-gstr3b', 'gstin-validator'],
    keywords: ['gstr2b merger', 'merge gstr 2b excel', 'gstr2b combine', 'gstr 2b consolidated'],
  },

  {
    slug: 'gstr2b-vs-purchase-register',
    category: 'gst',
    no: 78,
    updated: '2026-11-25',
    name: 'GSTR-2B vs Purchase Register',
    short: 'Reconcile input tax credit: GSTR-2B against your books',
    title: 'GSTR-2B vs Purchase Register – ITC Reconciliation in Excel',
    description: 'Reconcile GSTR-2B with your purchase register: matched, differing and missing invoices, supplier-wise ITC difference and Excel report. Free, nothing uploaded.',
    h1: 'GSTR-2B vs purchase register reconciliation',
    intro:
      'Check your input tax credit before you claim it. Add the GSTR-2B Excel or JSON files from the GST portal (any months, any of your GSTINs) and your purchase register from Tally, Busy, SAP or Excel. Every bill is matched with what your suppliers reported, even when the invoice number is written differently, and imports by their bill of entry. You see what matches, what differs and what is missing on either side, which bills are near the Section 16(4) time limit, and a message for each supplier to follow up. Both files are read in your browser and never uploaded.',
    steps: [
      'Add the GSTR-2B downloads from the portal, Excel or JSON, or the workbook made with the GSTR-2B Merger.',
      'Add your purchase register and check the columns found for supplier GSTIN, invoice number, date, taxable value and tax.',
      'Read the result by outcome, month or supplier; confirm probable matches and pair bills the tool could not.',
      'Download the Excel report with every bill, the month-wise totals and a follow-up message per supplier.',
    ],
    sections: [
      {
        h2: 'How bills are matched',
        list: [
          'Same supplier GSTIN and invoice number: letters and digits compared, so "INV/045" and "INV-045" match.',
          'Invoice numbers written differently: the year part, punctuation and leading zeros are set aside, so "INV/2026-27/0045" matches "inv-45".',
          'Probable matches, for you to confirm: the same number part with the same tax; the same supplier, taxable value and tax within a month; or the same invoice under another GSTIN of the same PAN (a branch in another state).',
          'Each pair is then compared head by head: taxable value, IGST, CGST, SGST and cess, within the tolerance you set. IGST booked as CGST + SGST (or the other way round) is pointed out.',
          'Credit notes are matched with credit notes and purchase returns, never with invoices.',
          'Imports (IMPG and IMPGSEZ) are matched by the bill of entry number, or by the same taxable value and IGST within a month.',
          'You decide the rest: confirm a probable match or turn it down, and pair a bill missing on one side with one missing on the other. The totals and the report follow your decisions.',
        ],
      },
      {
        h2: 'What the result tells you',
        table: {
          head: ['Result', 'What to do'],
          rows: [
            ['Matched', 'Nothing: the supplier reported the bill as you booked it.'],
            ['Amounts differ', 'Check the bill: a typing error in the books, a rate difference, or the supplier reported it wrongly.'],
            ['Probable match', 'Confirm the pair: the invoice number does not match exactly.'],
            ['In 2B, not in books', 'Book the bill if it is yours; it may also be booked without the GSTIN or under another number.'],
            ['In books, not in 2B', 'Follow up with the supplier: credit is available only once they report the bill in their GSTR-1.'],
            ['In books, outside the 2B months', 'Dated outside the GSTR-2B months loaded: add those months to check them.'],
          ],
        },
      },
      {
        h2: 'Time limit, months and follow-up',
        list: [
          'Section 16(4): ITC on a bill can be taken until 30 November after the end of its financial year (or the annual return, if filed earlier). Bills still open within 60 days of that date, or past it, are counted at the top and marked on each line.',
          'Month-wise: the ITC in each month’s GSTR-2B against what you booked that month, to hold against GSTR-3B. A bill booked in April that appears in May’s GSTR-2B is noted on the bill.',
          'Follow-up: for each supplier, the bills in your books but not in GSTR-2B and those reported with less tax, with a message ready to copy into an email.',
        ],
      },
      {
        h2: 'Purchase registers it reads',
        body: [
          'Any Excel or CSV with one row per bill. The heading row is found even under report titles, and the columns are recognised by their headings: supplier GSTIN, supplier invoice number (preferred over your own voucher number), invoice date, taxable value, IGST, CGST, SGST or UTGST, cess, invoice value and voucher type. Tax split over several columns, such as Tally’s "IGST @5%" and "IGST @18%", is added together. Rows without a supplier GSTIN (unregistered purchases, totals) are left out and counted; imports are read by their bill of entry number. A voucher date column tells when a bill was booked. Debit notes and purchase returns lower the credit, as the supplier’s credit notes do in GSTR-2B. If you correct the columns, your choice is remembered in this browser for registers laid out the same way.',
        ],
      },
    ],
    faqs: [
      { q: 'Which GSTR-2B files can I use?', a: 'The Excel or JSON file downloaded from the GST portal for each month, as it comes (a zipped JSON too), or the merged workbook made with the GSTR-2B Merger. B2B invoices, amendments (B2BA), credit and debit notes (B2B-CDNR) and imports (IMPG, IMPGSEZ) are all read. A GSTR-2A JSON works the same way. ISD entries are counted but not compared, as they have no supplier invoice in the books.' },
      { q: 'My purchase register has several GSTINs of ours. Does that matter?', a: 'No. Bills are matched by the supplier GSTIN and the invoice number, which identify a bill on their own. Load the GSTR-2B files of all your GSTINs together.' },
      { q: 'Why are some bills "outside the 2B months"?', a: 'They are dated before the first or after the last GSTR-2B month you loaded, so their supplier returns were not part of the comparison. They are kept apart so they do not inflate the missing list.' },
      { q: 'How is the ITC time limit worked out?', a: 'From the invoice date: the financial year it falls in ends on 31 March, and the credit can be taken until the following 30 November (Section 16(4)), or the date you file the annual return if that is earlier. Only bills still open are flagged: missing on one side, differing, or a probable match not yet confirmed.' },
      { q: 'Can I pair two bills myself?', a: 'Yes. On a bill missing from one side, choose Pair and pick the bill from the other side (same supplier PAN). Probable matches can be confirmed or turned down. The amounts are still compared, and the report notes what you decided.' },
      { q: 'Can a small rounding difference be ignored?', a: 'Yes. Set the amount that still counts as equal (₹1 by default) for each tax head and the taxable value.' },
      { q: 'Is my data uploaded anywhere?', a: 'No. Both files are read and compared in your browser, and the report is made on your device.' },
    ],
    featureList: ['Reads GSTR-2B Excel and JSON downloads and merged workbooks', 'Reads purchase registers from Tally, Busy, SAP and Excel', 'Matches invoice numbers written differently', 'Imports matched by bill of entry', 'Probable matches across GSTINs of the same PAN', 'Confirm, turn down or pair bills yourself', 'Section 16(4) time limit flagged', 'Month-wise ITC for GSTR-3B', 'Supplier-wise difference and follow-up messages', 'Excel report'],
    limits: { publicMb: 15, memberMb: 50 },
    related: ['gstr2b-merger', 'gstr1-vs-gstr3b', 'gstin-validator'],
    keywords: ['gstr 2b vs purchase register', 'gstr2b reconciliation', 'itc reconciliation excel', 'gstr 2b reconciliation with books', 'purchase register reconciliation', '2b vs books', 'gstr 2b json to excel reconciliation', 'itc time limit section 16(4)', 'supplier follow-up gstr 2b'],
  },

  // ---- Converters --------------------------------------------------------------------------------
  {
    slug: 'unit-converter',
    category: 'convert',
    no: 16,
    updated: '2026-12-14',
    name: 'Unit Converter',
    short: 'Length, weight, area, volume, temperature and more',
    title: 'Unit Converter – Length, Weight, Area, Bigha & Gaj',
    description: 'Convert km, miles, kg, pounds, litres, °C and °F, and Indian land units: gaj, guntha, acre and bigha, with the bigha size of your state.',
    h1: 'Unit converter: length, weight, area and more',
    intro: 'Type a value in any box and every other unit updates. Indian land units (gaj, guntha, bigha) are included. A bigha is not the same size everywhere, so choose your state’s size, or type the size used in your village in square feet.',
    steps: ['Choose what you are measuring.', 'For land in bigha, choose your state’s size of a bigha, or type your own in square feet.', 'Type a number in any unit; every other unit updates.'],
    faqs: [
      { q: 'How big is a bigha?', a: 'It depends on the state, and sometimes on the district. In West Bengal and Assam it is 14,400 square feet (1,600 square yards), the size the converter starts with. Where Rajasthan measures with the 165-foot chain it is 27,225 square feet, in Delhi and Haryana 9,075, and in Uttarakhand about 6,806. The table on this page lists every size the converter offers.' },
      { q: 'How many square feet are in a gaj?', a: 'One square gaj (square yard) is 9 square feet.' },
      { q: 'How many bigha are in an acre?', a: 'It depends on the bigha. An acre is 3.025 bigha at the West Bengal size, 1.6 bigha (1 bigha 12 biswa) where a bigha is 3,025 square yards, 2.5 bigha with Rajasthan’s 132-foot chain, 4 bigha 16 biswa in Delhi and Haryana, and 6 bigha 8 biswa in Uttarakhand.' },
      { q: 'How many guntha are in an acre?', a: '40. A guntha is 121 square yards (1,089 square feet), and an acre is 4,840 square yards.' },
      { q: 'How do I convert my own state’s bigha?', a: 'Choose Area, then pick your state in “Size of a bigha”. If your state or district is not in the list, choose “Other: type your own size” and enter one bigha in square feet; the tehsil or patwari can tell you the size used in your village.' },
      { q: 'Where do the bigha sizes come from?', a: 'From state government sources: West Bengal’s registration department, Assam’s statistical handbook, Bihar’s revenue glossary, Delhi’s revenue department, Haryana’s land records site, a Punjab government table of land measures, Rajasthan’s Land Records Rules of 1957, Gujarat’s revenue department and the Uttarakhand Academy of Administration. Uttar Pradesh, Madhya Pradesh, Himachal Pradesh and Jharkhand are not listed, because no official state-wide size was found.' },
    ],
    sections: [
      {
        h2: 'Indian land measurement',
        list: [
          'Gaj: one square yard (about 0.836 square metre); plot sizes in north India are usually given in gaj.',
          'Guntha: 121 square yards, common in Maharashtra, Gujarat and Karnataka; 40 guntha make an acre.',
          'Bigha: differs from state to state, and in some states from district to district. Choose your state in the converter, or type your own size in square feet; it starts at 14,400 square feet, the West Bengal and Assam size.',
          'Acre and hectare: one hectare is about 2.47 acres.',
        ],
        body: ['Before buying or selling land, confirm the size of a bigha or other local unit with the tehsil or patwari, since the same name can mean quite different areas in neighbouring districts.'],
      },
      {
        h2: 'How big is a bigha in each state?',
        body: [
          'These are the sizes the converter offers, from state government sources. Within a state a bigha can still differ from district to district, or even village to village, so check the figure with the tehsil or patwari before any land deal.',
          'Not listed: Uttar Pradesh, Madhya Pradesh, Himachal Pradesh and Jharkhand, where no official state-wide size was found. Choose “Other” in the converter and type the local size in square feet.',
        ],
        table: {
          head: ['State or area', 'One bigha', 'An acre is'],
          rows: [
            ['West Bengal', '14,400 sq ft (20 katha of 720 sq ft)', '3.025 bigha'],
            ['Assam', '14,400 sq ft (5 katha, 100 lessa)', '3.025 bigha'],
            ['Bihar, Patna area', 'about 27,220 sq ft (20 katha of about 1,361 sq ft)', 'about 1.6 bigha'],
            ['Delhi', '9,075 sq ft (about 1,008 sq yd)', '4 bigha 16 biswa'],
            ['Haryana, where land is recorded in bigha', '9,075 sq ft', '4 bigha 16 biswa'],
            ['Punjab: Fazilka, Ropar, former Patiala, Nabha, Malerkotla', '9,075 sq ft', '4 bigha 16 biswa'],
            ['Punjab: Ludhiana, former Jind state', '27,225 sq ft (3,025 sq yd)', '1 bigha 12 biswa'],
            ['Rajasthan, 165 ft chain', '27,225 sq ft', '1 bigha 12 biswa'],
            ['Rajasthan, 152½ ft chain', '23,256 sq ft', '1 bigha 17½ biswa'],
            ['Rajasthan, 150 ft chain', '22,500 sq ft', 'about 1.94 bigha'],
            ['Rajasthan, 132 ft chain', '17,424 sq ft', '2½ bigha'],
            ['Rajasthan, 127½ ft chain', '16,256 sq ft', 'about 2.68 bigha'],
            ['Rajasthan, 110 ft chain', '12,100 sq ft', '3 bigha 12 biswa'],
            ['Gujarat, Saurashtra (vigha of 16 guntha)', '17,424 sq ft', '2½ vigha'],
            ['Gujarat, former Gaekwad areas of Saurashtra (24 guntha)', '26,136 sq ft', 'about 1.67 vigha'],
            ['Uttarakhand', 'about 6,806 sq ft (82½ ft × 82½ ft)', '6 bigha 8 biswa'],
          ],
        },
      },
      {
        h2: 'Which chain does a Rajasthan district use?',
        body: [
          'Rajasthan’s Land Revenue (Land Records) Rules, 1957 list the measuring chain for each district. One chain by one chain makes a bigha, so a longer chain means a bigger bigha. Some districts use more than one, depending on the former state an area belonged to; the rules name the districts as they were then.',
        ],
        list: [
          '165 ft: Alwar and Jhunjhunu; parts of Jaipur, Tonk, Sawai Madhopur, Sikar, Bikaner, Churu, Ganganagar, Udaipur, Chittorgarh, Kota and Jhalawar.',
          '152½ ft: parts of Udaipur, Chittorgarh and Bhilwara.',
          '150 ft: Dholpur; parts of Sawai Madhopur and Chittorgarh.',
          '132 ft: Bharatpur, Jodhpur, Barmer, Jalore, Pali, Nagaur, Jaisalmer, Sirohi, Dungarpur, Banswara and Bundi; parts of Jaipur, Tonk, Udaipur, Bhilwara, Kota and Jhalawar.',
          '127½ ft: parts of Bikaner, Churu and Ganganagar.',
          '110 ft: part of Sikar, the former Sikar thikana.',
        ],
      },
      {
        h2: 'What it converts',
        list: [
          'Length: millimetre, centimetre, metre, kilometre, inch, foot, yard (gaj), mile and nautical mile.',
          'Weight: milligram, gram, kilogram, quintal, tonne, ounce, pound, tola (11.664 g) and carat.',
          'Area: square foot, square yard (gaj), square metre, guntha, bigha, acre, hectare and square kilometre.',
          'Volume: millilitre, litre, cubic metre, teaspoon, tablespoon, cup, US and UK gallon, and cubic foot.',
          'Temperature: Celsius, Fahrenheit and Kelvin.',
          'Speed: km per hour, metres per second, miles per hour and knots.',
          'Data: byte, KB, MB, GB and TB, counted in steps of 1,024.',
        ],
      },
    ],
    related: ['number-to-words', 'age-calculator', 'case-converter'],
    keywords: ['unit converter', 'cm to inches', 'kg to pounds', 'acre to bigha', 'bigha to square feet', 'bigha size by state', 'bigha in rajasthan', 'gaj to square feet'],
  },
  {
    slug: 'number-to-words',
    category: 'convert',
    no: 17,
    updated: '2026-12-14',
    name: 'Number to Words',
    short: 'Write amounts in words, in lakh/crore or million style',
    title: 'Number to Words – Rupees in Words (Lakh, Crore) Converter',
    description: 'Convert a number or amount into words in Indian style (lakh, crore) or international style (million). Rupees and paise for cheques and invoices.',
    h1: 'Number to words: amounts in lakh and crore',
    intro: 'For cheques, invoices and agreements: 12,34,567.50 becomes "Rupees Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven and Fifty Paise Only".',
    steps: ['Type the number.', 'Choose Indian or international style, and rupees if you need them.', 'Copy the words.'],
    faqs: [
      { q: 'What is the largest number it handles?', a: 'Numbers of up to 18 digits: 9,99,99,99,99,99,99,99,999 in Indian style, where amounts from a crore crore up are written with crore twice, and up to the quadrillions in international style.' },
      { q: 'Is it written lakh or lac?', a: 'Lakh, the spelling used by the Reserve Bank of India and in official documents.' },
      { q: 'How do you write 1,50,000 in words?', a: 'One Lakh Fifty Thousand. As an amount on a cheque: “Rupees One Lakh Fifty Thousand Only”.' },
      { q: 'How do I write paise in words?', a: 'Type the amount with its decimals and choose rupees: 1,250.50 becomes “Rupees One Thousand Two Hundred Fifty and Fifty Paise Only”.' },
      { q: 'How many lakhs make a million?', a: 'Ten. One million is 10,00,000, which is ten lakh, and one crore is ten million.' },
      { q: 'Where do the commas go in Indian numbers?', a: 'After the last three digits, then after every two: 1,23,45,678. The number is shown grouped this way as you type.' },
    ],
    sections: [
      {
        h2: 'Writing the amount on a cheque',
        list: [
          'Indian style: lakh and crore, as banks expect: 1,50,000 is One Lakh Fifty Thousand.',
          'Paise: decimals add "and Fifty Paise" after the rupees.',
          '"Only" at the end: closes the amount so nothing can be added after it.',
          'International style: million and billion, for documents for clients abroad.',
        ],
        body: ['Choose Title case, CAPITALS or lower case to match the document. The [GST Invoice Maker](/gst-invoice-generator) writes the invoice total in words for you.'],
      },
      {
        h2: 'Lakh, crore, million and billion',
        table: {
          head: ['Number', 'Indian style', 'International style'],
          rows: [
            ['1,00,000 (100,000)', 'One Lakh', 'One Hundred Thousand'],
            ['10,00,000 (1,000,000)', 'Ten Lakh', 'One Million'],
            ['1,00,00,000 (10,000,000)', 'One Crore', 'Ten Million'],
            ['1,00,00,00,000 (1,000,000,000)', 'One Hundred Crore', 'One Billion'],
            ['10,00,00,00,00,000 (1,000,000,000,000)', 'One Lakh Crore', 'One Trillion'],
          ],
        },
      },
    ],
    related: ['gst-invoice-generator', 'gst-calculator', 'unit-converter'],
    keywords: ['number to words', 'amount in words', 'rupees in words', 'number to words indian'],
  },
  {
    slug: 'age-calculator',
    category: 'convert',
    no: 18,
    updated: '2026-12-14',
    name: 'Age Calculator',
    short: 'Exact age in years, months and days on any date',
    title: 'Age Calculator – Exact Age in Years, Months and Days',
    description: 'Find your exact age, or the gap between two dates, in years, months and days, plus total days and the next birthday. Free age calculator.',
    h1: 'Age calculator: exact age from date of birth',
    intro: 'Work out an age on a particular date (for example the cut-off date of an exam), or the time between any two dates.',
    steps: ['Enter the date of birth.', 'Change "age on" if you need a date other than today.', 'Read years, months, days and the totals.'],
    faqs: [
      { q: 'How are months counted?', a: 'As calendar months: from 15 January to 15 February is one month, whatever the number of days.' },
      { q: 'Are leap years counted?', a: 'Yes. Days are counted on the real calendar, including 29 February.' },
      { q: 'Does it count both the first and the last day?', a: 'No. It counts the days between the two dates, as ages are normally given: from 1 January to 31 January is 30 days. If a notice counts both days, add one.' },
      { q: 'What if I was born on 29 February?', a: 'Your age is still counted on the real calendar. In years without a 29 February, 1 March counts as your birthday: the next birthday is shown on that day, and your age goes up by a year on it.' },
    ],
    sections: [
      {
        h2: 'Age on an exam’s cut-off date',
        body: [
          'Recruitment and admission notices set the age limit on a particular date, often the first day of a month in the exam year. Enter your date of birth and set "age on" to that date to see exactly how old you will be then, in years, months and days.',
          'It works for any two dates: a notice period, the length of a loan, or the days left until a deadline. The total in days and the next birthday are shown too.',
        ],
      },
      {
        h2: 'How the age is worked out',
        list: [
          'Whole months first: the months are counted on the calendar, and a month is complete only when the same day of the month is reached again.',
          'Then the days: the days left after the last whole month, without counting the date of birth itself.',
          'Totals: the same span in months, weeks and days, for forms that ask for it.',
          'Next birthday: its date, its weekday and the days left until it.',
          'Example: born on 20 August 2003, the age on 1 January 2026 is 22 years, 4 months and 12 days: 22 years to 20 August 2025, 4 months to 20 December, then 12 days.',
        ],
      },
    ],
    related: ['unit-converter', 'number-to-words'],
    keywords: ['age calculator', 'calculate age from date of birth', 'date difference', 'age calculator as on date', 'exact age calculator'],
  },
  {
    slug: 'case-converter',
    category: 'convert',
    no: 19,
    updated: '2026-12-14',
    name: 'Case Converter',
    short: 'UPPER, lower, Title and Sentence case in one click',
    title: 'Case Converter – Uppercase, Lowercase, Title Case Online',
    description: 'Change text to UPPERCASE, lowercase, Title Case, Sentence case, camelCase, snake_case, kebab-case or tOGGLE cASE, and remove extra spaces. Free.',
    h1: 'Case converter: upper, lower, title and more',
    intro: 'Paste text and switch it between cases without retyping. Useful for headings, spreadsheets and text copied from PDFs that arrived in capitals.',
    steps: ['Paste your text.', 'Click the case you want.', 'Copy the result.'],
    faqs: [
      { q: 'Does Title Case keep short words lower-case?', a: 'Yes: a, an, the, and, of, in and similar words stay lower-case unless they start the title.' },
      { q: 'Is my text saved anywhere?', a: 'No. The text is changed in your browser and is not sent to us.' },
      { q: 'How do I change capital letters to small letters?', a: 'Paste the text and click lower case. For normal writing, Sentence case is usually better: it keeps a capital at the start of each sentence.' },
      { q: 'How do I change case in Word or Excel?', a: 'In Word on Windows, select the text and press Shift+F3 to switch between lowercase, UPPERCASE and Capitalize Each Word. In Excel, use =UPPER(A1), =LOWER(A1) or =PROPER(A1) in a new column. Or paste the text here and copy it back.' },
    ],
    sections: [
      {
        h2: 'Which case for what',
        list: [
          'Sentence case: normal writing, for text that arrived in capitals.',
          'Title Case: headings and the names of books, reports and courses.',
          'UPPERCASE: form fields and labels that must be in capitals.',
          'lowercase: email addresses and user names.',
          'camelCase: names in programming code.',
          'snake_case: words joined by underscores, for names in code and database columns.',
          'kebab-case: words joined by hyphens, for web addresses and file names.',
          'tOGGLE cASE: swaps capitals and small letters, to fix text typed with Caps Lock on.',
        ],
        body: ['Extra spaces and broken lines, common in text copied from PDFs, can be cleaned in the same step. Count the result with the [Word Counter](/word-counter).'],
      },
    ],
    related: ['word-counter', 'number-to-words'],
    keywords: ['case converter', 'uppercase to lowercase', 'title case converter', 'capital to small letters', 'lowercase to uppercase'],
  },
  {
    slug: 'word-counter',
    category: 'convert',
    no: 20,
    updated: '2026-12-15',
    name: 'Word Counter',
    short: 'Words, characters, sentences, reading and speaking time',
    title: 'Word Counter – Count Words and Characters Online',
    description: 'Count words, characters with and without spaces, sentences, paragraphs, reading and speaking time as you type. Works with Hindi and other languages.',
    h1: 'Word counter: count words and characters',
    intro: 'Type or paste text to see its length as you write: handy for essays, social posts, meta descriptions and application forms with word limits.',
    steps: ['Type or paste text.', 'Read the counts as they update.'],
    faqs: [
      { q: 'Does it count Hindi words correctly?', a: 'Yes, words are counted by spaces and punctuation in any script, and characters are counted as you see them.' },
      { q: 'Are spaces counted as characters?', a: 'Both totals are shown: characters with spaces and without.' },
      { q: 'Does it understand the Hindi full stop (।)?', a: 'Yes. A sentence ends at a full stop, question mark, exclamation mark or the Hindi purna viram (।), so Hindi text is split into sentences correctly.' },
      { q: 'Are numbers counted as words?', a: 'Yes, each number is one word: 2026 and 12.5 are one word each, and so are numbers written with commas, such as 1,250 or 12,34,567.' },
      { q: 'How long will my speech take?', a: 'Speaking time is shown next to reading time. It assumes 140 words a minute, so a 5-minute speech is about 700 words. Fast speakers say 160 or more words a minute, so practise aloud once to check.' },
      { q: 'How many words are on a page?', a: 'Roughly 500 words on an A4 page typed with single line spacing, and about 250 with double spacing. The font, its size and the margins change this, so check a word limit rather than a page count.' },
    ],
    sections: [
      {
        h2: 'Common limits to check against',
        list: [
          'Meta description: about 150 to 160 characters before search engines cut it off.',
          'Post on X: 280 characters.',
          'Essays and statements of purpose: often 500 to 1,000 words; check the instructions.',
          'Application form answers: many count characters including spaces.',
        ],
        body: ['Reading time assumes 220 words a minute, so a 1,000-word article takes about four and a half minutes to read. Speaking time assumes 140 words a minute, a calm pace for a speech or presentation, so the same 1,000 words take about seven minutes to say aloud.'],
      },
    ],
    related: ['case-converter'],
    keywords: ['word counter', 'character counter', 'count words online'],
  },
];

// Landing pages for each PDF editor search intent (sign, fill forms, OCR, redact...), and for
// the exact searches people make for the other tools (compress to 20 KB, PNG to JPG...), and the
// most used PDF and photo pages in Hindi.
TOOLS.push(...EDITOR_PAGES, ...LANDING_PAGES, QR_TOOL, ...QR_PAGES, QR_SCANNER, TYPING_TOOL, ...TYPING_PAGES, ...TALLY_TOOLS, ...TALLY_PAGES, ...DOC_TOOLS, ...PHOTO_TOOLS, ...HINDI_PAGES);

export const toolBySlug = new Map(TOOLS.map((t) => [t.slug, t]));
export const categoryById = new Map(CATEGORIES.map((c) => [c.id, c]));
export const categoryBySlug = new Map(CATEGORIES.map((c) => [c.slug, c]));
export const toolsIn = (id: CategoryId) => TOOLS.filter((t) => t.category === id);
export const toolPath = (t: Tool) => `/${t.slug}`;
export const categoryPath = (c: Category) => `/${c.slug}`;
export const toolNo = (t: Tool) => String(t.no).padStart(3, '0');
