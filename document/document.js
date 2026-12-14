// REDZ.UI, the document window (a package of the release, linked apart or on demand): a link with data-document opens
// its document in a window over the page - in the top layer, over an open dialog too -, its pages as pictures in a
// column. The link names three addresses of the page's origin: href, where it leads without this script - the
// document's own page, or the PDF itself -; data-document, the door that draws the pages: one GET with the session's
// cookies, answered by {name, pages: [{src, width, height}], total} - each page's picture at src, width and height its
// pixels; total, when the door drew fewer pages than the document has, how many it has -; data-document-pdf, the PDF's
// address when the href is not it. A door that draws the document in more than one format adds {format, formats:
// [{format, door, pdf}]} - each format a size and a turn, a4-portrait, with its own door's and PDF's addresses - and
// mm: [w, h] to each page, its sheet's size: a strip under the head then offers the sizes and the turns, a choice asks
// that format's door, shows its pages, takes its PDF and says the change on the link, redz:document-format, for the
// page to keep. An empty data-document or an empty pages show that no preview can be had; a door
// that does not answer so within twenty seconds is said, with a button that asks again. The window is named by the
// link's title, else its words; the file by the door's name, else the link's download, else the PDF address's last
// part. The head zooms - its buttons, two fingers, the wheel with Control (a trackpad's pinch), + and - on the pages,
// 0 back to the width -; the foot closes, prints, downloads and shares.
// Every action ends where the device can take it. Share opens a menu - the page in view as a picture, all pages as
// pictures when there are several, the whole PDF - and hands the files to the device's share sheet: a file is made in
// the press and shared while the press still lives (about five seconds in every engine), and one that comes later is
// kept and said, for one more press; where the device shares no files, they download. Download is a link to the PDF;
// in an app added to the Home Screen of an iPhone or iPad, where such a link shows the file with no way back, it hands
// the PDF to the sheet (Save to Files). Print on a computer whose browser shows PDFs itself prints the PDF from a frame
// of the window, loaded once the pages are shown: Safari, Chrome and Firefox print it at its own size, turned onto the
// dialog's sheet where it is wider - Safari never takes a sheet's size from a page's CSS. Before the frame holds it,
// and on a phone or a tablet, Print prints the pictures, a page to a sheet, each sheet its page's size where the door
// gives it, and watches that printing began: where print() starts nothing - that app on some versions, a page Safari
// took from its back-forward cache - the PDF goes to the sheet, whose Print prints it. A PDF fetched for the sheet is
// checked to be one: a sign-in page answered in its place is said, not shared. While open the window holds one entry
// of its own in the history, so that the device's Back closes the window and leaves the page. A press made before this
// script is alive is held from the head (js/hold-head.js) and opens here. Its words are the page's texts document.*,
// close and downloaded. A link of another origin, or pressed with a modifier key, is left to the browser. A link with
// data-document-only="app" opens the window only inside an app (js/in-app.js) - added to the Home Screen of an iPhone
// or iPad, where a link to the file has no way back, or a WebView of an Android app, which shows no PDF -: elsewhere
// its press is the browser's, its target as written. In such a WebView, with no share sheet unless its app gives the page
// one, a file the window makes cannot be shared or downloaded: Share is hidden, and a document with no preview says
// document.none.save, else document.none; Download stays a link to the PDF, which the app downloads or not.
import {announce} from '../js/say.js';
import {text, textCount} from '../js/text.js';
import {focus, pressed} from '../js/focus.js';
import {homeScreen, inApp, webView} from '../js/in-app.js';

const LINK = 'a[data-document][href]';
const LEAST = 0.5;
const MOST = 3;
const STEP = 0.25;
/** How long the door may take, how long printing may take to begin, when a picture that failed is asked again by itself, how long the window's words stay. */
const DOOR = 20000;
const WATCH = 2000;
/** How long a frame's PDF is given after its load before Print trusts it: WebKit's view of a PDF in a frame holds no
 *  document for a moment, and prints it turned or blank meanwhile. */
const SETTLE = 300;
/** A format: a size, then its turn. */
const FORMAT = /^([a-z][a-z0-9]*)-(portrait|landscape)$/;
const AGAIN = [1000, 3000];
const SAID = 8000;
/** The mark of the window's own entry in the history. */
const MARK = 'redz-ui.document';
let win = null;
let parts = null;
let now = null;
let zoom = 1;
/** Whether the window's entry is in the history; the fuse of its step back while that is on its way, else 0; whether
 *  print() was seen to start nothing here. */
