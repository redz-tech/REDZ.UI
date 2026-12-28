// REDZ.UI, tracked forms: a form with data-track keeps what it held one task after DOMContentLoaded - after the page's
// own scripts, a mask's formatting too - or one task after it lands later, and compares every field with it: a radio
// group, checkboxes or other fields of one name, a select multiple and a combobox's list count as one field, disabled
// ones too, and a value typed back is no change; words typed in a chips field's entry and not yet taken are a change of
// that field. A changed field wears data-changed - the control, a check's .form-check row, a combobox's face, a chips field's box, a
// time input's frame, a date input's face - and so do its form and the tab of every pane that holds it. The page's
// tracked forms outside a dialog share one save bar, the page's .save-bar[data-track] or one made at the end of
// .app-main, which names the changes in the page's words, stays at rest while such a form is in view and, shown, puts
// its height on the root as --redz-save-bar-height, so a field the keys reach stands above it; Save and Discard are
// never disabled and say when there is nothing to do, Save takes Control+S and Meta+S, and says the words of
// data-track-save while the form that carries it is the only changed one. The page's own buttons in its .save-bar stand
// after Save; while a primary one of them shows, Save is a plain button, and its icon alone where they would not fit one
// row. Every save - the bar's, a question's Save and go, REDZ.ui.track.save(form, button), whose button shows it is busy
// and is the submitter - takes the words left in the chips fields' entries first, and a refused
// one holds it, then fires the cancelable redz:save on each changed form in turn - {form, changed: [{name, label, was,
// now}], data, submitter, signal}, a combobox's change with wasLabel and nowLabel too - and, answered with a promise,
// what was sent becomes the saved state once it resolves, then redz:saved {form, value}, and the fields the bar's save
// took flash (js/flash.js); a refusal {message, fields} marks each named field under its control - {text, stored} offers
// Keep mine and Take saved, a combobox's stored a value or {value, label} - and reveals the first, opening its way:
// tabs, folds, until-found regions, --toggle rows, closed dialogs by their openers. A hidden
// value a control of the page's own writes shows both on that control, the nearest group round it inside its
// .form-field, which wears data-changed and data-refused; the sentence of a field the page does not show joins the
// refusal's message, and a refusal without a word says the page's own. Left alone,
// a lone changed form is submitted as usual. A form in a dialog saves by its own button (js/wait.js), which takes
// Control+S when it is the form's only one; of several, the page names one by
// aria-keyshortcuts. Discard puts the saved values back, each with input and change, empties the chips fields' entries,
// fires redz:discard and offers Undo, which brings all of it back, until the next edit or ten seconds. While anything
// is changed, a link that leaves the page, a tab whose pane holds a changed form and a dialog's cancel or close ask
// first - Save and go, Discard, Stay -, REDZ.ui.track.leave() asks the same for a script, and the browser's own question
// guards the rest. A textarea[data-secret] or input[type=password][data-secret] keeps the stored value while it is
// empty; a button with command="--clear" for it and data-clear empties and disables it, and the form then sends that
// name as 1.
import {ask} from './answer.js';
import {busy} from './busy.js';
import {left, settle} from './chip-input.js';
import {labelsFor, learn, setList} from './combobox.js';
import {confirm} from './confirm.js';
import {flash} from './flash.js';
import {announce} from './say.js';
import {selectTab} from './tabs.js';
import {isSecret} from './password.js';
import {locales, text, textCount} from './text.js';
import {toast} from './toast.js';
import {wait, waits} from './wait.js';
import {fieldIn} from './field-in.js';
import {focus} from './focus.js';
import {lend} from './first-focus.js';

const FORM = 'form[data-track]';
const ENTRY = '.chip-input > .form-ghost';
const GROUP = ':is(fieldset, [role="group"]):not(.form-control, .chip-input)';
const REFUSED = '[aria-invalid="true"], [data-refused]';
const KEYS = 'Control+S Meta+S';
const CLEAR = '--clear';
const CLEARED = '\u0000';
const PLAIN = /^(button|submit|reset|image|file)$/;
const SHOWN = 10000;
const NOTE = 3000;
const ROOM = '--redz-save-bar-height';
const EDGE = 12;
let tall = 0;
let wide = 0;
let latest = null;
// The bar's height for the page; as it grows at an edit, the page goes up by what the bar newly covers of the edited field.
const sized = new ResizeObserver(([entry]) => {
	const size = entry.target.isConnected ? entry.borderBoxSize[0].blockSize : 0;
	if (size > 0 && entry.borderBoxSize[0].inlineSize !== wide) {
		wide = entry.borderBoxSize[0].inlineSize;
		requestAnimationFrame(fitBar);
	}
	size > 0 ? document.documentElement.style.setProperty(ROOM, size + 'px') : document.documentElement.style.removeProperty(ROOM);
	const grown = size - tall;
	tall = size;
	if (grown > 0 && latest?.isConnected) {
		const [face, top] = [faceOf(latest).getBoundingClientRect(), entry.target.getBoundingClientRect().top];
		const by = Math.min(grown, face.bottom + EDGE - top);
		// A tall field that went on under the bar before stays where it is: enough of it shows.
		if (by > 0 && (face.bottom <= top + grown || Math.abs(top - face.top) < grown)) {
			scrollTo({left: scrollX, top: scrollY + by, behavior: 'instant'});
		}
	}
});

const saved = new WeakMap();
const undos = new WeakMap();
const flags = new WeakMap();
const kept = new WeakSet();
const sent = new WeakSet();
const marks = new WeakMap();
const told = new Set();
let bar = null;
let saving = null;
let refusal = null;
let note = '';
let savedAt = '';
let undoing = false;
let quiet = false;
let revealing = false;
let leaving = false;
let guarded = false;
let made = 0;
const timers = {note: 0, saved: 0, undo: 0};

const lang = () => document.documentElement.lang || 'en';
const textOf = (node) => node === null || node === undefined ? '' : node.textContent.replace(/\s+/g, ' ').trim();
const same = (one, other) => JSON.stringify(one) === JSON.stringify(other);
const tag = (name, className = '') => Object.assign(document.createElement(name), className === '' ? {} : {className});
const glyph = (name) => {
	const icon = tag('i', 'bi ' + name);
	icon.setAttribute('aria-hidden', 'true');
	return icon;
};

/** The button that clears a secret field, or null. */
const clearOf = (field) => field.id === '' ? null : document.querySelector('[command="' + CLEAR + '"][commandfor="' + CSS.escape(field.id) + '"]');

/** The page's own control that writes a hidden value: the nearest group round it inside its .form-field, or null. */
const groupOf = (hidden) => {
	const group = hidden.closest(GROUP);
	return hidden.closest('.form-field')?.contains(group) ? group : null;
};

