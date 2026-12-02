/**
 * English practice texts, written for Toolyverse. Plain ASCII only (straight quotes, hyphens), so
 * every character is on a standard keyboard. Loaded only when English practice starts.
 */

/** Short, common words: no capitals, no punctuation. */
export const EASY = `a an as at be by do go he if in is it me my no of on or so to up us we
add age all and any are art ask bag bed big box boy bus but can car cat cup cut day did dog dry
eat egg end eye far few fit fly for fun get got gun had has hat her him his hot how ice ink job
joy key kid let lid lip log lot low man map may men mix mud net new not now nut odd off oil old
one our out own pan pay pen pet pin pot put ran red rid row run sad saw say sea see set she sit
six sky son sun tea ten the tie tin top toy try two use van war was way web wet who why win yes
yet you zip also back bank bell best bill blue boat book call card care cash city cold come cook
desk door down easy fact fair farm fast file fine fish form free full game gift girl give glad
gold good hand hard help here hill home hope idea jump just keep kind land last left life like
line list long look love make many meet milk mind more name near need next nice note open page
park part pass plan play rain read rest rice ride road room safe sale salt same save seat send
ship shop show sign sing size slow snow soft soon star stay step stop sure take talk team tell
test time tree true turn unit wait walk want warm wash wave week well west wind wise word work
year`;

/** Common words of every length, still lower-case. */
export const COMMON = `about above across action after again against almost along always amount
answer around before begin behind believe below better between both bring build business
change child clear close company complete consider could country course create current customer
decide degree describe detail develop different direction during early either enough every
example family father feeling figure finish follow friend future general government group happen
health history important include increase indeed information inside instead interest itself
language large later learn letter little local market matter member message middle minute moment
money month morning mother movement nation natural nothing number office often order other
outside paper parent people perhaps person picture place point police position possible power
practice prepare present price private problem process produce program provide public question
quickly rather really reason receive record remember report result return right school second
section service several should simple since single social society something special spend start
state still story strong student study subject success suddenly summer support system teacher
thank their there these think those though thought through today together toward travel trouble
under until usually value various village water whether which while whole within without wonder
world would write young`;

/** Words people most often spell wrong. */
export const MISSPELLED = `accommodate achieve acknowledge acquire address apparent argument
believe business calendar category colleague committee conscience conscious convenient definitely
describe desperate disappoint embarrass environment exaggerate existence foreign government grateful
guarantee harass immediately independent knowledge liaison library maintenance millennium
necessary noticeable occasion occurred occurrence parliament persistent possession preferred
privilege pronunciation publicly questionnaire receipt receive recommend referred relevant
restaurant rhythm schedule separate successful supersede surprise threshold tomorrow truly until
vacuum weird`;

/** Keyword categories for keyword practice. */
export const KEYWORDS: Record<string, string[]> = {
  'General English': `able bright careful daily early friendly gentle honest important journey kindness
learning morning natural ordinary patience quality regular simple thoughtful useful valuable welcome
wonderful yesterday`.split(/\s+/),
  Business: `business management strategy customer client contract proposal meeting deadline target
revenue profit growth market brand sales service quality supplier partner agreement negotiation
leadership employee operations logistics inventory procurement`.split(/\s+/),
  Accounting: `accounting reconciliation invoice payment outstanding transaction ledger journal voucher
debit credit balance receivable payable depreciation accrual audit statement trial provision
expense revenue capital liability asset`.split(/\s+/),
  Finance: `finance investment interest dividend equity portfolio liquidity budget forecast loan
mortgage insurance premium inflation valuation cashflow return risk capital savings deposit
withdrawal treasury`.split(/\s+/),
  Technology: `technology development software hardware network server cloud database security
password browser application device digital internet storage backup update download upload
platform system mobile automation`.split(/\s+/),
  Programming: `function variable array object string integer boolean loop condition class method
module package compile debug deploy repository commit branch merge request response query
syntax algorithm`.split(/\s+/),
  Education: `education student teacher classroom lesson syllabus examination assignment homework
project library knowledge learning reading writing grammar vocabulary science mathematics history
geography practice revision certificate`.split(/\s+/),
};

