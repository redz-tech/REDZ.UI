// REDZ.UI, the message editor (a package of the release, linked apart or on demand): a .message-input box holds a
// textarea of one ICU message in its target language - lang and dir its own - and data-message-source, the same
// message in the source language. The editor draws a field for each whole sentence before the textarea and hides it:
// a plural a field per plural category of the target language, labelled with its numbers, and one per =N the source
// or the target has; a select one per case of the source; the text around a switch goes into each of its sentences,
// and stays a field of its own only between two switches side by side. Each field is a textarea of its own in which #,
// a value {name} and a tag <name> are marked and are one step of the caret and of Backspace and Delete; they come in by
// the buttons above the fields, # by its key too. Over each field stands the source's sentence of the same form. A
// target may say a number by its bare value, with no plural: a mark like any, warned of where the language has several
// forms, and a value the source has not is a mark as well, so an edit writes both whole.
// The textarea stays the truth: what is written goes back into it as the whole message, with input and change, only
// after a person's edit - an untouched one is never rewritten -, each switch as it was spaced, a value with the
// source's type, and a field left empty out, so its numbers take other. A text it cannot read opens as it is, the
// textarea shown, and is never rewritten; ICU, the last button, shows it the same way at will. A preview says the
// whole message at a number of each category and in each case, by data-message-locale or the textarea's lang.
// The editor runs where the source has a plural or a select, a tag where data-message-tags makes <name>…</name> values,
// a value where data-message-values-on asks; elsewhere the textarea is left as it is. A typed { or } is refused, a
// typed ' becomes ’ where data-message-apostrophe="typographic", and data-message-quote="icu" writes ICU's quoting.
// What is missing is said in the fields' feedback and never stops a save; data-message-strict makes the language's
// categories, the source's values, tags and cases errors. data-message-labels and data-message-values, JSON, name the
// values for their buttons and the preview. The textarea's aria-invalid and aria-describedby reach the fields; a box
// that lands later is taken, one that leaves takes everything of it along; REDZ.ui.message(box) draws one again. The
// words are the page's texts message.*.
import {argsOf, branch, plurals, read, tagsOf, valuesOf, walk, write} from './icu.js';
import {text} from '../js/text.js';
import {focus} from '../js/focus.js';

const BOX = '.message-input';
const FORMS = ['zero', 'one', 'two', 'few', 'many', 'other'];
const editors = new Map();
// The words of a field's place and of a plural's forms, each its own text key.
const PLACES = {'': () => text('message.text'), before: () => text('message.before'), after: () => text('message.after'), between: () => text('message.between')};
const WORDS = {zero: () => text('message.form.zero'), one: () => text('message.form.one'), two: () => text('message.form.two'), few: () => text('message.form.few'), many: () => text('message.form.many'), other: () => text('message.form.other')};
let made = 0;

const make = (tag, props = {}, ...kids) => {
	const node = document.createElement(tag);
	for (const [key, value] of Object.entries(props)) {
		if (value !== null && value !== undefined && value !== false) {
			node.setAttribute(key, value === true ? '' : value);
		}
	}
	node.append(...kids.flat().filter((kid) => kid !== null && kid !== undefined && kid !== false && kid !== ''));
	return node;
};
const icon = (name) => make('i', {class: 'bi bi-' + name, 'aria-hidden': 'true'});
const json = (value) => {
	try {
		const parsed = JSON.parse(value || '{}');
		return parsed !== null && typeof parsed === 'object' ? parsed : {};
	} catch {
		return {};
	}
};
const isSwitch = (item) => item.t === 'plural' || item.t === 'select';
const blank = (run) => run.every((item) => item.t === 'text' && item.v.trim() === '');
/** A run's switches and the runs around them. */
const split = (run) => {
	const pieces = [[]];
	const switches = [];
	for (const item of run) {
		if (isSwitch(item)) {
			switches.push(item);
			pieces.push([]);
		} else {
			pieces.at(-1).push(item);
		}
	}
	return {pieces, switches};
};
/** The case of the source's switch a key takes: its own, else other. */
const caseIn = (item, key) => item?.cases.find((one) => one.key === key) ?? item?.cases.find((one) => one.key === 'other');
/** A run's switches alone, for a target not written yet. */
const bare = (run) => run.filter(isSwitch).map((item) => ({t: item.t, name: item.name, cases: item.cases.map((one) => ({key: one.key, run: bare(one.run)}))}));

