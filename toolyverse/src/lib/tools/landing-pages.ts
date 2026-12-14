import type { Tool } from './registry';

/**
 * Pages for the exact things people type into a search box ("compress image to 20 kb",
 * "png to jpg", "passport size photo"). Each opens an existing tool already set up for that
 * job (Tool.preset) and carries help written for that job, so it answers the search on its
 * own instead of repeating the general tool page. The admin can switch each one off.
 */

const UPDATED = '2026-11-17';
const imageLimits = { publicMb: 15, memberMb: 50 };
const compress = { category: 'image', opens: 'compress-image', limits: imageLimits, updated: UPDATED } as const;
const compressPdf = { category: 'pdf', opens: 'compress-pdf', limits: { publicMb: 25, memberMb: 150 }, updated: '2026-12-08' } as const;
const convert = { category: 'image', opens: 'convert-image', limits: imageLimits, updated: UPDATED } as const;
const pdfPages = { category: 'pdf', opens: 'organize-pdf', limits: { publicMb: 25, memberMb: 100 }, updated: '2026-12-09' } as const;

export const LANDING_PAGES: Tool[] = [
  // ---- Compress to a size ------------------------------------------------------------------------
  {
    ...compress,
    slug: 'compress-image-to-10kb',
    updated: '2026-12-14',
    no: 128,
    preset: { kb: '10' },
    name: 'Compress Image to 10 KB',
    short: 'Shrink a signature or small photo to under 10 KB',
    title: 'Compress Image to 10 KB Online – Signature & Small Photo',
    description: 'Reduce a signature or small photo to 10 KB or less for online forms. Resize it to the form’s pixels first for a sharp result. Free, nothing uploaded.',
    h1: 'Compress an image to 10 KB',
    intro:
      '10 KB is the smallest limit you meet on online forms, nearly always for the signature. Choose the image and the tool finds the best quality that still fits in 10 KB; for a clean result, set the pixel size the form asks for first.',
    steps: ['If the form gives a size in pixels, set it first with Resize Image.', 'Choose the image; the target is already 10 KB.', 'Check the preview and the size in bytes, then download.'],
    sections: [
      {
        h2: 'Why resize before you compress to 10 KB',
        body: [
          'A phone photo is thousands of pixels wide, and 10 KB holds only a small picture. On its own the compressor lowers the quality first and then the pixel size, but it stops shrinking at about 500 to 640 pixels on the longest side, because forms rarely want less. Squeezed to 10 KB at that size, a photo turns blotchy.',
          'So set the pixels the form gives first in [Resize Image](/resize-image), such as 140 × 60 for a signature or 200 × 230 for a photo. At that size 10 KB leaves room for a high quality; the tool shows the quality it used under the result, and above about 45% no blocks show.',
        ],
      },
      {
        h2: 'A clear signature in 10 KB',
        list: [
          'Ink and paper: sign with a black or dark blue pen on plain white paper. Faint ink looks grey and needs more bytes.',
          'Crop close: an empty margin costs bytes. Use [Crop Image](/crop-image) so the signature fills the picture.',
          'Shadows: a grey, shadowed page wastes bytes on the background. [Signature Resizer](/signature-resizer) turns it white and sets the pixel size and the KB limits in one go; choose “Other” and type 10 as the largest size.',
        ],
      },
      {
        h2: 'Is 10 KB the most or the least?',
        body: [
          'Read the notification carefully. Some forms want the signature under 10 KB; others, such as RBI recruitment notices, ask for 10 to 20 KB, where 10 KB is the minimum and this page is the wrong one: use [Compress Image to 20 KB](/compress-image-to-20kb). If a file comes out below a minimum, [Increase Image Size in KB](/increase-image-size-in-kb) raises it without changing the picture.',
        ],
      },
    ],
    faqs: [
      { q: 'Will the file be exactly 10 KB?', a: 'It will be at most 10,000 bytes, so it passes whether the portal counts a KB as 1,000 or 1,024 bytes. The exact size in bytes is shown under the result.' },
      { q: 'Why does my photo look blocky at 10 KB?', a: 'It was too big in pixels for 10 KB. Resize it to the size the form gives, for example 200 × 230 pixels, and compress again; the quality shown under the result will be much higher.' },
      { q: 'Is my signature uploaded anywhere?', a: 'No. The image is compressed inside your browser and saved straight to your device.' },
    ],
    related: ['compress-image-to-20kb', 'signature-resizer', 'resize-image', 'increase-image-size-in-kb'],
    keywords: ['compress image to 10kb', 'reduce photo size to 10kb', 'signature 10kb', 'image 10 kb online', 'resize signature to 10kb'],
  },
  {
    ...compress,
    slug: 'compress-image-to-20kb',
    updated: '2026-12-14',
    no: 33,
    preset: { kb: '20' },
    name: 'Compress Image to 20 KB',
    short: 'Shrink a photo or signature to under 20 KB',
    title: 'Compress Image to 20 KB Online – Photo & Signature',
    description: 'Reduce a JPG photo or signature to 20 KB or less for online application forms. Set the size, preview it and download. Free, no upload.',
    h1: 'Compress an image to 20 KB',
    intro:
      'Many online application forms accept a signature, and sometimes a photo, only when it is under 20 KB. Choose your image and the tool finds the best quality that still fits in 20 KB, making the picture smaller in pixels only if it has to.',
    steps: ['Choose the photo or the scanned signature.', 'The target is already set to 20 KB; change it if your form asks for a different limit.', 'Check the preview and the final size, then download.'],
    sections: [
      {
        h2: 'Getting a clear 20 KB signature',
        list: [
          'Start from a sharp image: sign on plain white paper with a dark pen and photograph it in daylight, without a shadow across it.',
          'Crop tightly: an empty margin costs bytes. Use [Crop Image](/crop-image) so the signature fills the picture.',
          'Pixel size: if the form gives dimensions (for example 140 × 60 pixels), set them first in [Resize Image](/resize-image), then compress.',
          'JPG, not PNG: almost every form wants JPG, and a JPG signature fits in 20 KB easily.',
        ],
      },
      {
        h2: 'What 20 KB is enough for',
        body: [
          'At 20 KB a signature stays crisp and a passport-style photo of about 200 × 230 pixels keeps faces clear. A full-size phone photo cannot be squeezed that far without becoming blurry, so the tool reduces its pixels too, the same way the form would otherwise reject it. If your form allows up to 50 KB for the photo, use [Compress Image to 50 KB](/compress-image-to-50kb) for a sharper result.',
        ],
      },
    ],
    faqs: [
      { q: 'Will the image be exactly 20 KB?', a: 'It will be 20 KB or a little under: forms reject files that are even one byte too big, so the tool always stays below the limit.' },
      { q: 'My form says 10 to 20 KB. What if it comes out smaller than 10 KB?', a: 'That happens with very simple images such as a signature on white. [Signature Resizer](/signature-resizer) keeps a signature between both limits and sets its pixels too; for any other image, [Increase Image Size in KB](/increase-image-size-in-kb) brings it up to the minimum.' },
      { q: 'Is my signature uploaded anywhere?', a: 'No. The image is compressed inside your browser and saved straight to your device.' },
    ],
    related: ['compress-image-to-10kb', 'compress-image-to-30kb', 'compress-image-to-50kb', 'resize-image', 'passport-size-photo'],
    keywords: ['compress image to 20kb', 'reduce photo size to 20kb', 'signature 20kb', 'image 20 kb online', 'resize signature to 20kb'],
  },
  {
    ...compress,
    slug: 'compress-image-to-30kb',
    updated: '2026-12-14',
    no: 129,
    preset: { kb: '30' },
    name: 'Compress Image to 30 KB',
    short: 'Shrink a photo or signature to under 30 KB',
    title: 'Compress Image to 30 KB Online – Exam Form Photo & Signature',
    description: 'Reduce a photo or signature to 30 KB or less for exam and job forms that cap uploads at 30 KB. Best quality that fits, with a preview. Free and private.',
    h1: 'Compress an image to 30 KB',
    intro:
      '30 KB is a common cap on exam and recruitment forms: the CTET bulletin of December 2024, for one, asked for a signature of 3 to 30 KB. Choose your photo or signature and the tool finds the best quality that still fits in 30 KB.',
    steps: ['Choose the photo or the signature.', 'The target is already 30 KB; change it if your form gives another limit.', 'Check the preview and the size in bytes, then download.'],
    sections: [
      {
        h2: 'What fits in 30 KB',
        body: [
          'A passport-size photo of 413 × 531 pixels, which is 3.5 × 4.5 cm at 300 dpi, keeps its size here: the tool only lowers the quality, just enough to fit, and shows the quality it used under the result. Above about 45% the photo looks clean. A signature needs much less, so at 30 KB it stays crisp.',
          'A full-size phone photo is different: to reach 30 KB the tool reduces its pixels as well as the quality. If the form gives pixel dimensions, set them first in [Resize Image](/resize-image).',
        ],
      },
      {
        h2: 'Photo and signature for the same form',
        list: [
          'Two limits: many forms set one limit for the photo and a smaller one for the signature. Compress each to its own limit; type it in the size box.',
          'A minimum too: some forms also reject files that are too small, such as a signature under 3 KB. [Increase Image Size in KB](/increase-image-size-in-kb) raises a file that comes out below it.',
          'The right shape: [Passport Size Photo](/passport-size-photo) crops any photo to the 3.5 × 4.5 cm shape before you compress it.',
        ],
        body: ['Every exam sets its own numbers, and they can change from one year to the next, so take them from this year’s notification.'],
      },
    ],
    faqs: [
      { q: 'My form says 10 to 30 KB. What if the file is smaller than 10 KB?', a: 'That happens with a simple image such as a signature on white paper. [Increase Image Size in KB](/increase-image-size-in-kb) brings it up to the minimum, and [Signature Resizer](/signature-resizer) keeps a signature between both limits in one step.' },
      { q: 'Is 30 KB counted as 30,000 or 30,720 bytes?', a: 'The tool stays at or under 30,000 bytes, so the file passes either way. The exact size in bytes is shown under the result.' },
      { q: 'Is my photo uploaded?', a: 'No. It is compressed in your browser and saved straight to your device.' },
    ],
    related: ['compress-image-to-20kb', 'compress-image-to-50kb', 'passport-size-photo', 'signature-resizer'],
    keywords: ['compress image to 30kb', 'reduce photo size to 30kb', 'photo 30kb', 'signature 30kb', 'jpg to 30kb'],
  },
  {
    ...compress,
    slug: 'compress-image-to-50kb',
    updated: '2026-12-14',
    no: 34,
    preset: { kb: '50' },
    name: 'Compress Image to 50 KB',
    short: 'Shrink a photo to under 50 KB for online forms',
    title: 'Compress Image to 50 KB Online – JPG Photo for Forms',
    description: 'Reduce a JPG or PNG photo to 50 KB or less for exam, job and scholarship forms. Best quality that fits, with a preview. Free and private.',
    h1: 'Compress an image to 50 KB',
    intro:
      '50 KB is the most common limit for the photograph on Indian recruitment, admission and scholarship portals. Choose your photo and the tool finds the highest quality that still fits under 50 KB, so your face stays sharp.',
    steps: ['Choose your photo (JPG, PNG or WebP).', 'The target is already 50 KB; change it if your form says otherwise.', 'Check the preview, then download the JPG.'],
    sections: [
      {
        h2: 'Before you compress: what forms usually check',
        list: [
          'File type: nearly always JPG or JPEG. A PNG is converted to JPG here automatically.',
          'Size range: often a minimum as well as a maximum, such as 20 to 50 KB. Stay inside both; if a photo is too small, [Increase Image Size in KB](/increase-image-size-in-kb) fixes it.',
          'Dimensions: some forms also give pixels (for example 200 × 230). Set those in [Resize Image](/resize-image) first.',
          'Background and framing: a plain light background and the face filling most of the frame; [Crop Image](/crop-image) helps.',
        ],
        body: ['Every portal sets its own numbers, so read the notification and use the values it gives.'],
      },
      {
        h2: 'Why your photo is too big in the first place',
        body: [
          'A phone camera saves photos of 2 to 6 MB, which is 40 to 120 times the 50 KB limit. Most of that is detail a form photo does not need: the tool lowers the JPG quality step by step and, if that is not enough, reduces the pixel size until the file fits. Because it searches for the best quality that fits, the result is usually much sharper than saving at a fixed low quality.',
        ],
      },
    ],
    faqs: [
      { q: 'Will the photo look blurry at 50 KB?', a: 'Not for a form photo. 50 KB is enough for a clear passport-style picture several hundred pixels wide; check the preview before downloading.' },
      { q: 'Can I compress several photos to 50 KB at once?', a: 'One at a time, so you can check each preview. It takes a few seconds per photo.' },
      { q: 'Does it work on my phone?', a: 'Yes. Pick the photo from your gallery or camera; the compressed copy is saved to your downloads.' },
    ],
    related: ['compress-image-to-30kb', 'compress-image-to-20kb', 'compress-image-to-100kb', 'resize-image', 'passport-size-photo'],
    keywords: ['compress image to 50kb', 'reduce photo size to 50kb', 'photo 50kb', 'jpg to 50kb', 'image size reduce 50kb'],
  },
  {
    ...compress,
    slug: 'compress-image-to-100kb',
    updated: '2026-12-08',
    no: 35,
    preset: { kb: '100' },
    name: 'Compress Image to 100 KB',
    short: 'Shrink a JPG or PNG to under 100 KB',
    title: 'Compress Image to 100 KB Online – Reduce JPG Size',
    description: 'Make a photo or scanned document 100 KB or smaller for uploads, email and websites. Keeps the best quality that fits. Free, nothing uploaded.',
    h1: 'Compress an image to 100 KB',
    intro:
      'A 100 KB limit is common for scanned certificates, ID cards and caste or income certificates on application portals, and it is a good size for pictures on a website. Choose the image and the tool finds the best quality that fits in 100 KB.',
    steps: ['Choose the photo or the scanned page.', 'The target is set to 100 KB; change it if you need another limit.', 'Check that the text is still readable in the preview, then download.'],
    sections: [
      {
        h2: 'Scanned documents under 100 KB that stay readable',
        list: [
          'Crop the edges: the table or bed around the paper wastes bytes. [Crop Image](/crop-image) first.',
          'Keep it upright: turn a sideways photo with Rotate in [Crop Image](/crop-image), and retake a page shot at an angle; slanted text blurs first when compressed.',
          'A4 page: about 1,000 pixels wide is enough to read printed text and fits 100 KB easily.',
          'Several pages: if the portal wants one file, combine them with [JPG to PDF](/jpg-to-pdf) instead.',
        ],
      },
      {
        h2: '100 KB for websites and email',
        body: [
          'Large photos slow web pages down, which visitors and search engines both notice. Around 100 KB per picture is a sensible budget for a blog or product photo. For even smaller files with the same look, choose WebP as the format, or use [Convert Image](/convert-image) to make WebP versions of several images at once.',
        ],
      },
    ],
    faqs: [
      { q: 'Can it compress a PDF to 100 KB?', a: 'This page is for images. For PDFs use [Compress PDF to 100 KB](/compress-pdf-to-100kb), which reduces the photos inside the PDF until it fits.' },
      { q: 'Why is my 80 KB image not made smaller?', a: 'It already fits. The tool only compresses until the file is under the target, so the quality stays as high as possible.' },
      { q: 'Is the picture uploaded?', a: 'No. It is compressed in your browser and never sent to our server.' },
    ],
    related: ['compress-image-to-50kb', 'compress-image-to-200kb', 'jpg-to-pdf', 'compress-pdf'],
    keywords: ['compress image to 100kb', 'reduce image size to 100kb', 'jpg to 100kb', 'photo size 100kb', 'compress jpeg to 100kb'],
  },
  {
    ...compress,
    slug: 'compress-image-to-200kb',
    no: 36,
    preset: { kb: '200' },
    name: 'Compress Image to 200 KB',
    short: 'Shrink a large photo to under 200 KB',
    title: 'Compress Image to 200 KB Online – Free Photo Compressor',
    description: 'Reduce a large JPG, PNG or WebP photo to 200 KB or less while keeping it sharp. For uploads, email and websites. Free and private.',
    h1: 'Compress an image to 200 KB',
    intro:
      'A 200 KB limit leaves room for a detailed photo: good for portals that accept larger scans, for listings on shopping and property sites, and for sending pictures quickly. Choose the image and the tool finds the best quality that fits.',
    steps: ['Choose the image.', 'The target is set to 200 KB; change it if you need another limit.', 'Compare before and after in the preview, then download.'],
    sections: [
      {
        h2: 'When 200 KB is the right size',
        list: [
          'Document scans with small print: more pixels keep fine text such as marks lists and stamps readable.',
          'Product and property photos: enough detail to zoom in, small enough to load fast on mobile data.',
          'Email and chat: a set of 200 KB photos sends in seconds where originals would stall.',
        ],
      },
      {
        h2: 'Keeping the most detail',
        body: [
          'The compressor lowers JPG quality in small steps and checks the size each time, so it stops at the highest quality that fits. Only if quality alone cannot reach 200 KB does it reduce the pixel size, and it tells you the final dimensions. Leave "Also reduce dimensions" on for photos straight from a phone camera.',
        ],
      },
    ],
    faqs: [
      { q: 'What is the difference from the 100 KB and 50 KB pages?', a: 'Only the starting target. You can type any size on any of these pages; they are set up for the most common limits.' },
      { q: 'Should I choose JPG or WebP?', a: 'JPG for forms and anything you send to other people. WebP for your own website: it is smaller at the same quality.' },
    ],
    related: ['compress-image-to-100kb', 'compress-image', 'resize-image', 'convert-image'],
    keywords: ['compress image to 200kb', 'reduce image size to 200kb', 'photo compressor 200kb', 'jpg 200kb'],
  },

  // ---- Compress a PDF to a size --------------------------------------------------------------------
  {
    ...compressPdf,
    slug: 'compress-pdf-to-50kb',
    updated: '2026-12-14',
    no: 130,
    preset: { kb: '50' },
    name: 'Compress PDF to 50 KB',
    short: 'Get a one-page scan under 50 KB',
    title: 'Compress PDF to 50 KB Online – One-Page Scans, No Upload',
    description: 'Reduce a scanned certificate or ID proof to a PDF under 50 KB for portals with a strict limit. Best quality that fits; the file stays on your device.',
    h1: 'Compress a PDF to 50 KB',
    intro:
      '50 KB is about the smallest limit portals set for a PDF, and it suits one scanned page: a certificate, an ID card or a caste certificate. Open the PDF and the limit is already set; the tool tries settings from gentle to strong and keeps the sharpest version that fits under 50 KB.',
    steps: ['Choose the PDF, ideally with only the page the portal asks for.', 'The limit is already 50 KB; change it if the portal gives another size.', 'Press Compress, zoom in to check the small print, then download.'],
    sections: [
      {
        h2: 'What fits in 50 KB',
        table: {
          head: ['What the PDF holds', 'Under 50 KB?'],
          rows: [
            ['One scanned page in greyscale', 'Usually, with normal-size text still readable'],
            ['One page scanned in colour, or a phone photo of a page', 'Often, at a lower resolution: zoom in before uploading'],
            ['Two or more scanned pages', 'Rarely: send only the page that is asked for'],
            ['A PDF typed in Word, with no photos', 'Often already under 50 KB; if not, its size is fonts and text, which this tool does not reduce'],
          ],
        },
      },
      {
        h2: 'How the tool gets a page under 50 KB',
        body: [
          'It redraws the JPEG pictures inside the PDF, which is how most scanners and scanning apps store a page, with fewer pixels and a lower quality, one step at a time until the file fits. Text, fonts and drawings stay as they are, and so do pictures stored another way.',
          'When a page has to go below 900 pixels on its longer side to fit, the tool warns you, because small print on an A4 scan starts to blur there. Zoom in on the result before you upload it.',
        ],
      },
      {
        h2: 'Scan for 50 KB from the start',
        list: [
          'Greyscale: unless the portal asks for colour, scan or photograph the page in grey; that alone saves most of the bytes.',
          'Resolution: 150 dpi is enough for a printed certificate. More only makes the file bigger before it is shrunk again.',
          'Crop to the paper: the table around a phone photo of a page costs bytes. Crop the photo with [Crop Image](/crop-image) and make it a PDF with [JPG to PDF](/jpg-to-pdf).',
          'One page only: if the PDF has a covering letter or extra pages, take out the one that is asked for with [Split PDF](/split-pdf).',
        ],
      },
    ],
    faqs: [
      { q: 'Why is 50 KB so hard to reach?', a: 'A colour scan of one A4 page is often 500 KB or more, and 50 KB is a tenth of that or less. It works for one page with few colours. If the tool shows the smallest size it reached and that is still over 50 KB, scan the paper again in greyscale at 150 to 200 dpi.' },
      { q: 'The portal says the PDF must be at least 50 KB. What then?', a: 'Then 50 KB is the minimum, not the maximum: some portals ask for certificates of 50 to 300 KB. This page is not what you need; if your PDF is smaller than 50 KB, scan the page again at a higher resolution or in colour, so the file comes out larger.' },
      { q: 'Will the PDF be exactly 50 KB?', a: 'It will be under 50 KB, usually a little under. The limit is counted as 50,000 bytes, so the file passes whether the portal counts a KB as 1,000 or 1,024 bytes.' },
      { q: 'Is my document uploaded to your server?', a: 'No. The PDF is compressed in your browser and saved straight to your device, so certificates and ID proofs never leave it.' },
    ],
    related: ['compress-pdf-to-100kb', 'compress-pdf', 'split-pdf', 'jpg-to-pdf'],
    keywords: ['compress pdf to 50kb', 'reduce pdf size to 50kb', 'pdf size reduce 50kb', 'pdf 50kb', 'convert pdf to 50kb'],
  },
  {
    ...compressPdf,
    slug: 'compress-pdf-to-100kb',
    updated: '2026-12-14',
    no: 103,
    preset: { kb: '100' },
    name: 'Compress PDF to 100 KB',
    short: 'Get a scanned PDF under 100 KB for an upload',
    title: 'Compress PDF to 100 KB Online – Free, No Upload',
    description: 'Reduce a PDF to under 100 KB for exam, job and admission portals. Keeps the best quality that fits, text stays sharp, and the file stays on your device.',
    h1: 'Compress a PDF to 100 KB',
    intro:
      'Application portals often accept a certificate, mark sheet or ID proof only as a PDF of 100 KB or less. Open the PDF and the limit is already set: the tool tries settings from gentle to strong and keeps the sharpest version that fits under 100 KB.',
    steps: ['Choose the PDF.', 'The limit is already 100 KB; change it if the portal asks for another size.', 'Press Compress, zoom in on the result, and download it.'],
    sections: [
      {
        h2: 'What fits in 100 KB',
        table: {
          head: ['What the PDF holds', 'Under 100 KB?'],
          rows: [
            ['One scanned page: a certificate, ID card or mark sheet', 'Yes, with normal-size text still readable'],
            ['Two or three scanned pages', 'Usually, at a lower resolution: zoom in to check the small print'],
            ['Many scanned pages', 'Hard: send only the pages the portal asks for'],
            ['A PDF typed in Word, with no photos', 'Usually small already; if not, its size is fonts and text, which this tool does not reduce'],
          ],
        },
      },
      {
        h2: 'Scanning so the PDF fits',
        list: [
          'Greyscale, not colour: unless the portal asks for colour, a grey scan is a fraction of the size.',
          'Resolution: 150 to 200 dpi is enough for documents; 300 dpi and more only makes the file bigger.',
          'Phone scans: crop to the paper and keep the page flat and well lit; shadows and the table around the page cost bytes.',
          'Only what is asked for: if the portal wants the certificate, leave out the covering letter. [Split PDF](/split-pdf) takes out the pages you need.',
        ],
      },
      {
        h2: 'If it will not go under 100 KB',
        body: [
          'The tool tells you, and shows the smallest size it reached. That happens when the PDF has many pages, or no photos at all (its size is then text and fonts). Take out the pages that are not needed with [Split PDF](/split-pdf), or make the PDF again from photos: shrink each photo with [Compress Image to 50 KB](/compress-image-to-50kb) and join them with [JPG to PDF](/jpg-to-pdf).',
        ],
      },
    ],
    faqs: [
      { q: 'Will the PDF be exactly 100 KB?', a: 'It will be under 100 KB, usually a little under. The limit is counted as 100,000 bytes, so the file passes whether the portal counts a KB as 1,000 or 1,024 bytes.' },
      { q: 'Does it work on a PDF of photos taken with my phone?', a: 'Yes, that is where it works best: phone photos have far more pixels than a page needs, so they shrink a lot.' },
      { q: 'Is my document uploaded to your server?', a: 'No. The PDF is compressed in your browser and saved straight to your device, so certificates and ID proofs never leave it.' },
    ],
    related: ['compress-pdf-to-50kb', 'compress-pdf-to-200kb', 'compress-pdf', 'split-pdf'],
    keywords: ['compress pdf to 100kb', 'reduce pdf size to 100kb', 'pdf size reduce 100kb', 'pdf compressor 100kb', 'convert pdf to 100kb'],
  },
  {
    ...compressPdf,
    slug: 'compress-pdf-to-200kb',
    no: 104,
    preset: { kb: '200' },
    name: 'Compress PDF to 200 KB',
    short: 'Shrink a PDF to under 200 KB for forms and email',
    title: 'Compress PDF to 200 KB Online – Reduce PDF Size Free',
    description: 'Make a PDF smaller than 200 KB for online forms and email. The best quality that fits is found for you, text stays sharp, and nothing is uploaded.',
    h1: 'Compress a PDF to 200 KB',
    intro:
      '200 KB is a common limit for documents on recruitment, scholarship and university portals, and it leaves room for a few readable scanned pages. Open the PDF: the limit is already set to 200 KB, and the tool keeps the sharpest version that fits.',
    steps: ['Choose the PDF.', 'The limit is set to 200 KB; change it if you need another size.', 'Press Compress, check the result, and download it.'],
    sections: [
      {
        h2: 'Several documents in one 200 KB PDF',
        list: [
          'Merge first, then compress: the limit is for the whole file, and compressing the [merged PDF](/merge-pdf) once spreads it fairly over every page.',
          'Photos instead of a PDF: [JPG to PDF](/jpg-to-pdf) makes one file from them, then compress that.',
          'Leave out what is not asked for: blank backs of pages and covering letters cost as much as real pages.',
        ],
      },
      {
        h2: 'How the size is reached',
        body: [
          'The tool rewrites the photos inside the PDF at a series of settings, from 2,400 pixels at high quality down to 500 pixels, and stops at the gentlest one under 200 KB. Text, lines and drawings are copied exactly as they are, so a typed PDF stays sharp at any size; only the scanned or photographed parts get softer.',
        ],
      },
    ],
    faqs: [
      { q: 'Why does my PDF not get under 200 KB?', a: 'Either its size is not in photos (fonts, text and drawings are already compact), or it has many pages. The tool shows the smallest size it can reach; take out pages you do not need with [Split PDF](/split-pdf).' },
      { q: 'Can I choose a different limit on this page?', a: 'Yes. Type any size, or choose 100 KB, 300 KB, 500 KB, 1 MB or 2 MB.' },
      { q: 'Does it add a watermark?', a: 'No. There is no watermark and no sign-up, and the file is not uploaded.' },
    ],
    related: ['compress-pdf-to-100kb', 'compress-pdf-to-500kb', 'merge-pdf', 'compress-pdf'],
    keywords: ['compress pdf to 200kb', 'reduce pdf size to 200kb', 'pdf size 200kb', 'pdf compressor 200 kb', 'pdf below 200kb'],
  },
  {
    ...compressPdf,
    slug: 'compress-pdf-to-500kb',
    no: 105,
    preset: { kb: '500' },
    name: 'Compress PDF to 500 KB',
    short: 'Bring a long PDF under 500 KB, scans still readable',
    title: 'Compress PDF to 500 KB – Reduce PDF File Size Online',
    description: 'Get a multi-page PDF under 500 KB for portals and email while keeping scans readable. Compressed in your browser: free, no watermark, nothing uploaded.',
    h1: 'Compress a PDF to 500 KB',
    intro:
      'A 500 KB limit leaves room for longer documents: an application with its attachments, a scanned agreement, a set of bills. Open the PDF and the tool finds the gentlest compression that brings it under 500 KB, so small print stays as sharp as possible.',
    steps: ['Choose the PDF.', 'The limit is set to 500 KB; change it if the portal says otherwise.', 'Press Compress, check the smallest print in the result, and download it.'],
    sections: [
      {
        h2: 'Long scanned documents',
        list: [
          'About ten scanned A4 pages usually fit in 500 KB at a resolution that keeps normal text readable.',
          'Check the details that matter: stamps, signatures and the smallest print. Zoom in before you upload.',
          'Very long files: if the portal takes several uploads, divide the PDF with [Split PDF](/split-pdf).',
        ],
      },
      {
        h2: 'Email and chat',
        body: [
          'Attachments of 500 KB open quickly on phones and slow connections, and they are well inside every mail service’s limit. When there is no limit to meet and you only want a smaller file, Balanced or Strong in [Compress PDF](/compress-pdf) is quicker, because it rewrites the PDF once.',
        ],
      },
    ],
    faqs: [
      { q: 'Is 500 KB enough for a scanned document?', a: 'For most documents of up to about ten pages, yes. Longer scans fit too, at a lower resolution: the tool tells you when the pages had to be made small, so you know to check the text.' },
      { q: 'Will the text in my PDF become blurry?', a: 'Typed text stays sharp, because only photos and scanned pages are redrawn. In a scan the text is part of the picture, so check it at full zoom.' },
      { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. The PDF is compressed on your device and never uploaded.' },
    ],
    related: ['compress-pdf-to-1mb', 'compress-pdf-to-200kb', 'split-pdf', 'compress-pdf'],
    keywords: ['compress pdf to 500kb', 'reduce pdf size to 500kb', 'pdf size 500 kb', 'pdf compressor 500kb', 'pdf less than 500kb'],
  },
  {
    ...compressPdf,
    slug: 'compress-pdf-to-1mb',
    updated: '2026-12-14',
    no: 106,
    preset: { kb: '1000' },
    name: 'Compress PDF to 1 MB',
    short: 'Shrink a large PDF to under 1 MB',
    title: 'Compress PDF to 1 MB Online – Reduce Size Under 1 MB',
    description: 'Shrink a large PDF to under 1 MB for email, online applications and portals. The best quality that fits is found for you; free, private, no sign-up.',
    h1: 'Compress a PDF to 1 MB',
    intro:
      'Many upload forms stop at 1 MB, and a few phone photos saved as a PDF can easily be 5 or 10 MB. Open the PDF and the tool brings it under 1 MB with as little loss as possible: photos are redrawn only as much as the limit needs.',
    steps: ['Choose the PDF.', 'The limit is set to 1 MB; change it if you need another size.', 'Press Compress, compare the sizes, and download.'],
    sections: [
      {
        h2: 'From 10 MB to under 1 MB',
        body: [
          'A phone photo is 3,000 to 4,000 pixels wide, three or four times what a printed page needs. Redrawing each photo at a page-sized resolution removes most of the size without a visible change, which is why a PDF of phone photos often shrinks by 80 to 90%. Text, tables and drawings are kept exactly as they are.',
        ],
      },
      {
        h2: 'When 1 MB is not the right target',
        list: [
          'A smaller limit on the portal: use it instead, for example [200 KB](/compress-pdf-to-200kb), [100 KB](/compress-pdf-to-100kb) or [50 KB](/compress-pdf-to-50kb).',
          'Several files to send together: [merge](/merge-pdf) them, then compress once.',
          'Only a part is needed: take those pages out with [Split PDF](/split-pdf) first; fewer pages leave more room for each.',
        ],
      },
    ],
    faqs: [
      { q: 'Is 1 MB here 1,000 KB or 1,024 KB?', a: 'The file is kept under 1,000,000 bytes, so it passes whichever way the portal counts.' },
      { q: 'My PDF is already under 1 MB. What happens?', a: 'The tool says so and leaves it alone: the original already fits, so there is nothing new to download.' },
      { q: 'How big a PDF can it handle?', a: 'Up to 25 MB without an account and 150 MB with a free account. Big files take longer, because the photos are redrawn a few times to find the best fit.' },
    ],
    related: ['compress-pdf-to-500kb', 'compress-pdf', 'merge-pdf', 'jpg-to-pdf'],
    keywords: ['compress pdf to 1mb', 'reduce pdf size to 1mb', 'pdf under 1 mb', 'pdf compressor 1mb', 'compress pdf less than 1mb'],
  },

  // ---- Pages of a PDF -----------------------------------------------------------------------------
  {
    ...pdfPages,
    slug: 'delete-pages-from-pdf',
    no: 112,
    preset: { mode: 'delete' },
    name: 'Delete Pages from PDF',
    short: 'Remove unwanted pages and keep the rest',
    title: 'Delete Pages from PDF Online – Remove Pages Free',
    description: 'Remove blank, extra or private pages from a PDF: click the pages to delete and download the rest as a new PDF. Free, no watermark, nothing uploaded.',
    h1: 'Delete pages from a PDF',
    intro:
      'Every page of the PDF is shown as a small picture. Click the ones you do not want, press Delete selected, and download the rest as a new PDF. A deleted page can be put back until you download, and your original file is never changed.',
    steps: ['Choose the PDF.', 'Click the pages to remove and press Delete selected, or press ✕ under a single page.', 'Download the PDF with the pages that are left.'],
    sections: [
      {
        h2: 'Pages people usually remove',
        list: [
          'Blank backs: one-sided originals put through a two-sided scanner leave an empty page after every real one.',
          'Covering letters and instructions: a portal wants the certificate, not the page that came with it.',
          'Private pages: pages of a statement or report that are not for this reader. A deleted page is left out of the new PDF completely, not just hidden.',
          'Duplicates: a page scanned twice.',
        ],
        body: ['To hide only part of a page, such as an account number, use [Redact PDF](/redact-pdf) instead.'],
      },
      {
        h2: 'Deleting pages without losing quality',
        body: [
          'The pages you keep are copied into the new PDF exactly as they were: text stays selectable, scans keep their resolution and nothing is compressed again. Leaving pages out usually makes the file smaller as well; if it is still too big for an upload, run it through [Compress PDF](/compress-pdf).',
        ],
      },
    ],
    faqs: [
      { q: 'Can I get a deleted page back?', a: 'Yes, until you download: press ↩ under the greyed-out page, or Undo all changes. Your original PDF is never changed, so you can always start again from it.' },
      { q: 'How do I delete many pages at once?', a: 'Click each page to select it and press Delete selected. When most pages are to go, press Select all, click the pages you want to keep so they are no longer selected, and then delete.' },
      { q: 'Can I also reorder or turn pages?', a: 'Yes. Drag pages into place or use the arrows under them, and ↻ turns a page. [Organize PDF](/organize-pdf) explains everything the page view can do.' },
      { q: 'Is it free and private?', a: 'Yes. The PDF is read and saved in your browser and never uploaded. There is no sign-up and no watermark.' },
    ],
    related: ['organize-pdf', 'extract-pages-from-pdf', 'split-pdf', 'compress-pdf'],
    keywords: ['delete pages from pdf', 'remove pages from pdf', 'delete pdf pages online', 'remove blank pages from pdf', 'pdf page remover'],
  },
  {
    ...pdfPages,
    slug: 'rearrange-pdf-pages',
    no: 113,
    preset: { mode: 'reorder' },
    name: 'Rearrange PDF Pages',
    short: 'Drag pages into the right order',
    title: 'Rearrange PDF Pages Online – Change Page Order Free',
    description: 'Change the order of pages in a PDF: drag them into place, or move them with arrows on a phone, and save the new PDF. Free, private, no watermark.',
    h1: 'Rearrange the pages of a PDF',
    intro:
      'Scanned pages often come out in the wrong order. Every page is shown as a small picture: drag a page to where it belongs, or move it with the arrows under it, and download the PDF in its new order.',
    steps: ['Choose the PDF.', 'Drag each page to its place, or move it with ← and →.', 'Download the PDF in the new order.'],
    sections: [
      {
        h2: 'Fixing common scan mix-ups',
        table: {
          head: ['What happened', 'What to do'],
          rows: [
            ['The whole stack came out last page first', 'Press Reverse order'],
            ['One page is in the wrong place', 'Drag it to where it belongs, or move it with the arrows'],
            ['Pages are sideways or upside down', 'Turn them with ↻ under the page'],
            ['An extra page got in', 'Delete it with ✕; it can be put back until you download'],
          ],
        },
      },
      {
        h2: 'Moving pages with a mouse, a phone or the keyboard',
        list: [
          'Mouse: drag a page and drop it on the place it should go; the pages after it move along.',
          'Phone or tablet: use ← and → under a page to move it one place at a time.',
          'Keyboard: Tab to the arrows under a page and press Enter.',
        ],
        body: [
          'A page that has moved shows its new place and its old page number, for example “3 · was 5”, so you can check the order before you download. The pages are copied in the new order without being redrawn, so text and scans stay exactly as they were.',
        ],
      },
    ],
    faqs: [
      { q: 'Does reordering change the pages themselves?', a: 'No. Each page is copied as it is, so text stays selectable and scans keep their quality; only the order changes.' },
      { q: 'Can I undo a move?', a: 'Move the page back, or press Undo all changes to return to the original order. Nothing is saved until you download.' },
      { q: 'Can I put pages from two PDFs in one order?', a: 'Join the files first with [Merge PDF](/merge-pdf), then open the merged PDF here and arrange its pages.' },
    ],
    related: ['organize-pdf', 'merge-pdf', 'rotate-pdf', 'delete-pages-from-pdf'],
    keywords: ['rearrange pdf pages', 'reorder pdf pages', 'change order of pages in pdf', 'move pages in pdf', 'sort pdf pages'],
  },
  {
    ...pdfPages,
    slug: 'extract-pages-from-pdf',
    no: 114,
    preset: { mode: 'extract' },
    name: 'Extract Pages from PDF',
    short: 'Save the pages you pick as a new PDF',
    title: 'Extract Pages from PDF Online – Save Selected Pages',
    description: 'Pick the pages you need by clicking on them and save just those as a new PDF, in the order you choose. Free, no upload, no watermark.',
    h1: 'Extract pages from a PDF',
    intro:
      'Need only the page with the certificate, or the last two months of a statement? Click the pages you want and download them as a new PDF. The original stays as it was, and nothing is uploaded.',
    steps: ['Choose the PDF.', 'Click the pages you want; drag them first if you want a different order.', 'Download the selected pages as one PDF.'],
    sections: [
      {
        h2: 'Clicking pages or typing page numbers',
        body: [
          'Here you pick pages by looking at them, which is easiest when you do not know the page numbers, or when you want the pages in a different order. If you know the numbers and want several separate files, for example pages 1-3 and 4-8 as two PDFs, [Split PDF](/split-pdf) takes page ranges and gives you each part as its own file.',
        ],
      },
      {
        h2: 'What people take out of a PDF',
        list: [
          'For a portal: only the page with the mark sheet, ID or certificate it asks for.',
          'From a bank statement: the months or pages a bank, landlord or visa office wants to see.',
          'From a long invoice print-out: one customer’s pages.',
          'From a book or notes: one chapter to share.',
        ],
      },
    ],
    faqs: [
      { q: 'In what order are the pages saved?', a: 'In the order shown on screen: the order of the original, unless you drag pages into a different one first.' },
      { q: 'Do the pages lose quality?', a: 'No. They are copied as they are, without being redrawn, so text stays sharp and selectable.' },
      { q: 'Can I extract pages from a password-protected PDF?', a: 'Remove the password first with [Unlock PDF](/unlock-pdf) (you need to know it), then open the unlocked file here.' },
    ],
    related: ['organize-pdf', 'split-pdf', 'delete-pages-from-pdf', 'merge-pdf'],
    keywords: ['extract pages from pdf', 'save pages from pdf', 'pdf page extractor', 'extract pdf pages online', 'select pages from pdf'],
  },

  // ---- Photos for forms ---------------------------------------------------------------------------
  {
    category: 'image',
    opens: 'crop-image',
    limits: imageLimits,
    updated: '2026-12-14',
    slug: 'passport-size-photo',
    no: 37,
    alternates: { 'hi-IN': '/hindi-passport-size-photo' },
    preset: { ratio: 'passport' },
    name: 'Passport Size Photo',
    short: 'Crop any photo to passport shape (35 × 45 mm)',
    title: 'Passport Size Photo Maker Online – 35×45 mm Crop',
    description: 'Crop a photo to the Indian passport-size shape, 35 × 45 mm, then resize and compress it for online forms. Free, and the photo stays on your device.',
    h1: 'Make a passport size photo',
    intro:
      'The frame opens already locked to the 35 × 45 mm shape used for Indian passport-size photos. Drag it so your face and the top of your shoulders fill it, then download. For online forms, resize and compress the result to the pixels and KB the form asks for.',
    steps: ['Choose a photo taken against a plain, light wall.', 'Move and resize the frame (it keeps the 35 × 45 shape) so the face is centred.', 'Download, then resize or compress it if your form gives pixels or a KB limit.'],
    sections: [
      {
        h2: 'Taking a photo that passes',
        list: [
          'Background: plain white or off-white, without shadows. Stand a little away from the wall.',
          'Light: face the window or a soft light; avoid a bright light behind you.',
          'Framing: look straight at the camera, face fully visible, eyes open, no cap or dark glasses.',
          'Camera height: hold the phone at eye level, about an arm’s length away, so the face is not distorted.',
        ],
      },
      {
        h2: 'From cropped photo to form upload',
        body: [
          'The crop keeps the shape; the form decides the size. If it asks for pixels such as 200 × 230 or 413 × 531, set them in [Resize Image](/resize-image). If it gives a KB limit, finish with [Compress Image to 50 KB](/compress-image-to-50kb) or [to 20 KB](/compress-image-to-20kb). For printing at a studio or at home, 35 × 45 mm at 300 dpi is 413 × 531 pixels; you can type the size in centimetres (3.5 × 4.5) in Resize Image.',
        ],
      },
    ],
    faqs: [
      { q: 'What size is a passport-size photo in India?', a: '35 × 45 mm (3.5 × 4.5 cm). Online forms often ask for a different pixel size and a KB limit, so always check the form.' },
      { q: 'Can I change the background colour to white?', a: 'Not with this tool. Take the photo in front of a plain light wall; that works better than editing the background afterwards.' },
      { q: 'My form wants my name and the date on the photo. Can I add them?', a: 'Yes, with [Photo with Name and Date](/photo-with-name-and-date): it crops the photo, prints your name and the date it was taken in a white band, and keeps the file inside the KB limits.' },
      { q: 'Does cropping lower the quality?', a: 'No. The part you keep is saved at its full resolution.' },
      { q: 'Can I print several passport photos on one 4 × 6 sheet?', a: 'This tool makes one photo, not a print sheet. A 4 × 6 inch print has room for up to 8 passport-size photos (4 across and 2 down), so take the downloaded photo to a photo studio or print shop and ask for it to be printed that way.' },
    ],
    related: ['resize-image', 'compress-image-to-50kb', 'compress-image-to-20kb', 'crop-image'],
    keywords: ['passport size photo', 'passport size photo maker', 'passport photo online', 'crop photo to passport size', '35x45 photo'],
  },

  // ---- Change the format --------------------------------------------------------------------------
  {
    ...convert,
    slug: 'png-to-jpg',
    no: 38,
    updated: '2026-12-14',
    preset: { to: 'jpg' },
    name: 'PNG to JPG',
    short: 'Convert PNG images to JPG, several at once',
    title: 'PNG to JPG Converter Online – Free, Batch, No Upload',
    description: 'Convert PNG images and screenshots to JPG, one or many at once. Transparent areas become white or a colour you pick. Free, nothing uploaded.',
    h1: 'Convert PNG to JPG',
    intro:
      'Forms and many websites accept only JPG, and a PNG photo can be five times larger than the same picture as JPG. Add your PNG files, keep JPG selected and download; several files come back together in one ZIP.',
    steps: ['Add one or more PNG images.', 'JPG is already selected; set the quality and the background colour for transparent areas.', 'Download the JPG, or the ZIP for several.'],
    sections: [
      {
        h2: 'What changes when a PNG becomes a JPG',
        list: [
          'Transparency: JPG cannot be see-through, so transparent parts are filled with the background colour (white unless you choose another).',
          'File size: photos get much smaller. Screenshots with flat colours shrink less, and text in them can show faint marks at low quality; keep quality at 90 or above.',
          'Dimensions: unchanged. To change the pixels too, use [Resize Image](/resize-image).',
        ],
      },
      {
        h2: 'Need it under a size limit?',
        body: ['After converting, use [Compress Image](/compress-image) to bring the JPG under a limit such as [50 KB](/compress-image-to-50kb). Compress Image also accepts PNG directly and saves the result as JPG, so for a single photo you can go straight there.'],
      },
    ],
    faqs: [
      { q: 'Can I convert many PNGs at once?', a: 'Yes. Add as many as you like; they are converted in your browser and downloaded together as a ZIP.' },
      { q: 'Will my logo keep its transparent background?', a: 'Not as JPG. Keep logos as PNG, or convert to WebP, which supports transparency.' },
      { q: 'Can I just rename a .png file to .jpg?', a: 'No. Renaming changes only the name: the picture inside is still a PNG, and many forms check the real format and reject it. Converting here saves a real JPG.' },
      { q: 'Does converting PNG to JPG reduce the file size?', a: 'For photos, usually by a lot. Screenshots with flat colours shrink less, and at high quality the JPG can even be a little larger. To reach a set limit such as 50 KB, use [Compress Image](/compress-image).' },
    ],
    related: ['jpg-to-png', 'webp-to-jpg', 'compress-image', 'png-to-pdf'],
    keywords: ['png to jpg', 'convert png to jpg', 'png to jpeg', 'png to jpg converter', 'screenshot to jpg'],
  },
  {
    ...convert,
    slug: 'jpg-to-png',
    no: 39,
    preset: { to: 'png' },
    name: 'JPG to PNG',
    short: 'Convert JPG photos to PNG, several at once',
    title: 'JPG to PNG Converter Online – Free, Batch, No Upload',
    description: 'Convert JPG or JPEG images to PNG, one or many at once, without losing any more quality. Free online converter; images stay on your device.',
    h1: 'Convert JPG to PNG',
    intro:
      'PNG keeps every pixel exactly as it is, so further edits do not add more blur, and some apps and print shops ask for PNG. Add your JPG files, keep PNG selected and download.',
    steps: ['Add one or more JPG or JPEG images.', 'PNG is already selected.', 'Download the PNG, or the ZIP for several.'],
    sections: [
      {
        h2: 'When to use PNG, and when not to',
        list: [
          'Use PNG: for images you will edit again, for screenshots and diagrams, and when an app or printer asks for PNG.',
          'Keep JPG: for photos you send or upload. A photo saved as PNG is several times larger and looks the same.',
          'Transparency: converting does not remove the background of a photo; the PNG has the same picture, now in a lossless format.',
        ],
      },
      {
        h2: 'Does converting improve the quality?',
        body: ['No converter can bring back detail that JPG compression already removed. What PNG does is stop any further loss: every later save keeps the picture exactly as it is now.'],
      },
    ],
    faqs: [
      { q: 'Why is the PNG so much bigger than the JPG?', a: 'PNG stores every pixel without loss, while JPG throws away detail you hardly notice. For photos that makes PNG files 3 to 10 times larger.' },
      { q: 'Can I convert HEIC iPhone photos?', a: 'Share them from the iPhone as JPG first (Settings → Camera → Formats → Most Compatible), then convert.' },
    ],
    related: ['png-to-jpg', 'convert-image', 'resize-image', 'crop-image'],
    keywords: ['jpg to png', 'convert jpg to png', 'jpeg to png', 'jpg to png converter'],
  },
  {
    ...convert,
    slug: 'webp-to-jpg',
    no: 40,
    preset: { to: 'jpg' },
    name: 'WebP to JPG',
    short: 'Turn WebP downloads into JPG you can use anywhere',
    title: 'WebP to JPG Converter Online – Free, No Upload',
    description: 'Convert WebP images saved from websites into JPG that opens everywhere and uploads to any form. One or many at once. Free and private.',
    h1: 'Convert WebP to JPG',
    intro:
      'Images saved from many websites arrive as WebP, which some apps, older phones and upload forms do not accept. Add the WebP files, keep JPG selected and download pictures that open everywhere.',
    steps: ['Add one or more WebP images.', 'JPG is already selected; adjust the quality if you like.', 'Download the JPG, or the ZIP for several.'],
    sections: [
      {
        h2: 'Why so many images are WebP now',
        body: [
          'WebP files are about a quarter smaller than JPG at the same quality, so websites use them to load faster. Browsers show them without trouble, but Windows Photo Viewer, some editors and many government and job portals still expect JPG or PNG. Converting gives you a copy those can open.',
        ],
      },
      {
        h2: 'Other formats it reads',
        list: ['GIF: the first frame is converted.', 'BMP and AVIF: converted like WebP.', 'Transparent WebP: transparent parts are filled with white or a colour you pick, since JPG has no transparency; choose PNG to keep it.'],
      },
    ],
    faqs: [
      { q: 'Is a WebP to JPG conversion lossless?', a: 'Not exactly, since JPG is a lossy format, but at quality 90 the difference cannot be seen.' },
      { q: 'Can I convert JPG to WebP for my website?', a: 'Yes, on the [Convert Image](/convert-image) page choose WebP as the format.' },
    ],
    related: ['png-to-jpg', 'convert-image', 'compress-image', 'jpg-to-png'],
    keywords: ['webp to jpg', 'convert webp to jpg', 'webp to jpeg', 'webp converter'],
  },

  // ---- PDF and images --------------------------------------------------------------------------
  {
    category: 'pdf',
    opens: 'pdf-to-jpg',
    limits: { publicMb: 25, memberMb: 100 },
    updated: UPDATED,
    slug: 'pdf-to-png',
    no: 41,
    preset: { format: 'png' },
    name: 'PDF to PNG',
    short: 'Save each PDF page as a sharp PNG image',
    title: 'PDF to PNG Converter Online – Free, High Quality',
    description: 'Convert every page of a PDF into a PNG image at 96, 150 or 300 dpi. Sharp text and lines, several pages in one ZIP. Free; the PDF stays on your device.',
    h1: 'Convert PDF to PNG',
    intro:
      'PNG keeps text, tables and diagrams perfectly crisp, which makes it the better choice than JPG for pages you will put in slides, documents or a website. Open the PDF, keep PNG selected, choose the resolution and download.',
    steps: ['Open the PDF.', 'PNG is already selected; choose 96, 150 or 300 dpi.', 'Download the image, or a ZIP with one PNG per page.'],
    sections: [
      {
        h2: 'PNG or JPG for PDF pages?',
        list: [
          'PNG: text, forms, charts and line drawings. Edges stay sharp with no blur around the letters.',
          'JPG: scanned pages and photos, where a much smaller file matters more. Use [PDF to JPG](/pdf-to-jpg).',
          'Resolution: 150 dpi for screens and sharing, 300 dpi for printing or zooming in.',
        ],
      },
      {
        h2: 'Only some pages?',
        body: ['Take the pages you need out first with [Split PDF](/split-pdf), then convert that smaller PDF. To turn images back into a PDF later, use [PNG to PDF](/png-to-pdf).'],
      },
    ],
    faqs: [
      { q: 'Are password-protected PDFs supported?', a: 'If the PDF needs a password to open, unlock it in the [PDF Editor](/pdf-editor) first.' },
      { q: 'Is the PDF uploaded?', a: 'No. Pages are drawn as images inside your browser.' },
    ],
    related: ['pdf-to-jpg', 'png-to-pdf', 'split-pdf', 'compress-image'],
    keywords: ['pdf to png', 'convert pdf to png', 'pdf to png converter', 'pdf to png high quality'],
  },
  {
    category: 'pdf',
    opens: 'jpg-to-pdf',
    limits: { publicMb: 20, memberMb: 60 },
    updated: UPDATED,
    slug: 'png-to-pdf',
    no: 42,
    name: 'PNG to PDF',
    short: 'Turn PNG images and screenshots into one PDF',
    title: 'PNG to PDF Converter Online – Combine Images, Free',
    description: 'Convert PNG screenshots and images into one PDF, a page per image, in the order you choose. Also JPG and WebP. Free, no watermark, no upload.',
    h1: 'Convert PNG to PDF',
    intro:
      'Screenshots of a payment, chat or web page, scanned forms saved as PNG, or diagrams: add them, put them in order and get one PDF that is easy to send and print.',
    steps: ['Add your PNG images (JPG and WebP work too).', 'Drag them into the right order.', 'Create the PDF and download it.'],
    sections: [
      {
        h2: 'Good uses',
        list: [
          'Proof of payment: put several UPI or bank screenshots into one PDF for an expense claim.',
          'Forms filled on paper: photos or scans of each page become one document for upload.',
          'Notes and diagrams: keep a set of screenshots together, in order, as one file.',
        ],
      },
      {
        h2: 'Page size and quality',
        body: ['Each image gets its own page, at most A4 in size, and fills it without being stretched. Screenshots keep their sharp text because PNG pictures go into the PDF without any loss of quality. If the PDF is too big for an upload limit, run it through [Compress PDF](/compress-pdf).'],
      },
    ],
    faqs: [
      { q: 'Can I mix PNG and JPG in one PDF?', a: 'Yes. Add PNG, JPG and WebP images together in any order.' },
      { q: 'Is there a watermark?', a: 'No. The PDF contains only your images.' },
    ],
    related: ['jpg-to-pdf', 'merge-pdf', 'pdf-to-png', 'compress-pdf'],
    keywords: ['png to pdf', 'convert png to pdf', 'screenshot to pdf', 'image to pdf', 'png to pdf converter'],
  },
  // ---- Image to text -----------------------------------------------------------------------------
  {
    category: 'image',
    opens: 'image-to-text',
    limits: imageLimits,
    updated: '2026-11-18',
    slug: 'screenshot-to-text',
    no: 44,
    preset: { lang: 'eng' },
    name: 'Screenshot to Text',
    short: 'Copy the text out of any screenshot',
    title: 'Screenshot to Text – Copy Text from a Screenshot, Free',
    description: 'Paste a screenshot with Ctrl+V and copy the text in it: app messages, error codes, chats and web pages. Free OCR in your browser, no upload.',
    h1: 'Get the text out of a screenshot',
    intro:
      'Some text cannot be selected: an error message, a chat, a video frame, a page in an app. Take a screenshot, press Ctrl+V on this page, and the text appears ready to copy. Screenshots are sharp, so they are read almost perfectly, and nothing is uploaded.',
    steps: [
      'Take a screenshot: Windows key + Shift + S on Windows, Cmd + Shift + 4 on a Mac, or the usual buttons on a phone.',
      'Press Ctrl+V (Cmd+V on a Mac) on this page, or choose the screenshot file.',
      'Copy the text, or download it as a .txt file.',
    ],
    sections: [
      {
        h2: 'Why screenshots are read so accurately',
        body: [
          'A screenshot has perfectly straight, evenly lit text drawn by the computer itself, which is the easiest kind of picture for a text reader. Small screenshots are enlarged before reading, so even tiny interface text comes out right. If a screenshot has coloured text on a coloured background, keep “Improve faint text” on.',
        ],
      },
      {
        h2: 'Handy for',
        list: [
          'Error messages: copy the exact error to search for a fix or send to support.',
          'Chats and posts: keep a message as text instead of an image.',
          'Video frames and slides: copy the text from a paused video or a shared slide.',
          'Codes and numbers: tracking IDs, account numbers and references shown in apps. Check digits carefully before using them.',
        ],
      },
    ],
    faqs: [
      { q: 'Can I paste several screenshots?', a: 'Yes. Paste them one after another; each is read in turn and all the text is collected in one box.' },
      { q: 'Does it work on a phone?', a: 'Yes. Choose the screenshot from your gallery with the button; pasting depends on your phone’s browser.' },
      { q: 'Is my screenshot uploaded?', a: 'No. It is read in your browser and never leaves your device.' },
    ],
    related: ['image-to-text', 'hindi-image-to-text', 'crop-image', 'compress-image'],
    keywords: ['screenshot to text', 'copy text from screenshot', 'extract text from screenshot', 'screenshot ocr', 'text from screenshot online'],
  },
  {
    category: 'image',
    opens: 'image-to-text',
    limits: imageLimits,
    updated: '2026-12-14',
    slug: 'hindi-image-to-text',
    no: 45,
    preset: { lang: 'hin' },
    lang: 'hi',
    name: 'Hindi Image to Text',
    short: 'फोटो या स्कैन से हिंदी टेक्स्ट निकालें',
    title: 'Hindi Image to Text – फोटो से हिंदी टेक्स्ट निकालें, Free',
    description: 'हिंदी फोटो, स्कैन या स्क्रीनशॉट से टेक्स्ट निकालें और कॉपी करें। हिंदी और अंग्रेज़ी दोनों पढ़े जाते हैं। मुफ़्त, बिना अपलोड, आपके ब्राउज़र में।',
    h1: 'फोटो से हिंदी टेक्स्ट निकालें',
    intro:
      'किसी किताब के पेज, नोटिस, अख़बार या स्कैन किए दस्तावेज़ की फोटो डालें और उसमें लिखा हिंदी टेक्स्ट तुरंत कॉपी करने लायक बन जाता है। मात्राएँ और संयुक्त अक्षर सही पढ़े जाते हैं, और जिन शब्दों पर शक हो वे फोटो पर चिन्हित दिखते हैं। आपकी फोटो कहीं अपलोड नहीं होती।',
    steps: [
      'भाषा में “Hindi” चुना हुआ है; अगर पेज पर अंग्रेज़ी भी है तो “English + Hindi” चुनें।',
      'फोटो चुनें, यहाँ छोड़ें, या स्क्रीनशॉट को Ctrl+V से पेस्ट करें।',
      'चिन्हित शब्दों को जाँचें, ज़रूरत हो तो सुधारें, फिर टेक्स्ट कॉपी करें या .txt फ़ाइल डाउनलोड करें।',
    ],
    sections: [
      {
        h2: 'सही टेक्स्ट पाने के लिए',
        list: [
          'सीधी फोटो: फ़ोन को पेज के बिल्कुल ऊपर रखें, अच्छी रोशनी में, बिना परछाईं के।',
          'सिर्फ़ टेक्स्ट वाला हिस्सा: फालतू किनारे काट दें; इसके लिए [Crop Image](/crop-image) इस्तेमाल करें।',
          'छपा हुआ टेक्स्ट: छपे या टाइप किए अक्षर सबसे अच्छे पढ़े जाते हैं; हाथ की लिखावट में गलतियाँ हो सकती हैं।',
          'नाम और अंक: नाम, तारीख और रकम ज़रूर जाँच लें।',
        ],
      },
      {
        h2: 'किन कामों में मदद करता है',
        body: [
          'किताब या नोट्स से टाइप किए बिना हिंदी टेक्स्ट निकालना, सरकारी नोटिस या आदेश की कॉपी को एडिट करने लायक बनाना, और व्हाट्सऐप पर आई हिंदी फोटो से संदेश कॉपी करना। स्कैन किए PDF के लिए [Edit Scanned PDF](/edit-scanned-pdf) देखें, और English में पूरी जानकारी के लिए [Image to Text](/image-to-text)।',
        ],
      },
    ],
    faqs: [
      { q: 'क्या यह मुफ़्त है?', a: 'हाँ, पूरी तरह मुफ़्त, बिना साइन-अप के और जितनी चाहें उतनी फोटो के लिए।' },
      { q: 'क्या हिंदी और अंग्रेज़ी एक साथ पढ़ सकते हैं?', a: 'हाँ, भाषा में “English + Hindi” चुनें। एक ही पेज पर दोनों भाषाएँ पढ़ी जाती हैं।' },
      { q: 'क्या मेरी फोटो अपलोड होती है?', a: 'नहीं। टेक्स्ट आपके ब्राउज़र में ही पढ़ा जाता है, फोटो आपके डिवाइस से बाहर नहीं जाती।' },
      { q: 'Photo se text copy kaise kare?', a: '“Choose an image” से फोटो या स्क्रीनशॉट चुनें (या Ctrl+V से पेस्ट करें), भाषा में Hindi या English + Hindi चुनें। टेक्स्ट पढ़ लिए जाने पर “Copy text” दबाएँ और उसे Word, WhatsApp या कहीं भी पेस्ट करें। यह मोबाइल पर भी चलता है।' },
      { q: 'निकाला गया टेक्स्ट कहाँ इस्तेमाल कर सकते हैं?', a: 'Word, Google Docs, WhatsApp या कहीं भी पेस्ट करें। यह सामान्य यूनिकोड हिंदी टेक्स्ट है।' },
    ],
    related: ['image-to-text', 'hindi-pdf-editor', 'edit-scanned-pdf', 'screenshot-to-text'],
    keywords: ['hindi image to text', 'hindi ocr', 'photo se hindi text', 'हिंदी इमेज से टेक्स्ट', 'image to text hindi', 'hindi photo to text'],
    alternates: { 'en-IN': '/image-to-text' },
  },

  // ---- GST ---------------------------------------------------------------------------------------
  {
    category: 'gst',
    opens: 'gst-late-fee-calculator',
    updated: '2026-12-10',
    slug: 'gst-interest-calculator',
    no: 116,
    name: 'GST Interest Calculator',
    short: 'Interest at 18% on GST paid late in cash',
    title: 'GST Interest Calculator – 18% on Late Payment, Rule 88B',
    description: 'Calculate interest on late GST payment at 18% a year, head by head, on the tax paid in cash, leaving out what was already in your cash ledger. Free.',
    h1: 'GST interest calculator',
    intro:
      'Interest on GST paid late is 18% a year, counted day by day from the day after the due date. Type the tax you paid in cash with the late GSTR-3B for each head and the date you filed: you get the interest for each head, rounded as the law requires, together with the late fee.',
    steps: ['Choose the month or quarter of the late GSTR-3B.', 'Type the date you filed and the tax paid in cash for each head.', 'Read the interest for IGST, CGST, SGST and cess, with the working.'],
    sections: [
      {
        h2: 'The formula',
        table: {
          head: ['Step', 'Example'],
          rows: [
            ['Days late: from the due date to the day the tax is paid', '20 November to 10 December = 20 days'],
            ['Interest = tax paid in cash × 18% × days ÷ 365', '₹1,00,000 × 18% × 20 ÷ 365 = ₹986.30'],
            ['Round each head to the nearest rupee', '₹986'],
          ],
        },
        body: ['Interest is worked out separately for IGST, CGST, SGST or UTGST and cess, because each is paid from its own part of the electronic cash ledger.'],
      },
      {
        h2: 'What interest is not charged on',
        list: [
          'Input tax credit: tax set off with credit in the return carries no interest; only the cash part does (rule 88B).',
          'Cash already in the ledger: since 10 July 2024, cash that was in your electronic cash ledger on the due date and stayed there until you filed is left out (Notification 12/2024 - Central Tax).',
          'GSTR-1: it carries no tax, so a late GSTR-1 costs a late fee but no interest.',
        ],
      },
    ],
    faqs: [
      { q: 'Is GST interest charged on the whole tax or only the cash part?', a: 'Only on the part paid in cash. Tax set off with input tax credit in a late GSTR-3B carries no interest (rule 88B).' },
      { q: 'From which date does interest start?', a: 'From the day after the due date until the day the tax is paid; with GSTR-3B, that is the day you file. Filing on the due date itself costs no interest.' },
      { q: 'Is there a late fee as well?', a: 'Yes, separately: ₹50 a day for a late GSTR-3B, capped by turnover, or ₹20 a day for a nil return. The [GST Late Fee Calculator](/gst-late-fee-calculator) explains the caps; this page shows the fee too.' },
    ],
    related: ['gst-late-fee-calculator', 'gst-calculator', 'gstr3b-to-excel'],
    keywords: ['gst interest calculator', 'interest on late payment of gst', 'gst interest calculation formula', 'section 50 interest calculator', 'interest on gst late filing'],
  },
];
