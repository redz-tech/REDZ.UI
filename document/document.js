// REDZ.UI, the document window (a package of the release, linked apart or on demand): a link to a PDF with
// data-document opens it in a window over the page - in the top layer, over an open dialog too -, its pages as pictures
// in a column; the link's href goes on working without the script. data-document names the kernel's door that draws the
// pages: one GET of the same origin, with the session's cookies, answered by {name, pages: [{src, width, height}],
// total} - each page's picture at src, of the same origin, width and height its pixels; total, when the door drew fewer
// pages than the document has, how many it has. An empty data-document, an empty pages, an answer that is not 2xx or not
// of that shape show that no preview can be had: the window still downloads and shares the PDF. The window is named by
// the link's title, else its words; the file by the door's name, else the link's download, else the href's last part.
// The head zooms - its buttons, two fingers, the wheel with Control (a trackpad's pinch), + and - on the pages, 0 back
// to the width -; the foot closes, prints, downloads and shares. Share opens a menu - the page in view as a picture, all
// pages as pictures when there are several, the whole PDF - and makes those files as it opens, so that the press that
// shares hands them to the device's share sheet at once: Safari refuses a sheet that waits for a download. Where the
// device shares no files, they download. Print prints the pictures, a page to a sheet, a wide one on a landscape sheet.
// Its words are the page's texts document.*, close and downloaded. A link of another origin, or pressed with a modifier
// key, is left to the browser.
import {announce} from '../js/say.js';
import {text, textCount} from '../js/text.js';

const LINK = 'a[data-document][href]';
const LEAST = 0.5;
const MOST = 3;
const STEP = 0.25;
let win = null;
let parts = null;
let now = null;
let zoom = 1;
/** Whether the focus the window moves shows its ring: after a key's press yes, after a pointer's no, before either the browser's guess. */
let ring;
addEventListener('pointerdown', () => {
	ring = false;
}, true);
addEventListener('keydown', (event) => {
	if (!event.altKey && !event.ctrlKey && !event.metaKey) {
		ring = true;
	}
}, true);

/** The URL of the same origin as the page, or null. */
const own = (url) => {
	try {
		const found = new URL(url, document.baseURI);
		return found.origin === location.origin ? found : null;
	} catch {
		return null;
	}
};

/** An element of the tag, its attributes and its children. */
const make = (tag, attributes = {}, ...children) => {
	const element = document.createElement(tag);
	for (const [name, value] of Object.entries(attributes)) {
		element.setAttribute(name, value);
	}
	element.append(...children);
	return element;
};

const icon = (name) => make('i', {class: 'bi bi-' + name, 'aria-hidden': 'true'});

/** Whether the device's share sheet takes files of the type. */
const sharesFiles = (type) => typeof navigator.share === 'function' && navigator.canShare?.({files: [new File(['x'], 'x', {type})]}) === true;

/** Hands the file to the browser as a download, and says so. */
const save = (file) => {
	const link = make('a', {href: URL.createObjectURL(file), download: file.name});
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 10000);
	announce(text('downloaded', {name: file.name}));
};

/** Shares the files by the device's sheet, at once, where it takes them; downloads them elsewhere, or when it fails. */
const send = (files) => {
	if (typeof navigator.share === 'function' && navigator.canShare?.({files}) === true) {
		navigator.share({files}).catch((error) => error?.name === 'AbortError' || files.forEach((file, i) => setTimeout(() => save(file), i * 300)));
		return;
	}
	files.forEach((file, i) => setTimeout(() => save(file), i * 300));
};

/** The page's picture as a PNG file, on white. */
const pictureOf = (image, place) => {
	image.loading = 'eager';
	return image.decode().then(() => new Promise((done, fail) => {
	const canvas = make('canvas', {width: image.naturalWidth, height: image.naturalHeight});
	const paint = canvas.getContext('2d');
	paint.fillStyle = '#fff';
	paint.fillRect(0, 0, canvas.width, canvas.height);
	paint.drawImage(image, 0, 0);
	canvas.toBlob((blob) => (blob === null ? fail(new Error('no PNG')) : done(new File([blob], now.name.replace(/\.pdf$/i, '') + '-' + (place + 1) + '.png', {type: 'image/png'}))), 'image/png');
	}));
};