/** The source's run for a target that has no switch there: the case other of each, a plural's # as its value. */
const plain = (run, name = '') => run.flatMap((item) => isSwitch(item) ? plain(caseIn(item, 'other').run, item.t === 'plural' ? item.name : '') : item.t === 'hash' && name !== '' ? {t: 'arg', name, kind: ''} : item);

/** The categories of a locale; where the browser has no rules for it, the target's own and other. */
const categories = (locale, own) => {
	if (Intl.PluralRules.supportedLocalesOf(locale).length > 0) {
		return plurals(locale);
	}
	return FORMS.filter((cat) => cat === 'other' || own.includes(cat)).map((cat) => ({cat, sample: null, label: []}));
};

/** The cases a switch shows: every =N and the language's categories for a plural, the source's cases for a select. */
const casesFor = (target, source, locale) => {
	const keys = target.cases.map((one) => one.key);
	if (target.t === 'select') {
		const theirs = source ? source.cases.map((one) => one.key) : keys;
		return [...theirs.map((key) => ({key})), ...keys.filter((key) => !theirs.includes(key)).map((key) => ({key, extra: true}))];
	}
	const cats = categories(locale, keys);
	const exact = [...new Set([...(source?.cases.map((one) => one.key) ?? []), ...keys].filter((key) => key.startsWith('=')))].sort((a, b) => a.slice(1) - b.slice(1));
	return [...exact.map((key) => ({key})), ...cats.map((cat) => ({key: cat.cat, cat})), ...keys.filter((key) => !key.startsWith('=') && !cats.some((cat) => cat.cat === key)).map((key) => ({key, extra: true}))];
};

/** The fields and switches of a message: a whole sentence per case where a run holds one switch, pieces where two;
 *  a field in a plural's case holds the plural's name, inPlural. */
const view = (target, source, locale) => {
	const pieces = (run, src, inPlural, path) => {
		const {pieces: words, switches} = split(run);
		const theirs = src ? split(src) : null;
		const nodes = [];
		words.forEach((piece, n) => {
			const hint = theirs?.pieces[n] ?? [];
			const edge = n === 0 || n === words.length - 1;
			if (switches.length === 0 || !edge || !blank(piece) || !blank(hint)) {
				nodes.push({type: 'field', items: piece, hint, inPlural, path: path + '.' + n, role: switches.length === 0 ? '' : n === 0 ? 'before' : n === words.length - 1 ? 'after' : 'between'});
			}
			if (n < switches.length) {
				nodes.push(...whole(switches[n], theirs?.switches[n], path + '.' + n, [], [], [], []));
			}
		});
		return nodes;
	};
	const whole = (sw, src, path, before, after, srcBefore, srcAfter) => [{type: 'switch', t: sw.t, name: sw.name, head: sw.head, tail: sw.tail, cases: casesFor(sw, src, locale).map((entry) => {
		const own = sw.cases.find((one) => one.key === entry.key);
		const theirs = caseIn(src, entry.key);
		const run = own?.run ?? bare(theirs?.run ?? []);
		return {...entry, pre: own?.pre, mid: own?.mid, nodes: sentence(run, theirs?.run ?? null, sw.t === 'plural' ? sw.name : '', path + '/' + entry.key, own ? before : [], own ? after : [], srcBefore, srcAfter)};
	})}];
	const sentence = (run, src, inPlural, path, before, after, srcBefore, srcAfter) => {
		const {pieces: words, switches} = split(run);
		const theirs = src ? split(src) : null;
		if (switches.length === 1 && (theirs === null || theirs.switches.length === 1)) {
			return whole(switches[0], theirs?.switches[0], path, [...before, ...words[0]], [...words[1], ...after], [...srcBefore, ...(theirs?.pieces[0] ?? [])], [...(theirs?.pieces[1] ?? []), ...srcAfter]);
		}
		if (switches.length === 0) {
			return [{type: 'field', items: [...before, ...run, ...after], hint: [...srcBefore, ...plain(src ?? []), ...srcAfter], inPlural, path, role: ''}];
		}
		const nodes = pieces(run, src, inPlural, path);
		const [first, last] = [nodes[0], nodes.at(-1)];
		if (first.role === 'before') {
			first.items = [...before, ...first.items];
			first.hint = [...srcBefore, ...first.hint];
		}
		if (last.role === 'after') {
			last.items = [...last.items, ...after];
			last.hint = [...last.hint, ...srcAfter];
		}
		return nodes;
	};
	return sentence(target, source, '', 'm', [], [], [], []);
};

