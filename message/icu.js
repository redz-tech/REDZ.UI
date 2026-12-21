// REDZ.UI, the message editor's reading and writing of one ICU MessageFormat 1 message: text, {name}, {name, number},
// {name, plural, …} and {name, select, …} with =N and other, # in a plural's own branches, and where tags are on, paired
// <name>…</name>. A message is a run of items - text, arg, hash, open, close and the switches, whose cases hold runs
// of their own - apart from its text, so another writer can come later. quote 'none' writes no quoting: a lone
// apostrophe is text, one that ICU would read as a quote, before { } ' or a plural's #, is not understood; quote 'icu'
// reads and writes ICU's own quoting, DOUBLE_OPTIONAL. # in a select inside a plural is text, as ICU4C reads it. Each
// switch keeps the spacing it was read with, so an edit changes only what was edited.

/** The run of a message's text; throws a SyntaxError on a text it does not understand. */
export const read = (text, {quote = 'none', tags = false} = {}) => {
	let i = 0;
	const fail = (why) => {
		throw new SyntaxError(why + ' at ' + i);
	};
	const run = (inPlural, inside) => {
		const out = [];
		const open = [];
		let words = '';
		const flush = () => {
			if (words !== '') {
				out.push({t: 'text', v: words});
				words = '';
			}
		};
		while (i < text.length) {
			const c = text[i];
			const next = text[i + 1];
			if (c === '}' && inside) {
				break;
			}
			if (c === "'" && quote === 'icu') {
				if (next === "'") {
					words += "'";
					i += 2;
				} else if (next === '{' || next === '}' || next === '|' || (next === '#' && inPlural) || (next === '<' && tags)) {
					i++;
					while (i < text.length && !(text[i] === "'" && text[i + 1] !== "'")) {
						words += text[i];
						i += text[i] === "'" ? 2 : 1;
					}
					i++;
				} else {
					words += c;
					i++;
				}
				continue;
			}
			if (c === "'" && (next === '{' || next === '}' || next === "'" || (next === '#' && inPlural))) {
				fail('quote');
			}
			if (c === '<' && tags && /^<\/?[a-z]/.test(text.slice(i, i + 3))) {
				const m = /^<(\/?)([a-z][a-z0-9]*)>/.exec(text.slice(i));
				if (m === null) {
					fail('tag');
				}
				flush();
				if (m[1] === '') {
					open.push(m[2]);
					out.push({t: 'open', name: m[2]});
				} else {
					if (open.at(-1) !== m[2]) {
						fail('tag');
					}
					open.pop();
					out.push({t: 'close', name: m[2]});
				}
				i += m[0].length;
				continue;
			}
			if (c === '#' && inPlural) {
				flush();
				out.push({t: 'hash'});
				i++;
				continue;
			}
			if (c === '}') {
				fail('brace');
			}
			if (c !== '{') {
				words += c;
				i++;
				continue;
			}
			flush();
			const m = /^\{\s*([A-Za-z_]\w*)\s*(?:,\s*(\w+)\s*)?([,}])/.exec(text.slice(i));
			if (m === null) {
				fail('argument');
			}
			const [whole, name, kind, stop] = m;
			i += whole.length;
			if (stop === '}') {
				if (kind !== undefined && kind !== 'number') {
					fail('type');
				}
				out.push({t: 'arg', name, kind: kind ?? ''});
				continue;
			}
			if (kind !== 'plural' && kind !== 'select') {
				fail('type');
			}
			const gap = /^\s*/.exec(text.slice(i))[0];
			i += gap.length;
			const cases = [];
			for (;;) {
				const k = /^(\s*)(=\d+|[A-Za-z_][\w-]*)(\s*)\{/.exec(text.slice(i));
				if (k === null || (k[2].startsWith('=') && kind === 'select') || cases.some((one) => one.key === k[2])) {
					break;
				}
				i += k[0].length;
				const body = run(kind === 'plural', true);
				i++;
				cases.push({key: k[2], run: body, pre: k[1], mid: k[3]});
			}
			const shut = /^\s*\}/.exec(text.slice(i));
			if (shut === null || !cases.some((one) => one.key === 'other')) {
				fail('switch');
			}
			i += shut[0].length;
			out.push({t: kind, name, cases, head: whole + gap, tail: shut[0]});
		}
		if (inside && i >= text.length) {
			fail('unclosed');
		}
		if (open.length > 0) {
			fail('tag');
		}
		flush();
		return out;
	};
	return run(false, false);
};