/** What shows a control's change and its refusal: a combobox's face for its list, a chips field's box, a time input's
 *  frame, a date input's face or the page's own group for its hidden value, a check's row for a check. */
const faceOf = (control) => {
	if (control.getAttribute('role') === 'listbox') {
		const panel = control.closest('[popover]');
		return panel === null ? control : document.querySelector('.combobox-toggle[commandfor="' + CSS.escape(panel.id) + '"]') ?? control;
	}
	if (control.type === 'hidden') {
		return control.closest('.chip-input') ?? control.parentElement.querySelector(':scope.time-input > .time-input-face, :scope.date-input > .date-input-face') ?? groupOf(control) ?? control;
	}
	return control.type === 'checkbox' || control.type === 'radio' ? control.closest('.form-check') ?? control : control;
};

/** What a refusal marks: a combobox's face for its list, a chips field's box, a time input's frame, a date input's face
 *  or the page's own group for its value, else the control itself. */
const targetOf = (control) => control.getAttribute('role') === 'listbox' || control.type === 'hidden' ? faceOf(control) : control;

/** What a target's words are read with: a chips field's entry for its box, a time input's hours for its frame, a typed
 *  period's start for its frame, else the target. */
const entryOf = (target) => target.matches('.chip-input, .time-input-face, div.date-input-typed') ? target.querySelector(':scope > :is(.form-ghost, .time-input-part, .date-input-part)') ?? target : target;

/** What takes a target's focus: what its words are read with, a group's first field in its place. */
const landOf = (target) => {
	const entry = entryOf(target);
	return entry.matches('fieldset, [role="group"]') ? fieldIn(entry) ?? entry : entry;
};

/** Whether a control has nothing on the page to show it: a hidden field that no chips field, time input, date input nor
 *  group of the page's own draws. */
const unseen = (control) => targetOf(control).type === 'hidden';

/** The fields of a form by name: their kind and controls, a combobox's list standing for the hidden fields it writes, a
 *  checkbox or a radio group for the hidden field of its name that sends a value while none is checked - the field's
 *  partner; several of one name are one field, its value the list of theirs. */
const fieldsOf = (form) => {
	const fields = new Map();
	for (const control of form.elements) {
		const usable = control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement;
		if (!usable || control.name === '' || PLAIN.test(control.type) || kept.has(control) || control.closest('.combobox-menu, [data-track="off"], [data-apply]') !== null) {
			continue;
		}
		const kind = control.type === 'radio' || control.type === 'checkbox' ? control.type : control instanceof HTMLSelectElement && control.multiple ? 'many' : isSecret(control) && 'secret' in control.dataset ? 'secret' : 'one';
		const field = fields.get(control.name) ?? {name: control.name, kind, controls: []};
		field.controls.push(control);
		fields.set(control.name, field);
	}
	for (const list of form.querySelectorAll('[role="listbox"][data-name]')) {
		if (fields.get(list.dataset.create)?.kind !== 'list') {
			fields.delete(list.dataset.create);
		}
		if (list.closest('[data-track="off"]') === null) {
			fields.set(list.dataset.name, {name: list.dataset.name, kind: 'list', controls: [list]});
		}
	}
	for (const field of fields.values()) {
		const boxes = field.controls.filter((control) => control.type === 'checkbox' || control.type === 'radio');
		const partner = field.controls.find((control) => control.type === 'hidden');
		if (boxes.length > 0 && partner !== undefined && field.controls.every((control) => control.type === boxes[0].type || control.type === 'hidden')) {
			Object.assign(field, {kind: boxes[0].type, controls: boxes, partner});
		} else if (field.kind === 'one' && field.controls.length > 1) {
			field.kind = 'several';
		}
	}
	return fields;
};

/** What a field sends: a string, a list for a kind that sends several, null for nothing. */
const valueOf = (field) => {
	const [first] = field.controls;
	if (field.kind === 'list') {
		const scope = first.closest('[popover], dialog') ?? first.parentElement;
		const held = [...scope.querySelectorAll('input[type="hidden"]')].filter((one) => one.name === first.dataset.name || ('create' in first.dataset && one.name === first.dataset.create)).map((one) => one.value);
		return first.getAttribute('aria-multiselectable') === 'true' ? held : held[0] ?? null;
	}
	if (field.kind === 'radio') {
		return (field.controls.find((one) => one.checked) ?? field.partner)?.value ?? null;
	}
	if (field.kind === 'checkbox') {
		const checked = field.controls.filter((one) => one.checked).map((one) => one.value);
		const on = checked.length === 0 && field.partner !== undefined ? [field.partner.value] : checked;
		return field.controls.length > 1 || field.name.endsWith('[]') ? on : on[0] ?? null;
	}
	if (field.kind === 'many') {
		return [...first.selectedOptions].map((option) => option.value);
	}
	if (field.kind === 'secret') {
		return clearOf(first)?.getAttribute('aria-pressed') === 'true' ? CLEARED : first.value;
	}
	return field.kind === 'several' ? field.controls.map((one) => one.value) : first.value;
};

/** The accessible name of a control or a group: aria-labelledby, aria-label, its label or legend. */
const nameOf = (element) => {
	const by = element.getAttribute('aria-labelledby');
	if (by !== null) {
		return by.split(/\s+/).map((id) => textOf(document.getElementById(id))).filter((words) => words !== '').join(' ');
	}
	if (element.hasAttribute('aria-label')) {
		return element.getAttribute('aria-label').trim();
	}
	return element instanceof HTMLFieldSetElement ? textOf(element.querySelector(':scope > legend')) : textOf(element.labels?.[0]);
};

/** A field's words for the bar: data-track-label, else the name of its control, its group or its combobox's face. */
const labelOf = (field) => {
	const [first] = field.controls;
	const group = field.kind === 'radio' || field.controls.length > 1 ? first.closest('fieldset, [role="radiogroup"], [role="group"]') : null;
	const named = [first, group, targetOf(first)].find((one) => one?.dataset.trackLabel !== undefined);
	if (named !== undefined) {
		return named.dataset.trackLabel;
	}
	const words = (group === null ? '' : nameOf(group)) || (group === null || field.kind === 'several' ? nameOf(entryOf(targetOf(first))) : '');
	return words || first.getAttribute('aria-label') || field.name;
};

/** What every field of a form sends now, by name. */
const entries = (form, words) => [...form.querySelectorAll(ENTRY)].map((entry) => [entry, words ?? entry.value]);
const valuesOf = (form) => new Map([...[...fieldsOf(form)].map(([name, field]) => [name, valueOf(field)]), ...entries(form)]);

/** The labels of a combobox's value, in the form of the value; undefined for another field. */
const namesOf = (field, value) => {
	if (field.kind !== 'list') {
		return undefined;
	}
	const names = labelsFor(field.controls[0], [value ?? []].flat());
	return Array.isArray(value) ? names : names[0] ?? null;
};