/** The zoom, kept at the point (the box's middle by default) the person looks at. */
const zoomTo = (to, x, y) => {
	const box = parts.pages;
	const next = Math.min(MOST, Math.max(LEAST, to));
	const rtl = getComputedStyle(box).direction === 'rtl';
	const frame = box.getBoundingClientRect();
	const across = rtl ? frame.right - (x ?? frame.left + frame.width / 2) : (x ?? frame.left + frame.width / 2) - frame.left;
	const down = (y ?? frame.top + frame.height / 2) - frame.top;
	const start = rtl ? -box.scrollLeft : box.scrollLeft;
	const [fx, fy] = [(start + across) / box.scrollWidth, (box.scrollTop + down) / box.scrollHeight];
	zoom = next;
	box.style.setProperty('--redz-document-zoom', String(next));
	if (box.scrollWidth > 0) {
		const left = fx * box.scrollWidth - across;
		box.scrollLeft = rtl ? -left : left;
		box.scrollTop = fy * box.scrollHeight - down;
	}
	parts.fit.firstChild.textContent = Math.round(next * 100) + '%';
	parts.out.setAttribute('aria-disabled', String(next <= LEAST));
	parts.into.setAttribute('aria-disabled', String(next >= MOST));
};

/** The pictures of the pages. */
const images = () => [...parts.pages.querySelectorAll('.document-page')];

/** Says which page is most in view, in the head. */
const seen = new IntersectionObserver((entries) => {
	for (const entry of entries) {
		entry.target.dataset.seen = String(entry.intersectionRatio);
	}
	const all = images();
	now.at = all.reduce((best, image, i) => (Number(image.dataset.seen ?? 0) > Number(all[best].dataset.seen ?? 0) ? i : best), 0);
	parts.count.textContent = all.length > 1 ? text('document.page', {position: now.at + 1, count: all.length}) : '';
}, {threshold: [0, 0.25, 0.5, 0.75, 1]});

/** A note in the column: an icon, words and, when given, a control. */
const note = (name, words, ...more) => make('div', {class: 'document-note'}, icon(name), make('p', {}, words), ...more);

/** The pages the door answered, or the note that there are none to see. */
const draw = (pages, total) => {
	const box = parts.pages;
	box.removeAttribute('aria-busy');
	box.replaceChildren();
	now.pages = pages;
	win.toggleAttribute('data-pages', pages.length > 0);
	if (pages.length === 0) {
		box.append(note('file-earmark-pdf', text('document.none')));
		return;
	}
	pages.forEach((page, i) => {
		const image = make('img', {class: 'document-page', src: page.src, width: String(page.width), height: String(page.height), alt: text('document.page', {position: i + 1, count: pages.length}), loading: i < 2 ? 'eager' : 'lazy', decoding: 'async'});
		if (page.width > page.height) {
			image.dataset.wide = '';
		}
		box.append(image);
		seen.observe(image);
	});
	if (total > pages.length) {
		box.append(note('files', text('document.partial', {count: pages.length, total}), make('a', {class: 'btn', href: now.href, download: now.name}, icon('download'), text('document.download'))));
	}
};

/** The door's answer, when it has the shape: {name, pages: [{src, width, height}], total}; null otherwise. */
const shape = (answer, door) => {
	if (answer === null || typeof answer !== 'object' || !Array.isArray(answer.pages)) {
		return null;
	}
	const pages = answer.pages.map((page) => ({src: own(new URL(String(page?.src ?? ''), door).href)?.href, width: Number(page?.width), height: Number(page?.height)}));
	if (pages.some((page) => !page.src || !(page.width > 0) || !(page.height > 0))) {
		return null;
	}
	return {name: typeof answer.name === 'string' ? answer.name.trim() : '', pages, total: Number.isInteger(answer.total) ? answer.total : 0};
};

/** The last part of the path, decoded where it can be. */
const lastOf = (url) => {
	const part = url.pathname.split('/').pop() ?? '';
	try {
		return decodeURIComponent(part);
	} catch {
		return part;
	}
};

/** The file's name: the door's, the link's download, the href's last part, ending .pdf. */
const nameOf = (...names) => {
	const name = names.find((one) => typeof one === 'string' && one.trim() !== '')?.trim() ?? 'document.pdf';
	return /\.[a-z0-9]+$/i.test(name) ? name : name + '.pdf';
};

/** Opens the link's document in the window. */
const open = (link, href, door) => {
	win ??= build();
	now?.asked.abort();
	now = {link, href: href.href, name: nameOf(link.getAttribute('download'), lastOf(href)), title: link.title.trim() || link.textContent.trim(), pages: [], at: 0, asked: new AbortController()};
	parts.title.textContent = now.title;
	parts.count.textContent = '';
	parts.download.href = now.href;
	parts.download.download = now.name;
	parts.pages.setAttribute('aria-busy', 'true');
	parts.pages.replaceChildren(note('hourglass-split', text('document.loading')));
	win.removeAttribute('data-pages');
	zoomTo(1);
	if (!win.open) {
		win.showModal();
	}
	parts.pages.focus({preventScroll: true, focusVisible: ring});
	const asked = now;
	if (door === null) {
		draw([], 0);
		return;
	}
	fetch(door, {credentials: 'same-origin', signal: asked.asked.signal}).then((answer) => (answer.ok ? answer.json() : null)).then((answer) => {
		const found = shape(answer, door);
		if (found === null) {
			console.error('REDZ.UI: the document door ' + door + ' answered no pages of the shape {name, pages: [{src, width, height}], total}');
		}
		if (asked === now) {
			now.name = nameOf(found?.name, now.name);
			parts.download.download = now.name;
			draw(found?.pages ?? [], found?.total ?? 0);
		}
	}, (error) => {
		if (asked === now && error?.name !== 'AbortError') {
			console.error('REDZ.UI: the document door ' + door + ' could not be asked', error);
			draw([], 0);
		}
	});
};