/** The run the fields write now; a case left empty is left out but other. */
const runOf = (nodes, fields) => nodes.flatMap((node) => node.type === 'field' ? fields.get(node.path).items() : [{t: node.t, name: node.name, head: node.head, tail: node.tail,
	cases: node.cases.map((entry) => ({key: entry.key, pre: entry.pre, mid: entry.mid, run: runOf(entry.nodes, fields)})).filter((entry) => entry.key === 'other' || !blank(entry.run))}]);

/** Every way through the switches: the values that reach each sentence; more gives a sentence a switch it has not. */
const ways = (nodes, more, values = {}, out = []) => {
	const sw = nodes.find((node) => node.type === 'switch') ?? more(nodes, values);
	if (sw === undefined) {
		out.push(values);
	} else {
		const rest = nodes.filter((node) => node !== sw);
		for (const entry of sw.cases.filter((one) => !one.extra && (sw.t === 'select' || one.key.startsWith('=') || one.cat.sample !== null))) {
			ways([...entry.nodes, ...rest], more, {...values, [sw.name]: sw.t === 'select' ? entry.key : entry.key.startsWith('=') ? Number(entry.key.slice(1)) : entry.cat.sample}, out);
		}
	}
	return out;
};

/** The message said for one set of values: numbers in the locale, a value with no sample marked by its name. */
const say = (run, values, locale, labels) => {
	const number = new Intl.NumberFormat(locale);
	const root = make('span');
	const stack = [root];
	const go = (items, n) => {
		for (const item of items) {
			if (item.t === 'text') {
				stack.at(-1).append(item.v);
			} else if (item.t === 'hash') {
				stack.at(-1).append(number.format(n));
			} else if (item.t === 'arg') {
				const value = values[item.name];
				stack.at(-1).append(typeof value === 'number' ? number.format(value) : value !== undefined ? String(value) : make('span', {class: 'message-input-sample'}, labels[item.name] ?? item.name));
			} else if (item.t === 'open') {
				const part = make('span', {class: 'message-input-tagged', 'data-tag': item.name});
				stack.at(-1).append(part);
				stack.push(part);
			} else if (item.t === 'close') {
				if (stack.length > 1) {
					stack.pop();
				}
			} else if (item.t === 'plural') {
				const value = typeof values[item.name] === 'number' ? values[item.name] : 1;
				go(branch(item, value, locale)?.run ?? [], value);
			} else {
				go(caseIn(item, values[item.name])?.run ?? [], n);
			}
		}
	};
	go(run, 0);
	return root;
};

