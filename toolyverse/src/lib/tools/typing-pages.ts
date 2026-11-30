import type { Tool } from './registry';

/**
 * The typing test, and one page per thing people search for ("hindi typing test", "5 minute
 * typing test"). Each page opens the same tool already set up for that search (preset: lang, tab,
 * minutes, level, input) and carries help for that job only, so no two pages say the same thing.
 * The last two pages are guides that people can link to.
 */

const UPDATED = '2026-11-30';
const typing = { category: 'typing', opens: 'typing-test', updated: UPDATED } as const;

export const TYPING_TOOL: Tool = {
  slug: 'typing-test',
  category: 'typing',
  no: 81,
  updated: UPDATED,
  name: 'Typing Test',
  short: 'English and Hindi typing test with WPM, accuracy and practice',
  title: 'Typing Test – Check Your WPM in English & Hindi, Free',
  description: 'Free typing test in English and Hindi: 1 to 10 minute tests, live WPM, CPM and accuracy, six practice levels, keyword drills and a printable certificate.',
  h1: 'Typing test: English and Hindi',
  intro:
    'Find out how fast and how accurately you type, then practise to get better. Choose a test from one to ten minutes, in English or in Hindi, and watch your words per minute, accuracy and mistakes change as you type. Six levels take you from your first words to long office passages, and keyword practice drills the words you use at work. It all runs in your browser: no sign-up, and your progress stays on your device.',
  steps: [
    'Choose English or Hindi; for Hindi, choose the keyboard you type with.',
    'Pick a test length and the kind of text, or a practice level.',
    'Type the text in the box. The timer starts with your first key.',
    'Read your speed and accuracy, then share the result or print a certificate.',
  ],
  sections: [
    {
      h2: 'What the numbers mean',
      table: {
        head: ['Measure', 'How it is worked out', 'Example: 1 minute, 260 typed, 250 right'],
        rows: [
          ['Gross WPM', 'All characters typed ÷ 5 ÷ minutes', '260 ÷ 5 ÷ 1 = 52'],
          ['Net WPM', 'Correct characters ÷ 5 ÷ minutes', '250 ÷ 5 ÷ 1 = 50'],
          ['CPM', 'Correct characters per minute', '250'],
          ['Accuracy', 'Correct characters ÷ characters typed × 100', '250 ÷ 260 × 100 = 96.2%'],
          ['Errors', 'Every wrong key, even if you corrected it afterwards', 'Shown separately'],
          ['Words', 'Words finished, each followed by a space', ''],
        ],
      },
      body: [
        'A “word” is five characters, spaces included, so a test of long words and a test of short words count fairly. Each word is checked on its own: if you skip a letter, only that word is marked wrong, not everything after it.',
      ],
    },
    {
      h2: 'Test, levels, keywords or progress?',
      list: [
        'Typing test: a timed test of 1, 2, 5 or 10 minutes, or any length you set, on words, sentences or paragraphs.',
        'Practice by level: six levels from Beginner to Professional. Pass one at its speed and accuracy target and the next opens; any level can also be practised freely.',
        'Keyword practice: drill business, accounting, finance, technology, programming, education or Hindi words, or a list of your own, and see which ones you get wrong.',
        'My progress: practice time, average and best speed, accuracy, levels passed, recent sessions and your daily streak.',
      ],
    },
    {
      h2: 'What is a good typing speed?',
      table: {
        head: ['Net speed', 'What it usually means'],
        rows: [
          ['Under 20 WPM', 'Still looking for the keys; touch typing practice helps most here'],
          ['20 to 35 WPM', 'Everyday typing for messages and short emails'],
          ['35 to 50 WPM', 'A comfortable office speed; meets many job typing tests, such as SSC CHSL (35 WPM in English, 30 in Hindi)'],
          ['50 to 70 WPM', 'Fast: data entry, transcription and writing-heavy work'],
          ['Over 70 WPM', 'Professional speed'],
        ],
      },
    },
    {
      h2: 'Private, and quick on any connection',
      body: [
        'Once the page has loaded, the test runs entirely in your browser: every key is checked on your device, nothing is sent while you type, and a weak connection does not slow you down. Your results and progress are kept in this browser’s storage, on this device only, and you can delete them at any time from “My progress”.',
      ],
    },
  ],
  faqs: [
    { q: 'How is typing speed calculated?', a: 'Net WPM is the number of characters you typed correctly, divided by 5 (one “word”), divided by the minutes taken. Gross WPM counts every character typed, right or wrong.' },
    { q: 'Does using backspace count against me?', a: 'Correcting a mistake fixes the text, so your net speed and accuracy count it as right. The mistake is still added to the Errors figure, which shows how often you pressed a wrong key.' },
    { q: 'Can I take the test in Hindi?', a: 'Yes. Type with your own Hindi keyboard, or use the built-in InScript or phonetic typing. See the [Hindi Typing Test](/hindi-typing-test).' },
    { q: 'Are my results saved?', a: 'In this browser, on this device, so they are there next time you visit. Nothing is sent to a server, and “My progress” has a button to delete them.' },
    { q: 'Can I get a typing certificate?', a: 'After a test of one minute or more, enter your name and print the certificate or save it as a PDF. It is a practice certificate showing your result, not an official qualification.' },
  ],
  featureList: [
    'English and Hindi typing tests of 1, 2, 5, 10 or any number of minutes',
    'Live gross WPM, net WPM, CPM, accuracy and error count',
    'Six levels from Beginner to Professional that unlock as you pass them',
    'Keyword practice with categories, search and your own word lists',
    'Hindi with your own keyboard, or built-in InScript and phonetic typing',
    'Progress dashboard with daily streak, kept in your browser',
    'Shareable results and printable certificates',
  ],
  related: ['english-typing-test', 'hindi-typing-test', 'typing-practice-for-beginners', 'how-to-increase-typing-speed'],
  keywords: ['typing test', 'typing speed test', 'wpm test', 'online typing test', 'typing test english hindi', 'free typing test'],
};