/** The share menu's items. Where the device shares files, each item's files are made now, before the press that shares
 *  them, the item busy until they are; elsewhere a press downloads them, made then. */
const offer = () => {
	const all = images();
	const pictures = [];
	const picture = (i) => (pictures[i] ??= pictureOf(all[i], i));
	const failed = (error) => error?.name === 'AbortError' || console.error('REDZ.UI: the document\'s file could not be made', error);
	const item = (key, glyph, words, type, files) => {
		const button = make('button', {class: 'menu-item', type: 'button', role: 'menuitem'}, icon(glyph), words);
		const sheet = sharesFiles(type);
		let made = null;
		if (sheet) {
			button.setAttribute('aria-busy', 'true');
			files().then((done) => {
				made = done;
				button.removeAttribute('aria-busy');
			}, (error) => {
				made = false;
				button.removeAttribute('aria-busy');
				if (key !== 'pdf') {
					button.setAttribute('aria-disabled', 'true');
				}
				failed(error);
			});
		}
		button.addEventListener('click', (event) => {
			if (key === 'pdf' && (!sheet || made === false)) {
				parts.download.click();
			} else if (!sheet) {
				files().then(send, failed);
			} else if (Array.isArray(made)) {
				send(made);
			} else {
				// The sheet needs the press itself: a file still being made is said, and the next press shares it.
				event.stopPropagation();
				if (made === null) {
					announce(text('document.wait'));
				}
			}
		});
		return button;
	};
	const items = [];
	if (all.length > 0) {
		items.push(item('page', 'image', text('document.share.page'), 'image/png', () => picture(now.at).then((one) => [one])));
		if (all.length > 1) {
			items.push(item('pages', 'images', textCount('document.share.pages', all.length), 'image/png', () => Promise.all(all.map((image, i) => picture(i)))));
		}
	}
	const asked = now;
	items.push(item('pdf', 'file-earmark-pdf', text('document.share.pdf'), 'application/pdf', () => fetch(asked.href, {credentials: 'same-origin', signal: asked.asked.signal}).then((answer) => (answer.ok ? answer.blob() : Promise.reject(new Error('HTTP ' + answer.status)))).then((blob) => [new File([blob], asked.name, {type: 'application/pdf'})])));
	parts.menu.replaceChildren(...items);
};

/** Prints the pictures once every one is loaded. */
const printAll = () => {
	const all = images();
	for (const image of all) {
		image.loading = 'eager';
	}
	const loaded = Promise.all(all.map((image) => image.decode().catch(() => null)));
	globalThis.REDZ?.ui?.busy?.(parts.print, loaded);
	loaded.then(() => win.open && print());
};

// The paper: the pictures in the page's flow, not in the top layer, so that every engine breaks them onto sheets.
addEventListener('beforeprint', () => {
	if (win?.open && now.pages.length > 0) {
		document.body.append(make('div', {class: 'document-paper'}, ...images().map((image) => {
			const copy = make('img', {src: image.currentSrc || image.src, alt: image.alt});
			copy.toggleAttribute('data-wide', image.hasAttribute('data-wide'));
			return copy;
		})));
	}
});
addEventListener('afterprint', () => document.querySelectorAll('.document-paper').forEach((paper) => paper.remove()));

