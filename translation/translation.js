// REDZ.UI, the translation mode (a package of the release, linked apart and only in the mode): a person who may edit the
// product's words clicks a text on any screen and gets the editor of its string. The server wraps every string it reads
// in characters of no width - U+2060, the string's number in base 4 by U+2061 to U+2064, U+2060 before it, U+2060
// U+2060 after - and lists what it read in <script type="application/json" data-translation>: {language, reads: [{n,
// key, script, shown: [{args, text}]}]}. A page without the list is left alone. The marks are taken out of the texts and
// the attributes, now and as more appears, and each string is kept by where it stands.
// The text a click would open is lit under a mouse or a pen. A click of a pointer on it asks the page for the editor by
// redz:translate {key, language, args, text} and shows the element it answers with in a dialog; several strings at the
// point are asked about first. The keyboard acts as always, and so does a click where no string stands; "Press" in the
// dialog does what the press would have done, the way about for a finger. The page's own controls of the mode carry
// data-translation-own and are never offered. A panel lists the strings of the screen; the button that opens it, with
// their number, stands in the page's [data-translation-opener], and from 1200 px up the panel opens by itself beside the
// main column, unless the list says "panel": false.
// REDZ.ui.translation.read(list) takes the list of a part loaded later, before its markup lands: a number both lists
// have under different keys - a release came in between - means the part's own key in what lands from then on.
// REDZ.ui.translation.saved(key, renew) puts a saved text in its places: renew([{text, args}]) answers the new text of
// each, or null for one that waits until the screen loads again, which the panel says beside a button that fires the
// cancelable redz:translation-refresh. A string over several nodes, a tag inside it, waits too. The library's script
// runs first; the words are the page's texts translation.*.
import {ask} from '../js/answer.js';
import {backCloses} from '../js/back.js';
import {focus} from '../js/focus.js';
import {text} from '../js/text.js';

const MARK = /\u2060(?:([\u2061-\u2064]+)\u2060|\u2060)/g;
const ANY = '\u2060';
const LIGHT = 'redz-translation';
const ON = Symbol.for('redz-ui.translation');
// The attributes that hold words, and what each is to a person. LABEL is a table-stack's: a card shows it over its cell.
const LABEL = 'data-label';
const ATTRS = {[LABEL]: 'text', title: 'title', placeholder: 'hint', 'aria-placeholder': 'hint', alt: 'picture', value: 'text', label: 'text', 'aria-label': 'label', 'aria-description': 'label', 'aria-roledescription': 'label', 'aria-valuetext': 'label'};
const KINDS = {text: () => text('translation.kind.text'), title: () => text('translation.kind.title'), hint: () => text('translation.kind.hint'), picture: () => text('translation.kind.picture'), label: () => text('translation.kind.label')};
const MARKED = Object.keys(ATTRS).map((attr) => '[' + attr + '*="' + ANY + '"]').join();
const SKIP = 'script, style, template';
const OWN = '[data-translation-own]';
const CONTROL = 'a, button, input, select, textarea, summary, label, [role], [tabindex]';
const ACTS = 'a[href], button, input, select, textarea, summary, label, [role="button"], [role="link"], [role="tab"], [role="option"], [role^="menuitem"], :is(.table tr, .list-group-item):has(.stretched-link[href])';
const TYPED = 'select, textarea, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"], [type="image"], [type="file"], [type="color"])';
const WIDE = '(min-width: 75rem)';
const DRAW = 500;

// A string by its key: {key, script, shown, later}. A number's strings, the newest list's first.
const byKey = new Map();
const byNumber = new Map();
// Where strings stand, by the text node or the element: {read, start, from, end, to, text} or {read, element, attr,
// value, text}. Kept by the node, so a string goes with an element the page moves and is gone with one it drops.
const stands = new WeakMap();
const here = {on: false, language: '', panel: null, timer: 0, drawn: '', pointer: null, lit: [], press: null};

const make = (tag, props = {}, ...kids) => {
	const node = document.createElement(tag);
	for (const [name, value] of Object.entries(props)) {
		node.setAttribute(name, value);
	}
	node.append(...kids);
	return node;
};
const icon = (name) => make('i', {class: 'bi bi-' + name, 'aria-hidden': 'true'});