let entry = false;
let leaving = 0;
let paperless = false;
let told = 0;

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

/** Whether the device prints a frame's PDF as the PDF: a computer. iOS and iPadOS draw a frame's PDF as one picture of
 *  its first page, and an Android browser's frame is not known to print it: they print the pictures. */
const framesPrint = () => !/Android|iPhone|iPad|iPod/.test(navigator.userAgent) && !(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** A size as people write it: a4 as A4, letter as Letter. */
const sizeName = (size) => (/^[a-z]\d+$/.test(size) ? size.toUpperCase() : size[0].toUpperCase() + size.slice(1));

/** Says words in the window, under its head, and to a screen reader; '' takes them away. */
const tell = (words) => {
	clearTimeout(told);
	parts.say.textContent = words;
	if (words !== '') {
		announce(words);
		told = setTimeout(() => tell(''), SAID);
	}
};

/** Hands the file to the browser as a download, and says so. */
const save = (file) => {
	const link = make('a', {href: URL.createObjectURL(file), download: file.name});
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 10000);
	announce(text('downloaded', {name: file.name}));
};

/** Hands the files to the device's share sheet where it takes them, and downloads them elsewhere. A sheet the person
 *  closes is no failure; one refused because the press ran out is said, the files kept for one more press; another
 *  failure downloads the files, except in the installed app, where a download has no way back. */
const send = (files) => {
	const down = () => files.forEach((file, i) => setTimeout(() => save(file), i * 300));
	if (typeof navigator.share !== 'function' || navigator.canShare?.({files}) !== true) {
		homeScreen() ? tell(text('document.failed')) : down();
		return;
	}
	navigator.share({files}).catch((error) => {
		if (error?.name === 'NotAllowedError') {
			tell(text('document.ready'));
		} else if (error?.name !== 'AbortError') {
			console.error('REDZ.UI: the document\'s files could not be shared', error);
			homeScreen() ? tell(text('document.failed')) : down();
		}
	});
};

/** Does the step with the files a press asks for: at once when they are made, within the press when they come while it
 *  still lives; files that come after it are kept, and said, for one more press - a sheet opens only within a press.
 *  The button is busy meanwhile; a file that cannot be made is said. */
const within = (button, files, step) => {
	const asked = now;
	button.setAttribute('aria-busy', 'true');
	files().then((made) => {
		button.removeAttribute('aria-busy');
		if (asked !== now || !win.open) {
			return;
		}
		if (navigator.userActivation?.isActive === false) {
			tell(text('document.ready'));
			return;
		}
		step(made);
	}, (error) => {
		button.removeAttribute('aria-busy');
		if (asked === now && error?.name !== 'AbortError') {
			console.error('REDZ.UI: the document\'s file could not be made', error);
			tell(text('document.failed'));
		}
	});
};

/** The PDF as a file, fetched once for the open document and checked to be a PDF: a sign-in page answered in its place
 *  is refused. A fetch that failed is made again by the next press. */
const pdfFiles = () => {
	const asked = now;
	asked.file ??= fetch(asked.pdf, {credentials: 'same-origin', signal: asked.asked.signal}).then((answer) => (answer.ok ? answer.blob() : Promise.reject(new Error('HTTP ' + answer.status)))).then((blob) => blob.slice(0, 1024).text().then((start) => (start.includes('%PDF-') ? blob : Promise.reject(new Error('the answer of ' + asked.pdf + ' is not a PDF'))))).catch((error) => {
		asked.file = null;
		throw error;
	});
	return asked.file.then((blob) => [new File([blob], asked.name, {type: 'application/pdf'})]);
};

/** The page's picture as a PNG file, on white, made once for the open document; one that failed is made again by the
 *  next press. */