/** One field: a textarea of its own, its tokens marked by a copy of its text behind it, each token one step. */
const field = (node, ed) => {
	const tokenOf = (item) => item.t === 'hash' ? '#' : item.t === 'arg' ? '{' + item.name + '}' : item.t === 'open' ? '<' + item.name + '>' : '</' + item.name + '>';
	const either = (list) => list.length > 0 ? list.join('|') : null;
	const pattern = new RegExp([either([...ed.values.keys()]), ed.tags.length > 0 ? '<\\/?(?:' + ed.tags.join('|') + ')>' : null, node.inPlural ? '#' : null]
		.map((one, n) => one === null ? null : n === 0 ? '\\{(?:' + one + ')\\}' : one).filter(Boolean).join('|') || '(?!)', 'g');
	const id = ed.id + '-' + ed.fields.size;
	const area = make('textarea', {class: 'form-control message-input-text', id, rows: '1', lang: ed.lang, dir: ed.dir, spellcheck: 'true', 'aria-labelledby': id + '-label', 'aria-describedby': [id + '-hint', id + '-said', ed.described].filter(Boolean).join(' ')});
	const copy = make('div', {class: 'form-control message-input-copy', 'aria-hidden': 'true', lang: ed.lang, dir: ed.dir});
	const box = make('div', {class: 'message-input-marks'}, copy, area);
	const spans = () => [...area.value.matchAll(pattern)].map((m) => [m.index, m.index + m[0].length, m[0]]);
	const draw = () => {
		const parts = [];
		let at = 0;
		for (const [start, end, token] of spans()) {
			parts.push(area.value.slice(at, start), make('mark', {class: 'message-input-token' + (token.startsWith('<') ? ' message-input-token-tag' : '')}, token));
			at = end;
		}
		parts.push(area.value.slice(at) + '\n');
		copy.replaceChildren(...parts);
	};
	const items = () => {
		const out = [];
		let at = 0;
		const add = (words) => words !== '' && out.push({t: 'text', v: words});
		for (const [start, end, token] of spans()) {
			add(area.value.slice(at, start));
			if (token === '#') {
				out.push({t: 'hash'});
			} else if (token.startsWith('{')) {
				out.push({t: 'arg', name: token.slice(1, -1), kind: ed.values.get(token.slice(1, -1))});
			} else {
				out.push(token.startsWith('</') ? {t: 'close', name: token.slice(2, -1)} : {t: 'open', name: token.slice(1, -1)});
			}
			at = end;
		}
		add(area.value.slice(at));
		return out;
	};
	let inserting = false;
	const insert = (words, back = 0) => {
		focus(area);
		inserting = true;
		if (!document.execCommand('insertText', false, words)) {
			area.setRangeText(words, area.selectionStart, area.selectionEnd, 'end');
			area.dispatchEvent(new Event('input', {bubbles: true}));
		}
		inserting = false;
		if (back > 0) {
			area.setSelectionRange(area.selectionStart - back, area.selectionStart - back);
		}
	};
	const put = (list) => insert(list.map((item) => item.t === 'text' ? item.v : tokenOf(item)).join(''));
	const wrap = (name) => insert('<' + name + '>' + area.value.slice(area.selectionStart, area.selectionEnd) + '</' + name + '>', name.length + 3);
	const fill = (list) => {
		area.value = list.map((item) => item.t === 'text' ? item.v : tokenOf(item)).join('');
		draw();
	};
	/** A caret inside a token goes to its nearer edge. */
	const snap = () => {
		if (ed.root.activeElement !== area || area.selectionStart !== area.selectionEnd) {
			return;
		}
		const at = area.selectionStart;
		const hit = spans().find(([start, end]) => at > start && at < end);
		if (hit !== undefined) {
			const to = at - hit[0] < hit[1] - at ? hit[0] : hit[1];
			area.setSelectionRange(to, to);
		}
	};
	const {signal} = ed;
	document.addEventListener('selectionchange', snap, {signal});
	area.addEventListener('selectionchange', snap, {signal});
	area.addEventListener('focus', () => {
		ed.last = api;
	}, {signal});
	area.addEventListener('keydown', (event) => {
		if (event.isComposing) {
			return;
		}
		if (event.key === 'Enter') {
			event.preventDefault();
			return;
		}
		if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || area.selectionStart !== area.selectionEnd) {
			return;
		}
		const at = area.selectionStart;
		const rtl = getComputedStyle(area).direction === 'rtl';
		const back = event.key === 'Backspace' || (event.key === 'ArrowLeft' && !rtl) || (event.key === 'ArrowRight' && rtl);
		if (!['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
			return;
		}
		const hit = spans().find(([start, end]) => back ? end === at : start === at);
		if (hit === undefined) {
			return;
		}
		event.preventDefault();
		if (event.key === 'Backspace' || event.key === 'Delete') {
			area.setSelectionRange(hit[0], hit[1]);
			inserting = true;
			// An iPhone's delete of a selected word takes the space beside it as well; an empty text over it does not.
			if (!document.execCommand('insertText', false, '') && !document.execCommand('delete')) {
				area.setRangeText('', hit[0], hit[1], 'start');
				area.dispatchEvent(new Event('input', {bubbles: true}));
			}
			inserting = false;
		} else {
			area.setSelectionRange(back ? hit[0] : hit[1], back ? hit[0] : hit[1]);
		}
	}, {signal});
	area.addEventListener('beforeinput', (event) => {
		if (event.isComposing || inserting || event.data === null && event.dataTransfer === null) {
			return;
		}
		const typed = event.dataTransfer?.getData('text/plain') ?? event.data ?? '';
		const turned = ed.typed(typed, node.inPlural, api);
		if (turned !== typed) {
			event.preventDefault();
			if (turned !== '') {
				insert(turned);
			}
		}
	}, {signal});
	area.addEventListener('input', () => {
		draw();
		ed.edited(api);
	}, {signal});
	area.addEventListener('change', () => ed.settled(), {signal});
	const api = {node, area, box, items, put, wrap, fill, said: null, inPlural: node.inPlural};
	fill(node.items);
	return api;
};