/** The changes of a form against its saved state: [{name, label, was, now}], a secret's with secret and cleared, a
 *  combobox's with wasLabel and nowLabel. */
const changesOf = (form) => {
	const before = saved.get(form);
	if (before === undefined) {
		return [];
	}
	const fields = fieldsOf(form);
	const changes = [];
	for (const [name, field] of fields) {
		const now = valueOf(field);
		const had = before.get(name);
		const entry = entryOf(faceOf(field.controls[0]));
		if (had !== undefined && same(had.value, now) && !(entry.matches(ENTRY) && left(entry))) {
			continue;
		}
		if (field.kind === 'secret') {
			changes.push({name, label: labelOf(field), secret: true, ...(now === CLEARED ? {cleared: true} : {}), was: null, now: now === CLEARED ? null : now});
		} else {
			changes.push({name, label: labelOf(field), was: had === undefined ? null : had.value, now, ...(field.kind === 'list' ? {wasLabel: had?.names ?? null, nowLabel: namesOf(field, now)} : {})});
		}
	}
	for (const [name, had] of before) {
		if (!fields.has(name)) {
			changes.push({name, label: had.label, was: had.value, now: null, ...(had.names === undefined ? {} : {wasLabel: had.names, nowLabel: null})});
		}
	}
	return changes;
};

/** A field's saved state: its value, its words and, for a combobox, the labels of its value. */
const stateOf = (field, value) => ({value, label: labelOf(field), names: namesOf(field, value)});

/** Takes what the form holds now as its saved state: a secret and every password as empty. */
const baseline = (form, values = valuesOf(form)) => {
	const fields = fieldsOf(form);
	saved.set(form, new Map([...values].filter(([name]) => fields.has(name)).map(([name, value]) => {
		const field = fields.get(name);
		const empty = Array.isArray(value) ? value.map(() => '') : '';
		return [name, stateOf(field, field.kind === 'secret' || isSecret(field.controls[0]) ? empty : value)];
	})));
	undos.delete(form);
	if (form.closest('dialog') !== null) {
		const submits = [...form.elements].filter((one) => one.type === 'submit');
		if (submits.length === 1 && !submits[0].hasAttribute('aria-keyshortcuts')) {
			submits[0].setAttribute('aria-keyshortcuts', KEYS);
		}
	}
};

const tracked = () => [...document.querySelectorAll(FORM)].filter((form) => saved.has(form));
const pageForms = () => tracked().filter((form) => form.closest('dialog') === null);
const dirtyForms = (forms = tracked()) => forms.filter((form) => changesOf(form).length > 0);

/** Presses a secret field's Clear or releases it: the field disabled and emptied, its flag sent as 1 meanwhile. */
const press = (field, on) => {
	const button = clearOf(field);
	if (button === null || field.form === null) {
		return;
	}
	let flag = flags.get(button);
	if (flag === undefined && button.dataset.clear) {
		flag = Object.assign(tag('input'), {type: 'hidden', name: button.dataset.clear, value: '1'});
		kept.add(flag);
		flags.set(button, flag);
	}
	if (flag !== undefined) {
		flag.disabled = !on;
		field.form.append(flag);
	}
	button.setAttribute('aria-pressed', String(on));
	field.disabled = on;
	if (on) {
		field.value = '';
	}
};

/** Gives a field a value as a person would, then its input and change. */
const put = (field, value) => {
	const [first] = field.controls;
	if (field.kind === 'list') {
		setList(first, value ?? []);
		return;
	}
	if (field.kind === 'several') {
		const list = [value].flat();
		for (const [k, control] of field.controls.entries()) {
			if (k < list.length && control.value !== (list[k] ?? '')) {
				put({kind: 'one', controls: [control]}, list[k]);
			}
		}
		return;
	}
	let touched = first;
	if (field.kind === 'radio' || field.kind === 'checkbox') {
		const on = [value].flat();
		for (const control of field.controls) {
			control.checked = on.includes(control.value);
		}
		touched = field.controls.find((control) => control.checked) ?? first;
	} else if (field.kind === 'many') {
		const on = [value].flat();
		for (const option of first.options) {
			option.selected = on.includes(option.value);
		}
	} else if (field.kind === 'secret') {
		press(first, value === CLEARED);
		if (value !== CLEARED) {
			first.value = value ?? '';
		}
	} else {
		first.value = value ?? '';
	}
	touched.dispatchEvent(new Event('input', {bubbles: true}));
	touched.dispatchEvent(new Event('change', {bubbles: true}));
};

/** Puts values back into a form's fields that differ, without ending an Undo or a refusal by it. */
const restore = (form, values) => {
	quiet = true;
	try {
		for (const [name, field] of fieldsOf(form)) {
			if (values.has(name) && !same(valueOf(field), values.get(name))) {
				put(field, values.get(name));
			}
		}
		for (const [entry, words] of values) {
			if (entry instanceof Element && entry.value !== words) {
				entry.value = words;
				entry.dispatchEvent(new Event('input', {bubbles: true}));
			}
		}
	} finally {
		quiet = false;
	}
};

const savedValues = (form) => new Map([...(saved.get(form) ?? [])].map(([name, had]) => [name, had.value]));

