// REDZ.UI, the image viewer: a link with data-zoom opens the image its href names in one modal dialog the library makes
// on first need - in the top layer, so above an open dialog too. The links whose data-zoom holds the same word make a
// set, in the page's order: the arrow keys (mirrored right to left) and the viewer's buttons step through it, wrapping,
// and the count says where it is - the page's texts viewer.prev, viewer.next and viewer.count, close for its ×. The
// caption is the link's title, or its image's alt; Escape, × and a click beside the image close it, and the focus goes
// back to the link. A finger or a pen takes the image along: left or right to its neighbor in the set, up or down to
// close, and a short slow move lets it back; on a page zoomed by a pinch it moves the page alone. The neighbors load
// after the shown image. A press made before this script is alive is held from the head (js/hold-head.js) and opens here.
import {text} from './text.js';
import {focus, pressed} from './focus.js';

// The figures of the viewer by their place in the set: the shown one, the one before it, the one after.
const PLACES = [0, -1, 1];
const GAP = 16;
const EASE = {duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)'};

let viewer = null;
let figures = [];
let links = [];
let at = 0;
let drag = null;
let dragged = false;

/** A button of the viewer, its icon and its words. */
const button = (name, icon, words) => {
	const made = Object.assign(document.createElement('button'), {className: 'btn btn-icon viewer-' + name, type: 'button'});
	made.setAttribute('aria-label', words);
	const glyph = Object.assign(document.createElement('i'), {className: 'bi bi-' + icon});
	glyph.setAttribute('aria-hidden', 'true');
	made.append(glyph);
	return made;
};

/** A figure of the viewer, an image over its caption: the shown one is read out, its neighbors are not. */
const figure = (place) => {
	const made = Object.assign(document.createElement('figure'), {className: 'viewer-figure'});
	const image = Object.assign(document.createElement('img'), {className: 'viewer-image', alt: ''});
	const caption = Object.assign(document.createElement('figcaption'), {className: 'viewer-caption'});
	if (place === 0) {
		caption.id = 'redz-viewer-caption';
		caption.setAttribute('aria-live', 'polite');
	} else {
		made.classList.add('viewer-beside');
		made.setAttribute('aria-hidden', 'true');
	}
	image.addEventListener('load', ahead);
	image.addEventListener('error', ahead);
	made.append(image, caption);
	return made;
};

/** The viewer, made on first need. */
const make = () => {
	viewer = Object.assign(document.createElement('dialog'), {className: 'viewer'});
	viewer.setAttribute('aria-labelledby', 'redz-viewer-caption');
	const close = button('close', 'x-lg', text('close'));
	const previous = button('prev', 'chevron-left flip-rtl', text('viewer.prev'));
	const next = button('next', 'chevron-right flip-rtl', text('viewer.next'));
	figures = PLACES.map(figure);
	viewer.append(close, ...figures, previous, next);
	close.addEventListener('click', () => viewer.close());
	previous.addEventListener('click', () => step(-1));
	next.addEventListener('click', () => step(1));
	viewer.addEventListener('click', (event) => {
		// The click a drag may end with is no press.
		if (!dragged && (event.target === viewer || event.target === figures[0])) {
			viewer.close();
		}
		dragged = false;
	});
	viewer.addEventListener('keydown', (event) => {
		const by = {ArrowRight: side(), ArrowLeft: -side()}[event.key];
		if (by !== undefined && links.length > 1) {
			event.preventDefault();
			step(by);
		}
	});
	viewer.addEventListener('pointerdown', down);
	viewer.addEventListener('pointermove', move);
	viewer.addEventListener('pointerup', up);
	viewer.addEventListener('pointercancel', up);
	// Not by touch-action: Chrome on Android goes on by the old one at the first touch after a pinch (159).
	viewer.addEventListener('touchmove', (event) => {
		if (event.touches.length === 1 && event.cancelable && !zoomed()) {
			event.preventDefault();
		}
	}, {passive: false});
	viewer.addEventListener('close', () => {
		drag = null;
		rest();
		focus(links[at]);
	});
	document.body.append(viewer);
};

/** Where the next image stands: 1 on the right, -1 on the left of a page read right to left. */
const side = () => getComputedStyle(viewer).direction === 'rtl' ? -1 : 1;

/** Whether the page is zoomed by a pinch: a finger moves the page then. */
const zoomed = () => visualViewport.scale > 1.01;

/** The set's link this many places from the shown one. */
const near = (place) => links[(at + place + links.length) % links.length];

/** Loads the figure's image; another one it still holds goes at once, not to stand over the new caption meanwhile. */
const load = (k) => {
	const image = figures[k].firstChild;
	const {href} = near(PLACES[k]);
	if (image.src !== href) {
		image.removeAttribute('src');
		image.src = href;
	}
};

/** Loads the neighbors once the shown image is there, or could not be loaded; a drag does not wait for that. */
const ahead = () => {
	if (links.length > 1 && (drag !== null || figures[0].firstChild.complete)) {
		load(1);
		load(2);
	}
};

/** Shows the image of the set's link at the place. */
const show = (place) => {
	at = (place + links.length) % links.length;
	figures.forEach(({firstChild: image, lastChild: words}, k) => {
		const link = near(PLACES[k]);
		const alt = link.querySelector('img')?.alt ?? '';
		const caption = link.title || alt;
		image.alt = alt;
		words.textContent = links.length > 1 ? (caption === '' ? '' : caption + ' · ') + text('viewer.count', {position: links.indexOf(link) + 1, count: links.length}) : caption;
	});
	load(0);
	ahead();
	viewer.classList.toggle('viewer-set', links.length > 1);
};

