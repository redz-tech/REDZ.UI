// REDZ.UI, a table that stacks: on a phone each row of a table-stack is a card, and each of its cells shows its column
// head's words, copied here from the head into the cell's data-label; a label the page wrote stays, and a cell across
// several columns, such as a row's form, takes none. A head's select all, standing in the bar above the cards, shows
// the words of its check - its label or aria-label - copied into its cell's data-label. At any width, a table-stack
// that does not fit its room as a table stacks too, unless it scrolls in a table-scroll; a stacked one is marked
// data-stacked, for a page that lays its cards out further. It is fitted again as its room's width or its own changes
// and as rows come or go - not as a cell's words change -, once a frame at most, and one content-visibility skips is
// left alone until it shows.
import {watchLater} from './table-scroll.js';

const TABLES = 'table.table-stack';

/** A head's words as a person sees them: no hidden text and no layer it holds. */
const words = (cell) => {
	const copy = cell.cloneNode(true);
	copy.querySelectorAll('.visually-hidden, [aria-hidden="true"], [popover], dialog, template').forEach((part) => part.remove());
	return copy.textContent.replace(/\s+/g, ' ').trim();
};

/** Gives each cell of the bodies and the foot its column head's words. */
const label = (table) => {
	const head = table.tHead?.rows[table.tHead.rows.length - 1];
	if (head === undefined) {
		return;
	}
	const columns = [];
	for (const cell of head.cells) {
		const check = cell.matches('.table-check') ? cell.querySelector('input[type="checkbox"]') : null;
		const named = check === null ? '' : check.labels?.[0]?.textContent.trim() || check.getAttribute('aria-label') || '';
		if (named !== '' && !cell.hasAttribute('data-label')) {
			cell.setAttribute('data-label', named);
		}
		const text = words(cell);
		for (let span = 0; span < cell.colSpan; span++) {
			columns.push(text);
		}
	}
	for (const section of [...table.tBodies, table.tFoot]) {
		for (const row of section?.rows ?? []) {
			if (row.matches('.table-group, .table-detail')) {
				continue;
			}
			let column = 0;
			for (const cell of row.cells) {
				const text = columns[column] ?? '';
				column += cell.colSpan;
				if (cell.localName === 'td' && cell.colSpan === 1 && text !== '' && !cell.hasAttribute('data-label')) {
					cell.setAttribute('data-label', text);
				}
			}
		}
	}
};

/** Whether the table is laid out now: not under display: none, nor in a part content-visibility skips. */
const shown = (table) => table.checkVisibility({contentVisibilityAuto: true});

/** The room a table has: its width inside its padding, and whether it scrolls a table wider than it, in a table-scroll. */
const roomOf = (table) => {
	const room = table.parentElement;
	const style = getComputedStyle(room);
	return {width: room.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd), scrolls: room.matches('.table-scroll')};
};

// What each table-stack measured last: its width as a table, or null where the CSS made it cards, and its room's width
// then. While it is cards, the room against it says whether it may be a table again, without laying it out to see.
const last = new WeakMap();
const asked = new Set();
let frame = 0;

/** Whether the table, laid out as it is now, is cards: stacked by the CSS, or a table wider than a room it may not
 *  scroll in. */
const measure = (table) => {
	const room = roomOf(table);
	if (getComputedStyle(table).display === 'block') {
		last.set(table, {width: null, room: room.width});
		return true;
	}
	const width = table.getBoundingClientRect().width;
	last.set(table, {width, room: room.width});
	return !room.scrolls && width > room.width + 0.5;
};

/** Whether a stacked table may fit its room as a table now, measured or not since. */
const may = (table) => {
	const seen = last.get(table);
	if (seen === undefined) {
		return true;
	}
	const room = roomOf(table);
	return seen.width === null ? room.width !== seen.room : room.scrolls || seen.width <= room.width + 0.5;
};

/** Marks a table-stack data-stacked while it is cards: under 576 px of its region, and at any width where it does not
 *  fit its room as a table, so it turns back as soon as the room has its width again. One in a table-scroll scrolls
 *  instead. Every table asked is read before any is written, and a stacked one is laid out as a table to measure only
 *  where its room may hold it now. */