const LEVEL_ROWS = (lang: 'en' | 'hi') =>
  (
    [
      ['Beginner', lang === 'en' ? 'Short common words, no capitals or punctuation' : 'छोटे, आम शब्द (short, common words)', lang === 'en' ? '15 WPM · 90%' : '10 WPM · 90%'],
      ['Basic', lang === 'en' ? 'Common words of every length, including often misspelled ones' : 'हर लंबाई के आम शब्द (common words)', lang === 'en' ? '25 WPM · 92%' : '17 WPM · 92%'],
      ['Intermediate', lang === 'en' ? 'Everyday sentences with capitals and full stops' : 'रोज़ के वाक्य (everyday sentences)', lang === 'en' ? '32 WPM · 94%' : '22 WPM · 94%'],
      ['Advanced', lang === 'en' ? 'Office and business sentences with commas and numbers' : 'कार्यालय और पत्र के वाक्य (office sentences)', lang === 'en' ? '40 WPM · 95%' : '28 WPM · 95%'],
      ['Expert', lang === 'en' ? 'Full paragraphs on everyday topics' : 'पूरे अनुच्छेद (paragraphs)', lang === 'en' ? '50 WPM · 96%' : '35 WPM · 96%'],
      ['Professional', lang === 'en' ? 'Long accounting and office passages' : 'लंबे कार्यालयी अनुच्छेद (long office passages)', lang === 'en' ? '60 WPM · 97%' : '42 WPM · 97%'],
    ] as string[][]
  );

