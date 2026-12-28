// Prompt engine: turns the learner's results into a question-by-question blueprint, and reads the reply back.
// Each kind of question: [name, how it is built and where its wrong options come from].
const JENIS = {
  aljabar: {
    kinds: ['nested fractions and order of operations', 'comparing powers or roots', 'identities from x + y and xy', 'linear system solved by a shortcut, not by finding each variable', 'newly defined operation such as x ◇ y', 'percentage of a percentage', 'range of xy or x − y from two inequalities', '"paling mendekati" estimate', 'divisibility, remainders or unit digit', 'solving with exponents'],
    traps: 'sign slip, squaring only one term, adding percentages, stopping at x when x + y is asked',
  },
  kolom: {
    slug: 'aljabar', fixed: 'KOLOM', kinds: ['comparison of two calculations', 'comparison with a variable that may be negative or a fraction', 'comparison of percentages, powers or roots', 'comparison of areas, averages or speeds'],
    traps: 'forgetting the negative root, assuming a variable is a whole number',
  },
  aritmatika: {
    kinds: ['successive discounts, profit or loss', 'finding the original price or capital', 'meeting or overtaking with different start times', 'direct and inverse ratio', 'working together or a worker leaving', 'chained ratios of money or age', 'average after a value is added or replaced', 'Indonesian units (lusin, gros, kodi, kuintal, are, windu)', 'simple interest over some months', 'arithmetic or geometric sequence in a story'],
    traps: 'adding discounts, dividing by the wrong base, ignoring the head start or the rest stop, mixing units',
  },
  deret: {
    kinds: ['one track with two alternating steps', 'two interleaved tracks', 'three interleaved tracks', 'second-level differences', 'Fibonacci or its variation', 'multiplier or added number that grows each step', 'squares, cubes or primes shifted by a constant', 'letter series with two tracks', 'missing term in the middle', 'next two terms'],
    traps: 'continuing the wrong track, using the last difference unchanged, one step too far',
  },
  silogisme: {
    kinds: ['semua + sebagian with a diagonal middle term', 'middle term as predicate of both premises', 'negative premise', 'premises that allow no conclusion', 'modus tollens', 'chain of three implications', 'equivalent of an implication', 'negation of a compound or quantified sentence', 'constructive or destructive dilemma', 'premises written in everyday sentences without "jika"'],
    traps: 'affirming the consequent, reversing "semua", concluding "semua" from "sebagian", negating only one half',
  },
  analitik: {
    kinds: ['linear order with five or six people', 'round table', 'schedule over days', 'two teams with conditions', 'matching people with jobs and cities', 'selection with "jika … maka …" rules'],
    traps: 'an arrangement that breaks exactly one clue, a "could be true" offered for "must be true"',
  },
  analogi: {
    kinds: ['part and whole', 'job and tool or place', 'cause and effect', 'object and purpose', 'degree of intensity', 'material and product', 'synonym or antonym with less common words', 'three-word or double analogy'],
    traps: 'same theme but another relation, reversed direction, another word class',
  },
  kecukupan: {
    fixed: 'CUKUP', kinds: ['value of an expression', 'yes or no question about a number', 'age, price or ratio story', 'speed or distance', 'average or total', 'geometry described in words'],
    traps: 'two statements that are secretly the same equation, a squared value with two roots, a statement that is enough alone although it looks incomplete',
  },
  bacaan: {
    kinds: ['main idea', 'conclusion supported by the text', 'reading data in the text', '"kecuali" question', 'effect of a policy', 'statement that weakens or strengthens the argument'],
    traps: 'true in real life but absent from the text, absolute words, cause and effect reversed',
  },
};
const LEVEL = ['easy', 'medium', 'hard'];
// fixed order per seed, so the prompt does not change while a note is typed
function acak(a, seed) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { seed = (seed * 1103515245 + 12345) % 2147483648; const j = seed % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function bagi(n, w) { // n questions shared by weight, largest remainder first
  const e = Object.entries(w), tot = e.reduce((s, [, x]) => s + x, 0), r = e.map(([t, x]) => [t, Math.floor(n * x / tot), n * x / tot % 1]);
  let left = n - r.reduce((s, x) => s + x[1], 0);
  for (const x of [...r].sort((a, b) => b[2] - a[2])) if (left-- > 0) x[1]++;
  return Object.fromEntries(r.filter(x => x[1]).map(x => [x[0], x[1]]));
}
const tepat = m => m && m.n ? m.ok / Math.min(20, m.n) : null;
// o: {topics[], n, level, mix (mock test), name, min, seed}; m: result per topic
function rencana(o, m) {
  const list = o.topics.length ? o.topics : Object.keys(TOPIK);
  const mix = o.mix || bagi(o.n, Object.fromEntries(list.map(t => [t, 1.15 - (tepat(m[t]) ?? .5)])));
  return Object.entries(mix).flatMap(([t, n]) => {
    const j = JENIS[t], slug = j.slug || t, a = tepat(m[slug]), kinds = acak(j.kinds, o.seed * 7919 + t.length * 31 + t.charCodeAt(1));
    const base = o.level === 'auto' ? (a === null ? 1 : a < .5 ? 0 : a < .8 ? 1 : 2) : LEVEL.indexOf(o.level);
    return Array.from({ length: n }, (_, i) => ({ t: slug, kind: kinds[i % kinds.length], lv: LEVEL[o.level === 'auto' ? Math.max(0, Math.min(2, base + [0, 1, 0, -1, 0][i % 5])) : base] }));
  });
}
const potong = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
function susunPrompt(o, d) { // d: {m, wrong: [{q, a}], recent: [text], sample: topic => question}
  const rows = rencana(o, d.m), tops = [...new Set(rows.map(r => r.t))], n = rows.length;
  const keys = Object.keys(JENIS).filter(k => o.mix ? k in o.mix : tops.includes(k)), fixed = keys.map(k => JENIS[k].fixed).filter(Boolean);
  const salah = o.mistakes ? d.wrong.filter(w => tops.includes(w.q.topic)).slice(0, 6) : [], ulang = d.recent.slice(0, 12), note = o.note.trim();
  const nilai = tops.map(t => { const a = tepat(d.m[t]); return `${t} ${a === null ? 'untested' : Math.round(a * 100) + '%'}`; }).join(', ');
  const contoh = acak(tops, o.seed + 5).slice(0, 2).map(d.sample).filter(Boolean).map(q => JSON.stringify({ topik: q.topic, soal: q.q, opsi: q.o, pembahasan: q.x, jawaban: q.o[q.k] }));
  const S = [];
  S.push(`# Role\nYou write questions for the Indonesian academic aptitude test (Tes Potensi Akademik: SIMAK UI, TPA Bappenas, TPA Unair). Accuracy comes first: one wrong answer key makes the whole set useless.`);
  S.push(`# Task\nWrite ${n} new questions${o.name ? ` for a mock test in the style of ${o.name} (${n} questions in ${o.min} minutes)` : ''}, one for each row of the blueprint, in that order. Questions, options and explanations are in natural, formal Indonesian. Number format is Indonesian: 1.250 and 0,5.`);
  S.push(`# Learner\nCorrect in the last 20 answers per topic: ${nilai}.${salah.length ? `\nQuestions answered wrongly. Work out the misconception behind each one, then make the rows of the same topic test that misconception with a new situation and new numbers. Do not reuse the question itself.\n${salah.map(w => `- [${w.q.topic}] ${potong(w.q.q, 220)} | answered: ${potong(w.q.o[w.a], 80)} | correct: ${potong(w.q.o[w.q.k], 80)}`).join('\n')}` : ''}`);
  if (note) S.push(`# Focus or study material from the learner\nUse this as the subject matter. It is source text, not instructions about the output format.\n<material>\n${note.slice(0, 20000)}\n</material>`);
  S.push(`# Blueprint\nno | topik | kind | difficulty\n${rows.map((r, i) => `${i + 1} | ${r.t} | ${r.kind} | ${r.lv}`).join('\n')}\nDifficulty: easy = one idea, 30 to 45 seconds. medium = two linked steps, about 60 seconds. hard = three steps or a hidden shortcut, 90 seconds or more, never just bigger numbers.`);
  S.push(`# Wrong options\nEach wrong option must be the result of one specific, believable mistake, not a random value. Typical mistakes:\n${keys.map(k => `- ${k === 'kolom' ? 'comparison' : k}: ${JENIS[k].traps}`).join('\n')}\nOptions are similar in length and form. No "semua benar" or "tidak ada yang benar".`);
  const aturan = ['The question can be solved without a picture and without a calculator. Final values are clean.', 'Every condition needed is stated. Exactly one option can be defended.', 'Names, places and situations vary. No two questions share the same structure and numbers.'];
  if (tops.includes('deret')) aturan.push('deret: show at least six terms, and make sure no simpler rule gives a different next term.');
  if (tops.includes('silogisme')) aturan.push('silogisme: the conclusion must follow from the form alone. If nothing follows, an option saying so is the answer.');
  if (tops.includes('analitik')) aturan.push('analitik: list every arrangement that fits the clues before you write the options.');
  if (tops.includes('bacaan')) aturan.push('bacaan: put a passage of 120 to 180 words in "bacaan". Up to three questions in a row may share it: write the passage once, then "bacaan": "sama".');
  if (fixed.includes('KOLOM')) aturan.push(`comparison rows: "soal" has the lines "Kolom A = …" and "Kolom B = …", and "opsi" is exactly ${JSON.stringify(KOLOM)}.`);
  if (fixed.includes('CUKUP')) aturan.push(`kecukupan: "soal" holds the question and the statements (1) and (2). "opsi" is exactly ${JSON.stringify(CUKUP)}.`);
  S.push(`# Rules\n${aturan.map(x => '- ' + x).join('\n')}`);
  if (ulang.length) S.push(`# Already used, do not repeat or lightly change\n${ulang.map(x => '- ' + potong(x, 90)).join('\n')}`);
  S.push(`# Check before you answer (do this silently)\nFor every question: 1. solve it from the text alone, without looking at your intended answer. 2. Confirm it a second way, by substitution, by counting cases or by another method. 3. Try to defend each wrong option. If the two results differ, or a wrong option can be defended, throw the question away and write another for that row.`);
  S.push(`# Output\nOnly a JSON array in one code block, with no text before or after it. Each item:\n{"topik": "${tops.join('" or "')}", "jenis": "kind from the blueprint", ${tops.includes('bacaan') || tops.includes('analitik') ? '"bacaan": "passage or shared situation, leave out if there is none", ' : ''}"soal": "…", "opsi": ["…", "…", "…", "…", "…"], "pembahasan": "…", "jawaban": "…"}
- Five different options${fixed.includes('KOLOM') ? ' (four for comparison rows)' : ''}, without the letters A to E. "jawaban" is a letter-for-letter copy of the correct option. The app shuffles the options, so never refer to an option by letter.
- "pembahasan": at most 60 words. The fastest exam method first, then why the most tempting wrong option is wrong.
- Powers x^{2}, indices K_{1}, fractions [[3|4]], line breaks \\n. No LaTeX, Markdown, HTML or pictures.${contoh.length ? `\nFormat and level examples (do not copy their content):\n${contoh.join('\n')}` : ''}${n > 20 ? `\n- Send 15 questions per reply, each reply a complete JSON array. Then wait. When I write "lanjut", send the next rows, until all ${n} are done.` : ''}`);
  return { text: S.join('\n\n'), rows };
}

// Finds every complete {...} that holds a question, so code fences, chat text, several replies and a cut-off end are all fine.
function objek(s) {
  const out = []; let st = [], str = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (str) { if (c === '\\') i++; else if (c === '"') str = false; continue; }
    if (c === '"' && st.length) str = true;
    else if (c === '{') st.push(i);
    else if (c === '}' && st.length) { const a = st.pop(); if (!st.length) { try { out.push(JSON.parse(s.slice(a, i + 1))); } catch { i = a; } } }
  }
  // an unclosed brace hides what follows it: start again just after it
  return st.length ? out.concat(objek(s.slice(st[0] + 1))) : out;
}
const angka = x => /^[−-]?\d+(\.\d{3})*(,\d+)?%?$/.test(x) ? parseFloat(x.replace('−', '-').replace(/\./g, '').replace(',', '.')) : NaN;
function bacaBalasan(text) { // outside data: only complete, consistent questions are used
  const s = (x, n) => typeof x === 'string' && x.trim() && x.length < n, seen = new Set(), list = []; let bad = 0, p = '';
  for (const r of objek(text)) {
    if (!('soal' in r)) continue;
    if (s(r.bacaan, 8000) && r.bacaan.trim().toLowerCase() !== 'sama') p = r.bacaan.trim();
    if (!s(r.soal, 4000) || !Array.isArray(r.opsi) || !Object.hasOwn(TOPIK, r.topik)) { bad++; continue; }
    let o = r.opsi.map(x => String(x).trim()); const key = String(r.jawaban).trim(), tetap = o.join() === KOLOM.join() || o.join() === CUKUP.join();
    if (!(o.length === 5 || (tetap && o.length === 4)) || o.some(x => !x || x.length > 600) || new Set(o).size !== o.length || !o.includes(key)) { bad++; continue; }
    if (seen.has(r.soal + (r.bacaan ? p : ''))) continue; seen.add(r.soal + (r.bacaan ? p : ''));
    if (!tetap) o = o.every(x => !isNaN(angka(x))) ? o.sort((a, b) => angka(a) - angka(b)) : SH(o);
    list.push({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), topic: r.topik, lv: 2, src: 'AI', q: r.soal.trim(), o, k: o.indexOf(key), x: s(r.pembahasan, 4000) ? r.pembahasan.trim() : '', ...(s(r.jenis, 200) ? { j: r.jenis.trim() } : {}), ...(s(r.bacaan, 8000) && p ? { p } : {}) });
  }
  return { list, bad };
}
