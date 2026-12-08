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
    updated: UPDATED,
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
    updated: UPDATED,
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
      { q: 'Is my signature uploaded?', a: 'No. It is processed in your browser and saved to your device; nothing is sent to Toolyverse.' },
    ],
    featureList: ['Finds the signature on the paper', 'Whitens the paper and darkens the ink', 'Exact size in pixels', 'Between a minimum and a maximum KB', 'Signature, thumb impression and declaration', 'JPG for forms', 'Works on phones'],
    limits: imageLimits,
    related: ['photo-with-name-and-date', 'compress-image-to-20kb', 'increase-image-size-in-kb', 'crop-image'],
    keywords: ['signature resizer', 'resize signature', 'signature resize 10 to 20 kb', 'signature 140x60 pixels', 'signature size for online form', 'thumb impression resize', 'handwritten declaration resize'],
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
];