/** The editor of one box, or null where its source asks for none. */
const editor = (box) => {
	const area = box.querySelector(':scope > textarea');
	if (area === null) {
		return null;
	}
	box.querySelectorAll(':scope > .message-input-frame').forEach((stale) => stale.remove());
	const options = box.dataset;
	const quote = options.messageQuote === 'icu' ? 'icu' : 'none';
	const tags = 'messageTags' in options;
	const rules = {quote, tags};
	let source;
	try {
		source = read(options.messageSource ?? '', rules);
	} catch {
		return null;
	}
	const args = argsOf(source);
	const theirs = valuesOf(source);
	const counted = new Set([...walk(source)].filter((item) => item.t === 'plural').map((item) => item.name));
	const tagNames = tagsOf(source);
	const runs = [...walk(source)].some(isSwitch) || tagNames.length > 0 || ('messageValuesOn' in options && args.size > 0);
	if (!runs) {
		return null;
	}
	const controller = new AbortController();
	const labels = json(options.messageLabels);
	const values = json(options.messageValues);
	const lang = area.lang || area.closest('[lang]')?.lang || 'en';
	const locale = options.messageLocale || lang;
	const strict = 'messageStrict' in options;
	const ed = {
		id: 'message-input-' + ++made, signal: controller.signal, root: area.ownerDocument, lang, dir: area.dir || getComputedStyle(area).direction, values: theirs, tags: tagNames,
		fields: new Map(), last: null, described: area.getAttribute('aria-describedby') ?? '',
		/** What a person's typing or paste becomes in a field: { and } refused, ' as the page asks, lines joined. */
		typed: (words, inPlural, one) => {
			let out = words.replace(/\s*[\r\n]+\s*/g, ' ');
			if (options.messageApostrophe === 'typographic') {
				out = out.replaceAll("'", '’');
			}
			if (quote === 'none' && /[{}]/.test(out)) {
				const kept = out.replace(/\{(\w+)\}/g, (whole, name) => ed.values.has(name) ? '\u0000' + name + '\u0001' : whole);
				out = kept.replace(/[{}]/g, '').replace(/\u0000(\w+)\u0001/g, '{$1}');
				tell(one, 'message.braces');
			}
			return out;
		},
		edited: (one) => {
			touched = true;
			clearTold(one);
			changed();
		},
		settled: () => {
			if (wrote) {
				wrote = false;
				own(() => area.dispatchEvent(new Event('change', {bubbles: true})));
			}
		},
	};
	let tree = [];
	let message = null;
	let raw = false;
	let touched = false;
	let fresh = false;
	let wrote = false;
	let ours = false;
	const own = (act) => {
		ours = true;
		act();
		ours = false;
	};
	const labelOf = (name) => labels[name] ?? name;
	const frame = make('div', {class: 'message-input-frame', role: 'group'});
	const ids = [...area.labels].map((label) => label.id || (label.id = ed.id + '-name-' + Math.random().toString(36).slice(2, 7)));
	if (ids.length > 0) {
		frame.setAttribute('aria-labelledby', ids.join(' '));
	}
	const rawButton = make('button', {type: 'button', class: 'btn btn-sm btn-text', 'aria-pressed': 'false', 'data-message': 'raw'}, icon('code'), text('message.raw'));
	const tools = make('div', {class: 'message-input-tools', role: 'toolbar', 'aria-label': text('message.insert')},
		counted.size > 0 ? make('button', {type: 'button', class: 'btn btn-sm btn-subtle-primary', 'data-message': 'hash', 'aria-label': text('message.number'), title: text('message.number')}, '#') : null,
		[...theirs.keys()].map((name) => make('button', {type: 'button', class: 'btn btn-sm btn-subtle-primary', 'data-message': 'arg', 'data-name': name}, icon('braces'), labelOf(name))),
		tagNames.map((name) => make('button', {type: 'button', class: 'btn btn-sm btn-subtle-secondary', 'data-message': 'tag', 'data-name': name}, icon('code-slash'), labelOf(name))),
		make('button', {type: 'button', class: 'btn btn-sm btn-text message-input-from', 'data-message': 'source'}, icon('translate'), text('message.from_source')),
		rawButton);
	const body = make('div', {class: 'message-input-body'});
	const notes = make('div', {class: 'message-input-notes'});
	const unread = make('div', {class: 'form-text message-input-unread', hidden: true}, icon('info-circle'), text('message.unread'));
	const preview = make('div', {class: 'message-input-preview', lang, dir: ed.dir});
	const previewBox = make('div', {class: 'message-input-preview-box'}, make('div', {class: 'form-label'}, text('message.preview')), preview);
	frame.append(tools, unread, body, notes, previewBox);
	area.before(frame);

	const tell = (one, key) => {
		if (one?.said) {
			one.said.hidden = false;
			one.said.className = 'form-text';
			one.said.dataset.told = '';
			one.said.replaceChildren(icon('info-circle'), text(key));
		}
	};
	const clearTold = (one) => {
		if (one?.said && 'told' in one.said.dataset) {
			delete one.said.dataset.told;
			one.said.hidden = true;
		}
	};
	const sourceLabel = (options.messageSourceLang || 'en').toUpperCase();
	const hintOf = (items) => make('span', {lang: options.messageSourceLang || 'en', dir: 'auto'}, items.map((item) => item.t === 'text' ? item.v : make('mark', {class: 'message-input-token' + (item.t === 'open' || item.t === 'close' ? ' message-input-token-tag' : '')}, item.t === 'hash' ? '#' : item.t === 'arg' ? labelOf(item.name) : item.t === 'open' ? '<' + item.name + '>' : '</' + item.name + '>')));
	const caseWords = (sw, entry) => {
		if (sw.t === 'select') {
			return [make('code', {}, entry.key), null];
		}
		if (entry.key.startsWith('=')) {
			return [text('message.exact', {n: new Intl.NumberFormat(locale).format(Number(entry.key.slice(1)))}), null];
		}
		return [WORDS[entry.key]?.() ?? entry.key, entry.cat?.label.length > 0 ? entry.cat.label : null];
	};
	const draw = (nodes) => nodes.map((node) => {
		if (node.type === 'field') {
			const one = field(node, ed);
			ed.fields.set(node.path, one);
			const said = make('div', {class: 'form-text', id: one.area.id + '-said', hidden: true});
			one.said = said;
			one.key = node.path.includes('/') ? node.path.split('/').at(-1).split('.')[0] : '';
			return make('div', {class: 'message-input-field'},
				make('div', {class: 'form-label', id: one.area.id + '-label'}, PLACES[node.role]()),
				make('div', {class: 'message-input-hint', id: one.area.id + '-hint'}, make('span', {class: 'message-input-hint-lang'}, sourceLabel), ' ', node.hint.length > 0 ? hintOf(node.hint) : null),
				one.box, said);
		}
		return make('fieldset', {class: 'message-input-switch'},
			make('legend', {class: 'message-input-legend'}, icon(node.t === 'plural' ? '123' : 'signpost-split'), node.t === 'plural' ? text('message.plural', {name: labelOf(node.name)}) : text('message.select', {name: labelOf(node.name)})),
			node.cases.map((entry) => {
				const inner = draw(entry.nodes);
				const [word, small] = caseWords(node, entry);
				const head = make('div', {class: 'message-input-case-head'}, make('span', {class: 'message-input-case-word'}, word), small ? make('span', {class: 'message-input-case-numbers'}, small.flatMap((piece, n) => [n > 0 ? ' ' : null, make('span', {}, piece)])) : null);
				const sole = inner.length === 1 && inner[0].classList.contains('message-input-field') ? inner[0] : null;
				if (sole !== null) {
					const label = sole.querySelector(':scope > .form-label');
					head.id = label.id;
					label.remove();
					sole.dataset.sole = '';
				}
				return make('div', {class: 'message-input-case' + (sole === null ? ' message-input-case-group' : ''), 'data-case': entry.key, 'data-extra': entry.extra ? '' : null}, head, inner);
			}));
	});

	const build = () => {
		ed.fields.clear();
		ed.last = null;
		ed.values = new Map([...[...args.keys()].map((name) => [name, '']), ...valuesOf(message), ...theirs]);
		tree = view(message, source, locale);
		body.replaceChildren(...draw(tree));
		check(runOf(tree, ed.fields));
		show();
	};
	const changed = () => {
		const run = runOf(tree, ed.fields);
		const written = write(run, rules);
		if (written !== area.value) {
			own(() => {
				area.value = written;
				area.dispatchEvent(new Event('input', {bubbles: true}));
			});
			wrote = true;
		}
		check(run);
		show();
	};
	const feedback = (one, words, tone) => {
		one.said.hidden = words === '';
		one.said.className = tone === 'error' ? 'invalid-feedback' : tone === 'warning' ? 'warning-feedback' : 'form-text';
		one.said.replaceChildren(...(words === '' ? [] : [icon(tone === 'info' ? 'info-circle' : 'exclamation-triangle-fill'), words]));
		one.area.toggleAttribute('data-warn', tone === 'warning' && words !== '');
		if (tone === 'error' && words !== '') {
			one.area.setAttribute('aria-invalid', 'true');
		} else {
			one.area.removeAttribute('aria-invalid');
		}
	};
	let cats = null;
	const forms = () => cats ??= categories(locale, []);
	/** The forms of a number the source has a plural of and these fields say by its bare value. */
	const unsaid = (nodes, values) => {
		const said = nodes.flatMap((node) => ed.fields.get(node.path).items()).find((item) => item.t === 'arg' && !(item.name in values) && counted.has(item.name));
		return said && forms().some((cat) => cat.sample !== null) ? {t: 'plural', name: said.name, cases: forms().map((cat) => ({key: cat.cat, cat, nodes: []}))} : undefined;
	};
	/** A switch of the source the target has not, its value alone said: a number may be, in a language of one form or
	 *  where the source says it bare too; strict takes none. */
	const unswitched = (name) => ['plural', 'select'].includes(args.get(name)) && (strict || (!theirs.has(name) && (args.get(name) === 'select' || forms().length > 1)));
	const check = (run) => {
		const fault = strict ? 'error' : 'warning';
		const quiet = fresh && !touched;
		for (const one of ed.fields.values()) {
			if ('told' in one.said.dataset) {
				continue;
			}
			if (quiet) {
				feedback(one, '', 'info');
				continue;
			}
			const items = one.items();
			const sole = one.box.closest('.message-input-field').hasAttribute('data-sole');
			const extra = one.box.closest('[data-extra]') !== null;
			if (extra && !blank(items)) {
				feedback(one, text('message.extra'), fault);
			} else if (sole && blank(items)) {
				const words = one.key === 'other' ? text('message.empty') : one.key.startsWith('=') ? text('message.empty_exact') : one.inPlural && FORMS.includes(one.key) ? text('message.empty_form') : text('message.empty_case');
				feedback(one, words, one.key === 'other' ? 'warning' : fault);
			} else if (one.inPlural && FORMS.includes(one.key) && !items.some((item) => item.t === 'hash' || (item.t === 'arg' && item.name === one.inPlural))) {
				feedback(one, text('message.no_number'), 'info');
			} else {
				feedback(one, '', 'info');
			}
		}
		const used = argsOf(run);
		const seq = [...walk(run)];
		const said = [];
		const switched = new Set(seq.filter(isSwitch).map((item) => item.name));
		const missing = [...args.keys()].filter((name) => !used.has(name)).map(labelOf);
		const formless = [...args.keys()].filter((name) => used.has(name) && !switched.has(name) && unswitched(name)).map(labelOf);
		const foreign = [...used.keys()].filter((name) => !args.has(name));
		const lost = tagNames.filter((name) => !tagsOf(run).includes(name)).map(labelOf);
		if (missing.length > 0) {
			said.push(text('message.missing', {names: missing.join(', ')}));
		}
		if (formless.length > 0) {
			said.push(text('message.no_forms', {names: formless.join(', ')}));
		}
		if (foreign.length > 0) {
			said.push(text('message.foreign', {names: foreign.join(', ')}));
		}
		if (lost.length > 0) {
			said.push(text('message.tag_lost', {names: lost.join(', ')}));
		}
		const trap = quote === 'none' && seq.some((item, n) => item.t === 'text' && item.v.endsWith("'") && ['arg', 'hash', 'plural', 'select'].includes(seq[n + 1]?.t));
		if (trap) {
			said.push(text('message.quote_trap'));
		}
		notes.replaceChildren(...(quiet ? [] : said).map((words) => make('div', {class: strict && words !== text('message.quote_trap') ? 'invalid-feedback' : 'warning-feedback'}, icon('exclamation-triangle-fill'), words)));
		frame.toggleAttribute('data-faults', strict && !quiet && (said.length > 0 || [...ed.fields.values()].some((one) => one.area.hasAttribute('aria-invalid'))));
		preview.replaceChildren(...ways(tree, unsaid).slice(0, 24).map((value) => [value, say(run, {...values, ...value}, locale, labels)]).filter(([, said]) => said.textContent.trim() !== '').map(([value, said]) => {
			const key = Object.values(value).map((one) => typeof one === 'number' ? new Intl.NumberFormat(locale).format(one) : one).join(' · ');
			return make('div', {class: 'message-input-preview-line'}, key === '' ? null : make('span', {class: 'message-input-preview-key', dir: 'ltr'}, key), said);
		}));
	};
	const show = () => {
		rawButton.setAttribute('aria-pressed', String(raw));
		area.hidden = !raw;
		body.hidden = raw;
		previewBox.hidden = raw || preview.childElementCount === 0;
		notes.hidden = raw;
		unread.hidden = !(raw && message === null);
		for (const button of tools.querySelectorAll('[data-message]:not([data-message="raw"])')) {
			button.disabled = raw;
		}
	};
	/** Reads the textarea again: its message drawn, or the textarea shown where it is not one. */
	const load = () => {
		touched = false;
		fresh = area.value.trim() === '';
		try {
			message = area.value.trim() === '' ? bare(source) : read(area.value, rules);
			raw = false;
			build();
		} catch {
			message = null;
			raw = true;
			show();
		}
	};
	tools.addEventListener('mousedown', (event) => {
		if (event.target.closest('[data-message]:not([data-message="raw"])')) {
			event.preventDefault();
		}
	}, {signal: ed.signal});
	tools.addEventListener('click', (event) => {
		const button = event.target.closest('[data-message]');
		if (button === null || button.disabled) {
			return;
		}
		const what = button.dataset.message;
		if (what === 'raw') {
			if (raw) {
				load();
				if (!raw) {
					focus(ed.fields.values().next().value?.area);
				}
			} else {
				raw = true;
				show();
				focus(area);
			}
			return;
		}
		if (what === 'source') {
			for (const one of ed.fields.values()) {
				if (blank(one.items())) {
					one.fill(one.node.hint);
				}
			}
			ed.edited(null);
			return;
		}
		const one = ed.last ?? ed.fields.values().next().value;
		if (one === undefined) {
			return;
		}
		if (what === 'hash' && !one.inPlural) {
			tell(one, 'message.number_only');
		} else if (what === 'tag') {
			one.wrap(button.dataset.name);
		} else {
			one.put([what === 'hash' ? {t: 'hash'} : {t: 'arg', name: button.dataset.name}]);
		}
	}, {signal: ed.signal});
	// A value set from outside - a tracked form's Discard, a script, the form's reset - is read again.
	for (const type of ['input', 'change']) {
		area.addEventListener(type, () => {
			if (!ours && !raw) {
				load();
			}
		}, {signal: ed.signal});
	}
	area.form?.addEventListener('reset', () => setTimeout(load), {signal: ed.signal});
	const mirror = new MutationObserver(() => {
		frame.toggleAttribute('data-invalid', area.getAttribute('aria-invalid') === 'true');
		ed.described = area.getAttribute('aria-describedby') ?? '';
		for (const one of ed.fields.values()) {
			one.area.setAttribute('aria-describedby', [one.area.id + '-hint', one.area.id + '-said', ed.described].filter(Boolean).join(' '));
		}
	});
	mirror.observe(area, {attributes: true, attributeFilter: ['aria-invalid', 'aria-describedby']});
	frame.toggleAttribute('data-invalid', area.getAttribute('aria-invalid') === 'true');
	load();
	return {
		stop: () => {
			controller.abort();
			mirror.disconnect();
			frame.remove();
			area.hidden = false;
		},
	};
};

