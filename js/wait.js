// REDZ.UI, a question that waits: wait() holds a dialog open while the page carries out its answer - the pressed
// button busy, the dialog's other buttons unavailable, its body inert, Escape, Android's Back and a click outside held:
// a second Back in a row closes a dialog whatever its page says, and it opens again at once. Resolved, the
// dialog closes with the button's value; refused with words, a danger alert with them stands right above the footer,
// said at once, and the buttons wake with the focus still on the pressed one. A dialog closed meanwhile by code aborts
// the signal, and a refusal that comes after it is a danger toast. A form with method="dialog" in a dialog fires the
// cancelable redz:save {form, data, submitter, signal} on its submit (js/answer.js): answered with a promise, the
// dialog waits the same way; a tracked form's submit is js/track.js's, which waits by wait() too.
import {ask} from './answer.js';
import {busy} from './busy.js';
import {announce} from './say.js';
import {focus} from './focus.js';
import {toast} from './toast.js';

const waiting = new WeakSet();

/** Whether the dialog waits for its page now. */
export const waits = (dialog) => waiting.has(dialog);

/** Shows the page's words of a refusal right above the dialog's footer and says them at once. */
const refuse = (dialog, words) => {
	const box = Object.assign(document.createElement('div'), {className: 'alert alert-danger'});
	box.dataset.refusal = '';
	const icon = Object.assign(document.createElement('i'), {className: 'bi bi-x-octagon'});
	icon.setAttribute('aria-hidden', 'true');
	box.append(icon, Object.assign(document.createElement('div'), {textContent: words}));
	const body = [...dialog.querySelectorAll('.dialog-body')].at(-1);
	if (body !== undefined) {
		body.append(box);
	} else {
		(dialog.querySelector('.dialog-footer') ?? dialog.lastElementChild)?.before(box);
	}
	box.scrollIntoView({block: 'nearest'});
	announce(words, true);
};

/** Holds the dialog open while the promise runs for the pressed button; answers whether it closed by it. */
export const wait = (dialog, button, promise, controller) => {
	dialog.querySelectorAll('[data-refusal]').forEach((old) => old.remove());
	const others = [...dialog.querySelectorAll('button')].filter((one) => one !== button && one.closest('.dialog-body') === null && one.getAttribute('aria-disabled') !== 'true');
	const bodies = [...dialog.querySelectorAll('.dialog-body')].filter((body) => !body.inert);
	others.forEach((one) => one.setAttribute('aria-disabled', 'true'));
	bodies.forEach((body) => {
		body.inert = true;
	});
	const modal = dialog.matches(':modal');
	let forced = false;
	// Chrome lets a page cancel one close request per user activation, and neither Escape nor Back is one: the key itself is
	// held, and what a Back closed opens again before anyone hears of its close.
	const hold = (event) => {
		event.preventDefault();
		forced = event.target === dialog && !event.cancelable;
	};
	const still = (event) => event.key === 'Escape' && event.preventDefault();
	const closed = (event) => {
		if (event.target !== dialog) {
			return;
		}
		if (!forced) {
			controller.abort();
			return;
		}
		forced = false;
		event.stopImmediatePropagation();
		modal ? dialog.showModal() : dialog.show();
		focus(button);
	};
	waiting.add(dialog);
	dialog.addEventListener('cancel', hold);
	dialog.addEventListener('keydown', still);
	addEventListener('close', closed, true);
	const wake = () => {
		waiting.delete(dialog);
		dialog.removeEventListener('cancel', hold);
		dialog.removeEventListener('keydown', still);
		removeEventListener('close', closed, true);
		others.forEach((one) => one.removeAttribute('aria-disabled'));
		bodies.forEach((body) => {
			body.inert = false;
		});
	};
	return busy(button, Promise.resolve(promise)).then(() => {
		wake();
		if (dialog.open) {
			dialog.close(button.value);
		} else if (forced) {
			dialog.returnValue = button.value;
		}
		return true;
	}, (reason) => {
		wake();
		const words = reason instanceof Error ? reason.message : String(reason ?? '');
		if (words === '' || reason?.name === 'AbortError') {
			return false;
		}
		if (dialog.open) {
			refuse(dialog, words);
		} else {
			toast({tone: 'danger', text: words});
		}
		return false;
	});
};

document.addEventListener('submit', (event) => {
	const form = event.target;
	const dialog = form instanceof HTMLFormElement && form.method === 'dialog' ? form.closest('dialog') : null;
	if (dialog === null || !dialog.open || form.matches('form[data-track]')) {
		return;
	}
	const submitter = event.submitter ?? form.querySelector('button[type="submit"], button:not([type])');
	const controller = new AbortController();
	const [taken, answer] = ask(form, 'redz:save', {form, data: new FormData(form, event.submitter ?? null), submitter, signal: controller.signal});
	if (taken || answer !== null) {
		event.preventDefault();
	}
	if (answer !== null && submitter !== null) {
		wait(dialog, submitter, answer, controller);
	}
});
