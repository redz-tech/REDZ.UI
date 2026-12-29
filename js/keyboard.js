// REDZ.UI, the on-screen keyboard: while it covers the bottom of the window, data-keyboard stands on the root for any
// stylesheet to ask. A browser keeps the page's height under it, so a modal dialog, drawer or palette with the focus
// in it takes the room left above, by --redz-dialog-room and --redz-dialog-shift on it, the page behind it stays where
// it was, and the field in use is brought into view once - a redraw that focuses the same field again, by its id or
// name, moves nothing. With dialogs one over another only the one with the focus is fitted. Below 240 px of room, a
// phone on its side, the browser moves the page as it does without the script. A combobox's sheet takes the room the
// same way: with its dialog, or by itself on a page and where the dialog has too little. A page zoomed by the fingers
// is no keyboard. As it goes, iOS is made to take the stuck parts' new places for its taps. What else stands by the
// keyboard, the notices (js/toast.js), asks roomNow() and watchKeyboard().
import {sheeted} from './sheet.js';
import {typed} from './focus.js';
import {afterPress, pressNow} from './press.js';

const LAYER = ':is(.dialog, .drawer, .palette):modal';
const SHEET = '.combobox-menu:popover-open';
const BODY = '.dialog-body, .drawer-body';
const KEYBOARD = 120;
const LEAST = 240;
const EDGE = 12;
const RISE = 400;
const IOS = CSS.supports('-webkit-touch-callout', 'none');
const root = document.documentElement;
// Safari from 26 floats its address over the keyboard, and the last 16 px of the room above it take no touch.
const KEPT = IOS && 'anchorName' in root.style && !navigator.standalone ? 18 : 0;
const view = globalThis.visualViewport;
let open = false;
let layer = null;
let home = 0;
let shown = null;
let later = 0;
const watchers = [];

/** Calls back as the keyboard rises, goes or changes its height, as the room over it moves, and as a field takes the focus. */
export const watchKeyboard = (tell) => watchers.push(tell);

const tellAll = () => watchers.forEach((tell) => tell());

/** The room the keyboard leaves: how far from the window's top and from its end it lies, its height, and whether it is too
	little to fit anything in; null while there is no keyboard. */
export const roomNow = () => (open ? {top: view.offsetTop, end: root.clientHeight - view.offsetTop - view.height, height: view.height, tight: view.height * Math.max(1, view.scale) < LEAST} : null);

/** The layer to fit in the room: the dialog with the focus, else the sheet with it; the last one while nothing has it. */
const layerNow = (room) => {
	const at = document.activeElement;
	const part = at === null || at === document.body ? layer : at;
	const dialog = room < LEAST ? null : part?.closest(LAYER);
	const sheet = part?.closest(SHEET);
	return dialog ?? (sheet && sheeted(sheet) ? sheet : null);
};

/** Puts the page behind the dialog back where it was, and the dialog into the view: iOS may keep the view shifted inside
	the page's window, which moves the dialog and not the page. */
const hold = () => {
	const zoomed = Math.abs(view.scale - 1) > 0.01;
	if (!zoomed && Math.abs(scrollY - home) > 1) {
		scrollTo({left: scrollX, top: home, behavior: 'instant'});
	}
	layer?.style.setProperty('--redz-dialog-shift', (zoomed ? 0 : Math.round(view.offsetTop)) + 'px');
};

/** Whether something from the element up to the dialog scrolls, or is dragged itself. */
const drags = (element) => {
	for (let box = element; box !== null; box = box === layer ? null : box.parentElement) {
		const style = getComputedStyle(box);
		if (box.matches('[type="range"]') || (box.scrollHeight > box.clientHeight && /auto|scroll/.test(style.overflowY)) || (box.scrollWidth > box.clientWidth && /auto|scroll/.test(style.overflowX))) {
			return true;
		}
	}
	return false;
};

/** Stops one finger's drag on what does not scroll: it would move the page behind. */
const stop = (event) => {
	clearTimeout(later);
	if (event.cancelable && event.touches.length === 1 && event.target instanceof Element && !drags(event.target)) {
		event.preventDefault();
	}
};

/** Brings the field into the body it scrolls in, when a part of it is out of sight. By the place, not by the way to it:
	Safari 26 goes a scrollBy() twice here. */
const bring = (field, body) => {
	const at = field.getBoundingClientRect();
	const box = body.getBoundingClientRect();
	const by = at.bottom > box.bottom - EDGE ? at.bottom - box.bottom + EDGE : Math.min(0, at.top - box.top - EDGE);
	if (by !== 0 && at.height < box.height) {
		body.scrollTo({top: body.scrollTop + by, behavior: 'instant'});
	}
};

/** Brings the field in use into sight, once for each field: now, and as the keyboard has risen, since Safari may scroll
	the body itself in between; a finger's drag calls the second off. A field a press gave the focus to is brought after
	its click, and a button, a check or a select not at all: the finger found it. */
const show = () => {
	const field = document.activeElement;
	const body = field?.closest(BODY) ?? null;
	const key = field?.id || field?.getAttribute('name') || field;
	if (key === shown || body === null || field.closest('[popover]') !== null) {
		return;
	}
	shown = key;
	clearTimeout(later);
	if (pressNow() !== null && !typed(field)) {
		return;
	}
	const now = () => layer !== null && field === document.activeElement && bring(field, body);
	afterPress(now);
	later = setTimeout(() => afterPress(now), RISE);
};

/** iOS takes taps for a stuck part - a save bar, a header - at the place it had over the keyboard until the page scrolls,
	and gives those at its new place to what lies under it, or goes on painting it at the old one: the page goes a pixel
	away and back. */
const refresh = () => {
	const top = scrollY;
	for (const at of [top > 0 ? top - 1 : 1, top]) {
		scrollTo({left: scrollX, top: at, behavior: 'instant'});
	}
};

const update = () => {
	const room = Math.round(view.height * Math.max(1, view.scale));
	const held = layer !== null;
	const was = open;
	open = root.clientHeight - room > KEYBOARD;
	root.toggleAttribute('data-keyboard', open);
	const next = open ? layerNow(room) : null;
	if (next !== layer) {
		layer?.style.removeProperty('--redz-dialog-room');
		layer?.style.removeProperty('--redz-dialog-shift');
		layer = next;
		shown = null;
		removeEventListener('touchmove', stop);
		if (layer !== null) {
			addEventListener('touchmove', stop, {passive: false});
		}
	}
	if (layer !== null) {
		layer.style.setProperty('--redz-dialog-room', room - KEPT + 'px');
		show();
	}
	if (held || layer !== null) {
		hold();
	}
	if (IOS && was && !open) {
		refresh();
	}
	tellAll();
};

if (view) {
	view.addEventListener('resize', update);
	const still = () => layer !== null && hold();
	view.addEventListener('scroll', () => {
		still();
		if (open) {
			tellAll();
		}
	});
	addEventListener('scroll', still);
	addEventListener('focusin', () => {
		if (layer === null) {
			home = scrollY;
		}
		if (open) {
			update();
		}
	});
}
