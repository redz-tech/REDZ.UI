// REDZ.UI, the first focus of an opening layer: a dialog or a popover opened by a tap whose first focus falls on a
// select or a native date takes that focus itself and gives it to the field a task later. At once an iPhone opens the
// field's own menu with the layer, and the next tap only closes that menu (js/focus.js). Where dialogs have no
// beforetoggle, Safari before 26, whoever of the library's scripts opens one calls lend() first.
import {focus, springs} from './focus.js';

const TAKES = ':is(a[href], button, input:not([type="hidden"]), select, summary, textarea, [contenteditable], [tabindex])';

/** Whether the part shows once the layer does. */
const shows = (part, layer) => part === layer || (getComputedStyle(part).display !== 'none' && shows(part.parentElement, layer));

/** Lends the first focus of the layer about to open to the layer itself, where it would open a field's own menu. */
export const lend = (layer) => {
	if (layer.autofocus || ![...layer.querySelectorAll('select, input')].some(springs)) {
		return;
	}
	const parts = [...layer.querySelectorAll('[autofocus]'), ...(layer instanceof HTMLDialogElement ? layer.querySelectorAll(TAKES) : [])];
	const first = parts.find((part) => !part.matches(':disabled, [inert], [inert] *') && shows(part, layer));
	if (first !== undefined && springs(first)) {
		layer.autofocus = true;
		setTimeout(() => {
			layer.autofocus = false;
		});
		focus(first);
	}
};

document.addEventListener('beforetoggle', (event) => {
	if (event.newState === 'open') {
		lend(event.target);
	}
}, true);
