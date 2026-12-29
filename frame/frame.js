// REDZ.UI, frames (a package of the release, linked apart or on demand): a .frame shows its iframe's same-origin
// document whole - data-width px wide, or as wide as the frame under "fill" - and as tall as the document, measured as
// it loads, as it draws more later and as the frame's width changes, with no scroll of its own; a width wider than the
// frame scales the document down, its height with it. A new src keeps the width and loads under aria-busy. A btn-group
// of btn-check radios that names the frame in aria-controls sets its data-width from the radio checked. Without the
// script, or for a document of another origin, it stands 30rem.
const BOX = '.frame';
const states = new WeakMap();

/** The frame's width and scale; its height comes from the document's own size, read by the observer. */
const fit = (frame) => {
	const state = states.get(frame);
	const style = getComputedStyle(frame);
	state.seen = frame.clientWidth;
	const room = state.seen - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd);
	const width = +frame.dataset.width > 0 ? +frame.dataset.width : room;
	frame.style.setProperty('--redz-frame-width', width + 'px');
	frame.style.setProperty('--redz-frame-scale', String(Math.min(1, room / width)));
	frame.style.setProperty('--redz-frame-height', state.height + 'px');
	frame.toggleAttribute('data-fit', state.height > 0);
};

/** Watches the document the frame holds now: its height, whenever it changes; another origin's is left at 30rem. */
const watch = (frame) => {
	const state = states.get(frame);
	state.inner?.disconnect();
	state.height = 0;
	let root = null;
	try {
		root = state.iframe.contentDocument?.documentElement ?? null;
	} catch {
	}
	if (root !== null) {
		// The document's own window watches it: watched from here, each of its changes would be a loop to Chrome.
		state.inner = new state.iframe.contentWindow.ResizeObserver((entries) => {
			state.height = Math.ceil(entries.at(-1).target.getBoundingClientRect().height);
			state.later();
		});
		state.inner.observe(root);
	}
	fit(frame);
};

const build = (frame) => {
	const iframe = frame.querySelector(':scope > iframe');
	if (iframe === null) {
		return;
	}
	// A fit resizes the frame and the document it holds, so it waits for the next frame: changed inside an observer's
	// call, they would be observed again at once, which WebKit reports as a loop. The frame's own height is its fit's.
	const later = () => requestAnimationFrame(() => fit(frame));
	const state = {iframe, height: 0, seen: -1, inner: null, later};
	states.set(frame, state);
	new ResizeObserver(() => frame.clientWidth === state.seen || later()).observe(frame);
	iframe.addEventListener('load', () => {
		frame.removeAttribute('aria-busy');
		watch(frame);
	});
	new MutationObserver(() => frame.setAttribute('aria-busy', 'true')).observe(iframe, {attributeFilter: ['src', 'srcdoc']});
	watch(frame);
};

const start = () => document.querySelectorAll(BOX).forEach((frame) => states.has(frame) || build(frame));
// The first copy of the package on a page fits every frame; a copy linked again, from another address, fits none.
const ON = Symbol.for('redz-ui.frame');
if (!globalThis[ON]) {
	globalThis[ON] = true;
	start();
	// Only what comes in is looked through: a scan of the whole page at each of its changes weighs on a long page.
	new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach((node) => node instanceof Element && [node, ...node.querySelectorAll(BOX)].forEach((frame) => frame.matches(BOX) && !states.has(frame) && build(frame))))).observe(document.documentElement, {childList: true, subtree: true});

	document.addEventListener('change', (event) => {
		const frame = event.target.matches('.btn-check') ? document.getElementById(event.target.closest('[aria-controls]')?.getAttribute('aria-controls') ?? '') : null;
		if (frame?.matches(BOX) && states.has(frame)) {
			frame.dataset.width = event.target.value;
			fit(frame);
		}
	});
}
