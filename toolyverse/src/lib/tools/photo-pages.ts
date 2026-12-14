import type { Tool } from './registry';

/**
 * Photos and signatures for online application forms: a photo with the name and date under
 * it, a signature (or thumb impression, or declaration) at exact pixels and KB, and a file
 * made larger to pass a form's minimum size. All three run in the browser.
 */

const UPDATED = '2026-12-08';
const imageLimits = { publicMb: 15, memberMb: 50 };

export const PHOTO_TOOLS: Tool[] = [
  {
    slug: 'photo-with-name-and-date',
    category: 'image',
    no: 108,
    alternates: { 'hi-IN': '/hindi-photo-with-name-and-date' },
    updated: '2026-12-14',
    name: 'Photo with Name and Date',
    short: 'Print your name and the date below a form photo',
    title: 'Photo with Name and Date Online – For Exam Forms',
    description: 'Add your name and the date the photo was taken below a passport-size photo for exam and job forms, at the pixels and KB they ask for. Free, no upload.',
    h1: 'Photo with name and date',
    intro:
      'Some recruitment and admission forms want a recent photograph with your name and the date it was taken printed below it. Choose your photo and type your name: the tool adds both in a white band, crops the photo to the size the form gives in pixels and keeps the file between its KB limits. The date is read from the camera’s data when the photo has it.',
    steps: [
      'Choose a recent photo taken against a plain, light background.',
      'Type your name as in your application, and check the date the photo was taken.',
      'Set the size in pixels and the KB range from the form, and move the frame over your face.',
      'Check the result and download the JPG.',
    ],
    sections: [
      {
        h2: 'Below the photo or on it?',
        body: [
          'Below the photo adds a white band under it. The whole photo shows, and the band is part of the size you set, so a 413 × 531 photo stays 413 × 531. On the photo lays the band across the bottom of the picture, over the shoulders, for forms that want the name written on the photo itself. Either way the text is black on white and centred, in capitals if you like, and a long name is set smaller so it fits.',
        ],
      },
      {
        h2: 'Getting the size and KB right',
        list: [
          'Pixels: type the width and height from the notification. 3.5 × 4.5 cm at 300 dpi is 413 × 531 pixels; two other common sizes are one click away.',
          'KB: type the smallest and largest size allowed, such as 20 to 50 KB. The tool keeps the best quality under the maximum, counted strictly so the file passes however the portal counts a KB.',
          'Too small: if the photo is under the minimum even at full quality, blank data is added to the file to reach it. The picture does not change.',
          'Date style: DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY or DD MMM YYYY (such as 15 AUG 2026), to match what your form shows.',
        ],
      },
      {
        h2: 'A photo that is accepted',
        list: [
          'Recent: notifications often ask for a photo taken in the last few months, and the printed date should be the day it was taken.',
          'Plain light background, face straight to the camera, eyes open, no cap or dark glasses.',
          'Framed well: the top of the head near the top of the frame and the shoulders in. The frame keeps the shape of the photo area, so the face is never stretched.',
          'Each exam sets its own size, KB range and rules for the name and date, so read the notification first.',
        ],
      },
    ],
    faqs: [
      { q: 'Which date should I print?', a: 'The day the photo was taken. If the photo still has the camera’s data, that date is filled in for you; photos sent through WhatsApp lose it, and then today’s date is used. Change it if it is not right.' },
      { q: 'Can I write my name in Hindi?', a: 'Yes. Type it in Devanagari or another Indian script; your device’s fonts draw it, so check the preview before downloading.' },
      { q: 'Will the name be blurry?', a: 'No. The photo and the text are drawn at exactly the pixel size you set, and the file is saved at the highest quality that fits under the KB limit.' },
      { q: 'Is my photo uploaded?', a: 'No. Everything happens in your browser and the JPG is saved straight to your device.' },
    ],
    featureList: ['Name and date below or on the photo', 'Date from the camera data', 'Four date styles', 'Exact size in pixels', 'Between a minimum and a maximum KB', 'Frame in the right shape', 'Works on phones'],
    limits: imageLimits,
    related: ['signature-resizer', 'passport-size-photo', 'compress-image-to-50kb', 'increase-image-size-in-kb'],
    keywords: ['photo with name and date', 'name and date on photo', 'photo with name and date online', 'add name and date to photo for exam', 'passport photo with name and date', 'photo with name and date maker'],
  },
  {
    slug: 'signature-resizer',
    category: 'image',
    no: 109,
    alternates: { 'hi-IN': '/hindi-signature-resizer' },
    updated: '2026-12-14',
    name: 'Signature Resizer',
    short: 'Resize a signature to the pixels and KB a form asks for',
    title: 'Signature Resizer Online – 10–20 KB and 140×60 Pixels',
    description: 'Resize your signature for exam and bank forms: crop it, whiten the paper, set 140 × 60 pixels or any size and keep it between 10 and 20 KB. Free, no upload.',
    h1: 'Resize a signature for online forms',
    intro:
      'Forms are strict about the signature: a JPG of an exact size in pixels, between two sizes in KB. Choose a photo or scan of your signature and the tool finds it on the paper, turns the paper white, fits it to the size and keeps the file inside the KB range. It does the same for a thumb impression or a handwritten declaration.',
    steps: [
      'Sign on plain white paper with a dark pen, and photograph or scan it.',
      'Choose the picture: the frame goes round the signature by itself; adjust it if you need to.',
      'Check the size in pixels and the KB range against your form, and choose the clean-up.',
      'Download the JPG and upload it to the form.',
    ],
    sections: [
      {
        h2: 'Signature, thumb impression and declaration',
        list: [
          'Signature: starts at 140 × 60 pixels and 10 to 20 KB.',
          'Left thumb impression: 240 × 240 pixels and 20 to 50 KB.',
          'Handwritten declaration: 800 × 400 pixels and 50 to 100 KB.',
        ],
        body: ['These are sizes many bank and recruitment forms use, so they are only a starting point: type the numbers from your own notification. “Other” keeps whatever you type.'],
      },
      {
        h2: 'Clean-up: white paper, dark ink',
        body: [
          'A phone photo of a signature has grey paper, a shadow across it and faint ink. White paper evens out the light across the sheet, turns the paper white and darkens the ink while keeping its colour, so a blue signature stays blue. Black ink does the same and makes the ink black. Off leaves the picture as it is, for a scan that is already clean.',
          'Transparent PNG goes one step further and removes the paper altogether: what is left is the ink, with soft edges, on no background. Place it on a letter, an invoice or a PDF and it sits on the page like real ink instead of in a white box.',
        ],
      },
      {
        h2: 'Getting a sharp signature',
        list: [
          'Sign a little larger than usual in the middle of a white sheet, with a ball-point or gel pen.',
          'Photograph it in daylight from straight above, without your shadow or the phone’s on the paper.',
          'Frame it closely: empty paper around the signature makes it small in the final picture. “Find the signature” does this for you.',
          'Untick “Frame in the shape of the size” to frame freely; the signature is then fitted inside the size, centred on white.',
        ],
      },
    ],
    faqs: [
      { q: 'My form says 10 to 20 KB. Will the file be inside both limits?', a: 'Yes. The tool keeps the highest quality under 20 KB, and if a simple signature is still under 10 KB it adds blank data to the file to reach 10 KB, without changing the picture. The limits are counted strictly, so the file passes whether the portal counts a KB as 1000 or 1024 bytes.' },
      { q: 'Can I use a signature that is already scanned?', a: 'Yes. Choose the scan, and set the clean-up to Off if it is already clean.' },
      { q: 'Does it keep blue ink blue?', a: 'With White paper, yes. Black ink turns the ink black.' },
      {
        q: 'Can I get my signature without a white background?',
        a: 'Yes: press Transparent PNG. The paper becomes see-through and only the ink is kept, at the size in pixels you set; for a letter or a PDF, a larger size such as 600 × 250 stays sharp. Online forms usually want the JPG instead. To put it on a PDF, use [Sign PDF](/sign-pdf).',
      },
      { q: 'Is my signature uploaded?', a: 'No. It is processed in your browser and saved to your device; nothing is sent to Toolyverse.' },
    ],
    featureList: ['Finds the signature on the paper', 'Whitens the paper and darkens the ink', 'Exact size in pixels', 'Between a minimum and a maximum KB', 'Signature, thumb impression and declaration', 'JPG for forms', 'Transparent PNG with no background', 'Works on phones'],
    limits: imageLimits,
    related: ['photo-with-name-and-date', 'compress-image-to-10kb', 'compress-image-to-20kb', 'increase-image-size-in-kb'],
    keywords: ['signature resizer', 'resize signature', 'signature resize 10 to 20 kb', 'signature 140x60 pixels', 'signature size for online form', 'thumb impression resize', 'handwritten declaration resize', 'transparent signature png', 'remove background from signature'],
  },
  {
    slug: 'increase-image-size-in-kb',
    category: 'image',
    no: 110,
    updated: UPDATED,
    name: 'Increase Image Size in KB',
    short: 'Make a photo larger in KB to pass a form’s minimum',
    title: 'Increase Image Size in KB – Photo to 20, 50 or 100 KB',
    description: 'Increase a photo’s file size in KB to meet a form’s minimum, such as 20 or 50 KB, without changing how it looks. Optional maximum. Free; nothing uploaded.',
    h1: 'Increase image size in KB',
    intro:
      'Forms that set a minimum file size reject a photo or signature that is too small, with a message such as “file size should be at least 20 KB”. Choose the image and type the minimum: the tool saves it at a higher quality and, if that is not enough, adds blank data to the file until it is large enough, so the picture looks exactly the same.',
    steps: [
      'Choose the photo or signature that is too small.',
      'Type the smallest size the form accepts, and the largest if it gives one.',
      'Keep the pixel size, or let the tool enlarge the picture as well.',
      'Download the JPG.',
    ],
    sections: [
      {
        h2: 'How the file gets bigger',
        list: [
          'Higher quality first: the image is saved again as a JPG at a higher quality, up to 100%. A photo that was squeezed hard often grows enough from this alone.',
          'Then blank data: if it is still too small, a comment that every image viewer skips is added to the file until it reaches the minimum. Width, height and look stay exactly the same.',
          'Or a bigger picture: with “Also enlarge it”, the picture is enlarged in steps, up to 4000 pixels, until it is large enough. Use this only when the form also wants more pixels; enlarging cannot add detail.',
        ],
      },
      {
        h2: 'A minimum and a maximum together',
        body: [
          'Most forms give a range, such as 20 to 50 KB for a photo or 10 to 20 KB for a signature. Type both and the result lands inside the range, at the best quality under the maximum. The minimum is counted as 1024 bytes per KB and the maximum as 1000, so the file passes however the portal counts. A JPG already inside the range is left exactly as it is. If your file is too big instead, use [Compress Image](/compress-image); for a signature with exact pixels too, use [Signature Resizer](/signature-resizer).',
        ],
      },
    ],
    faqs: [
      { q: 'Does a bigger file make the photo better?', a: 'No. More KB cannot add detail that is not in the picture; it only gets the file past the form’s minimum. For a sharper photo, start from the original rather than a copy that was compressed or sent through WhatsApp.' },
      { q: 'Will the form accept the larger file?', a: 'It is an ordinary JPG. The extra data sits in a comment, a part of the file the JPG format provides for, so it opens everywhere and its size is what the form checks.' },
      { q: 'Can I increase a PNG or WebP image?', a: 'Yes. It is saved as JPG, the format almost every form asks for.' },
      { q: 'Is my image uploaded?', a: 'No. It is processed in your browser and saved to your device.' },
    ],
    featureList: ['Higher quality first, then padding', 'Keeps the width and height', 'Optional enlargement', 'Minimum and maximum KB', 'JPG for forms', 'Nothing uploaded'],
    limits: imageLimits,
    related: ['compress-image', 'signature-resizer', 'photo-with-name-and-date', 'compress-image-to-50kb'],
    keywords: ['increase image size in kb', 'increase photo size in kb', 'increase image size to 50kb', 'increase jpg size to 20kb', 'photo size increase kb online', 'increase signature size in kb'],
  },
  {
    slug: 'change-image-dpi',
    category: 'image',
    no: 117,
    updated: '2026-12-10',
    name: 'Change Image DPI',
    short: 'Set a photo to 300 or 200 DPI without changing its pixels',
    title: 'Change Image DPI Online – Set 300 or 200 DPI, JPG & PNG',
    description: 'Change the DPI of a JPG or PNG to 300, 200 or any value for forms and printing. Only the DPI changes: same pixels, same quality, nothing uploaded.',
    h1: 'Change the DPI of an image',
    intro:
      'Some forms and print shops ask for a photo “at 300 DPI” or “200 DPI”. The DPI is a number stored inside the file that says how large to print the picture; it does not change how the picture looks. This tool rewrites that number, and only that number: the pixels, the quality and the file size stay as they are.',
    steps: ['Choose a JPG or PNG.', 'Pick the DPI you need, such as 300 or 200, or type another.', 'Download the image: the same picture, now marked with the new DPI.'],
    sections: [
      {
        h2: 'What DPI means',
        body: [
          'DPI (dots per inch) tells a printer or a word processor how many of the picture’s pixels to fit into an inch of paper. A photo 600 pixels wide prints 2 inches (5.08 cm) wide at 300 DPI and 3 inches wide at 200 DPI. On a screen, and on most upload portals, only the pixels count.',
          'So changing the DPI does not make a photo sharper or bigger: it changes the size it prints at. If you need both a print size and a DPI, such as 3.5 × 4.5 cm at 300 DPI, the photo needs the matching number of pixels too, 413 × 531. Set those with [Resize Image](/resize-image) or [Passport Size Photo](/passport-size-photo) first, then the DPI here.',
        ],
      },
      {
        h2: 'Pixels for common sizes at 200 and 300 DPI',
        table: {
          head: ['Print size', 'At 200 DPI', 'At 300 DPI'],
          rows: [
            ['Passport photo, 3.5 × 4.5 cm', '276 × 354 px', '413 × 531 px'],
            ['Stamp-size photo, 2 × 2.5 cm', '157 × 197 px', '236 × 295 px'],
            ['Postcard, 6 × 4 inches', '1200 × 800 px', '1800 × 1200 px'],
            ['A4 page, 21 × 29.7 cm', '1654 × 2339 px', '2480 × 3508 px'],
          ],
        },
      },
      {
        h2: 'JPG and PNG',
        body: [
          'A JPG can record its resolution in three places, and programs read different ones: the JFIF header, the EXIF data written by cameras and phones, and a block Photoshop keeps for itself. The tool sets every one the file has, and adds a JFIF header if there is none, so Windows, Photoshop and printing software all show the same DPI. A PNG records it in a pHYs chunk, which is added or replaced.',
          'Nothing else in the file is touched: the picture is not opened and saved again, so there is no loss of quality, and the file grows by 21 bytes at most.',
        ],
      },
    ],
    faqs: [
      { q: 'Will 300 DPI make my photo clearer?', a: 'No. The pixels stay exactly the same, so it looks the same on screen. DPI only changes the size it prints at.' },
      { q: 'Does the file size change?', a: 'Hardly: by 21 bytes at most, for the header that records the DPI. The KB size a form checks stays practically the same.' },
      { q: 'How do I check the DPI of a photo?', a: 'Open it here: the tool shows the DPI recorded in the file. On Windows, right-click the file, choose Properties, then Details, and look at Horizontal and Vertical resolution.' },
      { q: 'What if the file has no DPI at all?', a: 'Most programs then assume 72 or 96 DPI. Setting one here writes it into the file.' },
      { q: 'Can I change the DPI of a WebP image?', a: 'Change it to JPG first with [WebP to JPG](/webp-to-jpg), then set the DPI here.' },
      { q: 'Is my photo uploaded?', a: 'No. The file is read and changed in your browser and saved to your device.' },
    ],
    featureList: ['Sets 72, 96, 150, 200, 300 or 600 DPI, or any other', 'No loss of quality: the picture is not saved again', 'JFIF, EXIF and Photoshop resolution in JPG', 'pHYs chunk in PNG', 'Shows the print size', 'Nothing uploaded'],
    limits: imageLimits,
    related: ['resize-image', 'passport-size-photo', 'compress-image', 'signature-resizer'],
    keywords: ['change dpi of image', 'convert image to 300 dpi', 'change photo dpi to 200', 'image dpi changer', 'increase dpi of image', 'set dpi of jpg'],
  },
];