/** Everyday sentences: capitals and full stops. */
export const DAILY = [
  'The train to the city leaves at eight in the morning.',
  'Please switch off the lights when you leave the room.',
  'My brother is learning to cook rice and dal at home.',
  'We bought fresh vegetables from the market this evening.',
  'The children played cricket in the park after school.',
  'She reads the newspaper with a cup of tea every day.',
  'It started to rain just as we reached the bus stop.',
  'Keep your phone charged before you go on a long trip.',
  'The shop near our house opens early on Sunday.',
  'He walks for half an hour after dinner to stay fit.',
  'Our neighbours invited us to their daughter\'s wedding.',
  'Water the plants in the morning before the sun is high.',
  'I will call you once I reach the office.',
  'The library has a quiet room where students can study.',
  'Turn left at the temple and the post office is on the right.',
  'My grandmother tells the best stories at bedtime.',
  'The doctor said I should drink more water every day.',
  'We waited for the bus for almost twenty minutes.',
  'Please write your name clearly at the top of the page.',
  'The festival lights made the whole street look bright.',
  'He forgot his umbrella and came home wet.',
  'The teacher asked us to read two chapters by Friday.',
  'Our team won the match by three runs in the last over.',
  'Fold the clothes neatly and put them in the cupboard.',
  'The new road has made the journey much shorter.',
  'She learned to ride a bicycle in one week.',
  'Do not leave your bag on the seat in a crowded train.',
  'The milk is in the fridge on the top shelf.',
  'We planted a mango tree in the garden last year.',
  'Remember to lock the door when you go out.',
];

/** Office and email sentences: longer, with commas and some numbers. */
export const EMAIL = [
  'Thank you for your email, and sorry for the delay in replying.',
  'Please find the revised quotation attached for your review.',
  'Could you confirm the delivery date by Friday, if possible?',
  'I would like to schedule a short call to discuss the proposal.',
  'As discussed in yesterday\'s meeting, the deadline is 15 March.',
  'Kindly share the signed agreement at your earliest convenience.',
  'The invoice for last month has been sent to your accounts team.',
  'We have received your payment of Rs. 25,000, thank you.',
  'Let me know if you need any further information from our side.',
  'I am writing to follow up on the order we placed last week.',
  'Please update the address in your records to our new office.',
  'Our office will remain closed on Monday for the festival holiday.',
  'I have copied my manager so that she is aware of the issue.',
  'The meeting has been moved to 3 pm on Thursday in Room 2.',
  'We appreciate your patience while we resolve this problem.',
  'Could you send the report in Excel format instead of PDF?',
  'The training session will begin at 10 am sharp, so please be on time.',
  'Attached are the minutes of the meeting held on 4 June.',
  'Please review the draft and share your comments by Wednesday.',
  'We are pleased to confirm your appointment as team leader.',
  'The outstanding balance of Rs. 8,450 is due by the end of the month.',
  'Kindly ignore this message if the payment has already been made.',
  'I will be out of the office until Tuesday, with limited access to email.',
  'Thank you for choosing us; we look forward to working with you.',
  'Please treat this information as confidential.',
];

