// REDZ.UI, nav overflow (the Priority+ pattern): a .nav-overflow wrapper keeps its .nav on one line. The links that do
// not fit hide from the end and come back, in their order, as the items of a menu behind a "More" button after the nav;
// the link the person is on (aria-current, or aria-selected="true" for a tab, or a current item in the menu it opens)
// and a link with nav-overflow-keep stay in the row; a link that opens a menu comes back as a group of that menu's
// items, named by the link's words. It measures the nav against the room the wrapper leaves it, as hiding links changes
// the nav's own width, and looks again when the wrapper or one of its links changes size, the fonts load, or the nav's
// links or their states change. The button and the menu may be the page's own (a .nav-overflow-toggle and a .nav-overflow-menu in the
// wrapper); else the button says the page's text "more". A danger or warning badge on a hidden link shows on the button:
// a badge of the worst tone with the sum of their numbers, or a dot of that tone when one of them is not a plain number,
// and the button's name says which links they are, in the links' own words. A changed link (data-changed) hidden there
// puts its dot on the button too, which then names it as not saved, and its item carries the dot. A wrapper added to the
// page later is taken up as it comes.
import {locales, text} from './text.js';
import {focus} from './focus.js';

const state = new WeakMap();
let made = 0;
let frame = 0;
const pending = new Set();

/** The nav's links: its children with the nav-link class that the page itself has not hidden. */
const linksOf = (nav) => [...nav.children].filter((link) => link.classList.contains('nav-link') && !link.hidden);

/** The menu the link opens, when it opens one: the popover of role menu its commandfor names. */
const menuOf = (link) => {
	const menu = link.hasAttribute('commandfor') ? document.getElementById(link.getAttribute('commandfor')) : null;
	return menu !== null && menu.getAttribute('role') === 'menu' ? menu : null;
};

/** Whether the person is on the link, or on a page of the menu it opens. */
const isCurrent = (link) => (link.hasAttribute('aria-current') && link.getAttribute('aria-current') !== 'false') || link.getAttribute('aria-selected') === 'true' || (menuOf(link)?.querySelector('[aria-current]:not([aria-current="false"])') ?? null) !== null;

/** Whether the nav's links fit the room it has, to a pixel. */
const fits = (nav) => nav.scrollWidth - nav.clientWidth <= 1;

/** The menu item that stands for a hidden link: the link's words and icons, its name, its description, its change mark
 *  and its address. A plain click on it closes
 *  the menu, clicks the link itself, so the page's own handlers run, then runs AFTER; a link shown again so takes the
 *  focus. A click with a modifier key opens the address as the browser does. */
export const itemOf = (link, after = () => {}) => {
	const anchor = link instanceof HTMLAnchorElement && link.hasAttribute('href');
	const item = document.createElement(anchor ? 'a' : 'button');
	item.className = 'menu-item';
	item.setAttribute('role', 'menuitem');
	item.append(...[...link.childNodes].map((node) => node.cloneNode(true)));
	for (const name of [...(anchor ? ['href', 'target', 'rel', 'hreflang', 'download'] : []), 'aria-disabled', 'aria-label', 'aria-describedby', 'data-changed']) {
		if (link.hasAttribute(name)) {
			item.setAttribute(name, link.getAttribute(name));
		}
	}
	if (!anchor) {
		item.type = 'button';
	}
	if (link.disabled) {
		item.setAttribute('aria-disabled', 'true');
	}
	item.addEventListener('click', (event) => {
		if (item.getAttribute('aria-disabled') === 'true' || (anchor && (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey))) {
			return;
		}
		event.preventDefault();
		item.closest('[role="menu"]')?.hidePopover();
		link.click();
		after();
		if (link.getClientRects().length > 0) {
			focus(link);
		}
	});
	return item;
};

/** The group that stands for a hidden link that opens a menu: the link's words over that menu's items. */
const groupOf = (link, menu, wrapper) => {
	const group = document.createElement('div');
	const header = Object.assign(document.createElement('div'), {className: 'menu-header', id: 'redz-nav-overflow-group-' + (++made)});
	header.textContent = link.getAttribute('aria-label') || link.textContent.replace(/\s+/g, ' ').trim();
	header.setAttribute('role', 'presentation');
	group.setAttribute('role', 'group');
	group.setAttribute('aria-labelledby', header.id);
	group.append(header, ...[...menu.querySelectorAll('[role="menuitem"]')].map((item) => itemOf(item, () => update(wrapper))));
	return group;
};