/** Adds or takes an id from an element's aria-describedby, the first when added. */
const describe = (element, id, on) => {
	const ids = (element.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((one) => one !== '' && one !== id);
	if (on) {
		ids.unshift(id);
	}
	if (ids.length > 0) {
		element.setAttribute('aria-describedby', ids.join(' '));
	} else {
		element.removeAttribute('aria-describedby');
	}
};

/** The words of a form's refusals: those in it, and those beside a field of its own that stands outside it. */
const boxesOf = (form) => [...new Set([...form.querySelectorAll('[data-track-error], [data-track-conflict]'), ...[...(marks.get(form)?.values() ?? [])].flatMap(({box}) => box ?? [])])];
const ownerOf = (box) => box.dataset.trackError ?? box.dataset.trackConflict;

/** Takes a field's refusal away: its mark - a group's once no other field refused there is left - and its words; a
 *  conflict only when asked. */
const unmark = (form, name, conflicts = false) => {
	const boxes = boxesOf(form).filter((box) => ownerOf(box) === name);
	const settled = boxes.filter((box) => conflicts || box.dataset.trackConflict === undefined);
	for (const box of settled) {
		document.querySelectorAll('[aria-describedby~="' + CSS.escape(box.id) + '"]').forEach((element) => describe(element, box.id, false));
		box.remove();
	}
	if (settled.length < boxes.length) {
		return;
	}
	const held = marks.get(form);
	const targets = [...(held?.get(name)?.targets ?? []), ...(fieldsOf(form).get(name)?.controls.map(targetOf) ?? [])];
	held?.delete(name);
	const others = [...(held?.values() ?? [])].flatMap((one) => one.targets);
	for (const element of targets.filter((one) => !others.includes(one))) {
		element.removeAttribute('aria-invalid');
		element.removeAttribute('data-refused');
	}
};

/** Takes away the refusals whose field holds another value now than the one refused, whoever changed it. */
const outgrown = (form) => {
	for (const [name, {value}] of marks.get(form) ?? []) {
		const field = fieldsOf(form).get(name);
		if (field === undefined || !same(valueOf(field), value)) {
			unmark(form, name);
		}
	}
};

const unmarkAll = (form) => {
	for (const name of new Set([...boxesOf(form).map(ownerOf), ...(marks.get(form)?.keys() ?? [])])) {
		unmark(form, name, true);
	}
};

/** How many refused fields the forms show: those a refusal marked by their names, and what else the page marked. */
const marked = (forms) => forms.reduce((count, form) => {
	const held = [...(marks.get(form)?.values() ?? [])].map((one) => one.targets).filter((targets) => targets.some((one) => one.isConnected && one.matches(REFUSED)));
	const rest = [...form.querySelectorAll(REFUSED)].filter((element) => !held.flat().includes(element));
	return count + held.length + new Set(rest.map((element) => element.name || element.getAttribute('commandfor') || element.id || element)).size;
}, 0);

/** Places a field's words under its first target, above its hints: in its .form-field, after its group or wrapper. */
const place = (field, first, box) => {
	const own = first.matches(GROUP);
	const group = !own && field.controls.length > 1 ? first.closest('fieldset, [role="radiogroup"], [role="group"]') : null;
	if (group !== null) {
		group.append(box);
		return;
	}
	if (own && first.matches('.form-field')) {
		const hint = first.querySelector(':scope > .form-text');
		first.insertBefore(box, hint);
		return;
	}
	const anchor = own ? first : first.closest('.input-group, .form-floating, .form-check') ?? first;
	const host = anchor.closest('.form-field');
	let top = anchor;
	while (host !== null && top.parentElement !== host) {
		top = top.parentElement;
	}
	top.after(box);
};

/** A value the page gives for a field, as the field itself holds one: text, a list of it for a kind that sends several. */
const readFor = (field, value) => {
	const now = valueOf(field);
	const values = field.kind === 'list' ? learn(field.controls[0], value) : [value ?? []].flat().map(String);
	return Array.isArray(now) ? values : values[0] ?? (field.kind === 'one' ? '' : null);
};

/** A conflict under a field: the page's words, then Keep mine - its saved state becomes the stored value - and Take saved. */
const conflictOf = (form, field, {text: words, stored}) => {
	const box = tag('div', 'alert alert-warning align-items-start');
	box.dataset.trackConflict = field.name;
	const body = tag('div', 'vstack gap-8');
	const row = tag('div', 'hstack gap-8');
	const choose = (action, label, take) => {
		const button = Object.assign(tag('button', 'btn btn-sm'), {type: 'button', textContent: label});
		button.dataset.trackAction = action;
		button.addEventListener('click', () => {
			const value = readFor(field, stored);
			saved.get(form)?.set(field.name, stateOf(field, value));
			unmark(form, field.name, true);
			if (take) {
				restore(form, new Map([[field.name, field.kind === 'list' ? stored : value]]));
			}
			paint();
			focus(landOf(targetOf(field.controls[0])));
		});
		return button;
	};
	row.append(choose('keep', text('changes.keep'), false), choose('take', text('changes.take'), true));
	body.append(Object.assign(tag('p'), {textContent: words}), row);
	box.append(glyph('bi-exclamation-triangle'), body);
	return box;
};

/** Marks a refused field: aria-invalid - data-refused on a group, which takes no aria-invalid - and its sentence or its
 *  conflict joined by aria-describedby; what to reveal, null where the page shows no such field. */
const mark = (form, name, why) => {
	const fields = fieldsOf(form);
	const field = fields.get(name) ?? fields.get(name + '[]');
	const targets = field === undefined ? [] : [...new Set(field.controls.filter((control) => !unseen(control)).map(targetOf))];
	if (targets.length === 0) {
		return null;
	}
	for (const element of targets) {
		if (element.matches(GROUP)) {
			element.setAttribute('data-refused', '');
		} else {
			element.setAttribute('aria-invalid', 'true');
		}
	}
	let box = null;
	if (why !== null && typeof why === 'object' && 'stored' in why) {
		box = conflictOf(form, field, why);
	} else if (typeof why === 'string' && why !== '') {
		box = tag('div', 'invalid-feedback');
		box.dataset.trackError = field.name;
		box.append(glyph('bi-exclamation-triangle-fill'), why);
	}
	if (box !== null) {
		box.id = 'redz-track-' + ++made;
		place(field, targets[0], box);
		targets.forEach((element) => describe(entryOf(element), box.id, true));
	}
	marks.set(form, (marks.get(form) ?? new Map()).set(field.name, {targets, value: valueOf(field), box}));
	return targets[0];
};

/** The button that opens the dialog by show-modal, one a person could press now, or undefined. */
const openerOf = (dialog) => dialog.id === '' ? undefined : [...document.querySelectorAll('button[commandfor="' + CSS.escape(dialog.id) + '"]')].find((button) => (button.getAttribute('command') || '').toLowerCase() === 'show-modal' && !button.disabled && button.checkVisibility() && button.closest('[inert]') === null);

/** Brings a refused field into view as a person would: its tabs selected, its folds opened, a hidden="until-found"
 *  region as find in page opens it, a row by its --toggle button, then each closed dialog round it, the outermost
 *  first, by pressing its opener, which takes the focus back when it closes - showModal() where it has none; scrolled
 *  to and focused. A dialog still closed then, its command cancelled, ends it. */
const reveal = async (target) => {
	const panes = [];
	for (let pane = target.closest('[role="tabpanel"]'); pane !== null; pane = pane.parentElement?.closest('[role="tabpanel"]') ?? null) {
		panes.unshift(pane);
	}
	revealing = true;
	try {
		for (const pane of panes.filter((one) => one.hidden && one.id !== '')) {
			const tab = document.querySelector('[role="tab"][aria-controls="' + CSS.escape(pane.id) + '"]');
			if (tab !== null) {
				await selectTab(tab);
			}
		}
	} finally {
		revealing = false;
	}
	for (let fold = target.closest('details:not([open])'); fold !== null; fold = fold.parentElement?.closest('details:not([open])') ?? null) {
		fold.open = true;
	}
	for (let region = target.closest('[hidden="until-found"]'); region !== null; region = region.parentElement?.closest('[hidden="until-found"]') ?? null) {
		region.dispatchEvent(new Event('beforematch', {bubbles: true}));
		if (region.getAttribute('hidden') === 'until-found') {
			region.hidden = false;
		}
	}
	for (let row = target.closest('tr[hidden]'); row !== null; row = row.parentElement?.closest('tr[hidden]') ?? null) {
		if (row.id !== '') {
			document.querySelector('button[command="--toggle"][aria-controls~="' + CSS.escape(row.id) + '"]')?.click();
		}
	}
	const dialogs = [];
	for (let dialog = target.closest('dialog:not([open])'); dialog !== null; dialog = dialog.parentElement?.closest('dialog:not([open])') ?? null) {
		dialogs.unshift(dialog);
	}
	for (const dialog of dialogs) {
		const opener = openerOf(dialog);
		if (opener === undefined) {
			lend(dialog);
			dialog.showModal();
		} else {
			focus(opener, {preventScroll: true});
			opener.click();
		}
		if (!dialog.open) {
			return;
		}
	}
	target.scrollIntoView({block: 'center'});
	focus(landOf(target), {preventScroll: true, focusVisible: true});
};

/** Reads a refusal: marks the fields it names and reveals the first; its message with the sentences of the fields the
 *  page does not show, whether it marked any, and a promise of the reveal. */
const refused = (form, reason, later = false) => {
	const fields = reason !== null && typeof reason === 'object' && reason.fields !== null && typeof reason.fields === 'object' ? reason.fields : {};
	const sentences = [typeof reason === 'string' ? reason : reason?.message];
	let first = null;
	for (const [name, why] of Object.entries(fields)) {
		const target = mark(form, name, why);
		if (target === null) {
			sentences.push(typeof why === 'string' ? why : why?.text);
		}
		first ??= target;
	}
	const message = [...new Set(sentences)].filter((one) => typeof one === 'string' && one !== '').join(' ');
	let shown = Promise.resolve();
	if (first !== null) {
		shown = later ? new Promise((done) => setTimeout(() => reveal(first).then(done))) : reveal(first);
	}
	return {message, named: first !== null, shown};
};

/** The words of a refusal: how many marked fields are left with its message, or, where it marked none, the message
 *  alone - the page's own words for a refusal without any. */
const saidOf = ({message, named}, count) => {
	if (count > 0) {
		return textCount('changes.refused', count, {message}).trim();
	}
	return named ? '' : message || text('changes.failed');
};

/** The bar's words for changes: the labels, the first three and how many more, and the forms' names. */
const wordsOf = (changes, forms) => {
	const labels = [...new Set(changes.map((change) => change.label))];
	const shown = labels.slice(0, 3);
	if (labels.length > 3) {
		shown.push(textCount('changes.more', labels.length - 3));
	}
	const list = new Intl.ListFormat(locales(lang()), {type: 'conjunction'});
	return {fields: list.format(shown), forms: list.format([...new Set(forms.map((form) => form.dataset.track).filter((name) => name !== ''))])};
};

/** The words the bar's refusal stands on, '' with none. */
const refusalWords = (forms) => refusal === null ? '' : saidOf(refusal, marked(forms));

/** The bar with the page's own buttons: Save is plain while a primary one of them shows, and the first shape that has
 *  the buttons in one row is taken - as it is, Save by its icon alone, the words above, both. */
const fitBar = () => {
	if (bar === null) {
		return;
	}
	const {host, icon, words, save} = bar;
	const shown = (one) => one.offsetParent === host;
	const own = [...host.children].filter((one) => ![icon, words].includes(one) && one.dataset.trackAction === undefined);
	const primary = [...host.querySelectorAll('.btn-primary')].some((one) => one !== save && one.checkVisibility());
	save.classList.toggle('btn-primary', !primary);
	for (const [tight, stacked] of primary ? [[false, false], [true, false], [false, true], [true, true]] : [[false, false], ...(own.some(shown) ? [[false, true]] : [])]) {
		host.toggleAttribute('data-tight', tight);
		host.toggleAttribute('data-stacked', stacked);
		save.classList.toggle('btn-icon', tight);
		save.lastChild.classList.toggle('visually-hidden', tight);
		const middles = [...host.children].slice(2).filter(shown).map((one) => one.offsetTop + one.offsetHeight / 2);
		if (Math.max(...middles) - Math.min(...middles) <= 8) {
			break;
		}
	}
	own.forEach((one) => owns.observe(one, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden']}));
};
const owns = new MutationObserver(() => fitBar());

/** The bar of the page's forms, built once from the page's texts in its placeholder or at the end of the main column. */
const barOf = () => {
	if (bar !== null && bar.host.isConnected) {
		return bar;
	}
	const host = document.querySelector('.save-bar[data-track]') ?? (document.querySelector('.app-main') ?? document.body).appendChild(tag('div', 'save-bar'));
	host.setAttribute('role', 'region');
	host.setAttribute('aria-label', text('changes.bar'));
	const icon = glyph('bi-check2-circle');
	const words = tag('span', 'save-bar-text');
	const button = (action, label, icon = '', tone = '') => {
		const one = Object.assign(tag('button', 'btn btn-sm' + tone), {type: 'button'});
		one.dataset.trackAction = action;
		one.append(...(icon === '' ? [] : [glyph(icon)]), Object.assign(tag('span'), {textContent: label}));
		return one;
	};
	const own = [...host.children].filter((one) => !one.matches('[data-track-action], .save-bar-text, .bi'));
	const undo = button('undo', text('changes.undo'), 'bi-arrow-counterclockwise');
	const discard = button('discard', text('changes.discard'));
	const save = button('save', text('changes.save'), 'bi-floppy', ' btn-primary');
	save.setAttribute('aria-keyshortcuts', KEYS);
	undo.addEventListener('click', undoAll);
	discard.addEventListener('click', discardPage);
	save.addEventListener('click', () => savePage(pageForms()));
	host.replaceChildren(icon, words, undo, discard, save, ...own);
	sized.disconnect();
	sized.observe(host);
	owns.disconnect();
	owns.observe(host, {childList: true});
	bar = {host, icon, words, undo, discard, save};
	return bar;
};

/** Says a short note in the bar, and to a screen reader. */
const tell = (words) => {
	note = words;
	clearTimeout(timers.note);
	timers.note = setTimeout(() => {
		note = '';
		paint();
	}, NOTE);
	paint();
	announce(words);
};

/** The bar's state and words for the page's forms. */
const paintBar = (forms, changes) => {
	if (forms.length === 0) {
		if (bar !== null) {
			bar.host.hidden = true;
		}
		return;
	}
	const {host, icon, words, undo, save} = barOf();
	const held = host.contains(document.activeElement) ? document.activeElement : null;
	const dirty = forms.filter((form) => changes.get(form).length > 0);
	// The only changed form may name the Save button's words (data-track-save); else they are the page's.
	const label = (dirty.length === 1 ? dirty[0].getAttribute('data-track-save')?.trim() : '') || text('changes.save');
	// Not put anew: a field's change comes between a press on Save and its release, and Safari makes no click on words gone meanwhile.
	if (save.lastChild.textContent !== label) {
		save.lastChild.textContent = label;
	}
	const all = dirty.flatMap((form) => changes.get(form));
	const refusing = dirty.length > 0 ? refusalWords(forms) : '';
	let [state, shape, said] = ['clean', 'bi-check2-circle', text('changes.none')];
	if (saving !== null) {
		[state, shape, said] = ['saving', 'bi-pencil', words.textContent];
	} else if (refusing !== '') {
		[state, shape, said] = ['error', 'bi-exclamation-triangle', refusing];
	} else if (dirty.length > 0) {
		const {fields, forms: names} = wordsOf(all, dirty);
		[state, shape, said] = ['dirty', 'bi-pencil', textCount('changes.count', all.length, {fields, forms: names})];
	} else if (undoing) {
		[shape, said] = ['bi-arrow-counterclockwise', text('changes.discarded')];
	} else if (savedAt !== '') {
		[state, said] = ['saved', text('changes.saved', {time: savedAt})];
	}
	host.dataset.state = state;
	host.classList.toggle('save-bar-dirty', state === 'dirty' || state === 'saving');
	icon.className = 'bi ' + shape;
	words.textContent = note === '' || state === 'saving' ? said : note;
	undo.hidden = !undoing || dirty.length > 0;
	host.hidden = state === 'clean' && !undoing && note === '' && !forms.some((form) => form.checkVisibility());
	fitBar();
	// A button that goes with the focus - Undo at its end, a narrow bar's Discard - hands it to Save.
	if (held?.checkVisibility() === false) {
		focus(save);
	}
};

/** Marks every tab whose pane holds a changed field, described as not saved. */
const paintTabs = (changed) => {
	const on = new Set();
	for (const node of changed) {
		for (let pane = node.closest('[role="tabpanel"]'); pane !== null; pane = pane.parentElement?.closest('[role="tabpanel"]') ?? null) {
			if (pane.id !== '') {
				document.querySelectorAll('[role="tab"][aria-controls="' + CSS.escape(pane.id) + '"]').forEach((tab) => on.add(tab));
			}
		}
	}
	let words = document.getElementById('redz-track-tab');
	if (words === null && on.size > 0) {
		words = Object.assign(tag('span'), {id: 'redz-track-tab', hidden: true, textContent: text('changes.tab')});
		document.body.append(words);
	}
	for (const tab of new Set([...told, ...on])) {
		tab.toggleAttribute('data-changed', on.has(tab));
		describe(tab, 'redz-track-tab', on.has(tab));
		if (on.has(tab)) {
			told.add(tab);
		} else {
			told.delete(tab);
		}
	}
};

const hold = (event) => {
	event.preventDefault();
	event.returnValue = '';
};

/** Draws every tracked form's marks, its tabs, the bar, and asks the browser to guard the page while anything changed. */
const paint = () => {
	const forms = tracked();
	const changes = new Map(forms.map((form) => [form, changesOf(form)]));
	const changed = [];
	for (const [form, list] of changes) {
		const names = new Set(list.map((change) => change.name));
		form.toggleAttribute('data-changed', list.length > 0);
		const faces = new Map();
		for (const field of fieldsOf(form).values()) {
			const had = [saved.get(form).get(field.name)?.value].flat();
			for (const control of field.controls.filter((one) => !unseen(one))) {
				const on = names.has(field.name) && (field.kind === 'several' ? had[field.controls.indexOf(control)] !== control.value : control.type !== 'radio' || control.checked);
				faces.set(faceOf(control), on || faces.get(faceOf(control)) === true);
				if (on) {
					changed.push(control);
				}
			}
		}
		faces.forEach((on, face) => face.toggleAttribute('data-changed', on));
		if (list.some((change) => !fieldsOf(form).has(change.name) || fieldsOf(form).get(change.name).controls.every(unseen))) {
			changed.push(form);
		}
	}
	paintTabs(changed);
	paintBar(forms.filter((form) => form.closest('dialog') === null), changes);
	const guard = !leaving && [...changes.values()].some((list) => list.length > 0);
	if (guard !== guarded) {
		guarded = guard;
		if (guard) {
			addEventListener('beforeunload', hold);
		} else {
			removeEventListener('beforeunload', hold);
		}
	}
};

/** Lets the page go: no question from the browser after the person answered one. */
const leave = () => {
	leaving = true;
	paint();
	setTimeout(() => {
		leaving = false;
		paint();
	}, SHOWN);
};

/** What was sent is the saved state: every password emptied, every Clear released, redz:saved told. */
const keep = (form, values, value) => {
	for (const control of form.elements) {
		if (isSecret(control)) {
			press(control, false);
			control.value = '';
		}
	}
	baseline(form, values);
	unmarkAll(form);
	paint();
	form.dispatchEvent(new CustomEvent('redz:saved', {bubbles: true, detail: {form, value}}));
};

/** Asks the page to save a form: redz:save with what changed; [taken, its answer, what was sent, its controller]. */
const request = (form, submitter, own) => {
	unmarkAll(form);
	const values = valuesOf(form);
	let data;
	try {
		data = new FormData(form, own ? submitter : null);
	} catch {
		data = new FormData(form);
	}
	const controller = new AbortController();
	return [...ask(form, 'redz:save', {form, changed: changesOf(form), data, submitter, signal: controller.signal}), values, controller];
};

/** Submits a form the usual way, its guard lifted while the browser sends it; whether it does: its checks may hold the
 *  form, and the page's own submit or a method="dialog" keeps the page. */
const submitPlain = (form, submitter) => {
	let goes = false;
	const see = (event) => {
		goes ||= event.target === form && !event.defaultPrevented && (event.submitter?.getAttribute('formmethod') ?? form.getAttribute('method'))?.toLowerCase() !== 'dialog';
	};
	addEventListener('submit', see);
	sent.add(form);
	leaving = true;
	paint();
	form.requestSubmit(submitter !== null && submitter.form === form ? submitter : undefined);
	removeEventListener('submit', see);
	sent.delete(form);
	if (goes) {
		leave();
	} else {
		leaving = false;
		paint();
	}
	return goes;
};

/** Saves one of the page's forms by the bar's Save, the form's own submit button or the button of the page's named; a
 *  promise of whether it was saved. */
const saveOne = (form, submitter, button, alone) => {
	const {host, save} = barOf();
	const by = button ?? (submitter?.form === form ? submitter : save);
	const own = by.form === form && by.type === 'submit';
	const [taken, answer, values] = request(form, by, own);
	if (answer === null) {
		if (!taken && alone) {
			submitPlain(form, own ? by : null);
		} else if (!taken) {
			console.error('REDZ.UI: several tracked forms changed and no redz:save answered - nothing saved');
		}
		return Promise.resolve(taken);
	}
	busy(by === button || host.contains(by) ? by : save, answer).catch(() => {});
	return answer.then((value) => {
		keep(form, values, value);
		return true;
	}, (reason) => {
		if (reason?.name !== 'AbortError') {
			refusal = refused(form, reason);
			paint();
			const words = refusalWords(pageForms());
			if (words !== '') {
				refusal.shown.then(() => announce(words, true));
			}
		}
		return false;
	});
};

/** Whether the forms pass the browser's own checks, as Enter would ask them; the first field that fails is brought into
 *  view and the browser says why. */
const checked = (forms) => {
	const form = forms.find((one) => !one.noValidate && !one.checkValidity());
	if (form === undefined) {
		return true;
	}
	const field = [...form.elements].find((one) => one.willValidate && !one.validity.valid);
	(field === undefined ? Promise.resolve() : reveal(field)).then(() => form.reportValidity());
	return false;
};

/** Saves the page's changed forms one after another, stopping at the first refusal; a promise of whether all were saved. */
const savePage = (forms, submitter = null, button = null) => {
	if (saving !== null) {
		return saving;
	}
	if (!forms.map(settle).every(Boolean)) {
		return Promise.resolve(false);
	}
	const dirty = dirtyForms(forms);
	if (dirty.length === 0) {
		tell(text('changes.nothing'));
		return Promise.resolve(true);
	}
	if (!checked(dirty)) {
		return Promise.resolve(false);
	}
	refusal = null;
	savedAt = '';
	undoing = false;
	const all = dirtyForms(pageForms()).length === 1;
	const fields = dirty.flatMap((form) => [...form.querySelectorAll('[data-changed]')]);
	saving = (async () => {
		for (const form of dirty) {
			if (!await saveOne(form, submitter, button, all)) {
				return false;
			}
		}
		return true;
	})().then((done) => {
		saving = null;
		if (done) {
			savedAt = new Intl.DateTimeFormat(locales(lang()), {hour: 'numeric', minute: '2-digit'}).format(new Date());
			clearTimeout(timers.saved);
			timers.saved = setTimeout(() => {
				savedAt = '';
				paint();
			}, NOTE);
			announce(text('changes.saved', {time: savedAt}));
			fields.filter((field) => field.isConnected).forEach((field) => flash(field));
		}
		paint();
		return done;
	});
	paint();
	return saving;
};

/** Saves a form of a dialog by its own button, the dialog waiting while it holds it; a promise of whether it was saved.
 *  A refusal no dialog waits for is a danger toast, once its field is in view. */
const saveOwn = (form, submitter, controller, answer, values) => {
	const dialog = form.closest('dialog');
	let shown = Promise.resolve();
	const carried = answer.then((value) => {
		keep(form, values, value);
		return value;
	}, (reason) => {
		if (reason?.name === 'AbortError') {
			throw reason;
		}
		const own = refused(form, reason, true);
		shown = own.shown;
		paint();
		throw new Error(saidOf(own, marked([form])));
	});
	if (dialog !== null && dialog.open && submitter !== null) {
		return wait(dialog, submitter, carried, controller);
	}
	if (submitter !== null) {
		busy(submitter, carried).catch(() => {});
	}
	return carried.then(() => true, (reason) => {
		if (reason?.name !== 'AbortError') {
			shown.then(() => toast({tone: 'danger', text: reason.message}));
		}
		return false;
	});
};

/** Saves the forms a question or a script holds: the page's by the bar or the button named, a dialog's by its own button. */
const saveForms = async (forms, button = null) => {
	const page = forms.filter((form) => form.closest('dialog') === null);
	if (page.length > 0 && !await savePage(page, null, button)) {
		return false;
	}
	for (const form of forms.filter((one) => one.closest('dialog') !== null)) {
		if (!settle(form) || !checked([form])) {
			return false;
		}
		const submitter = form.closest('dialog').contains(button) ? button : [...form.elements].find((one) => one.type === 'submit') ?? null;
		const [taken, answer, values, controller] = request(form, submitter, true);
		if (answer === null) {
			if (!taken && submitPlain(form, submitter?.type === 'submit' ? submitter : null)) {
				return false;
			}
			continue;
		}
		if (!await saveOwn(form, submitter, controller, answer, values)) {
			return false;
		}
	}
	return true;
};

/** Puts a form back to its saved state, its refusals taken away; redz:discard told. */
const discard = (form, undoable) => {
	if (undoable) {
		undos.set(form, valuesOf(form));
	}
	unmarkAll(form);
	restore(form, new Map([...savedValues(form), ...entries(form, '')]));
	form.dispatchEvent(new CustomEvent('redz:discard', {bubbles: true, detail: {form}}));
};

/** The bar's Discard: the page's changed forms back to their saved state, Undo offered until the next edit or ten seconds. */
const discardPage = () => {
	const dirty = dirtyForms(pageForms());
	if (dirty.length === 0) {
		tell(text('changes.nothing'));
		return;
	}
	dirty.forEach((form) => discard(form, true));
	refusal = null;
	savedAt = '';
	undoing = true;
	clearTimeout(timers.undo);
	timers.undo = setTimeout(endUndo, SHOWN);
	paint();
	announce(text('changes.discarded'));
};

const endUndo = () => {
	undoing = false;
	clearTimeout(timers.undo);
	pageForms().forEach((form) => undos.delete(form));
	paint();
};

/** The bar's Undo: the discarded values back, the focus on Save. */
function undoAll() {
	for (const form of pageForms()) {
		const values = undos.get(form);
		if (values !== undefined) {
			restore(form, values);
		}
	}
	endUndo();
	focus(barOf().save);
}

/** Asks before the forms' changes are left: Save and go, Discard, Stay; a promise of whether to go on. */
const decide = (forms) => {
	const changes = forms.flatMap(changesOf);
	const {fields, forms: names} = wordsOf(changes, forms);
	return confirm({title: text('leave.title'), text: textCount('leave.text', changes.length, {fields, forms: names}), ok: text('leave.save'), cancel: text('leave.stay'), alt: {text: text('leave.discard'), tone: 'danger', value: 'drop'}, focus: 'ok'}).then((answer) => {
		if (answer === 'drop') {
			forms.forEach((form) => discard(form, false));
			refusal = null;
			paint();
			return true;
		}
		return answer === true ? saveForms(forms) : false;
	});
};

let asking = null;

/** A link's question for a script that leaves the page, one for calls at once: a promise of whether to go on, the browser's
 *  own question then lifted as after a link. */
const mayLeave = () => asking ??= (async () => {
	const forms = dirtyForms();
	const go = forms.length === 0 || await decide(forms);
	if (go) {
		leave();
	}
	return go;
})().finally(() => {
	asking = null;
});

/** Tracks the forms in a part of the page not tracked yet. */
const scan = (root) => {
	const forms = [...(root instanceof Element && root.matches(FORM) ? [root] : []), ...root.querySelectorAll(FORM)];
	for (const form of forms.filter((one) => !saved.has(one))) {
		baseline(form);
	}
};

/** One task after the page's own scripts, the forms there are tracked; one task after a form lands later, it is too. */
const start = () => setTimeout(() => {
	scan(document);
	paint();
	new MutationObserver((records) => {
		const touched = records.some((record) => [...record.addedNodes, ...record.removedNodes].some((node) => node instanceof Element && (node.matches('form') || node.querySelector('form') !== null)) || record.type === 'attributes');
		if (touched) {
			setTimeout(() => {
				scan(document);
				paint();
			});
		}
	}).observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['data-track']});
});

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', start, {once: true});
} else {
	start();
}