const fit = () => {
	cancelAnimationFrame(frame);
	frame = 0;
	const tables = [...asked].filter((table) => table.isConnected && shown(table));
	asked.clear();
	const marks = tables.filter((table) => !table.hasAttribute('data-stacked') && measure(table));
	const tried = tables.filter((table) => table.hasAttribute('data-stacked') && may(table));
	for (const table of marks) {
		table.setAttribute('data-stacked', '');
	}
	for (const table of tried) {
		table.removeAttribute('data-stacked');
	}
	const kept = tried.filter(measure);
	for (const table of kept) {
		table.setAttribute('data-stacked', '');
	}
	for (const table of [...marks, ...tried.filter((table) => !kept.includes(table))]) {
		hold(table);
	}
};

/** Asks for a table's fit: in the observer's own turn when it calls, otherwise on the next frame. */
const ask = (table, again = false) => {
	if (again) {
		last.delete(table);
	}
	asked.add(table);
	if (frame === 0) {
		frame = requestAnimationFrame(fit);
	}
};

const widths = new WeakMap();

const sized = new ResizeObserver((entries) => {
	for (const {target, contentRect} of entries) {
		if (widths.get(target) !== contentRect.width) {
			widths.set(target, contentRect.width);
			if (target.matches(TABLES)) {
				ask(target);
			} else {
				target.querySelectorAll(':scope > ' + TABLES).forEach((table) => ask(table));
			}
		}
	}
	fit();
});

/** Watches a table and its room again a frame later, once a fit has changed their size, so that raises no loop error. */
const hold = (table) => {
	for (const part of [table, table.parentElement]) {
		if (part !== null) {
			sized.unobserve(part);
			requestAnimationFrame(() => sized.observe(part));
		}
	}
	if (table.parentElement?.matches('.table-scroll')) {
		watchLater(table.parentElement);
	}
};

/** A table-stack's words, and its fit as it and its room change width. */
const watch = (table) => {
	label(table);
	sized.observe(table);
	if (table.parentElement !== null) {
		sized.observe(table.parentElement);
	}
};

document.querySelectorAll(TABLES).forEach(watch);
// Fonts that come change a table's width: a table measures itself as it changes, and a stacked one measured as a table is
// measured again.
document.fonts?.ready.then(() => {
	for (const table of document.querySelectorAll(TABLES)) {
		if (table.hasAttribute('data-stacked') && typeof last.get(table)?.width === 'number') {
			ask(table, true);
		}
	}
});

// A part content-visibility skipped comes into sight laid out anew: its tables are fitted then.
document.addEventListener('contentvisibilityautostatechange', (event) => {
	if (!event.skipped && event.target instanceof Element) {
		event.target.querySelectorAll(TABLES).forEach((table) => ask(table));
	}
}, true);

/** The table-stack whose rows or cells the record adds or takes out, or null: a change inside a cell is not one. */
const rowsOf = (record) => {
	const target = record.target;
	const table = target instanceof Element && target.matches('table, thead, tbody, tfoot, tr') ? target.closest('table') : null;
	return table?.matches(TABLES) ? table : null;
};

new MutationObserver((records) => {
	const tables = new Set();
	const structural = new Set();
	for (const record of records) {
		const own = rowsOf(record);
		if (own !== null) {
			tables.add(own);
			structural.add(own);
		}
		const head = record.target instanceof Element ? record.target.closest('thead') : null;
		if (head?.parentElement.matches(TABLES)) {
			tables.add(head.parentElement);
		}
		for (const node of record.addedNodes) {
			if (node instanceof Element) {
				if (node.matches(TABLES)) {
					tables.add(node);
				}
				node.querySelectorAll(TABLES).forEach((table) => tables.add(table));
			}
		}
	}
	tables.forEach(watch);
	structural.forEach((table) => ask(table, true));
}).observe(document.documentElement, {childList: true, subtree: true});
