// REDZ.UI, swaps: REDZ.ui.swap(region, source, {signal}) puts new content into a region the page draws again - a list
// it polls, a card after a change - and keeps what the person was doing there. source is a DocumentFragment, a
// Document, an Element or a TrustedHTML, never a string of markup: when it holds an element with the region's id, that
// element's children are taken, else all of it; its scripts are dropped; its nodes are taken, not copied. Elements with
// an id are parts: a part whose new copy equals the one the last swap brought - or the live part itself, the first time
// - stays as it is, moved alive where the browser can (moveBefore), else moved as any node is. A box the library builds
// over its fields - a time-input, a date-input, a date-pick, a pin - is one part, by its own id or its first field's,
// and nothing in it is a part of its own: it stays whole or comes new whole. The swap waits until what it takes out or
// moves is calm - no menu, popover or dialog open in it or opened from it, no tracked form with changes (js/track.js),
// no words being composed - and while a press is down anywhere on the page, until its click: a button taken out or moved
// from under the pointer gets none. Space held on a control of the region is a press too; a slider dragged outside it
// holds nothing. It tries again as those end, never on a timer; a newer swap of the region, or of one round it,
// overtakes a waiting one, which answers false, as an aborted signal does; a swap done answers true. A region
// swapped by itself is a part of the regions round it: what it brought is what they compare with next, and what an older
// swap of theirs, still waiting, brings there. What the person set is carried
// to the new parts by id: a filter's choice and a search's words (js/filter.js), a table's sort (js/sort.js), the
// checks of a selection (js/select.js), the selected tab, an open details, a --toggle region or tree group, the scroll
// of the region, of its scroll boxes - by id, else by place among its .table-scroll - and of the window, and the focus
// with a field's words and caret: by id, else the button with the same commandfor, or the same aria-controls and
// command, else a field of the same name and value, else the first control of its nearest part, else the region. A
// field of a tracked form is never written. The region then fires redz:swap.
// REDZ.ui.swap(source, {signal}) puts each top element of the source with an id into its namesake on the page.
import {filterRegion} from './filter.js';
import {sort} from './sort.js';
import {selection} from './select.js';
import {selectTab} from './tabs.js';
import {openerOf} from './commands.js';
import {track} from './track.js';
import {focus, typed} from './focus.js';

const CONTROLS = 'a[href], button, input, select, textarea, summary, [tabindex]';
const TOGGLES = 'button[command="--toggle"][aria-controls]';
const FIELD = 'input, select, textarea';
const BUILT = '.time-input, .date-input, .date-pick, .pin';
// A finger's click comes this long after its press ends, at most, in ms - and none after it moved this far, in px. A
// mouse's and a key's come with the release.
const LATE = 700;
const FAR = 15;
// The copy of each live part the last swap brought.
const copies = new WeakMap();
// The swap each region waits with, in the order they were called: its next try, its answer and what it brings.
const waiting = new Map();
let composing = null;
// The press that is down: the part it is on, where, whether it is Space, and whether that part gave a new value since.
let press = null;
let late = 0;

/** What a part goes by: its id, or a built box's first field's. */
const keyOf = (element) => element.id || (element.matches(BUILT) ? element.querySelector('input[id]')?.id ?? '' : '');

/** The parts in the node, none inside a built box. */
const keyed = (node) => [...node.querySelectorAll('[id], ' + BUILT)].filter((element) => keyOf(element) !== '' && !element.parentElement?.closest(BUILT));

/** Whether the field is one a tracked form holds. */
const tracked = (field) => field.closest('form[data-track]') !== null && field.closest('[data-track="off"]') === null;

/** The live part of the region that stays for the new part: its namesake, unchanged since the server last sent it. */
const liveOf = (region, next) => {
	const field = document.getElementById(keyOf(next));
	const live = next.id === '' ? field?.parentElement?.closest(BUILT) ?? null : field;
	return live !== null && live !== region && region.contains(live) && live.localName === next.localName && !live.parentElement?.closest(BUILT) && (copies.get(live) ?? live).isEqualNode(next) ? live : null;
};

/** The new parts mapped to the live parts that stay for them, none inside another. */
const plan = (region, box) => {
	const kept = new Map();
	for (const next of keyed(box)) {
		const live = [...kept.keys()].some((part) => part.contains(next)) ? null : liveOf(region, next);
		if (live !== null && ![...kept.values()].includes(live)) {
			kept.set(next, live);
		}
	}
	return kept;
};

