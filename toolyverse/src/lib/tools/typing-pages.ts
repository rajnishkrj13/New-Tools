import type { Tool } from './registry';

/**
 * The typing test, and one page per thing people search for ("hindi typing test", "5 minute
 * typing test"). Each page opens the same tool already set up for that search (preset: lang, tab,
 * minutes, level, input) and carries help for that job only, so no two pages say the same thing.
 * The last two pages are guides that people can link to.
 */

const UPDATED = '2026-12-02';
const typing = { category: 'typing', opens: 'typing-test', updated: UPDATED } as const;

export const TYPING_TOOL: Tool = {
  slug: 'typing-test',
  category: 'typing',
  no: 81,
  updated: '2026-12-08',
  name: 'Typing Test',
  short: 'English and Hindi typing test with WPM, accuracy and practice',
  title: 'Typing Test – Check Your WPM in English & Hindi, Free',
  description: 'Free typing test in English and Hindi: timed tests, SSC and railway exam formats, live WPM and accuracy, six levels, exercises and a printable certificate.',
  h1: 'Typing test: English and Hindi',
  intro:
    'Find out how fast and how accurately you type, then practise to get better. Choose a test from one to fifteen minutes, or the format of an SSC or railway typing test, in English or in Hindi, and watch your words per minute, accuracy and mistakes change as you type. Six levels take you from your first words to long office passages, exercises work on one group of keys at a time, and keyword practice drills the words you use at work. It all runs in your browser: no sign-up, and your progress stays on your device.',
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
          ['KDPH', 'Correct characters a minute × 60: key depressions an hour, as government tests count', '250 × 60 = 15,000'],
          ['Errors', 'Every wrong key, even if you corrected it afterwards', 'Shown separately'],
          ['Words', 'Words finished, each followed by a space', ''],
        ],
      },
      body: [
        'A “word” is five characters, spaces included, so a test of long words and a test of short words count fairly. Each word is checked on its own: if you skip a letter, only that word is marked wrong, not everything after it.',
      ],
    },
    {
      h2: 'Test, levels, exercises, keywords or progress?',
      list: [
        'Typing test: a timed test of 1, 2, 5, 10 or 15 minutes, or any length you set, on words, sentences or paragraphs. Or choose an exam format: [SSC CHSL](/ssc-chsl-typing-test), [SSC DEST](/ssc-dest-typing-test) or [RRB NTPC](/rrb-ntpc-typing-test), with the result checked against the exam’s speed.',
        'Practice by level: six levels from Beginner to Professional. Pass one at its speed and accuracy target and the next opens; any level can also be practised freely.',
        'Exercises: one group of keys at a time, from the home row to numbers and Hindi vowel signs, and an exercise built from the letters you miss most, with a keyboard that shows which finger types each key. See [Typing Exercises](/typing-exercises) and the [Typing Finger Chart](/typing-finger-chart).',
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
    { q: 'Can I practise for a government typing test?', a: 'Yes. Choose the exam format in the typing test, SSC CHSL, SSC DEST or RRB NTPC, for its time and speed; the result shows key depressions an hour too. See the [Government Typing Test](/government-typing-test) page.' },
  ],
  featureList: [
    'English and Hindi typing tests of 1, 2, 5, 10, 15 or any number of minutes',
    'SSC CHSL, SSC DEST and RRB NTPC exam formats, with key depressions an hour',
    'Live gross WPM, net WPM, CPM, accuracy and error count',
    'Six levels from Beginner to Professional that unlock as you pass them',
    'Exercises by keyboard row, numbers and Hindi vowel signs, and for your weak letters',
    'On-screen keyboard in finger colours, with hands that light up the finger for each key',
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
          'Many job tests ask for a minimum speed in English: the SSC CHSL typing test, for example, asks for 35 words a minute, which is 10,500 key presses an hour. Practise on paragraphs rather than word lists, and take the [5 Minute Typing Test](/five-minute-typing-test) or a 10-minute test to build the stamina a long test needs. The [SSC CHSL Typing Test](/ssc-chsl-typing-test) page sets the test up in that exam’s format, and the [Government Typing Test](/government-typing-test) page compares the others.',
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
    updated: '2026-12-14',
    preset: { lang: 'hi', tab: 'test' },
    name: 'Hindi Typing Test',
    short: 'Hindi typing test in Unicode: InScript, phonetic or your own keyboard',
    title: 'Hindi Typing Test – Mangal (Unicode), InScript, Phonetic',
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
          'Many recruitment tests accept typing in Hindi: the SSC CHSL test, for example, asks for 30 words a minute in Hindi, which is 9,000 key presses an hour. Some state and court exams require a particular layout, InScript or Remington, and a particular font, so read the notice of your exam first; [Krutidev vs Unicode](/krutidev-vs-unicode) explains the fonts. Then practise on paragraphs with the [Hindi Typing Practice](/hindi-typing-practice) levels, and in your exam’s format with the [Government Typing Test](/government-typing-test) page.',
        ],
      },
    ],
    faqs: [
      { q: 'Is this test in Unicode or Krutidev?', a: 'Unicode. Krutidev is an older font that draws Hindi letters on top of English keys; text typed in it is not real Hindi to a computer. Unicode Hindi works everywhere: in documents, emails, searches and government portals. See [Krutidev vs Unicode](/krutidev-vs-unicode).' },
      { q: 'Is this the Mangal font typing test that exams ask for?', a: 'Yes. Exam notices that ask for Hindi typing “in Mangal font” mean Unicode Hindi, and Mangal is the Unicode Hindi font of Windows, so this test matches. Such exams often let you choose InScript or Remington (GAIL) as the layout: InScript is built in here, and Remington works through “My keyboard”.' },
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
    updated: '2026-12-14',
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
      { q: 'Which keyboard should I learn for Hindi?', a: 'InScript if you will type Hindi at work or for a government exam that uses Unicode, which notices often call Mangal font: it is the Indian standard and is built into Windows. Phonetic typing is easiest to start with if you already type English well.' },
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
        body: ['These are broad ranges, not exact statistics: speeds depend heavily on the text. Paragraphs with punctuation are slower than single words, which is why this test uses paragraphs. For speeds by job and the speeds exams ask for, see [Average Typing Speed](/average-typing-speed).'],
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
          'One row at a time: the [Typing Exercises](/typing-exercises) start with the home row, then add the rows above and below.',
          'Chart: the [Typing Finger Chart](/typing-finger-chart) shows both hands on the keyboard and every key in the colour of its finger, in English and Hindi.',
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
    updated: '2026-12-08',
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
      { q: 'Is a five-minute test like a government typing exam?', a: 'It is closer than a short test: paragraphs and a sustained pace. Exam tests often last 10 to 15 minutes; for full exam practice, choose your exam’s format in the test. See the [Government Typing Test](/government-typing-test) page.' },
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
        images: [{ src: '/images/typing/inscript-hindi-keyboard-layout.svg', alt: 'InScript Hindi keyboard layout: the Devanagari letter on each key of a standard keyboard, with and without Shift', caption: 'InScript Hindi keyboard layout. Lower character: without Shift; upper: with Shift.', width: 960, height: 346, wide: true }],
        list: ['Printable version: the [InScript Keyboard Chart](/inscript-keyboard-chart) page has this layout as a PDF to print and keep beside your keyboard.'],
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
          'Unicode Hindi is real Hindi text that every computer and phone understands: you can search it, copy it into any document and paste it into government portals. Krutidev and similar fonts are older: they draw Hindi shapes over English letters, so the text turns into gibberish without the font. Everything on this site uses Unicode. [Krutidev vs Unicode](/krutidev-vs-unicode) explains how to tell them apart and which to learn.',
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
          'Use the right finger for every key: the [Typing Finger Chart](/typing-finger-chart) shows which one, in English and Hindi.',
        ],
      },
      {
        h2: 'A four-week plan',
        table: {
          head: ['Week', 'Practise every day (15 to 20 minutes)', 'Aim'],
          rows: [
            ['1', 'Beginner and Basic levels, without looking at the keys', '95% accuracy, any speed'],
            ['2', 'Basic and Intermediate; one 1-minute test a day', 'Pass Basic (25 WPM)'],
            ['3', 'Intermediate and Advanced; keyword practice and exercises on your weakest words and letters', 'Pass Intermediate (32 WPM)'],
            ['4', 'Expert paragraphs; a 5-minute test every other day', 'Hold your speed for five minutes'],
          ],
        },
        body: ['Hindi typists can follow the same plan with the Hindi levels, whose targets are about 70% of the English ones.'],
      },
      {
        h2: 'Measure progress properly',
        body: [
          'Compare like with like: the same test length and the same kind of text, at the same time of day. Use net WPM, which counts only correct characters, and average three tests. “My progress” on this page records every session in your browser, with your best and average speeds, your daily streak and the letters you miss most. To see where your speed stands, compare it with the [Average Typing Speed](/average-typing-speed) guide.',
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
    updated: '2026-12-08',
  },

  // ---- Exams: each opens the test already set to that exam's time and speed -------------------------
  {
    ...typing,
    slug: 'ssc-chsl-typing-test',
    no: 94,
    preset: { lang: 'en', tab: 'test', exam: 'ssc-chsl' },
    name: 'SSC CHSL Typing Test',
    short: 'Practise the SSC CHSL typing test: 10 minutes, 35 or 30 WPM',
    title: 'SSC CHSL Typing Test Practice – 35 WPM English, 30 Hindi',
    description: 'Practise the SSC CHSL typing test in its own format: 10 minutes on a passage, checked against 35 WPM in English or 30 in Hindi, with your KDPH.',
    h1: 'SSC CHSL typing test practice',
    intro:
      'The SSC CHSL typing test is the skill test for the Lower Division Clerk (LDC) and Junior Secretariat Assistant (JSA) posts. It is qualifying: it adds no marks, but you have to reach the speed. The practice test on this page is set up the same way, ten minutes on a passage in English or Hindi, and the result tells you whether you reached 35 or 30 words a minute, together with your key depressions an hour, the unit SSC uses.',
    steps: ['Choose English or Hindi, the language you chose in your application.', 'For Hindi, choose the keyboard you will use in the exam.', 'Start the 10-minute test and type the passage without stopping.', 'Read whether you reached the SSC speed, and which words had mistakes.'],
    sections: [
      {
        h2: 'The SSC CHSL typing test at a glance',
        table: {
          head: ['', 'Rule', 'Notes'],
          rows: [
            ['Posts', 'Lower Division Clerk and Junior Secretariat Assistant', 'Data Entry Operator posts have a different test, the DEST'],
            ['Speed in English', '35 words a minute', '10,500 key depressions an hour'],
            ['Speed in Hindi', '30 words a minute', '9,000 key depressions an hour'],
            ['Time', '10 minutes', 'On a computer'],
            ['Result', 'Qualifying', 'You pass or fail; no marks are added'],
            ['Language', 'English or Hindi', 'Chosen in the application'],
          ],
        },
        body: [
          'SSC counts speed in key depressions, with five key depressions to a word: 35 words a minute is 35 × 5 × 60 = 10,500 key depressions an hour. These figures are from recent SSC CHSL notices. How mistakes are counted, and the rules for candidates with disabilities, including extra time, are set in the notice for your year, so read it before the test. Data Entry Operator candidates should practise the [SSC DEST](/ssc-dest-typing-test) instead.',
        ],
      },
      {
        h2: 'Practising with this page',
        list: [
          'Exam format: the test above is already set to SSC CHSL: ten minutes on paragraphs, with the result checked against the speed for your language.',
          'Key depressions an hour: every result shows KDPH, worked out as correct characters a minute × 60, so you can compare it with the figure in the notice.',
          'Hindi: practise on the layout you will use in the exam. InScript is built in; for Remington, use your own Remington keyboard program with “My keyboard”. See [Krutidev vs Unicode](/krutidev-vs-unicode) if your notice names a font.',
          'Mistakes: the result here checks the speed only. SSC applies its own rules to mistakes, so keep your accuracy above about 95%.',
        ],
      },
      {
        h2: 'A six-week plan to reach 35 words a minute',
        table: {
          head: ['Weeks', 'Every day, 20 to 30 minutes', 'Aim'],
          rows: [
            ['1 and 2', 'Practice levels up to Intermediate, eyes on the screen', '95% accuracy at any speed'],
            ['3 and 4', 'Expert paragraphs, exercises on your weak letters, one 5-minute test', '30 words a minute for five minutes'],
            ['5 and 6', 'A full 10-minute SSC CHSL test every other day', '35 words a minute (30 in Hindi) for all ten minutes'],
          ],
        },
        body: [
          'The [Typing Exercises](/typing-exercises) build an exercise from the letters you miss most, and the [English Typing Practice](/english-typing-practice) levels take you from words to paragraphs. Aim a few words a minute above the requirement: nerves and an unfamiliar keyboard usually cost some speed on the day.',
        ],
      },
    ],
    faqs: [
      { q: 'What speed is needed in the SSC CHSL typing test?', a: '35 words a minute in English or 30 in Hindi, which SSC states as 10,500 and 9,000 key depressions an hour. The test lasts 10 minutes.' },
      { q: 'Is the SSC CHSL typing test qualifying?', a: 'Yes. It adds nothing to your marks; you only have to reach the required speed.' },
      { q: 'Can I take the SSC CHSL typing test in Hindi?', a: 'Yes, if you chose Hindi in your application. Practise in Hindi here with the built-in InScript keyboard or your own Hindi keyboard; see the [Hindi Typing Test](/hindi-typing-test).' },
      { q: 'Is a pass here the same as passing the exam?', a: 'It is the same speed over the same time, but SSC counts and penalises mistakes by its own rules. Treat a pass here, with good accuracy, as a sign that you are ready.' },
    ],
    related: ['ssc-dest-typing-test', 'rrb-ntpc-typing-test', 'government-typing-test', 'hindi-typing-test'],
    keywords: ['ssc chsl typing test', 'ssc typing test', 'ssc chsl typing test practice', 'ssc chsl typing speed', 'ssc typing test 35 wpm', 'ssc chsl hindi typing test'],
    updated: '2026-12-02',
  },
  {
    ...typing,
    slug: 'ssc-dest-typing-test',
    no: 95,
    preset: { lang: 'en', tab: 'test', exam: 'ssc-dest' },
    name: 'SSC DEST Practice',
    short: 'Practise the SSC data entry speed test: 15 minutes, 8,000 KDPH',
    title: 'SSC DEST Practice – Data Entry Speed Test, 8,000 KDPH',
    description: 'Practise the SSC data entry speed test (DEST): 15 minutes on an English passage, with your key depressions an hour checked against 8,000.',
    h1: 'SSC data entry speed test (DEST) practice',
    intro:
      'The data entry speed test, or DEST, is the skill test for Data Entry Operator posts in SSC CHSL and for Tax Assistant posts in SSC CGL. It measures key depressions an hour rather than words a minute, and judges them on what you type correctly. The practice test here runs the same way: fifteen minutes on an English passage, with your result in key depressions an hour (KDPH), checked against the 8,000 that most posts ask for.',
    steps: ['Press Start: the test is set to 15 minutes on English paragraphs.', 'Type the passage steadily; every correct key counts.', 'Read your KDPH against the 8,000 required.', 'Practise numbers and punctuation in the exercises if they slow you down.'],
    sections: [
      {
        h2: 'DEST rules at a glance',
        table: {
          head: ['', 'Rule', 'Notes'],
          rows: [
            ['Posts', 'Data Entry Operator (SSC CHSL); Tax Assistant (SSC CGL)', 'Some DEO posts in particular departments ask for 15,000 KDPH'],
            ['Speed', '8,000 key depressions an hour', 'About 27 words a minute, judged on correct entries'],
            ['Time', '15 minutes', 'Candidates eligible for a scribe get extra time'],
            ['Passage', 'English, about 2,000 to 2,200 key depressions', 'Typed on a computer'],
            ['Result', 'Qualifying', 'You pass or fail; no marks are added'],
          ],
        },
        body: ['The figures are from recent SSC notices and instructions. The notice for your exam is the final word, especially on the higher speed for some posts and on extra time.'],
      },
      {
        h2: 'What 8,000 key depressions an hour means',
        body: [
          'A key depression is a key press. In fifteen minutes, 8,000 an hour means 2,000: about the length of the whole passage. That is roughly 27 words a minute, slower than the [SSC CHSL Typing Test](/ssc-chsl-typing-test) asks for, but the speed is judged on what you type correctly, so a wrong key is a lost key.',
          'Here, KDPH is correct characters a minute, spaces included, × 60, and a capital letter counts once. The exam may count keys slightly differently, so leave yourself a margin.',
        ],
      },
      {
        h2: 'How to practise for the DEST',
        list: [
          'Accuracy: aim for 98% or better. Every wrong key is a key depression you do not get.',
          'Figures and punctuation: DEST passages carry numbers, commas and capitals. Drill them in the numbers and punctuation [Typing Exercises](/typing-exercises).',
          'Stamina: fifteen minutes is long. Work up from the [5 Minute Typing Test](/five-minute-typing-test) to ten minutes, then the full fifteen.',
          'Rhythm: a steady 30 words a minute is 9,000 key depressions an hour, enough with room to spare. Bursts and stops are slower than an even pace.',
        ],
      },
    ],
    faqs: [
      { q: 'How many words a minute is 8,000 key depressions an hour?', a: 'About 27. Divide 8,000 by 60 to get 133 key depressions a minute, then by 5, the key depressions in a word.' },
      { q: 'Can the DEST be taken in Hindi?', a: 'The DEST is an English test. Hindi is offered in the typing test for LDC and JSA posts; see the [SSC CHSL Typing Test](/ssc-chsl-typing-test).' },
      { q: 'Does this practice test judge mistakes like SSC?', a: 'It counts only correct characters towards your speed, as SSC judges speed on correct entries. The exam’s exact rules are in its notice, so keep your accuracy high.' },
    ],
    related: ['ssc-chsl-typing-test', 'government-typing-test', 'typing-exercises', 'five-minute-typing-test'],
    keywords: ['ssc dest', 'data entry speed test', 'ssc dest typing test', 'dest typing practice', '8000 key depressions per hour', 'ssc cgl typing test', 'data entry typing test'],
    updated: '2026-12-02',
  },
  {
    ...typing,
    slug: 'rrb-ntpc-typing-test',
    no: 96,
    preset: { lang: 'en', tab: 'test', exam: 'rrb-ntpc' },
    name: 'RRB NTPC Typing Test',
    short: 'Practise the railway typing skill test: 30 WPM English, 25 Hindi',
    title: 'RRB NTPC Typing Test Practice – 30 WPM English, 25 Hindi',
    description: 'Practise the RRB NTPC typing skill test: 10 minutes on a passage, checked against 30 WPM in English or 25 WPM in Hindi. Free and in your browser.',
    h1: 'RRB NTPC typing skill test practice',
    intro:
      'The clerk-typist posts in the railway NTPC recruitment have a typing skill test: 30 words a minute in English or 25 in Hindi, on a computer. It is qualifying, so it adds no marks, but you must pass it to be selected for those posts. The practice test on this page runs for ten minutes on a passage and tells you whether you reached the speed for your language.',
    steps: ['Choose English or Hindi; for Hindi, choose your keyboard.', 'Start the 10-minute test.', 'Type the passage at a pace you can hold to the end.', 'Read whether you reached 30 or 25 words a minute.'],
    sections: [
      {
        h2: 'The RRB NTPC typing test at a glance',
        table: {
          head: ['', 'Rule', 'Notes'],
          rows: [
            ['Posts', 'Posts with “Typist” in the name', 'Such as Junior Clerk cum Typist and Senior Clerk cum Typist'],
            ['Speed', '30 words a minute in English, 25 in Hindi', 'On a computer'],
            ['Time', '10 minutes', 'About 300 words in English, 250 in Hindi'],
            ['Result', 'Qualifying', 'You pass or fail; no marks are added'],
          ],
        },
        body: [
          'Notices also set the test conditions: whether editing tools or a spell check are available, which Hindi fonts and keyboards may be used, and how many mistakes are allowed. These have changed between recruitments, so check the notice for yours. The figures above are from recent notices.',
        ],
      },
      {
        h2: 'Practising for the railway typing test',
        list: [
          'Exam format: the test above is set to RRB NTPC: ten minutes on paragraphs, with the result checked against 30 or 25 words a minute.',
          'Few corrections: practise typing straight through, fixing only what you notice at once, as you will on the exam computer.',
          'Hindi: practise the layout your notice allows. InScript is built in here; for Remington, use your own Remington keyboard program with “My keyboard”. The [Krutidev vs Unicode](/krutidev-vs-unicode) guide explains the fonts that notices name.',
          'Stamina: work up from the [5 Minute Typing Test](/five-minute-typing-test) to the full ten minutes.',
        ],
      },
      {
        h2: 'Getting past 30 words a minute',
        body: [
          'If you are below 30 words a minute, touch typing usually closes the gap faster than anything else. Start with [Typing Practice for Beginners](/typing-practice-for-beginners) to place your fingers, then climb the [English Typing Practice](/english-typing-practice) levels: Basic is 25 words a minute and Intermediate 32, just past the railway target.',
        ],
      },
    ],
    faqs: [
      { q: 'What typing speed does RRB NTPC require?', a: '30 words a minute in English or 25 in Hindi, on a computer, for the posts that need typing.' },
      { q: 'Is the RRB NTPC typing test qualifying?', a: 'Yes. It adds no marks, but you must pass it to be selected for the typist posts.' },
      { q: 'How long is the railway typing test?', a: 'Recent notices give 10 minutes. Check the notice for your recruitment, as the details can change.' },
    ],
    related: ['ssc-chsl-typing-test', 'government-typing-test', 'hindi-typing-test', 'krutidev-vs-unicode'],
    keywords: ['rrb ntpc typing test', 'railway typing test', 'rrb typing test', 'ntpc typing skill test', 'rrb ntpc typing speed', 'railway hindi typing test'],
    updated: '2026-12-02',
  },
  {
    ...typing,
    slug: 'government-typing-test',
    no: 97,
    preset: { tab: 'test', minutes: '10', level: 'expert' },
    name: 'Government Typing Test',
    short: 'Typing tests for SSC, railway, court and state jobs compared',
    title: 'Government Typing Test Practice – SSC, Railway, Court',
    description: 'Practise for government typing tests: SSC CHSL, SSC DEST, RRB NTPC, court and state exams. Speeds, time limits, KDPH and Hindi layouts explained.',
    h1: 'Government typing test practice',
    intro:
      'Clerk, assistant and data entry posts in central and state government usually have a typing test after the written exam. The speed, the time, the language and even the keyboard differ from one exam to the next, so this page sets the common ones side by side, explains words a minute and key depressions an hour, and opens a ten-minute practice test on paragraphs, the length of the SSC and railway tests.',
    steps: ['Find your exam in the table below.', 'Choose its format in the test, or set the time yourself.', 'Practise on paragraphs in the language of your exam.', 'Check your speed against the requirement after every test.'],
    sections: [
      {
        h2: 'Typing tests compared',
        table: {
          head: ['Exam', 'Speed', 'Time'],
          rows: [
            ['SSC CHSL (LDC, JSA)', '35 WPM English, 30 WPM Hindi', '10 minutes'],
            ['SSC DEST (CHSL DEO, CGL Tax Assistant)', '8,000 key depressions an hour, English', '15 minutes'],
            ['RRB NTPC (clerk-typist posts)', '30 WPM English, 25 WPM Hindi', '10 minutes'],
            ['High Court and district court exams', 'Set in each advertisement', 'Set in each advertisement'],
            ['State recruitment exams', 'Set in each notice', 'Set in each notice'],
          ],
        },
        body: [
          'Central exam figures are from recent notices; each has its own practice page: [SSC CHSL](/ssc-chsl-typing-test), [SSC DEST](/ssc-dest-typing-test) and [RRB NTPC](/rrb-ntpc-typing-test). Court and state exams set their own speed, time, mistake allowance and keyboard, often with a Hindi layout and font named, so read the advertisement before you practise.',
        ],
      },
      {
        h2: 'Words a minute and key depressions an hour',
        body: ['Exams give speed in one of two units. Words a minute (WPM) treats five key depressions as a word; key depressions an hour (KDPH) counts every key. One converts into the other simply: KDPH = WPM × 5 × 60. Every result on this site shows both.'],
        table: {
          head: ['Words a minute', 'Key depressions an hour'],
          rows: [
            ['25', '7,500'],
            ['27', '8,100'],
            ['30', '9,000'],
            ['35', '10,500'],
            ['40', '12,000'],
            ['50', '15,000'],
          ],
        },
      },
      {
        h2: 'Hindi in government typing tests',
        body: [
          'Hindi typing tests differ in the keyboard layout and font they allow: InScript with a Unicode font such as Mangal, Remington (GAIL) typing Unicode, or Remington with the older Krutidev font. The keys are in different places in each layout, so practise the one your exam allows and you will use on the day. The [Krutidev vs Unicode](/krutidev-vs-unicode) guide explains the fonts, and the [InScript Keyboard Chart](/inscript-keyboard-chart) shows every InScript key.',
        ],
      },
      {
        h2: 'A routine for exam preparation',
        list: [
          'Every day: ten minutes of [Typing Exercises](/typing-exercises) on your weak letters, then a full-length test in your exam’s format.',
          'Once a week: a test under exam conditions, with no pausing and no stopping early.',
          'Accuracy: keep it above 95%. Most exams limit or penalise mistakes, whatever your speed.',
          'Stamina: if your speed drops in the second half of a test, add a longer test once a week.',
        ],
      },
    ],
    faqs: [
      { q: 'Which government exams have a typing test?', a: 'Among central exams: SSC CHSL (for LDC and JSA posts, and the DEST for data entry operators), the Tax Assistant posts in SSC CGL, and the clerk-typist posts in RRB NTPC. Many High Court, district court and state recruitment exams have one too.' },
      { q: 'Is 30 WPM enough for government jobs?', a: 'It meets RRB NTPC in English and SSC CHSL in Hindi, but not SSC CHSL in English, which asks for 35. Aim a few words a minute above the requirement, as exam nerves cost speed. See the [Average Typing Speed](/average-typing-speed) guide.' },
      { q: 'Which Hindi keyboard should I learn for a government exam?', a: 'The one your exam allows and you can learn well. If it accepts Unicode with InScript, that is the Indian standard; if it requires Remington with Krutidev, learn Remington. See [How to Type in Hindi](/how-to-type-in-hindi).' },
    ],
    related: ['ssc-chsl-typing-test', 'ssc-dest-typing-test', 'rrb-ntpc-typing-test', 'average-typing-speed'],
    keywords: ['government typing test', 'typing test for government jobs', 'govt typing test practice', 'court typing test', 'clerk typing test', 'typing test for exams'],
    updated: '2026-12-02',
  },

  // ---- Hindi -------------------------------------------------------------------------------------------
  {
    ...typing,
    slug: 'inscript-keyboard-chart',
    no: 98,
    preset: { lang: 'hi', tab: 'drills', input: 'inscript' },
    name: 'InScript Keyboard Chart',
    short: 'The InScript Hindi layout as a printable chart, with a PDF',
    title: 'InScript Hindi Keyboard Chart (Mangal) – Printable PDF',
    description: 'The InScript Hindi keyboard layout as a printable chart: every key with and without Shift, plus tips for vowel signs and conjuncts. Free PDF download.',
    h1: 'InScript Hindi keyboard chart for Mangal (Unicode)',
    intro:
      'InScript is the standard Hindi keyboard layout in India and the Hindi keyboard built into Windows. This chart shows the Devanagari character on every key, with and without Shift, and you can download it as a PDF to print and keep beside your keyboard. Below it: how the layout is organised, how vowel signs and conjuncts are typed, and exercises with the InScript keyboard built in, so you can practise without installing anything.',
    steps: ['Download and print the chart, or keep this page open.', 'Rest your fingers on the home row: ो े ् ि ु under the left hand, प र क त च under the right.', 'Start with the InScript home row exercise below.', 'Move on to vowel signs and conjuncts, then the Hindi typing test.'],
    sections: [
      {
        h2: 'The InScript layout',
        body: ['Each key gives one character: the lower one without Shift, the upper one with Shift. The layout follows the positions of the keys, not the letters printed on them, so it is the same on any computer.'],
        images: [{ src: '/images/typing/inscript-hindi-keyboard-layout.svg', alt: 'InScript Hindi keyboard chart: the Devanagari character on every key of a standard keyboard, with and without Shift', caption: 'InScript Hindi keyboard layout. Lower character: without Shift; upper: with Shift.', width: 960, height: 346, wide: true }],
        downloads: [{ href: '/downloads/inscript-hindi-keyboard-chart.pdf', label: 'Download the chart (PDF)', note: 'A4 landscape, 380 KB. Free to print and share.' }],
      },
      {
        h2: 'How the keys are arranged',
        body: ['Your hands rest where they do for English, and each finger types the same keys: the [Typing Finger Chart](/typing-finger-chart) shows which finger types each InScript key.'],
        list: [
          'Vowel signs, left hand: ो े ि ु on the home row (A S F G), with the halant ् between them on D, and ौ ै ा ी ू on the row above (Q W E R T). With Shift, the same keys give the full vowels: ओ ए इ उ, अ on D, and औ ऐ आ ई ऊ.',
          'Common consonants, right hand: प र क त च ट on the home row (H J K L ; \'), and ब ह ग द ज ड above them (Y U I O P [).',
          'Aspirated pairs share a key: Shift gives the aspirated letter, so क becomes ख, ग becomes घ, त becomes थ and प becomes फ.',
          'Bottom row: ं (Shift: ँ) on X, then म न व ल स; ष and । are Shift with the comma and full stop keys.',
          'Number row: Hindi numerals ० to ९, with ज्ञ त्र क्ष श्र on Shift with 5, 6, 7 and 8.',
        ],
      },
      {
        h2: 'Vowel signs, conjuncts and nukta',
        list: [
          'Consonant first: type क and then ि to get कि, even though ि is drawn before the letter.',
          'Conjuncts: a consonant, the halant (्, the D key) and the next consonant. क ् य gives क्य, स ् क gives स्क.',
          'Nukta: the ] key adds ़ to the letter before it, so ड then ] gives ड़ (सड़क) and ढ then ] gives ढ़.',
          'Anusvara and chandrabindu: ं is X and ँ is Shift + X, as in हैं and हाँ.',
        ],
        body: ['Practise each of these in the Hindi [Typing Exercises](/typing-exercises): vowel signs, conjuncts, nukta letters and the InScript home row.'],
      },
    ],
    faqs: [
      { q: 'Is InScript the Windows Hindi keyboard?', a: 'Yes. The Hindi keyboard Windows adds by default, called “Hindi Traditional”, is InScript. See [How to Type in Hindi](/how-to-type-in-hindi) to turn it on.' },
      { q: 'Is this the Mangal keyboard?', a: 'Mangal is a font, not a keyboard: it is the Unicode Hindi font of Windows. Text typed with InScript is Unicode and shows in Mangal, so this is the chart to learn when an exam or office asks for Hindi typing in Mangal font. Some exams also allow Remington (GAIL) with Mangal, which places the letters differently.' },
      { q: 'Can I print the InScript chart?', a: 'Yes. Download the PDF and print it on A4 paper in landscape. It is free to print and to share for practice.' },
      { q: 'Should I learn InScript or Remington?', a: 'InScript for Unicode Hindi at work, and for exams that allow it; Remington if your exam requires it. The [Krutidev vs Unicode](/krutidev-vs-unicode) guide explains why notices name different fonts.' },
    ],
    related: ['how-to-type-in-hindi', 'hindi-typing-practice', 'typing-exercises', 'krutidev-vs-unicode'],
    keywords: ['inscript keyboard', 'inscript keyboard chart', 'hindi keyboard chart', 'inscript hindi keyboard layout pdf', 'hindi typing keyboard chart', 'inscript layout', 'mangal font keyboard chart'],
    updated: '2026-12-14',
  },
  {
    ...typing,
    slug: 'krutidev-vs-unicode',
    no: 99,
    preset: { lang: 'hi', tab: 'test' },
    name: 'Krutidev vs Unicode',
    short: 'How Krutidev and Unicode Hindi differ, and which to learn',
    title: 'Krutidev vs Unicode Hindi – What Is the Difference?',
    description: 'Krutidev and Unicode Hindi look alike on screen but are stored very differently. What each one is, how to tell them apart, and which one to learn.',
    h1: 'Krutidev vs Unicode Hindi',
    intro:
      'Hindi typed in Krutidev and Hindi typed in Unicode can look the same on screen, yet underneath they are completely different. Krutidev is a font that draws Hindi shapes in place of English letters; Unicode stores real Hindi characters. That difference decides whether your text can be searched, emailed and read on another computer, and which keyboard to practise for an exam.',
    steps: ['Read the difference in the table below.', 'Check which one your text, or your exam notice, uses.', 'Practise on the matching keyboard layout.', 'Take the Hindi typing test, which is in Unicode.'],
    sections: [
      {
        h2: 'The difference in one table',
        table: {
          head: ['', 'Krutidev', 'Unicode'],
          rows: [
            ['What is stored', 'English letters and symbols, drawn as Hindi by the font', 'Hindi characters: क, ि, ्, and so on'],
            ['Without the font', 'A jumble of English letters and symbols', 'Still Hindi, in any Hindi font'],
            ['Search, copy and paste', 'Not read as Hindi by search engines, portals or phones', 'Works everywhere'],
            ['Keyboard', 'Remington (GAIL), the old typewriter layout', 'InScript, phonetic, or Remington that types Unicode'],
            ['Where you meet it', 'Older office files, some state and court typing tests', 'Windows, phones, websites and government portals'],
          ],
        },
      },
      {
        h2: 'How to tell which one a text is',
        list: [
          'Change the font: select the text and choose a Hindi font such as Mangal or Nirmala UI. Unicode stays Hindi; Krutidev turns into English letters.',
          'Paste it into plain text: in Notepad, a search box or a chat app, Unicode stays Hindi and Krutidev shows as English letters and symbols.',
          'Look at the font name: Kruti Dev 010 and similar names are legacy fonts; Mangal, Nirmala UI and Noto Sans Devanagari are Unicode fonts.',
        ],
      },
      {
        h2: 'Which one should you learn?',
        body: [
          'For Hindi at work, on a phone or on the web, learn Unicode: it is what Windows, Android and every website use. Krutidev matters only if an exam asks for it, as some state and court typing tests do, usually with the Remington (GAIL) layout. Read your notice. If it allows Unicode, often named as the Mangal font, you can use InScript or a Remington keyboard that types Unicode; if it requires Krutidev, learn Remington.',
          'The keys of InScript and Remington are in different places, so switching layouts close to an exam costs speed. The [InScript Keyboard Chart](/inscript-keyboard-chart) shows the InScript keys, and [How to Type in Hindi](/how-to-type-in-hindi) compares the layouts.',
        ],
      },
      {
        h2: 'Converting Krutidev text to Unicode',
        body: [
          'A converter replaces each English letter with the Hindi character it stands for and moves vowel signs such as ि to the right place. Results are mostly right but not always, so check half letters, conjuncts and ि placement afterwards. Everything typed on this site is already Unicode, so there is nothing to convert.',
        ],
      },
    ],
    faqs: [
      { q: 'Is Mangal a Unicode font?', a: 'Yes. Mangal, Nirmala UI and Noto Sans Devanagari are Unicode fonts. Kruti Dev is a legacy font, not Unicode.' },
      { q: 'Why does my Hindi text turn into English letters?', a: 'It was typed in Krutidev or a similar legacy font, and the device showing it does not have that font. Install the font, or convert the text to Unicode.' },
      { q: 'Can I practise Krutidev typing here?', a: 'No: the tests here check Unicode Hindi. Krutidev sends English letters, which are marked wrong. A Remington keyboard program that types Unicode works with “My keyboard”, and so does InScript. See the [Hindi Typing Test](/hindi-typing-test).' },
    ],
    related: ['how-to-type-in-hindi', 'inscript-keyboard-chart', 'hindi-typing-test', 'government-typing-test'],
    keywords: ['krutidev vs unicode', 'difference between krutidev and unicode', 'krutidev font', 'unicode hindi', 'mangal font', 'kruti dev unicode'],
    updated: '2026-12-02',
  },

  // ---- Speed ---------------------------------------------------------------------------------------------
  {
    ...typing,
    slug: 'typing-exercises',
    no: 100,
    preset: { tab: 'drills' },
    name: 'Typing Exercises',
    short: 'Exercises for each keyboard row, numbers, Hindi and your weak letters',
    title: 'Typing Exercises – Home Row, Numbers & Weak Letters',
    description: 'Typing exercises on one group of keys at a time: the home, top and bottom rows, numbers, punctuation, Hindi vowel signs and conjuncts, and your weak letters.',
    h1: 'Typing exercises',
    intro:
      'Short exercises that work on one group of keys at a time, in English and in Hindi. Start with the home row, add the rows above and below, then the numbers and punctuation that slow most typists down. As you practise anywhere on this page, the letters you miss are counted, and a personal exercise is built from words that contain them.',
    steps: ['Choose English or Hindi.', 'Pick an exercise, starting with the home row if you are new.', 'Type the words to the end; the exercise stops by itself.', 'After a few tests, practise your weak letters.'],
    sections: [
      {
        h2: 'The exercises',
        table: {
          head: ['Exercise', 'Keys', 'Good for'],
          rows: [
            ['Home row', 'A S D F G H J K L', 'Beginners: the keys under your fingers'],
            ['Top row', 'Q W E R T Y U I O P', 'Reaching up without looking'],
            ['Bottom row', 'Z X C V B N M', 'The longest reaches'],
            ['Numbers', '0 to 9 with . , % / : -', 'Amounts, dates and data entry'],
            ['Capitals and punctuation', 'Shift, commas, quotes, ? ! ( )', 'Office text and exam passages'],
            ['Vowel signs (Hindi)', 'ा ि ी ु ू े ै ो ौ', 'The commonest Hindi mistakes'],
            ['Conjuncts (Hindi)', 'Consonant, ् and consonant', 'क्या, प्रश्न, स्कूल'],
            ['ड़, ढ़, ं and ँ (Hindi)', 'Nukta, anusvara and chandrabindu', 'सड़क, नहीं, हाँ'],
            ['InScript home row (Hindi)', 'ो े ् ि ु and प र क त च ट', 'Learning the InScript layout'],
          ],
        },
      },
      {
        h2: 'Your weak letters',
        body: [
          'Every test, level and exercise on this page counts, letter by letter, how often you typed each one and how often you got it wrong, mistakes you corrected included. A letter with at least five tries, two mistakes and a miss rate of 3% or more is a weak letter. The Exercises tab lists them with their miss rate and builds an exercise from words that contain them, worst first. The counts stay in this browser and are deleted with “Reset my progress”.',
        ],
      },
      {
        h2: 'How to get the most from exercises',
        list: [
          'Before a test: two or three exercises warm your fingers up.',
          'Exact, not fast: in an exercise, aim for 98% accuracy; speed comes later.',
          'One group at a time: stay on an exercise until you finish it with few mistakes, then move on.',
          'Back to real text: then test yourself on paragraphs in the [Typing Test](/typing-test) to see the gain.',
        ],
        body: ['New to typing? Read [Typing Practice for Beginners](/typing-practice-for-beginners) first, and see the [Typing Finger Chart](/typing-finger-chart) for where your hands go; the keyboard under each exercise shows which finger types the next key. For Hindi, the [InScript Keyboard Chart](/inscript-keyboard-chart) shows where every key is.'],
      },
    ],
    faqs: [
      { q: 'How are my weak letters found?', a: 'From all your practice saved in this browser: each letter’s tries and mistakes, corrected or not. Letters missed often enough to matter are listed, worst first, with an exercise made from words containing them.' },
      { q: 'Are there Hindi typing exercises?', a: 'Yes: vowel signs, conjuncts, nukta letters with anusvara and chandrabindu, and the InScript home row. Switch the language to हिंदी.' },
      { q: 'Can I reset my weak letters?', a: 'Yes. “Reset my progress” under My progress deletes them, with the rest of your saved practice.' },
    ],
    related: ['typing-practice-for-beginners', 'how-to-increase-typing-speed', 'inscript-keyboard-chart', 'english-typing-practice'],
    keywords: ['typing exercises', 'typing drills', 'home row typing practice', 'number typing practice', 'hindi typing exercise', 'typing practice weak keys'],
    updated: '2026-12-08',
  },
  {
    ...typing,
    slug: 'typing-finger-chart',
    no: 102,
    preset: { tab: 'drills' },
    name: 'Typing Finger Chart',
    short: 'Where to put your hands, and which finger types each key, in English and Hindi',
    title: 'Typing Finger Chart – Hand Position for English & Hindi',
    description: 'Where to put your hands for touch typing and which finger presses each key: finger charts for English and Hindi (InScript), and a printable PDF.',
    h1: 'Typing finger chart: where to put your hands',
    intro:
      'Fast typists do not hunt for keys. Each finger rests on its own key in the middle row and reaches only the keys around it, so the hands hardly move and the eyes stay on the screen. These charts show where your hands go and which finger types each key, for English and for Hindi. Hindi InScript uses the same keys, so the hand position is the same in both languages: learn it once. The exercises just below have a keyboard that lights up the finger for every key.',
    steps: [
      'Put your index fingers on F and J: feel for the small bumps.',
      'Rest the other fingers beside them, A S D on the left and K L ; on the right, with your thumbs on the space bar.',
      'Type each key with the finger of its colour, then bring that finger back to the home row.',
      'Practise with the exercises on this page, eyes on the screen and not on your hands.',
    ],
    sections: [
      {
        h2: 'Hand position for English typing',
        body: [
          'Rest your left fingertips on A S D F and your right on J K L ;, with both thumbs lightly on the space bar. These eight keys are the home row. The small bumps on F and J let your index fingers find it without looking down. From there, each finger types the keys of its colour: a slanting column above and below its home key, two columns for each index finger.',
        ],
        images: [{ src: '/images/typing/typing-finger-chart-english.svg', alt: 'Typing finger chart for English: two hands resting on the home row of a QWERTY keyboard, fingertips on A S D F and J K L ;, thumbs on the space bar, every key coloured by the finger that types it', caption: 'English (QWERTY): each key is in the colour of the finger that types it.', width: 960, height: 561, wide: true }],
      },
      {
        h2: 'Hand position for Hindi typing (InScript)',
        body: [
          'InScript, the Hindi keyboard built into Windows, uses the same keys as English, so your hands rest in the same place and each finger types the same keys. Only the letters change: the home row is ो े ् ि under the left hand and र क त च under the right. Vowel signs are on the left and most consonants on the right, so a syllable usually takes both hands: the consonant with the right, its vowel sign with the left.',
          'Remington (GAIL) and other Hindi layouts put different letters on the keys, but the hand position and each finger’s keys stay the same. For every InScript key with and without Shift, see the [InScript Keyboard Chart](/inscript-keyboard-chart).',
        ],
        images: [{ src: '/images/typing/typing-finger-chart-hindi.svg', alt: 'Typing finger chart for Hindi InScript: two hands resting on the home row, left fingertips on ो े ् ि (A S D F), right on र क त च (J K L ;), every key coloured by the finger that types it', caption: 'Hindi (InScript): the same fingers as English. Large letter: without Shift; small, top right: with Shift.', width: 960, height: 561, wide: true }],
        downloads: [{ href: '/downloads/typing-finger-chart.pdf', label: 'Download both charts (PDF)', note: 'Two A4 landscape pages, English and Hindi, 530 KB. Free to print and share.' }],
      },
      {
        h2: 'Which finger presses which key',
        table: {
          head: ['Finger', 'English keys', 'Hindi (InScript) keys'],
          rows: [
            ['Left little', '` 1 Q A Z, and Tab, Caps Lock, left Shift', 'ॊ १ ौ ो ॆ'],
            ['Left ring', '2 W S X', '२ ै े ं'],
            ['Left middle', '3 E D C', '३ ा ् म'],
            ['Left index', '4 5 R T F G V B', '४ ५ ी ू ि ु न व'],
            ['Right index', '6 7 Y U H J N M', '६ ७ ब ह प र ल स'],
            ['Right middle', '8 I K ,', '८ ग क ,'],
            ['Right ring', '9 O L .', '९ द त .'],
            ['Right little', '0 - = P [ ] \\ ; \' /, and Enter, Backspace, right Shift', '० - ृ ज ड ़ ॉ च ट य'],
            ['Thumbs', 'Space bar', 'Space bar'],
          ],
        },
        body: [
          'With Shift, a key is typed by the same finger while the little finger of the other hand holds Shift: a capital A, or ओ in Hindi, is the left little finger with the right Shift. Here 6 belongs to the right index finger; some courses give it to the left one, and either works if you always use the same.',
        ],
      },
      {
        h2: 'Posture: the rest of the hand position',
        list: [
          'Wrists: straight and relaxed, just above the keyboard while you type. Resting them on the desk edge makes your fingers stretch for the top row.',
          'Fingers: curved, touching the keys with the pads of the fingertips.',
          'Elbows: close to your sides and bent at about a right angle, shoulders relaxed.',
          'Screen: at eye level and about an arm’s length away, so you look at it and not down at the keys.',
          'Touch: press lightly. A quick, soft tap is faster and less tiring than a hard press.',
        ],
      },
      {
        h2: 'Mistakes that cost speed',
        list: [
          'Looking down: every glance breaks your rhythm. Glance at the chart or the on-screen keyboard instead, and find home by the bumps on F and J.',
          'The wrong finger: typing B with the right hand, or one finger for a whole row. It feels quicker today and caps your speed later.',
          'Not going home: a finger that wanders hits the wrong key next time. Return to the home row after every key.',
          'Shift with the same hand: hold Shift with the little finger of the other hand.',
          'Hindi: changing layouts. InScript and Remington put the letters in different places, so choose one and stay with it.',
        ],
      },
      {
        h2: 'Practise with the finger guide',
        body: [
          'The exercises at the top of this page have the same keyboard built in: each key in its finger’s colour, with two hands under it that light up the finger for the next key, and the little finger that holds Shift. It works in English, and in Hindi with the built-in InScript keyboard. Start with the home row, then add the rows above and below in the [Typing Exercises](/typing-exercises). Turn the keyboard off once your fingers know the way, and for tests.',
        ],
      },
    ],
    faqs: [
      { q: 'Which finger types which key?', a: 'Each finger types a slanting column of keys above and below its home key: the little fingers the outer keys, the ring and middle fingers one column each, and the index fingers two columns each, R T F G V B on the left and Y U H J N M on the right. The table on this page lists every key.' },
      { q: 'Is the finger position the same for Hindi typing?', a: 'Yes. InScript, Remington and other Hindi layouts use the same keyboard, so your hands rest on the same keys and each finger types the same keys; only the letters differ. On InScript the home row is ो े ् ि and र क त च.' },
      { q: 'Which thumb presses the space bar?', a: 'Either. Many typists always use the same thumb; others use the thumb of the hand that did not type the last letter. Both work. Keep the other thumb resting lightly on the bar.' },
      { q: 'Why do F and J have bumps?', a: 'So your index fingers can find the home row without looking. When you feel both bumps, every other finger is in the right place too.' },
      { q: 'Can I print the finger chart?', a: 'Yes. Download the PDF: page one is English, page two Hindi InScript, both A4 landscape. It is free to print and to share for practice.' },
    ],
    related: ['typing-practice-for-beginners', 'typing-exercises', 'inscript-keyboard-chart', 'how-to-increase-typing-speed'],
    keywords: ['typing finger chart', 'typing finger placement', 'finger position for typing', 'hand position for typing', 'home row keys', 'hindi typing finger chart', 'inscript finger chart', 'touch typing finger chart'],
    updated: '2026-12-08',
  },
  {
    ...typing,
    slug: 'average-typing-speed',
    no: 101,
    preset: { tab: 'test', minutes: '1' },
    name: 'Average Typing Speed',
    short: 'Typical typing speeds by skill level, job and exam',
    title: 'Average Typing Speed – WPM by Skill Level, Job & Exam',
    description: 'What is the average typing speed? Typical words a minute by skill level and job, the speeds exams ask for, Hindi speeds, and how to measure your own.',
    h1: 'Average typing speed',
    intro:
      'In one of the largest studies of typing, 168,000 volunteers who took an online typing test averaged about 52 words a minute. People who choose to take a typing test probably type faster than most, so treat that as an upper average: around 40 words a minute is the usual rule of thumb for everyday computer users. This page sets out typical speeds by skill level and by job, the speeds typing exams ask for, and what to aim for.',
    steps: ['Take a one-minute test to find your speed.', 'Compare it with the tables below.', 'Average three tests for a figure you can trust.', 'Set a target for the job or exam you want.'],
    sections: [
      {
        h2: 'Typing speed by skill level',
        table: {
          head: ['Level', 'Net speed', 'What it looks like'],
          rows: [
            ['Hunt and peck', '10 to 25 WPM', 'Looks at the keys and uses a few fingers'],
            ['Everyday user', '30 to 45 WPM', 'Types daily, partly by touch'],
            ['Good touch typist', '50 to 70 WPM', 'Eyes on the screen, all ten fingers'],
            ['Fast', '70 to 100 WPM', 'Professional typists and keen practisers'],
            ['Exceptional', 'Over 100 WPM', 'Rare: the fastest in that study reached about 120'],
          ],
        },
        body: ['These ranges are rough guides, not measured averages. The same person types single words far faster than paragraphs with capitals and punctuation, so compare speeds measured on the same kind of text.'],
      },
      {
        h2: 'Typing speed by job',
        table: {
          head: ['Work', 'Speed usually needed', 'Notes'],
          rows: [
            ['Government clerk (SSC CHSL LDC and JSA)', '35 WPM English, 30 Hindi', 'Set in the exam notice'],
            ['Railway clerk-typist (RRB NTPC)', '30 WPM English, 25 Hindi', 'Set in the exam notice'],
            ['Data entry operator (SSC DEST)', '8,000 key depressions an hour', 'About 27 WPM, typed accurately'],
            ['Office and accounts work', '35 to 50 WPM', 'Rough guide: emails, letters and entries'],
            ['Transcription and writing', '50 to 70 WPM', 'Rough guide: long, continuous typing'],
          ],
        },
        body: ['Exam figures are from recent notices; see the [Government Typing Test](/government-typing-test) page for each exam. The other rows are rough guides for comparison, not requirements.'],
      },
      {
        h2: 'Hindi typing speeds',
        body: [
          'Hindi takes more key presses than English for the same text, for vowel signs, halants and conjuncts, so Hindi speeds are lower. Exams allow for this: SSC CHSL asks for 30 words a minute in Hindi against 35 in English, and RRB NTPC for 25 against 30. A Hindi typist at 25 to 30 words a minute is at the level these government tests ask for.',
        ],
      },
      {
        h2: 'Find and raise your own speed',
        list: [
          'Quick check: the [1 Minute Typing Test](/one-minute-typing-test).',
          'A figure you can trust: three tests averaged, or the [Typing Speed Test](/typing-speed-test) on paragraphs.',
          'Exam readiness: a full-length test in your exam’s format, such as the [SSC CHSL Typing Test](/ssc-chsl-typing-test).',
          'Getting faster: [How to Increase Typing Speed](/how-to-increase-typing-speed) and the [Typing Exercises](/typing-exercises).',
        ],
      },
    ],
    faqs: [
      { q: 'What is the average typing speed?', a: 'Around 40 words a minute is the usual rule of thumb for everyday computer users. Volunteers in a large 2018 online study averaged about 52, but people who take typing tests tend to type faster than average.' },
      { q: 'Is 40 WPM a good typing speed?', a: 'Yes, for everyday and office work. It also clears the SSC CHSL requirement of 35 words a minute in English, with a margin.' },
      { q: 'How is typing speed measured?', a: 'In words a minute, where a word is five characters, spaces included. Net WPM counts only correct characters. Some exams use key depressions an hour instead, which is words a minute × 300.' },
    ],
    related: ['typing-speed-test', 'how-to-increase-typing-speed', 'government-typing-test', 'one-minute-typing-test'],
    keywords: ['average typing speed', 'average wpm', 'good typing speed', 'typing speed by job', 'typing speed chart', 'what is a good typing speed'],
    updated: '2026-12-02',
  },
];