/** Words as a message holds them. */
const literal = (words, inPlural, quote, tags) => {
	if (quote !== 'icu') {
		return words;
	}
	return words.replaceAll("'", "''").replace(tags ? (inPlural ? /[{}#|<]+/g : /[{}|<]+/g) : (inPlural ? /[{}#|]+/g : /[{}|]+/g), (m) => "'" + m + "'");
};

/** The text of a run: each switch as it was read, a new one written {n, plural, one {…} other {…}}. */
export const write = (run, {quote = 'none', tags = false} = {}) => {
	const go = (items, inPlural) => items.map((item) => {
		switch (item.t) {
			case 'text': return literal(item.v, inPlural, quote, tags);
			case 'hash': return '#';
			case 'arg': return '{' + item.name + (item.kind ? ', ' + item.kind : '') + '}';
			case 'open': return '<' + item.name + '>';
			case 'close': return '</' + item.name + '>';
			default: {
				const mid = item.cases.find((one) => one.mid !== undefined)?.mid ?? ' ';
				return (item.head ?? '{' + item.name + ', ' + item.t + ', ') + item.cases.map((one, n) => (one.pre ?? (n === 0 ? '' : ' ')) + one.key + (one.mid ?? mid) + '{' + go(one.run, item.t === 'plural') + '}').join('') + (item.tail ?? '}');
			}
		}
	}).join('');
	return go(run, false);
};

/** Every item of a run and of its cases, depth first. */
export const walk = function* (run) {
	for (const item of run) {
		yield item;
		for (const one of item.cases ?? []) {
			yield* walk(one.run);
		}
	}
};

/** The values a run names, in order of first use: name to '', 'number', 'plural' or 'select'. */
export const argsOf = (run) => {
	const seen = new Map();
	for (const item of walk(run)) {
		if ((item.t === 'arg' || item.cases) && !seen.has(item.name)) {
			seen.set(item.name, item.t === 'arg' ? item.kind : item.t);
		}
	}
	return seen;
};

/** The values a run says as they are, {name} or {name, number}, in order of first use: name to its type. */
export const valuesOf = (run) => {
	const seen = new Map();
	for (const item of walk(run)) {
		if (item.t === 'arg' && !seen.has(item.name)) {
			seen.set(item.name, item.kind);
		}
	}
	return seen;
};

/** The names of the tags a run holds. */
export const tagsOf = (run) => [...new Set([...walk(run)].filter((item) => item.t === 'open').map((item) => item.name))];

const ORDER = ['zero', 'one', 'two', 'few', 'many', 'other'];
/** A list's pieces, each with its mark after it: SEP between two, an ellipsis after the last of a list that goes on. */
const pieces = (list, sep, more) => list.map((one, n) => one + (n < list.length - 1 ? sep : more ? '…' : ''));

/** A language's plural categories in CLDR's order, each with the numbers that take it, as a label of pieces that a
 *  line keeps whole - a range, a number -, and one of them. */
export const plurals = (locale) => {
	const rules = new Intl.PluralRules(locale);
	const number = new Intl.NumberFormat(locale, {useGrouping: 'min2'});
	const tenths = new Intl.NumberFormat(locale, {minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false});
	const tenthRules = new Intl.PluralRules(locale, {minimumFractionDigits: 1, maximumFractionDigits: 1});
	return rules.resolvedOptions().pluralCategories.toSorted((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).map((cat) => {
		const groups = [];
		for (const n of [...Array(1101).keys(), 1e6, 2e6, 3e6]) {
			if (rules.select(n) === cat && (n < 1e6 || groups.length === 0 || groups[0][0] >= 1e6)) {
				const last = groups.at(-1);
				if (last !== undefined && last[1] === n - 1) {
					last[1] = n;
				} else {
					groups.push([n, n]);
				}
			}
		}
		if (groups.length > 0) {
			const long = groups.findIndex(([a, b]) => b - a > 15);
			const shown = groups.slice(0, long === -1 ? 4 : Math.min(4, long + 1));
			const more = shown.length < groups.length || long !== -1 || groups.at(-1)[1] === 1100;
			const first = groups.find(([, b]) => b > 0) ?? groups[0];
			return {cat, sample: Math.max(first[0], first[1] > 0 ? 1 : 0), label: pieces(shown.map(([a, b]) => a === b ? number.format(a) : number.format(a) + '-' + number.format(Math.min(b, a + 15))), ',', more)};
		}
		const halves = [0.5, 1.5, 2.5, 3.5].filter((n) => tenthRules.select(n) === cat);
		return {cat, sample: halves[0] ?? 1.5, label: pieces(halves.slice(0, 3).map((n) => tenths.format(n)), ';', true)};
	});
};

/** The case of a plural a number takes: its =N, else its category, else other. */
export const branch = (item, n, locale) => item.cases.find((one) => one.key === '=' + n)
	?? item.cases.find((one) => one.key === new Intl.PluralRules(locale).select(n))
	?? item.cases.find((one) => one.key === 'other');