const pictureOf = (place) => {
	const asked = now;
	const image = images()[place];
	image.loading = 'eager';
	return asked.pictures[place] ??= image.decode().then(() => new Promise((done, fail) => {
		const canvas = make('canvas', {width: image.naturalWidth, height: image.naturalHeight});
		const paint = canvas.getContext('2d');
		paint.fillStyle = '#fff';
		paint.fillRect(0, 0, canvas.width, canvas.height);
		paint.drawImage(image, 0, 0);
		canvas.toBlob((blob) => (blob === null ? fail(new Error('no PNG')) : done(new File([blob], asked.name.replace(/\.pdf$/i, '') + '-' + (place + 1) + '.png', {type: 'image/png'}))), 'image/png');
	})).catch((error) => {
		delete asked.pictures[place];
		throw error;
	});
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

/** A link that downloads the PDF, with the foot's words; in the installed app it hands the PDF to the sheet. */
const saver = (attributes = {}) => {
	const link = make('a', {class: 'btn', href: now?.pdf ?? '#', download: now?.name ?? '', ...attributes}, icon('download'), make('span', {}, text('document.download')));
	link.addEventListener('click', (event) => {
		if (now?.drawing) {
			event.preventDefault();
		} else if (homeScreen()) {
			event.preventDefault();
			tell('');
			within(link, pdfFiles, send);
		}
	});
	return link;
};

/** A page's picture: one that fails is asked again by itself, twice, and then offers a button that asks. */
const picture = (page, i, count) => {
	const image = make('img', {class: 'document-page', src: page.src, width: String(page.width), height: String(page.height), alt: text('document.page', {position: i + 1, count}), loading: i < 2 ? 'eager' : 'lazy', decoding: 'async'});
	if (page.width > page.height) {
		image.dataset.wide = '';
	}
	let tries = 0;
	const again = make('button', {class: 'btn btn-sm document-again', type: 'button'}, icon('arrow-clockwise'), text('document.retry'));
	const load = () => {
		again.remove();
		image.src = page.src;
	};
	again.addEventListener('click', () => {
		tries = 0;
		load();
	});
	image.addEventListener('error', () => {
		if (tries < AGAIN.length) {
			setTimeout(() => image.isConnected && load(), AGAIN[tries++]);
		} else {
			image.after(again);
		}
	});
	return image;
};

/** The pages the door answered, or the note that there are none to see. */
const draw = (pages, total) => {
	const box = parts.pages;
	box.removeAttribute('aria-busy');
	box.replaceChildren();
	now.pages = pages;
	win.toggleAttribute('data-pages', pages.length > 0);
	if (pages.length === 0) {
		box.append(note('file-earmark-pdf', (parts.share.hidden && text('document.none.save', {}, true)) || text('document.none')));
		return;
	}
	pages.forEach((page, i) => {
		const image = picture(page, i, pages.length);
		box.append(image);
		seen.observe(image);
	});
	if (total > pages.length) {
		box.append(note('files', text('document.partial', {count: pages.length, total}), saver()));
	}
};

/** The door's answer in its shape, for the open document, within the time. */
const knock = (door, asked) => fetch(door, {credentials: 'same-origin', signal: AbortSignal.any([asked.asked.signal, AbortSignal.timeout(DOOR)])}).then((answer) => (answer.ok ? answer.json() : Promise.reject(new Error('HTTP ' + answer.status)))).then((answer) => shape(answer, door) ?? Promise.reject(new Error('not {name, pages: [{src, width, height}], total}')));

/** Asks the door for the open document's pages; an answer that is not theirs within the time is said, with a button
 *  that asks again and, when the link leads to the document's own page, a link to it. */
const ask = (door) => {
	const asked = now;
	const box = parts.pages;
	box.setAttribute('aria-busy', 'true');
	box.replaceChildren(note('hourglass-split', text('document.loading')));
	win.removeAttribute('data-pages');
	knock(door, asked).then((found) => {
		if (asked === now) {
			now.name = nameOf(found.name, now.name);
			parts.download.download = now.name;
			now.format = found.format;
			now.formats = found.formats;
			draw(found.pages, found.total);
			paper();
			frame();
		}
	}, (error) => {
		if (asked !== now || asked.asked.signal.aborted) {
			return;
		}
		console.error('REDZ.UI: the document door ' + door + ' gave no pages', error);
		const again = make('button', {class: 'btn', type: 'button'}, icon('arrow-clockwise'), text('document.retry'));
		again.addEventListener('click', () => ask(door));
		box.removeAttribute('aria-busy');
		box.replaceChildren(note('exclamation-triangle', text('document.failed'), make('div', {class: 'document-ways'}, again, ...(asked.href === asked.pdf ? [] : [make('a', {class: 'btn', href: asked.href}, text('document.open'))]))));
	});
};

/** The door's answer, when it has the shape: {name, pages: [{src, width, height, mm}], total, format, formats}; null
 *  otherwise. A page's mm, its sheet's size, is kept when it is two sizes; the formats when each has a format of a size
 *  and a turn, once, and a door and a PDF of the page's origin, and format is one of them - else neither. */
const shape = (answer, door) => {
	if (answer === null || typeof answer !== 'object' || !Array.isArray(answer.pages)) {
		return null;
	}
	const at = (address) => {
		try {
			return typeof address === 'string' && address.trim() !== '' ? own(new URL(address, door).href) : null;
		} catch {
			return null;
		}
	};
	const pages = answer.pages.map((page) => ({src: at(page?.src)?.href, width: Number(page?.width), height: Number(page?.height), mm: Array.isArray(page?.mm) && page.mm.length === 2 && page.mm.every((side) => Number(side) > 0) ? page.mm.map(Number) : null}));
	if (pages.some((page) => !page.src || !(page.width > 0) || !(page.height > 0))) {
		return null;
	}
	const formats = Array.isArray(answer.formats) ? answer.formats.map((one) => ({format: typeof one?.format === 'string' ? one.format : '', door: at(one?.door)?.href, pdf: at(one?.pdf)?.href})) : [];
	const usable = formats.every((one) => FORMAT.test(one.format) && one.door && one.pdf) && new Set(formats.map((one) => one.format)).size === formats.length && formats.some((one) => one.format === answer.format);
	return {name: typeof answer.name === 'string' ? answer.name.trim() : '', pages, total: Number.isInteger(answer.total) ? answer.total : 0, format: usable ? answer.format : '', formats: usable ? formats : []};
};

/** The strip of the formats the door draws, under the head: the sizes, then the two turns, one the size shown is not
 *  drawn in unavailable; hidden for a door of one format. Drawn anew for each format shown, the focus kept on the
 *  choice it was on. */
const paper = () => {
	const strip = parts.format;
	const held = strip.contains(document.activeElement) ? document.activeElement.dataset.choice : undefined;
	strip.hidden = now.formats.length < 2;
	if (strip.hidden) {
		strip.replaceChildren();
		return;
	}
	const [, size, turn] = FORMAT.exec(now.format);
	const has = (format) => now.formats.some((one) => one.format === format);
	const choice = (format, key, words, ...more) => {
		const button = make('button', {class: 'btn btn-sm', type: 'button', 'aria-pressed': String(format === now.format), 'data-choice': key}, ...more, make('span', {}, words));
		button.disabled = !has(format);
		button.addEventListener('click', () => choose(format));
		return button;
	};
	const group = (id, words, ...choices) => make('div', {class: 'document-format-group'}, make('span', {class: 'document-format-label', id}, words), make('div', {class: 'btn-group', role: 'group', 'aria-labelledby': id}, ...choices));
	const sizes = [...new Set(now.formats.map((one) => FORMAT.exec(one.format)[1]))];
	strip.replaceChildren(
		group('redz-document-paper', text('document.paper'), ...sizes.map((one) => choice(has(one + '-' + turn) ? one + '-' + turn : now.formats.find((listed) => listed.format.startsWith(one + '-')).format, one, sizeName(one)))),
		group('redz-document-turn', text('document.orientation'), choice(size + '-portrait', 'portrait', text('document.orientation.portrait'), icon('file-text')), choice(size + '-landscape', 'landscape', text('document.orientation.landscape'), icon('file-text'))));
	if (held !== undefined) {
		focus(strip.querySelector('[data-choice="' + held + '"]') ?? strip.querySelector('[aria-pressed="true"]'));
	}
};

/** Holds the strip and the foot's actions while another format is drawn, its pages dimmed: they keep the format shown
 *  until the new one comes. */
const hold = (on) => {
	now.drawing = on;
	on ? parts.pages.setAttribute('aria-busy', 'true') : parts.pages.removeAttribute('aria-busy');
	for (const part of [...parts.format.querySelectorAll('button'), parts.print, parts.download, parts.share]) {
		on ? part.setAttribute('aria-disabled', 'true') : part.removeAttribute('aria-disabled');
	}
};

/** Draws the document in the format: asks its door, and when its pages come shows them, takes its PDF for Download,
 *  Share and Print and says the change on the link, redz:document-format, for the page to keep. A door that fails is
 *  said, and the format shown stays. */
const choose = (format) => {
	const to = now.formats.find((one) => one.format === format);
	if (to === undefined || format === now.format || now.drawing) {
		return;
	}
	const asked = now;
	const previous = now.format;
	tell('');
	hold(true);
	knock(to.door, asked).then((found) => {
		if (asked !== now) {
			return;
		}
		hold(false);
		now.pdf = to.pdf;
		now.file = null;
		now.pictures = [];
		now.name = nameOf(found.name, now.name);
		now.format = found.format || format;
		now.formats = found.formats.length > 0 ? found.formats : now.formats;
		parts.download.href = now.pdf;
		parts.download.download = now.name;
		draw(found.pages, found.total);
		paper();
		frame();
		if (now.link.isConnected) {
			now.link.dispatchEvent(new CustomEvent('redz:document-format', {bubbles: true, detail: {format: now.format, previous}}));
		}
	}, (error) => {
		if (asked !== now || asked.asked.signal.aborted) {
			return;
		}
		hold(false);
		console.error('REDZ.UI: the document door ' + to.door + ' gave no pages', error);
		tell(text('document.failed'));
	});
};

/** The window's frame, empty: one of its own for each PDF, whose first load leaves no entry in the history. */
const blank = () => {
	const holder = make('iframe', {class: 'document-print-frame', title: '', tabindex: '-1', inert: ''});
	parts.frame?.replaceWith(holder);
	parts.frame = holder;
	return holder;
};

/** The PDF shown, in the window's frame, for Print on a computer to print it as the PDF: trusted a moment after its
 *  load, when it holds a PDF - Firefox's viewer, of another origin, does not say - and not a sign-in page answered in
 *  its place. Loaded once the pages are shown, so that they never wait for it, and only where the browser shows a PDF
 *  itself: one set to download PDFs would save the file at every opening. */
const frame = () => {
	const asked = now;
	now.framed = false;
	if (!framesPrint() || homeScreen() || navigator.pdfViewerEnabled !== true) {
		blank();
		return;
	}
	const holder = blank();
	holder.onload = () => setTimeout(() => {
		let type = null;
		try {
			type = holder.contentDocument?.contentType ?? null;
		} catch {
		}
		if (asked === now) {
			now.framed = holder.src === now.pdf && win.open && (type === null || type === 'application/pdf');
		}
	}, SETTLE);
	holder.src = now.pdf;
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

/** Whether the history stands on an entry of the window's. */
const marked = () => history.state?.[MARK] === true;

/** The window's own entry in the history, while it is open: the device's Back closes the window, not the page. The
 *  entry keeps the page's own state beside its mark; one the window left under the page is taken up again. While the
 *  step back of a window just closed is on its way nothing is pushed - Firefox drops a step back that a pushState
 *  follows, and the entries would pile up: the entry is taken when the step lands. */
const enter = () => {
	if (entry || leaving !== 0) {
		return;
	}
	const state = history.state;
	try {
		if (!marked()) {
			history.pushState({...(state !== null && typeof state === 'object' && !Array.isArray(state) ? state : {}), [MARK]: true}, '');
		}
		entry = true;
	} catch {
	}
};

/** The window's step back landed, or three seconds went by without it - dropped, as a page's own navigation drops
 *  it: a window opened again by then takes its entry now, and under a closed one another entry the window left goes
 *  out as well. */
const landed = (event) => {
	clearTimeout(leaving);
	leaving = 0;
	if (win?.open) {
		enter();
	} else if (event !== undefined && marked()) {
		leave();
	}
};

/** Takes the window's entry out of the history: one step back, which lands a moment later. */
const leave = () => {
	leaving = setTimeout(landed, 3000);
	history.back();
};

/** Opens the link's document in the window: its page or PDF, the PDF, the door or null. */
const open = (link, href, pdf, door) => {
	win ??= build();
	now?.asked.abort();
	now = {link, href: href.href, pdf: pdf.href, name: nameOf(link.getAttribute('download'), lastOf(pdf)), title: link.title.trim() || link.textContent.trim(), pages: [], pictures: [], file: null, at: 0, asked: new AbortController(), format: '', formats: [], drawing: false, framed: false};
	parts.title.textContent = now.title;
	parts.count.textContent = '';
	parts.download.href = now.pdf;
	parts.download.download = now.name;
	parts.share.hidden = webView() && typeof navigator.share !== 'function';
	paper();
	hold(false);
	tell('');
	zoomTo(1);
	if (!win.open) {
		win.showModal();
		enter();
	}
	focus(parts.pages, {preventScroll: true});
	if (homeScreen()) {
		// The installed app's Download and, where print() is dead, its Print hand the PDF to the sheet: it comes now.
		pdfFiles().catch(() => {});
	}
	if (door === null) {
		draw([], 0);
		return;
	}
	ask(door);
};

/** Opens the document of a pressed link, when its addresses are the page's origin's; false leaves it to the browser. */
const press = (link) => {
	if (link.dataset.documentOnly === 'app' && !inApp()) {
		return false;
	}
	const href = own(link.href);
	const named = (link.dataset.documentPdf ?? '').trim();
	const pdf = named === '' ? href : own(named);
	const asked = link.dataset.document.trim();
	const door = asked === '' ? null : own(asked);
	if (href === null || pdf === null || (door === null && asked !== '')) {
		return false;
	}
	open(link, href, pdf, door);
	return true;
};

/** The share menu's items: the page in view, all pages, the PDF. A press makes its files and hands them to the sheet
 *  (within); the page in view and the PDF are made as the menu opens, to be there for the press. */
const offer = () => {
	const all = images();
	const item = (glyph, words, files, early = '') => {
		const button = make('button', {class: 'menu-item', type: 'button', role: 'menuitem'}, icon(glyph), words);
		button.addEventListener('click', () => {
			tell('');
			parts.menu.matches(':popover-open') && parts.menu.hidePopover();
			within(parts.share, files, send);
		});
		if (early !== '' && sharesFiles(early)) {
			files().catch(() => {});
		}
		return button;
	};
	const items = [];
	if (all.length > 0) {
		const at = now.at;
		items.push(item('image', text('document.share.page'), () => pictureOf(at).then((one) => [one]), 'image/png'));
		if (all.length > 1) {
			items.push(item('images', textCount('document.share.pages', all.length), () => Promise.all(all.map((image, i) => pictureOf(i)))));
		}
	}
	items.push(item('file-earmark-pdf', text('document.share.pdf'), pdfFiles, 'application/pdf'));
	parts.menu.replaceChildren(...items);
};

/** Print where print() starts nothing: the PDF goes to the device's sheet, whose Print prints it; where the device has
 *  no such sheet, that is said. */
const printPdf = () => {
	if (!sharesFiles('application/pdf')) {
		tell(text('document.print.none'));
		return;
	}
	within(parts.print, pdfFiles, (files) => {
		tell(text('document.print.sheet'));
		send(files);
	});
};

/** Prints the PDF from the window's frame where it holds it; else the pictures once every one is loaded, within the
 *  press, and watches that printing began: where it did not, the PDF is printed through the sheet, now and from then
 *  on. */
const printAll = () => {
	tell('');
	if (now.drawing) {
		return;
	}
	if (paperless) {
		printPdf();
		return;
	}
	if (now.framed) {
		try {
			parts.frame.contentWindow.print();
			return;
		} catch (error) {
			console.error('REDZ.UI: the document\'s PDF could not be printed from its frame', error);
		}
	}
	const all = images();
	for (const image of all) {
		image.loading = 'eager';
	}
	within(parts.print, () => Promise.all(all.map((image) => image.decode().catch(() => null))), () => {
		const asked = now;
		let began = false;
		const begin = () => {
			began = true;
		};
		addEventListener('beforeprint', begin, {once: true});
		print();
		setTimeout(() => {
			removeEventListener('beforeprint', begin);
			if (!began && win.open && asked === now) {
				paperless = true;
				printPdf();
			}
		}, WATCH);
	});
};

/** Each sheet of the paper its page's size, with no margin of the print's, where the door gives the sizes: Chrome and
 *  Firefox then print a page at its own size, centred on the dialog's paper. A sheet of the page's own, not a style
 *  element, which a page's Content Security Policy may refuse. */
const sheets = new CSSStyleSheet();
const sized = (on) => {
	const tall = now?.pages.find((page) => page.width <= page.height)?.mm;
	const wide = now?.pages.find((page) => page.width > page.height)?.mm;
	const rule = (name, mm) => (mm ? '@page ' + name + ' { size: ' + mm[0] + 'mm ' + mm[1] + 'mm; margin: 0; }' : '');
	sheets.replaceSync(on ? rule('redz-document-tall', tall) + rule('redz-document-wide', wide) : '');
	document.adoptedStyleSheets = [...document.adoptedStyleSheets.filter((one) => one !== sheets), ...(on ? [sheets] : [])];
};

// The paper: the pictures in the page's flow, not in the top layer, so that every engine breaks them onto sheets. A
// print that begins, however it was asked, shows that printing starts here.
addEventListener('beforeprint', () => {
	paperless = false;
	if (win?.open && now.pages.length > 0) {
		document.body.append(make('div', {class: 'document-paper'}, ...images().map((image) => {
			const copy = make('img', {src: image.currentSrc || image.src, alt: image.alt});
			copy.toggleAttribute('data-wide', image.hasAttribute('data-wide'));
			return copy;
		})));
		sized(true);
	}
});
addEventListener('afterprint', () => {
	document.querySelectorAll('.document-paper').forEach((paper) => paper.remove());
	sized(false);
});

/** The window, made on first need. */
const build = () => {
	const button = (name, words, ...more) => make('button', {class: 'btn', type: 'button'}, icon(name), make('span', {}, words), ...more);
	parts = {
		title: make('h2', {class: 'dialog-title', id: 'redz-document-title', tabindex: '-1', autofocus: ''}),
		count: make('span', {class: 'document-count'}),
		out: make('button', {class: 'btn btn-icon btn-text', type: 'button', 'aria-label': text('document.zoom_out')}, icon('zoom-out')),
		fit: make('button', {class: 'btn btn-text btn-sm document-fit', type: 'button'}, make('span', {}, '100%'), make('span', {class: 'visually-hidden'}, ' ' + text('document.fit'))),
		into: make('button', {class: 'btn btn-icon btn-text', type: 'button', 'aria-label': text('document.zoom_in')}, icon('zoom-in')),
		say: make('p', {class: 'document-say'}),
		format: make('div', {class: 'document-format', hidden: ''}),

		pages: make('div', {class: 'dialog-body document-pages', tabindex: '0', role: 'region', 'aria-label': text('document.pages')}),
		menu: make('div', {class: 'menu', id: 'redz-document-menu', popover: '', role: 'menu', 'aria-label': text('document.share')}),
		close: button('x-lg', text('close')),
		print: button('printer', text('document.print')),
		download: saver(),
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
		parts.format,
		parts.say,
		parts.pages,
		make('div', {class: 'dialog-footer document-foot'}, parts.close, parts.print, parts.download, parts.share, parts.menu),
		blank());
	// While another format is drawn the share menu waits too.
	parts.share.addEventListener('click', (event) => now.drawing && event.preventDefault());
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
		tell('');
		now.framed = false;
		blank();
		if (parts.menu.matches(':popover-open')) {
			parts.menu.hidePopover();
		}
		// Closed by its own means, the window takes its entry out of the history; closed by Back, the entry is gone.
		if (entry) {
			entry = false;
			if (marked()) {
				leave();
			}
		}
		if (now.link.isConnected) {
			focus(now.link);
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
		if (press(link)) {
			event.preventDefault();
		}
	});
	// The device's Back, while the window is open, takes the window's entry: the window closes and the page stays. A
	// step onto an entry the window left, with no window open, goes on out of it.
	addEventListener('popstate', (event) => {
		if (leaving !== 0) {
			landed(event);
		} else if (marked()) {
			if (!win?.open) {
				leave();
			}
		} else if (entry) {
			entry = false;
			if (win?.open) {
				win.close();
			}
		}
	});
	// An entry left by a window that a reload closed is taken out.
	if (marked()) {
		leave();
	}
	// A press made before this script was alive, held by js/hold-head.js, opens now, its focus ringed when a key made it.
	globalThis[Symbol.for('redz-ui.hold')]?.take('document', (link, key) => {
		pressed(key);
		return press(link);
	});
}