/** The words as nodes, a value left unfilled - {name}, %name% - in a <var>. */
const wordsOf = (words) => words.split(/(\{[a-z]\w*\}|%[a-z]\w*%)/i).filter((part) => part !== '').map((part, i) => /^(?:\{\w+\}|%\w+%)$/.test(part) ? make('var', {}, part) : part);

/** Takes a list of what the server read. */
const read = (list) => {
	if (!here.on) {
		return;
	}
	for (const one of Array.isArray(list?.reads) ? list.reads : []) {
		const key = String(one.key);
		const known = byKey.get(key) ?? {key, script: true, shown: [], later: false};
		known.script &&= one.script === true;
		for (const {args, text: words} of Array.isArray(one.shown) ? one.shown : []) {
			const seen = {args: args ?? {}, text: String(words ?? '')};
			if (!known.shown.some((was) => was.text === seen.text && JSON.stringify(was.args) === JSON.stringify(seen.args))) {
				known.shown.push(seen);
			}
		}
		byKey.set(key, known);
		byNumber.set(Number(one.n), [known, ...(byNumber.get(Number(one.n)) ?? []).filter((was) => was !== known)]);
	}
};

/** The string of the number: of several the one that showed these words, else the newest list's. */
const readOf = (number, words) => {
	const reads = byNumber.get(number) ?? [];
	return reads.length < 2 ? reads[0] : reads.find((one) => one.shown.some((seen) => seen.text === words)) ?? reads[0];
};

/** The words without the marks, and the marks: [the place, the number, or null for a close]. */
const strip = (words) => {
	const marks = [];
	let clean = '';
	let at = 0;
	for (const match of words.matchAll(MARK)) {
		clean += words.slice(at, match.index);
		at = match.index + match[0].length;
		marks.push([clean.length, match[1] === undefined ? null : [...match[1]].reduce((number, digit) => number * 4 + digit.charCodeAt(0) - 0x2061, 0)]);
	}
	return [clean + words.slice(at), marks];
};

/** The strings between the marks of the pieces, in the page's order; one whose close was cut off ends with its piece. */
const pairsOf = (pieces) => {
	const open = [];
	const pairs = [];
	for (const [node, clean, marks] of pieces) {
		for (const [at, number] of marks) {
			if (number !== null) {
				open.push({number, start: node, from: at, end: node, to: clean.length});
				continue;
			}
			const one = open.pop();
			if (one !== undefined) {
				pairs.push({...one, end: node, to: at});
			}
		}
	}
	return [...pairs, ...open];
};

/** The range of a string among the texts; null when the page has cut its nodes. */
const rangeOf = ({start, from, end, to}) => {
	if (from > start.length || to > end.length || !start.isConnected || !end.isConnected) {
		return null;
	}
	const range = document.createRange();
	range.setStart(start, from);
	range.setEnd(end, to);
	return range;
};

/** The words standing in the place now, '' when the page has put others there. A hovered title is held by the tooltip. */
const now = (place) => {
	if (place.attr !== undefined) {
		return (place.element.getAttribute(place.attr) ?? (place.attr === 'title' ? place.value : '')).includes(place.text) ? place.text : '';
	}
	if (place.start !== place.end) {
		return rangeOf(place)?.toString() ?? '';
	}
	return place.start.data.slice(place.from, place.to) === place.text ? place.text : '';
};

const keep = (node, place) => stands.set(node, [...(stands.get(node) ?? []).filter((one) => now(one) !== ''), place]);

/** Takes the marks out of the text nodes, given in the page's order: a string may end in a later one. */
const textsTake = (nodes) => {
	const pieces = nodes.map((node) => [node, ...strip(node.data)]).filter(([, , marks]) => marks.length > 0);
	for (const [node, clean] of pieces) {
		node.data = clean;
	}
	for (const {number, ...place} of pairsOf(pieces)) {
		const words = rangeOf(place)?.toString() ?? '';
		const known = words === '' ? undefined : readOf(number, words);
		if (known === undefined) {
			continue;
		}
		const one = {...place, read: known, text: words};
		if (one.start === one.end) {
			keep(one.start, one);
			continue;
		}
		const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
		walker.currentNode = one.start;
		for (let node = one.start; node !== null; node = node === one.end ? null : walker.nextNode()) {
			keep(node, one);
		}
	}
};

