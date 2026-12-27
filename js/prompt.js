// REDZ.UI, prompt: REDZ.ui.prompt() asks for one value in a modal dialog and answers it, or null - Escape and the cancel
// button answer null. The field takes the focus with its text selected; Enter answers once the field is valid - its
// required, pattern, type, minlength and maxlength held by the browser's own checks; the buttons' words come from the
// caller or the page's texts. A time is asked in the library's time input, a date or a day and its time in the calendar package's date-input
// when the page links it; a bound of today, now or a count of days from today counts in the page's time zone there. The
// dialog is removed when it closes, and the focus goes back where it was.
import {text} from './text.js';
import {focus} from './focus.js';

let made = 0;

/** Asks: {title, text, label, value, placeholder, type, inputmode, pattern, minlength, maxlength, min, max, required, ok, cancel, tone}; a promise of the value or null. */
export const prompt = ({title = '', text: detail = '', label = '', value = '', placeholder = '', type = 'text', inputmode = '', pattern = '', minlength = '', maxlength = '', min = '', max = '', required = false, ok = '', cancel = '', tone = 'primary'} = {}) => new Promise((answer) => {
	const id = 'redz-prompt-' + ++made;
	const dialog = Object.assign(document.createElement('dialog'), {className: 'dialog dialog-sm'});
	dialog.setAttribute('aria-labelledby', id + '-title');
	const header = Object.assign(document.createElement('div'), {className: 'dialog-header'});
	header.append(Object.assign(document.createElement('h2'), {className: 'dialog-title', id: id + '-title', textContent: title}));
	const body = Object.assign(document.createElement('div'), {className: 'dialog-body vstack gap-12'});
	if (detail !== '') {
		body.append(Object.assign(document.createElement('p'), {id: id + '-text', textContent: detail}));
		dialog.setAttribute('aria-describedby', id + '-text');
	}
	const field = Object.assign(document.createElement('div'), {className: 'vstack gap-4'});
	const input = Object.assign(document.createElement('input'), {className: 'form-control', id: id + '-field', type, value, placeholder, required, autocomplete: 'off', autofocus: true});
	if (pattern !== '') {
		input.pattern = pattern;
	}
	if (inputmode !== '') {
		input.inputMode = inputmode;
	}
	const kind = {time: 'time-input', date: 'date-input', 'datetime-local': 'date-input'}[type];
	const box = kind === undefined ? input : Object.assign(document.createElement('div'), {className: kind});
	if (box !== input) {
		box.append(input);
	}
	for (const [name, length] of [['minlength', minlength], ['maxlength', maxlength]]) {
		if (length !== '') {
			input.setAttribute(name, String(length));
		}
	}
	for (const [name, bound] of [['min', min], ['max', max]]) {
		if (bound !== '') {
			kind === 'date-input' && /^\s*(today|now|[+-]\d+)\s*$/.test(bound) ? box.setAttribute('data-' + name, bound) : input.setAttribute(name, bound);
		}
	}
	field.append(Object.assign(document.createElement('label'), {className: 'form-label', htmlFor: input.id, textContent: label || title}), box);
	body.append(field);
	const footer = Object.assign(document.createElement('div'), {className: 'dialog-footer'});
	const no = Object.assign(document.createElement('button'), {className: 'btn', type: 'button', textContent: cancel || text('confirm.cancel')});
	const yes = Object.assign(document.createElement('button'), {className: 'btn btn-' + tone, type: 'button', textContent: ok || text('confirm.ok')});
	const take = () => {
		if ([...field.querySelectorAll('input')].every((one) => one.reportValidity())) {
			required && input.value === '' ? focus(input) : dialog.close('ok');
		}
	};
	no.addEventListener('click', () => dialog.close());
	yes.addEventListener('click', take);
	field.addEventListener('keydown', (event) => {
		if (event.key === 'Enter' && !event.isComposing && event.target.matches('input')) {
			event.preventDefault();
			take();
		}
	});
	footer.append(no, yes);
	dialog.append(header, body, footer);
	dialog.addEventListener('close', () => {
		answer(dialog.returnValue === 'ok' ? input.value : null);
		dialog.remove();
	});
	document.body.append(dialog);
	// Selected before the dialog gives it the focus, so a screen reader hears the field, not a change of selection;
	// WebKit drops that selection on focus, so it comes once the field has been said. A box opens it once it has drawn
	// its field.
	const open = () => {
		const typed = input.selectionStart !== null;
		if (typed) {
			input.setSelectionRange(0, input.value.length);
		}
		dialog.showModal();
		const first = input.value;
		const dropped = () => first !== '' && input.selectionStart === input.selectionEnd;
		if (typed && dropped()) {
			setTimeout(() => document.activeElement === input && input.value === first && dropped() && input.select(), 300);
		}
	};
	kind === undefined ? open() : queueMicrotask(open);
});