/** Draws a box's editor again, from its attributes and its textarea now. */
export const message = (box) => {
	editors.get(box)?.stop();
	editors.delete(box);
	if (box?.isConnected && box.matches(BOX)) {
		const one = editor(box);
		if (one !== null) {
			editors.set(box, one);
		}
	}
};

const ON = Symbol.for('redz-ui.message');
if (!globalThis[ON]) {
	globalThis[ON] = true;
	const take = (root) => {
		for (const box of [root, ...root.querySelectorAll(BOX)]) {
			if (box.matches?.(BOX) && box.isConnected && !editors.has(box)) {
				message(box);
			}
		}
	};
	take(document.documentElement);
	new MutationObserver((records) => {
		for (const record of records) {
			for (const node of record.removedNodes) {
				if (node instanceof Element) {
					for (const box of [node, ...node.querySelectorAll(BOX)]) {
						if (editors.has(box) && !box.isConnected) {
							editors.get(box).stop();
							editors.delete(box);
						}
					}
				}
			}
			for (const node of record.addedNodes) {
				if (node instanceof Element) {
					take(node);
				}
			}
		}
	}).observe(document.documentElement, {childList: true, subtree: true});
}
globalThis.REDZ = Object.assign(globalThis.REDZ ?? {}, {ui: {...globalThis.REDZ?.ui, message}});