/** The words of a cell that js/table-stack.js copied from a head whose marks were gone by then: the head's own string. */
const labelTake = (cell, value) => {
	const head = cell.closest('table')?.tHead;
	const places = stands.get(cell) ?? [];
	if (!head || places.some((one) => one.attr === LABEL && now(one) !== '')) {
		return;
	}
	const read = [...standing(head)].find(([, ones]) => ones.some((one) => one.element !== cell && now(one) === value))?.[0];
	if (read !== undefined) {
		stands.set(cell, [...places.filter((one) => one.attr !== LABEL), {read, element: cell, attr: LABEL, value, text: value}]);
	}
};

const attrsTake = (element, names = Object.keys(ATTRS)) => {
	for (const attr of names) {
		const [value, marks] = strip(element.getAttribute(attr) ?? '');
		if (marks.length === 0) {
			if (attr === LABEL && value !== '') {
				labelTake(element, value);
			}
			continue;
		}
		element.setAttribute(attr, value);
		const places = pairsOf([[element, value, marks]]).map(({number, from, to}) => ({read: readOf(number, value.slice(from, to)), element, attr, value, text: value.slice(from, to)}));
		stands.set(element, [...(stands.get(element) ?? []).filter((one) => one.attr !== attr), ...places.filter((one) => one.read !== undefined && one.text !== '')]);
	}
	if (element.matches('input, textarea') && element.value.includes(ANY)) {
		element.value = strip(element.value)[0];
	}
};

/** The marked text nodes in and under the root. */
const textsUnder = (root) => {
	if (root.nodeType === Node.TEXT_NODE) {
		return root.data.includes(ANY) && !root.parentElement?.closest(SKIP) ? [root] : [];
	}
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) => node.nodeType === Node.ELEMENT_NODE ? (node.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : (node.data.includes(ANY) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP));
	const nodes = [];
	for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
		nodes.push(node);
	}
	return nodes;
};

