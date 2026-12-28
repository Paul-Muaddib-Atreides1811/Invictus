// Lessons per topic. Blocks: text = paragraph, array = list, {t} = table, {q, x} = worked example.
// Indonesian exam words stay in Indonesian, because the test uses them.
const TOPIK = {
  aljabar: 'Algebra', aritmatika: 'Arithmetic', deret: 'Series', silogisme: 'Syllogism',
  analitik: 'Analytical', analogi: 'Analogy', kecukupan: 'Sufficiency', bacaan: 'Reading',
};
const RINGKAS = {
  aljabar: 'Order of operations, powers, equations and column comparison',
  aritmatika: 'Units, percentages, profit and loss, speed and averages',
  deret: 'Number series, letter series and number patterns',
  silogisme: 'Drawing a conclusion from two or more premises',
  analitik: 'Ordering, seating and grouping puzzles',
  analogi: 'The relation between a pair of words',
  kecukupan: 'Judging whether the data given is enough to answer',
  bacaan: 'Understanding a text and choosing the supported conclusion',
};
const MATERI = {
  aljabar: [
    { h: 'Order of operations', b: ['Brackets, then powers and roots, then × and : from the left, and + and − last.', { q: '40 + 60 − 90 × 20 : 30 = …', x: 'Do 90 × 20 : 30 = 60 first. The result is 100 − 60 = 40.' }] },
    { h: 'Identities that appear most', b: [{ t: [['(a + b)^{2}', 'a^{2} + 2ab + b^{2}'], ['(a − b)^{2}', 'a^{2} − 2ab + b^{2}'], ['a^{2} − b^{2}', '(a + b)(a − b)'], ['x^{2} + y^{2}', '(x + y)^{2} − 2xy'], ['(x − y)^{2}', '(x + y)^{2} − 4xy']] }, { q: 'x + y = 9 and xy = 14. What is x^{2} + y^{2}?', x: '9^{2} − 2 × 14 = 53. There is no need to find x and y.' }] },
    { h: 'Powers and roots', b: [{ t: [['a^{m} × a^{n}', 'a^{m + n}'], ['a^{m} : a^{n}', 'a^{m − n}'], ['(a^{m})^{n}', 'a^{m × n}'], ['a^{−n}', '[[1|a^{n}]]'], ['a^{m/n}', 'the nth root of a^{m}']] }, 'To compare powers, make the exponents equal or make the bases equal.', { q: 'Which is larger, 2^{36} or 3^{24}?', x: '2^{36} = 8^{12} and 3^{24} = 9^{12}, so 3^{24}.' }] },
    { h: 'Fast estimates', b: ['"Paling mendekati" questions do not need an exact answer. Turn percentages into fractions and round.', { t: [['12,5%', '[[1|8]]'], ['16,67%', '[[1|6]]'], ['33,33%', '[[1|3]]'], ['37,5%', '[[3|8]]'], ['66,67%', '[[2|3]]'], ['87,5%', '[[7|8]]']] }] },
    { h: 'Column comparison (kolom A and B)', b: [['Cross out what both columns share before you calculate.', 'p% of q always equals q% of p.', 'With a squared variable such as x^{2} = 9, remember both 3 and −3.', 'Try a positive, a negative, zero and a fraction before you choose "tidak dapat ditentukan".']] },
    { h: 'Ranges', b: ['For xy, multiply all four pairs of end points, then take the smallest and the largest.', { q: '−4 < x < 3 and −2 < y < 5. Where does xy lie?', x: 'The products are 8, −20, −6 and 15, so −20 < xy < 15.' }] },
  ],
  aritmatika: [
    { h: 'Units to memorise', b: [{ t: [['1 lusin', '12 pieces'], ['1 kodi', '20 pieces'], ['1 gros', '144 pieces'], ['1 rim', '500 sheets'], ['1 ton', '1.000 kg'], ['1 kuintal', '100 kg'], ['1 pon', '0,5 kg'], ['1 ons', '0,1 kg'], ['1 hektare', '1 hm^{2} = 10.000 m^{2}'], ['1 are', '1 dam^{2} = 100 m^{2}'], ['1 liter', '1 dm^{3}'], ['1 abad', '100 years'], ['1 windu', '8 years'], ['1 lustrum', '5 years']] }] },
    { h: 'Percentages, profit and discount', b: [['Selling price = (100% + profit) × cost, or (100% − loss) × cost.', 'Original price = discounted price : (100% − discount).', 'Successive discounts are multiplied, never added.', 'Interest for n months = [[n|12]] × yearly rate × capital.'], { q: '20% off, then another 10% off Rp200.000', x: '200.000 × 0,8 × 0,9 = Rp144.000, not Rp140.000.' }] },
    { h: 'Distance, speed, time', b: [{ t: [['Distance', 'speed × time'], ['Meeting (berpapasan)', 'time = distance : (K_{1} + K_{2})'], ['Meeting, one starts earlier', 'time = (distance − head start) : (K_{1} + K_{2})'], ['Overtaking (menyusul)', 'time = head start : (K_{2} − K_{1})'], ['Head start', 'time difference × K_{1}']] }, 'Take rest stops out of the travel time first.'] },
    { h: 'Ratios', b: [['Direct (senilai): both rise together, like goods and price.', 'Inverse (berbalik nilai): one rises as the other falls, like workers and days.', 'Working together: time = [[a × b|a + b]].', 'If two ratios share a person, make that person’s share equal first.'], { q: 'A : B = 2 : 3 and B : C = 4 : 5', x: 'Make B equal to 12: A is 8, B is 12, C is 15.' }] },
    { h: 'Averages', b: ['Add up how far each value is from the target, not the total.', { q: 'Scores 72, 81, 84, 90. What fifth score makes the average 80?', x: 'Differences −8 + 1 + 4 + 10 = +7. The fifth score is 80 − 7 = 73.' }] },
    { h: 'Sequences', b: [{ t: [['Arithmetic, nth term', 'a + (n − 1)b'], ['Arithmetic, sum', '[[n|2]] × (first + last)'], ['Geometric, nth term', 'a × r^{n − 1}'], ['Mean of an arithmetic sequence', '(first + last) : 2']] }] },
  ],
  deret: [
    { h: 'How to find the pattern', b: [['Work out the differences. Small and regular means + and −, large means × or powers.', 'Assume one track (larik). If that fails, split into two tracks, then three.', 'Check whether each term is the sum of the two before it (Fibonacci).', 'If nothing is regular, take the differences of the differences.', 'The pattern must fit every term. None may be skipped.']] },
    { h: 'Types of number series', b: [{ t: [['Fibonacci', '3  5  8  13  21  34'], ['One track, alternating steps', '6  12  9  18  15  30 (×2, −3)'], ['Two tracks', '5  30  8  26  11  22 (+3 and −4)'], ['Three tracks', '2  9  20  4  12  15  6  15  10 (+2, +3, −5)'], ['Differences grow', '4  6  10  16  24 (+2, +4, +6, +8)']] }, 'If the numbers swing up and down, try two tracks first.'] },
    { h: 'Letter series', b: ['Turn letters into positions. Remember the anchors EJOTY.', { t: [['E', 'J', 'O', 'T', 'Y'], ['5', '10', '15', '20', '25']] }, 'Letter series are nearly always tracks: one, two or three.', { q: 'B, X, E, V, H, T, …, …', x: 'First track B E H K (+3), second track X V T R (−2). The answer is K, R.' }] },
    { h: 'Steps that change', b: ['The multiplier or the added number can grow: ×1, ×2, ×3 or +1, +2, +3.', { q: '2, 3, 8, …, 112', x: '×1 + 1, ×2 + 2, ×3 + 3, ×4 + 4. The missing term is 27, and 27 × 4 + 4 = 112.' }] },
    { h: 'Numbers in a figure', b: ['Test a pattern on the complete groups first: top to bottom, left to right, then edges to centre. Only then use it on the empty one.'] },
  ],
  silogisme: [
    { h: 'Recognise the sentence', b: [{ t: [['Universal', 'semua, setiap, seluruh, tidak ada'], ['Particular', 'sebagian, beberapa, sementara, tidak semua, a person’s name'], ['Negative', 'bukan, tidak']] }, ['Tidak ada A yang B = semua A bukan B.', 'Tidak semua A adalah B = sebagian A bukan B.', 'Semua A adalah B = semua yang bukan B bukan A.', 'Semua A adalah B is not the same as semua B adalah A.']] },
    { h: 'Rules for the conclusion', b: [{ t: [['Semua + semua', 'semua'], ['Semua + sebagian', 'sebagian'], ['Sebagian + sebagian', 'no conclusion'], ['Positive + negative', 'negative'], ['Negative + negative', 'no conclusion']] }] },
    { h: 'Where the middle term sits', b: ['The middle term is the word found in both premises.', { t: [['Diagonal', 'Remove it. Subject and predicate stay as in the premises.'], ['On the right in both', 'Remove it. The subject comes from the negative premise. If both are positive, there is no conclusion.'], ['On the left in both', 'It may stay, or be removed to give a "sebagian" conclusion.']] }, { q: 'Semua A adalah B. Semua A adalah C.', x: 'SIMAK UI style: semua A adalah B dan C. Bappenas style: sebagian B adalah C.' }] },
    { h: 'If-then sentences', b: [{ t: [['Modus ponens', 'Jika P maka Q. P happens, so Q.'], ['Modus tollens', 'Jika P maka Q. Q does not happen, so P did not.'], ['Chain', 'Jika P maka Q, jika Q maka R. So jika P maka R.']] }, 'If you only know that Q happened, you cannot conclude P. This is the most common trap.'] },
    { h: 'Equivalents and negations', b: [{ t: [['Jika P maka Q', 'same as: jika tidak Q maka tidak P'], ['Jika P maka Q', 'same as: tidak P atau Q'], ['Negation of "jika P maka Q"', 'P dan tidak Q'], ['Negation of "P atau Q"', 'tidak P dan tidak Q'], ['Negation of "P dan Q"', 'tidak P atau tidak Q'], ['Negation of "semua A adalah B"', 'sebagian A bukan B']] }] },
    { h: 'Dilemmas (typical of TPA Unair)', b: [{ t: [['Constructive', 'Jika P maka Q, jika R maka S. P atau R, so Q atau S.'], ['Destructive', 'Jika P maka Q, jika R maka S. Tidak Q atau tidak S, so tidak P atau tidak R.']] }] },
  ],
  analitik: [
    { h: 'Working order', b: [['Read the question first, then the options, then the text.', 'Draw a simple diagram: a line for order, boxes for a table, a grid for groups.', 'Start from the most certain clue and leave branching clues for last.']] },
    { h: 'When to eliminate', b: [['Selection or grouping questions.', 'Who is first or last.', 'Complete orders from first to last.'], 'Use one clue to strike out options, then move to the next clue.'] },
    { h: 'Trying a case', b: ['In grouping puzzles, assume one case. If it breaks a rule, the opposite case is true.', { q: 'Jika A di tim 1 maka B di tim 2. B is in tim 1.', x: 'A cannot be in tim 1, so A is in tim 2.' }] },
    { h: 'Round tables', b: ['Number the chairs clockwise. For six people, chair 1 faces 4, 2 faces 5 and 3 faces 6.'] },
  ],
  analogi: [
    { h: 'Make a linking sentence', b: ['Write one sentence that states how the two words relate, then use the same sentence, in the same order, on every option.', { q: 'Halaman : Buku', x: '"Halaman is a part of a buku." So gerbong : kereta fits.' }] },
    { h: 'Common relations', b: [{ t: [['Part and whole', 'kaca : jendela'], ['Job and tool', 'dokter : stetoskop'], ['Thing and purpose', 'alarm : memperingatkan'], ['Cause and effect', 'hujan : banjir'], ['Material and product', 'beras : bubur'], ['Kind and class', 'geologi : ilmu'], ['Unit', 'umur : tahun'], ['Place', 'tentara : barak'], ['Synonym or antonym', 'ikhlas : tulus, angguk : geleng'], ['Degree', 'hemat : kikir']] }] },
    { h: 'When two options look right', b: [['Sharpen the sentence: tool or material, purpose or method.', 'Check the word class. If the pair is made of verbs, so is the answer.', 'Check the direction. Cause : effect is not effect : cause.']] },
  ],
  kecukupan: [
    { h: 'What is asked', b: ['You do not have to find the answer, only decide whether it can be fixed to one value.'] },
    { h: 'Checking order', b: [['Write down what the question is missing.', 'Test statement (1) alone and ignore (2).', 'Test statement (2) alone and ignore (1).', 'Only if both fail alone, combine them.']] },
    { h: 'What the options mean', b: [{ t: [['A', '(1) alone is enough'], ['B', '(2) alone is enough'], ['C', 'enough only together'], ['D', 'each is enough alone'], ['E', 'still not enough']] }] },
    { h: 'Traps', b: [['A statement that allows two values, such as x^{2} = 9, is not enough.', 'Two equations that are really the same add no information.', 'A range is not a single value.']] },
  ],
  bacaan: [
    { h: 'Reading order', b: [['Read the question first.', 'Read the options and mark their key words.', 'Scan the text for those words, or go straight to the data.']] },
    { h: 'Striking out options', b: [['Strike out absolute words such as "semua", "pasti" and "selalu", unless the text uses them.', 'Strike out options that may be true in real life but are not in the text.', 'In "kecuali" questions, tick every option that is true. The one left is the answer.']] },
    { h: 'Policy questions', b: ['Choose the option that deals with the cause and the effect named in the text. Avoid extremes: stopping everything, or doing nothing.'] },
  ],
};
