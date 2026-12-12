// REDZ.UI, menus by keyboard (the WAI-ARIA menu button): an opened menu takes the focus on its checked or first item;
// the arrow keys move it, wrapping, Home and End go to the ends and a letter to the next item it starts; Tab closes
// the menu and goes on from its button, Escape closes it back to the button (the browser's own), an item chosen closes
// it, and so does the focus leaving it any other way. Option-Tab is Tab here: it is how Safari's users move through
// buttons. On a closed menu's button the down and up arrows open it on the first or the last item. A menuitemcheckbox
// chosen flips its aria-checked, and a menuitemradio checks itself and unchecks the others of its role="group" - or of
// the menu -; both tell the page in redz:check (detail: item, checked), and the menu stays open for the next one -
// except for a menuitemradio outside a group, a choice of one, which closes it.
import {focus} from './focus.js';

const ITEM = '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]';
let from = 'first';

/** The items of the menu a keyboard can reach: shown and not disabled. */
const itemsOf = (menu) => [...menu.querySelectorAll(ITEM)].filter((item) => item.getClientRects().length > 0 && item.getAttribute('aria-disabled') !== 'true' && !item.disabled);

/** The menu the button opens, when it is one. */
const menuOf = (button) => {
	const menu = document.getElementById(button.getAttribute('commandfor') || button.getAttribute('popovertarget') || '');
	return menu !== null && menu.getAttribute('role') === 'menu' ? menu : null;
};

document.addEventListener('toggle', (event) => {
	const menu = event.target;
	if (event.newState !== 'open' || !(menu instanceof HTMLElement) || menu.getAttribute('role') !== 'menu') {
		return;
	}
	const items = itemsOf(menu);
	const checked = items.find((item) => item.getAttribute('aria-checked') === 'true');
	// The menu stands beside its button, placed before it opens: its focus never scrolls the page, which Safari did.
	focus(from === 'last' ? items.at(-1) : checked ?? items[0], {preventScroll: true});
	from = 'first';
}, true);

document.addEventListener('focusout', (event) => {
	const menu = event.target instanceof Element ? event.target.closest('[role="menu"]') : null;
	if (menu?.matches(':popover-open') && event.relatedTarget instanceof Node && !menu.contains(event.relatedTarget) && !event.relatedTarget.contains(menu)) {
		menu.hidePopover();
	}
});

document.addEventListener('keydown', (event) => {
	const tab = event.key === 'Tab' && !event.ctrlKey && !event.metaKey;
	if (tab && event.target instanceof Element && event.target.matches(ITEM)) {
		event.target.closest('[role="menu"]')?.hidePopover();
		return;
	}
	if (event.altKey || event.ctrlKey || event.metaKey || !(event.target instanceof Element)) {
		return;
	}
	const button = event.target.closest('button[commandfor], button[popovertarget]');
	const closed = button === null ? null : menuOf(button);
	if (closed !== null && !closed.matches(':popover-open') && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
		event.preventDefault();
		from = event.key === 'ArrowUp' ? 'last' : 'first';
		button.click();
		return;
	}
	const menu = event.target.closest('[role="menu"]');
	if (menu === null || !event.target.matches(ITEM)) {
		return;
	}
	const items = itemsOf(menu);
	const at = items.indexOf(event.target);
	let to = null;
	if (event.key === 'ArrowDown') {
		to = items[(at + 1) % items.length];
	} else if (event.key === 'ArrowUp') {
		to = items[(at - 1 + items.length) % items.length];
	} else if (event.key === 'Home') {
		to = items[0];
	} else if (event.key === 'End') {
		to = items.at(-1);
	} else if (event.key.length === 1 && event.key !== ' ') {
		const letter = event.key.toLocaleLowerCase();
		to = [...items.slice(at + 1), ...items.slice(0, at + 1)].find((item) => item.textContent.trim().toLocaleLowerCase().startsWith(letter)) ?? null;
	}
	if (to !== null) {
		event.preventDefault();
		focus(to);
	}
}, true);

document.addEventListener('click', (event) => {
	const item = event.target instanceof Element ? event.target.closest(ITEM) : null;
	const menu = item?.closest('[role="menu"]');
	if (!menu || item.getAttribute('aria-disabled') === 'true') {
		return;
	}
	const role = item.getAttribute('role');
	const group = menu.contains(item.closest('[role="group"]')) ? item.closest('[role="group"]') : null;
	if (role !== 'menuitem') {
		const checked = role === 'menuitemradio' || item.getAttribute('aria-checked') !== 'true';
		if (role === 'menuitemradio') {
			for (const other of (group ?? menu).querySelectorAll('[role="menuitemradio"]')) {
				other.setAttribute('aria-checked', String(other === item));
			}
		} else {
			item.setAttribute('aria-checked', String(checked));
		}
		item.dispatchEvent(new CustomEvent('redz:check', {bubbles: true, detail: {item, checked}}));
	}
	if (menu.matches(':popover-open') && (role === 'menuitem' || (role === 'menuitemradio' && group === null))) {
		menu.hidePopover();
	}
});
