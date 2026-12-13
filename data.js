// ---------- 10-DAY PLAN (mapped to your PDF lectures) ----------
const gregmatVocab = require('./gregmat-vocab.json');

const plan = [
  { day: 1, title: 'Foundations', minutes: 90, materials: ['Math Lecture 1 – Algebra basics, primes, averages, ratios', 'English Lecture 1 – Determiners, nouns, pronouns'] },
  { day: 2, title: 'Inequalities & Agreement', minutes: 90, materials: ['Math Lecture 2 – Inequalities, exponents, LCM/HCF, fractions, %', 'English Lecture 2 – Adjectives, adverbs, so/such, subject-verb agreement'] },
  { day: 3, title: 'Arithmetic + Data Sufficiency', minutes: 90, materials: ['Math Lecture 3 – Ratio, ages, interest, work problems', 'Analytical 3 – Data Sufficiency + Math tricks/IQ'] },
  { day: 4, title: 'Speed, Sets & Tenses', minutes: 90, materials: ['Math Lecture 4 – Speed/boats/trains, mixtures, permutation, probability', 'English Lecture 3 – Tenses, gerund & infinitive'] },
  { day: 5, title: 'Critical Reasoning', minutes: 90, materials: ['Analytical 2 – Critical Reasoning (assumption, weaken, flaw…)', 'English Lecture 4 – Comparison, parallel structure'] },
  { day: 6, title: 'Geometry I', minutes: 90, materials: ['Math Lecture 5 – Angles, triangles, quadrilaterals, circles', 'English Lecture 5 – Participles, causatives, subjunctive, adverbials'] },
  { day: 7, title: 'Geometry II + Puzzles', minutes: 100, materials: ['Math Lecture 6 – Polygons, solids, coordinate geometry, clock', 'Analytical 1 – Puzzles (diagram method)'] },
  { day: 8, title: 'Verbs + Reasoning Homework', minutes: 90, materials: ['English Lecture 6 – Problem verbs, subjunctive, participial modifiers', 'Critical Reasoning take-home (p.14-16)', 'Data Sufficiency take-home'] },
  { day: 9, title: 'Modals, IQ & Puzzle Homework', minutes: 90, materials: ['English Lecture 7 – Modals, conditionals, as if, wish', 'Puzzle take-home (interview & ranking sets)', 'Math tricks & IQ revision'] },
  { day: 10, title: 'Full Mock Test', minutes: 60, materials: ['20 mixed random questions from every section – timed', 'Re-do all questions you got wrong', 'Revise weakest section from your dashboard'] },
];

