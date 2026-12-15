// REDZ.UI, qr: draws the QR code of a text into an element as one SVG path in the element's text color, at the size the
// page gives it. The text goes in as its UTF-8 bytes, in the smallest of the 40 versions that holds it at the error
// correction level asked for, M unless told, and then at the highest level that same version still holds. The path
// traces the outline of each dark region, so no two shapes meet and neither a print nor a zoom shows a seam. An element
// with data-qr is drawn from it, data-qr-level and data-qr-quiet, at load, when it is added and when one of the three
// changes. A text longer than version 40 holds leaves the element empty and marked data-qr-error. The text may be a
// secret: it goes into the code and nowhere else.
import {LEVELS, encode} from './code.js';

const SVG = 'http://www.w3.org/2000/svg';
const ATTRIBUTES = ['data-qr', 'data-qr-level', 'data-qr-quiet'];

/** The path tracing the outline of each 4-connected dark region, its holes the other way round, offset by the quiet zone. */
const outline = (grid, n, quiet) => {
	const region = [];
	const traced = [];
	let regions = 0;
	let path = '';
	grid.forEach((dark, start) => {
		if (dark && !region[start]) {
			const stack = [start];
			region[start] = ++regions;
			while (stack.length) {
				const p = stack.pop();
				for (const q of [p - n, p + n, p % n ? p - 1 : -1, (p + 1) % n ? p + 1 : -1]) {
					if (grid[q] && !region[q]) {
						region[q] = regions;
						stack.push(q);
					}
				}
			}
		}
	});
	/** The region of the cell at a column and a row, nothing for a light cell or one outside. */
	const cell = (x, y) => x >= 0 && y >= 0 && x < n && y < n && region[y * n + x];
	region.forEach((label, start) => {
		const x = start % n;
		const y = start / n | 0;
		if (!cell(x, y - 1) && !traced[start]) {
			path += 'M' + (x + quiet) + ' ' + (y + quiet);
			let px = x;
			let py = y;
			let way = 0;
			let run = 0;
			/** The region of a cell at the corner reached, the corners counted clockwise from the top left one. */
			const corner = (c) => cell(px - 1 + ((c ^ c >> 1) & 1), py - 1 + (c >> 1 & 1));
			while (true) {
				if (!way) {
					traced[py * n + px] = 1;
				}
				px += (1 - way) % 2;
				py += (2 - way) % 2;
				run++;
				const behind = corner(way + 3);
				const right = corner(way + 2);
				const left = corner(way + 1);
				const next = way + (left && (right || left == behind) ? 3 : !right) & 3;
				if (px == x && py == y && !next) {
					break;
				}
				if (next != way) {
					path += (way % 2 ? 'v' : 'h') + (way > 1 ? -run : run);
					run = 0;
					way = next;
				}
			}
			path += 'z';
		}
	});
	return path;
};

/** Draws the QR code of a text into an element, or empties the element for null; false when the text is too long. */
const qr = (element, text, {level = 'M', quiet = 4} = {}) => {
	if (!(element instanceof Element) || !LEVELS.includes(level) || !(Number.isInteger(quiet) && quiet >= 0) || (text !== null && typeof text != 'string')) {
		throw new TypeError();
	}
	const grid = text === null ? null : encode(new TextEncoder().encode(text), LEVELS.indexOf(level));
	element.toggleAttribute('data-qr-error', text !== null && !grid);
	element.style?.removeProperty('--redz-qr-modules');
	if (!grid) {
		element.replaceChildren();
		return text === null;
	}
	const n = Math.sqrt(grid.length);
	const size = n + 2 * quiet;
	const svg = document.createElementNS(SVG, 'svg');
	const path = document.createElementNS(SVG, 'path');
	svg.setAttribute('viewBox', '0 0 ' + size + ' ' + size);
	svg.setAttribute('shape-rendering', 'crispEdges');
	svg.setAttribute('aria-hidden', 'true');
	svg.setAttribute('focusable', 'false');
	path.setAttribute('fill', 'currentColor');
	path.setAttribute('d', outline(grid, n, quiet));
	svg.append(path);
	element.replaceChildren(svg);
	if (!element.hasAttribute('role')) {
		element.setAttribute('role', 'img');
	}
	element.style?.setProperty('--redz-qr-modules', String(size));
	return true;
};

/** Draws an element from its data-qr, data-qr-level and data-qr-quiet, or empties it once data-qr is gone. */
const markup = (element) => {
	const level = element.getAttribute('data-qr-level');
	const quiet = element.getAttribute('data-qr-quiet');
	qr(element, element.getAttribute('data-qr'), {level: LEVELS.includes(level) ? level : 'M', quiet: /^\d+$/.test(quiet) ? +quiet : 4});
};

// The first copy of the package on a page draws every code; a copy linked again, from another address, draws none.
const ON = Symbol.for('redz-ui.qr');
if (!globalThis[ON]) {
	globalThis[ON] = true;
	document.querySelectorAll('[data-qr]').forEach(markup);

	new MutationObserver((records) => {
		const elements = new Set();
		for (const record of records) {
			if (record.type == 'attributes' && (record.target.hasAttribute('data-qr') || record.attributeName == 'data-qr')) {
				elements.add(record.target);
			}
			for (const node of record.addedNodes) {
				if (node instanceof Element) {
					[node, ...node.querySelectorAll('[data-qr]')].forEach((element) => element.hasAttribute('data-qr') && elements.add(element));
				}
			}
		}
		elements.forEach(markup);
	}).observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ATTRIBUTES});
}
globalThis.REDZ = Object.assign(globalThis.REDZ ?? {}, {ui: {...globalThis.REDZ?.ui, qr}});
