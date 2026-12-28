// REDZ.UI, a press beside a layer that dims the page only closes it, as beside a modal dialog: the browser closes a
// popover by such a press and hands the press on to the page, and a popover's own ::backdrop takes none. So while a
// popover the browser closes itself - not popover="manual" - whose ::backdrop has a color is open, a phone's sidebar, a
// drawer, a sheet, a clear .layer-shield lies over the page, and over every popover and modal dialog open under it. It
// takes the press, over a frame too, and stays until its click is over; the focus goes back to the layer's button. A
// press on the backdrop of the dialog under the layer closes the layer alone too, not the dialog with it: it falls on the
// dialog itself where that holds its fixed parts, a size container before Firefox 133 and Safari 18.4, one with a
// transform anywhere. A layer that leaves the page as it is, a menu or a popover, closes as the browser has it.
import {focus} from './focus.js';

// A click comes this long after its press ends, at most, in ms.
const LATE = 700;
const CLEAR = /^transparent$|^rgba\(.*, 0\)$|\/ 0\)$/;
const UNDER = ':is(dialog:modal, [popover=""]:popover-open, [popover="auto"]:popover-open)';
const shields = new Map();
let pressed = false;
let late = 0;

/** Whether the layer dims the page and is closed by a press beside it. */
const dims = (layer) => layer.popover === 'auto' && !CLEAR.test(getComputedStyle(layer, '::backdrop').backgroundColor);

/** Whether the button can take the focus now: in sight, and in no layer that closed or is closing. */
const stands = (button) => button.checkVisibility() && button.closest('[popover]:not(:popover-open), dialog:not([open])') === null;

/** The buttons outside the layer that open it, the one that did first. */
const openersOf = (layer, {opener}) => [...(opener ? [opener] : []), ...(layer.id === '' ? [] : document.querySelectorAll(':is([commandfor="' + CSS.escape(layer.id) + '"], [popovertarget="' + CSS.escape(layer.id) + '"])'))].filter((button) => !layer.contains(button));

/** Takes away the shields of the layers that closed, unless a press beside them goes on. */
const lift = () => {
	for (const [layer, {boxes}] of pressed ? [] : shields) {
		if (!layer.matches(':popover-open') || !dims(layer)) {
			shields.delete(layer);
			boxes.forEach((box) => box.remove());
		}
	}
	if (shields.size === 0) {
		gone.disconnect();
	}
};
// An open layer the page takes out tells nobody.
const gone = new MutationObserver(lift);

const end = () => {
	clearTimeout(late);
	pressed = false;
	lift();
};

/** Ends a press beside the layer: closed, if the browser left it open, and the focus back on its button. */
const shut = (layer) => {
	const at = document.activeElement ?? document.body;
	if (layer.matches(':popover-open')) {
		layer.hidePopover();
	}
	// Several layers may have closed, one in another: the button of the innermost that is still there.
	if (at.contains(layer) || layer.contains(at)) {
		focus([...shields].reverse().flatMap(([one, own]) => openersOf(one, own)).find(stands), {preventScroll: true});
	}
	end();
};

/** Lays the shields of the layer that is about to open. */
const lay = (layer, opener) => {
	const boxes = [document.body, ...document.querySelectorAll(UNDER)].map((under) => {
		const box = Object.assign(document.createElement('div'), {className: 'layer-shield'});
		box.addEventListener('click', () => shut(layer));
		under.append(box);
		return box;
	});
	shields.get(layer)?.boxes.forEach((box) => box.remove());
	shields.set(layer, {boxes, opener});
};

document.addEventListener('beforetoggle', ({target, newState, source}) => {
	if (newState === 'open' && target instanceof HTMLElement && dims(target)) {
		lay(target, source);
		// Once it is open, or another listener kept it closed.
		setTimeout(() => {
			gone.observe(document.body, {childList: true, subtree: true});
			lift();
		});
	}
}, true);
document.addEventListener('toggle', lift, true);
addEventListener('resize', lift);
document.addEventListener('pointerdown', ({target}) => {
	clearTimeout(late);
	pressed = shields.size > 0 && target instanceof Element && target.matches('dialog, .layer-shield');
}, true);
document.addEventListener('click', (event) => {
	if (pressed && event.target instanceof HTMLDialogElement) {
		event.stopImmediatePropagation();
		shut([...shields.keys()].at(-1));
	}
}, true);
document.addEventListener('pointerup', () => {
	if (pressed) {
		late = setTimeout(end, LATE);
	}
}, true);
document.addEventListener('pointercancel', end, true);
document.addEventListener('cancel', (event) => {
	if (pressed && event.target instanceof HTMLDialogElement) {
		event.preventDefault();
		event.stopImmediatePropagation();
	}
}, true);