// ---------- QUESTIONS ----------
const DS = ['Statement (1) alone is sufficient', 'Statement (2) alone is sufficient', 'Both together are sufficient, neither alone', 'Each statement alone is sufficient', 'Both together are NOT sufficient'];
const q = (day, section, topic, text, options, answer, explain) => ({ day, section, topic, text, options, answer, explain });
const M = 'math', E = 'english', A = 'analytical';
const questions = [
  // MATH
  q(1, M, 'Primes', 'How many prime numbers are there between 1 and 100?', ['20', '23', '25', '26', '27'], 2, 'There are 25 primes below 100.'),
  q(1, M, 'Signs', '(-1)×(-2)×(-3)×(-4)×(-5) = ?', ['120', '-120', '0', '15', '-15'], 1, 'An odd number of negatives gives a negative product: -120.'),
  q(2, M, 'Inequalities', 'What is the sum of all integers x such that -35 < x < 37?', ['-36', '71', '36', '1260', 'None of these'], 1, 'Integers -34 to 36. -34..34 cancel, leaving 35 + 36 = 71.'),
  q(2, M, 'Operators', 'For all numbers, x # y = xy + x. What is 5 # 4?', ['9', '24', '25', '36', '41'], 2, '5×4 + 5 = 25.'),
  q(2, M, 'Operators', 'For all numbers, x * y = xy + y. If 3*2 = 7*k, then k = ?', ['1', '2', '3', '4', '5'], 0, '3*2 = 6+2 = 8. 7*k = 7k + k = 8k = 8, so k = 1.'),
  q(2, M, 'LCM/HCF', 'Least number which leaves remainders 1, 2, 3 when divided by 3, 4, 5 respectively?', ['59', '58', '116', '118', '67'], 1, 'Each divisor minus remainder = 2, so N + 2 is a multiple of LCM 60. N = 58.'),
  q(2, M, 'LCM/HCF', '18 apples, 27 mangoes, 54 bananas are divided equally among the same number of children with none left. Max number of children?', ['3', '6', '9', '18', 'None of these'], 2, 'HCF(18, 27, 54) = 9.'),
  q(3, M, 'Ratio', 'A jar has 20 marbles (black and white). All could be the black:white ratio EXCEPT:', ['9:1', '7:3', '1:1', '1:4', '1:10'], 4, 'Ratio parts must sum to a divisor of 20. 1:10 sums to 11, which does not divide 20.'),
  q(3, M, 'Simple interest', 'In how many years will Tk 1800 become Tk 2250 at 5% simple interest p.a.?', ['3', '4', '5', '6', 'None'], 2, 'Interest 450 = 1800 × 0.05 × t = 90t, so t = 5.'),
  q(3, M, 'Compound interest', 'Tk 100 for two years at 5% compounded annually becomes:', ['100.00', '105.00', '105.25', '110.00', '110.25'], 4, '100 × 1.05² = 110.25.'),
  q(4, M, 'Speed', 'Nafis runs 10 mph, Shuvro 8 mph, in opposite directions from the same point. Distance apart after 10 minutes?', ['1 mile', '2 miles', '3 miles', '4 miles', '5 miles'], 2, 'Relative speed 18 mph × 1/6 h = 3 miles.'),
  q(4, M, 'Speed', 'A man walks 15 blocks at 2 mph. 20 blocks = 1 mile. Time taken?', ['12.5 min', '15 min', '22.5 min', '37.5 min', '45 min'], 2, '15 blocks = 0.75 mile; 0.75/2 h = 22.5 min.'),
  q(4, M, 'Trains', 'A 100 m train at 48 km/h completely crosses a bridge in 30 seconds. Bridge length?', ['100 m', '150 m', '200 m', '300 m', '500 m'], 3, '48 km/h = 13.33 m/s × 30 = 400 m total; bridge = 400 − 100 = 300 m.'),
  q(6, M, 'Angles', 'How many degrees are in an angle equal to its own complement?', ['90', '45', '60', '180', '30'], 1, 'x + x = 90, so x = 45.'),
  q(6, M, 'Triangles', 'In triangle PQR, PR = 7.0 and PQ = 4.5. Which CANNOT be the length of QR?', ['2.0', '3.0', '3.5', '4.5', '5.0'], 0, 'QR must be between 7 − 4.5 = 2.5 and 11.5. 2.0 is too short.'),
  q(7, M, 'Polygons', 'Interior angle of a regular nonagon?', ['40°', '70°', '105°', '120°', '140°'], 4, '(9 − 2) × 180 / 9 = 140°.'),
  q(7, M, 'Solids', 'Volume of a cube is 216 cubic km. Surface area?', ['36', '54', '216', '18', 'None of these'], 2, 'Side 6; surface area 6 × 36 = 216.'),
  q(7, M, 'Coordinates', 'Midpoint of P(0, 8) and Q(4, 2)?', ['(0, 2)', '(2, 4)', '(2, 5)', '(4, 8)', '(4, 10)'], 2, '((0+4)/2, (8+2)/2) = (2, 5).'),
  q(7, M, 'Coordinates', 'Distance between (7, 1) and (-5, -4)?', ['√13', '5', '12', '13', 'None of these'], 3, '√(12² + 5²) = 13.'),
  q(7, M, 'Clock', 'Angle between the clock hands at 7:30?', ['15°', '30°', '45°', '60°', '75°'], 2, 'Hour hand at 225°, minute hand at 180°: 45°.'),
  // ENGLISH
  q(1, E, 'Determiners', 'He had to be careful because he had ___ money.', ['few', 'little', 'many', 'a few', 'those'], 1, 'Money is non-count: little.'),
  q(1, E, 'Determiners', 'The letter was short because there wasn\'t ___ news.', ['many', 'few', 'much', 'a number of', 'several'], 2, 'News is non-count: much.'),
  q(1, E, 'Determiners', 'Peter and Carol don\'t have ___ children.', ['much', 'many', 'little', 'a little', 'an amount of'], 1, 'Children is a plural count noun: many.'),
  q(1, E, 'Collective nouns', 'Two weeks ___ enough time to finish the contract.', ['are', 'is', 'were', 'have been'], 1, 'A period of time takes a singular verb.'),
  q(1, E, 'Pronouns', 'We are better than ___ at baseball.', ['they', 'them', 'their', 'theirs'], 0, 'Subject pronoun after "than" (than they are).'),
  q(2, E, 'so/such', 'She got up so late ___ she missed her bus.', ['as', 'that', 'than', 'which'], 1, '"so + adjective + that" expresses result.'),
  q(2, E, 'Adverb clause', '___ cheese is a concentrated form of milk, it has the same nutrients.', ['Because of', 'Despite', 'Because', 'During'], 2, 'Because + clause; Because of + noun phrase.'),
  q(2, E, 'Adjectives', 'A ___ call costs less than a dollar.', ['three-minutes', 'three-minute', 'three minutes\'', 'threes-minute'], 1, 'Hyphenated adjectives stay singular.'),
  q(2, E, 'Agreement', 'The number of deleted items ___ small.', ['are', 'is', 'were', 'have been'], 1, '"The number of" is singular.'),
  q(2, E, 'Agreement', 'A number of items ___ been deleted.', ['has', 'have', 'is', 'was'], 1, '"A number of" means several: plural.'),
  q(4, E, 'Gerund', 'He avoided ___ the question.', ['to answer', 'answering', 'answer', 'answered'], 1, 'Avoid is followed by a gerund.'),
  q(4, E, 'Tense', 'By the time we reach the station, the train ___.', ['will leave', 'will have left', 'leaves', 'is leaving'], 1, 'Future perfect for an action completed before a future time.'),
  q(5, E, 'Comparison', 'Dickens\' novels were more widely read than ___ of Victor Hugo.', ['that', 'those', 'it', 'them'], 1, 'Compare novels with novels: those.'),
  q(5, E, 'Parallel structure', 'She likes swimming, hiking, and ___.', ['to run', 'running', 'run', 'runs'], 1, 'Keep the -ing form parallel.'),
  q(6, E, 'Causative', 'She had her car ___ yesterday.', ['repair', 'repairing', 'repaired', 'to repair'], 2, 'have + object + past participle.'),
  q(6, E, 'Participles', 'The long lecture left everyone feeling ___.', ['bored', 'boring', 'bore', 'to bore'], 0, 'Feelings use -ed; the thing causing it is -ing.'),
  q(8, E, 'Subjunctive', 'The teacher requires that her student ___ every day.', ['practices', 'practice', 'practiced', 'is practicing'], 1, 'Subjunctive uses the base verb.'),
  q(8, E, 'Subjunctive', 'It is most important that he ___ to the dean before leaving.', ['speaks', 'speak', 'spoke', 'is speaking'], 1, 'Base form after "important that".'),
  q(8, E, 'Subjunctive', 'I suggest that you ___ the job without renegotiating the salary.', ['not take', 'don\'t take', 'not to take', 'won\'t take'], 0, 'Negative subjunctive: not + base verb.'),
  q(9, E, 'Conditionals', 'If I ___ you, I would accept the offer.', ['was', 'were', 'am', 'had been'], 1, 'Unreal present uses "were".'),
  q(9, E, 'As if', 'He talks as if he ___ everything.', ['knows', 'knew', 'known', 'know'], 1, 'Unreal comparison uses past tense.'),
  q(9, E, 'Wish', 'I wish I ___ more time to prepare.', ['have', 'had', 'will have', 'would have'], 1, 'Wish about the present uses past tense.'),
  q(9, E, 'Conditionals', 'If she had studied, she ___ the exam.', ['would pass', 'would have passed', 'will pass', 'passed'], 1, 'Third conditional: would have + past participle.'),
  // ANALYTICAL
  q(3, A, 'Data Sufficiency', 'Is the integer n odd?\n(1) n is divisible by 3.\n(2) n is divisible by 5.', DS, 4, 'Together n is a multiple of 15: 15 is odd, 30 is even. Not sufficient.'),
  q(3, A, 'Data Sufficiency', 'If n + k = m, what is k?\n(1) n = 10\n(2) m + 10 = n', DS, 1, '(2): n − m = 10, so k = m − n = −10. (1) alone gives no m.'),
  q(3, A, 'Data Sufficiency', 'Is w an integer?\n(1) 3w is an odd number.\n(2) 2w is an even number.', DS, 1, '(2): 2w = 2k so w = k, an integer. (1): w = 1/3 gives 3w = 1, so it fails.'),
  q(3, A, 'Data Sufficiency', 'Is triangle ABC equilateral?\n(1) ∠ABC = ∠ACB\n(2) AB = BC', DS, 2, '(1) gives AB = AC. With (2) all sides are equal. Neither alone is enough.'),
  q(3, A, 'Data Sufficiency', 'Is the product of x and y greater than 60?\n(1) x + y > 60\n(2) x and y are positive integers.', DS, 4, 'x = 1, y = 60 has sum 61 but product exactly 60, so the answer can be no. x = 30, y = 31 gives yes.'),
  q(5, A, 'Assumption', 'Naveed must be a football player; he is wearing a football jersey. The conclusion is valid only if:', ['Football players often wear jerseys', 'All football players wear jerseys', 'Football players never wear other shirts', 'Football players are required to wear jerseys', 'Only football players wear jerseys'], 4, 'To go from "wears jersey" to "is a player", only players can wear jerseys.'),
  q(5, A, 'Must be true', '"If Sami is on the cultural committee, then he is on the central committee." Which must be true?', ['All central members are on cultural', 'Sami is on central or on cultural', 'Everyone on cultural is also on central', 'Some central members are on cultural', 'Sami is on cultural'], 2, 'The rule applies to everyone on the cultural committee.'),
  q(5, A, 'Weaken', 'Mr Zaman (95) credits his longevity to nightly rum and three cigars each morning. Best counter:', ['Smoking causes life-threatening diseases', 'Other factors may have caused his long life', 'Not all centenarians drink or smoke', 'He should have medical advice', 'Alcohol kills brain cells'], 1, 'It attacks the causal claim by offering an alternative cause.'),
  q(5, A, 'Weaken', 'Tanveer caught fewer fish than all teammates, so he is a bad fisherman. What weakens this most?', ['He fished better on another boat before', 'He piloted a successful boat earlier', 'He was sick for a week', 'Unlike others, he used experimental bait this season', 'He has a reputation as a bad fisherman'], 3, 'A different condition (bait) explains the result, so the comparison is unfair.'),
  q(5, A, 'Assumption', 'TV images appear with relentless velocity that stunts imagination, unlike books. The assumption is:', ['Children prefer reading to TV', 'Imagination needs both TV and books', 'Imagination develops more fully when the child controls the pace', 'Children should learn to read early', 'Reactions to stimuli cannot be predicted'], 2, 'The argument contrasts controllable pace (books) with uncontrollable pace (TV).'),
  q(7, A, 'Logic', 'Rumana is taller than Nazia. Fariha is taller than Lamia. Lamia is shorter than Mashrifa. Nazia and Mashrifa are equal in height. Which must be true?', ['Fariha > Mashrifa', 'Fariha > Rumana', 'Nazia > Fariha', 'Rumana < Lamia', 'Nazia > Lamia'], 4, 'Nazia = Mashrifa > Lamia.'),
  q(7, A, 'Puzzle (offices)', 'Offices 1-6 in a row. Green has office 5 and needs non-smokers next to her. Allen, White and Parker smoke. Where must the three smokers sit?', ['1, 2, 3', '1, 2, 4', '1, 2, 6', '2, 3, 4', '2, 3, 6'], 0, 'Offices 4 and 6 border Green, so smokers cannot be there. They take 1, 2, 3.'),
  q(8, A, 'Contradiction', '"Good manners is a prerequisite to become a famous leader." Which contradicts it?', ['Alif has good manners and became a famous leader', 'Shahed has good manners and leadership qualities', 'Faisal has no good manners but became a famous leader', 'Good manners do not always help', 'Good academics help'], 2, 'A prerequisite is necessary. A famous leader without it breaks the claim.'),
  q(8, A, 'Only vs All', 'Borsha: "Only Union Parishad members are selected in the Upazila Committee." Bobby\'s objection (Ananta is a UP member not selected) wrongly assumes:', ['All UP members are selected', 'Ananta works in the committee', 'Ananta is not a UP chairman', 'All committee members are UP members', 'No UP member is selected'], 0, '"Only" does not mean "all": being a UP member is necessary, not sufficient.'),
  q(8, A, 'Deduction', 'All Free-Style swimmers are Olympic winners. No blue-eyed swimmer is an Olympic winner. All Olympic winners go on to lucrative careers. Which must be true?', ['All career-goers are Free-Style', 'Only Free-Style swimmers have careers', 'Some blue-eyed swimmers have careers', 'No blue-eyed swimmer is a Free-Style swimmer', 'Only blue-eyed swimmers have no careers'], 3, 'Free-Style ⊂ Olympic winners, and blue-eyed ∩ Olympic winners = ∅.'),
  q(9, A, 'IQ trick', '10 black and 10 white socks in a drawer. Minimum socks to pick to be sure of a same-colour pair?', ['2', '3', '4', '11', '12'], 1, 'Pigeonhole: with 3 socks, two must share a colour.'),
  q(9, A, 'IQ trick', 'Every member shakes hands with every other; total handshakes 6. How many members?', ['2', '3', '4', '5', '6'], 2, 'n(n−1)/2 = 6, so n = 4.'),
  q(9, A, 'IQ trick', 'Bell A rings every 2 min, B every 3 min, together at 1:00 pm. Simultaneous rings between 1:00 and 2:00 pm inclusive?', ['12', '11', '10', '9', '8'], 1, 'Every 6 min: 0, 6, …, 60 = 11 times.'),
  q(9, A, 'IQ trick', 'Wife: "Give me seven of your shells and I\'ll have twice as many as you." Which fits?', ['Wife 12, husband 5', 'Wife 16, husband 9', 'Wife 49, husband 35', 'Wife 51, husband 37', 'Wife 35, husband 21'], 2, '49 + 7 = 56 and 35 − 7 = 28; 56 = 2 × 28.'),
  q(9, A, 'IQ trick', 'If BATHE stands for 23541, then TEA stands for:', ['135', '351', '513', '452', '235'], 2, 'B=2 A=3 T=5 H=4 E=1, so TEA = 5-1-3 = 513.'),
];

