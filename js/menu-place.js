// REDZ.UI, menu placement: places an opened menu, popover or tooltip beside its button wherever the browser cannot anchor
// it (Firefox before 147, Safari before 26) or anchors it out of view or away from its button (Chrome 135-136 in a table
// cell, Safari 26 at the bottom of a page taller than the viewport); such a layer carries data-placed="script" while it
// is open. It looks again when the page scrolls, the window resizes, or the layer or its button changes size; a layer
// with no box yet waits for one. A script that opens a layer with no button names what it stands by in follow().
import {boxShift} from './box-shift.js';
import {roomNow, watchKeyboard} from './keyboard.js';
import {sheeted} from './sheet.js';

const anchors = CSS.supports('position-area', 'block-end');
const overrides = ['position-area', 'position-try-fallbacks', 'inset', 'top', 'left', 'margin'];
const GAP = 4;
const ROWS = 104;
const open = new Map();
const fitted = new WeakSet();
let invoker = null;
let left = null;
let frame = 0;

/** The button that opened the menu: the last one clicked, when it names the menu. */
const buttonOf = (menu) => invoker !== null && (invoker.getAttribute('commandfor') === menu.id || invoker.popoverTargetElement === menu) ? invoker : null;

/** The menu's border box without the scale of its opening transition: that grows from the middle of the top edge, which
 *  it leaves in place; engines differ in whether the box and the computed scale show the transition yet. */
const boxOf = (menu) => {
	const box = menu.getBoundingClientRect();
	return {left: box.left + (box.width - menu.offsetWidth) / 2, top: box.top, width: menu.offsetWidth, height: menu.offsetHeight};
};

/** Whether the engine put the menu inside the viewport, just above or below the button, an inline edge on the button's. */
const wellPlaced = (menu, button) => {
	const m = boxOf(menu);
	const b = button.getBoundingClientRect();
	const top = m.top + boxShift();
	const inside = m.left >= -1 && top >= -1 && m.left + m.width <= document.documentElement.clientWidth + 1 && top + m.height <= innerHeight + 1;
	const near = Math.min(Math.abs(m.top - b.bottom), Math.abs(b.top - m.top - m.height)) <= 12;
	const aligned = Math.abs(m.left - b.left) <= 2 || Math.abs(m.left + m.width - b.right) <= 2;
	return inside && near && aligned;
};

/** Whether the layer stands above its button first. */
const upward = (menu) => getComputedStyle(menu).getPropertyValue('--redz-above').trim() === '1';

/** Keeps a list above its field in what a phone's keyboard leaves of the window over the field, two rows at least. */
const fit = (menu, button) => {
	const room = roomNow();
	const high = room === null || !upward(menu) ? 0 : button.getBoundingClientRect().top + boxShift() - room.top - 2 * GAP;
	if (high >= ROWS) {
		menu.style.setProperty('max-block-size', Math.floor(high) + 'px');
		fitted.add(menu);
	} else if (fitted.delete(menu)) {
		menu.style.removeProperty('max-block-size');
	}
};

/** Places the menu by script: below the button (a tooltip, and a layer whose --redz-above is 1, above it) or on the
 *  other side when only there it fits; its inline end edge on the button's (its start edge for .menu-start, a
 *  combobox's panel, a date input's month, a popover and a tooltip), the other edge when that one leaves the
 *  viewport; always inside the viewport. It is measured in the viewport's corner first, as its width depends on the
 *  room where it stands. */
const place = (menu, button) => {
	menu.style.removeProperty('margin');
	const style = getComputedStyle(menu);
	const gap = parseFloat(style.marginBlockStart) || 0;
	const tooltip = menu.classList.contains('tooltip');
	const up = tooltip || upward(menu);
	const end = (tooltip || menu.matches('.menu-start, .combobox-menu, .date-input-menu, .popover')) === (style.direction === 'rtl');
	for (const [property, value] of [['position-area', 'none'], ['position-try-fallbacks', 'none'], ['inset', 'auto'], ['top', '0px'], ['left', '0px'], ['margin', '0']]) {
		menu.style.setProperty(property, value);
	}
	const width = menu.offsetWidth;
	const height = menu.offsetHeight;
	const b = button.getBoundingClientRect();
	const room = document.documentElement.clientWidth;
	const below = b.bottom + boxShift() + gap;
	const above = b.top + boxShift() - gap - height;
	let top = up ? above : below;
	if (up && top < 0 && below + height <= innerHeight) {
		top = below;
	} else if (!up && top + height > innerHeight && above >= 0) {
		top = above;
	}
	let left = end ? b.right - width : b.left;
	if (left < 0 || left + width > room) {
		left = end ? b.left : b.right - width;
	}
	menu.style.setProperty('top', Math.max(0, Math.min(top, innerHeight - height)) + 'px');
	menu.style.setProperty('left', Math.max(0, Math.min(left, room - width)) + 'px');
	menu.dataset.placed = 'script';
};

/** Hands the menu back to the stylesheet. */
const unplace = (menu) => {
	for (const property of overrides) {
		menu.style.removeProperty(property);
	}
	delete menu.dataset.placed;
};

/** Checks every open menu that has a box and places by script the ones the engine did not put beside their button; a
 *  sheet stands where the stylesheet puts it. */
const watch = () => {
	frame = 0;
	for (const [menu, button] of open) {
		fit(menu, button);
		if (sheeted(menu)) {
			if (menu.dataset.placed === 'script') {
				unplace(menu);
			}
		} else if (menu.offsetWidth > 0 && (!anchors || menu.dataset.placed === 'script' || !wellPlaced(menu, button))) {
			place(menu, button);
		}
	}
};

/** Runs the check in the next frame, before it is painted. */
const schedule = () => {
	if (frame === 0 && open.size > 0) {
		frame = requestAnimationFrame(watch);
	}
};

const sized = new ResizeObserver(schedule);

/** Keeps the open menu beside what it stands by, placing it by script where the engine does not. */
export const follow = (menu, button) => {
	open.set(menu, button);
	sized.observe(menu);
	sized.observe(button);
	schedule();
};

/** The button of the menu or the popover that closed just now, or null. */
export const leftNow = () => left;

document.addEventListener('click', (event) => {
	invoker = event.target instanceof Element ? event.target.closest('button[commandfor], button[popovertarget]') : null;
}, true);

document.addEventListener('beforetoggle', (event) => {
	const menu = event.target;
	if (!(menu instanceof HTMLElement) || !['menu', 'popover', 'tooltip'].some((name) => menu.classList.contains(name))) {
		return;
	}
	if (event.newState !== 'open') {
		if (open.has(menu)) {
			if (!menu.classList.contains('tooltip')) {
				left = open.get(menu);
				setTimeout(() => {
					left = null;
				});
			}
			sized.unobserve(open.get(menu));
			sized.unobserve(menu);
			open.delete(menu);
		}
		return;
	}
	unplace(menu);
	const button = buttonOf(menu);
	if (button !== null) {
		// A date input's typed face, or its face of a day and its time, stands for the button that opened the months.
		follow(menu, menu.matches('.date-input-menu:is([data-typed], [data-timed])') ? button.closest('.date-input')?.querySelector(':scope > .date-input-face') ?? button : button);
	}
}, true);

addEventListener('scroll', schedule, {capture: true, passive: true});
addEventListener('resize', schedule, {passive: true});
watchKeyboard(schedule);