/** Business, accounting and finance sentences for the advanced level. */
export const BUSINESS = [
  'The accounts team completed the bank reconciliation for April on time.',
  'Every invoice must show the GSTIN, the HSN code and the tax amount.',
  'Our quarterly revenue grew by 12 percent compared with last year.',
  'The auditor asked for supporting vouchers for all large expenses.',
  'Outstanding receivables above 90 days need a follow-up call this week.',
  'Depreciation is charged on the written down value of the machinery.',
  'The budget for the marketing campaign has been approved by the board.',
  'Customer complaints fell sharply after we improved our delivery process.',
  'Please match each payment in the bank statement with its invoice.',
  'The supplier offered a 2 percent discount for payment within 10 days.',
  'Cash flow improved once we shortened the credit period for customers.',
  'The new software keeps inventory records up to date across all branches.',
  'All travel claims must be submitted with bills within 30 days.',
  'The trial balance did not agree, so we checked every ledger again.',
  'A strong brand helps a small business win the trust of new customers.',
  'The loan will be repaid in 36 equal monthly instalments.',
  'Interest on the fixed deposit is credited at the end of every quarter.',
  'We need three quotations before we can place the purchase order.',
  'The project manager shared a revised timeline with the client.',
  'Sales targets for the next quarter will be discussed on Monday.',
];

/** Paragraphs for the expert level. */
export const PARAGRAPHS = [
  'Typing well is less about speed and more about rhythm. When you keep your fingers on the home row and let each finger reach only the keys it is meant to press, your hands stop searching for letters. At first this feels slower than the way you used to type. After a week or two of steady practice, the movements become automatic, and the speed arrives on its own without you having to chase it.',
  'Small shops in India have changed the way they take payments. A few years ago, most customers paid in cash and the owner kept a notebook of who owed what. Today a printed QR code on the counter lets people pay from their phones in seconds. The money reaches the bank account directly, and every payment leaves a record, which makes the monthly accounts far easier to keep.',
  'The monsoon brings relief after the long summer, but it also brings work. Farmers watch the sky closely, because the timing of the first rains decides when they can sow. In the cities, people check the weather before leaving home and carry umbrellas everywhere. Roads that were dusty a week ago turn green at the edges, and the air finally feels cool in the evenings.',
  'Learning to use a computer is easier when you practise a little every day. Begin with simple tasks such as creating a folder, saving a file and finding it again. Then learn to write a short letter, attach it to an email and send it. Each small task you master gives you the confidence to try the next one, and before long the machine feels like a helpful tool rather than a puzzle.',
  'Good customer service begins with listening. When a customer calls with a problem, they first want to know that someone understands it. Repeat the problem back in your own words, tell them what you will do next and give them a time by which they will hear from you. Keeping that promise, even when the news is not good, builds more trust than any advertisement.',
  'Saving money is a habit, not a single decision. Many people find it easier to save if the money is moved to a separate account on the day the salary arrives, before there is a chance to spend it. Even a small amount saved every month grows steadily over the years. It also gives you a cushion for an emergency, so that one unexpected bill does not upset all your plans.',
  'A library is one of the few places where you can spend a whole afternoon without spending any money. The shelves hold stories, history, science and poetry, and the reading room offers quiet that is hard to find at home. Many libraries now lend e-books as well, and some run free classes for children. A library card may be the most useful card in your wallet.',
  'Teamwork works best when everyone knows what the team is trying to achieve. A clear goal helps people decide what to do on their own, without waiting to be told. Short, regular meetings keep the work moving, and an honest word about a problem early on saves a great deal of trouble later. Above all, a good team shares the credit when things go well.',
  'Healthy routines are built from small choices. Going to bed at the same time every night, drinking enough water and taking a short walk after meals do not seem like much on their own. Together, they make a real difference to how we feel and how well we work. The trick is to start with one change, keep it going for a month and only then add the next.',
  'Railway stations are among the busiest places in the country. Long before sunrise, the platforms fill with travellers, porters, tea sellers and families waving goodbye. Announcements echo from the speakers in several languages, and trains arrive from cities hundreds of kilometres away. For many people, a long train journey is still the best way to see how large and varied the country really is.',
];