/** Whether the swap would cost a press its click: its part goes, or moves from under the pointer. */
const presses = (region) => press !== null && (region.contains(press.on) || !(press.key || press.live));

/** Whether something the swap takes out of the region - or moves, where the browser cannot move a node alive - is in use. */
const inUse = (region, kept) => {
	const alive = typeof region.moveBefore === 'function' ? [...kept.values()] : [];
	const within = (element) => element !== null && region.contains(element) && !alive.some((part) => part.contains(element));
	const layers = [...document.querySelectorAll(':popover-open, dialog[open]')].filter((layer) => layer !== region);
	const opened = (layer) => layer.id !== '' && [...document.querySelectorAll('[commandfor="' + CSS.escape(layer.id) + '"]')].some((button) => !layer.contains(button) && within(button));
	const outer = region.parentElement?.closest('form[data-track]');
	return layers.some((layer) => within(layer) || within(layer.matches('[popover]') ? openerOf(layer) : null) || opened(layer))
		|| [...region.querySelectorAll('form[data-track]')].some((form) => within(form) && track.dirty(form))
		|| (outer instanceof HTMLFormElement && track.dirty(outer) && region.querySelector('input, select, textarea, [data-name]') !== null)
		|| within(composing);
};

/** The box the element scrolls in: the nearest that scrolls down, else the page. */
const scrollerOf = (element) => {
	let box = element.parentElement;
	while (box !== null && (box.scrollHeight <= box.clientHeight || !/auto|scroll/.test(getComputedStyle(box).overflowY))) {
		box = box.parentElement;
	}
	return box ?? document.scrollingElement;
};

/** Whether the part is in sight in the box it scrolls in. */
const inSight = (part) => {
	const scroller = scrollerOf(part);
	const at = part.getBoundingClientRect();
	const box = scroller === document.scrollingElement ? {top: 0, bottom: innerHeight} : scroller.getBoundingClientRect();
	return at.bottom > box.top && at.top < box.bottom;
};

/** The region's outer boxes that are scrolled, the page last. */
const outerOf = (region) => {
	const boxes = [];
	for (let box = region.parentElement; box !== null; box = box.parentElement) {
		if (box.scrollTop !== 0 || box.scrollLeft !== 0) {
			boxes.push([box, box.scrollTop, box.scrollLeft]);
		}
	}
	return boxes;
};

/** What the person set in the region, to carry to the new parts. */
const note = (region) => {
	const all = (selector) => [region, ...region.querySelectorAll(selector)].filter((element) => element.matches(selector));
	const filters = new Map();
	for (const button of document.querySelectorAll('button[command="--filter"][aria-controls]')) {
		const target = document.getElementById(button.getAttribute('aria-controls'));
		if (target !== null && (region.contains(target) || region.contains(button))) {
			const values = filters.get(target.id) ?? {};
			values[button.name || 'state'] = button.getAttribute('aria-pressed') === 'true' ? button.value : values[button.name || 'state'] ?? '';
			filters.set(target.id, values);
		}
	}
	const at = document.activeElement;
	const held = at !== null && at !== region && region.contains(at) ? at : null;
	const typed = all('input[id], textarea[id]').filter((field) => (field.matches('[data-filter]') || field === held) && !tracked(field));
	const top = region.getBoundingClientRect().top;
	const anchor = top < 0 ? all('[id]').find((element) => element.getBoundingClientRect().top >= 0) : undefined;
	let caret = null;
	try {
		caret = held === null ? null : [held.selectionStart, held.selectionEnd];
	} catch {}
	return {
		filters,
		typed: typed.map((field) => [field.id, field.value, field.dataset.filter]),
		sorts: all('table[id]').map((table) => [table.id, table.querySelector(':scope > thead > tr > th:is([aria-sort="ascending"], [aria-sort="descending"])')]).filter(([, head]) => head !== null).map(([id, head]) => [id, head.cellIndex, head.querySelector('.table-sort')?.value, head.getAttribute('aria-sort')]),
		chosen: all('[data-select][id]').map((scope) => [scope.id, [...scope.querySelectorAll('input[type="checkbox"]:checked:not([data-select-all])')].map((check) => check.value)]),
		tabs: all('[role="tablist"][id]').map((list) => [list.id, list.querySelector('[role="tab"][aria-selected="true"]')?.id]),
		opens: [...all('details[id]').map((details) => [details.id, details.open]), ...[...region.querySelectorAll(TOGGLES)].map((button) => document.getElementById(button.getAttribute('aria-controls').trim().split(/\s+/)[0])).filter((target) => target !== null && target.id !== '' && region.contains(target)).map((target) => [target.id, !target.hidden])],
		scrolls: all('[id], .table-scroll').filter((box) => box.scrollTop !== 0 || box.scrollLeft !== 0).map((box) => [box === region ? '' : box.id || [...region.querySelectorAll('.table-scroll')].indexOf(box), box.scrollTop, box.scrollLeft]),
		outer: outerOf(region),
		field: held !== null && held.matches(FIELD) && inSight(held) ? [held, held.getBoundingClientRect().top] : null,
		anchor: anchor === undefined ? null : [anchor.id, anchor.getBoundingClientRect().top],
		focus: held === null ? null : {id: held.id, commandfor: held.getAttribute('commandfor'), controls: held.getAttribute('aria-controls'), command: held.getAttribute('command') ?? '', name: held.getAttribute('name'), value: held.getAttribute('value') ?? '', part: held.parentElement.closest('[id]'), caret},
	};
};

