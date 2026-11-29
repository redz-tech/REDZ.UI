// REDZ.UI, a field's own words: a field the browser holds to its own checks - required, minlength and maxlength, an
// email's or a web address's type, pattern, min, max, step, and a value it cannot read - says why in the page's words,
// the island's field.* texts, not in the browser's own language. As invalid fires - reportValidity(), checkValidity(),
// a send - the field takes them as its custom validity, so its bubble and its validationMessage say them; while it
// holds them, each input or change words them anew, so a count follows the typing and a field turns valid at once, and
// another script's setCustomValidity('') does not leave a failing check unsaid; a click or Enter weighs them again
// before the send it makes. They go as the focus leaves the field or its form is reset, and one task after the check
// from every field but the one whose bubble the browser shows, so no value is held by a stale error. Words another
// script set stay its own, and a check the island has no text for keeps the browser's words.
import {groupOf} from './busy.js';
import {locales, text, textCount} from './text.js';

const FIELDS = 'input, select, textarea';
const TIMES = ['date', 'month', 'week', 'time', 'datetime-local'];
// A step's unit in what valueAsNumber counts, and the step a time takes without one, in seconds.
const UNIT = {date: 86400000, week: 604800000, time: 1000, 'datetime-local': 1000};
const STEP = {time: 60, 'datetime-local': 60};
const WEEK_BASE = -259200000;
const ours = new WeakMap();
const kept = new Set();

/** Whether the field's custom validity is the words the library gave it. */
const held = (field) => field.validity.customError && ours.get(field) === field.validationMessage;

/** A min, max or value of the field's type as valueAsNumber counts it; NaN for none. */
const numberOf = (field, raw) => TIMES.includes(field.type) ? Object.assign(document.createElement('input'), {type: field.type, value: raw}).valueAsNumber : raw === '' ? NaN : Number(raw);

/** A number of the field's type as the page's language writes it: a day, a month, a time, a day and time, a number. */
const shown = (field, number) => {
	const at = {timeZone: 'UTC'};
	const seconds = number % 60000 !== 0;
	switch (field.type) {
		case 'date':
			return new Intl.DateTimeFormat(locales(), {...at, dateStyle: 'medium'}).format(number);
		case 'month':
			return new Intl.DateTimeFormat(locales(), {...at, year: 'numeric', month: 'long'}).format(Date.UTC(1970, number));
		case 'time':
			return new Intl.DateTimeFormat(locales(), {...at, hour: 'numeric', minute: '2-digit', ...(seconds ? {second: '2-digit'} : {})}).format(number);
		case 'datetime-local':
			return new Intl.DateTimeFormat(locales(), {...at, dateStyle: 'medium', timeStyle: seconds ? 'medium' : 'short'}).format(number);
		case 'week':
			return Object.assign(document.createElement('input'), {type: 'week', valueAsNumber: number}).value;
		default:
			return new Intl.NumberFormat(locales(), {maximumFractionDigits: 20}).format(number);
	}
};

/** The values the field's step takes nearest to its value, below and above, within its min and max. */
const nearest = (field) => {
	const step = (Number(field.step) > 0 ? Number(field.step) : STEP[field.type] ?? 1) * (UNIT[field.type] ?? 1);
	const base = [field.min, field.defaultValue].map((raw) => numberOf(field, raw)).find((one) => !Number.isNaN(one)) ?? (field.type === 'week' ? WEEK_BASE : 0);
	const digits = Math.min(20, Math.max(...[step, base].map((one) => (String(one).split('.')[1] ?? '').length)));
	const below = base + Math.floor((numberOf(field, field.value) - base) / step) * step;
	const [min, max] = [numberOf(field, field.min), numberOf(field, field.max)];
	return [below, below + step].map((one) => Number(one.toFixed(digits))).filter((one) => !(one < min) && !(one > max));
};