// ---------- VOCAB: word | meaning | example ----------
const baseVocab = `ubiquitous|present everywhere|Smartphones are ubiquitous in cities today.
ephemeral|lasting a very short time|Fame can be ephemeral.
pragmatic|practical rather than theoretical|She took a pragmatic approach to the budget.
ambiguous|open to more than one meaning|The contract wording was ambiguous.
benevolent|kind and generous|A benevolent donor funded the library.
candid|honest and straightforward|He gave a candid answer in the interview.
diligent|hardworking and careful|A diligent student revises daily.
eloquent|fluent and persuasive in speech|Her eloquent speech moved the audience.
frugal|careful about spending|They lead a frugal life.
gregarious|sociable, fond of company|He is gregarious and loves parties.
hypothesis|a proposed explanation to be tested|The hypothesis was rejected by the data.
impartial|treating all sides equally|A judge must be impartial.
meticulous|very careful about details|A meticulous accountant spots every error.
obsolete|no longer used, out of date|Floppy disks are obsolete.
prudent|wise and cautious|It is prudent to save for emergencies.
reluctant|unwilling, hesitant|He was reluctant to sign.
scrutinize|examine very carefully|Auditors scrutinize every transaction.
tenacious|persistent, not giving up|A tenacious negotiator got the deal.
verbose|using more words than needed|The report was verbose and dull.
volatile|liable to change rapidly|Oil prices are volatile.
alleviate|make less severe|Medicine alleviated the pain.
abundant|existing in large quantities|Rice is abundant in Bangladesh.
concise|brief but complete|Write a concise summary.
deteriorate|become worse|His health began to deteriorate.
enhance|improve or increase quality|Training will enhance your skills.
inevitable|certain to happen|Change is inevitable.
mitigate|lessen the seriousness of|Trees mitigate the effects of floods.
ostentatious|showy, designed to impress|An ostentatious display of wealth.
plausible|seeming reasonable or probable|Her excuse sounded plausible.
resilient|able to recover quickly|Resilient firms survive recessions.
skeptical|doubtful, questioning|Investors were skeptical of the claim.
trivial|of little importance|Don't argue over trivial matters.
undermine|weaken gradually|Rumours undermine trust.
versatile|able to adapt to many uses|A versatile player fits any position.
aberration|a departure from what is normal|One bad result was an aberration.
lucid|clearly expressed, easy to understand|A lucid explanation of the theory.
superfluous|unnecessary, more than needed|Delete superfluous words.
laconic|using very few words|His laconic reply ended the talk.
zealous|full of energy for a cause|A zealous campaigner.
corroborate|confirm with evidence|Witnesses corroborated his story.`.split('\n').map(l => { const [w, m, e] = l.split('|'); return { w, m, e }; });