/** Whether the element is new to the page, not a live part that stayed. */
const fresh = (element, kept) => element !== null && ![...kept.values()].some((part) => part.contains(element));

/** Gives the new parts what the person set in the old ones. */
const carry = (region, notes, kept) => {
	const byId = (id) => id === '' ? region : document.getElementById(id);
	const targets = new Map(notes.filters);
	for (const [id, value, filter] of notes.typed) {
		const field = byId(id);
		if (fresh(field, kept) && !tracked(field)) {
			field.value = value;
		}
		if (filter !== undefined && !targets.has(filter)) {
			targets.set(filter, {});
		}
	}
	targets.forEach((values, id) => byId(id) && filterRegion(byId(id), values));
	for (const [id, index, key, direction] of notes.sorts) {
		const table = byId(id);
		const heads = table === null ? [] : [...table.querySelectorAll(':scope > thead > tr > th')];
		const head = heads.find((cell) => key !== undefined && cell.querySelector('.table-sort')?.value === key) ?? heads.find((cell) => cell.cellIndex === index);
		if (fresh(table, kept) && head !== undefined) {
			heads.forEach((cell) => cell.removeAttribute('aria-sort'));
			head.setAttribute('aria-sort', direction);
			sort(table);
		}
	}
	for (const [id, values] of notes.chosen) {
		const scope = byId(id);
		if (fresh(scope, kept)) {
			scope.querySelectorAll('input[type="checkbox"]:not([data-select-all])').forEach((check) => {
				check.checked = values.includes(check.value);
			});
			selection(scope);
		}
	}
	for (const [, id] of notes.tabs) {
		const tab = id === undefined ? null : byId(id);
		if (tab !== null && tab.getAttribute('aria-selected') !== 'true') {
			selectTab(tab);
		}
	}
	for (const [id, open] of notes.opens) {
		const target = byId(id);
		if (target instanceof HTMLDetailsElement) {
			target.open = open;
		} else if (target !== null && target.hidden === open) {
			const signal = new Event('command', {cancelable: true});
			Object.defineProperties(signal, {command: {value: '--toggle'}, source: {value: document.querySelector('button[command="--toggle"][aria-controls~="' + CSS.escape(id) + '"]')}});
			target.dispatchEvent(signal);
		}
	}
	const boxes = notes.scrolls.map(([key, top, left]) => [typeof key === 'number' ? region.querySelectorAll('.table-scroll')[key] : byId(key), top, left]);
	notes.boxes = [...boxes, ...notes.outer].filter(([box]) => box);
	for (const [box, top, left] of notes.boxes) {
		box.scrollTo({left, top, behavior: 'instant'});
	}
	const anchor = notes.anchor === null ? null : byId(notes.anchor[0]);
	if (anchor !== null) {
		scrollBy(0, anchor.getBoundingClientRect().top - notes.anchor[1]);
	}
	const was = notes.focus;
	if (was === null || (document.activeElement !== null && document.activeElement !== document.body)) {
		return;
	}
	const find = (selector) => region.querySelector(selector);
	const named = (attribute, value) => value === null || value === '' ? null : '[' + attribute + '="' + CSS.escape(value) + '"]';
	let target = (was.id !== '' ? byId(was.id) : null)
		?? (named('commandfor', was.commandfor) && find(named('commandfor', was.commandfor)))
		?? (named('aria-controls', was.controls) && find(named('aria-controls', was.controls) + '[command="' + CSS.escape(was.command) + '"]'))
		?? (named('name', was.name) && find(named('name', was.name) + '[value="' + CSS.escape(was.value) + '"]'))
		?? (was.part !== null && was.part !== region && region.contains(was.part) ? byId(was.part.id)?.querySelector(CONTROLS) : null)
		?? null;
	if (target === null || !region.contains(target)) {
		target = region;
		if (!region.hasAttribute('tabindex')) {
			region.tabIndex = -1;
		}
	}
	focus(target, {preventScroll: true});
	try {
		if (target.id === was.id && was.caret !== null) {
			target.setSelectionRange(...was.caret);
		}
	} catch {}
};

