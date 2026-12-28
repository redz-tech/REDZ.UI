// REDZ.UI, dialogs: where the browser has no closedby (Chrome before 134, Firefox before 141, Safari), a press and a
// release on the backdrop of a modal dialog with closedby="any" ask it to close, as the attribute does. As a layer
// opens, data-page-fits on the root says the page is no taller than the window: the scroll lock keeps no room for a
// scrollbar the page did not have. A dialog a menu's item opens by a script closes that menu, and the browser would give
// the focus back to the item, gone with it: the menu's button takes it. Safari closes such a layer without its
// beforetoggle and toggle (WebKit 334957), so its button went on saying it is open: they are sent for it.
import {focus} from './focus.js';
import {leftNow} from './menu-place.js';

const root = document.documentElement;
const backs = new WeakMap();
const layers = new Set();
const fits = () => root.toggleAttribute('data-page-fits', root.scrollHeight <= root.clientHeight);

/** Sends the closing events of the layers that closed without them, the last opened first. */
const tell = () => {
	for (const layer of [...layers].reverse()) {
		if (!layer.matches(':popover-open')) {
			layers.delete(layer);
			for (const type of layer.isConnected ? ['beforetoggle', 'toggle'] : []) {
				layer.dispatchEvent(new ToggleEvent(type, {oldState: 'open', newState: 'closed'}));
			}
		}
	}
};

new MutationObserver((records) => {
	fits();
	tell();
	for (const {target} of leftNow() === null ? [] : records) {
		if (target instanceof HTMLDialogElement && target.open) {
			backs.set(target, leftNow());
		}
	}
}).observe(root, {subtree: true, attributes: true, attributeFilter: ['open']});
document.addEventListener('beforetoggle', ({target, newState}) => {
	fits();
	if (newState !== 'open') {
		layers.delete(target);
	} else if (!(target instanceof HTMLDialogElement)) {
		layers.add(target);
	}
}, true);
document.addEventListener('close', (event) => {
	const back = backs.get(event.target);
	const at = document.activeElement ?? document.body;
	backs.delete(event.target);
	// The item may hold the focus a moment more, while its closed menu fades.
	if (back !== undefined && (at === document.body || event.target.contains(at) || at.closest('[popover]:not(:popover-open)') !== null)) {
		focus(back, {preventScroll: true});
	}
}, true);

if (!('closedBy' in HTMLDialogElement.prototype)) {
	/** The modal dialog with closedby="any" whose backdrop the point lies on, or null. */
	const backdropOf = (event) => {
		const dialog = event.target;
		if (!(dialog instanceof HTMLDialogElement) || !dialog.matches(':modal') || dialog.getAttribute('closedby') !== 'any') {
			return null;
		}
		const box = dialog.getBoundingClientRect();
		return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom ? null : dialog;
	};
	let pressed = null;
	document.addEventListener('pointerdown', (event) => {
		pressed = backdropOf(event);
	}, true);
	document.addEventListener('click', (event) => {
		const dialog = backdropOf(event);
		if (dialog === null || dialog !== pressed) {
			return;
		}
		if (typeof dialog.requestClose === 'function') {
			dialog.requestClose();
		} else if (dialog.dispatchEvent(new Event('cancel', {cancelable: true}))) {
			dialog.close();
		}
	});
}