/** The menu's children for the hidden links in their order, a divider on each side of a group. */
const entriesOf = (moved, wrapper) => {
	const entries = moved.map((link) => {
		const menu = menuOf(link);
		return menu === null ? itemOf(link, () => update(wrapper)) : groupOf(link, menu, wrapper);
	});
	return entries.flatMap((entry, i) => i > 0 && [entry, entries[i - 1]].some((one) => one.getAttribute('role') === 'group') ? [Object.assign(document.createElement('hr'), {className: 'menu-divider'}), entry] : [entry]);
};

/** The page's language, for numbers and lists. */
const lang = () => document.documentElement.lang || 'en';

/** The element's text without the parts the selector picks. */
const wordsOf = (element, less) => {
	const copy = element.cloneNode(true);
	copy.querySelectorAll(less).forEach((part) => part.remove());
	return copy.textContent.replace(/\s+/g, ' ').trim();
};

/** The whole number the words show, in Latin digits or the language's own, or NaN. */
const wholeIn = (words) => {
	const digits = [...new Intl.NumberFormat(locales(lang()), {useGrouping: false}).format(9876543210)].reverse();
	const plain = [...words].map((one) => digits.includes(one) ? digits.indexOf(one) : one).join('');
	return /^\d+$/.test(plain) ? Number(plain) : NaN;
};

/** The tone of a badge that asks for attention: danger or warning, or undefined. */
const toneOf = (badge) => ['danger', 'warning'].find((tone) => badge.classList.contains('badge-' + tone) || badge.classList.contains('badge-subtle-' + tone));

/** Writes on the button what the hidden links ask for: their badges' worst tone, the sum, a changed link's dot, and who
 *  they are - a changed one in its aria-label, which says so, else in its words and the page's text "changes.tab". */
const markFor = (own, moved) => {
	const raised = moved.flatMap((link) => [...link.querySelectorAll('.badge')].filter(toneOf).map((badge) => ({link, badge})));
	const changed = moved.filter((link) => link.hasAttribute('data-changed'));
	own.mark.hidden = raised.length === 0;
	own.toggle.toggleAttribute('data-changed', changed.length > 0);
	if (raised.length === 0 && changed.length === 0) {
		own.said.textContent = '';
		return;
	}
	let shown = '';
	if (raised.length > 0) {
		const worst = raised.find(({badge}) => toneOf(badge) === 'danger') ?? raised[0];
		const tone = toneOf(worst.badge);
		const sum = raised.reduce((all, {badge}) => all + wholeIn(wordsOf(badge, '.visually-hidden')), 0);
		shown = Number.isNaN(sum) ? '' : new Intl.NumberFormat(locales(lang())).format(sum);
		own.mark.className = shown === '' ? 'dot dot-' + tone : 'badge badge-' + (worst.badge.classList.contains('badge-subtle-' + tone) ? 'subtle-' : '') + tone + ' tabular-nums';
		own.mark.textContent = shown;
	}
	const who = [...new Set([...raised.map(({link, badge}) => link.getAttribute('aria-label') ?? wordsOf(link, '.badge') + ' ' + badge.textContent.trim()), ...changed.map((link) => link.getAttribute('aria-label') ?? wordsOf(link, '.badge') + ' ' + text('changes.tab'))])];
	own.said.textContent = (shown === '' ? '' : ' ' + shown) + ': ' + new Intl.ListFormat(locales(lang()), {type: 'conjunction'}).format(who);
};

/** The wrapper's button and menu: the page's own, else made once after the nav. */
const partsOf = (wrapper) => {
	let toggle = wrapper.querySelector(':scope > .nav-overflow-toggle');
	let menu = wrapper.querySelector(':scope > .nav-overflow-menu');
	if (menu === null) {
		menu = Object.assign(document.createElement('div'), {className: 'menu nav-overflow-menu', id: 'redz-nav-overflow-' + (++made)});
		menu.popover = 'auto';
		menu.setAttribute('role', 'menu');
		wrapper.append(menu);
	}
	if (toggle === null) {
		toggle = Object.assign(document.createElement('button'), {type: 'button', className: 'nav-link nav-overflow-toggle', id: menu.id + '-toggle'});
		toggle.setAttribute('commandfor', menu.id);
		toggle.setAttribute('command', 'toggle-popover');
		toggle.setAttribute('aria-haspopup', 'menu');
		toggle.append(text('more'), Object.assign(document.createElement('i'), {className: 'bi bi-chevron-down'}));
		toggle.lastChild.setAttribute('aria-hidden', 'true');
		menu.before(toggle);
	}
	if (!menu.hasAttribute('aria-label') && !menu.hasAttribute('aria-labelledby') && toggle.id !== '') {
		menu.setAttribute('aria-labelledby', toggle.id);
	}
	const mark = Object.assign(document.createElement('span'), {hidden: true});
	mark.setAttribute('aria-hidden', 'true');
	const said = Object.assign(document.createElement('span'), {className: 'visually-hidden'});
	const icon = toggle.querySelector(':scope > .bi:last-child');
	toggle.insertBefore(mark, icon);
	toggle.insertBefore(said, icon);
	return {toggle, menu, mark, said};
};