// The fields that had their input and owe its change: one typed in and saved by the keyboard fires it after the save, as
// the focus leaves.
const owing = new WeakSet();

/** An edit: that field's refusal goes, an Undo and the saved words end, everything is drawn again. An owed change is
 *  none, nor is a change of a refused hidden value: there a refusal goes only with its value. */
const edited = (event) => {
	const target = event.target;
	if (event.type === 'input') {
		owing.add(target);
	}
	const owed = event.type === 'change' && owing.delete(target);
	const form = target instanceof Element ? target.form ?? target.closest('form') : null;
	if (quiet || form === null || !saved.has(form)) {
		return;
	}
	const name = target.getAttribute('role') === 'listbox' ? target.dataset.name : target.name;
	if (owed || (target.type === 'hidden' && marks.get(form)?.has(name))) {
		outgrown(form);
		paint();
		return;
	}
	if (name) {
		unmark(form, name);
	}
	for (const [held, {targets}] of marks.get(form) ?? []) {
		if (targets.some((one) => one.matches(GROUP) && one.contains(target))) {
			unmark(form, held);
		}
	}
	if (refusal !== null && !refusal.named) {
		refusal = null;
	}
	if (undoing && form.closest('dialog') === null) {
		endUndo();
	}
	savedAt = '';
	note = '';
	latest = target;
	paint();
};
document.addEventListener('input', edited);
document.addEventListener('change', edited);

