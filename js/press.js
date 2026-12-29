// REDZ.UI, the press that is down: no browser makes a click of a press whose part is taken out or moves from under the
// pointer before its release, and a finger's mousedown, the focus it moves and its mouseup come together, after the
// finger has left. What would move the page meanwhile asks pressNow(), or hands its work to afterPress(run): done at
// once while no press is down, else as the press ends - before any part of the page hears its click, or once it ends
// without one: let go elsewhere, begun to scroll, dragged, a context menu, a choice in a menu of the system, the window
// left. A press is the first finger's, the mouse's first button's, and Space held outside a field of words.
import {typed} from './focus.js';

// A finger's click comes this long after its press ends, at most, in ms - and none after it moved this far, in px. A
// mouse's and a key's come with the release.
const LATE = 700;
const FAR = 15;
const ends = new Set();
// The part it is on, where, whether it is Space, and whether that part gave a new value since.
let press = null;
let late = 0;

/** The press that is down: {on, x, y, key, live}; null while there is none. */
export const pressNow = () => press;

/** Runs it now, or once the press that is down ends. */
export const afterPress = (run) => (press === null ? run() : ends.add(run));

/** Ends the press. */
const lift = () => {
	clearTimeout(late);
	press = null;
	const runs = [...ends];
	ends.clear();
	runs.forEach((run) => run());
};

for (const type of ['pointerdown', 'keydown']) {
	document.addEventListener(type, (event) => {
		const key = event.key === ' ';
		if (event.target instanceof Element && (key ? !typed(event.target) : event.isPrimary && event.button === 0)) {
			clearTimeout(late);
			press = {on: event.target, x: event.clientX, y: event.clientY, key, live: false};
		}
	}, true);
}
for (const type of ['pointerup', 'keyup']) {
	document.addEventListener(type, (event) => {
		if (press !== null && press.key === (type === 'keyup') && (press.key || event.isPrimary)) {
			const far = press.key || Math.hypot(event.clientX - press.x, event.clientY - press.y) > FAR;
			clearTimeout(late);
			late = setTimeout(lift, far || event.pointerType === 'mouse' ? 0 : LATE);
		}
	}, true);
}
// A native menu of a select and a context menu may keep the pointerup: the choice, the menu or the next move tells.
['click', 'pointercancel', 'dragend', 'contextmenu'].forEach((type) => document.addEventListener(type, lift, true));
addEventListener('blur', lift);
document.addEventListener('pointermove', (event) => {
	if (press?.key === false && event.isPrimary && event.buttons === 0) {
		lift();
	}
}, true);
document.addEventListener('input', (event) => {
	if (press?.on === event.target) {
		press.live = true;
	}
}, true);
document.addEventListener('change', (event) => {
	if (press?.on === event.target) {
		lift();
	}
}, true);