/** Shows every link, then hides from the end the ones that may go until the rest fit; the menu holds the hidden. */
const update = (wrapper) => {
	const nav = wrapper.querySelector(':scope > .nav');
	const own = state.get(wrapper);
	if (nav === null || own === undefined) {
		return;
	}
	const links = linksOf(nav);
	for (const link of nav.children) {
		delete link.dataset.overflow;
	}
	own.toggle.hidden = true;
	markFor(own, []);
	const moved = [];
	if (!fits(nav)) {
		own.toggle.hidden = false;
		for (const link of links.filter((one) => !one.classList.contains('nav-overflow-keep') && !isCurrent(one)).reverse()) {
			if (fits(nav)) {
				break;
			}
			link.dataset.overflow = '';
			moved.unshift(link);
			markFor(own, moved);
			if (menuOf(link)?.matches(':popover-open')) {
				menuOf(link).hidePopover();
			}
		}
		own.toggle.hidden = moved.length === 0;
	}
	if (own.dirty || moved.length !== own.moved.length || moved.some((link, i) => link !== own.moved[i])) {
		if (moved.length === 0 && own.menu.matches(':popover-open')) {
			own.menu.hidePopover();
		}
		const focused = [...own.menu.querySelectorAll('[role="menuitem"]')].indexOf(document.activeElement);
		own.menu.replaceChildren(...entriesOf(moved, wrapper));
		if (focused !== -1) {
			const items = own.menu.querySelectorAll('[role="menuitem"]');
			focus(items[focused] ?? items[items.length - 1]);
		}
	}
	own.moved = moved;
	own.dirty = false;
	for (const link of own.watched) {
		if (!links.includes(link)) {
			sized.unobserve(link);
			own.watched.delete(link);
		}
	}
	for (const link of links) {
		sized.observe(link);
		own.watched.add(link);
	}
};

/** Runs the updates asked for in the next frame, before it is painted. */
const schedule = (wrapper, dirty = false) => {
	const own = state.get(wrapper);
	if (own !== undefined) {
		own.dirty ||= dirty;
		pending.add(wrapper);
	}
	if (frame === 0) {
		frame = requestAnimationFrame(() => {
			frame = 0;
			for (const one of pending) {
				update(one);
			}
			pending.clear();
		});
	}
};

/** The wrappers and their links, each read again when its size changes; one that left the page is let go. */
const sized = new ResizeObserver((entries) => {
	for (const {target} of entries) {
		if (target.isConnected) {
			schedule(target.closest('.nav-overflow'));
		} else {
			sized.unobserve(target);
		}
	}
});

/** Takes up the wrapper once - its button and menu and the watch on its nav -, and on each coming to the page its
 *  fold and the watch on its size. */
const setUp = (wrapper) => {
	const nav = wrapper.querySelector(':scope > .nav');
	if (nav === null) {
		return;
	}
	if (!state.has(wrapper)) {
		state.set(wrapper, {...partsOf(wrapper), moved: [], watched: new Set(), dirty: true});
		new MutationObserver(() => schedule(wrapper, true)).observe(nav, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-current', 'aria-selected', 'aria-disabled', 'aria-label', 'aria-describedby', 'data-changed', 'disabled', 'hidden', 'href', 'class']});
	}
	schedule(wrapper, true);
	sized.observe(wrapper);
};

document.querySelectorAll('.nav-overflow').forEach(setUp);

new MutationObserver((records) => {
	for (const record of records) {
		for (const node of record.addedNodes) {
			if (node instanceof Element) {
				if (node.matches('.nav-overflow')) {
					setUp(node);
				}
				node.querySelectorAll('.nav-overflow').forEach(setUp);
			}
		}
	}
}).observe(document.documentElement, {childList: true, subtree: true});

document.fonts?.ready.then(() => {
	for (const wrapper of document.querySelectorAll('.nav-overflow')) {
		schedule(wrapper);
	}
});