document.addEventListener('submit', (event) => {
	const form = event.target;
	if (!(form instanceof HTMLFormElement) || !form.matches(FORM) || sent.has(form)) {
		return;
	}
	if (!saved.has(form)) {
		baseline(form);
	}
	const submitter = event.submitter ?? null;
	const dialog = form.closest('dialog');
	if (dialog === null) {
		event.preventDefault();
		if (changesOf(form).length === 0) {
			tell(text('changes.nothing'));
		} else {
			savePage([form], submitter);
		}
		return;
	}
	const own = submitter ?? [...form.elements].find((one) => one.type === 'submit') ?? null;
	const [taken, answer, values, controller] = request(form, own, true);
	if (taken || answer !== null) {
		event.preventDefault();
	} else {
		leave();
	}
	if (answer !== null) {
		saveOwn(form, own, controller, answer, values);
	}
});

document.addEventListener('command', (event) => {
	const field = event.target;
	if (event.command === CLEAR && isSecret(field)) {
		press(field, clearOf(field)?.getAttribute('aria-pressed') !== 'true');
		field.dispatchEvent(new Event('change', {bubbles: true}));
	}
}, true);

document.addEventListener('click', (event) => {
	if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || leaving) {
		return;
	}
	const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
	// A link that opens in a layer - an image's viewer, a document's window - leaves no page.
	if (link === null || link.hasAttribute('download') || link.hasAttribute('commandfor') || link.hasAttribute('data-zoom') || link.hasAttribute('data-document') || link.getAttribute('role') === 'tab' || !['', '_self'].includes(link.target)) {
		return;
	}
	const to = new URL(link.href);
	if (!['http:', 'https:'].includes(to.protocol) || (to.hash !== '' && to.href.split('#')[0] === location.href.split('#')[0])) {
		return;
	}
	const forms = dirtyForms();
	if (forms.length === 0) {
		return;
	}
	event.preventDefault();
	decide(forms).then((go) => {
		if (go) {
			leave();
			location.assign(link.href);
		}
	});
});

