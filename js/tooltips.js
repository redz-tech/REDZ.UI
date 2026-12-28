// REDZ.UI, tooltips from titles: inside an element with data-tooltips (<html> for the whole page) an element's own
// title shows as the library's tooltip - after a short hover by a mouse or a pen, data-tooltip-delay ms on that element
// or around it, 0 for none, at once on a keyboard's focus, but not when the focus comes back from a closed layer - and
// hides when the pointer or the focus leaves, on Escape, on a scroll that moves the element, or a click; a box
// elsewhere scrolling leaves it. The pointer may rest on a tooltip a mouse or a pen showed, or came onto the element
// of; one a keyboard's focus or a tap showed lets a press through to what lies under it. After a touch a mouse's hover
// counts once the mouse moves: the engine's own hover where a finger lifted, as the page moves under it, shows nothing.
// While hovered, the title is held back so the browser does not show its own as well; an element whose only name was
// its title is named by it meanwhile. The tooltip is hidden from screen readers: they say the title already.
// A tap or a click on a control that cannot run (aria-disabled) shows its title for three seconds and says it.
import {boxShift} from './box-shift.js';
import {announce} from './say.js';

const DELAY = 400;
const TAPPED = 3000;
let tip = null;
let shown = null;
let pending = null;
let timer = 0;
let placed = null;
let touched = false;
const held = new WeakMap();

/** The element whose title the node shows, inside data-tooltips; null when none. An iframe's title is its name. */
const ownerOf = (node) => {
	for (let one = node instanceof Element ? node : null; one !== null; one = one.parentElement) {
		if (one.hasAttribute('title') || held.has(one)) {
			return one.localName !== 'iframe' && one.closest('[data-tooltips]') !== null && !(tip?.contains(one) ?? false) ? one : null;
		}
	}
	return null;
};

/** The one tooltip of the page, made at its first use. */
const tooltip = () => {
	if (tip === null) {
		tip = Object.assign(document.createElement('div'), {className: 'tooltip', id: 'redz-tooltip'});
		tip.popover = 'manual';
		tip.setAttribute('role', 'tooltip');
		tip.setAttribute('aria-hidden', 'true');
		tip.addEventListener('pointerleave', (event) => {
			if (shown !== null && !shown.contains(event.relatedTarget)) {
				hide();
			}
		});
	}
	if (!tip.isConnected) {
		document.body.append(tip);
	}
	return tip;
};

/** Takes the title off while the pointer is on the element, naming it by the title when that was its only name. */
const hold = (owner) => {
	const title = owner.getAttribute('title');
	if (title === null || held.has(owner)) {
		return;
	}
	const named = owner.hasAttribute('aria-label') || owner.hasAttribute('aria-labelledby') || owner.textContent.trim() !== '';
	held.set(owner, {title, named});
	owner.removeAttribute('title');
	if (!named) {
		owner.setAttribute('aria-label', title);
	}
};

/** Gives the element its title back, unless the page gave it a new one meanwhile. */
const release = (owner) => {
	const was = held.get(owner);
	if (was === undefined) {
		return;
	}
	held.delete(owner);
	if (!owner.hasAttribute('title')) {
		owner.setAttribute('title', was.title);
	}
	if (!was.named) {
		owner.removeAttribute('aria-label');
	}
};

/** Shows the tooltip above the element, or below where there is no room, its start edge on the element's; on a folded
 *  rail, beside it. The script places it, so none of the tooltip's anchor rules run on it. It takes the pointer only
 *  when a pointer showed it. */
const show = (owner, pointer = false) => {
	const words = (held.get(owner)?.title ?? owner.getAttribute('title') ?? '').trim();
	pending = null;
	if (words === '') {
		return;
	}
	const one = tooltip();
	one.textContent = words;
	if (!one.matches(':popover-open')) {
		one.showPopover();
	}
	Object.assign(one.style, {margin: '0', positionArea: 'none', positionTryFallbacks: 'none', pointerEvents: pointer ? '' : 'none'});
	shown = owner;
	const box = owner.getBoundingClientRect();
	placed = box;
	const rtl = getComputedStyle(owner).direction === 'rtl';
	const width = one.offsetWidth;
	const height = one.offsetHeight;
	const beside = owner.closest('[data-folded]') !== null;
	const start = beside ? (rtl ? box.left - width - 6 : box.right + 6) : (rtl ? box.right - width : box.left);
	one.style.top = boxShift() + (beside ? box.top + (box.height - height) / 2 : (box.top - height - 6 >= 4 ? box.top - height - 6 : box.bottom + 6)) + 'px';
	one.style.left = Math.min(Math.max(4, start), document.documentElement.clientWidth - width - 4) + 'px';
};