export const TYPING_PAGES: Tool[] = [
  {
    ...typing,
    slug: 'english-typing-test',
    no: 82,
    preset: { lang: 'en', tab: 'test' },
    name: 'English Typing Test',
    short: '1 to 10 minute English typing test with WPM and accuracy',
    title: 'English Typing Test – 1 to 10 Minutes, Live WPM',
    description: 'Take an English typing test of 1, 2, 5 or 10 minutes on words, sentences or paragraphs. See net and gross WPM, CPM and accuracy live. Free, no sign-up.',
    h1: 'English typing test',
    intro:
      'Test your English typing on the kind of text you really type: everyday sentences, office emails or long paragraphs. Pick a length from one minute to ten, and your net speed, accuracy and mistakes are counted as you go. When time is up you get the full result, a link to share it and, for tests of a minute or more, a certificate to print.',
    steps: ['Choose the test length: 1, 2, 5 or 10 minutes, or your own.', 'Choose the text, from short words to professional passages.', 'Start typing in the box; the timer starts with your first key.', 'Read your result and see which words had mistakes.'],
    sections: [
      {
        h2: 'Choose the right text for your test',
        list: [
          'Beginner and Basic: single words in lower case, to measure raw finger speed without punctuation.',
          'Intermediate: everyday sentences with capital letters and full stops.',
          'Advanced: office and email sentences with commas, figures and amounts such as Rs. 25,000.',
          'Expert and Professional: full paragraphs, the closest to a real typing exam or a day at work.',
        ],
        body: ['Capital letters, punctuation and spaces must all match. A wrong capital is a wrong character, just as in a job typing test.'],
      },
      {
        h2: 'Preparing for a typing test at work or for an exam',
        body: [
          'Many job tests ask for a minimum speed in English: the SSC CHSL typing test, for example, asks for 35 words a minute, which is 10,500 key presses an hour. Practise on paragraphs rather than word lists, and take the [5 Minute Typing Test](/five-minute-typing-test) or a 10-minute test to build the stamina a long test needs.',
          'Most exams also limit the mistakes you may make, so keep an eye on accuracy as well as speed. If your accuracy drops below about 95%, slow down slightly: fewer corrections usually means a higher net speed.',
        ],
      },
    ],
    faqs: [
      { q: 'Which English text is used?', a: 'Texts written for this site: common words, words people often misspell, everyday and office sentences, and paragraphs on everyday and accounting topics. A new text is drawn each time.' },
      { q: 'Are capital letters and punctuation counted?', a: 'Yes, from the Intermediate text upwards each character must match exactly. Beginner and Basic texts are lower case with no punctuation.' },
      { q: 'Can I set my own test length?', a: 'Yes. Choose “Custom” and type any number of minutes from 1 to 60.' },
    ],
    related: ['typing-test', 'english-typing-practice', 'five-minute-typing-test', 'english-keyword-typing-practice'],
    keywords: ['english typing test', 'english typing speed test', 'english typing test online', 'english typing test 10 minutes', 'typing test in english'],
  },
  {
    ...typing,
    slug: 'hindi-typing-test',
    no: 83,
    preset: { lang: 'hi', tab: 'test' },
    name: 'Hindi Typing Test',
    short: 'Hindi typing test in Unicode: InScript, phonetic or your own keyboard',
    title: 'Hindi Typing Test – Unicode, InScript & Phonetic',
    description: 'Hindi typing test in Unicode Devanagari. Type with InScript, phonetic Roman letters or your own Hindi keyboard, and see WPM and accuracy live. Free.',
    h1: 'Hindi typing test (हिंदी टाइपिंग टेस्ट)',
    intro:
      'Test your Hindi typing on real Hindi text: everyday words, office sentences and paragraphs in Unicode Devanagari. Type with the Hindi keyboard you already use, or with the InScript and phonetic keyboards built into this page, and see your speed and accuracy as you type. No software to install and nothing to sign up for.',
    steps: ['Choose your Hindi keyboard: your own, InScript or phonetic.', 'Pick the test length and the kind of text.', 'Type the Hindi text in the box.', 'Read your words per minute, accuracy and the words with mistakes.'],
    sections: [
      {
        h2: 'Three ways to type Hindi here',
        table: {
          head: ['Keyboard', 'How it works', 'Best for'],
          rows: [
            ['Your own keyboard', 'Gboard or SwiftKey on Android, the iPhone Hindi keyboard, Windows Hindi (InScript) or Google Input Tools', 'Phones, and anyone with a Hindi keyboard set up already'],
            ['InScript (built in)', 'The standard Indian layout: each key gives one letter or vowel sign, whatever your computer’s own layout', 'Government and office work, and exams that use Unicode InScript'],
            ['Phonetic (built in)', 'Type Hindi in Roman letters: namaste becomes नमस्ते', 'People who type English well and are new to Hindi typing'],
          ],
        },
        body: ['Remington (GAIL) is not built in, because a partial copy of that typewriter layout would teach wrong habits. If you type Remington, use your own Remington keyboard program with “My keyboard”. See [How to Type in Hindi](/how-to-type-in-hindi) for every layout.'],
      },
      {
        h2: 'How Hindi typing speed is counted',
        body: [
          'The test uses Unicode, the same Hindi text as Google, Windows and phones. Each Unicode character counts as one: a consonant, a vowel sign (matra), a halant or a nukta. So क्षि counts as four characters (क, ्, ष and ि), and five characters make a word, as in English.',
          'Different keyboards can produce the same letter in different ways, for example ज़ as one character or as ज plus a nukta. The test treats them as the same, so you are never marked wrong for the keyboard you use.',
        ],
      },
      {
        h2: 'Hindi typing tests for jobs',
        body: [
          'Many recruitment tests accept typing in Hindi: the SSC CHSL test, for example, asks for 30 words a minute in Hindi, which is 9,000 key presses an hour. Some state and court exams require a particular layout, InScript or Remington, and a particular font, so read the notice of your exam first. Then practise on paragraphs with the [Hindi Typing Practice](/hindi-typing-practice) levels.',
        ],
      },
    ],
    faqs: [
      { q: 'Is this test in Unicode or Krutidev?', a: 'Unicode. Krutidev is an older font that draws Hindi letters on top of English keys; text typed in it is not real Hindi to a computer. Unicode Hindi works everywhere: in documents, emails, searches and government portals.' },
      { q: 'Does it support Remington (GAIL)?', a: 'Not built in. If you have a Remington keyboard program on your computer, choose “My keyboard” and type with it as usual.' },
      { q: 'Can I take the Hindi test on my phone?', a: 'Yes. Choose “My keyboard” and switch your phone keyboard to Hindi, for example Gboard with Hindi added. The built-in InScript and phonetic keyboards need a physical keyboard.' },
    ],
    related: ['hindi-typing-practice', 'hindi-keyword-typing-practice', 'how-to-type-in-hindi', 'typing-test'],
    keywords: ['hindi typing test', 'hindi typing test online', 'unicode hindi typing test', 'inscript hindi typing test', 'hindi typing speed test'],
  },
  {
    ...typing,
    slug: 'english-typing-practice',
    no: 84,
    preset: { lang: 'en', tab: 'levels' },
    name: 'English Typing Practice',
    short: 'Six levels of English typing lessons, beginner to professional',
    title: 'English Typing Practice – 6 Levels, Beginner to Pro',
    description: 'Practise English typing in six levels, from short common words to long office passages. Each level has a speed and accuracy target that opens the next.',
    h1: 'English typing practice',
    intro:
      'Improve your English typing one step at a time. The six levels start with short, common words and end with long accounting and office passages, and each has a speed and an accuracy target. Pass a level and the next one opens; you can also practise any level freely whenever you like. Your progress is kept in this browser, so you can pick up where you left off.',
    steps: ['Start with the first level that feels slightly hard.', 'Type the text to the end; the run finishes by itself.', 'Check your speed and accuracy against the target.', 'When you pass, move on to the level that opens.'],
    sections: [
      { h2: 'The six English levels', table: { head: ['Level', 'What you type', 'Target to pass'], rows: LEVEL_ROWS('en') } },
      {
        h2: 'How to practise so it sticks',
        list: [
          'Little and often: fifteen minutes a day does more than two hours once a week.',
          'Accuracy first: aim for the accuracy target before the speed target; speed follows.',
          'Eyes on the screen: if you look down at the keys, your fingers never learn where they are.',
          'Home row: rest your fingers on A S D F and J K L ; and return there after every key.',
          'Repeat a level you have passed now and then, with a new text, to keep the habit.',
        ],
      },
    ],
    faqs: [
      { q: 'Do I have to pass the levels in order?', a: 'To open them, yes: each level opens when you pass the one before it. But every level can be practised freely at any time with “Practise anyway”.' },
      { q: 'How long does each level take?', a: 'A single run takes one to three minutes. Most people need a few days of practice to pass each level comfortably.' },
    ],
    related: ['typing-practice-for-beginners', 'english-typing-test', 'english-keyword-typing-practice', 'how-to-increase-typing-speed'],
    keywords: ['english typing practice', 'typing practice', 'typing lessons', 'english typing lessons online', 'typing practice levels'],
  },
  {
    ...typing,
    slug: 'hindi-typing-practice',
    no: 85,
    preset: { lang: 'hi', tab: 'levels' },
    name: 'Hindi Typing Practice',
    short: 'Hindi typing lessons in six levels, from words to office passages',
    title: 'Hindi Typing Practice – Lessons from Beginner to Pro',
    description: 'Learn Hindi typing in six levels: simple words, common words, daily sentences, office letters and paragraphs. Use InScript, phonetic or your own keyboard.',
    h1: 'Hindi typing practice (हिंदी टाइपिंग अभ्यास)',
    intro:
      'Learn to type Hindi step by step, from simple words such as घर and पानी to office letters and long paragraphs. Each of the six levels has a speed and accuracy target suited to Hindi, and passing one opens the next. Practise with the built-in InScript or phonetic keyboard, or with the Hindi keyboard on your own phone or computer.',
    steps: ['Choose your Hindi keyboard.', 'Start with Beginner, or the first level that feels slightly hard.', 'Type the Hindi text to the end.', 'Pass the level’s target to open the next one.'],
    sections: [
      { h2: 'Hindi levels and targets', table: { head: ['Level', 'What you type', 'Target to pass'], rows: LEVEL_ROWS('hi') }, body: ['Hindi targets are lower than English ones because Hindi needs more key presses for the same text: vowel signs, halants and conjuncts. Job tests allow for this too, for example 30 words a minute in Hindi against 35 in English.'] },
      {
        h2: 'Tips for learning Hindi typing',
        list: [
          'Vowel signs come after the consonant: type क then ि for कि, even though ि is drawn first.',
          'Conjuncts are a consonant, the halant and the next consonant: क + ् + य gives क्य.',
          'Learn ड़ and ढ़ early: they are common (सड़क, पढ़ना) and each is a letter plus a nukta.',
          'Chandrabindu and anusvara are different: हूँ and माँ take ँ, while हैं and नहीं take ं.',
          'On InScript, the vowel signs sit under your left hand and the common consonants under your right.',
        ],
      },
    ],
    faqs: [
      { q: 'Which keyboard should I learn for Hindi?', a: 'InScript if you will type Hindi at work or for a government exam that uses Unicode: it is the Indian standard and is built into Windows. Phonetic typing is easiest to start with if you already type English well.' },
      { q: 'Can I practise Hindi typing without installing anything?', a: 'Yes. The InScript and phonetic keyboards are built into this page; they work on any computer with an ordinary keyboard.' },
    ],
    related: ['hindi-typing-test', 'how-to-type-in-hindi', 'hindi-keyword-typing-practice', 'typing-practice-for-beginners'],
    keywords: ['hindi typing practice', 'hindi typing lessons', 'learn hindi typing', 'inscript typing practice', 'hindi typing tutor online'],
  },
  {
    ...typing,
    slug: 'typing-speed-test',
    no: 86,
    preset: { tab: 'test', minutes: '1', level: 'expert' },
    name: 'Typing Speed Test',
    short: 'Check your words per minute on real paragraphs',
    title: 'Typing Speed Test – How Many WPM Can You Type?',
    description: 'Check your typing speed in words per minute: a one-minute test on real paragraphs, with net WPM, accuracy and a result you can share or print.',
    h1: 'Typing speed test',
    intro:
      'How many words a minute can you really type? This speed test uses full paragraphs, not easy word lists, so the result reflects the typing you do every day. You get your net and gross speed, accuracy and mistakes, and you can compare your number with the typical speeds below. Change the length or the language before you start if you like.',
    steps: ['Press Start, then start typing the paragraph.', 'Keep going until the minute is up; do not stop for mistakes.', 'Compare your net WPM with the table below.', 'Take two more tests and average the three.'],
    sections: [
      {
        h2: 'Average typing speeds',
        table: {
          head: ['Who', 'Typical net speed'],
          rows: [
            ['Someone who looks at the keys', '15 to 25 WPM'],
            ['An average computer user', '35 to 40 WPM'],
            ['Office and data entry roles', '45 to 60 WPM'],
            ['Professional typists', '70 WPM and above'],
          ],
        },
        body: ['These are broad ranges, not exact statistics: speeds depend heavily on the text. Paragraphs with punctuation are slower than single words, which is why this test uses paragraphs.'],
      },
      {
        h2: 'Getting a true reading',
        list: [
          'Warm up first with a minute of easy typing.',
          'Take three tests and use the average; a single test can be lucky or unlucky.',
          'Keep the same length and text type when you compare results over time.',
          'Do not stop to fix every mistake: corrections cost time, and accuracy is shown anyway.',
        ],
      },
    ],
    faqs: [
      { q: 'What is a good typing speed?', a: 'Around 40 words a minute is comfortable for office work, and 50 to 60 is fast. Accuracy matters as much: 95% or better.' },
      { q: 'Why does my speed change between tests?', a: 'The text changes each time, and some passages have more capitals, punctuation or long words. Average three tests for a steady figure.' },
    ],
    related: ['typing-test', 'one-minute-typing-test', 'five-minute-typing-test', 'how-to-increase-typing-speed'],
    keywords: ['typing speed test', 'wpm test', 'typing speed check', 'words per minute test', 'check typing speed'],
  },
  {
    ...typing,
    slug: 'typing-practice-for-beginners',
    no: 87,
    preset: { tab: 'levels', level: 'beginner' },
    name: 'Typing Practice for Beginners',
    short: 'Start touch typing with short, easy words',
    title: 'Typing Practice for Beginners – Learn Touch Typing',
    description: 'Start touch typing with short, common words and no punctuation. Learn the home row, keep your eyes on the screen and build speed step by step. Free.',
    h1: 'Typing practice for beginners',
    intro:
      'New to typing, or still typing with two fingers? Start here. The Beginner level uses short, common words with no capitals or punctuation, so you can concentrate on where your fingers go. Pass it at 15 words a minute and 90% accuracy, then move on to longer words and sentences. Nothing to install and no account needed.',
    steps: ['Place your fingers on the home row: A S D F and J K L ;.', 'Start the Beginner level and type the words without looking down.', 'Go slowly enough to make few mistakes.', 'Repeat with new words until you pass, then try Basic.'],
    sections: [
      {
        h2: 'Where your fingers go',
        list: [
          'Home row: left hand on A S D F, right hand on J K L ;. Feel for the small bumps on F and J.',
          'Each finger owns a column: the left index finger types R T F G V B, the right index finger Y U H J N M.',
          'Thumbs: either thumb presses the space bar.',
          'Return: after each key, your finger goes back to its home key.',
        ],
      },
      {
        h2: 'Your first two weeks',
        table: {
          head: ['Days', 'Practise', 'Aim'],
          rows: [
            ['1 to 3', 'Beginner level, 10 minutes a day, eyes on the screen', 'Find every letter without looking'],
            ['4 to 7', 'Beginner level, 15 minutes a day', '90% accuracy'],
            ['8 to 14', 'Beginner, then Basic, plus one 1-minute test a day', 'Pass Beginner (15 WPM)'],
          ],
        },
      },
      {
        h2: 'Common beginner mistakes',
        list: [
          'Looking at the keyboard: it feels faster at first, but it caps your speed.',
          'Using only a few fingers: give every finger its keys from day one.',
          'Rushing: mistakes become habits. Slow, correct typing becomes fast, correct typing.',
          'Long, rare sessions: short daily practice builds memory in the fingers far better.',
        ],
      },
    ],
    faqs: [
      { q: 'How long does it take to learn touch typing?', a: 'Most people can type without looking in two to four weeks of daily practice, and reach 30 to 40 words a minute within a few months.' },
      { q: 'Should I look at the keyboard?', a: 'Try not to. Look at the screen and let your fingers find the keys from the home row. It is slow for a few days and then much faster.' },
    ],
    related: ['english-typing-practice', 'hindi-typing-practice', 'how-to-increase-typing-speed', 'one-minute-typing-test'],
    keywords: ['typing practice for beginners', 'learn touch typing', 'typing for beginners', 'beginner typing lessons', 'touch typing practice'],
  },
  {
    ...typing,
    slug: 'english-keyword-typing-practice',
    no: 88,
    preset: { lang: 'en', tab: 'keywords' },
    name: 'English Keyword Typing Practice',
    short: 'Drill business, accounting and technology words',
    title: 'Keyword Typing Practice – Business & Accounting Words',
    description: 'Practise typing the words you use at work: business, accounting, finance, technology and programming terms, or your own list. See which words you mistype.',
    h1: 'English keyword typing practice',
    intro:
      'Practise the words you actually type at work. Choose a category such as accounting or programming, search for a word, or paste your own list, then type each keyword on its own, repeated, or in combinations. Every keyword you get wrong is noted, and the ones you mistype most collect in a list you can practise on their own.',
    steps: ['Choose a category, or search for a keyword.', 'Select keywords, or add your own list.', 'Choose each word, repeated or combinations, and how many times.', 'Type them, then practise the words you got wrong.'],
    sections: [
      {
        h2: 'Keyword categories',
        table: {
          head: ['Category', 'Examples'],
          rows: [
            ['Business', 'management, strategy, proposal, negotiation, procurement'],
            ['Accounting', 'reconciliation, invoice, outstanding, depreciation, receivable'],
            ['Finance', 'investment, dividend, liquidity, valuation, treasury'],
            ['Technology', 'development, database, security, automation, platform'],
            ['Programming', 'function, variable, boolean, repository, algorithm'],
            ['Education', 'syllabus, examination, assignment, vocabulary, revision'],
            ['General English, and often misspelled words', 'thoughtful, valuable; accommodate, necessary, separate'],
          ],
        },
      },
      {
        h2: 'Three ways to drill',
        list: [
          'Each word: every keyword the number of times you choose, in a random order.',
          'Repeated: each keyword several times in a row, the fastest way to fix a hard word in your fingers.',
          'Combinations: keywords in random pairs and threes, closer to how they appear in real sentences.',
        ],
        body: ['Paste your own keywords, separated by spaces or commas, to practise product names, client names or the terms of your trade. Your list is used in this browser only.'],
      },
    ],
    faqs: [
      { q: 'Can I practise my own list of words?', a: 'Yes. Type or paste them in “Your own keywords”, separated by spaces or commas. Up to 200 words at a time.' },
      { q: 'How are mistyped words tracked?', a: 'Each keyword you type is recorded as right or wrong in this browser. Words with mistakes in at least two tries appear under “Words you mistype most”.' },
    ],
    related: ['hindi-keyword-typing-practice', 'english-typing-practice', 'typing-test', 'word-counter'],
    keywords: ['keyword typing practice', 'business typing practice', 'accounting typing practice', 'typing practice words', 'vocabulary typing practice'],
  },
  {
    ...typing,
    slug: 'hindi-keyword-typing-practice',
    no: 89,
    preset: { lang: 'hi', tab: 'keywords' },
    name: 'Hindi Keyword Typing Practice',
    short: 'Drill Hindi office, accounts and education vocabulary',
    title: 'Hindi Keyword Typing Practice – Office & Accounts Words',
    description: 'Practise typing Hindi vocabulary in Unicode: office and administration, accounts and finance, education and technology words, or a list of your own.',
    h1: 'Hindi keyword typing practice',
    intro:
      'Practise the Hindi words that slow you down: conjuncts such as प्रमाणपत्र, vowel signs and the vocabulary of offices, accounts and schools. Pick a word list or add your own Hindi words, type them on their own or in combinations, and see which ones you get wrong most often.',
    steps: ['Choose your Hindi keyboard.', 'Pick a word list or search it.', 'Choose how to practise: each word, repeated or combinations.', 'Type the words, then practise your most mistyped ones.'],
    sections: [
      {
        h2: 'Hindi word lists',
        table: {
          head: ['List', 'Examples'],
          rows: [
            ['General', 'परिवार, प्रकृति, पर्यावरण, स्वास्थ्य, सम्मान'],
            ['Office', 'प्रशासन, कार्यालय, आवेदन, प्रमाणपत्र, अधिसूचना'],
            ['Accounts and finance', 'लेखा, मिलान, चालान, भुगतान, बकाया, लेनदेन'],
            ['Education', 'विद्यार्थी, पाठ्यक्रम, परीक्षा, व्याकरण, पुस्तकालय'],
            ['Technology', 'प्रौद्योगिकी, कंप्यूटर, इंटरनेट, पासवर्ड, सुरक्षा'],
          ],
        },
      },
      {
        h2: 'Why practise single Hindi words',
        body: [
          'In Hindi, most mistakes happen inside a word: a missing halant breaks a conjunct, a vowel sign goes to the wrong consonant, ि and ी get swapped. Typing a hard word several times in a row, with the Repeated option, fixes the key sequence in your fingers far faster than meeting the word once in a paragraph.',
          'The words are in Unicode, so they are the same whether you type with InScript, the phonetic keyboard or your phone’s Hindi keyboard.',
        ],
      },
    ],
    faqs: [
      { q: 'Can I add my own Hindi words?', a: 'Yes. Type or paste them, separated by spaces or commas, in “Your own keywords”. Use Unicode Hindi, not Krutidev.' },
      { q: 'Which keyboard should I use?', a: 'Any: your own Hindi keyboard, or the built-in InScript or phonetic one. Choose it above the word lists.' },
    ],
    related: ['english-keyword-typing-practice', 'hindi-typing-practice', 'hindi-typing-test', 'how-to-type-in-hindi'],
    keywords: ['hindi keyword typing practice', 'hindi words typing practice', 'hindi vocabulary typing', 'hindi office words typing', 'unicode hindi typing practice'],
  },
  {
    ...typing,
    slug: 'one-minute-typing-test',
    no: 90,
    preset: { tab: 'test', minutes: '1', level: 'intermediate' },
    name: 'One Minute Typing Test',
    short: 'A quick 60-second check of your typing speed',
    title: '1 Minute Typing Test – Quick WPM Check, Free',
    description: 'A quick one-minute typing test on everyday English or Hindi sentences. Your words per minute and accuracy appear the moment the minute is up.',
    h1: 'One minute typing test',
    intro:
      'Sixty seconds is all it takes to see where your typing stands. This one-minute test uses everyday sentences, so the result is a fair picture of normal typing, and it works in English or in Hindi. When the minute is up you see your speed, accuracy and every word with a mistake.',
    steps: ['Choose English or Hindi.', 'Press Start and type the sentences as they appear.', 'Stop when the timer reaches zero; the test ends by itself.', 'Read your result, or take another test straight away.'],
    sections: [
      {
        h2: 'When a one-minute test is enough',
        body: [
          'A one-minute test is ideal for a quick check, a warm-up before practice or tracking progress from day to day. Because it is short, one slip has a bigger effect, so take three and average them for a reliable figure.',
          'For job and exam preparation, where tests last ten minutes or more, move on to the [5 Minute Typing Test](/five-minute-typing-test): keeping your speed up for longer is a skill of its own.',
        ],
      },
      {
        h2: 'Reading your one-minute result',
        list: [
          'Net WPM: in a one-minute test, simply your correct characters divided by 5.',
          'CPM: correct characters in the minute, the figure some exams use instead of words.',
          'Accuracy: below 95% means you would gain more by slowing down slightly.',
          'Words with mistakes: listed after the test, so you can see which words trip you up.',
        ],
      },
    ],
    faqs: [
      { q: 'Is one minute long enough to measure typing speed?', a: 'For a quick check, yes. For a steady figure, average three one-minute tests, or take a longer test.' },
      { q: 'Can I take the one-minute test in Hindi?', a: 'Yes. Switch the language to हिंदी and choose your Hindi keyboard before you start.' },
    ],
    related: ['typing-speed-test', 'five-minute-typing-test', 'typing-test', 'typing-practice-for-beginners'],
    keywords: ['1 minute typing test', 'one minute typing test', '60 second typing test', 'quick typing test', '1 min typing test'],
  },
  {
    ...typing,
    slug: 'five-minute-typing-test',
    no: 91,
    preset: { tab: 'test', minutes: '5', level: 'expert' },
    name: 'Five Minute Typing Test',
    short: 'A five-minute test on full paragraphs, like an exam',
    title: '5 Minute Typing Test – Paragraphs, Exam Practice',
    description: 'A five-minute typing test on full paragraphs, closer to a real exam than a quick check. Practise steady speed and accuracy in English or Hindi.',
    h1: 'Five minute typing test',
    intro:
      'Five minutes of paragraph typing shows how well you keep your speed and accuracy over time, which is what real typing exams and long days at the keyboard demand. The test uses full paragraphs in English or Hindi, and the result includes your speed, accuracy, errors and every word you got wrong.',
    steps: ['Choose English or Hindi and press Start.', 'Type the paragraphs at a pace you can keep for five minutes.', 'Do not stop for mistakes; keep the rhythm going.', 'Compare your result with your one-minute speed.'],
    sections: [
      {
        h2: 'Why five minutes',
        body: [
          'Most people type faster in the first minute than in the fifth: attention drifts, hands tire and mistakes creep in. Exam typing tests usually last ten to fifteen minutes, so practising at five minutes, and then at ten, builds the stamina you need. If your five-minute speed is within about 10% of your [one-minute speed](/one-minute-typing-test), your typing is steady.',
        ],
      },
      {
        h2: 'Keeping your speed for five minutes',
        list: [
          'Pace yourself: start at a speed you can hold, not your best one-minute speed.',
          'Read ahead: let your eyes stay a word or two in front of your fingers.',
          'Relax: tense shoulders and wrists slow you down within minutes.',
          'Keep going after a mistake: a quick fix or none at all beats stopping to think.',
        ],
      },
    ],
    faqs: [
      { q: 'Is a five-minute test like a government typing exam?', a: 'It is closer than a short test: paragraphs and a sustained pace. Exam tests often last 10 to 15 minutes; choose 10 minutes, or Custom, for full exam practice.' },
      { q: 'Can I pause the test?', a: 'Yes, with Esc or the Pause button; the clock stops until you resume. In a real exam you cannot pause, so practise without it too.' },
    ],
    related: ['one-minute-typing-test', 'english-typing-test', 'hindi-typing-test', 'typing-speed-test'],
    keywords: ['5 minute typing test', 'five minute typing test', 'typing test 5 minutes', 'paragraph typing test', 'typing exam practice'],
  },
  {
    ...typing,
    slug: 'how-to-type-in-hindi',
    no: 92,
    preset: { lang: 'hi', tab: 'levels', input: 'inscript' },
    name: 'How to Type in Hindi',
    short: 'Hindi keyboards explained: InScript, phonetic and Remington',
    title: 'How to Type in Hindi – InScript, Phonetic & Remington',
    description: 'A guide to typing Hindi on a computer or phone: InScript, phonetic and Remington (GAIL) layouts, how to turn them on, and the phonetic scheme used here.',
    h1: 'How to type in Hindi: keyboards and layouts',
    intro:
      'Typing Hindi starts with choosing a keyboard layout. This guide explains the three in common use, InScript, phonetic and Remington (GAIL), shows how to turn on a Hindi keyboard on Windows, Android and iPhone, and sets out the InScript layout and the phonetic scheme you can practise with right here, without installing anything.',
    steps: ['Read which layout suits you.', 'Turn on a Hindi keyboard on your device, or use the built-in one here.', 'Practise with the levels, starting at Beginner.', 'Take the Hindi typing test to measure your speed.'],
    sections: [
      {
        h2: 'The three kinds of Hindi keyboard',
        table: {
          head: ['Layout', 'How it works', 'Who uses it'],
          rows: [
            ['InScript', 'The Indian standard (BIS). Vowel signs on the left hand, common consonants on the right; conjuncts made with the halant key', 'Government offices, banks and most Unicode exams; built into Windows as “Hindi Traditional”'],
            ['Phonetic', 'Type Hindi as it sounds in Roman letters and it is converted: bharat becomes भरत', 'People who type English and want to start quickly; Google Input Tools and Gboard work this way'],
            ['Remington (GAIL)', 'Based on the old Hindi typewriter: different key positions, with many special rules', 'Typists trained on typewriters and some court and state exams'],
          ],
        },
        body: ['The typing tests on this site build in InScript and phonetic typing. Remington is not built in; if you use it, type with your own Remington keyboard program and choose “My keyboard”.'],
      },
      {
        h2: 'Turn on a Hindi keyboard',
        list: [
          'Windows 10 and 11: Settings → Time & language → Language & region → Add a language → Hindi. The keyboard added, “Hindi Traditional”, is InScript. Switch with Windows key + Space.',
          'Android: open Gboard settings → Languages → Add keyboard → Hindi. Choose the Hindi layout for Devanagari keys, or Hinglish to type in Roman letters.',
          'iPhone and iPad: Settings → General → Keyboard → Keyboards → Add New Keyboard → Hindi, then switch with the globe key.',
          'Without installing anything: use the InScript or phonetic keyboard built into the [Hindi Typing Practice](/hindi-typing-practice) page.',
        ],
      },
      {
        h2: 'The InScript layout',
        body: [
          'Each key gives one letter or sign: the lower character without Shift, the upper with Shift. Vowel signs (ा ि ी ु ू े ै ो ौ) sit under the left hand and the common consonants (प र क त च ट) under the right. To make a conjunct, type the consonant, the halant (्, the D key) and the next consonant: क ् ष gives क्ष.',
        ],
        images: [{ src: '/images/typing/inscript-hindi-keyboard-layout.svg', alt: 'InScript Hindi keyboard layout: the Devanagari letter on each key of a standard keyboard, with and without Shift', caption: 'InScript Hindi keyboard layout. Lower character: without Shift; upper: with Shift.', width: 960, height: 346 }],
      },
      {
        h2: 'The phonetic scheme used here',
        table: {
          head: ['Type', 'To get', 'Example'],
          rows: [
            ['a aa i ii u uu', 'अ आ इ ई उ ऊ (after a consonant: the vowel sign)', 'kaa → का, kii → की'],
            ['e ai o au RRi', 'ए ऐ ओ औ ऋ', 'kai → कै, kRRipaa → कृपा'],
            ['k kh g gh ch chh j jh', 'क ख ग घ च छ ज झ', 'ghar → घर'],
            ['T Th D Dh N', 'ट ठ ड ढ ण', 'Thak → ठक'],
            ['t th d dh n', 'त थ द ध न', 'dhan → धन'],
            ['p ph b bh m y r l v', 'प फ ब भ म य र ल व', 'bhaarat → भारत'],
            ['sh Sh s h', 'श ष स ह', 'shaam → शाम'],
            ['x GY R Rh z f', 'क्ष ज्ञ ड़ ढ़ ज़ फ़', 'GYaan → ज्ञान, laRakaa → लड़का'],
            ['M .N H', 'ं ँ ः', 'hiMdii → हिंदी, haa.N → हाँ'],
            ['.', '। (full stop)', 'hai. → है।'],
          ],
        },
        body: ['Two consonants in a row join with a halant, so namaste gives नमस्ते and kyaa gives क्या. Type the vowel that is written: कमला is kamalaa. A consonant at the end of a word needs no vowel: bhaarat is भारत.'],
      },
      {
        h2: 'Unicode and Krutidev',
        body: [
          'Unicode Hindi is real Hindi text that every computer and phone understands: you can search it, copy it into any document and paste it into government portals. Krutidev and similar fonts are older: they draw Hindi shapes over English letters, so the text turns into gibberish without the font. Everything on this site uses Unicode.',
        ],
      },
    ],
    faqs: [
      { q: 'Which Hindi keyboard is best for government jobs?', a: 'Read your exam notice: many central exams use Unicode, where InScript is the standard, and some state and court exams allow or require Remington. If the notice leaves the choice to you, InScript is the standard to learn.' },
      { q: 'Why does my Hindi text show as boxes or English letters?', a: 'Boxes mean the device has no Hindi font, which is rare today. English letters mean the text was typed in Krutidev or a similar font; it needs that font, or a converter, to read.' },
      { q: 'Can I practise Remington here?', a: 'Not with a built-in layout. If you have a Remington keyboard program installed, choose “My keyboard” and practise with it.' },
    ],
    related: ['hindi-typing-practice', 'hindi-typing-test', 'hindi-keyword-typing-practice', 'how-to-increase-typing-speed'],
    keywords: ['how to type in hindi', 'hindi keyboard layout', 'inscript keyboard layout', 'hindi phonetic typing', 'remington gail keyboard', 'hindi typing on computer'],
  },
  {
    ...typing,
    slug: 'how-to-increase-typing-speed',
    no: 93,
    preset: { tab: 'levels' },
    name: 'How to Increase Typing Speed',
    short: 'A practical plan to type faster with fewer mistakes',
    title: 'How to Increase Typing Speed – A 4-Week Plan',
    description: 'Type faster with fewer mistakes: touch typing basics, posture, accuracy first, and a four-week practice plan with tests to measure your progress.',
    h1: 'How to increase your typing speed',
    intro:
      'Typing faster is less about moving your fingers quickly and more about removing the habits that slow you down: looking at the keys, using too few fingers and stopping to fix mistakes. This guide explains what to change, gives a four-week plan you can follow with the practice levels on this page, and shows how to measure your progress honestly.',
    steps: ['Take a 1-minute test to record your starting speed.', 'Follow the four-week plan with the practice levels.', 'Test once a week under the same conditions.', 'Keep practising the words you mistype most.'],
    sections: [
      {
        h2: 'Start with accuracy',
        body: [
          'Every mistake costs you twice: the wrong key, then the correction. A typist at 40 WPM with 98% accuracy is usually faster in practice than one at 50 WPM with 90%. So set your pace by accuracy: if it drops below about 95%, slow down until it comes back, and let speed grow on its own.',
        ],
      },
      {
        h2: 'Posture and hand position',
        list: [
          'Sit straight, feet flat, with the screen at eye level and an arm’s length away.',
          'Keep your elbows at about a right angle and your wrists level, not resting on the desk edge.',
          'Rest your fingers lightly on the home row (A S D F, J K L ;) and return there after every key.',
          'Strike keys lightly: a soft touch is quicker and less tiring than pressing hard.',
        ],
      },
      {
        h2: 'A four-week plan',
        table: {
          head: ['Week', 'Practise every day (15 to 20 minutes)', 'Aim'],
          rows: [
            ['1', 'Beginner and Basic levels, without looking at the keys', '95% accuracy, any speed'],
            ['2', 'Basic and Intermediate; one 1-minute test a day', 'Pass Basic (25 WPM)'],
            ['3', 'Intermediate and Advanced; keyword practice on your weakest words', 'Pass Intermediate (32 WPM)'],
            ['4', 'Expert paragraphs; a 5-minute test every other day', 'Hold your speed for five minutes'],
          ],
        },
        body: ['Hindi typists can follow the same plan with the Hindi levels, whose targets are about 70% of the English ones.'],
      },
      {
        h2: 'Measure progress properly',
        body: [
          'Compare like with like: the same test length and the same kind of text, at the same time of day. Use net WPM, which counts only correct characters, and average three tests. “My progress” on this page records every session in your browser, with your best and average speeds and your daily streak.',
        ],
      },
      {
        h2: 'Habits that slow you down',
        list: [
          'Looking down at the keys: it breaks your rhythm on every word.',
          'Typing with two or three fingers: every key is a long reach.',
          'Backspacing over whole words: fix only the letter that is wrong.',
          'Practising only easy words: move on to sentences and punctuation once you pass the early levels.',
        ],
      },
    ],
    faqs: [
      { q: 'How fast can I improve my typing speed?', a: 'With 15 to 20 minutes of daily practice, gains of 10 to 20 words a minute over a month are common for people who were not touch typing before.' },
      { q: 'Does a better keyboard make me type faster?', a: 'A comfortable keyboard helps a little; habits help far more. Touch typing on an ordinary laptop keyboard beats looking at the keys on an expensive one.' },
    ],
    related: ['typing-practice-for-beginners', 'typing-speed-test', 'english-typing-practice', 'how-to-type-in-hindi'],
    keywords: ['how to increase typing speed', 'improve typing speed', 'type faster', 'increase wpm', 'typing speed tips'],
  },
];