/** The styles of the viewer and its figures with the shown image this far across and down. */
const pose = (x, y) => {
	const part = Math.min(1, Math.abs(y) / viewer.offsetHeight / 0.6);
	const next = side() * (viewer.offsetWidth + GAP);
	return [{'--redz-viewer-dark': 1 - part, overflow: 'hidden'}, ...PLACES.map((place) => ({
		translate: (x + place * next) + 'px ' + (place === 0 ? y : 0) + 'px',
		scale: place === 0 ? 1 - part * 0.2 : 1,
		visibility: 'visible',
	}))];
};

/** Stands the shown image this far across and down, its neighbors beside it. */
const stand = (x, y) => pose(x, y).forEach((styles, k) => {
	for (const [name, value] of Object.entries(styles)) {
		[viewer, ...figures][k].style.setProperty(name, value);
	}
});

/** Puts every figure in its place, nothing moving. */
const rest = () => {
	for (const part of [viewer, ...figures]) {
		part.getAnimations().forEach((one) => one.cancel());
		part.removeAttribute('style');
	}
};

/** Glides the shown image from a place to another and does what comes then; a reader who asks for no motion sees none. */
const glide = (from, to, then) => {
	rest();
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
		then();
		return;
	}
	stand(...to);
	const [, shown] = pose(...from).map((styles, k) => [viewer, ...figures][k].animate([styles, {}], EASE));
	shown.addEventListener('finish', then);
};

/** Steps through the set, the shown image this far across as it goes. */
const step = (by, x = 0) => {
	// The images themselves change places: what is on the screen is not loaded or drawn anew.
	const [shown, before, after] = figures.map((one) => one.firstChild);
	(by > 0 ? [after, shown, before] : [before, after, shown]).forEach((image, k) => figures[k].prepend(image));
	show(at + by);
	glide([x + by * side() * (viewer.offsetWidth + GAP), 0], [0, 0], rest);
};

/** Where the drag has the image: across or down. */
const placed = ({axis, from, way}) => axis === 0 ? [from + way, 0] : [0, from + way];

/** Ends the drag, its image going back. */
const back = () => {
	if (drag !== null && drag.axis !== null) {
		glide(placed(drag), [0, 0], rest);
	}
	drag = null;
};

/** A finger or a pen comes down; a second finger is a pinch's, which sends no pointercancel for the first in Chrome. */
const down = (event) => {
	if (!event.isPrimary) {
		back();
		return;
	}
	dragged = false;
	if (event.pointerType !== 'mouse' && event.button === 0 && event.target.closest('button') === null && !zoomed()) {
		drag = {id: event.pointerId, x: event.clientX, y: event.clientY, axis: null, from: 0, way: 0, path: [{time: event.timeStamp, way: 0}]};
	}
};

/** The image goes with the finger, along the axis its first 8px chose. */
const move = (event) => {
	if (drag?.id !== event.pointerId) {
		return;
	}
	const [x, y] = [event.clientX - drag.x, event.clientY - drag.y];
	if (drag.axis === null) {
		if (Math.hypot(x, y) < 8) {
			return;
		}
		dragged = true;
		drag.axis = Math.abs(x) > Math.abs(y) ? 0 : 1;
		if (drag.axis === 0 && links.length < 2) {
			drag = null;
			return;
		}
		// An image caught as it glides goes on from where it is.
		drag.from = (parseFloat(getComputedStyle(figures[0]).translate.split(' ')[drag.axis]) || 0) - (drag.axis === 0 ? x : y);
		rest();
		ahead();
	}
	const way = drag.axis === 0 ? x : y;
	if (way !== drag.way) {
		drag.way = way;
		drag.path = [...drag.path.filter(({time}) => event.timeStamp - time < 100), {time: event.timeStamp, way}];
	}
	stand(...placed(drag));
};

/** The finger goes: the image it took far enough, or let go quickly, goes on; any other goes back. */
const up = (event) => {
	if (event.type === 'pointerup') {
		move(event);
	}
	if (drag?.id !== event.pointerId) {
		return;
	}
	const {axis, way, path} = drag;
	const [first, last] = [path[0], path.at(-1)];
	const speed = event.timeStamp - last.time > 80 ? 0 : (last.way - first.way) / Math.max(1, last.time - first.time);
	const far = Math.min(160, axis === 0 ? viewer.offsetWidth * 0.35 : viewer.offsetHeight * 0.18);
	if (event.type !== 'pointerup' || axis === null || (Math.abs(speed) > 0.4 ? speed * way < 0 : Math.abs(way) < far)) {
		back();
		return;
	}
	const from = placed(drag);
	drag = null;
	if (axis === 0) {
		step(way * side() < 0 ? 1 : -1, from[0]);
	} else {
		glide(from, [0, Math.sign(way) * viewer.offsetHeight], () => viewer.close());
	}
};

/** Opens the viewer on the link's image, among its set. */
const open = (link) => {
	if (viewer === null) {
		make();
	}
	const set = link.dataset.zoom;
	links = set === '' ? [link] : [...document.querySelectorAll('a[data-zoom][href]')].filter((other) => other.dataset.zoom === set);
	show(links.indexOf(link));
	if (!viewer.open) {
		viewer.showModal();
	}
};

document.addEventListener('click', (event) => {
	const link = event.target instanceof Element ? event.target.closest('a[data-zoom][href]') : null;
	if (link === null || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
		return;
	}
	event.preventDefault();
	open(link);
});
// A press made before this script was alive, held by js/hold-head.js, opens now.
globalThis[Symbol.for('redz-ui.hold')]?.take('zoom', (link, key) => {
	pressed(key);
	open(link);
});