const vocab = [
  ...baseVocab,
  ...gregmatVocab.map(({ word, meaning, lists, picture }) => ({
    w: word, m: meaning, e: '', lists, picture,
  })),
];

const jobs = [
  { company: 'Remote Integrity', applyLink: 'https://careers.remoteintegrity.com/?job=6b0e510978d4855a21311cfd', position: 'AI Engineer', type: 'Remote' },
  { company: 'QuestionPro', applyLink: 'https://lnkd.in/p/gCWPWcbP', deadline: '2026-12-31', position: 'Internship', type: '' },
  { company: 'GrameenPhone', applyLink: 'https://career.grameenphone.com/job/details/eyJpdiI6Ik5IOHpKaHc4MW8rWUttdExnZWkrL2c9PSIsInZhbHVlIjoiSzA1a0gzR3o1Um01SzVWL2FSdE92UT09IiwibWFjIjoiMTMwOWI1N2UzMTkxMzZkOGJjMWYzYmQ3YzJmMzZmNjU0N2JlMzBlMjFmNGQ3YzlmNjY5ZTMwYTQ3YWZiNmIxZiJ9?model=external', deadline: '2026-12-06', position: 'Nextgen', type: 'Telecom' },
  { company: 'Berger', applyLink: 'https://www.linkedin.com/jobs/view/4497292237/', deadline: '2026-12-31', position: 'Synergy Internship', type: 'Corporate' },
  { company: 'AKASH Digital TV', applyLink: 'https://docs.google.com/forms/d/e/1FAIpQLSclRROyQaVKKxExZD3Ws_sICS1CRvhDA_Zf-YUkaxX6crlBAA/viewform', deadline: '2026-12-08', position: 'High-Flyer Internship', type: 'Corporate' },
  { company: 'City Bank', applyLink: 'https://www.linkedin.com/jobs/view/4496271895/', deadline: '2026-12-15', position: 'Intern', type: 'Bank' },
  { company: 'RBC Borealis', applyLink: 'https://rbcborealis.com/program-applications/summer-2027-ml-researcher-internship/', deadline: '2027-01-11', position: 'ML Intern', type: 'Bank' },
  { company: 'NSI', applyLink: 'https://ndr.teletalk.com.bd/', deadline: '2026-12-23', position: 'AD', type: 'Govt Job' },
  { company: 'IDLC', applyLink: 'https://apps.idlc.com/career#/jobsDetails/2211', deadline: '2026-12-05', position: 'Intern', type: 'Bank' },
  { company: 'Premier Bank', applyLink: 'https://recruitment.thepremierbankplc.com/login', deadline: '2026-12-12', position: 'JTO', type: 'Bank' },
  { company: 'Amwar Group', applyLink: 'https://docs.google.com/forms/d/e/1FAIpQLSdOh7t9T-PlX3Lan3P8MFjRrrQU0AqHSyf6oFaPpCJLatzftw/viewform', deadline: '2026-12-15', position: 'Intern - AI Engineer', type: '' },
  { company: '10MS', applyLink: 'https://lnkd.in/p/gFMKTWeW', deadline: '2026-12-16', position: 'Flutter Developer', type: 'Corporate' },
  { company: 'eGeneration PLC', applyLink: 'https://lnkd.in/p/ggxUN6YY', position: 'Intern - Database Engineer', type: '' },
];

module.exports = { plan, questions, vocab, jobs };