/** Puts the field in use back to its place on the screen, when it is the one of before. */
const steady = (notes) => {
	const at = document.activeElement;
	if (notes.field === null || !at?.matches(FIELD)) {
		return;
	}
	const [was, top] = notes.field;
	if (at === was || (was.id !== '' && at.id === was.id) || (was.id === '' && was.name !== '' && at.name === was.name)) {
		const box = scrollerOf(at);
		box.scrollTo({top: box.scrollTop + at.getBoundingClientRect().top - top, behavior: 'instant'});
	}
};

/** Settles the scroll again once the parts the swap brought are built over their fields: until then a box may be too
	short for its place. A box scrolled since is left alone. */
const settle = (notes) => {
	const now = notes.boxes.map(([box]) => box.scrollTop);
	const at = notes.field === null ? null : scrollerOf(document.activeElement ?? document.body);
	const was = at?.scrollTop;
	queueMicrotask(() => {
		notes.boxes.forEach(([box, top], i) => {
			if (box !== at && now[i] < top - 1 && Math.abs(box.scrollTop - now[i]) < 1) {
				box.scrollTo({top, behavior: 'instant'});
			}
		});
		if (at !== null && Math.abs(at.scrollTop - was) < 1) {
			steady(notes);
		}
	});
};

/** Puts what the region gets into the copies of the parts it lies in and into the older swaps waiting round it; an older
 *  one waiting in it is overtaken. */
const remember = (region, box) => {
	const inside = (node) => region.id === '' ? null : node.querySelector('#' + CSS.escape(region.id));
	const places = [];
	for (let part = region; part !== null; part = part.parentElement) {
		const copy = copies.get(part);
		const place = copy === undefined || part === region ? copy : inside(copy);
		if (place) {
			places.push(place);
		} else {
			copies.delete(part);
		}
	}
	for (const [other, done] of waiting) {
		if (other === region) {
			break;
		}
		if (other.contains(region)) {
			places.push(inside(done.box));
		} else if (region.contains(other)) {
			done(false);
		}
	}
	places.forEach((place) => place?.replaceChildren(box.cloneNode(true)));
};

/** Puts the new nodes into the region, the live parts that stay moved into their places; answers false while it must wait. */
const put = (region, box) => {
	const kept = plan(region, box);
	if (presses(region) || inUse(region, kept)) {
		return false;
	}
	const notes = note(region);
	remember(region, box);
	for (const next of keyed(box)) {
		if (!kept.has(next) && ![...kept.keys()].some((part) => part.contains(next))) {
			copies.set(next, next.cloneNode(true));
		}
	}
	const places = [...kept].map(([next, live]) => {
		const place = document.createComment('');
		next.replaceWith(place);
		copies.set(live, copies.get(live) ?? next);
		return [place, live];
	});
	const old = [...region.childNodes];
	region.prepend(box);
	for (const [place, live] of places) {
		const parent = place.parentNode;
		try {
			if (typeof parent.moveBefore === 'function') {
				parent.moveBefore(live, place);
			} else {
				parent.insertBefore(live, place);
			}
		} catch {
			parent.insertBefore(live, place);
		}
		place.remove();
	}
	const stay = new Set(places.map(([, live]) => live));
	old.filter((node) => !stay.has(node)).forEach((node) => node.remove());
	carry(region, notes, kept);
	steady(notes);
	settle(notes);
	region.dispatchEvent(new CustomEvent('redz:swap', {bubbles: true}));
	return true;
};