/** Hides the tooltip, stops a wait for one, and gives the titles back. */
const hide = () => {
	clearTimeout(timer);
	for (const owner of [shown, pending]) {
		if (owner !== null) {
			release(owner);
		}
	}
	shown = null;
	pending = null;
	if (tip?.matches(':popover-open')) {
		tip.hidePopover();
	}
};

/** Whether the pointer is a finger's, or the mouse's that a touch left where it lifted: the engine's own hover there, as
 *  the page moves under it, is no person's. */
const touchOf = (event) => event.pointerType === 'touch' || (touched && event.pointerType === 'mouse');

/** A mouse or a pen on a title: its tooltip after the wait. */
const over = (event) => {
	const owner = touchOf(event) ? null : ownerOf(event.target);
	if (owner !== null && owner === shown) {
		tip.style.pointerEvents = '';
	}
	if (owner === null || owner === shown || owner === pending) {
		return;
	}
	hide();
	hold(owner);
	pending = owner;
	placed = owner.getBoundingClientRect();
	const wait = owner.closest('[data-tooltip-delay]')?.dataset.tooltipDelay ?? DELAY;
	if (+wait === 0) {
		show(owner, true);
	} else {
		timer = setTimeout(() => show(owner, true), +wait);
	}
};

document.addEventListener('pointerover', over);
// The mouse's first move of its own after a touch hovers what it is on.
document.addEventListener('pointermove', (event) => {
	if (touched && event.pointerType !== 'touch' && (event.movementX !== 0 || event.movementY !== 0)) {
		touched = false;
		over(event);
	}
});

document.addEventListener('pointerup', (event) => {
	const owner = ownerOf(event.target);
	if (owner === null || !owner.matches('[aria-disabled="true"]')) {
		return;
	}
	hide();
	const words = owner.getAttribute('title') ?? '';
	if (event.pointerType !== 'touch') {
		hold(owner);
	}
	show(owner, event.pointerType !== 'touch');
	announce(words);
	timer = setTimeout(hide, TAPPED);
});

document.addEventListener('pointerout', (event) => {
	const owner = touchOf(event) ? null : ownerOf(event.target);
	const into = event.relatedTarget;
	if (owner !== null && (owner === shown || owner === pending) && !owner.contains(into) && !(tip?.contains(into) ?? false)) {
		hide();
	}
});

/** Whether the focus left a popover or a dialog that has just closed: it came back to the element that opened it. */
const cameBack = (event) => event.relatedTarget instanceof Element && event.relatedTarget.closest('[popover]:not(:popover-open), dialog:not([open])') !== null;

document.addEventListener('focusin', (event) => {
	const owner = ownerOf(event.target);
	if (owner !== null && owner === event.target && owner.matches(':focus-visible') && !cameBack(event)) {
		hide();
		show(owner);
	}
});

document.addEventListener('focusout', (event) => {
	if (shown !== null && event.target === shown) {
		hide();
	}
});

document.addEventListener('keydown', (event) => {
	if (event.key === 'Escape' && shown !== null) {
		if (shown.closest('[role="menu"]') === null && !(event.target instanceof Element && event.target.closest('[role="menu"]') !== null)) {
			event.preventDefault();
		}
		hide();
	}
}, true);

document.addEventListener('pointerdown', (event) => {
	touched = event.pointerType === 'touch';
	hide();
}, true);
addEventListener('scroll', () => {
	const box = (shown ?? pending)?.getBoundingClientRect();
	if (box !== undefined && (Math.abs(box.top - placed.top) >= 2 || Math.abs(box.left - placed.left) >= 2)) {
		hide();
	}
}, true);
addEventListener('resize', hide);
