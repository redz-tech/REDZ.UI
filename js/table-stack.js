// REDZ.UI, a table that stacks: on a phone each row of a table-stack is a card, and each of its cells shows its column
// head's words, copied here from the head into the cell's data-label; a label the page wrote stays, and a cell across
// several columns, such as a row's form, takes none. A head's select all, standing in the bar above the cards, shows
// the words of its check - its label or aria-label - copied into its cell's data-label. At any width, a table-stack
// that does not fit its room as a table stacks too, unless it scrolls in a table-scroll; a stacked one is marked
// data-stacked, for a page that lays its cards out further.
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

/** Marks a table-stack data-stacked while it is cards: under 576 px of its region, and at any width where it does not
 *  fit its room as a table - measured as a table each time, so it turns back as soon as the room has its width again.
 *  One in a table-scroll scrolls instead. */
const fit = (table) => {
	const room = table.parentElement;
	const was = table.hasAttribute('data-stacked');
	table.removeAttribute('data-stacked');
	let stacked = getComputedStyle(table).display === 'block';
	if (!stacked && room !== null && !room.matches('.table-scroll')) {
		const style = getComputedStyle(room);
		stacked = table.getBoundingClientRect().width > room.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd) + 0.5;
	}
	if (stacked || was) {
		table.toggleAttribute('data-stacked', stacked);
	}
};

const widths = new WeakMap();

const sized = new ResizeObserver((entries) => {
	for (const {target, contentRect} of entries) {
		if (widths.get(target) !== contentRect.width) {
			widths.set(target, contentRect.width);
			// The room's height changes with its tables: it is watched again a frame later, so that raises no loop error.
			sized.unobserve(target);
			requestAnimationFrame(() => sized.observe(target));
			target.querySelectorAll(':scope > ' + TABLES).forEach(fit);
		}
	}
});

/** A table-stack's words, and its fit now and as its room's width changes. */
const watch = (table) => {
	label(table);
	if (table.parentElement !== null) {
		sized.observe(table.parentElement);
	}
	fit(table);
};

document.querySelectorAll(TABLES).forEach(watch);
document.fonts?.ready.then(() => document.querySelectorAll(TABLES).forEach(fit));

new MutationObserver((records) => {
	const tables = new Set();
	for (const record of records) {
		const own = record.target instanceof Element ? record.target.closest(TABLES) : null;
		if (own !== null) {
			tables.add(own);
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
}).observe(document.documentElement, {childList: true, subtree: true});