/** The source as a node: a TrustedHTML is parsed, anything else not a node is refused. */
const nodeOf = (source) => {
	const node = globalThis.TrustedHTML && source instanceof TrustedHTML ? new DOMParser().parseFromString(source, 'text/html') : source;
	if (node instanceof Node) {
		return node;
	}
	console.error('REDZ.UI: swap() takes a DocumentFragment, a Document, an Element or a TrustedHTML, not ' + typeof source + ' - a string of markup is what Trusted Types refuses');
	return null;
};

/** Swaps the region's content for the source's, once the region is calm; answers whether it was swapped. */
const swapRegion = (region, source, {signal} = {}) => {
	const root = nodeOf(source);
	if (root === null || signal?.aborted) {
		return Promise.resolve(false);
	}
	const own = region.id === '' ? null : root.id === region.id ? root : root.querySelector?.('#' + CSS.escape(region.id));
	const box = document.createDocumentFragment();
	box.append(...(own ? own.childNodes : root instanceof Document ? (root.body ?? root.documentElement).childNodes : root instanceof Element ? [root] : root.childNodes));
	box.querySelectorAll('script').forEach((script) => script.remove());
	waiting.get(region)?.(false);
	return new Promise((answer) => {
		const done = (swapped) => {
			if (waiting.get(region) === done) {
				waiting.delete(region);
			}
			answer(swapped);
		};
		const tried = () => {
			if (!region.isConnected || put(region, box)) {
				done(region.isConnected);
				return true;
			}
			return false;
		};
		done.retry = tried;
		done.box = box;
		signal?.addEventListener('abort', () => done(false), {once: true});
		if (!tried()) {
			waiting.set(region, done);
		}
	});
};

/** Swaps the region's content, or each top part of the source into its namesake when no region is given. */
export const swap = (region, source, options) => {
	if (region instanceof Element && region.isConnected) {
		return swapRegion(region, source, options);
	}
	const root = nodeOf(region);
	const parts = root === null ? [] : [...(root instanceof Document ? root.body ?? root.documentElement : root).children].filter((part) => part.id !== '');
	return Promise.all((root instanceof Element && root.id !== '' ? [root] : parts).map((part) => document.getElementById(part.id) ? swapRegion(document.getElementById(part.id), part, source) : false)).then((all) => all.every(Boolean));
};

/** Tries every waiting swap again. */
const again = () => waiting.size > 0 && setTimeout(() => waiting.forEach((done) => done.retry()));

/** Ends the press. */
const lift = () => {
	clearTimeout(late);
	if (press !== null) {
		press = null;
		again();
	}
};

for (const type of ['pointerdown', 'keydown']) {
	document.addEventListener(type, (event) => {
		const key = event.key === ' ';
		if (event.target instanceof Element && (key ? !typed(event.target) : event.isPrimary && event.button === 0)) {
			clearTimeout(late);
			press = {on: event.target, x: event.clientX, y: event.clientY, key, live: false};
		}
	}, true);
}
for (const type of ['pointerup', 'keyup']) {
	document.addEventListener(type, (event) => {
		if (press !== null && press.key === (type === 'keyup') && (press.key || event.isPrimary)) {
			const far = press.key || Math.hypot(event.clientX - press.x, event.clientY - press.y) > FAR;
			clearTimeout(late);
			late = setTimeout(lift, far || event.pointerType === 'mouse' ? 0 : LATE);
		}
	}, true);
}
// A native menu of a select and a context menu may keep the pointerup: the choice, the menu or the next move tells.
['click', 'pointercancel', 'dragend', 'contextmenu'].forEach((type) => document.addEventListener(type, lift, true));
addEventListener('blur', lift);
document.addEventListener('pointermove', (event) => {
	if (press?.key === false && event.isPrimary && event.buttons === 0) {
		lift();
	}
}, true);
document.addEventListener('input', (event) => {
	if (press?.on === event.target) {
		press.live = true;
	}
}, true);
document.addEventListener('change', (event) => {
	if (press?.on === event.target) {
		lift();
	}
}, true);
['toggle', 'close', 'redz:saved', 'redz:discard', 'input', 'change'].forEach((type) => document.addEventListener(type, again, true));
document.addEventListener('compositionstart', (event) => {
	composing = event.target;
});
document.addEventListener('compositionend', () => {
	composing = null;
	again();
});