document.addEventListener('redz:select', (event) => {
	const from = event.detail?.from;
	const pane = revealing || from === null || from === undefined ? null : document.getElementById(from.getAttribute('aria-controls') ?? '');
	const forms = pane === null ? [] : dirtyForms().filter((form) => pane.contains(form));
	if (forms.length > 0 && !event.defaultPrevented) {
		event.preventDefault();
		event.detail.respondWith(decide(forms));
	}
});

/** A dialog that holds a changed form asks before it closes by its cancel or a close command; where the browser lets a
 *  second Escape close it anyway, it asks once it has closed, and Stay opens it again. */
const closing = (event) => {
	const dialog = event.target;
	const closes = event.type === 'cancel' || event.command === 'close' || event.command === 'request-close';
	if (!(dialog instanceof HTMLDialogElement) || !closes || leaving || !dialog.open || waits(dialog)) {
		return;
	}
	const forms = dirtyForms().filter((form) => dialog.contains(form));
	if (forms.length === 0) {
		return;
	}
	if (event.cancelable) {
		event.preventDefault();
		decide(forms).then((go) => {
			if (go && dialog.open) {
				dialog.close();
			}
		});
		return;
	}
	const modal = dialog.matches(':modal');
	dialog.addEventListener('close', () => decide(forms).then((go) => {
		if (!go && !dialog.open) {
			if (modal) {
				dialog.showModal();
			} else {
				dialog.show();
			}
		}
	}), {once: true});
};
document.addEventListener('cancel', closing, true);
document.addEventListener('command', closing, true);

addEventListener('pageshow', (event) => {
	if (event.persisted) {
		leaving = false;
		paint();
	}
});

/** Whether the browser's own question guards the page now: a navigation then may still be refused. */
export const guarding = () => guarded;

/** The tracked forms for code: refresh, baseline, reset, dirty, changed, save and leave. */
export const track = {
	refresh: () => {
		tracked().forEach(outgrown);
		paint();
	},
	baseline: (form) => {
		baseline(form);
		unmarkAll(form);
		paint();
	},
	reset: (form) => {
		discard(form, false);
		paint();
	},
	dirty: (form) => form === undefined ? dirtyForms() : changesOf(form).length > 0,
	changed: (form) => changesOf(form),
	save: (form, button) => saveForms(form === undefined ? dirtyForms() : dirtyForms([form]), button),
	leave: mayLeave,
};