/** Takes the marks out of what the nodes hold, given in any order, and keeps where each string stands. */
const take = (nodes) => {
	const roots = nodes.filter((node) => node.isConnected && (node.nodeType === Node.TEXT_NODE || (node.nodeType === Node.ELEMENT_NODE && node.closest(SKIP) === null)));
	for (const root of roots.filter((node) => node.nodeType === Node.ELEMENT_NODE)) {
		attrsTake(root);
		for (const element of root.querySelectorAll(MARKED)) {
			if (element.closest(SKIP) === null) {
				attrsTake(element);
			}
		}
	}
	const texts = [...new Set(roots.flatMap(textsUnder))];
	textsTake(texts.length < 2 ? texts : texts.sort((one, two) => one.compareDocumentPosition(two) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
};

/** Every string that stands under the root, with its places; what lies in what the skipped selectors name is left out. */
const standing = (root = document.documentElement, skip = SKIP + ', ' + OWN) => {
	const found = new Map();
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) => node.nodeType === Node.ELEMENT_NODE && node.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
	for (let node = walker.currentNode; node !== null; node = walker.nextNode()) {
		for (const place of stands.get(node) ?? []) {
			if ((place.start ?? node) === node && now(place) !== '') {
				found.set(place.read, [...(found.get(place.read) ?? []), place]);
			}
		}
	}
	return found;
};

/** Whether the place is there for a person: a cell's label is while its table is cards. */
const says = (place) => place.attr !== LABEL || !['none', 'normal'].includes(getComputedStyle(place.element, '::after').content);

/** The strings at the point over the target, each once: the texts there, the shortest first, a card's label over its
 *  cell, then what the attributes of the target and of the elements round it say, up to its control. */
const placesAt = (target, x, y) => {
	const on = (boxes) => [...boxes].some((box) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom);
	const texts = (element) => [...element.childNodes].flatMap((node) => node.nodeType === Node.TEXT_NODE ? stands.get(node) ?? [] : []).filter((place) => now(place) !== '' && on(rangeOf(place).getClientRects()));
	let found = texts(target);
	let over = target;
	// A link stretched over its card by a pseudo-element: the text lies under it.
	if (found.length === 0 && !on(target.getClientRects())) {
		const under = document.elementsFromPoint(x, y).find((element) => element !== target);
		over = under === undefined || under.closest(OWN) !== null ? null : under;
		found = over === null ? [] : texts(over);
	}
	found.sort((one, two) => now(one).length - now(two).length);
	// The label is drawn, no node: it is what of the cell its contents leave.
	const cell = over?.closest('[' + LABEL + ']');
	if (cell) {
		const inside = document.createRange();
		inside.selectNodeContents(cell);
		if (!on([inside.getBoundingClientRect()])) {
			found.push(...(stands.get(cell) ?? []).filter((place) => place.attr === LABEL && now(place) !== '' && says(place)));
		}
	}
	for (let element = target, steps = 0; element !== null && steps < 6; element = element.matches(CONTROL) ? null : element.parentElement, steps++) {
		found.push(...(stands.get(element) ?? []).filter((place) => place.attr !== LABEL && now(place) !== ''));
	}
	return found.filter((place, i) => found.findIndex((one) => one.read === place.read) === i);
};

// Safari paints no highlight on a text that cannot be selected.
const paints = CSS.highlights !== undefined && CSS.supports('selector(::highlight(' + LIGHT + '))');
const selectable = (element) => {
	const style = getComputedStyle(element);
	return (style.userSelect ?? style.webkitUserSelect) !== 'none' && style.webkitUserSelect !== 'none';
};

/** Lights the places, and only them: a text by its range, an attribute's element by an outline, a card's label by its. */
const light = (all) => {
	const places = all.filter(says);
	if (places.length === here.lit.length && places.every((place, i) => place === here.lit[i])) {
		return;
	}
	here.lit = places;
	for (const element of document.querySelectorAll('[data-translation-lit]')) {
		element.removeAttribute('data-translation-lit');
	}
	const ranges = [];
	for (const place of places) {
		const range = place.attr === undefined ? rangeOf(place) : null;
		const element = place.element ?? (range?.commonAncestorContainer.nodeType === Node.TEXT_NODE ? range.commonAncestorContainer.parentElement : range?.commonAncestorContainer);
		if (range !== null && paints && selectable(element)) {
			ranges.push(range);
		} else {
			element?.setAttribute('data-translation-lit', place.attr === LABEL ? 'label' : '');
		}
	}
	if (paints) {
		CSS.highlights.set(LIGHT, new Highlight(...ranges));
	}
};

/** Whether a dialog of the mode stands open: what opens over it acts as always. */
const editing = () => document.querySelector('dialog[data-translation-own][open]') !== null;

/** Does what the press on the target would have done outside the mode. */
const press = (target) => {
	const field = target.closest('label')?.control ?? target.closest(TYPED);
	if (field?.matches(TYPED)) {
		focus(field);
	} else {
		target.closest(':not(svg, svg *)')?.click();
	}
};

/** An open dialog of the mode, with "Press" when the target acts by a press; what stands in it is the caller's. */
const dialogOf = (name, title, size, target) => {
	const id = 'redz-translation-' + name;
	const acts = target?.isConnected && !target.matches(':disabled') && (target.closest(ACTS) !== null || getComputedStyle(target).cursor === 'pointer');
	const head = make('div', {class: 'dialog-header'}, make('h2', {class: 'dialog-title', id: id + '-title'}, title));
	const body = make('div', {class: 'dialog-body vstack gap-8'});
	const dialog = make('dialog', {class: 'dialog ' + size, id, closedby: 'any', 'aria-labelledby': id + '-title', 'data-translation-own': ''}, head, body);
	here.press = null;
	if (acts) {
		const button = make('button', {class: 'btn btn-sm', type: 'button', commandfor: id, command: 'close', 'data-translation-press': '', title: text('translation.press_hint')}, icon('hand-index'), text('translation.press'));
		// A form left unsaved asks first, and Stay keeps the dialog: the next input in it is no press any more.
		for (const type of ['pointerdown', 'keydown']) {
			dialog.addEventListener(type, () => {
				here.press = null;
			}, true);
		}
		button.addEventListener('click', () => {
			here.press = target;
		});
		head.append(button);
	}
	head.append(make('button', {class: 'btn-close', type: 'button', commandfor: id, command: 'close', 'aria-label': text('close')}));
	dialog.addEventListener('close', () => {
		const pressed = here.press;
		here.press = null;
		// A changed form's question may open the dialog again.
		if (dialog.querySelector('[data-changed]') === null) {
			dialog.remove();
		}
		if (pressed?.isConnected) {
			press(pressed);
		}
	});
	document.getElementById(id)?.remove();
	document.body.append(dialog);
	dialog.showModal();
	return {dialog, body};
};

/** Asks the page for the editor of the string that shows the words, and shows it in a dialog. */
const edit = async (known, words, target) => {
	light([]);
	const args = known.shown.find((seen) => seen.text === words)?.args ?? {};
	const [taken, answer] = ask(document.documentElement, 'redz:translate', {key: known.key, language: here.language, args, text: words});
	if (answer === null) {
		if (!taken) {
			console.error('REDZ.UI: no redz:translate answered - the string "' + known.key + '" has no editor');
		}
		return;
	}
	const {dialog, body} = dialogOf('editor', text('translation.edit'), 'dialog-lg', target);
	try {
		const editor = await globalThis.REDZ.ui.busy(body, answer);
		if (!(editor instanceof Node)) {
			throw new Error(text('translation.failed'));
		}
		body.replaceChildren(editor);
		focus(body.querySelector('[autofocus]'));
	} catch (reason) {
		if (!dialog.open) {
			return;
		}
		dialog.close();
		const said = typeof reason === 'string' ? reason : typeof reason?.message === 'string' ? reason.message : '';
		if (said !== '' && reason?.name !== 'AbortError') {
			globalThis.REDZ.ui.toast({tone: 'danger', text: said});
		}
	}
};

/** Asks which of the strings at the point to open. */
const pick = (places, target) => {
	light([]);
	const {dialog, body} = dialogOf('pick', text('translation.pick'), 'dialog-sm', target);
	body.append(make('div', {class: 'list-group'}, ...places.map((place) => {
		const row = make('button', {class: 'list-group-item list-group-item-action d-flex flex-column gap-4', type: 'button'}, make('span', {class: 'fs-12 text-muted'}, KINDS[ATTRS[place.attr] ?? 'text']()), make('span', {class: 'text-break', lang: here.language}, now(place)));
		row.addEventListener('click', () => {
			const words = now(place);
			dialog.close();
			edit(place.read, words, target);
		});
		return row;
	})));
};

/** Puts the words in the place; false where they cannot stand by themselves. */
const put = (place, words) => {
	if (place.attr !== undefined) {
		const was = place.element.getAttribute(place.attr) ?? place.value;
		const at = was.indexOf(place.text);
		const value = was.slice(0, at) + words + was.slice(at + place.text.length);
		for (const one of stands.get(place.element).filter((other) => other.attr === place.attr)) {
			// One round it holds the new words now.
			if (one !== place && !value.includes(one.text)) {
				one.text = one.text.replace(place.text, () => words);
			}
			one.value = value;
		}
		place.text = words;
		place.element.setAttribute(place.attr, value);
		return true;
	}
	if (place.start !== place.end) {
		return false;
	}
	const {start: node, from, to} = place;
	const grown = words.length - (to - from);
	const all = stands.get(node);
	// A string inside another closed first, so it comes first where the two are as long.
	const inner = all.filter((one, i) => one.start === node && one.end === node && one.from >= from && one.to <= to && (one.to - one.from < to - from || i < all.indexOf(place)));
	node.replaceData(from, to - from, words);
	for (const one of all.filter((other) => !inner.includes(other))) {
		// Those after it move, those round it grow.
		if (one.start === node && one.from >= to) {
			one.from += grown;
		}
		if (one.end === node && one.to >= to) {
			one.to += grown;
		}
		if (one === place || (one.start === node && one.end === node && one.from <= from && one.to >= from + words.length)) {
			one.text = node.data.slice(one.from, one.to);
		}
	}
	// Those inside stand where the new words have theirs, as many times as before; otherwise they are gone.
	for (const [text, ones] of Map.groupBy(inner, (one) => one.text)) {
		const parts = words.split(text);
		let at = from;
		for (const [i, one] of ones.sort((one, two) => one.from - two.from).entries()) {
			if (parts.length !== ones.length + 1) {
				stands.set(node, stands.get(node).filter((other) => other !== one));
				continue;
			}
			at += parts[i].length;
			one.from = at;
			at += text.length;
			one.to = at;
		}
	}
	return true;
};

/** The key is saved: puts what renew answers in its places; {places, later} once it stands. */
const saved = async (key, renew) => {
	const known = byKey.get(String(key));
	if (known === undefined) {
		return {places: 0, later: false};
	}
	const places = standing().get(known) ?? [];
	const words = [...new Set(places.map(now))];
	let fresh = [];
	if (typeof renew === 'function' && words.length > 0) {
		try {
			fresh = await renew(words.map((one) => ({text: one, args: known.shown.find((seen) => seen.text === one)?.args ?? null})));
		} catch (reason) {
			console.error('REDZ.UI: no new texts of the string "' + known.key + '"', reason);
		}
	}
	const next = new Map(Array.isArray(fresh) && fresh.length === words.length ? words.map((one, i) => [one, typeof fresh[i] === 'string' ? strip(fresh[i])[0] : null]) : []);
	let done = 0;
	let later = known.script || places.length === 0;
	for (const place of places) {
		const was = now(place);
		if (was === '') {
			continue;
		}
		const text = next.get(was) ?? null;
		if (text !== null && put(place, text)) {
			done++;
		} else {
			later = true;
		}
	}
	for (const seen of known.shown) {
		seen.text = next.get(seen.text) ?? seen.text;
	}
	known.later = later;
	draw();
	return {places: done, later};
};

const isSeen = (place) => place.attr === undefined ? rangeOf(place).getClientRects().length > 0 : says(place) && place.element.checkVisibility();

const rowOf = ({known, words}) => {
	const row = make('button', {class: 'list-group-item list-group-item-action d-flex flex-column gap-4', type: 'button', 'data-translation-key': known.key});
	if (words !== '') {
		row.append(make('span', {class: 'text-break', lang: here.language}, ...wordsOf(words)));
	}
	row.append(make('code', {class: 'fs-12 text-break', translate: 'no'}, known.key));
	if (known.later) {
		row.append(make('span', {class: 'fs-12 text-muted'}, text('translation.later')));
	}
	const on = () => {
		const places = standing().get(known) ?? [];
		light(places);
		return places;
	};
	row.addEventListener('pointerenter', on);
	row.addEventListener('pointerleave', () => light([]));
	row.addEventListener('focus', () => {
		const places = on();
		const first = places.find(isSeen) ?? places[0];
		(first?.element ?? first?.start.parentElement)?.scrollIntoView({block: 'nearest'});
	});
	row.addEventListener('blur', () => light([]));
	row.addEventListener('click', () => edit(known, words, null));
	return row;
};

/** Draws the number and, when it is open, the panel, where something in it changed. */
const draw = () => {
	const found = standing();
	// A string of the mode's own controls alone is none of the screen's.
	const own = new Set([...document.querySelectorAll(OWN)].flatMap((box) => [...standing(box, SKIP).keys()]).filter((known) => !found.has(known)));
	const groups = {seen: [], hidden: [], scripts: []};
	for (const known of [...byKey.values()].filter((one) => !own.has(one)).sort((one, two) => one.key.localeCompare(two.key))) {
		const places = found.get(known) ?? [];
		const shown = places.find(isSeen);
		groups[shown !== undefined ? 'seen' : known.script ? 'scripts' : 'hidden'].push({known, words: places.length > 0 ? now(shown ?? places[0]) : known.shown[0]?.text ?? ''});
	}
	for (const box of document.querySelectorAll('[data-translation-opener]')) {
		if (box.querySelector('[command]') === null) {
			box.append(make('button', {class: 'btn btn-sm btn-text tabular-nums', type: 'button', commandfor: here.panel.id, command: 'toggle-popover', 'data-translation-own': ''}, icon('list-ul'), make('span', {class: 'visually-hidden'}, text('translation.panel')), make('span')));
		}
		const count = box.querySelector('[command] > :last-child');
		if (count.textContent !== String(groups.seen.length + groups.hidden.length)) {
			count.textContent = groups.seen.length + groups.hidden.length;
		}
	}
	const drawn = JSON.stringify(Object.values(groups).map((rows) => rows.map(({known, words}) => [known.key, words, known.later])));
	if (!here.panel.matches(':popover-open') || drawn === here.drawn) {
		return;
	}
	here.drawn = drawn;
	const body = here.panel.lastElementChild;
	const focused = body.contains(document.activeElement) ? document.activeElement.dataset.translationKey : undefined;
	const list = (rows) => make('div', {class: 'list-group'}, ...rows.map(rowOf));
	const section = (title, rows) => make('section', {class: 'vstack gap-8'}, make('h3', {class: 'fs-14 fw-600'}, title + ' · ' + rows.length), list(rows));
	const parts = [section(text('translation.seen'), groups.seen)];
	if ([...byKey.values()].some((known) => known.later)) {
		const again = make('button', {class: 'btn btn-sm', type: 'button'}, text('translation.refresh'));
		again.addEventListener('click', () => {
			if (document.documentElement.dispatchEvent(new CustomEvent('redz:translation-refresh', {bubbles: true, cancelable: true}))) {
				location.reload();
			}
		});
		parts.unshift(make('div', {class: 'alert alert-info'}, make('div', {class: 'fs-14 me-auto'}, text('translation.later')), again));
	}
	if (groups.hidden.length > 0) {
		parts.push(section(text('translation.hidden'), groups.hidden));
	}
	if (groups.scripts.length > 0) {
		const folded = make('details', {}, make('summary', {class: 'fw-600 fs-14'}, text('translation.scripts') + ' · ' + groups.scripts.length), list(groups.scripts));
		folded.open = body.querySelector('details')?.open ?? false;
		parts.push(folded);
	}
	body.replaceChildren(...parts);
	if (focused !== undefined) {
		focus([...body.querySelectorAll('[data-translation-key]')].find((row) => row.dataset.translationKey === focused));
	}
};

const soon = () => {
	here.timer ||= setTimeout(() => {
		here.timer = 0;
		draw();
	}, DRAW);
};

const begin = (list) => {
	here.on = true;
	here.language = String(list.language ?? '');
	read(list);
	take([document.documentElement]);
	new MutationObserver((records) => {
		for (const record of records.filter((one) => one.type === 'attributes')) {
			attrsTake(record.target, [record.attributeName]);
		}
		// All at once: a string may open in one record and close in another.
		take(records.flatMap((record) => record.type === 'childList' ? [...record.addedNodes] : record.type === 'characterData' ? [record.target] : []));
		soon();
	}).observe(document.documentElement, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: Object.keys(ATTRS)});
	const id = 'redz-translation-panel';
	here.panel = make('aside', {class: 'drawer translation-panel', id, popover: 'manual', 'aria-labelledby': id + '-title', 'data-translation-own': ''}, make('div', {class: 'drawer-header'}, make('h2', {class: 'drawer-title', id: id + '-title'}, text('translation.panel')), make('button', {class: 'btn-close', type: 'button', commandfor: id, command: 'hide-popover', 'aria-label': text('close')})), make('div', {class: 'drawer-body vstack gap-16'}));
	here.panel.addEventListener('toggle', draw);
	document.body.append(here.panel);
	// Beside the column the panel is a part of the page, over it a layer.
	const wide = matchMedia(WIDE).matches;
	if (!wide) {
		backCloses(here.panel);
	}
	if (list.panel !== false && wide) {
		here.panel.showPopover();
	}
	draw();
	document.addEventListener('toggle', soon, true);
	document.addEventListener('close', soon, true);
	window.addEventListener('click', (event) => {
		const target = event.target instanceof Element ? event.target : null;
		if (target === null || event.detail === 0 || event.button !== 0 || target.closest(OWN) !== null || editing()) {
			return;
		}
		const places = placesAt(target, event.clientX, event.clientY);
		if (places.length === 0) {
			return;
		}
		event.preventDefault();
		event.stopImmediatePropagation();
		if (places.length === 1) {
			edit(places[0].read, now(places[0]), target);
		} else {
			pick(places, target);
		}
	}, true);
	document.addEventListener('pointermove', (event) => {
		if (event.pointerType === 'touch') {
			return;
		}
		if (here.pointer === null) {
			requestAnimationFrame(() => {
				const {target, clientX, clientY} = here.pointer;
				here.pointer = null;
				if (target instanceof Element && target.isConnected && !editing() && !here.panel.contains(target)) {
					light(target.closest(OWN) === null ? placesAt(target, clientX, clientY).slice(0, 1) : []);
				}
			});
		}
		here.pointer = event;
	}, {passive: true});
	document.documentElement.addEventListener('pointerleave', () => light([]));
};

globalThis.REDZ = Object.assign(globalThis.REDZ ?? {}, {ui: {...globalThis.REDZ?.ui, translation: {read, saved}}});

const island = document.querySelector('script[data-translation]');
if (island !== null && !globalThis[ON]) {
	globalThis[ON] = true;
	begin(JSON.parse(island.textContent || '{}'));
}