/** Why the field fails the browser's own checks, in the page's words; '' when it passes or the island lacks the text. */
export const validityWords = (field) => {
	const state = field.validity;
	const type = field.type;
	const count = (number) => new Intl.NumberFormat(locales()).format(number);
	if (state.badInput) {
		return type === 'number' ? text('field.number', {}, true) : text('field.bad', {}, true);
	}
	if (state.valueMissing) {
		if (field instanceof HTMLSelectElement) {
			return text('field.missing_select', {}, true);
		}
		return type === 'checkbox' ? text('field.missing_check', {}, true) : type === 'radio' ? text('field.missing_radio', {}, true) : type === 'file' ? text('field.missing_file', {}, true) : text('field.missing', {}, true);
	}
	if (state.typeMismatch) {
		return type === 'email' ? text('field.email', {}, true) : text('field.url', {}, true);
	}
	if (state.patternMismatch) {
		const title = field.title.trim();
		return title === '' ? text('field.pattern', {}, true) : text('field.pattern_title', {title}, true);
	}
	if (state.tooLong) {
		return textCount('field.too_long', field.maxLength, {now: count(field.value.length)}, true);
	}
	if (state.tooShort) {
		return textCount('field.too_short', field.minLength, {now: count(field.value.length)}, true);
	}
	const time = TIMES.includes(type);
	if (state.rangeUnderflow) {
		const min = shown(field, numberOf(field, field.min));
		return time ? text('field.too_early', {min}, true) : text('field.too_small', {min}, true);
	}
	if (state.rangeOverflow) {
		const max = shown(field, numberOf(field, field.max));
		return time ? text('field.too_late', {max}, true) : text('field.too_big', {max}, true);
	}
	if (state.stepMismatch) {
		const [before, after = null] = nearest(field).map((one) => shown(field, one));
		return after !== null ? text('field.step', {before, after}, true) : before !== undefined ? text('field.step_nearest', {value: before}, true) : '';
	}
	return '';
};

/** Gives the field the page's words for its failing checks, unless another script's words stand. */
const word = (field) => {
	if (held(field)) {
		field.setCustomValidity('');
	}
	if (field.validity.customError) {
		return;
	}
	const words = validityWords(field);
	if (words === '') {
		ours.delete(field);
		return;
	}
	field.setCustomValidity(words);
	ours.set(field, words);
};

/** Takes the library's words from the field, another script's left as they are. */
const unword = (field) => {
	if (held(field)) {
		field.setCustomValidity('');
	}
	ours.delete(field);
	kept.delete(field);
};

const fieldOf = (event) => event.target instanceof Element && event.target.matches(FIELDS) ? event.target : null;

// One check's invalid events, in order: the first the page did not cancel is the field the browser shows the bubble of
// - focused, or, for the field it showed last, in Firefox not.
let check = null;

/** Words the field of an invalid event; a field held by the library's words alone, which a value set with no event
 *  outgrew, has no bubble of its own: the browser shows the next field's. */
const weighed = (event) => {
	const field = event.target;
	word(field);
	if (field.validity.valid) {
		event.preventDefault();
		kept.delete(field);
	}
};

document.addEventListener('invalid', (event) => {
	const field = fieldOf(event);
	if (field === null) {
		return;
	}
	kept.add(field);
	weighed(event);
	// Once more after the field's own listeners, which may set their words or take the library's away.
	field.addEventListener('invalid', (last) => last === event && weighed(event), {once: true});
	if (check === null) {
		check = [];
		setTimeout(() => {
			const shown = check.find((one) => !one.defaultPrevented)?.target;
			check.forEach(({target}) => target === shown || unword(target));
			check = null;
		});
	}
	check.push(event);
}, true);

/** An edit of a field that holds the words, or a radio of its group: worded anew at once, and again after the page's
 *  own listeners, should one of them have taken the words away while a check still fails. */
const edited = (event) => {
	const field = fieldOf(event);
	for (const one of field === null ? [] : field.type === 'radio' ? groupOf(field) : [field]) {
		if (kept.has(one)) {
			word(one);
			setTimeout(() => {
				if (kept.has(one) && !one.validity.customError) {
					word(one);
				}
			});
		}
	}
};
document.addEventListener('input', edited, true);
document.addEventListener('change', edited, true);

/** A send by the person - a click, Enter -: every field that holds the words weighs them again first, so a value a
 *  script set with no event is not held by a stale error. */
const weigh = (event) => {
	if (event.type === 'click' || event.key === 'Enter') {
		kept.forEach(word);
	}
};
document.addEventListener('click', weigh, true);
document.addEventListener('keydown', weigh, true);

document.addEventListener('reset', (event) => kept.forEach((field) => field.form === event.target && unword(field)), true);

document.addEventListener('focusout', (event) => {
	const field = fieldOf(event);
	if (field !== null && kept.has(field)) {
		unword(field);
	}
}, true);
