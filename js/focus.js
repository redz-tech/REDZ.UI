// REDZ.UI, the focus a script moves: it shows its ring after a key's press and none after a pointer's. A browser's own
// guess goes wrong after a tap or a click: Safari focuses no link or button by a press, so the part a script focuses
// next rings, and so does the first part of a modal dialog as it opens; a ring also passes on from a text field that
// had the focus. focus(part, options) asks focusVisible of the last input - a pointerdown no, a keydown yes, before
// either the browser's guess - unless the caller names it (true where the move points at the part), or the part takes
// text: its ring is the browser's, always there. A part that has the focus already gets the ring asked as well: a
// second focus() changes nothing, so the part is blurred first. The browser's own moves and another script's - into an
// opening modal dialog, back from a closing one - lose a ring after a pointer's press the same way. Such a blur and
// focus of one part reach no other listener. pressed(key) names the input of a press handed over late
// (js/hold-head.js), keyed() tells the last one, watch(window) takes the inputs of a frame. One state serves the page,
// whichever of the library's scripts came first (Symbol.for('redz-ui.focus')). Chrome before 145 and Safari before 18.4
// have no focusVisible and keep their guess. A select or a native date moved to within a tap opens its own menu on an
// iPhone, and the next tap only closes it: springs(part) says so, and focus() gives it the focus a task later, when it
// opens nothing.
const ON = Symbol.for('redz-ui.focus');
const TEXT = 'input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="radio"], [type="range"], [type="reset"], [type="submit"]), textarea';
const PICKS = 'select, input:is([type="date"], [type="datetime-local"], [type="month"], [type="time"], [type="week"])';
const first = globalThis[ON] === undefined;
const state = globalThis[ON] ??= {};

/** Whether focus() takes focusVisible: asked of a part in no page, where the call moves nothing. */
let asks = false;
document.createElement('a').focus({
	get focusVisible() {
		asks = true;
		return undefined;
	},
});

/** Whether the part takes text. */
export const typed = (part) => part.isContentEditable === true || part.matches(TEXT);

/** Focuses the part that has the focus anew, unseen by the page's listeners. */
const anew = (part, options) => {
	state.again = true;
	part.blur();
	part.focus(options);
	state.again = false;
};

/** Takes the inputs of a window: a pointer's press, a key's. */
export const watch = (target) => {
	target.addEventListener('pointerdown', () => {
		state.key = false;
	}, true);
	target.addEventListener('keydown', () => {
		state.key = true;
	}, true);
	for (const type of ['pointerup', 'click', 'change']) {
		target.addEventListener(type, () => {
			state.tap = true;
			setTimeout(() => {
				state.tap = false;
			});
		}, true);
	}
};

/** Names the input of a press handed over late: a key's, or a pointer's. */
export const pressed = (key) => {
	state.key = key;
};

/** Whether the last input was a key's press. */
export const keyed = () => state.key === true;

/** Whether the part would open its own menu by the focus: a field of the browser's picking, within a finger's tap. */
export const springs = (part) => state.tap === true && state.key === false && part.matches(PICKS) && matchMedia('(pointer: coarse)').matches;

/** Focuses the part, when there is one, its ring by the last input or by options.focusVisible. */
export const focus = (part, options = {}) => {
	if (!part) {
		return;
	}
	state.next = part;
	if (springs(part)) {
		const at = part.ownerDocument.activeElement;
		setTimeout(() => {
			const now = part.ownerDocument.activeElement;
			// Not where the focus went on meanwhile: to another part of the library's, or by the page.
			if (state.next === part && (now === at || now === null || now.contains(part))) {
				focus(part, options);
			}
		});
		return;
	}
	const ring = 'focusVisible' in options ? options.focusVisible : state.key;
	if (ring === undefined || typed(part)) {
		part.focus(options);
		return;
	}
	state.own = true;
	if (asks && part.ownerDocument.activeElement === part && part.matches(':focus-visible') !== ring) {
		anew(part, {...options, focusVisible: ring});
	} else {
		part.focus({...options, focusVisible: ring});
	}
	state.own = false;
};

if (first) {
	watch(globalThis);
	for (const type of ['blur', 'focusout', 'focus', 'focusin']) {
		addEventListener(type, (event) => {
			const part = event.target;
			if (state.again) {
				event.stopImmediatePropagation();
			} else if (type === 'focusin' && asks && state.key === false && !state.own && part instanceof Element && !typed(part) && part.matches(':focus-visible')) {
				anew(part, {preventScroll: true, focusVisible: false});
			}
		}, true);
	}
}