/** The window, made on first need. */
const build = () => {
	const button = (name, words, ...more) => make('button', {class: 'btn', type: 'button'}, icon(name), make('span', {}, words), ...more);
	parts = {
		title: make('h2', {class: 'dialog-title', id: 'redz-document-title', tabindex: '-1', autofocus: ''}),
		count: make('span', {class: 'document-count'}),
		out: make('button', {class: 'btn btn-icon btn-text', type: 'button', 'aria-label': text('document.zoom_out')}, icon('zoom-out')),
		fit: make('button', {class: 'btn btn-text btn-sm document-fit', type: 'button'}, make('span', {}, '100%'), make('span', {class: 'visually-hidden'}, ' ' + text('document.fit'))),
		into: make('button', {class: 'btn btn-icon btn-text', type: 'button', 'aria-label': text('document.zoom_in')}, icon('zoom-in')),
		pages: make('div', {class: 'dialog-body document-pages', tabindex: '0', role: 'region', 'aria-label': text('document.pages')}),
		menu: make('div', {class: 'menu', id: 'redz-document-menu', popover: '', role: 'menu', 'aria-label': text('document.share')}),
		close: button('x-lg', text('close')),
		print: button('printer', text('document.print')),
		download: make('a', {class: 'btn', href: '#', download: ''}, icon('download'), make('span', {}, text('document.download'))),
		share: button('box-arrow-up', text('document.share')),
	};
	parts.share.classList.add('btn-primary');
	parts.print.classList.add('document-print');
	parts.share.setAttribute('commandfor', 'redz-document-menu');
	parts.share.setAttribute('command', 'toggle-popover');
	parts.share.setAttribute('aria-haspopup', 'menu');
	parts.share.setAttribute('aria-expanded', 'false');
	const dialog = make('dialog', {class: 'dialog dialog-fullscreen document', id: 'redz-document', 'aria-labelledby': 'redz-document-title', closedby: 'any'},
		make('div', {class: 'dialog-header'}, make('div', {class: 'document-name'}, parts.title, parts.count), make('div', {class: 'document-zoom', role: 'group', 'aria-label': text('document.zoom')}, parts.out, parts.fit, parts.into)),
		parts.pages,
		make('div', {class: 'dialog-footer document-foot'}, parts.close, parts.print, parts.download, parts.share, parts.menu));
	parts.out.addEventListener('click', () => zoomTo(Math.round((zoom - STEP) / STEP) * STEP));
	parts.into.addEventListener('click', () => zoomTo(Math.round((zoom + STEP) / STEP) * STEP));
	parts.fit.addEventListener('click', () => zoomTo(1));
	parts.close.addEventListener('click', () => dialog.close());
	parts.print.addEventListener('click', printAll);
	parts.menu.addEventListener('beforetoggle', (event) => {
		parts.share.setAttribute('aria-expanded', String(event.newState === 'open'));
		if (event.newState === 'open') {
			offer();
		}
	});
	parts.pages.addEventListener('keydown', (event) => {
		const to = {'+': zoom + STEP, '=': zoom + STEP, '-': zoom - STEP, 0: 1}[event.key];
		if (to !== undefined && !event.ctrlKey && !event.metaKey && !event.altKey) {
			event.preventDefault();
			zoomTo(Math.round(to / STEP) * STEP);
		}
	});
	parts.pages.addEventListener('wheel', (event) => {
		if (event.ctrlKey) {
			event.preventDefault();
			zoomTo(zoom * Math.exp(-event.deltaY / 200), event.clientX, event.clientY);
		}
	}, {passive: false});
	const fingers = new Map();
	let pinch = null;
	const apart = () => {
		const [a, b] = [...fingers.values()];
		return [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
	};
	parts.pages.addEventListener('pointerdown', (event) => {
		if (event.pointerType === 'touch') {
			fingers.set(event.pointerId, [event.clientX, event.clientY]);
			pinch = fingers.size === 2 ? [apart()[0], zoom] : null;
		}
	});
	parts.pages.addEventListener('pointermove', (event) => {
		if (fingers.has(event.pointerId)) {
			fingers.set(event.pointerId, [event.clientX, event.clientY]);
			if (pinch !== null && fingers.size === 2) {
				const [distance, x, y] = apart();
				zoomTo(pinch[1] * distance / pinch[0], x, y);
			}
		}
	});
	const lift = (event) => {
		fingers.delete(event.pointerId);
		pinch = null;
	};
	parts.pages.addEventListener('pointerup', lift);
	parts.pages.addEventListener('pointercancel', lift);
	// The close event comes a task after the window shuts: a window opened again by then keeps its document.
	dialog.addEventListener('close', () => {
		if (dialog.open) {
			return;
		}
		now.asked.abort();
		seen.disconnect();
		if (parts.menu.matches(':popover-open')) {
			parts.menu.hidePopover();
		}
		if (now.link.isConnected) {
			now.link.focus({focusVisible: ring});
		}
	});
	document.body.append(dialog);
	return dialog;
};

// The first copy of the package on a page opens the documents; a copy linked again, from another address, opens none.
const ON = Symbol.for('redz-ui.document');
if (!globalThis[ON]) {
	globalThis[ON] = true;
	document.addEventListener('click', (event) => {
		const link = event.target instanceof Element ? event.target.closest(LINK) : null;
		if (link === null || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
			return;
		}
		const href = own(link.href);
		const door = link.dataset.document.trim() === '' ? null : own(link.dataset.document);
		if (href === null || (door === null && link.dataset.document.trim() !== '')) {
			return;
		}
		event.preventDefault();
		open(link, href, door);
	});
}