/** Long professional passages for the professional level. */
export const PROFESSIONAL = [
  'A bank reconciliation compares the balance in the cash book with the balance shown in the bank statement for the same date. The two rarely agree at first, because some cheques issued have not yet been presented, some deposits are still in transit and the bank may have charged fees or credited interest that the business has not recorded. Each difference is listed and explained, the cash book is corrected for items such as bank charges, and the adjusted balances must then match exactly. Doing this every month catches errors and fraud while they are still easy to trace.',
  'Managing a project well depends on breaking a large goal into tasks that can be planned, assigned and checked. Each task needs an owner, an estimate of the time it will take and a clear description of what counts as finished. The project manager keeps a timeline, watches for tasks that depend on one another and raises risks early, before they become delays. Regular updates to the client, even when progress is slow, keep expectations realistic and prevent unpleasant surprises at the end.',
  'Data security is the responsibility of everyone in an organisation, not only the technology team. Most breaches begin with a simple mistake: a weak password, a laptop left unlocked or a link clicked in a convincing email. Strong, unique passwords stored in a password manager, two-step verification on important accounts and regular software updates prevent the majority of attacks. Employees should also know whom to inform immediately if they suspect that something has gone wrong.',
  'An internal audit gives management an independent view of whether controls are working as intended. The auditor selects a sample of transactions, traces each one from the original document through the accounting records and checks that it was approved by the right person. Findings are discussed with the department concerned before the report is finalised. A good audit report does not simply list mistakes; it explains the risk behind each finding and recommends a practical way to fix it.',
  'Clear writing saves time for both the writer and the reader. A business email should state its purpose in the first sentence, give the necessary details in short paragraphs and end with a specific request, such as a decision or a date. Long messages are easier to read when they use headings or numbered points. Before pressing send, it is worth reading the message once from the point of view of the person who will receive it.',
  'Working capital is the money a business needs to run its daily operations: buying stock, paying salaries and meeting other short term expenses while it waits to be paid by customers. It is measured as current assets minus current liabilities. A business can be profitable on paper and still run out of cash if customers pay late or too much money is tied up in inventory. Careful control of credit periods and stock levels keeps working capital healthy.',
];

/** Drills, one part of the keyboard at a time. */
export const DRILLS = [
  {
    id: 'home',
    name: 'Home row',
    what: 'A S D F G H J K L and ; only: where your fingers rest',
    words: 'a as ad add all ask dad fad fall gas glad had hall has lad lag lass sad salad flask flag dash gash half shall lash slag flash glass alas jag hash sag gall flak ash'.split(' '),
  },
  {
    id: 'top',
    name: 'Top row',
    what: 'Q W E R T Y U I O P: the letters above the home row',
    words: 'we were wet wit pet pit top tip toy try type tree true pure pour power tower pretty quiet quit quote write wire your youth route report repeat poetry territory typewriter property puppet require equity rope ripe tire'.split(' '),
  },
  {
    id: 'bottom',
    name: 'Bottom row',
    what: 'Z X C V B N M with the home row',
    words: 'can cab van man mad bad ban band bank hand land sand calm balm black slack snack smack cash clash flash max fax lax jazz zag bass mass scan clan cabs vans banks'.split(' '),
  },
  {
    id: 'numbers',
    name: 'Numbers',
    what: 'Figures, amounts, dates and times',
    words: '10 25 100 2026 15.5 1,250 3,999 Rs. 450 07:30 9876 2.5% 12/08 64 128 512 1024 40-50 2nd 3rd 18% 5,00,000'.split(' '),
  },
  {
    id: 'punctuation',
    name: 'Capitals and punctuation',
    what: 'Capital letters, commas, quotes and other marks',
    words: ['Yes,', 'No.', 'Hello!', 'Why?', 'Mr.', 'Mrs.', 'Dr.', 'e.g.', 'i.e.', '(note)', '"quote"', "it's", "don't", 'Rs. 500;', 'A-1', 'co-op', 'Delhi,', 'India.', 'GST:', 'Q&A', 'Monday,', 'Thank you.'],
  },
];
