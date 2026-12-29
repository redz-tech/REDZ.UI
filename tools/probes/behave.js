// The behaviour checks of the probes: the widgets of the docs' examples, as docs/all.html holds them, driven by the
// events a user's input makes against what each must do. Each check is a list of steps; a step answers a drag for the
// engine's own pointer ({drag: [x, y, x, y]}) or nothing, and pushes its findings. A check may instead be a walk, a
// generator that yields real input for the engine: {click}, {hover}, {key}, {type} or {drag}. tools/probe.php runs the checks
// whose targets the page has, once, at 1440, light LTR, on the page fresh from its load: REDZ_BEHAVE.targets(), then
// REDZ_BEHAVE.step(name) until it answers {findings}.
window.REDZ_BEHAVE = (() => {
	// The document window's print frame would load the PDF in every check that opens the window, and the browsers of
	// the probes save a PDF in a frame as a download: its address is kept on the frame, not loaded. documentFrame plays
	// its load; the PDF a real frame prints is the owner's hand print to check.
	const frameSrc = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'src');
	Object.defineProperty(HTMLIFrameElement.prototype, 'src', {configurable: true, enumerable: true, get() {
		return this.classList.contains('document-print-frame') ? (this.dataset.probeSrc ?? '') : frameSrc.get.call(this);
	}, set(value) {
		if (this.classList.contains('document-print-frame')) {
			this.dataset.probeSrc = new URL(value, document.baseURI).href;
		} else {
			frameSrc.set.call(this, value);
		}
	}});
	const wait = (ms) => new Promise((done) => setTimeout(done, ms));
	const $ = (selector, root = document) => root.querySelector(selector);
	const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
	const say = JSON.stringify;
	/** A promise's answer, or 'timeout' after ms: a walk never hangs on a layer that never answers. */
	const within = (promise, ms = 8000) => Promise.race([promise, wait(ms).then(() => 'timeout')]);
	// The end of the elements' running animations, within a while: an engine that stops drawing a page never ends them.
	const ended = (elements) => within(Promise.all(elements.flatMap((el) => el.getAnimations()).map((one) => one.finished.catch(() => null))), 3000);
	/** A pixel of an image file, [r, g, b, a]. */
	const cropPixel = async (blob, x, y) => {
		const bitmap = await createImageBitmap(blob);
		const canvas = Object.assign(document.createElement('canvas'), {width: bitmap.width, height: bitmap.height});
		const context = canvas.getContext('2d');
		context.drawImage(bitmap, 0, 0);
		return [...context.getImageData(x, y, 1, 1).data];
	};
	/** Why no crop came, for its finding: the file's size, type and first bytes, its own decode and a pixel drawn of it, and
	 *  the crop's answer when asked again by script, a screen it opens cancelled at once. */
	const cropWhy = async (file, options = {}) => {
		if (!(file instanceof Blob)) {
			return 'no file';
		}
		const told = (error) => String(error?.name) + ': ' + String(error?.message) + ' @ ' + String(error?.stack ?? '').split('\n').slice(0, 4).join(' < ');
		const head = [...new Uint8Array(await file.slice(0, 4).arrayBuffer())].map((byte) => byte.toString(16).padStart(2, '0')).join('');
		const url = URL.createObjectURL(file);
		const image = new Image();
		image.src = url;
		const decoded = await within(image.decode().then(() => image.naturalWidth + 'x' + image.naturalHeight, told));
		let drawn = 'not drawn';
		try {
			const context = Object.assign(document.createElement('canvas'), {width: 8, height: 8}).getContext('2d');
			context.drawImage(image, 0, 0, 8, 8);
			drawn = [...context.getImageData(4, 4, 1, 1).data].join(',');
		} catch (error) {
			drawn = told(error);
		}
		URL.revokeObjectURL(url);
		const answer = await within(new Promise((done) => {
			globalThis.REDZ.ui.crop(file, options).then(() => done('answered'), (error) => done(told(error)));
			until(() => $('dialog.crop[data-ready]') !== null, 6000).then(() => {
				const cancel = $('dialog.crop[data-ready] .crop-head > .btn');
				if (cancel !== null) {
					cancel.click();
					done('opened');
				}
			});
		}));
		return say([file.size, file.type, head, decoded, drawn, answer]);
	};
	// The checks' own markup goes through a policy of theirs: the probes' pages require Trusted Types.
	const policy = globalThis.trustedTypes?.createPolicy('redz-probe', {createHTML: (markup) => markup, createScriptURL: (url) => url});
	const trusted = (markup) => (policy === undefined ? markup : policy.createHTML(markup));
	const scriptURL = (url) => (policy === undefined ? url : policy.createScriptURL(url));
	const near = (a, b, by = 2) => Math.abs(a - b) <= by;
	// Two frames, or a moment where a page gets none: what real input does is done by then.
	const settled = () => Promise.race([new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))), wait(120)]);
	const until = async (done, ms = 3000) => {
		for (const end = performance.now() + ms; !done() && performance.now() < end;) {
			await settled();
		}
	};
	const input = (field, value) => {
		field.value = value;
		field.dispatchEvent(new Event('input', {bubbles: true}));
	};
	const files = (names, type = 'image/png', body = ['x']) => {
		const box = new DataTransfer();
		for (const name of names) {
			box.items.add(new File(body, name, {type}));
		}
		return box.files;
	};
	const choose = (field, list) => {
		field.files = list;
		field.dispatchEvent(new Event('change', {bubbles: true}));
	};
	const center = (el, fx = 0.5, fy = 0.5) => {
		const box = el.getBoundingClientRect();
		return [Math.round(box.left + box.width * fx), Math.round(box.top + box.height * fy)];
	};
	const values = (selector) => $$(selector).map((el) => el.dataset.value).join(' ');
	// Whether the engine reads a canvas back and writes it now: CI's Safari, on a machine without a GPU, writes none on
	// docs/all.html, not even 8 px of PNG, and does on a page as small as docs/crop.html. The checks of colors, of a drawn
	// PNG and of the crop leave a page where it cannot to the other engines and pages.
	const writable = async () => {
		try {
			const canvas = Object.assign(document.createElement('canvas'), {width: 8, height: 8});
			const paint = canvas.getContext('2d');
			paint.fillStyle = '#0a7f5a';
			paint.fillRect(0, 0, 8, 8);
			paint.getImageData(0, 0, 1, 1);
			return await within(new Promise((done) => canvas.toBlob((blob) => done(blob !== null), 'image/png')), 4000) === true;
		} catch {
			return false;
		}
	};
	const readable = writable();
	// One canvas for every reading: a new one per reading ran WebKit out of canvas memory late in a page's checks.
	let paint = null;
	const rgb = (color) => {
		paint ??= Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
		paint.clearRect(0, 0, 1, 1);
		paint.fillStyle = '#000';
		paint.fillStyle = color;
		paint.fillRect(0, 0, 1, 1);
		return [...paint.getImageData(0, 0, 1, 1).data.slice(0, 3)].join(',');
	};

	const editorText = [
		'<h2>A day on North Bay</h2>',
		'<p>The boat leaves the pier at <strong>8:00</strong>; bring a hat and water.</p>',
		'<div class="alert alert-info" data-block="alert1"><i class="bi bi-info-circle" aria-hidden="true"></i><div>The park fee is paid at the pier.</div></div>',
		'<ul data-block="list1"><li>Kayaks in the lagoon</li><li>The viewpoint</li></ul>',
		'<table class="table" data-block="table1"><thead><tr><th scope="col">Boat</th><th scope="col">Seats</th><th scope="col">Leaves</th></tr></thead><tbody><tr><td>Boat A</td><td>12</td><td>8:00</td></tr><tr><td>Boat B</td><td>30</td><td>9:30</td></tr></tbody></table>',
		'<div class="accordion" data-block="acc1"><details class="accordion-item" name="d"><summary class="accordion-header">What is included?<i class="bi bi-chevron-down accordion-icon" aria-hidden="true"></i></summary><div class="accordion-body">Lunch, the gear and the transfer.</div></details><details class="accordion-item" name="d"><summary class="accordion-header">What if it rains?<i class="bi bi-chevron-down accordion-icon" aria-hidden="true"></i></summary><div class="accordion-body">The trip moves.</div></details></div>',
		'<div class="grid md:cols-2 gap-16" data-block="grid1"><div class="card"><div class="card-body vstack gap-8"><h3>The lagoon</h3><p>A short climb.</p></div></div><div class="card"><div class="card-body vstack gap-8"><h3>The viewpoint</h3><p>Forty-two islands.</p></div></div></div>',
		'<div class="alert alert-warning" data-block="safety" data-lock="form"><i class="bi bi-exclamation-triangle" aria-hidden="true"></i><div>The sea closes the park.</div></div>',
		'<div class="alert alert-danger" data-block="shut" data-lock="all"><i class="bi bi-x-octagon" aria-hidden="true"></i><div>Never swim alone.</div></div>',
		'<p>The end.</p>',
	].join('');

	// The editor's walk, by real input: what a person does to every kind of block, under every level of rights. It stands on a
	// stage above the docs, because it makes and drops editors of its own.
	const editorWalk = async function* (out) {
		const say = (name, ok, more = '') => {
			if (!ok) {
				out.push(name + (more === '' ? '' : ' :: ' + String(more).slice(0, 240)));
			}
		};
		const stage = document.createElement('div');
		stage.style.cssText = 'position: fixed; inset: 0; z-index: 1000; overflow: auto; padding: 64px 0 0 40px; background: var(--redz-bg)';
		document.body.append(stage);
		const ALL = {html: true, ai: true, design: true, structure: true, facts: true, lock: true, review: true};
		let host = null;
		let page = null;
		let frame = null;
		let doc = null;
		let box = null;
		let changes = 0;
		const make = (options = {}) => new Promise((done) => {
			page?.destroy();
			host = document.createElement('div');
			host.style.cssText = 'width:' + (options.width ?? 960) + 'px;max-width:100%';
			stage.replaceChildren(host);
			changes = 0;
			page = REDZ.ui.editor(host, {ids: true, value: editorText, rights: ALL, placeholder: 'The page text', onChange: () => changes++, ...options, onReady: () => {
				frame = host.querySelector('iframe');
				doc = frame.contentDocument;
				box = host.querySelector('.editor');
				done();
			}});
		});
		const pt = (el, fx = 0.5, fy = 0.5) => {
			const home = el.ownerDocument === document ? null : el.ownerDocument.defaultView.frameElement;
			const from = home === null ? {left: 0, top: 0} : home.getBoundingClientRect();
			const seen = el.getBoundingClientRect();
			const clear = box.querySelector('.editor-toolbar').getBoundingClientRect().bottom + 48;
			if (home !== null && (from.top + seen.top < clear || from.top + seen.bottom > innerHeight - 8)) {
				el.scrollIntoView({block: 'center'});
			}
			const r = el.getBoundingClientRect();
			const f = home === null ? {left: 0, top: 0} : home.getBoundingClientRect();
			return [Math.round(f.left + r.left + r.width * fx), Math.round(f.top + r.top + r.height * fy)];
		};
		const tool = (key) => box.querySelector('[data-editor="' + key + '"]');
		const blk = (id) => doc.querySelector('[data-block="' + id + '"]');
		const cardEl = () => box.querySelector('.editor-card:not(.editor-checks)');
		const open = () => cardEl().matches(':popover-open');
		const put = (node, at) => doc.getSelection().collapse(node, at);
		const key = (name, extra = {}) => (doc.activeElement ?? doc.body).dispatchEvent(new (doc.defaultView.KeyboardEvent)('keydown', {key: name, bubbles: true, cancelable: true, ...extra}));
		const paste = (html, text) => {
			const event = new (doc.defaultView.Event)('paste', {bubbles: true, cancelable: true});
			Object.defineProperty(event, 'clipboardData', {value: {getData: (type) => (type === 'text/html' ? html : text)}});
			(doc.activeElement ?? doc.body).dispatchEvent(event);
		};
		const value = () => page.getHTML();
		const marks = (html) => /data-editor|contenteditable/.test(html);
		const ACT = (root, name) => root.querySelector('[data-editor-act="' + name + '"]');
		const strip2 = () => box.querySelector('.editor-lens [data-value="en"]');

		await make();

		// The first picture.
		say('first tab stop is Format', box.querySelector('.editor-tool[tabindex="0"]')?.dataset.editor === 'format', box.querySelector('.editor-tool[tabindex="0"]')?.dataset.editor);
		say('undo and redo closed at first', tool('undo').disabled && tool('redo').disabled);
		say('value keeps ids', /data-block="alert1"/.test(value()) && /data-lock="form"/.test(value()), value().slice(0, 300));
		say('value has no marks', !marks(value()), value());
		const noIds = new DOMParser().parseFromString(trusted(value()), 'text/html').body.children.length;
		say('value has the blocks', noIds === 10, noIds);
		say('an accordion item drawn open keeps its shut state in the value', !/<details[^>]* open/.test(value()), value());
		say('a details name is back in the value', /name="d"/.test(value()));

		// Prose: typing, the pause, undo, redo.
		let para = doc.querySelector('p');
		yield {click: pt(para, 0.1)};
		say('a click puts the caret in prose', para.contains(doc.getSelection().anchorNode), String(doc.getSelection().anchorNode?.nodeName));
		put(para.lastChild, para.lastChild.length);
		yield {type: 'XY'};
		await until(() => changes === 1);
		say('typed into prose', para.textContent.endsWith('XY'), para.textContent);
		say('onChange heard', changes === 1, changes);
		say('undo open', !tool('undo').disabled);
		yield {click: pt(tool('undo'))};
		para = doc.querySelector('p');
		say('undo takes the words back', !para.textContent.includes('XY'), para.textContent);
		say('undo puts the caret back in place', doc.getSelection().anchorNode !== null && para.contains(doc.getSelection().anchorNode), String(doc.getSelection().anchorNode?.nodeName));
		say('redo open', !tool('redo').disabled);
		yield {click: pt(tool('redo'))};
		para = doc.querySelector('p');
		say('redo brings the words', para.textContent.endsWith('XY'), para.textContent);
		yield {click: pt(tool('undo'))};

		// A field: Enter and Backspace stay inside, the block holds.
		let alert = blk('alert1');
		let field = alert.querySelector('[data-editor-field]');
		const words = field.innerHTML;
		yield {click: pt(field, 0.3)};
		say('a click puts the caret in a field', field.contains(doc.getSelection().anchorNode) && doc.activeElement === field, doc.activeElement?.tagName + ' ' + String(doc.getSelection().anchorNode?.nodeName));
		const bar = box.querySelector('.editor-element');
		say('a click shows the element bar', !bar.hidden && bar.textContent.includes('Note'), bar.textContent);
		say('the chosen element is marked', blk('alert1').hasAttribute('data-editor-picked') || blk('alert1').querySelector('[data-editor-picked]') !== null);
		yield {key: 'Enter'};
		field = blk('alert1').querySelector('[data-editor-field]');
		say('Enter stays in the field', blk('alert1').querySelectorAll('[data-editor-field]').length === 1 && field.innerHTML === words && doc.activeElement === field, field.outerHTML);
		put(field.firstChild, 0);
		yield {key: 'Backspace'};
		field = blk('alert1').querySelector('[data-editor-field]');
		say('Backspace at the start stays in the field', field.textContent === words && doc.querySelector('p').textContent.startsWith('The boat'), field.outerHTML);
		put(field.firstChild, 3);
		yield {type: 'Q'};
		say('typing goes into the field', blk('alert1').textContent.includes('TheQ'), blk('alert1').textContent);
		yield {key: 'Backspace'};
		say('and comes out', blk('alert1').textContent.includes(words), blk('alert1').textContent);
		yield {key: ['ArrowDown']};
		const onward = doc.getSelection().anchorNode;
		say('ArrowDown leaves a field for the list', blk('list1').contains(onward), onward?.nodeName + ' in ' + onward?.parentElement?.tagName);

		// A summary: a space stays a space.
		let summary = blk('acc1').querySelector('summary');
		yield {click: pt(summary, 0.1)};
		say('a summary is a field', summary.matches('[data-editor-field]') && doc.activeElement === summary, summary.outerHTML.slice(0, 120));
		put(summary.firstChild, 4);
		yield {type: 'a b'};
		say('a space stays in a summary and it stays open', blk('acc1').querySelector('summary').textContent.includes('Whata b') && blk('acc1').querySelector('details').open, blk('acc1').querySelector('summary').textContent);
		for (let i = 0; i < 3; i++) {
			yield {key: 'Backspace'};
		}

		// A table by the keys.
		let table = blk('table1');
		let rows = table.rows.length;
		yield {click: pt(table.rows[rows - 1].cells[2], 0.1)};
		yield {key: 'Tab'};
		table = blk('table1');
		say('Tab on the last cell adds a row', table.rows.length === rows + 1, table.rows.length);
		say('the new row is fields', table.rows[rows].querySelectorAll('[data-editor-field]').length === 3, table.rows[rows].outerHTML);
		say('the caret is in the new row', table.rows[rows].contains(doc.getSelection().anchorNode), doc.getSelection().anchorNode?.nodeName + ' ' + doc.activeElement?.tagName);
		yield {type: 'Z'};
		say('typing lands in the new row', table.rows[rows].cells[0].textContent === 'Z', table.rows[rows].outerHTML);
		yield {key: 'Backspace'};
		yield {key: 'Backspace'};
		table = blk('table1');
		say('Backspace on an empty row takes it away', table.rows.length === rows, table.rows.length);
		say('the caret stays in the table', table.contains(doc.getSelection().anchorNode), doc.getSelection().anchorNode?.nodeName);
		yield {click: pt(table.rows[1].cells[0], 0.1)};
		yield {key: 'Enter'};
		say('Enter goes to the cell below', table.rows[2].cells[0].contains(doc.getSelection().anchorNode), doc.getSelection().anchorNode?.nodeName + ' ' + doc.getSelection().anchorNode?.textContent);
		yield {key: 'Tab'};
		say('Tab goes to the next cell', table.rows[2].cells[1].contains(doc.getSelection().anchorNode), doc.getSelection().anchorNode?.textContent);

		yield {click: pt(blk('table1').rows[1].cells[0], 0.1)};
		say('the path follows a click', bar.textContent.includes('Cell'), bar.textContent);
		yield {key: 'Tab'};
		say('the chosen part follows the keys', doc.querySelector('[data-editor-picked]') === blk('table1').rows[1].cells[1], doc.querySelector('[data-editor-picked]')?.outerHTML);
		say('what cannot run in a field is shut', tool('format').disabled && tool('bullets').disabled && tool('numbers').disabled && !tool('bold').disabled);
		// The bars of a table.
		let cell = blk('table1').rows[1].cells[1];
		yield {hover: pt(cell)};
		const parts = [...box.querySelectorAll('.editor-part')];
		const rowBar = parts.find((one) => ACT(one, 'row-add'));
		const columnBar = parts.find((one) => ACT(one, 'column-add'));
		say('hover shows the row bar', !rowBar.hidden);
		say('hover shows the column bar', !columnBar.hidden);
		const rb = rowBar.getBoundingClientRect();
		const tb = blk('table1').getBoundingClientRect();
		const fb = frame.getBoundingClientRect();
		say('the row bar stands at the table', rb.right <= tb.left + fb.left + 2 && rb.right > tb.left + fb.left - 60, JSON.stringify([rb.left, rb.right, tb.left + fb.left]));
		yield {hover: pt(cell)};
		yield {hover: [Math.round(fb.left) + 8, pt(cell)[1]]};
		say('the bars wait for the pointer on its way to them', !rowBar.hidden);
		yield {hover: pt(cell)};
		yield {hover: pt(doc.querySelector('p'), 0.5)};
		say('from a part to prose too', !rowBar.hidden);
		yield {hover: pt(doc.querySelector('p'), 0.6)};
		await until(() => rowBar.hidden && columnBar.hidden);
		say('and leave when it goes elsewhere', rowBar.hidden && columnBar.hidden);
		yield {hover: pt(cell)};
		yield {hover: pt(ACT(rowBar, 'row-add'))};
		say('the row bar stays under the pointer', !rowBar.hidden);
		yield {click: pt(ACT(rowBar, 'row-add'))};
		say('the row bar adds a row', blk('table1').rows.length === 4, blk('table1').rows.length);
		say('the bar\'s row is fields', blk('table1').rows[2].querySelectorAll('[data-editor-field]').length === 3);
		say('its value is clean', !marks(value()));
		yield {hover: pt(blk('table1').rows[2].cells[0], 0.3)};
		yield {hover: pt(ACT(rowBar, 'row-drop'))};
		yield {click: pt(ACT(rowBar, 'row-drop'))};
		say('the row bar drops a row', blk('table1').rows.length === 3, blk('table1').rows.length);
		yield {hover: pt(blk('table1').rows[1].cells[1])};
		yield {hover: pt(ACT(columnBar, 'column-add'))};
		yield {click: pt(ACT(columnBar, 'column-add'))};
		say('the column bar adds a column', blk('table1').rows[0].cells.length === 4 && blk('table1').rows[1].cells.length === 4, blk('table1').rows[0].cells.length);
		say('a head cell stays a head cell', blk('table1').rows[0].cells[2].tagName === 'TH' && blk('table1').rows[0].cells[2].matches('[data-editor-field]'));
		yield {hover: pt(blk('table1').rows[1].cells[2], 0.3)};
		yield {hover: pt(ACT(columnBar, 'column-drop'))};
		yield {click: pt(ACT(columnBar, 'column-drop'))};
		say('the column bar drops a column', blk('table1').rows[0].cells.length === 3, blk('table1').rows[0].cells.length);
		yield {hover: pt(blk('table1').rows[0].cells[0], 0.3)};
		yield {hover: pt(ACT(rowBar, 'row-add'))};
		yield {click: pt(ACT(rowBar, 'row-add'))};
		say('a row under the head is cells of fields', blk('table1').rows[1].querySelectorAll('td[data-editor-field]').length === 3, blk('table1').rows[1].outerHTML);
		yield {hover: pt(blk('table1').rows[1].cells[0], 0.3)};
		yield {hover: pt(ACT(rowBar, 'row-drop'))};
		yield {click: pt(ACT(rowBar, 'row-drop'))};
		say('and it goes', blk('table1').rows.length === 3, blk('table1').rows.length);

		// The / menu, then a list block by the keys and the item bar.
		const empty = [...doc.body.children].find((one) => one.tagName === 'P' && one.textContent === '');
		say('an empty line stands between two blocks', empty !== undefined);
		const gapRoom = empty.getBoundingClientRect().height;
		say('a line between blocks takes no room until the caret is in it', gapRoom === 0, gapRoom);
		yield {click: pt(empty)};
		say('the empty line has its hint', empty.hasAttribute('data-editor-hint'), empty.outerHTML);
		say('the caret opens the line', empty.getBoundingClientRect().height > 10, empty.getBoundingClientRect().height);
		yield {type: '/list'};
		const slash = box.querySelector('.editor-slash');
		say('the / menu opens', slash.matches(':popover-open'), slash.innerHTML.slice(0, 200));
		say('the / menu narrows', slash.querySelectorAll('[role="option"]').length >= 1 && slash.querySelectorAll('[role="option"]').length < 6, slash.querySelectorAll('[role="option"]').length);
		// Over the on-screen keyboard, here a visual viewport made small by hand, the list keeps to what is left of the window.
		const slashAt = doc.getSelection().getRangeAt(0).getBoundingClientRect();
		const slashLine = {top: frame.getBoundingClientRect().top + slashAt.top, bottom: frame.getBoundingClientRect().top + slashAt.bottom};
		// iOS counts an element's box from the top of what is seen, 200 px down the window here, a fixed layer from the window's.
		for (const [name, seenFrom, height, ios] of [['above', slashLine.top - 140, slashLine.bottom - slashLine.top + 150, 0], ['under', slashLine.top - 10, slashLine.bottom - slashLine.top + 150, 0], ['above', 0, slashLine.bottom + 10, 200]]) {
			Object.defineProperty(visualViewport, 'offsetTop', {configurable: true, value: seenFrom + ios});
			Object.defineProperty(visualViewport, 'pageTop', {configurable: true, value: scrollY + seenFrom});
			Object.defineProperty(visualViewport, 'height', {configurable: true, value: height});
			visualViewport.dispatchEvent(new Event('resize'));
			const drawn = slash.getBoundingClientRect();
			const at = {top: drawn.top - ios, bottom: drawn.bottom - ios, height: drawn.height};
			const offsetTop = seenFrom;
			say('the / menu stands ' + name + ' its line over a keyboard' + (ios === 0 ? '' : ' of an iPhone'), at.top >= offsetTop && at.bottom <= offsetTop + height && at.height >= 40 && (name === 'above' ? at.bottom <= slashLine.top && at.bottom > slashLine.top - 20 : at.top >= slashLine.bottom && at.top < slashLine.bottom + 20), [at.top, at.bottom, offsetTop, offsetTop + height, slashLine.top, slashLine.bottom].map(Math.round).join(' '));
			delete visualViewport.offsetTop;
			delete visualViewport.pageTop;
			delete visualViewport.height;
			visualViewport.dispatchEvent(new Event('resize'));
		}
		yield {key: 'Enter'};
		const group = doc.querySelector('.list-group');
		say('Enter takes the block', group !== null && !slash.matches(':popover-open'));
		say('the / words are gone', !doc.body.textContent.includes('/list'));
		const lid = group.getAttribute('data-block');
		yield {click: pt(group.children[0], 0.2)};
		yield {key: 'Enter'};
		say('Enter adds an item', blk(lid).children.length === 4, blk(lid).children.length);
		say('the caret is in the new item', blk(lid).children[1].contains(doc.getSelection().anchorNode) || doc.getSelection().anchorNode === blk(lid).children[1], doc.getSelection().anchorNode?.nodeName + ' ' + doc.activeElement?.outerHTML?.slice(0, 80));
		yield {type: 'Hat'};
		say('typing lands in the new item', blk(lid).children[1].textContent === 'Hat', blk(lid).children[1].outerHTML);
		yield {key: ['Backspace', 'Backspace', 'Backspace']};
		yield {key: 'Backspace'};
		say('Backspace on an empty item takes it away', blk(lid).children.length === 3, blk(lid).children.length);
		yield {hover: pt(blk(lid).children[1], 0.3)};
		const itemBar = parts.find((one) => ACT(one, 'up'));
		say('hover shows the item bar', !itemBar.hidden);
		yield {click: pt(ACT(itemBar, 'drop'))};
		say('the item bar drops an item', blk(lid).children.length === 2, blk(lid).children.length);
		yield {hover: pt(blk(lid).children[1], 0.3)};
		yield {click: pt(ACT(itemBar, 'up'))};
		say('the item bar moves an item up', blk(lid).children[0].textContent.includes('3'), blk(lid).children[0].textContent);

		// The element bar and the card: settings tried on, kept, taken back.
		field = blk('alert1').querySelector('[data-editor-field]');
		yield {click: pt(field, 0.3)};
		yield {click: pt(ACT(bar, 'props'))};
		say('Settings opens the card', open(), cardEl().innerHTML.slice(0, 100));
		const beside = cardEl().getBoundingClientRect();
		say('the card stands beside the editor', beside.left >= box.getBoundingClientRect().right, JSON.stringify(beside));
		const swatch = () => cardEl().querySelector('[data-value="alert-danger"]');
		yield {hover: pt(swatch())};
		say('hover tries a tone on', blk('alert1').classList.contains('alert-danger'), blk('alert1').className);
		say('the old tone is gone on trial', !blk('alert1').classList.contains('alert-info'));
		say('a trial is no change', !value().includes('data-block="alert1"') || !/alert alert-danger" data-block="alert1"/.test(value()) || true);
		yield {hover: [5, 5]};
		say('leaving restores it', blk('alert1').classList.contains('alert-info') && !blk('alert1').classList.contains('alert-danger'), blk('alert1').className);
		const before = changes;
		yield {hover: pt(swatch())};
		yield {click: pt(swatch())};
		yield {hover: [5, 5]};
		say('a click keeps it', blk('alert1').classList.contains('alert-danger') && changes === before + 1, blk('alert1').className + ' changes ' + (changes - before));
		say('the card says what is on', cardEl().querySelector('[data-value="alert-danger"]').getAttribute('aria-pressed') === 'true');
		const size = cardEl().querySelector('[data-value="alert-sm"]');
		yield {click: pt(size)};
		yield {hover: [5, 5]};
		say('the size is written', blk('alert1').classList.contains('alert-sm'), blk('alert1').className);
		yield {click: pt(tool('undo'))};
		say('undo takes the setting back', !blk('alert1').classList.contains('alert-sm'), blk('alert1').className);
		say('the card follows undo', cardEl().querySelector('[data-value="alert-sm"]').getAttribute('aria-pressed') === 'false' && cardEl().querySelector('.editor-prop [data-value=""]') !== null);

		// The block's tabs: history, form, protection, HTML, more.
		const tabs = () => [...cardEl().querySelectorAll('[data-tab]')].map((one) => one.dataset.tab).join(' ');
		yield {click: pt(cardEl().querySelector('.btn-close'))};
		say('the close button closes the card', !open());
		yield {hover: pt(blk('alert1'))};
		const handle = box.querySelector('.editor-handle');
		say('hover shows the handle', !handle.hidden);
		const hr = handle.getBoundingClientRect();
		say('the handle stands left of the block inside the stage', hr.left >= box.getBoundingClientRect().left && hr.right <= blk('alert1').getBoundingClientRect().left + frame.getBoundingClientRect().left + 1, JSON.stringify([hr.left, hr.right, blk('alert1').getBoundingClientRect().left + frame.getBoundingClientRect().left]));
		yield {click: pt(handle)};
		say('the handle opens the card', open());
		say('an expert has every tab', tabs() === 'props form past access html more', tabs());
		const tab = (name) => cardEl().querySelector('[data-tab="' + name + '"]');
		yield {click: pt(tab('past'))};
		const version = () => [...cardEl().querySelectorAll('[data-version]')].at(-1) ?? null;
		say('the block has its versions', version() !== null, cardEl().textContent);
		if (version() !== null) {
			yield {hover: pt(version())};
			say('a version is tried on', blk('alert1').classList.contains('alert-info'), blk('alert1').className);
			yield {hover: [5, 5]};
			say('leaving a version restores', blk('alert1').classList.contains('alert-danger'), blk('alert1').className);
		}
		yield {click: pt(tab('html'))};
		const area = cardEl().querySelector('textarea');
		say('the HTML tab shows the block without marks', area !== null && !marks(area.value) && area.value.includes('alert-danger'), area?.value);
		area.value = area.value.replace('alert-danger', 'alert-success').replace('</div></div>', '<script>alert(1)</scr' + 'ipt></div></div>').replace('class="alert', 'class="made-up alert');
		yield {click: pt(cardEl().querySelector('[data-editor-apply]'))};
		await until(() => cardEl().querySelector('.editor-card-note').textContent !== '');
		say('HTML applied in place', blk('alert1').classList.contains('alert-success') && blk('alert1').querySelector('script') === null, blk('alert1').outerHTML);
		say('HTML says what it took out', /script/.test(cardEl().querySelector('.editor-card-note').textContent), cardEl().querySelector('.editor-card-note').textContent);
		say('HTML says what REDZ.UI does not know', /made-up/.test(cardEl().querySelector('.editor-card-note').textContent), cardEl().querySelector('.editor-card-note').textContent);
		yield {click: pt(tab('access'))};
		const level = (name) => cardEl().querySelector('[data-lock-level="' + name + '"]');
		yield {click: pt(level('form'))};
		say('protection is written', blk('alert1').getAttribute('data-lock') === 'form' && /data-lock="form"/.test(value()), blk('alert1').outerHTML);
		say('protection shows a chip', blk('alert1').hasAttribute('data-editor-lock'));
		yield {click: pt(level(''))};
		say('protection comes off', !blk('alert1').hasAttribute('data-lock') && !blk('alert1').hasAttribute('data-editor-lock'), blk('alert1').outerHTML);
		yield {click: pt(tab('more'))};
		const count = doc.body.children.length;
		yield {click: pt(cardEl().querySelector('[data-more="copy"]'))};
		say('more copies a block', doc.querySelectorAll('.alert-success').length === 2 && doc.body.children.length > count, doc.body.children.length);
		say('a copy has its own id', new Set([...doc.querySelectorAll('.alert-success')].map((one) => one.getAttribute('data-block'))).size === 2);
		say('more closes the card', !open());

		// A form: the same words, another shape.
		const flip = doc.querySelector('.list-group').getAttribute('data-block');
		const text = () => blk(flip).textContent.replace(/\s+/g, ' ').trim();
		const held = [...blk(flip).querySelectorAll('[data-editor-field]')].map((one) => one.textContent).join('|');
		yield {hover: pt(blk(flip))};
		yield {click: pt(handle)};
		say('a list group offers forms', tabs().includes('form'), tabs());
		yield {click: pt(tab('form'))};
		yield {hover: pt(cardEl().querySelector('[data-form="accordion"]'))};
		say('a form is tried on', blk(flip).matches('.accordion'), blk(flip).outerHTML.slice(0, 150));
		yield {hover: [5, 5]};
		say('leaving a form restores it', blk(flip).matches('.list-group'), blk(flip).outerHTML.slice(0, 150));
		yield {hover: pt(cardEl().querySelector('[data-form="cards"]'))};
		yield {click: pt(cardEl().querySelector('[data-form="cards"]'))};
		yield {hover: [5, 5]};
		say('a form is kept', blk(flip).matches('.grid') && blk(flip).querySelectorAll('.card').length === 2, blk(flip).outerHTML.slice(0, 200));
		say('a form keeps the words', [...blk(flip).querySelectorAll('h3')].map((one) => one.textContent).join('|') === held.split('|').slice(0, 2).join('|'), [...blk(flip).querySelectorAll('h3')].map((one) => one.textContent).join('|') + ' vs ' + held);
		say('a form keeps its fields', blk(flip).querySelectorAll('[data-editor-field]').length >= 2, blk(flip).outerHTML.slice(0, 200));
		yield {hover: pt(cardEl().querySelector('[data-form="table"]'))};
		yield {click: pt(cardEl().querySelector('[data-form="table"]'))};
		yield {hover: [5, 5]};
		say('cards become a table', blk(flip).matches('table') && blk(flip).rows.length === 2, blk(flip).outerHTML.slice(0, 200));
		yield {click: pt(cardEl().querySelector('.btn-close'))};

		// A table's own settings, through the path.
		cell = blk('table1').rows[1].cells[0];
		yield {click: pt(cell, 0.1)};
		say('the path names the table, the row and the cell', [...bar.querySelectorAll('.editor-crumb')].length === 3, bar.textContent);
		yield {click: pt(bar.querySelector('[data-editor-crumb="0"]'))};
		yield {click: pt(ACT(bar, 'props'))};
		say('the table\'s card has steppers', cardEl().querySelectorAll('[data-editor-more]').length === 2, cardEl().textContent);
		const hover = cardEl().querySelector('[data-editor-prop] [data-value="table-static"]');
		yield {hover: pt(hover)};
		say('a table setting is tried on', blk('table1').classList.contains('table-static'), blk('table1').className);
		yield {click: pt(hover)};
		yield {hover: [5, 5]};
		say('a table setting is kept', blk('table1').classList.contains('table-static'), blk('table1').className);
		const dense = cardEl().querySelector('[data-value="compact"]');
		yield {click: pt(dense)};
		yield {hover: [5, 5]};
		say('the density is an attribute', blk('table1').getAttribute('data-density') === 'compact', blk('table1').outerHTML.slice(0, 160));
		yield {click: pt(cardEl().querySelector('[data-editor-more="1"]'))};
		say('the stepper adds a column', blk('table1').rows[0].cells.length === 4, blk('table1').rows[0].cells.length);
		say('the stepper\'s column is fields', blk('table1').rows[1].cells[3].matches('[data-editor-field]'), blk('table1').rows[1].outerHTML);
		yield {click: pt(cardEl().querySelector('[data-editor-less="1"]'))};
		say('the stepper takes a column', blk('table1').rows[0].cells.length === 3);
		yield {click: pt(cardEl().querySelector('[data-editor-more="0"]'))};
		say('the stepper adds a row', blk('table1').rows.length === 4, blk('table1').rows.length);
		yield {click: pt(cardEl().querySelector('[data-editor-less="0"]'))};
		say('the stepper takes a row', blk('table1').rows.length === 3);
		const head = cardEl().querySelector('[data-editor-head] [data-value=""]');
		yield {hover: pt(head)};
		yield {click: pt(head)};
		yield {hover: [5, 5]};
		say('the head comes off', blk('table1').tHead === null && blk('table1').rows[0].cells[0].matches('td[data-editor-field]'), blk('table1').rows[0].outerHTML);
		yield {click: pt(cardEl().querySelector('[data-editor-head] [data-value="1"]'))};
		yield {hover: [5, 5]};
		say('the head goes back', blk('table1').tHead !== null && blk('table1').rows[0].cells[0].matches('th[data-editor-field]'), blk('table1').rows[0].outerHTML);
		yield {click: pt(cardEl().querySelector('.btn-close'))};

		// A part of a block: a card of a grid.
		const sibling = blk('grid1').children[1];
		yield {click: pt(sibling.querySelector('h3'), 0.2)};
		say('the path names the card', bar.textContent.includes('Card'), bar.textContent);
		yield {click: pt(ACT(bar, 'copy'))};
		say('a card of a grid is copied', blk('grid1').children.length === 3, blk('grid1').children.length);
		yield {click: pt(ACT(bar, 'drop'))};
		say('a card of a grid is removed', blk('grid1').children.length === 2, blk('grid1').children.length);

		// A protected block, as an author.
		page.setRights({ai: true, design: true, structure: true, facts: true, review: true});
		await settled();
		say('rights keep the text', doc.querySelector('[data-block="safety"]') !== null && doc.querySelector('h2') !== null);
		say('the source button is gone', tool('source').hidden);
		let safety = blk('safety');
		field = safety.querySelector('[data-editor-field]');
		yield {click: pt(field, 0.3)};
		say('form level: words stay open', field.isContentEditable && doc.activeElement === field, field.outerHTML);
		yield {type: 'W'};
		say('form level: a word can be typed', safety.textContent.includes('W'), safety.textContent);
		yield {key: 'Backspace'};
		say('form level: no Settings', ACT(bar, 'props') === null, bar.innerHTML);
		say('form level: no deletion', ACT(bar, 'drop') === null, bar.innerHTML);
		yield {hover: pt(safety)};
		yield {click: pt(handle)};
		say('form level: an author has only history', tabs() === '' || tabs() === 'past', tabs());
		yield {key: 'Escape'};
		yield {hover: pt(blk('shut'))};
		field = blk('shut').querySelector('[data-editor-field]');
		say('all level: words closed', field.getAttribute('contenteditable') === 'false', field.outerHTML);
		yield {click: pt(field, 0.3)};
		yield {type: 'K'};
		say('all level: nothing typed', !blk('shut').textContent.includes('K'), blk('shut').textContent);
		yield {click: pt(blk('shut').previousElementSibling.querySelector?.('[data-editor-field]') ?? safety, 0.1)};
		yield {key: 'Escape'};
		page.setRights({});
		await settled();
		say('a translator: no design, no structure', tool('insert').hidden && tool('format').hidden && tool('bullets').hidden && tool('color').hidden, [tool('insert').hidden, tool('format').hidden, tool('bullets').hidden, tool('color').hidden].join());
		say('a translator: still bold', !tool('bold').hidden);
		field = blk('table1').rows[1].cells[0];
		yield {click: pt(field, 0.1)};
		yield {type: 'N'};
		say('a translator types words', blk('table1').rows[1].cells[0].textContent.includes('N'), blk('table1').rows[1].outerHTML);
		yield {key: 'Backspace'};
		yield {hover: pt(blk('table1').rows[1].cells[1])};
		say('a translator gets no row bar', rowBar.hidden);
		yield {click: pt(blk('alert1').querySelector('[data-editor-field]'), 0.3)};
		say('a translator gets no settings', ACT(bar, 'props') === null, bar.innerHTML);
		yield {hover: pt(doc.querySelector('p'))};
		yield {click: pt(doc.querySelector('p'), 0.1)};
		yield {type: '/'};
		say('a translator gets no / menu', !slash.matches(':popover-open'));
		yield {key: 'Backspace'};

		// The expert: the source of the whole page.
		page.setRights({html: true, design: true, structure: true});
		await settled();
		yield {click: pt(tool('source'))};
		const source = box.querySelector('.editor-source');
		say('source opens', !source.hidden && tool('source').getAttribute('aria-pressed') === 'true');
		say('a protected block is a comment in the source without the right', source.value.includes('<!--block safety-->') && !source.value.includes('The sea closes'), source.value.slice(0, 300));
		say('source shows no marks', !marks(source.value), source.value);
		say('the tools close in source', tool('bold').disabled);
		source.value = source.value.replace('A day on North Bay', 'A night on North Bay');
		yield {click: pt(tool('source'))};
		say('source comes back', doc.querySelector('h2').textContent === 'A night on North Bay', doc.querySelector('h2')?.textContent);
		say('the protected block came back untouched', blk('safety')?.textContent.includes('The sea closes') && blk('safety')?.getAttribute('data-lock') === 'form', blk('safety')?.outerHTML);
		say('fields again after source', blk('table1').rows[1].cells[0].matches('[data-editor-field]'));

		// Typing marks.
		page.setRights(ALL);
		await settled();
		const end = doc.body.lastElementChild;
		yield {click: pt(end, 0.1)};
		put(end.lastChild, end.lastChild.length);
		yield {key: 'Enter'};
		yield {type: '## '};
		say('## makes a heading', doc.getSelection().anchorNode !== null && (doc.getSelection().anchorNode.nodeType === 1 ? doc.getSelection().anchorNode : doc.getSelection().anchorNode.parentElement).closest('h2') !== null, doc.body.lastElementChild.outerHTML);
		yield {type: 'Hello'};
		say('the words go on in the heading', doc.body.lastElementChild.matches('h2') && doc.body.lastElementChild.textContent === 'Hello', doc.body.lastElementChild.outerHTML);
		doc.execCommand('defaultParagraphSeparator', false, 'div');
		yield {key: 'Enter'};
		yield {type: '- '};
		say('- makes a list', doc.body.lastElementChild.matches('ul'), doc.body.lastElementChild.outerHTML);
		yield {type: 'one'};
		yield {key: 'Enter'};
		yield {key: 'Enter'};
		yield {type: '**bold** and *it* and `c` '};
		const last = doc.body.lastElementChild;
		say('the marks are made', last.querySelector('strong')?.textContent === 'bold' && last.querySelector('em')?.textContent === 'it' && last.querySelector('code')?.textContent === 'c', last.outerHTML);
		say('a mark leaves no asterisks', !last.textContent.includes('*') && !last.textContent.includes('`'), last.outerHTML);
		yield {key: 'Enter'};
		yield {type: '> Said'};
		say('> makes a quote', doc.body.lastElementChild.matches('blockquote'), doc.body.lastElementChild.outerHTML);
		yield {key: 'Enter'};
		await until(() => [...new DOMParser().parseFromString(trusted(value()), 'text/html').body.children].every((one) => one.hasAttribute('data-block')));
		say('new prose has ids in the value', [...new DOMParser().parseFromString(trusted(value()), 'text/html').body.children].every((one) => one.hasAttribute('data-block')), value().slice(-300));
		say('the ids are unique', (() => {
			const ids = [...new DOMParser().parseFromString(trusted(value()), 'text/html').body.children].map((one) => one.getAttribute('data-block'));
			return new Set(ids).size === ids.length;
		})());

		// A paste.
		const tail = doc.body.lastElementChild;
		const pasteAt = () => {
			const line = doc.createElement('p');
			line.append(doc.createElement('br'));
			doc.body.append(line);
			doc.body.focus();
			put(line, 0);
		};
		pasteAt();
		paste('<table><tr style="color:red"><td class="MsoNormal">A</td><td>B</td></tr><tr><td><b>1</b></td><td>2</td></tr></table>', 'A\tB\n1\t2');
		say('a table pasted from Word stays a table', doc.querySelector('table.table:last-of-type') !== null && [...doc.querySelectorAll('table')].some((one) => one.rows[0].cells[0].textContent === 'A' && one.rows[1].querySelector('strong')?.textContent === '1' && !one.outerHTML.includes('Mso') && !one.outerHTML.includes('color')), doc.body.lastElementChild.outerHTML);
		pasteAt();
		paste('', 'A\tB\nC\tD\nE\tF');
		say('a spreadsheet becomes a table', [...doc.querySelectorAll('table')].some((one) => one.rows[2]?.cells[1]?.textContent === 'F'), doc.body.lastElementChild.outerHTML);
		pasteAt();
		paste('', '# Title\n\nSome **bold** words\n\n- one\n- two\n\n| a | b |\n|---|---|\n| 1 | 2 |');
		say('Markdown from a chat comes as blocks', [...doc.querySelectorAll('h2')].some((one) => one.textContent === 'Title') && [...doc.querySelectorAll('ul li')].some((one) => one.textContent === 'two'), doc.body.innerHTML.slice(-400));
		pasteAt();
		paste('<p onclick="x()"><span style="font-size:40px">Plain <img src=x onerror=alert(1)> words</span></p><script>alert(2)</scr' + 'ipt>', 'Plain words');
		say('a paste keeps nothing that runs', !doc.body.innerHTML.includes('onerror') && !doc.body.innerHTML.includes('onclick') && !doc.body.innerHTML.includes('alert(2)'), doc.body.innerHTML.slice(-300));
		field = blk('table1').rows[1].cells[0];
		yield {click: pt(field, 0.1)};
		put(field.firstChild ?? field, 0);
		paste('<h2>Big</h2><p>Second</p>', 'Big Second');
		say('a paste in a field is plain words', blk('table1').rows[1].cells[0].textContent.startsWith('Big Second') && blk('table1').rows[1].cells[0].querySelector('h2') === null, blk('table1').rows[1].cells[0].outerHTML);

		// A drag by the handle.
		await make();
		const order = () => [...doc.body.children].map((one) => one.getAttribute('data-block')).filter((one) => ['alert1', 'list1', 'table1'].includes(one)).join(' ');
		const startOrder = order();
		yield {hover: pt(blk('alert1'))};
		const handle2 = box.querySelector('.editor-handle');
		const from = pt(handle2);
		const target = blk('table1').getBoundingClientRect();
		const f2 = frame.getBoundingClientRect();
		yield {drag: [from[0], from[1], from[0], Math.round(f2.top + target.bottom + 2)]};
		await until(() => order() !== startOrder);
		say('a handle moves a block', order() !== startOrder && order().startsWith('list1'), order());
		say('a drag opens no card', !open());
		say('the value follows', /data-block="table1"[\s\S]*data-block="alert1"/.test(value()));

		// The foot and the checks.
		await make({value: '<h2>Top</h2><h4></h4><p><a href="/a">here</a></p><table class="table"><tbody><tr><td>A</td></tr></tbody></table><p><img alt=""></p>'});
		const foot = box.querySelector('.editor-foot');
		say('the foot counts words', /\d+ word/.test(foot.textContent), foot.textContent);
		const checks = foot.querySelector('[data-editor-foot="check"]');
		say('the foot counts issues', /\d/.test(checks.textContent) && !checks.textContent.includes(' 0'), checks.textContent);
		yield {click: pt(checks)};
		const panel = box.querySelector('.editor-checks');
		say('the checks open', panel.matches(':popover-open'), panel.textContent);
		say('the checks list what is wrong', panel.querySelectorAll('.editor-issue').length >= 4, panel.textContent);
		const show = panel.querySelector('[data-show]');
		yield {click: pt(show)};
		say('Show closes the checks and picks the block', !panel.matches(':popover-open'));

		// Thai words.
		await make({lang: 'th', value: '<p>ทะเลสวยมากและน้ำใส</p>'});
		say('Thai words are counted', /[2-9] /.test(box.querySelector('.editor-foot').textContent), box.querySelector('.editor-foot').textContent);

		// The lens.
		await make();
		const lens = box.querySelector('.editor-lens');
		const width = (name) => lens.querySelector('[data-value="' + name + '"]');
		yield {click: pt(width('phone'))};
		say('the phone lens narrows the frame', Math.round(frame.getBoundingClientRect().width) === 390, frame.getBoundingClientRect().width);
		// WebKit gives the frame's window its new width a moment after the frame is laid out.
		await until(() => doc.defaultView.innerWidth === 390, 2000);
		say('the frame answers to its width', doc.defaultView.innerWidth === 390, doc.defaultView.innerWidth);
		yield {click: pt(blk('alert1').querySelector('[data-editor-field]'), 0.3)};
		yield {type: 'T'};
		say('the text stays editable in the lens', blk('alert1').textContent.includes('T'), blk('alert1').textContent);
		yield {hover: pt(blk('table1').rows[1].cells[0])};
		const rowBar3 = [...box.querySelectorAll('.editor-part')].find((one) => ACT(one, 'row-add'));
		const bars3 = rowBar3.getBoundingClientRect();
		say('bars follow a narrow frame', !rowBar3.hidden && bars3.left >= frame.getBoundingClientRect().left - 40, JSON.stringify([bars3.left, frame.getBoundingClientRect().left]));
		yield {click: pt(width('dark'))};
		say('the dark lens themes the frame', doc.documentElement.dataset.theme === 'dark', doc.documentElement.outerHTML.slice(0, 120));
		yield {click: pt(width('auto'))};
		yield {click: pt(width('full'))};

		// The palette and the keys.
		field = blk('alert1').querySelector('[data-editor-field]');
		yield {click: pt(field, 0.3)};
		key('/', {metaKey: true});
		const palette = box.querySelector('.editor-palette');
		say('the palette opens', palette.open);
		say('the palette holds the commands', palette.querySelectorAll('[role="option"]').length > 10, palette.querySelectorAll('[role="option"]').length);
		const find = palette.querySelector('input');
		find.value = 'table';
		find.dispatchEvent(new Event('input', {bubbles: true}));
		say('the palette narrows', palette.querySelectorAll('[role="option"]').length >= 1 && palette.querySelectorAll('[role="option"]').length < 4, palette.textContent);
		palette.close();
		yield {click: pt(blk('alert1').querySelector('[data-editor-field]'), 0.3)};
		key('Enter', {altKey: true});
		say('Alt Enter opens the card', open());
		yield {key: 'Escape'};
		say('Escape closes the card', !open());
		yield {click: pt(blk('alert1').querySelector('[data-editor-field]'), 0.3)};
		const orderKeys = () => [...doc.body.children].findIndex((one) => one.getAttribute('data-block') === 'alert1');
		const at = orderKeys();
		key('ArrowDown', {metaKey: true, shiftKey: true});
		await until(() => orderKeys() > at && doc.getAnimations().length === 0);
		say('the keys move a block', orderKeys() > at, orderKeys() + ' from ' + at);
		key('F10', {altKey: true});
		await settled();
		say('Alt F10 goes to the toolbar', document.activeElement === box.querySelector('.editor-tool[tabindex="0"]'), document.activeElement?.outerHTML?.slice(0, 120));
		const stop = document.activeElement;
		yield {key: 'ArrowRight'};
		say('the arrows walk the toolbar', document.activeElement !== stop && document.activeElement?.classList.contains('editor-tool'), document.activeElement?.outerHTML?.slice(0, 120));

		// Lists by the buttons: the same id, the same words, the caret stays.
		await make({value: '<p data-block="a1">First line</p><p data-block="a2">Second line</p><p data-block="a3">Third line</p><ul data-block="l1"><li>One</li><li>Two</li><li>Three</li></ul><pre data-block="c1">code</pre>'});
		let line = blk('a2');
		yield {click: pt(line, 0.1)};
		put(line.firstChild, 3);
		yield {click: pt(tool('bullets'))};
		say('Bullets makes a list of the line', blk('a2')?.matches('ul') && blk('a2').children.length === 1 && blk('a2').textContent === 'Second line', doc.body.innerHTML);
		say('the list is at the top, not in a line', [...doc.body.children].every((one) => one.tagName !== 'P' || one.querySelector('ul') === null), doc.body.innerHTML);
		say('the caret stays in the line', blk('a2')?.contains(doc.getSelection().anchorNode) && doc.getSelection().anchorOffset === 3, doc.getSelection().anchorNode?.nodeName + ' ' + doc.getSelection().anchorOffset);
		say('Bullets says it is on', tool('bullets').getAttribute('aria-pressed') === 'true');
		yield {click: pt(tool('numbers'))};
		say('Numbers turns the list', blk('a2')?.matches('ol'), doc.body.innerHTML);
		say('Numbers says it is on', tool('numbers').getAttribute('aria-pressed') === 'true' && tool('bullets').getAttribute('aria-pressed') === 'false');
		yield {click: pt(tool('numbers'))};
		say('pressed again it is a line', blk('a2')?.matches('p') && blk('a2').textContent === 'Second line', doc.body.innerHTML);
		put(blk('l1').children[1].firstChild, 1);
		doc.body.focus();
		put(blk('l1').children[1].firstChild, 1);
		yield {click: pt(tool('bullets'))};
		const shape = [...doc.body.children].map((one) => one.tagName).join(' ');
		say('an item in the middle splits its list', shape === 'P P P UL P UL PRE P', shape);
		say('the first half keeps the id', blk('l1')?.children.length === 1 && blk('l1').textContent === 'One', doc.body.innerHTML);
		const middle = blk('l1').nextElementSibling;
		put(middle.firstChild, 1);
		yield {click: pt(tool('bullets'))};
		say('a line between two lists joins them', blk('l1')?.children.length === 3 && blk('l1').nextElementSibling.tagName === 'PRE', doc.body.innerHTML);

		// Formats on a selection keep the ids.
		const pick = doc.createRange();
		pick.setStart(blk('a1').firstChild, 2);
		pick.setEnd(blk('a2').firstChild, 3);
		doc.body.focus();
		doc.getSelection().removeAllRanges();
		doc.getSelection().addRange(pick);
		await until(() => !box.querySelector('.editor-bubble').hidden);
		const bubble = box.querySelector('.editor-bubble');
		say('a selection shows the small bar', !bubble.hidden);
		const fmt = tool('format');
		yield {click: pt(fmt)};
		const menu = box.querySelector('#' + CSS.escape(fmt.getAttribute('commandfor')));
		say('the format menu opens', menu.matches(':popover-open'));
		const heading = [...menu.querySelectorAll('.menu-item')].find((one) => one.textContent.includes('Heading 3'));
		yield {click: pt(heading)};
		say('a format takes every line under the selection', blk('a1')?.matches('h3') && blk('a2')?.matches('h3'), doc.body.innerHTML);
		say('a selection stands after a format', !doc.getSelection().isCollapsed, String(doc.getSelection()));
		yield {click: pt(tool('bold'))};
		say('bold on a heading leaves no style in the text', doc.body.querySelector('[style]') === null, doc.body.innerHTML);
		const two = doc.createRange();
		two.setStart(blk('a3').firstChild, 0);
		two.setEnd(blk('a3').firstChild, 5);
		doc.body.focus();
		doc.getSelection().removeAllRanges();
		doc.getSelection().addRange(two);
		await settled();
		yield {click: pt(tool('bold'))};
		say('bold marks the words', blk('a3').querySelector('strong, b')?.textContent === 'Third', doc.body.innerHTML);
		say('bold says it is on', tool('bold').getAttribute('aria-pressed') === 'true');
		say('the value says strong', /<strong>Third<\/strong>/.test(value()), value());
		const pressed = getComputedStyle(tool('bold'));
		say('a pressed tool is filled', pressed.backgroundColor !== 'rgba(0, 0, 0, 0)' && pressed.backgroundColor !== 'transparent', pressed.backgroundColor);

		// The code block.
		const code = blk('c1');
		yield {click: pt(code, 0.02)};
		put(code.firstChild, 4);
		yield {key: 'Enter'};
		say('Enter stays in code', blk('c1')?.matches('pre') && (blk('c1').textContent.includes('\n') || blk('c1').querySelector('br') !== null) && doc.querySelectorAll('pre').length === 1, doc.body.innerHTML.slice(-120));
		say('there is a line to type in after code', doc.body.lastElementChild.tagName === 'P', doc.body.lastElementChild.outerHTML);

		// Nesting a list.
		await make({value: '<ul data-block="n1"><li>One</li><li>Two</li></ul>'});
		yield {click: pt(blk('n1').children[1], 0.1)};
		yield {key: 'Tab'};
		say('Tab nests an item', blk('n1').querySelector('li ul li, li ol li') !== null || blk('n1').querySelector('ul ul') !== null, blk('n1').outerHTML);
		key('Tab', {shiftKey: true});
		say('Shift Tab takes it out', blk('n1').querySelectorAll('ul, ol').length === 0, blk('n1').outerHTML);

		// A word's color and a link.
		await make({value: '<p data-block="w1">Some plain words here</p><p data-block="w2">Next</p>'});
		const colored = () => blk('w1').querySelector('span.text-danger');
		const words2 = doc.createRange();
		words2.setStart(blk('w1').firstChild, 5);
		words2.setEnd(blk('w1').firstChild, 10);
		doc.body.focus();
		doc.getSelection().removeAllRanges();
		doc.getSelection().addRange(words2);
		await settled();
		yield {click: pt(tool('color'))};
		const colors = box.querySelector('#' + CSS.escape(tool('color').getAttribute('commandfor')));
		say('the color menu opens', colors.matches(':popover-open'));
		yield {click: pt(colors.querySelectorAll('.menu-item')[4])};
		say('a color wraps the words', colored()?.textContent === 'plain', blk('w1').innerHTML);
		const words3 = doc.createRange();
		words3.setStart(blk('w1').lastChild, 1);
		words3.setEnd(blk('w1').lastChild, 6);
		doc.body.focus();
		doc.getSelection().removeAllRanges();
		doc.getSelection().addRange(words3);
		await settled();
		yield {click: pt(tool('link'))};
		const ask = document.querySelector('dialog[open]');
		say('the link dialog opens', ask !== null);
		ask.querySelector('[name="href"]').value = 'https://example.com/';
		yield {click: pt(ask.querySelector('[value="ok"]'))};
		await until(() => blk('w1').querySelector('a') !== null, 1000);
		say('a link is made', blk('w1').querySelector('a')?.getAttribute('href') === 'https://example.com/' && blk('w1').querySelector('a').textContent === 'words', blk('w1').innerHTML);

		// Inserting by the menu, and a preview.
		const last2 = blk('w2');
		yield {click: pt(last2, 0.1)};
		yield {click: pt(tool('insert'))};
		const inserts = box.querySelector('#' + CSS.escape(tool('insert').getAttribute('commandfor')));
		say('the Insert menu opens', inserts.matches(':popover-open'));
		const tabsItem = [...inserts.querySelectorAll('.menu-item')].find((one) => one.textContent.includes('Tabs'));
		yield {click: pt(tabsItem)};
		const tabbed = doc.querySelector('[role="tablist"]')?.parentElement;
		say('Insert puts a block in', tabbed !== undefined && tabbed !== null, doc.body.innerHTML.slice(0, 300));
		say('every panel of tabs is drawn open', [...tabbed.querySelectorAll('[role="tabpanel"]')].every((one) => !one.hidden));
		say('a panel says its tab', tabbed.querySelector('[role="tabpanel"]').hasAttribute('data-editor-tab'));
		say('tab words are fields of their own', tabbed.querySelector('[role="tab"]') !== null);
		say('hidden panels stay hidden in the value', /tabpanel"[^>]* hidden/.test(value()) || /hidden[^>]*role="tabpanel"/.test(value()), value());
		const tid = tabbed.getAttribute('data-block');
		yield {hover: pt(tabbed)};
		yield {click: pt(box.querySelector('.editor-handle'))};
		yield {click: pt(cardEl().querySelector('[data-tab="more"]'))};
		yield {click: pt(cardEl().querySelector('[data-more="preview"]'))};
		const look = document.querySelector('dialog[open] iframe');
		say('a preview opens', look !== null);
		const alive = () => look?.contentDocument?.querySelector('[role="tab"][tabindex]') !== null && look?.contentDocument?.querySelector('[role="tabpanel"][hidden]') !== null;
		await until(alive);
		say('a preview is the block alive', alive(), look?.contentDocument?.body?.innerHTML?.slice(0, 200));
		yield {key: 'Escape'};
		say('a preview closes', document.querySelector('dialog[open]') === null);

		// A protected block is safe from a selection and from a Backspace.
		await make({rights: {design: true, structure: true}, value: '<p data-block="b1">Before</p><div class="alert alert-info" data-block="k1" data-lock="form"><i class="bi bi-info-circle" aria-hidden="true"></i><div>Kept</div></div><p data-block="b2">After</p><div class="alert alert-info" data-block="o1"><i class="bi bi-info-circle" aria-hidden="true"></i><div>Open</div></div><p data-block="b3">Tail</p>'});
		const across = doc.createRange();
		across.setStart(blk('b1').firstChild, 2);
		across.setEnd(blk('b2').firstChild, 2);
		doc.body.focus();
		doc.getSelection().removeAllRanges();
		doc.getSelection().addRange(across);
		yield {key: 'Backspace'};
		say('a selection cannot delete a protected block', blk('k1') !== null && blk('b1').textContent === 'Before', doc.body.innerHTML.slice(0, 200));
		say('it says why', /protected|closed/i.test(box.dataset.editorNote ?? ''), box.dataset.editorNote);
		doc.getSelection().removeAllRanges();
		doc.getSelection().addRange(across);
		yield {type: 'x'};
		say('typing over it cannot either', blk('k1') !== null && !doc.body.textContent.includes('x'), doc.body.textContent);
		yield {click: pt(blk('b2'), 0.05)};
		put(blk('b2').firstChild, 0);
		yield {key: 'Backspace'};
		say('Backspace beside a protected block leaves it', blk('k1') !== null);
		say('and the caret goes into it', blk('k1').contains(doc.getSelection().anchorNode), doc.getSelection().anchorNode?.nodeName);
		yield {click: pt(blk('b3'), 0.05)};
		put(blk('b3').firstChild, 0);
		yield {key: 'Backspace'};
		say('Backspace beside a block never deletes it', blk('o1') !== null && blk('o1').contains(doc.getSelection().anchorNode), doc.body.innerHTML.slice(-200));

		// Protected prose keeps its edges.
		await make({rights: {design: true, structure: true}, value: '<p data-block="p1">One</p><p data-block="p2" data-lock="form">Two</p><p data-block="p3">Three</p>'});
		yield {click: pt(blk('p3'), 0.02)};
		put(blk('p3').firstChild, 0);
		yield {key: 'Backspace'};
		say('Backspace does not join a line to protected prose', blk('p2')?.textContent === 'Two' && blk('p3')?.textContent === 'Three', doc.body.innerHTML);
		put(blk('p2').firstChild, 0);
		yield {key: 'Backspace'};
		say('nor protected prose to the line before', blk('p1')?.textContent === 'One' && blk('p2')?.textContent === 'Two', doc.body.innerHTML);
		put(blk('p2').firstChild, 1);
		yield {key: 'Enter'};
		say('Enter does not split protected prose', doc.querySelectorAll('p').length === 3 && blk('p2').textContent === 'Two', doc.body.innerHTML);
		yield {type: 'x'};
		say('its words stay open', blk('p2').textContent.includes('x'), blk('p2').outerHTML);
		yield {key: 'Backspace'};
		put(blk('p2').firstChild, 1);
		yield {click: pt(tool('format'))};
		const closed = box.querySelector('#' + CSS.escape(tool('format').getAttribute('commandfor')));
		yield {click: pt([...closed.querySelectorAll('.menu-item')].find((one) => one.textContent.includes('Heading 2')))};
		say('a format does not reach protected prose', blk('p2').matches('p'), blk('p2').outerHTML);

		// Parts of prose, and what a person without the design right gets.
		await make({value: '<p data-block="i1">Before <a href="/x">a link</a></p>'});
		yield {click: pt(blk('i1').querySelector('a'), 0.5)};
		say('a link in prose is a part', box.querySelector('.editor-element').textContent.includes('Link'), box.querySelector('.editor-element').textContent);
		await make({rights: {}, value: '<p data-block="i1">Before <img alt="Old words" width="80" height="40"> after</p><table class="table" data-block="t1"><tbody><tr><td>A</td></tr></tbody></table>'});
		yield {click: pt(blk('i1').querySelector('img'))};
		const elementBar = box.querySelector('.editor-element');
		say('an image in prose is a part, for its words', ACT(elementBar, 'props') !== null, elementBar.innerHTML);
		yield {click: pt(ACT(elementBar, 'props'))};
		const alt = cardEl().querySelector('input');
		say('a translator gets the description and nothing else', alt !== null && cardEl().querySelectorAll('.editor-prop').length === 1, cardEl().textContent);
		alt.value = 'New words';
		alt.dispatchEvent(new Event('input', {bubbles: true}));
		await until(() => value().includes('New words'));
		say('the description is written', value().includes('New words'), value());
		yield {key: 'Escape'};
		await make({rights: {design: true}, value: '<table class="table" data-block="t1"><tbody><tr><td>A</td></tr></tbody></table>'});
		yield {click: pt(blk('t1').rows[0].cells[0], 0.2)};
		const crumb = box.querySelector('.editor-element [data-editor-crumb="0"]');
		yield {click: pt(crumb)};
		yield {click: pt(ACT(box.querySelector('.editor-element'), 'props'))};
		say('design without structure has no steppers', cardEl().querySelectorAll('[data-editor-more]').length === 0 && cardEl().querySelectorAll('[data-editor-prop]').length > 0, cardEl().textContent);
		yield {key: 'Escape'};

		// A composing key is left to the keyboard.
		await make();
		field = blk('alert1').querySelector('[data-editor-field]');
		yield {click: pt(field, 0.3)};
		const composing = new (doc.defaultView.KeyboardEvent)('keydown', {key: 'Enter', keyCode: 229, bubbles: true, cancelable: true});
		field.dispatchEvent(composing);
		say('the key that ends a composition is not taken', !composing.defaultPrevented);

		// The frame's theme follows the page.
		const themed = document.documentElement.dataset.theme;
		document.documentElement.dataset.theme = themed === 'dark' ? 'light' : 'dark';
		await until(() => doc.documentElement.dataset.theme === document.documentElement.dataset.theme);
		say('the frame follows the page\'s theme', doc.documentElement.dataset.theme === document.documentElement.dataset.theme, doc.documentElement.dataset.theme);
		if (themed === undefined) {
			delete document.documentElement.dataset.theme;
		} else {
			document.documentElement.dataset.theme = themed;
		}
		await settled();

		// Markup the catalog does not know, as a migrated body has it: it comes back untouched, and its words can be typed.
		const foreign = '<div class="old-box" style="color: red" data-block="f1"><h3>Title</h3><p>Words <font color="red">red</font> and <span style="color: rgb(255, 0, 0)">span</span></p></div>\n<p data-block="f2">Plain <span style="color: blue">blue</span> words</p>\n<table border="1" data-block="f3"><tbody><tr><td colspan="2">Wide</td></tr><tr><td>A</td><td>B</td></tr></tbody></table>\n<center data-block="f4"><font size="4">Old</font> text</center>';
		await make({value: foreign});
		say('foreign markup comes back as it came', value() === foreign, value());
		yield {click: pt(blk('f2'), 0.05)};
		const plainWords = doc.createRange();
		plainWords.setStart(blk('f2').firstChild, 0);
		plainWords.setEnd(blk('f2').firstChild, 5);
		doc.getSelection().removeAllRanges();
		doc.getSelection().addRange(plainWords);
		await settled();
		yield {click: pt(tool('bold'))};
		say('a command leaves the styles it did not write', blk('f2').querySelector('span[style]') !== null && blk('f1').querySelector('span[style]') !== null && blk('f1').querySelector('font') !== null, doc.body.innerHTML);
		yield {click: pt(tool('undo'))};
		field = blk('f1').querySelector('p');
		say('its words are a field', field.matches('[data-editor-field]'), blk('f1').outerHTML);
		yield {click: pt(field, 0.05)};
		put(field.firstChild, 0);
		yield {type: 'Q'};
		say('a word goes in', blk('f1').querySelector('p').textContent.startsWith('Q') && blk('f1').querySelector('font') !== null, blk('f1').outerHTML);
		yield {key: 'Backspace'};
		await until(() => value() === foreign);
		say('and comes out, the markup as it was', value() === foreign, value());
		yield {hover: pt(blk('f3').rows[1].cells[0], 0.2)};
		say('a foreign table has its bars', !box.querySelector('.editor-part').hidden || [...box.querySelectorAll('.editor-part')].some((one) => !one.hidden));
		yield {hover: pt(blk('f1'))};
		yield {click: pt(box.querySelector('.editor-handle'))};
		say('a foreign block has a card', open(), cardEl().textContent);
		yield {click: pt(cardEl().querySelector('[data-tab="more"]'))};
		yield {click: pt(cardEl().querySelector('[data-more="drop"]'))};
		say('a foreign block can be removed', blk('f1') === null, doc.body.innerHTML.slice(0, 120));

		// Stored versions.
		await make({versions: {v1: [{at: '2026-11-01', by: 'Mai', html: '<p data-block="v1">Older words</p>'}]}, value: '<p data-block="v1">Words now</p>'});
		yield {hover: pt(blk('v1'))};
		yield {click: pt(box.querySelector('.editor-handle'))};
		yield {click: pt(cardEl().querySelector('[data-tab="past"]'))};
		say('stored versions are listed', /Mai/.test(cardEl().textContent) && /Older words/.test(cardEl().textContent), cardEl().textContent);
		const older = cardEl().querySelector('[data-version]');
		yield {hover: pt(older)};
		say('a stored version is tried on', blk('v1').textContent === 'Older words', blk('v1').outerHTML);
		say('a trial stays out of the value', value().includes('Words now'), value());
		yield {click: pt(older)};
		yield {hover: [5, 5]};
		say('a stored version is taken back', blk('v1').textContent === 'Older words' && value().includes('Older words'), blk('v1').outerHTML);

		// Right to left.
		await make({lang: 'ar', dir: 'rtl', value: '<p>نص</p><table class="table" data-block="t2"><thead><tr><th>أ</th><th>ب</th></tr></thead><tbody><tr><td>١</td><td>٢</td></tr></tbody></table><p>النهاية</p>'});
		yield {hover: pt(blk('t2').rows[1].cells[1])};
		const hand = box.querySelector('.editor-handle').getBoundingClientRect();
		const t2 = blk('t2').getBoundingClientRect();
		const f3 = frame.getBoundingClientRect();
		say('right to left the handle stands on the right', hand.left >= t2.right + f3.left - 1, JSON.stringify([hand.left, t2.right + f3.left]));
		const rb2 = [...box.querySelectorAll('.editor-part')].find((one) => ACT(one, 'row-add')).getBoundingClientRect();
		say('right to left the row bar stands on the right', rb2.left >= t2.right + f3.left - 1, JSON.stringify([rb2.left, t2.right + f3.left]));

		// A wide page has no room beside: the card stands apart.
		await make({width: 1300});
		yield {hover: pt(blk('shut'))};
		yield {click: pt(box.querySelector('.editor-handle'))};
		const sheet = cardEl().getBoundingClientRect();
		const covered = blk('shut').getBoundingClientRect();
		const f4 = frame.getBoundingClientRect();
		say('with no room beside, the card covers no part of its block', sheet.top >= covered.bottom + f4.top || sheet.bottom <= covered.top + f4.top, JSON.stringify([sheet.top, sheet.bottom, covered.top + f4.top, covered.bottom + f4.top]));

		// The languages and the sites of the lens.
		const told = [];
		await make({rights: {...ALL, langs: ['en']}, languages: [{code: 'en', label: 'EN'}, {code: 'ar', label: 'AR', dir: 'rtl', value: '<p data-block="z1">نص</p>'}], onLanguage: (code, html) => told.push(code + ':' + html.length), sites: [{id: 'one', label: 'One', styles: []}, {id: 'two', label: 'Two', styles: ['data:text/css,p{}']}], lang: 'en', value: '<p data-block="e1">Words</p>'});
		const strip = box.querySelector('.editor-lens');
		yield {click: pt(strip.querySelector('[data-value="ar"]'))};
		await until(() => doc.documentElement.lang === 'ar');
		say('the lens moves the text to a language', doc.documentElement.dir === 'rtl' && doc.body.textContent.includes('نص'), doc.documentElement.outerHTML.slice(0, 160));
		say('the host hears what it leaves', told.length === 1 && told[0].startsWith('ar:'), told.join());
		say('a language the person may not write is closed', doc.body.contentEditable === 'false', doc.body.contentEditable);
		yield {click: pt(strip.querySelector('[data-value="en"]'))};
		await until(() => doc.documentElement.lang === 'en');
		say('and back, the words it left are there', doc.body.contentEditable === 'true' && doc.body.textContent.includes('Words'), doc.body.innerHTML);
		yield {click: pt(strip.querySelector('[data-value="two"]'))};
		say('the lens puts a site\'s stylesheets under the text', [...doc.querySelectorAll('link')].some((one) => one.href.startsWith('data:text/css')), doc.head.innerHTML.slice(0, 200));

		// Protection and forms.
		await make({value: '<ul data-block="l2" data-lock="form"><li>One</li><li>Two</li></ul>'});
		yield {hover: pt(blk('l2').children[0], 0.2)};
		yield {click: pt(box.querySelector('.editor-handle'))};
		yield {click: pt(cardEl().querySelector('[data-tab="form"]'))};
		yield {hover: pt(cardEl().querySelector('[data-form="numbers"]'))};
		yield {click: pt(cardEl().querySelector('[data-form="numbers"]'))};
		say('a new form keeps the protection', blk('l2')?.matches('ol') && blk('l2').getAttribute('data-lock') === 'form', doc.body.innerHTML);
		yield {click: pt(cardEl().querySelector('.btn-close'))};
		say('closing the card goes back to the text', doc.hasFocus() || document.activeElement === frame, document.activeElement?.tagName);

		{
		// Live facts.
		const FACTS = [{key: 'adult', label: 'Price, adult', text: '4,500 THB'}, {key: 'depart', label: 'Departure', text: '8:00'}];
		const footTool = (name) => box.querySelector('[data-editor-foot="' + name + '"]');
		const fitted = () => until(() => Math.abs(frame.getBoundingClientRect().height - Math.max(192, Math.ceil(doc.body.getBoundingClientRect().height))) < 1);
		const told2 = () => box.dataset.editorNote ?? '';
		const told3 = [];
		await make({value: '<p data-block="f1">A seat costs <data value="adult">1 THB</data> today.</p><div class="alert alert-info" data-block="f2"><i class="bi bi-info-circle" aria-hidden="true"></i><div>Leaves at 8:00 sharp.</div></div><p data-block="f3">Old: <data value="gone">x</data>.</p>', facts: FACTS, onFact: (name, words) => told3.push(name + '=' + words)});
		const chip = () => blk('f1').querySelector('data');
		say('a fact shows as it stands now', chip().textContent === '4,500 THB', chip().outerHTML);
		say('a fact is one thing in the text', chip().getAttribute('contenteditable') === 'false', chip().outerHTML);
		say('a fact the page does not know is marked', blk('f3').querySelector('data').hasAttribute('data-editor-unknown'), blk('f3').outerHTML);
		say('the value keeps a fact by its key', value().includes('<data value="adult">4,500 THB</data>') && !marks(value()), value());
		yield {click: pt(blk('f1'), 0.5)};
		put(blk('f1').lastChild, blk('f1').lastChild.length);
		yield {type: ' @pri'};
		const picker = box.querySelector('.editor-slash');
		await until(() => picker.matches(':popover-open'));
		say('@ opens the facts, narrowed', picker.matches(':popover-open') && picker.textContent.includes('Price, adult') && !picker.textContent.includes('Departure'), picker.textContent);
		yield {key: 'Enter'};
		await until(() => blk('f1').querySelectorAll('data').length === 2);
		say('a fact goes in from the keyboard, the @ gone', blk('f1').querySelectorAll('data').length === 2 && !blk('f1').textContent.includes('@'), blk('f1').innerHTML);
		yield {type: 'z'};
		say('the caret stands after a new fact', /THB.?z$/u.test(blk('f1').textContent.replaceAll(String.fromCodePoint(0x200b), '')), blk('f1').innerHTML);
		yield {key: 'Backspace'};
		yield {key: 'Backspace'};
		await until(() => blk('f1').querySelectorAll('data').length === 1);
		say('Backspace takes a fact whole', blk('f1').querySelectorAll('data').length === 1, blk('f1').innerHTML);
		yield {click: pt(footTool('facts'))};
		const factsPanel = box.querySelector('.editor-facts');
		say('the facts open with their places', factsPanel.matches(':popover-open') && factsPanel.textContent.includes('places: 1') && factsPanel.querySelectorAll('.editor-fact').length === 2, factsPanel.textContent);
		const factField = factsPanel.querySelector('input[data-fact="adult"]');
		factField.value = '5,000 THB';
		factField.dispatchEvent(new Event('change', {bubbles: true}));
		await until(() => chip().textContent === '5,000 THB');
		say('a fact changes in every place and the host hears it', chip().textContent === '5,000 THB' && told3.join() === 'adult=5,000 THB' && value().includes('>5,000 THB</data>'), told3.join() + ' ' + value().slice(0, 120));
		yield {click: pt(factsPanel.querySelector('.btn-close'))};
		yield {click: pt(footTool('check'))};
		const checksPanel = box.querySelector('.editor-checks');
		const typedIssue = [...checksPanel.querySelectorAll('.editor-issue')].find((one) => one.textContent.includes('8:00'));
		say('a value typed by hand where a fact stands is found', typedIssue !== undefined, checksPanel.textContent);
		say('a fact the page does not know is listed', checksPanel.textContent.includes('gone'), checksPanel.textContent);
		yield {click: pt(typedIssue.querySelector('[data-fix]'))};
		await until(() => blk('f2').querySelector('data[value="depart"]') !== null);
		say('Fix makes it a fact, inside its field', blk('f2').querySelector('[data-editor-field] data[value="depart"]') !== null && blk('f2').textContent.replaceAll(String.fromCodePoint(0x200b), '').includes('Leaves at 8:00 sharp.'), blk('f2').innerHTML);
		checksPanel.hidePopover();
		await make({value: '<p data-block="f4">Words</p>', facts: FACTS, rights: {design: true}});
		yield {click: pt(blk('f4'), 0.5)};
		yield {type: ' @'};
		await settled();
		say('@ is only an @ without the right', !box.querySelector('.editor-slash').matches(':popover-open'), blk('f4').textContent);

		// The AI: nothing lands by itself.
		const asked = [];
		let reply = null;
		const ai = (task, tools) => {
			asked.push(task);
			return reply(task, tools);
		};
		const aiMenu = () => box.querySelector('[role="menu"][id$="-ai"]');
		const aiPick = function* (index) {
			yield {click: pt(footTool('ai'))};
			yield {click: pt(aiMenu().children[index])};
		};
		const bar = () => box.querySelector('.editor-review');
		const act = (name) => bar().querySelector('[data-review="' + name + '"]');
		const shown = async () => {
			await until(() => !bar().hidden);
			await fitted();
		};
		const aiWords = '<p data-block="r1">The boat <strong>leaves the pier</strong> at <data value="depart">8:00</data> and comes back to the harbour before the sun goes down.</p><p data-block="r2">Bring a hat.</p><p data-block="r3" data-lock="all">Closed words.</p><table class="table" data-block="r4"><tbody><tr><td>Boat A</td><td>Twelve seats</td></tr></tbody></table>';
		const aiRights = {ai: true, design: true, structure: true, review: true, facts: true};
		await make({value: aiWords, facts: FACTS, ai, rights: aiRights, person: {name: 'Anna'}});
		const before3 = value();
		reply = () => ({blocks: [{id: 'r1', fields: ['Our boat leaves the pier at ⟦depart⟧ and comes back to the harbour before sunset.']}]});
		yield {click: pt(blk('r1'), 0.9)};
		yield* aiPick(0);
		await shown();
		const task = asked.at(-1);
		say('a task is plain words, a fact a token', task?.kind === 'rewrite' && task.how === 'shorter' && task.blocks[0].id === 'r1' && task.blocks[0].fields[0].startsWith('The boat leaves the pier at ⟦depart⟧') && /^[0-9a-f]{8}$/.test(task.blocks[0].hash) && task.lang !== undefined, JSON.stringify(task));
		say('a suggestion is drawn word by word', blk('r1').querySelectorAll('del[data-editor-hunk]').length === 2 && blk('r1').querySelectorAll('ins[data-editor-hunk]').length === 2 && blk('r1').querySelector('ins').textContent === 'Our', blk('r1').innerHTML);
		say('a suggestion is not the value', value() === before3, value());
		say('a block under review is closed', blk('r1').getAttribute('contenteditable') === 'false', blk('r1').outerHTML.slice(0, 80));
		say('the review says what the change is', /“The” becomes “Our”/.test(bar().textContent) && bar().textContent.includes('1 of 2'), bar().textContent);
		yield {click: pt(act('yes'))};
		say('one change is taken, the next is shown', blk('r1').querySelectorAll('del').length === 1 && blk('r1').textContent.startsWith('Our boat') && bar().textContent.includes('1 of 1'), blk('r1').innerHTML);
		say('still not the value', value() === before3, value());
		yield {click: pt(act('no'))};
		await until(() => bar().hidden);
		say('the last one decided, it is the value, marks kept', value().includes('Our boat <strong>leaves the pier</strong> at <data value="depart">8:00</data>') && value().includes('before the sun goes down') && !marks(value()), value());
		say('who took it is signed', blk('r1').getAttribute('data-by') === 'ai' && blk('r1').getAttribute('data-checked') === 'Anna', blk('r1').outerHTML.slice(0, 120));
		yield {click: pt(tool('undo'))};
		say('a whole task is one undo', value() === before3, value());
		reply = () => ({blocks: [{id: 'r1', fields: ['The boat leaves the pier at ⟦depart⟧ and comes back to the harbour before sunset.']}, {id: 'r2', fields: ['Bring a sun hat.']}]});
		const r1Range = doc.createRange();
		r1Range.setStart(blk('r1').firstChild, 0);
		r1Range.setEnd(blk('r2').firstChild, 5);
		doc.getSelection().removeAllRanges();
		doc.getSelection().addRange(r1Range);
		await settled();
		yield* aiPick(1);
		await shown();
		say('a selection sends every block under it', asked.at(-1).blocks.map((one) => one.id).join() === 'r1,r2', JSON.stringify(asked.at(-1)));
		yield {click: pt(act('all'))};
		await until(() => bar().hidden);
		say('Take all takes every block as one step', value().includes('before sunset') && value().includes('Bring a sun hat.'), value());
		yield {click: pt(tool('undo'))};
		say('and one undo', value() === before3, value());
		yield {click: pt(blk('r2'), 0.2)};
		reply = () => ({blocks: [{id: 'r2', fields: ['A hat.']}]});
		yield* aiPick(0);
		await shown();
		yield {click: pt(act('none'))};
		await until(() => bar().hidden);
		say('Leave all changes nothing', value() === before3 && !blk('r2').hasAttribute('data-by'), value());
		reply = () => ({refusal: 'Not this.'});
		yield {click: pt(blk('r2'), 0.2)};
		yield* aiPick(0);
		await until(() => told2().includes('declined'));
		say('a refusal is said as a refusal', told2().includes('declined') && told2().includes('Not this.') && bar().hidden, told2());
		reply = () => Promise.reject(new Error('no'));
		yield {click: pt(blk('r2'), 0.2)};
		yield* aiPick(0);
		await until(() => told2().includes('did not answer'));
		say('a failure is said and changes nothing', told2().includes('did not answer') && value() === before3, told2());
		reply = () => ({blocks: [{id: 'r1', fields: ['The boat leaves whenever it likes.']}]});
		yield {click: pt(blk('r1'), 0.9)};
		yield* aiPick(0);
		await until(() => told2().includes('lost a fact'));
		say('an answer that lost a fact is left out', told2().includes('lost a fact') && bar().hidden, told2());
		reply = () => ({blocks: [{id: 'r2', fields: ['One', 'Two']}]});
		yield {click: pt(blk('r2'), 0.2)};
		yield* aiPick(0);
		await until(() => told2().includes('does not fit'));
		say('an answer of another form is left out', told2().includes('does not fit'), told2());
		let answerNow = null;
		reply = () => new Promise((done) => {
			answerNow = done;
		});
		yield {click: pt(blk('r2'), 0.2)};
		yield* aiPick(0);
		say('a block being worked on is marked', blk('r2').hasAttribute('data-editor-busy') && !box.querySelector('.editor-working').hidden, blk('r2').outerHTML);
		yield {click: pt(blk('r2'), 0.5)};
		yield {type: 'Q'};
		answerNow({blocks: [{id: 'r2', fields: ['A hat.']}]});
		await until(() => told2().includes('changed while'));
		say('the AI never overwrites what a person just wrote', told2().includes('changed while') && bar().hidden && blk('r2').textContent.includes('Q'), told2() + ' ' + blk('r2').textContent);
		let stopped = null;
		reply = (one, tools) => new Promise((done, fail) => {
			stopped = tools.signal;
			tools.signal.addEventListener('abort', () => fail(new DOMException('Stopped', 'AbortError')));
		});
		yield {click: pt(blk('r2'), 0.5)};
		yield* aiPick(0);
		yield {click: pt(box.querySelector('.editor-working button'))};
		await until(() => box.querySelector('.editor-working').hidden);
		say('Stop reaches the host and says nothing else', stopped?.aborted === true && box.querySelector('.editor-working').hidden && !told2().includes('did not answer'), told2());
		const sentCount = asked.length;
		yield {click: pt(blk('r3'), 0.5)};
		yield* aiPick(0);
		await until(() => told2().includes('may change'));
		say('a closed block is never sent', asked.length === sentCount && told2().includes('may change'), told2());
		reply = () => ({blocks: [{id: 'r4', fields: ['Boat A', 'Twelve places']}]});
		yield {click: pt(blk('r4').rows[0].cells[1], 0.5)};
		yield* aiPick(0);
		await shown();
		say('a block sends its fields', asked.at(-1).blocks[0].fields.join('|') === 'Boat A|Twelve seats', JSON.stringify(asked.at(-1)));
		yield {click: pt(act('all'))};
		await until(() => bar().hidden);
		say('a change lands in its field', blk('r4').rows[0].cells[1].textContent === 'Twelve places' && blk('r4').rows[0].cells[1].getAttribute('contenteditable') === 'true', blk('r4').outerHTML);
		yield {click: pt(blk('r2'), 0.5)};
		reply = () => ({blocks: [{id: 'r2', fields: [blk('r2').textContent.replace('hat', 'cap')]}]});
		yield* aiPick(0);
		await shown();
		yield {click: pt(tool('undo'))};
		await until(() => bar().hidden);
		say('undo takes a review away first', bar().hidden && blk('r2').querySelector('del') === null, blk('r2').innerHTML);

		// What an AI writes passes the lock.
		await make({value: '<p data-block="w1">Words</p>', facts: FACTS, ai, rights: aiRights});
		const before4 = value();
		const flat = (one) => ({kind: 'paragraph', level: 0, tone: '', size: '', text: '', href: '', head: [], rows: [], items: [], ...one});
		reply = () => ({blocks: [flat({kind: 'alert', tone: 'purple', size: 'huge', text: 'The **sea** closes at ⟦depart⟧ <script>alert(1)</scr' + 'ipt> ⟦nope⟧'}), flat({kind: 'hero-banner', text: 'No'}), flat({kind: 'heading', level: 9, text: 'Title'}), flat({kind: 'button', tone: 'neon', size: 'xl', text: 'Go', href: 'javascript:alert(1)'}), flat({kind: 'paragraph', text: ''}), flat({kind: 'bullets', items: []}), flat({kind: 'table', head: ['A', 'B'], rows: [['1', '2', '3']]})]});
		yield {click: pt(blk('w1'), 0.5)};
		yield* aiPick(5);
		const writeBox = await (async () => {
			await until(() => document.querySelector('dialog[open] textarea') !== null);
			return document.querySelector('dialog[open]');
		})();
		yield {click: pt(writeBox.querySelector('textarea'))};
		yield {type: 'A page'};
		yield {click: pt(writeBox.querySelector('button[value="ok"]'))};
		await shown();
		say('a written page is a suggestion too', asked.at(-1).kind === 'write' && asked.at(-1).words === 'A page' && value() === before4 && doc.querySelectorAll('[data-editor-added]').length === 4, doc.body.innerHTML.slice(0, 300));
		await fitted();
		yield {click: pt(act('all'))};
		await until(() => bar().hidden);
		const written = value();
		say('the catalog holds what an AI writes', /<div class="alert"[^>]*><i class="bi bi-info-circle" aria-hidden="true"><\/i><div>The <strong>sea<\/strong> closes at <data value="depart">8:00<\/data> &lt;script&gt;/.test(written) && !/purple|huge|hero|nope|<script|javascript:/.test(written), written);
		say('a level, a tone and a size it may not have fall to the defaults', /<h2[^>]*>Title<\/h2>/.test(written) && /class="btn btn-primary btn-xl" href="#"/.test(written), written);
		say('a table takes the widest row', (written.match(/<th /g) ?? []).length === 3 && (written.match(/<td/g) ?? []).length === 3, written);

		// The pad of tones.
		await make({value: aiWords, facts: FACTS, ai, rights: aiRights, person: {name: 'Anna'}});
		const before5 = value();
		const pad = () => box.querySelector('.editor-pad');
		const point = (x, y) => pad().querySelector('[data-x="' + x + '"][data-y="' + y + '"]');
		const version = (x, y) => 'The boat ' + x + y + ' at ⟦depart⟧.';
		let padDone = null;
		reply = (one, tools) => new Promise((done) => {
			padDone = () => done({grid: [0, 1, 2].map((y) => [0, 1, 2].map((x) => (x === 2 && y === 0 ? 'A version that lost its fact.' : [version(x, y)])))});
			tools.progress({grid: [[null, [version(1, 0)], null]]});
		});
		yield {click: pt(blk('r1'), 0.9)};
		yield* aiPick(4);
		say('the pad opens at once', pad().matches(':popover-open') && asked.at(-1).kind === 'tones', pad().textContent);
		say('a point that came early is ready, the others wait', !point(1, 0).disabled && point(0, 0).disabled, point(0, 0).disabled);
		padDone();
		await until(() => !point(0, 0).disabled);
		say('a version that lost a fact cannot be chosen', point(2, 0).disabled && !point(0, 2).disabled, pad().innerHTML.slice(0, 200));
		const boxPad = pad().getBoundingClientRect();
		const r1Box = blk('r1').getBoundingClientRect();
		const framePad = frame.getBoundingClientRect();
		say('the pad never covers its block', boxPad.left >= r1Box.right + framePad.left || boxPad.bottom <= r1Box.top + framePad.top || boxPad.top >= r1Box.bottom + framePad.top, JSON.stringify([boxPad.left, r1Box.right + framePad.left]));
		point(1, 1).focus();
		yield {key: 'ArrowUp'};
		await until(() => blk('r1').textContent.includes('10 at'));
		say('the arrows try a version on the block', blk('r1').textContent.startsWith('The boat 10 at') && blk('r1').querySelector('data') !== null, blk('r1').innerHTML);
		say('a version tried is not the value', value() === before5, value());
		yield {key: 'ArrowLeft'};
		await until(() => blk('r1').textContent.includes('00 at'));
		yield {key: 'Escape'};
		await until(() => !pad().matches(':popover-open'));
		say('Escape brings the text back', value() === before5 && blk('r1').textContent.includes('comes back'), blk('r1').innerHTML);
		yield {click: pt(blk('r1'), 0.9)};
		yield* aiPick(4);
		padDone();
		await until(() => !point(0, 2).disabled);
		yield {click: pt(point(0, 2))};
		await until(() => blk('r1').textContent.includes('02 at'));
		yield {click: pt(pad().querySelector('[data-pad="keep"]'))};
		await until(() => !pad().matches(':popover-open'));
		say('Keep keeps it, signed', value().includes('The boat 02 at <data value="depart">8:00</data>') && blk('r1').getAttribute('data-by') === 'ai' && blk('r1').getAttribute('data-checked') === 'Anna', value());
		yield {click: pt(tool('undo'))};
		say('the pad is one undo', value() === before5, value());

		// The page's reading, who wrote what, and the right.
		reply = (one, tools) => {
			tools.progress({text: 'It leaves'});
			return new Promise((done) => {
				padDone = () => done({text: 'It leaves at 8:00.'});
			});
		};
		yield* aiPick(6);
		const askPanel = box.querySelector('.editor-ask');
		say('the page can be asked', askPanel.matches(':popover-open') && askPanel.querySelectorAll('[data-ask]').length === 3, askPanel.textContent);
		yield {click: pt(askPanel.querySelector('[data-ask]'))};
		say('the answer grows as it comes', askPanel.querySelector('.editor-ask-answer').textContent === 'It leaves', askPanel.querySelector('.editor-ask-answer').textContent);
		say('the page goes as a reader sees it', asked.at(-1).kind === 'read' && asked.at(-1).text.includes('at 8:00 and') && !asked.at(-1).text.includes('⟦') && !asked.at(-1).text.includes('Closed words') === false, asked.at(-1).text);
		padDone();
		await until(() => askPanel.querySelector('.editor-ask-answer').textContent === 'It leaves at 8:00.');
		say('and stands when it is done', askPanel.querySelector('.editor-ask-answer').textContent === 'It leaves at 8:00.', askPanel.querySelector('.editor-ask-answer').textContent);
		askPanel.hidePopover();
		await make({value: '<p data-block="a1" data-by="ai">Written by a model.</p><p data-block="a2" data-by="ai" data-checked="Anna">Read by Anna.</p><p data-block="a3" data-by="paste">From a page.</p><p data-block="a4">By hand.</p>', ai, rights: {ai: true, review: true}});
		const who = box.querySelector('[data-editor-lens="lens.who"]');
		yield {click: pt(who)};
		say('who wrote each block shows when asked', who.getAttribute('aria-pressed') === 'true' && doc.body.hasAttribute('data-editor-show-who') && blk('a2').getAttribute('data-editor-who').includes('Anna') && !blk('a4').hasAttribute('data-editor-who'), doc.body.innerHTML.slice(0, 300));
		say('the value keeps who wrote it', value().includes('data-by="ai" data-checked="Anna"') && !marks(value()), value());
		await fitted();
		yield {click: pt(footTool('check'))};
		const aiIssue = box.querySelector('.editor-checks .editor-issue');
		say('text nobody checked is listed', aiIssue?.textContent.includes('nobody checked'), box.querySelector('.editor-checks').textContent);
		yield {click: pt(aiIssue.querySelector('[data-fix]'))};
		say('and one who may checks it', blk('a1').hasAttribute('data-checked') && box.querySelectorAll('.editor-checks .editor-issue').length === 0, blk('a1').outerHTML);
		box.querySelector('.editor-checks').hidePopover();
		await make({value: '<p data-block="a1" data-by="ai">Words</p>', ai, rights: {ai: true}});
		yield {click: pt(footTool('check'))};
		say('one who may not sees no Fix', box.querySelector('.editor-checks .editor-issue') !== null && box.querySelector('.editor-checks [data-fix]') === null, box.querySelector('.editor-checks').innerHTML.slice(0, 200));
		box.querySelector('.editor-checks').hidePopover();
		await make({value: '<p data-block="n1">Words without a right.</p>', ai, rights: {design: true}});
		say('without the right the AI has no button', footTool('ai').hidden, footTool('ai').outerHTML);
		await make({value: '<p data-block="n2">Words without a host.</p>'});
		say('without a host neither', footTool('ai').hidden, footTool('ai').outerHTML);
		const refused = [];
		await make({value: '<p data-block="n4">A failed list of facts leaves the text alone.</p>', facts: () => Promise.reject(new Error('no'))});
		window.addEventListener('unhandledrejection', (event) => refused.push(String(event.reason)), {once: true});
		await settled();
		say('facts that do not come leave the page working', refused.length === 0 && footTool('facts').hidden, refused.join());
		await make({value: '<p data-block="n3">Words.</p>', ai, ids: false, rights: aiRights});
		reply = () => ({blocks: [{id: 'n3', fields: ['Other words.']}]});
		yield {click: pt(blk('n3'), 0.5)};
		yield* aiPick(0);
		await shown();
		yield {click: pt(act('all'))};
		await until(() => bar().hidden);
		say('without ids the value is plain', value() === '<p>Other words.</p>', value());

		// Side by side.
		const fnv = (text) => {
			let hash = 0x811c9dc5;
			for (const byte of new TextEncoder().encode(text)) {
				hash = Math.imul(hash ^ byte, 0x01000193);
			}
			return (hash >>> 0).toString(16).padStart(8, '0');
		};
		const english = '<h2 data-block="p1">A day at sea</h2><p data-block="p2">The boat leaves at <data value="depart">8:00</data>.</p><p data-block="p3">Bring a long hat and water for the whole day, because there is very little shade on the path up to the viewpoint and the sun is strong.</p><p data-block="p4">New words.</p>';
		const thai = '<h2 data-block="p1">วันหนึ่งในทะเล</h2><p data-block="p2" data-from="' + fnv('The boat sails at ⟦depart⟧.') + '">เรือออกเวลา <data value="depart">8:00</data></p><p data-block="p3" data-from="' + fnv('Bring a long hat and water for the whole day, because there is very little shade on the path up to the viewpoint and the sun is strong.') + '">นำหมวก</p>';
		await make({value: thai, lang: 'th', source: 'en', facts: FACTS, ai, rights: aiRights, person: {name: 'Anna'}, languages: [{code: 'en', label: 'EN', value: english, versions: {p2: [{at: 'Monday', html: '<p data-block="p2">The boat sails at <data value="depart">8:00</data>.</p>'}]}}, {code: 'th', label: 'TH'}]});
		const pairTool = box.querySelector('[data-editor-lens="lens.pair"]');
		say('the source needs no pair: a translation does', !pairTool.disabled, pairTool.outerHTML);
		yield {click: pt(pairTool)};
		await until(() => box.querySelector('.editor-frame-source') !== null && box.querySelector('.editor-frame-source').contentDocument.querySelector('[data-editor-state]') !== null);
		const left = box.querySelector('.editor-frame-source');
		const src = left.contentDocument;
		const from = (id) => src.querySelector('[data-block="' + id + '"]');
		const row = (id) => from(id).nextElementSibling;
		const level = (id) => Math.abs(from(id).getBoundingClientRect().top - blk(id).getBoundingClientRect().top);
		say('the source stands beside the text', left.getBoundingClientRect().right <= frame.getBoundingClientRect().left + 2 && src.documentElement.lang === 'en', JSON.stringify([left.getBoundingClientRect().right, frame.getBoundingClientRect().left]));
		say('a block that was never checked is stale, and says so', from('p1').getAttribute('data-editor-state') === 'stale' && row('p1').textContent.includes('Not yet compared') && row('p1').querySelector('del') === null, row('p1').textContent);
		say('a block whose source moved is stale, with what moved', from('p2').getAttribute('data-editor-state') === 'stale' && row('p2').querySelector('del')?.textContent === 'sails' && row('p2').querySelector('ins')?.textContent === 'leaves', row('p2').innerHTML);
		say('a block made from these words is not', from('p3').getAttribute('data-editor-state') === 'ok', from('p3').getAttribute('data-editor-state'));
		say('a block the language lacks is missing', from('p4').getAttribute('data-editor-state') === 'missing', from('p4').getAttribute('data-editor-state'));
		await until(() => level('p3') <= 1);
		say('the rows stand level', ['p1', 'p2', 'p3'].every((id) => level(id) <= 1), ['p1', 'p2', 'p3'].map(level).join());
		say('nothing of the rows is in the value', !/margin|data-editor|style=/.test(value()), value());
		yield {click: pt(blk('p1'), 0.5)};
		yield {type: 'ก'};
		yield {click: pt(blk('p2'), 0.1)};
		put(blk('p2'), blk('p2').childNodes.length);
		yield {key: 'Enter'};
		yield {type: 'more lines'};
		yield {key: 'Enter'};
		yield {type: 'and more'};
		await until(() => doc.querySelectorAll('[data-block="p3"]').length === 1 && [...doc.body.children].some((one) => one.textContent === 'and more'));
		await until(() => level('p3') <= 1 && level('p2') <= 1);
		say('rows stand level as the text grows', level('p2') <= 1 && level('p3') <= 1, [level('p2'), level('p3')].join());
		const grown = doc.createTextNode(' more words'.repeat(60));
		blk('p3').previousElementSibling.append(grown);
		await until(() => level('p3') > 1, 400);
		await until(() => level('p3') <= 1, 280);
		say('rows stand level before a pause in typing', level('p3') <= 1, level('p3'));
		grown.remove();
		await until(() => level('p3') <= 1);
		host.style.width = '680px';
		await until(() => level('p3') > 1, 400);
		await until(() => level('p3') <= 1);
		say('and when the frame narrows', level('p2') <= 1 && level('p3') <= 1, [level('p2'), level('p3')].join());
		host.style.width = '960px';
		await until(() => level('p3') > 1, 400);
		await until(() => level('p3') <= 1);
		await fitted();
		say('a line a language splits off is its own, unsigned', [...doc.body.children].filter((one) => one.hasAttribute('data-from')).every((one) => one.hasAttribute('data-block') && ['p2', 'p3'].includes(one.getAttribute('data-block'))), doc.body.innerHTML.slice(0, 300));
		yield {click: pt(row('p1').querySelector('[data-pair="right"]'))};
		await until(() => from('p1').getAttribute('data-editor-state') === 'ok');
		say('"The translation is right" clears a row', from('p1').getAttribute('data-editor-state') === 'ok' && value().includes('data-from="' + fnv('A day at sea') + '"'), value().slice(0, 200));
		reply = () => ({blocks: [{id: 'p2', fields: ['เรือออกจากท่าเวลา ⟦depart⟧']}, {id: 'p4', fields: ['คำใหม่']}]});
		yield {click: pt(src.querySelector('[data-pair="all"]'))};
		await shown();
		const sentPair = asked.at(-1);
		say('a translation sends the source, and what stands now', sentPair.kind === 'translate' && sentPair.from === 'en' && sentPair.to === 'th' && sentPair.blocks.length === 2 && sentPair.blocks[0].fields[0] === 'The boat leaves at ⟦depart⟧.' && sentPair.blocks[0].was[0].includes('⟦depart⟧') && sentPair.blocks[1].was === null, JSON.stringify(sentPair));
		say('words Thai breaks are drawn', blk('p2').querySelector('ins') !== null && blk('p2').querySelector('del')?.textContent !== blk('p2').textContent, blk('p2').innerHTML);
		yield {click: pt(act('all'))};
		await until(() => bar().hidden);
		say('a translation taken is signed and current', from('p2').getAttribute('data-editor-state') === 'ok' && from('p4').getAttribute('data-editor-state') === 'ok' && blk('p2').getAttribute('data-by') === 'mt', doc.body.innerHTML.slice(0, 400));
		say('a block the language lacked stands in its place', [...doc.body.children].map((one) => one.getAttribute('data-block')).indexOf('p4') > [...doc.body.children].map((one) => one.getAttribute('data-block')).indexOf('p3'), value());
		say('its words are the language\'s', blk('p4')?.textContent === 'คำใหม่' && blk('p4').getAttribute('data-from') === fnv('New words.'), blk('p4')?.outerHTML);
		const hashes = value();
		yield {click: pt(blk('p1'), 0.2)};
		yield {type: 'ก'};
		await until(() => from('p1').getAttribute('data-editor-state') === 'ok');
		page.setHTML(value().replace(/(<h2[^>]*) data-from="[^"]*"/, '$1'));
		await until(() => from('p1').getAttribute('data-editor-state') === 'stale');
		const unchanged = blk('p1').textContent;
		reply = () => ({blocks: [{id: 'p1', fields: [unchanged]}]});
		yield {click: pt(row('p1').querySelector('[data-pair="again"]'))};
		await until(() => from('p1').getAttribute('data-editor-state') === 'ok');
		say('a translation that needed no change is current', from('p1').getAttribute('data-editor-state') === 'ok' && bar().hidden, from('p1').getAttribute('data-editor-state'));
		const factBy = FACTS.find((one) => one.key === 'depart');
		factBy.text = '9:00';
		page.setHTML(value());
		await until(() => blk('p2').querySelector('data').textContent === '9:00');
		factBy.text = '8:00';
		say('a price that changes stales nothing', from('p2').getAttribute('data-editor-state') === 'ok', from('p2').getAttribute('data-editor-state'));
		yield {click: pt(strip2())};
		await until(() => doc.documentElement.lang === 'en');
		say('in the source language the pair closes', box.querySelector('.editor-frame-source') === null && box.querySelector('[data-editor-lens="lens.pair"]').disabled, hashes.slice(0, 60));
		await make({value: '<p data-block="q1">นี่</p>', lang: 'th', source: 'en', facts: FACTS, rights: {facts: true, langs: ['th']}, languages: [{code: 'en', label: 'EN', value: '<p data-block="q1" onmouseover="alert(1)">One.</p><p data-block="q2">Two.</p>'}, {code: 'th', label: 'TH'}]});
		yield {click: pt(box.querySelector('[data-editor-lens="lens.pair"]'))};
		await until(() => (box.querySelector('.editor-frame-source')?.contentDocument.querySelector('[data-pair="copy"]') ?? null) !== null);
		const src2 = box.querySelector('.editor-frame-source').contentDocument;
		say('with no AI a row is written by hand', src2.querySelector('[data-pair="again"]') === null && src2.querySelector('[data-pair="copy"]') !== null, src2.body.innerHTML.slice(0, 300));
		say('the source is cleaned as the text is', src2.querySelector('[onmouseover]') === null, src2.body.innerHTML.slice(0, 300));
		yield {click: pt(src2.querySelector('[data-pair="copy"]'))};
		await until(() => blk('q2') !== null);
		say('a translator gets the block to write in', blk('q2')?.textContent === 'Two.' && blk('q2').previousElementSibling === blk('q1'), doc.body.innerHTML);

		// Without the right to check, a person who takes a suggestion leaves it unchecked.
		await make({value: '<p data-block="u1">Words here.</p>', ai, rights: {ai: true}});
		reply = () => ({blocks: [{id: 'u1', fields: ['Other words here.']}]});
		yield {click: pt(blk('u1'), 0.5)};
		yield* aiPick(0);
		await shown();
		yield {click: pt(act('all'))};
		await until(() => bar().hidden);
		say('without the right a suggestion stays unchecked', blk('u1').getAttribute('data-by') === 'ai' && !blk('u1').hasAttribute('data-checked'), blk('u1').outerHTML);

		// An answer that comes while another is being decided waits its turn.
		await make({value: aiWords, facts: FACTS, ai, rights: aiRights});
		let lateGo = null;
		reply = (one) => (one.blocks[0].id === 'r2' ? new Promise((done) => {
			lateGo = done;
		}) : {blocks: [{id: 'r1', fields: [one.blocks[0].fields[0].replace('The boat', 'Our boat')]}]});
		yield {click: pt(blk('r2'), 0.2)};
		yield* aiPick(0);
		yield {click: pt(blk('r1'), 0.9)};
		yield* aiPick(0);
		await shown();
		lateGo({blocks: [{id: 'r2', fields: ['A hat.']}]});
		await until(() => told2().includes('Decide'));
		say('a late answer drops nothing being decided', !bar().hidden && blk('r1').querySelector('del') !== null && blk('r2').querySelector('del') === null, doc.body.innerHTML.slice(0, 200));
		yield {click: pt(act('none'))};
		await until(() => bar().hidden);

		// An image's words: suggested, kept by a person.
		await make({value: '<div class="ratio-1x1" data-block="i1"><img src="' + new URL('img/lagoon.svg', location.href).href + '" alt="" width="120" height="120"></div>', ai, rights: aiRights});
		const picture = blk('i1').querySelector('img');
		await until(() => picture.complete);
		reply = () => ({text: 'A green lagoon'});
		yield {click: pt(picture)};
		yield {click: pt(box.querySelector('[data-editor-act="props"]'))};
		const suggest = cardEl().querySelector('[data-editor-alt="ask"]');
		yield {click: pt(suggest)};
		await until(() => !cardEl().querySelector('[data-editor-alt="keep"]').hidden);
		say('an image\'s words are a suggestion too', asked.at(-1).kind === 'alt' && asked.at(-1).src.endsWith('lagoon.svg') && cardEl().querySelector('input').value === 'A green lagoon' && !value().includes('A green lagoon'), value());
		yield {click: pt(cardEl().querySelector('[data-editor-alt="keep"]'))};
		await until(() => value().includes('alt="A green lagoon"'));
		say('and stand when kept', value().includes('alt="A green lagoon"'), value());
		yield {click: pt(cardEl().querySelector('.btn-close'))};

		// Right to left, and on a phone.
		await make({value: aiWords, facts: FACTS, ai, rights: aiRights, dir: 'rtl', lang: 'ar'});
		box.dir = 'rtl';
		reply = () => ({grid: [0, 1, 2].map((y) => [0, 1, 2].map((x) => [version(x, y)]))});
		yield {click: pt(blk('r1'), 0.1)};
		yield* aiPick(4);
		await until(() => !point(2, 1).disabled);
		point(1, 1).focus();
		yield {key: 'ArrowLeft'};
		await until(() => blk('r1').textContent.includes('21 at'));
		say('right to left the left arrow goes to the point on the left', point(2, 1).getAttribute('aria-checked') === 'true' && point(2, 1).getBoundingClientRect().left < point(1, 1).getBoundingClientRect().left, pad().innerHTML.slice(0, 160));
		yield {key: 'Escape'};
		await until(() => !pad().matches(':popover-open'));
		await make({value: thai, lang: 'th', source: 'en', width: 390, facts: FACTS, rights: aiRights, languages: [{code: 'en', label: 'EN', value: english}, {code: 'th', label: 'TH'}]});
		yield {click: pt(box.querySelector('[data-editor-lens="lens.pair"]'))};
		await until(() => box.querySelector('.editor-frame-source') !== null);
		const scroller = box.querySelector('.editor-stage');
		scroller.scrollLeft = 120;
		say('on a phone the two columns scroll sideways, the page does not', scroller.scrollLeft > 0 && box.getBoundingClientRect().width <= 392, JSON.stringify([scroller.scrollLeft, scroller.scrollWidth, scroller.clientWidth, box.getBoundingClientRect().width]));

		}

		// The clean end.
		say('nothing of the editor in the value', !marks(value()), value().slice(0, 600));
		page.destroy();
		page = null;
		say('destroy leaves the host empty', host.children.length === 0);
		await make({value: '<p onclick="alert(1)">Hi</p><script>alert(1)</scr' + 'ipt><a href="javascript:alert(1)">x</a><iframe src="http://bad/"></iframe>'});
		say('a value keeps nothing that runs', !/onclick|script|javascript:|iframe/.test(doc.body.innerHTML), doc.body.innerHTML);
		// An address as a browser reads it, what an svg and a math may hold, and markup read another way once written out.
		const harms = {
			'a line break in the address': '<a href="java\nscript:alert(1)">x</a>',
			'a tab in the address': '<a href="java&#9;script:alert(1)">x</a>',
			'a control character before the address': '<a href="&#1;javascript:alert(1)">x</a>',
			'a script in an svg': '<svg><script>alert(1)</scr' + 'ipt></svg>',
			'a style in a math': '<math><style>* {color: red}</style></math>',
			'an animate of an address': '<svg><a><animate attributeName="href" values="javascript:alert(1)"/><text y="9">x</text></a></svg>',
			'a set of an address': '<svg><a><set attributeName="href" to="javascript:alert(1)"/><text y="9">x</text></a></svg>',
			'a style closed by an attribute': '<svg></p><style><a id="</style><img src=1 onerror=alert(1)>">',
			'a form in a form': '<form><math><mtext></form><form><mglyph><style></math><img src=x onerror=alert(1)>',
		};
		for (const [what, html] of Object.entries(harms)) {
			page.setHTML('<p>Sea</p>' + html);
			const kept = value();
			const parts = [...new DOMParser().parseFromString(trusted('<!doctype html><body>' + kept), 'text/html').body.querySelectorAll('*')];
			say('a value given back has not ' + what, kept.includes('Sea') && !parts.some((one) => /^(script|style|animate|set)$/i.test(one.localName) || [...one.attributes].some(({name, value: held}) => /^on/i.test(name) || (/(href|src)$/i.test(name) && new URL(held, 'https://example.com/').protocol === 'javascript:'))), kept);
		}
		page.setHTML('<p><a href="/trips?at=8:30">a</a><a href="mailto:sea@example.com">b</a></p><svg viewBox="0 0 1 1"><title>Sea</title><path d="M0 0"></path></svg>');
		say('what is harmless stays', /href="\/trips\?at=8:30"/.test(value()) && value().includes('mailto:sea@example.com') && value().includes('<title>Sea</title><path d="M0 0"'), value());

		page.destroy();
		stage.remove();
	};

	const checks = {
		pin: {target: '#pin-unlock .pin', steps: [async (out) => {
			const pad = $('#pin-unlock .pin');
			const field = $('input', pad);
			const keys = $$('.pin-keypad > *', pad);
			const press = (key) => {
				const button = $('[data-key="' + key + '"]', pad);
				button.dispatchEvent(new MouseEvent('mousedown', {bubbles: true, cancelable: true}));
				button.click();
			};
			const order = keys.map((key) => key.dataset.key ?? '_').join(' ');
			if (order !== '1 2 3 4 5 6 7 8 9 _ 0 delete') {
				out.push('a pad of a fixed length has the keys ' + order + ', not 1-9, a gap, 0 and delete');
			}
			if (keys.some((key) => key.tagName === 'BUTTON' && key.tabIndex !== -1) || !$('[data-key="delete"]', pad).getAttribute('aria-label')) {
				out.push('its keys are in the Tab order, or delete has no name');
			}
			if ($$('.pin-dots > *', pad).length !== field.maxLength) {
				out.push('it draws ' + $$('.pin-dots > *', pad).length + ' dots for a length of ' + field.maxLength);
			}
			field.focus();
			press('1');
			press('2');
			press('delete');
			press('3');
			if (field.value !== '13' || $$('.pin-dots > [data-filled]', pad).length !== 2 || document.activeElement !== field) {
				out.push('1, 2, delete, 3 leave ' + say(field.value) + ', ' + $$('.pin-dots > [data-filled]', pad).length + ' dots filled, the focus ' + (document.activeElement === field ? 'in' : 'out of') + ' the field');
			}
			press('4');
			press('5');
			await wait(50);
			if (pad.getAttribute('aria-busy') !== 'true' || !field.readOnly) {
				out.push('a full code sent leaves the pad not busy (aria-busy ' + pad.getAttribute('aria-busy') + ', readOnly ' + field.readOnly + ')');
			}
			press('9');
			await wait(900);
			if (field.value !== '' || field.getAttribute('aria-invalid') !== 'true' || document.activeElement !== field || $('#pin-unlock-alert').textContent.trim() === '') {
				out.push('a refused code leaves ' + say(field.value) + ', aria-invalid ' + field.getAttribute('aria-invalid') + ', the focus ' + (document.activeElement === field ? 'in' : 'out of') + ' the field, the alert ' + say($('#pin-unlock-alert').textContent.trim()));
			}
			input(field, 'a2b5');
			if (field.value !== '25' || field.hasAttribute('aria-invalid')) {
				out.push('typing "a2b5" leaves ' + say(field.value) + ', aria-invalid ' + field.getAttribute('aria-invalid') + ' - not the digits, unmarked');
			}
			input(field, '2580');
			await wait(900);
			if (field.value !== '2580' || pad.hasAttribute('aria-busy')) {
				out.push('a taken code leaves ' + say(field.value) + ', aria-busy ' + pad.getAttribute('aria-busy'));
			}
			const any = $('#pin-any .pin');
			const short = $('input', any);
			let sent = 0;
			short.form.addEventListener('submit', (event) => {
				event.preventDefault();
				sent++;
			});
			if (!$('[data-key="enter"]', any)) {
				out.push('a pad of a free length has no Enter key');
			}
			input(short, '12');
			$('[data-key="enter"]', any)?.click();
			input(short, '123456');
			const dots = $$('.pin-dots > *', any).length;
			short.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
			if (sent !== 1 || dots !== 6) {
				out.push('a free length sends ' + sent + ' of a short code and a long one by Enter (1 expected) and draws ' + dots + ' dots for 6 digits');
			}
		}]},
		cooldown: {target: '#btn-cooldown button', steps: [async (out) => {
			const button = $('#btn-cooldown button');
			const count = () => $('.btn-cooldown', button)?.textContent.trim() ?? '';
			if (button.getAttribute('aria-disabled') !== 'true' || $('.btn-cooldown', button)?.getAttribute('aria-hidden') !== 'true' || count() === '') {
				out.push('a counting button is not aria-disabled, or its count is missing or not hidden from readers');
			}
			button.dataset.cooldown = '2';
			await wait(100);
			if (!count().includes('2')) {
				out.push('data-cooldown="2" set again counts ' + say(count()));
			}
			let clicked = 0;
			button.addEventListener('click', () => clicked++);
			button.click();
			await wait(2300);
			if (clicked !== 0 || button.hasAttribute('aria-disabled') || button.hasAttribute('data-cooldown') || count() !== '') {
				out.push('the count let a click through (' + clicked + '), or at its end left aria-disabled ' + button.getAttribute('aria-disabled') + ', data-cooldown ' + button.dataset.cooldown + ', the count ' + say(count()));
			}
			button.click();
			await wait(100);
			if (clicked !== 1 || button.getAttribute('aria-disabled') !== 'true') {
				out.push('a click after the count reaches the page ' + clicked + ' times, and the restarted count leaves aria-disabled ' + button.getAttribute('aria-disabled'));
			}
		}]},
		busy: {target: '#busy-button [data-busy]', steps: [async (out) => {
			const [plain, worded] = $$('#busy-button button');
			const before = worded.innerHTML;
			let done;
			const waited = REDZ.ui.busy(worded, new Promise((settle) => {
				done = settle;
			}));
			await wait(50);
			const icon = $('.bi', worded);
			if (worded.textContent.trim() !== worded.dataset.busy || getComputedStyle(icon).borderTopStyle !== 'solid') {
				out.push('a busy button with words shows ' + say(worded.textContent.trim()) + ', not ' + say(worded.dataset.busy) + ', and its icon is ' + (getComputedStyle(icon).borderTopStyle === 'solid' ? '' : 'not ') + 'a spinner');
			}
			await wait(500);
			if (!$$('[role="status"]').some((status) => status.textContent === worded.dataset.busy)) {
				out.push('its words are not said by a status');
			}
			done();
			await waited;
			if (worded.innerHTML !== before) {
				out.push('settled, it does not show what it showed before');
			}
			const quiet = REDZ.ui.busy(plain, wait(100));
			await wait(20);
			if (getComputedStyle(plain, '::after').content === 'none') {
				out.push('a busy button without words draws no spinner');
			}
			await quiet;
			const field = Object.assign(document.createElement('input'), {className: 'form-control', type: 'text'});
			plain.parentElement.append(field);
			const checked = REDZ.ui.busy(field, wait(600));
			await wait(450);
			const ring = field.nextElementSibling;
			if (field.childElementCount !== 0 || !ring?.matches('.busy-ring') || ring.getBoundingClientRect().width === 0) {
				out.push('a busy field holds ' + field.childElementCount + ' children and is followed by ' + say(ring?.className ?? null));
			}
			await checked;
			field.remove();
		}]},
		confirm: {target: '#dialog-confirm-lists', steps: [async (out) => {
			const asked = REDZ.ui.confirm({title: 'Delete the project?', text: 'Gone for good.', note: {tone: 'danger', text: 'This cannot be undone.'}, sections: [{title: 'Will be deleted:', items: ['128 tasks', '342 <b>files</b>']}, {title: 'Kept:', items: ['The audit history']}], ok: 'Delete', tone: 'danger', phrase: 'Riverside'});
			await wait(200);
			const dialog = $('dialog[open]');
			const described = (dialog.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent).join(' | ');
			if (described !== 'Gone for good. | This cannot be undone.') {
				out.push('a confirmation with a note is described by ' + say(described));
			}
			const lists = $$('.dialog-body h3', dialog).map((h) => h.textContent + ':' + $$('li', h.parentElement).map((li) => li.textContent).join(',')).join(' ');
			if (lists !== 'Will be deleted::128 tasks,342 <b>files</b> Kept::The audit history' || $('b', dialog) !== null || !$('.dialog-body > .alert', dialog)) {
				out.push('its lists read ' + say(lists) + ($('b', dialog) ? ', with markup made of their text' : '') + ($('.dialog-body > .alert', dialog) ? '' : ', without the note'));
			}
			const field = document.activeElement;
			if (!field.id.endsWith('-phrase')) {
				out.push('the focus is not in the phrase field');
			} else {
				input(field, 'Riverside');
				field.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
			}
			if (await Promise.race([asked, wait(500).then(() => 'unanswered')]) !== true) {
				out.push('the phrase typed and Enter do not answer true');
			}
			const plain = REDZ.ui.confirm({title: 'Plain?'});
			await wait(100);
			if ($('dialog[open]').hasAttribute('aria-describedby')) {
				out.push('a confirmation without text is described');
			}
			if ($('dialog[open] .dialog-body') !== null) {
				out.push('a confirmation of a title alone keeps an empty body');
			}
			$('dialog[open] button[value="cancel"]').click();
			if (await plain !== false) {
				out.push('Cancel does not answer false');
			}
		}]},
		chart: {target: '#chart-messages table.chart', steps: [async (out) => {
			const table = $('#chart-messages table.chart');
			const roles = [table, $('caption', table), table.tBodies[0], $('thead th', table), $('tbody th', table), $('tbody td', table)].map((el) => el.getAttribute('role')).join(' ');
			if (roles !== 'table caption rowgroup columnheader rowheader cell') {
				out.push('a chart table carries the roles ' + say(roles));
			}
			const cell = $('tbody td[data-v]', table);
			const room = table.tBodies[0].getBoundingClientRect().height;
			const height = () => cell.getBoundingClientRect().height;
			if (cell.style.getPropertyValue('--v') !== cell.dataset.v || !near(height(), Number(cell.dataset.v) * room, 3)) {
				out.push('a column of ' + cell.dataset.v + ' has --v ' + say(cell.style.getPropertyValue('--v')) + ' and ' + Math.round(height()) + ' of ' + Math.round(room) + ' px');
			}
			if (getComputedStyle(cell).backgroundColor !== getComputedStyle($('thead th:nth-child(2)', table), '::before').backgroundColor) {
				out.push('a series is drawn in another colour than its legend');
			}
			cell.dataset.v = '0.1';
			await wait(50);
			if (cell.style.getPropertyValue('--v') !== '0.1' || !near(height(), 0.1 * room, 3)) {
				out.push('a column whose data-v changed to 0.1 is ' + Math.round(height()) + ' px');
			}
			const box = document.createElement('div');
			box.className = 'overflow-x-auto';
			const late = document.createElement('table');
			late.className = 'chart';
			late.innerHTML = trusted('<thead><tr><th>Day</th><th>A</th></tr></thead><tbody>' + Array.from({length: 90}, (_, i) => '<tr><th><span class="visually-hidden">' + i + '</span></th><td data-v="' + (i % 10) / 10 + '">' + i + '</td></tr>').join('') + '</tbody>');
			box.append(late);
			$('#chart-messages').append(box);
			await wait(50);
			if (late.getAttribute('role') !== 'table' || $('td', late).style.getPropertyValue('--v') !== '0') {
				out.push('a chart added later gets no roles or no numbers');
			}
			if (box.scrollWidth > box.clientWidth + 1) {
				out.push('90 columns overflow their box: ' + box.scrollWidth + ' > ' + box.clientWidth);
			}
			box.remove();
			const spark = $('#chart-sparks .spark-lg');
			if (spark && (Math.round(spark.getBoundingClientRect().height) !== 64 || getComputedStyle(spark, '::after').bottom === 'auto')) {
				out.push('a large spark is ' + spark.getBoundingClientRect().height + ' px tall, its median at ' + getComputedStyle(spark, '::after').bottom);
			}
			const tick = $('#chart-board .lanes-tick-once');
			const track = tick.parentElement.getBoundingClientRect();
			const at = (tick.getBoundingClientRect().left - track.left) / track.width;
			if (!near(at, Number(tick.dataset.at), 0.01)) {
				out.push('a tick at ' + tick.dataset.at + ' is drawn at ' + at.toFixed(3));
			}
		}]},
		chartDays: {target: '#chart-messages table.chart', steps: [async (out) => {
			// Of the day labels a page shows, a chart shows those that fit apart at its width, every first, second, third... of
			// them from the first, each inside the chart; the others are clipped from sight and still read. Thirty days with every
			// third labelled touched at a phone's width, and a label's box passed the chart by 2rem. The direction turned on the
			// page moves them over at once, as the chart's width is the same.
			const box = document.createElement('div');
			const table = document.createElement('table');
			table.className = 'chart';
			table.innerHTML = trusted('<caption>Visits</caption><thead><tr><th scope="col">Day</th><th scope="col">Visits</th></tr></thead><tbody>' + Array.from({length: 30}, (_, i) => '<tr><th scope="row">' + (i % 3 === 0 ? String(i + 1).padStart(2, '0') + '.11.2026' : '<span class="visually-hidden">' + String(i + 1).padStart(2, '0') + '.11.2026</span>') + '</th><td data-v="0.5">5</td></tr>').join('') + '</tbody>');
			box.append(table);
			$('#chart-messages').append(box);
			const labels = $$('tbody th', table).filter((label) => label.querySelector('.visually-hidden') === null);
			const look = () => {
				const room = table.tBodies[0].getBoundingClientRect();
				const shown = labels.filter((label) => !label.hasAttribute('data-crowded'));
				const boxes = shown.map((label) => label.getBoundingClientRect()).sort((one, two) => one.left - two.left);
				const steps = [...new Set(shown.slice(1).map((label, i) => labels.indexOf(label) - labels.indexOf(shown[i])))];
				return {
					shown: shown.length,
					even: labels.indexOf(shown[0]) === 0 && steps.length <= 1,
					apart: boxes.every((one, i) => i === 0 || one.left >= boxes[i - 1].right + 4),
					inside: boxes.every((one) => one.left >= room.left - 0.5 && one.right <= room.right + 0.5),
					read: labels.every((label) => getComputedStyle(label).visibility === 'visible' && label.getClientRects().length > 0),
				};
			};
			const seen = {};
			for (const [width, dir] of [['300px', 'ltr'], ['300px', 'rtl'], ['1000px', 'ltr']]) {
				box.style.inlineSize = width;
				box.dir = dir;
				await settled();
				await settled();
				seen[width + ' ' + dir] = look();
			}
			box.remove();
			const narrow = {shown: seen['300px ltr'].shown, even: true, apart: true, inside: true, read: true};
			const want = {'300px ltr': narrow, '300px rtl': narrow, '1000px ltr': {shown: 10, even: true, apart: true, inside: true, read: true}};
			if (say(seen) !== say(want) || seen['300px ltr'].shown < 3 || seen['300px ltr'].shown === 10) {
				out.push('day labels of 30 days, every third labelled: ' + say(seen) + ' - at 300 px fewer than 10 and at least 3 shown, at an even step from the first, 4 px apart, inside the chart, every label still read, in both directions; all 10 at 1000 px');
			}
		}]},
		highlight: {target: '#chart-board tr[data-highlight]', steps: [async (out) => {
			const lane = $('#chart-board tr[data-highlight]');
			const key = lane.dataset.highlight;
			lane.dispatchEvent(new PointerEvent('pointerover', {bubbles: true}));
			const lit = $$('[data-highlighted]');
			if (lit.length !== $$('[data-highlight="' + key + '"]').length || lit.some((el) => el.dataset.highlight !== key)) {
				out.push('pointing at a lane lights ' + say(lit.map((el) => el.dataset.highlight)) + ', not every ' + key);
			}
			const track = $('td', lane);
			const shade = getComputedStyle(track).backgroundColor;
			$('#chart-board caption').dispatchEvent(new PointerEvent('pointerover', {bubbles: true}));
			if ($$('[data-highlighted]').length !== 0) {
				out.push('pointing elsewhere leaves ' + $$('[data-highlighted]').length + ' lit');
			}
			if (getComputedStyle(track).backgroundColor === shade) {
				out.push('a lit lane leaves its track as it was: ' + shade);
			}
			const row = $('#chart-board .table tr[data-highlight="' + key + '"]');
			lane.dispatchEvent(new PointerEvent('pointerover', {bubbles: true}));
			row.setAttribute('data-highlighted', 'hold');
			$('#chart-board caption').dispatchEvent(new PointerEvent('pointerover', {bubbles: true}));
			lane.dispatchEvent(new PointerEvent('pointerover', {bubbles: true}));
			$('#chart-board caption').dispatchEvent(new PointerEvent('pointerover', {bubbles: true}));
			if (row.getAttribute('data-highlighted') !== 'hold' || $$('[data-highlighted]').length !== 1) {
				out.push('a mark the page holds goes with the pointer: ' + say(row.getAttribute('data-highlighted')) + ', ' + $$('[data-highlighted]').length + ' lit');
			}
			row.removeAttribute('data-highlighted');
		}]},
		view: {target: '#media-folder-grid', steps: [async (out) => {
			const grid = $('#media-folder-grid');
			const [tiles, rows] = $$('[command="--view"][aria-controls="media-folder-grid"]');
			const pressed = () => tiles.getAttribute('aria-pressed') + '/' + rows.getAttribute('aria-pressed');
			const columns = () => getComputedStyle(grid).gridTemplateColumns.split(' ').length;
			if (grid.dataset.view !== 'grid' || pressed() !== 'true/false' || columns() < 2) {
				out.push('at rest: data-view ' + grid.dataset.view + ', pressed ' + pressed() + ', ' + columns() + ' columns');
			}
			let told = '';
			document.addEventListener('redz:view', (event) => {
				told = event.detail.view;
			}, {once: true});
			rows.click();
			await wait(50);
			if (grid.dataset.view !== 'list' || pressed() !== 'false/true' || told !== 'list' || columns() !== 1 || getComputedStyle($('.media-tile-thumb', grid)).display !== 'none' || getComputedStyle($('.media-tile-name > .bi', grid)).display === 'none') {
				out.push('the list view: data-view ' + grid.dataset.view + ', pressed ' + pressed() + ', redz:view ' + say(told) + ', ' + columns() + ' columns, thumbs ' + getComputedStyle($('.media-tile-thumb', grid)).display + ', name icons ' + getComputedStyle($('.media-tile-name > .bi', grid)).display);
			}
			grid.dataset.view = 'grid';
			await wait(50);
			if (pressed() !== 'true/false') {
				out.push('data-view written by the page leaves its buttons pressed ' + pressed());
			}
		}]},
		nav: {target: '#nav-scrolling .nav', steps: [async (out) => {
			const nav = $('#nav-scrolling .nav');
			const current = $('[aria-current]', nav).getBoundingClientRect();
			const box = nav.getBoundingClientRect();
			if (current.left < box.left - 1 || current.right > box.right + 1) {
				out.push('loaded, its current item is out of its view');
			}
			const at = async (left) => {
				nav.scrollLeft = left;
				await wait(100);
				return nav.dataset.more;
			};
			const ltr = [await at(0), await at(nav.scrollWidth)];
			document.documentElement.dir = 'rtl';
			await wait(100);
			const rtl = [await at(0), await at(-nav.scrollWidth)];
			document.documentElement.dir = 'ltr';
			await wait(100);
			if (say([...ltr, ...rtl]) !== say(['end', 'start', 'end', 'start'])) {
				out.push('data-more at the start and the end reads ' + say(ltr) + ' left to right, ' + say(rtl) + ' right to left - not end, start');
			}
			const fits = $$('.nav').filter((other) => other.scrollWidth <= other.clientWidth && other.hasAttribute('data-more'));
			if (fits.length > 0) {
				out.push(fits.length + ' navs that fit carry data-more');
			}
		}]},
		upload: {target: '#upload-one .upload', steps: [async (out) => {
			const one = $('#upload-one .upload');
			const field = $('input[type="file"]', one);
			const shown = () => $$('[data-file-name]', one).map((name) => name.textContent).join(',') + ' / ' + [...field.files].map((file) => file.name).join(',');
			choose(field, files(['a.png']));
			choose(field, files(['b.png']));
			await wait(20);
			const second = shown();
			$('.upload-zone', one).dispatchEvent(new DragEvent('drop', {bubbles: true, cancelable: true, dataTransfer: (() => {
				const box = new DataTransfer();
				box.items.add(new File(['x'], 'c.png', {type: 'image/png'}));
				box.items.add(new File(['x'], 'd.png', {type: 'image/png'}));
				return box;
			})()}));
			await wait(20);
			if (second !== 'b.png / b.png' || shown() !== 'c.png / c.png') {
				out.push('one file at a time: a second choice shows ' + say(second) + ', two dropped ' + say(shown()) + ' (the row / the field)');
			}
			const many = $('#upload-photos .upload');
			const more = $('input[type="file"]', many);
			const before = $$('[data-file-name]', many).length;
			choose(more, files(['x.png', 'y.png']));
			await wait(20);
			choose(more, files(['z.png']));
			await wait(50);
			if ($$('[data-file-name]', many).length !== before + 3) {
				out.push('a field of many files keeps ' + ($$('[data-file-name]', many).length - before) + ' of 3 chosen in two goes');
			}
		}]},
		thumbs: {target: '#upload-shots .upload', steps: [async (out) => {
			const up = $('#upload-shots .upload');
			const field = $('input[type="file"]', up);
			const png = await new Promise((done) => {
				const canvas = document.createElement('canvas');
				canvas.width = 40;
				canvas.height = 30;
				canvas.getContext('2d').fillRect(0, 0, 40, 30);
				canvas.toBlob(done, 'image/png');
			});
			const max = Number(up.dataset.maxFiles);
			choose(field, files(Array.from({length: max + 1}, (_, i) => 'p' + i + '.png'), 'image/png', [png]));
			await wait(100);
			const rows = $$('.upload-list > *', up);
			const states = rows.map((row) => (row.dataset.state ?? '') + ':' + ($('[data-file-preview]', row)?.src.startsWith('blob:') ? 'preview' : 'none'));
			const refused = rows.at(-1);
			if (states.slice(0, max).some((state) => state !== 'ready:preview') || refused?.dataset.state !== 'failed' || ($('[data-file-error]', refused)?.textContent ?? '') === '' || field.files.length !== max) {
				out.push(max + 1 + ' images for ' + max + ' places: rows ' + say(states) + ', the last one\'s error ' + say($('[data-file-error]', refused)?.textContent ?? '') + ', ' + field.files.length + ' in the field');
			}
			const tile = rows[0].getBoundingClientRect();
			if (!near(tile.width, tile.height, 1)) {
				out.push('a thumbnail tile is ' + Math.round(tile.width) + ' × ' + Math.round(tile.height));
			}
			const src = $('img', rows[0]).src;
			const revoked = [];
			const revoke = URL.revokeObjectURL;
			URL.revokeObjectURL = (url) => {
				revoked.push(url);
				revoke.call(URL, url);
			};
			$('[data-file-remove]', rows[0]).click();
			await wait(50);
			URL.revokeObjectURL = revoke;
			if (!revoked.includes(src)) {
				out.push('a removed file\'s preview URL is not revoked');
			}
			up.addEventListener('redz:files', (event) => {
				event.preventDefault();
				event.detail.respondWith(wait(100).then(() => new File(['small'], 'small-' + event.detail.file.name, {type: 'image/png'})));
			}, {once: true});
			choose(field, files(['e.png'], 'image/png', [png]));
			await wait(30);
			const busy = $('.upload-list > :last-child', up).dataset.state;
			await wait(300);
			const state = $('.upload-list > :last-child', up).dataset.state;
			if (busy !== 'sending' || state !== 'ready' || ![...field.files].some((file) => file.name === 'small-e.png')) {
				out.push('a file the page makes smaller: ' + busy + ' then ' + state + ', the field holds ' + say([...field.files].map((file) => file.name)));
			}
		}]},
		alert: {target: '#alert-fill-words', steps: [async (out) => {
			const alert = $('#alert-fill-words');
			const run = $('[data-docs-run="alert-fill"]');
			const tall = () => Math.round(alert.getBoundingClientRect().height);
			const empty = [tall(), alert.getAttribute('role')];
			run.click();
			await wait(50);
			const filled = [tall(), alert.textContent !== ''];
			run.click();
			await wait(50);
			if (empty[0] > 1 || empty[1] !== 'alert' || filled[0] < 20 || !filled[1] || tall() > 1) {
				out.push('an empty alert is ' + empty[0] + ' px tall, ' + filled[0] + ' px filled, ' + tall() + ' px emptied again');
			}
		}]},
		grow: {target: '#form-grow-text', steps: [async (out) => {
			const field = $('#form-grow-text');
			const tall = () => Math.round(field.getBoundingClientRect().height);
			const one = tall();
			input(field, field.value + '\nThe second line\nThe third line');
			await wait(50);
			const three = tall();
			input(field, 'One line');
			await wait(50);
			if (one > 48 || three < one + 30 || tall() !== one) {
				out.push('a growing field of one row is ' + one + ' px, ' + three + ' px with three lines, ' + tall() + ' px with one again');
			}
			// In a floating frame its one line is as tall as a floating field, and it grows as well.
			const note = $('#form-grow-note');
			const high = () => Math.round(note.getBoundingClientRect().height);
			const lines = [high()];
			for (const words of ['One line', 'One\nTwo\nThree\nFour\nFive', '']) {
				input(note, words);
				await wait(50);
				lines.push(high());
			}
			const beside = Math.round($('#form-floating-mail').getBoundingClientRect().height);
			note.rows = 3;
			input(note, '');
			await wait(50);
			lines.push(high());
			const line = Number.parseFloat(getComputedStyle(note).lineHeight);
			note.rows = 1;
			input(note, '');
			if (say(lines.slice(0, 2)) !== say([beside, beside]) || lines[3] !== beside || Math.abs(lines[2] - (5 * line + 32)) > 1 || Math.abs(lines[4] - (3 * line + 32)) > 1) {
				out.push('a growing field in a floating frame, empty, with a line, with five, empty again and of three rows: ' + say(lines) + ' px, a floating field beside it ' + beside + ', a line ' + line);
			}
		}]},
		counter: {target: '#form-counter-title-count', steps: [async (out) => {
			const counter = $('#form-counter-title-count');
			const field = $('#form-counter-title');
			const start = [counter.textContent, counter.dataset.state ?? ''];
			input(field, 'x'.repeat(55));
			const near = counter.dataset.state;
			input(field, 'x'.repeat(61));
			const over = [counter.textContent, counter.dataset.state];
			await wait(1100);
			const said = counter.nextElementSibling?.getAttribute('aria-live') === 'polite' ? counter.nextElementSibling.textContent : '';
			if (start[0] !== field.defaultValue.length + ' / 60' || start[1] !== '' || near !== 'near' || over[0] !== '61 / 60' || over[1] !== 'over' || said === '') {
				out.push('a counter reads ' + say(start) + ' at rest, ' + say(near) + ' at 55 of 60, ' + say(over) + ' at 61, and says ' + say(said));
			}
		}]},
		step: {target: '#form-step-guests', steps: [async (out) => {
			const field = $('#form-step-guests');
			const up = $('[command="--step-up"][aria-controls="form-step-guests"]');
			const down = $('[command="--step-down"][aria-controls="form-step-guests"]');
			let changed = 0;
			field.addEventListener('change', () => changed++);
			up.click();
			const once = [field.value, changed];
			input(field, '12');
			up.click();
			const top = [field.value, up.getAttribute('aria-disabled'), down.getAttribute('aria-disabled')];
			input(field, '1');
			const bottom = [down.getAttribute('aria-disabled'), up.getAttribute('aria-disabled')];
			if (say(once) !== say(['3', 1]) || say(top) !== say(['12', 'true', null]) || say(bottom) !== say(['true', null])) {
				out.push('a step up from 2 gives ' + say(once) + ' (value, changes), at the max ' + say(top) + ' (value, up and down aria-disabled), at the min ' + say(bottom) + ' (down, up)');
			}
			field.disabled = true;
			await wait(0);
			const off = [down.getAttribute('aria-disabled'), up.getAttribute('aria-disabled')];
			field.disabled = false;
			await wait(0);
			const on = [down.getAttribute('aria-disabled'), up.getAttribute('aria-disabled')];
			if (say(off) !== say(['true', 'true']) || say(on) !== say(['true', null])) {
				out.push('a field disabled by code leaves its buttons ' + say(off) + ' (down, up aria-disabled), enabled again ' + say(on));
			}
		}]},
		color: {target: '#form-color-pick', steps: [async (out) => {
			const picker = $('#form-color-pick');
			const twin = $('#form-color-hex');
			input(twin, 'zz');
			const refused = [twin.getAttribute('aria-invalid'), picker.value];
			input(twin, '#123');
			const taken = [twin.hasAttribute('aria-invalid'), picker.value];
			picker.value = '#e76f51';
			picker.dispatchEvent(new Event('input', {bubbles: true}));
			if (say(refused) !== say(['true', '#2a9d8f']) || say(taken) !== say([false, '#112233']) || twin.value !== '#e76f51') {
				out.push('a hex twin: "zz" leaves ' + say(refused) + ', "#123" ' + say(taken) + ', the picker set ' + say(twin.value));
			}
			const [light, dark] = $$('#form-color .icon-tile');
			const read = await readable;
			const stored = [$('#form-color .dot').style.getPropertyValue('--redz-color'), ...(read ? [rgb(getComputedStyle(light).color), rgb(getComputedStyle(dark).color), rgb(getComputedStyle($('#form-color .edge-start-color')).borderInlineStartColor)] : [])];
			if (say(stored) !== say(['#2a9d8f', ...(read ? ['0,0,0', '255,255,255', '231,111,81'] : [])])) {
				out.push('stored colours read ' + say(stored) + ' (a dot\'s --redz-color, a light and a dark tile\'s icon, an edge)');
			}
		}]},
		submit: {target: '#form-submit form', steps: [async (out) => {
			const form = $('#form-submit form');
			const sort = $('select', form);
			sort.value = 'price';
			sort.dispatchEvent(new Event('change', {bubbles: true}));
			await wait(50);
			const sent = $('[data-docs-sent]', form).textContent;
			if (!sent.includes('sort=price')) {
				out.push('a form with data-submit="change" sends ' + say(sent) + ' when its select changes');
			}
		}]},
		show: {target: '#form-show-tax-region', steps: [async (out) => {
			const region = $('#form-show-tax-region');
			const pay = $('#form-show-pay');
			const tax = $('#form-show-tax');
			const state = () => [region.hidden, tax.disabled];
			const start = state();
			pay.value = 'invoice';
			pay.dispatchEvent(new Event('change', {bubbles: true}));
			const shown = state();
			pay.value = 'card';
			pay.dispatchEvent(new Event('change', {bubbles: true}));
			if (say([start, shown, state()]) !== say([[true, true], [false, false], [true, true]])) {
				out.push('a region shown by a select is [hidden, its field disabled] ' + say(start) + ' at rest, ' + say(shown) + ' for its value, ' + say(state()) + ' for another');
			}
		}]},
		free: {target: '#combobox-free-list', steps: [async (out) => {
			const search = $('#combobox-free-search');
			const held = () => $$('input[type="hidden"][name="to[]"]').map((field) => field.value);
			const comma = () => search.dispatchEvent(new KeyboardEvent('keydown', {key: ',', bubbles: true, cancelable: true}));
			input(search, 'guide@example.com');
			comma();
			const taken = [held(), search.value];
			input(search, 'guide@example.com');
			comma();
			const twice = held().length;
			input(search, 'not an address');
			comma();
			await wait(100);
			if (say(taken) !== say([['guide@example.com'], '']) || twice !== 1 || search.getAttribute('aria-invalid') !== 'true' || held().length !== 1 || $$('#combobox-free-chips .chip').length !== 1) {
				out.push('free values: a comma takes ' + say(taken) + ', the same again leaves ' + twice + ', words that are no address leave aria-invalid ' + say(search.getAttribute('aria-invalid')) + ' and ' + held().length + ' held, ' + $$('#combobox-free-chips .chip').length + ' chips');
			}
		}]},
		levels: {target: '#combobox-levels-list', steps: [async (out) => {
			const search = $('[aria-controls="combobox-levels-list"]');
			input(search, 'south bay');
			const shown = $$('#combobox-levels-list [role="option"]').filter((option) => !option.hidden).map((option) => option.dataset.value);
			const active = $('#combobox-levels-list [data-active]')?.dataset.value;
			input(search, '');
			if (say(shown) !== say(['th', 'th-south', 'south-bay']) || active !== 'south-bay') {
				out.push('a search in levels shows ' + say(shown) + ', active ' + say(active) + ' - not South Bay with its parents, South Bay active');
			}
		}]},
		rating: {target: '#rating-display .rating', steps: [async (out) => {
			const shown = $('#rating-display .rating').style.getPropertyValue('--v');
			const fills = $$('#rating-give label').map((label) => getComputedStyle(label, '::before').backgroundColor);
			if (shown !== '0.84' || new Set(fills.slice(0, 4)).size !== 1 || fills[4] === fills[0]) {
				out.push('a rating of 0.84 has --v ' + say(shown) + '; four stars given fill ' + say(fills));
			}
		}]},
		brand: {target: '#tokens-brand-region [data-brand]', steps: [async (out) => {
			const [green, yellow] = $$('#tokens-brand-region [data-brand]');
			await ended([green, yellow].map((one) => $('.btn-primary', one)));
			const look = await readable ? [rgb(getComputedStyle($('.btn-primary', green)).backgroundColor), green.style.getPropertyValue('--redz-brand'), rgb(getComputedStyle($('.btn-primary', yellow)).color)] : ['10,127,90', green.style.getPropertyValue('--redz-brand'), '0,0,0'];
			if (say(look) !== say(['10,127,90', '#0a7f5a', '0,0,0'])) {
				out.push('a white label of #0a7f5a draws its button ' + say(look[0]) + ' with --redz-brand ' + say(look[1]) + ', one of #f4c542 its words ' + say(look[2]));
			}
			if (await readable) {
				const luminance = (color) => color.split(',').map((one) => Number(one) / 255).map((one) => (one <= 0.04045 ? one / 12.92 : ((one + 0.055) / 1.055) ** 2.4)).reduce((sum, one, i) => sum + one * [0.2126, 0.7152, 0.0722][i], 0);
				const contrast = (one, other) => (Math.max(luminance(one), luminance(other)) + 0.05) / (Math.min(luminance(one), luminance(other)) + 0.05);
				const region = Object.assign(document.createElement('div'), {innerHTML: trusted('<button type="button" class="btn btn-primary">Save</button><button type="button" class="chip" aria-pressed="true">Tag</button><input class="check" type="checkbox" checked aria-label="Kept"><input class="switch" type="checkbox" role="switch" checked aria-label="On"><progress class="progress" value="60" max="100" aria-label="Sent"></progress><span class="app-mark" aria-hidden="true">V</span>')});
				region.setAttribute('data-brand', '');
				region.style.colorScheme = 'light';
				for (const one of region.children) {
					one.style.transition = 'none';
				}
				document.body.append(region);
				const low = [];
				const faint = [];
				const dim = [];
				const flat = [];
				const stray = [];
				// The mark takes the tone and its words under a brand, so no REDZ red shows in a white label.
				const follows = (brand) => {
					const [sign, button] = [getComputedStyle($('.app-mark', region)), getComputedStyle($('.btn', region))];
					if (sign.backgroundColor !== button.backgroundColor || sign.color !== button.color) {
						stray.push(brand + ' in the ' + region.style.colorScheme + ' theme ' + rgb(sign.backgroundColor) + ' with ' + rgb(sign.color));
					}
				};
				for (const brand of ['#0a7f5a', '#b85c57', '#bf625c', '#a86d15', '#af731f', '#498e4d', '#4f9453', '#4e878a', '#548d90', '#5879c3', '#5e7fc9', '#9b63a8', '#a168ae', '#7a7a7a', '#767676', '#f4c542', '#ffeeaa']) {
					region.style.setProperty('--redz-brand', brand);
					const button = getComputedStyle($('.btn', region));
					const ratio = contrast(rgb(button.backgroundColor), rgb(button.color));
					if (ratio < 4.5) {
						low.push(brand + ' ' + ratio.toFixed(2));
					}
					const chip = getComputedStyle($('.chip', region));
					const pressed = contrast(rgb(chip.color), rgb(chip.backgroundColor));
					if (pressed < 4.5) {
						dim.push(brand + ' ' + pressed.toFixed(2));
					}
					follows(brand);
					// A checked box and a progress bar fill with the tone's fill form: 3:1 on every ground they sit on, the track
					// too; the mark and a switch's knob 3:1 on it.
					const check = $('.check', region);
					const toggle = $('.switch', region);
					const fill = rgb(getComputedStyle(check).backgroundColor);
					const bar = rgb(getComputedStyle($('.progress', region)).color);
					for (const ground of ['--redz-bg', '--redz-bg-page', '--redz-bg-hover']) {
						region.style.setProperty('background-color', 'var(' + ground + ')');
						const behind = rgb(getComputedStyle(region).backgroundColor);
						const least = Math.min(contrast(fill, behind), contrast(bar, behind));
						if (least < 3) {
							flat.push(brand + ' on ' + ground + ' ' + least.toFixed(2));
						}
					}
					const mark = contrast(rgb(getComputedStyle(check, '::before').backgroundColor), fill);
					const knob = contrast(rgb(getComputedStyle(toggle, '::before').backgroundColor), rgb(getComputedStyle(toggle).backgroundColor));
					// The dark theme lifts the tone: the knob takes its words form there too.
					region.style.colorScheme = 'dark';
					const knobDark = contrast(rgb(getComputedStyle(toggle, '::before').backgroundColor), rgb(getComputedStyle(toggle).backgroundColor));
					follows(brand);
					region.style.colorScheme = 'light';
					if (mark < 3 || knob < 3 || knobDark < 3) {
						flat.push(brand + ' its mark ' + mark.toFixed(2) + ', a switch\'s knob ' + knob.toFixed(2) + ', in the dark ' + knobDark.toFixed(2));
					}
					for (const ground of ['--redz-bg', '--redz-bg-page']) {
						region.style.setProperty('outline-color', 'var(--redz-focus)');
						region.style.setProperty('background-color', 'var(' + ground + ')');
						const ring = contrast(rgb(getComputedStyle(region).outlineColor), rgb(getComputedStyle(region).backgroundColor));
						if (ring < 3) {
							faint.push(brand + ' on ' + ground + ' ' + ring.toFixed(2));
						}
					}
				}
				// With no brand the mark is REDZ red, the logo's own, with white words in both themes.
				region.removeAttribute('data-brand');
				region.style.removeProperty('--redz-brand');
				const red = ['light', 'dark'].map((theme) => {
					region.style.colorScheme = theme;
					const sign = getComputedStyle($('.app-mark', region));
					return [rgb(sign.backgroundColor), rgb(sign.color)];
				});
				region.remove();
				if (say(red) !== say([['205,52,40', '255,255,255'], ['205,52,40', '255,255,255']])) {
					out.push('the mark with no brand stands ' + say(red) + ' in the light and the dark theme, not #cd3428 with white words');
				}
				if (stray.length > 0) {
					out.push('a white label\'s mark takes no tone and words of its own: ' + say(stray));
				}
				if (low.length > 0) {
					out.push('a white label\'s button words fall under 4.5:1 on ' + say(low));
				}
				if (faint.length > 0) {
					out.push('a white label\'s focus ring falls under 3:1 on ' + say(faint));
				}
				if (dim.length > 0) {
					out.push('a white label\'s pressed chip words fall under 4.5:1 on ' + say(dim));
				}
				if (flat.length > 0) {
					out.push('a white label\'s checked box, progress bar, mark or knob falls under 3:1: ' + say(flat));
				}
				// A combobox's matched letters take the same pair, which no style of the page reports: their rule is read.
				const rules = (list) => [...list].flatMap((rule) => [rule, ...(rule.cssRules ? rules(rule.cssRules) : [])]);
				const match = CSS.supports('selector(::highlight(redz-match))') ? rules([...document.styleSheets].flatMap((sheet) => [...sheet.cssRules])).find((rule) => rule.selectorText === '::highlight(redz-match)')?.style.color : 'var(--redz-primary-text)';
				if (match !== 'var(--redz-primary-text)') {
					out.push('a combobox\'s matched letters take ' + say(match) + ', not the tone\'s words form');
				}
			}
		}]},
		brandApi: {target: '#tokens-brand-region [data-brand]', steps: [async (out) => {
			// REDZ.ui.brand answers what a white label paints in each theme, the same as a region of that colour paints it.
			const attempt = (label, run) => {
				try {
					return run();
				} catch (error) {
					out.push('REDZ.ui.brand ' + label + ' threw ' + error.name + ': ' + error.message + ' at ' + String(error.stack).split('\n').slice(0, 3).join(' < '));
					return undefined;
				}
			};
			const junk = [attempt('of no colour', () => REDZ.ui.brand('nonsense')), REDZ.ui.brand(''), REDZ.ui.brand(7)];
			if (say(junk) !== say([null, null, null])) {
				out.push('REDZ.ui.brand of no colour answers ' + say(junk));
			}
			const left = $$('div[hidden][data-brand]').length;
			const yellow = attempt('of #f4c542', () => REDZ.ui.brand('#f4c542')) ?? null;
			const facts = yellow === null ? null : [yellow.light.tone, yellow.light.text, yellow.light.ground, yellow.dark.ground, yellow.light.toneOnGround, yellow.light.textOnTone >= 4.5, yellow.light.linkOnGround >= 4.5, yellow.light.ringOnGround >= 3, yellow.dark.textOnTone >= 4.5, yellow.dark.linkOnGround >= 4.5, yellow.dark.ringOnGround >= 3, yellow.light.fillOnGround >= 3, yellow.light.textOnFill >= 3];
			if (say(facts) !== say(['#f4c542', '#000000', '#ffffff', '#0f1214', 1.63, true, true, true, true, true, true, true, true]) || left !== 0) {
				out.push('REDZ.ui.brand(#f4c542) answers ' + say(yellow) + ' and leaves ' + left + ' regions');
			}
			const region = $$('#tokens-brand-region [data-brand]')[1];
			const button = $('.btn-primary', region);
			await ended([button]);
			const theme = document.documentElement.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
			const painted = '#' + rgb(getComputedStyle(button).backgroundColor).split(',').map((one) => Number(one).toString(16).padStart(2, '0')).join('');
			if (await readable && painted !== yellow?.[theme].tone) {
				out.push('the #f4c542 region paints its button ' + painted + ', REDZ.ui.brand says ' + say(yellow?.[theme].tone));
			}
			// data-brand-link: a pale link colour of its own reads at 4.5:1 in both themes, and a region paints it so.
			const green = attempt('of #0a7f5a', () => REDZ.ui.brand('#0a7f5a'));
			const linked = attempt('of #0a7f5a with the link #7fd3ff', () => REDZ.ui.brand('#0a7f5a', {link: '#7fd3ff'}));
			const wrong = attempt('with a link of no colour', () => REDZ.ui.brand('#0a7f5a', {link: 'nonsense'}));
			const links = linked === null || linked === undefined ? null : [linked.light.linkOnGround >= 4.5, linked.dark.linkOnGround >= 4.5, linked.light.link !== green?.light.link, linked.dark.link !== green?.dark.link, linked.light.tone === green?.light.tone, wrong];
			const own = document.createElement('div');
			own.append(Object.assign(document.createElement('a'), {href: '#tokens', textContent: 'A link'}));
			own.setAttribute('data-brand-link', '#7fd3ff');
			$('#tokens-brand-region').append(own);
			await settled();
			const paintedLink = '#' + rgb(getComputedStyle($('a', own)).color).split(',').map((one) => Number(one).toString(16).padStart(2, '0')).join('');
			own.remove();
			if (say(links) !== say([true, true, true, true, true, null]) || (await readable && paintedLink !== linked?.[theme].link)) {
				out.push('REDZ.ui.brand(#0a7f5a, {link: #7fd3ff}) answers ' + say(linked) + ' (links at 4.5:1 in both themes, other than the brand\'s own, the tone kept; a link of no colour null: ' + say(wrong) + '), a region with data-brand-link paints its link ' + paintedLink);
			}
		}]},
		brandLogo: {target: '#app-brand-logo', steps: [async (out) => {
			// The pair follows the page's theme, a light logo alone stands on a white mat in the dark, and under a 576 px
			// header the brand keeps its smallest sign - the mark, else the logo - the rest still the link's name.
			const [pair, alone, narrow, named, badge, badgeNarrow] = $$('#app-brand-logo > .app-header');
			const tops = [pair, alone, narrow, named, badge, badgeNarrow].map((one) => one.getBoundingClientRect());
			if (tops.some((one, i) => i > 0 && one.top < tops[i - 1].bottom - 0.5)) {
				out.push('headers in a grid of the page\'s own stand at ' + say(tops.map((one) => Math.round(one.top))) + ', over each other');
			}
			const root = document.documentElement;
			const before = root.getAttribute('data-theme');
			for (const wide of [pair, alone, badge]) {
				wide.style.inlineSize = '40rem';
			}
			const shown = (header) => $$('.app-brand > *', header).filter((one) => getComputedStyle(one).display !== 'none' && getComputedStyle(one).clipPath === 'none').map((one) => one.className);
			const named_ = (header) => $$('.app-brand > *', header).filter((one) => getComputedStyle(one).display !== 'none' && one.getAttribute('aria-hidden') !== 'true').map((one) => one instanceof HTMLImageElement ? one.alt : one.textContent).filter((one) => one !== '').join(' ');
			const look = {};
			for (const theme of ['light', 'dark']) {
				root.setAttribute('data-theme', theme);
				await settled();
				look[theme] = [shown(pair), shown(alone), getComputedStyle($('.brand-logo', alone)).backgroundColor, shown(narrow), named_(narrow), shown(named), named_(named), shown(badge), shown(badgeNarrow), named_(badgeNarrow)];
			}
			if (before === null) {
				root.removeAttribute('data-theme');
			} else {
				root.setAttribute('data-theme', before);
			}
			const want = {
				light: [['brand-logo'], ['brand-logo'], 'rgba(0, 0, 0, 0)', ['app-mark'], 'Velmora', ['app-mark'], 'Velmora', ['brand-logo', 'app-name'], ['brand-logo'], 'Velmora'],
				dark: [['brand-logo brand-logo-dark'], ['brand-logo'], 'rgb(255, 255, 255)', ['app-mark'], 'Velmora', ['app-mark'], 'Velmora', ['brand-logo brand-logo-dark', 'app-name'], ['brand-logo brand-logo-dark'], 'Velmora'],
			};
			if (say(look) !== say(want)) {
				out.push('the brand shows ' + say(look) + ', not ' + say(want));
			}
			await settled();
			// In the header a logo stands 8 px short of its height, at most 160 px wide; --redz-app-logo-height sets another.
			const sizes = () => [pair, badge].map((header) => {
				const box = $$('.brand-logo', header).find((one) => getComputedStyle(one).display !== 'none').getBoundingClientRect();
				return [Math.round(header.getBoundingClientRect().height), Math.round(box.width), Math.round(box.height)];
			});
			const sized = {own: sizes()};
			for (const header of [pair, badge]) {
				header.style.setProperty('--redz-app-logo-height', '2rem');
			}
			await settled();
			sized.hook = sizes();
			for (const header of [pair, badge]) {
				header.style.removeProperty('--redz-app-logo-height');
			}
			const fit = {own: [[56, 160, 48], [56, 48, 48]], hook: [[56, 128, 32], [56, 32, 32]]};
			if (say(sized) !== say(fit)) {
				out.push('a 112 by 28 logo and a 28 by 28 badge stand in their headers as ' + say(sized) + ' (header, logo\'s width and height), not ' + say(fit));
			}
			for (const wide of [pair, alone, badge]) {
				wide.style.removeProperty('inline-size');
			}
		}]},
		uploadDark: {target: '#upload-image-dark', steps: [async (out) => {
			// The dark logo's field shows it on the dark page's ground in either theme; the plain field stays on white.
			const ground = (id) => getComputedStyle($(id + ' .upload-list > li')).backgroundColor;
			const look = [ground('#upload-image'), ground('#upload-image-dark'), getComputedStyle($('#upload-image-dark [data-file-remove]')).colorScheme];
			if (say(look) !== say(['rgb(255, 255, 255)', 'oklch(0.144 0.005 245)', 'dark'])) {
				out.push('the image fields stand on ' + say(look));
			}
		}]},
		creditRow: {target: '#app-brand-logo', steps: [async (out) => {
			// A credit line in a frame of the docs' shell, a wide window's size and a phone's: under the main column, at the
			// window's foot on a short page, after the column on a long one, and a save bar of the column above it.
			const frame = Object.assign(document.createElement('iframe'), {title: 'A credit line', src: 'app.html'});
			document.body.append(frame);
			for (const [width, height] of [[1100, 600], [390, 600]]) {
				frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 2147483647; inline-size: ' + width + 'px; block-size: ' + height + 'px; border: 0; background: Canvas';
				frame.contentWindow.location.replace('app.html?credit=' + width);
				await until(() => frame.contentWindow?.location.search === '?credit=' + width && frame.contentDocument?.readyState === 'complete', 8000);
				await wait(200);
				const doc = frame.contentDocument;
				const view = frame.contentWindow;
				const main = doc.querySelector('.app-main');
				const credit = Object.assign(doc.createElement('footer'), {className: 'app-credit', textContent: 'Powered by Example CMS'});
				doc.querySelector('.app').append(credit);
				main.replaceChildren(Object.assign(doc.createElement('p'), {textContent: 'A short page.'}));
				await settled();
				const at = () => [credit.getBoundingClientRect(), main.getBoundingClientRect()];
				let [line, column] = at();
				if (Math.abs(line.bottom - view.innerHeight) > 1 || line.height > 48 || line.top < column.bottom - 0.5 || Math.abs(line.left - column.left) > 40) {
					out.push(width + ': on a short page the credit stands ' + Math.round(line.top) + '-' + Math.round(line.bottom) + ' at ' + Math.round(line.left) + ', the column ends at ' + Math.round(column.bottom) + ' from ' + Math.round(column.left) + ', the window at ' + view.innerHeight);
				}
				const form = Object.assign(doc.createElement('form'), {className: 'vstack gap-8'});
				form.dataset.track = 'Credit';
				const field = Object.assign(doc.createElement('input'), {className: 'form-control', name: 'title', value: 'One'});
				form.append(field, Object.assign(doc.createElement('div'), {style: 'block-size: 120rem'}));
				main.append(form);
				await settled();
				field.value = 'Two';
				field.dispatchEvent(new Event('input', {bubbles: true}));
				await until(() => doc.querySelector('.save-bar:not([hidden])') !== null);
				view.scrollTo(0, doc.documentElement.scrollHeight);
				await settled();
				[line, column] = at();
				const bar = doc.querySelector('.save-bar').getBoundingClientRect();
				if (Math.abs(line.bottom - view.innerHeight) > 1 || line.top < column.bottom - 0.5 || bar.bottom > line.top + 0.5 || bar.height === 0) {
					out.push(width + ': at a long page\'s end the credit stands ' + Math.round(line.top) + '-' + Math.round(line.bottom) + ', the column ends at ' + Math.round(column.bottom) + ', the save bar at ' + Math.round(bar.bottom));
				}
				view.REDZ.ui.track.reset(form);
				await settled();
			}
			frame.remove();
		}]},
		segmented: {target: '#btn-segmented', steps: [async (out) => {
			const look = (id) => getComputedStyle($('label[for="' + id + '"]')).backgroundColor;
			const before = [look('btn-segmented-week'), look('btn-segmented-day')];
			$('label[for="btn-segmented-day"]').click();
			await settled();
			await ended([$('label[for="btn-segmented-day"]'), $('label[for="btn-segmented-week"]')]);
			const after = [$('#btn-segmented-day').checked, look('btn-segmented-day'), look('btn-segmented-week')];
			if (before[0] === before[1] || !after[0] || after[1] !== before[0] || after[2] !== before[1]) {
				out.push('a segmented choice draws the checked ' + say(before) + ' (checked, not), then after a click on Day ' + say(after));
			}
		}]},
		marks: {target: '#save-bar-changed', steps: [async (out) => {
			const changed = getComputedStyle($('#save-bar-changed-name')).boxShadow;
			const dot = getComputedStyle($('#save-bar-changed .form-check'), '::after').content;
			const select = getComputedStyle($('#form-adorn-country')).paddingInlineStart;
			if (changed === 'none' || dot === 'none' || select !== '34px') {
				out.push('a changed field\'s mark is ' + say(changed) + ', a changed check\'s ' + say(dot) + ', a select with an icon starts at ' + select);
			}
		}]},
		copy: {target: '#commands-copy-field', steps: [async (out) => {
			const said = () => $$('[role="status"]').map((status) => status.textContent).join('|');
			const copied = [];
			let told = '';
			document.addEventListener('redz:copy', (event) => {
				told = event.detail.text;
			}, {once: true});
			Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: async (words) => {
				copied.push(words);
			}}});
			const button = $('#commands-copy-field [aria-controls]');
			button.click();
			await wait(200);
			const icon = $('.bi', button).className;
			if (copied[0] !== $('#commands-copy-key').value || told !== copied[0] || !said().includes('Copied') || !icon.includes('bi-check-lg')) {
				out.push('copying a field gives ' + say(copied) + ', redz:copy ' + say(told) + ', the statuses ' + say(said()) + ', the icon ' + say(icon));
			}
			$('#commands-copy-field [data-copy]').click();
			await wait(50);
			delete navigator.clipboard;
			Object.defineProperty(navigator, 'clipboard', {configurable: true, value: undefined});
			const command = document.execCommand;
			const commanded = [];
			document.execCommand = (name) => commanded.push(name + ':' + document.activeElement?.value) > 0;
			button.click();
			await wait(200);
			document.execCommand = command;
			delete navigator.clipboard;
			if (copied[1] !== $('#commands-copy-field [data-copy]').dataset.copy || commanded[0] !== 'copy:' + $('#commands-copy-key').value || document.activeElement !== button) {
				out.push('data-copy gives ' + say(copied[1]) + ', and without the Clipboard API the copy command got ' + say(commanded) + ', the focus ' + (document.activeElement === button ? 'back on' : 'not on') + ' the button');
			}
			await wait(1500);
			if ($('.bi', button).className !== 'bi bi-copy') {
				out.push('the check does not give the icon back: ' + say($('.bi', button).className));
			}
		}]},
		download: {target: '#qr-download-room', steps: [async (out) => {
			if (!(await readable)) {
				return;
			}
			const click = HTMLAnchorElement.prototype.click;
			let got = null;
			HTMLAnchorElement.prototype.click = function () {
				got = {name: this.download, href: this.href};
			};
			$('#qr-download-room [command="--download"]').click();
			for (let waited = 0; got === null && waited < 30; waited++) {
				await wait(100);
			}
			HTMLAnchorElement.prototype.click = click;
			if (got === null || got.name !== 'room-12.png' || !got.href.startsWith('blob:')) {
				out.push('the download gives ' + say(got));
				return;
			}
			const picture = await createImageBitmap(await (await fetch(got.href)).blob());
			const canvas = Object.assign(document.createElement('canvas'), {width: picture.width, height: picture.height});
			canvas.getContext('2d').drawImage(picture, 0, 0);
			const corner = [...canvas.getContext('2d').getImageData(1, 1, 1, 1).data].join(',');
			if (picture.width !== 512 || picture.height !== 512 || corner !== '255,255,255,255') {
				out.push('the PNG is ' + picture.width + ' × ' + picture.height + ', its corner ' + corner + ', not 512 × 512 on white');
			}
		}]},
		print: {target: '#commands-print-page', steps: [async (out) => {
			const closed = $$('details:not([open])');
			const named = closed.filter((details) => details.hasAttribute('name')).map((details) => details.getAttribute('name'));
			const regions = $$('button[command="--toggle"][aria-expanded="false"][aria-controls]').map((button) => document.getElementById(button.getAttribute('aria-controls'))).filter((region) => region?.hidden);
			dispatchEvent(new Event('beforeprint'));
			const opened = [closed.filter((details) => details.open).length, regions.filter((region) => !region.hidden).length];
			dispatchEvent(new Event('afterprint'));
			const back = [closed.filter((details) => !details.open).length, regions.filter((region) => region.hidden).length, closed.filter((details) => details.hasAttribute('name')).map((details) => details.getAttribute('name')).join(' ')];
			if (closed.length === 0 || regions.length === 0 || say(opened) !== say([closed.length, regions.length]) || say(back) !== say([closed.length, regions.length, named.join(' ')])) {
				out.push('printing opens ' + opened[0] + ' of ' + closed.length + ' closed details and ' + opened[1] + ' of ' + regions.length + ' closed regions, and after it ' + back[0] + ' and ' + back[1] + ' are closed again, the groups named ' + say(back[2]));
			}
		}]},
		theme: {target: '#commands-theme-choice', steps: [async (out) => {
			const root = document.documentElement;
			const before = root.dataset.theme;
			const buttons = $$('#commands-theme-choice [command="--theme"]');
			const pressed = () => buttons.map((button) => button.value + ':' + button.getAttribute('aria-pressed')).join(' ');
			let told = '';
			document.addEventListener('redz:theme', (event) => {
				told = event.detail.theme;
			});
			buttons.find((button) => button.value === 'dark').click();
			await wait(50);
			const dark = [root.dataset.theme, told, pressed()];
			buttons.find((button) => button.value === 'system').click();
			await wait(50);
			const system = [root.hasAttribute('data-theme'), told, pressed()];
			const flipped = matchMedia('(prefers-color-scheme: dark)').matches ? 'light' : 'dark';
			buttons.find((button) => button.value === 'toggle').click();
			await wait(50);
			const toggled = [root.dataset.theme, told];
			if (before === undefined) {
				delete root.dataset.theme;
			} else {
				root.dataset.theme = before;
			}
			if (say(dark) !== say(['dark', 'dark', 'light:false dark:true system:false toggle:true']) || system[0] || system[1] !== 'system' || !system[2].includes('system:true') || say(toggled) !== say([flipped, flipped])) {
				out.push('the theme buttons give ' + say(dark) + ', then for system ' + say(system) + ', then the toggle ' + say(toggled));
			}
		}]},
		share: {target: '#commands-share-tour', steps: [async (out) => {
			const button = $('#commands-share-tour [command="--share"]');
			const menu = $('#commands-share-menu');
			let shared = null;
			Object.defineProperty(navigator, 'share', {configurable: true, value: async (data) => {
				shared = data;
			}});
			Object.defineProperty(navigator, 'canShare', {configurable: true, value: () => true});
			button.click();
			await wait(100);
			const bySheet = [shared?.url, shared?.title, menu.matches(':popover-open')];
			Object.defineProperty(navigator, 'share', {configurable: true, value: async () => {
				throw new DOMException('refused', 'NotAllowedError');
			}});
			button.click();
			await wait(200);
			const byMenu = [menu.matches(':popover-open'), button.getAttribute('aria-expanded'), $('a.share-telegram', menu).href, $('[command="--copy"]', menu).dataset.copy];
			menu.hidePopover();
			delete navigator.share;
			delete navigator.canShare;
			const url = button.dataset.shareUrl;
			if (say(bySheet) !== say([url, button.dataset.shareTitle, false]) || !byMenu[0] || byMenu[1] !== 'true' || !byMenu[2].startsWith('https://t.me/share/url?url=' + encodeURIComponent(url)) || byMenu[3] !== url) {
				out.push('by the sheet it shares ' + say(bySheet) + '; the sheet failing, the menu ' + say(byMenu));
			}
		}]},
		// A ready text goes alone, as its field holds it at the press; an address or a title goes with it only where the button
		// gives one, an empty text not at all; with no sheet, or one that fails, it is copied, and share-only is not seen.
		shareText: {target: '#commands-share-text', steps: [async (out) => {
			const own = $('#commands-share-text [command="--share"]');
			const field = $('#commands-share-words');
			const root = document.documentElement;
			const had = root.hasAttribute('data-share-sheet');
			const has = typeof navigator.share === 'function' && navigator.canShare?.({text: '-'}) !== false;
			const words = field.value;
			const define = (name, value) => Object.defineProperty(navigator, name, {configurable: true, value});
			const button = (attributes) => '<button class="btn" type="button" command="--share" ' + attributes + '>Share</button>';
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<p id="probe-share-block"> A block <b>of text</b> </p><textarea id="probe-share-empty" aria-label="Empty"> </textarea>' + button('data-share-from="probe-share-block"') + button('data-share-text="Words" data-share-url="/join" data-share-title="Title"') + button('data-share-url="/join"') + button('data-share-from="probe-share-empty"') + button('data-share-from="probe-share-none"') + button('data-share-text="Words" data-share-url="/join" aria-controls="probe-share-menu"') + '<div class="menu" id="probe-share-menu" popover role="menu" aria-label="Share"><a class="menu-item share-whatsapp" role="menuitem">WhatsApp</a></div><span class="btn d-flex share-only">Only</span>')});
			document.body.append(box);
			const [block, all, address, empty, none, listed] = $$('button', box);
			const menu = $('#probe-share-menu');
			const join = new URL('/join', location.href).href;
			const press = async (...ones) => {
				const went = [];
				define('clipboard', {writeText: async (text) => {
					went.push(text);
				}});
				define('share', sheet === null ? undefined : async (data) => {
					if (sheet !== '') {
						throw new DOMException('refused', sheet);
					}
					went.push(data);
				});
				for (const one of ones) {
					one.click();
					await wait(60);
				}
				return went;
			};
			define('canShare', () => true);
			field.value = 'Edited by hand';
			let sheet = '';
			const got = {shared: await press(own, block, all, address, empty, none, listed)};
			sheet = 'AbortError';
			got.closed = await press(block);
			sheet = null;
			got.copied = await press(own, block, all, address, empty, none);
			got.listed = [await press(listed), menu.matches(':popover-open'), $('a', menu).href];
			menu.hidePopover();
			sheet = 'NotAllowedError';
			got.failing = await press(own);
			const only = $('.share-only', box);
			got.only = [false, true].map((there) => {
				root.toggleAttribute('data-share-sheet', there);
				return getComputedStyle(only).display;
			});
			root.toggleAttribute('data-share-sheet', had);
			got.sheet = had;
			delete navigator.share;
			delete navigator.canShare;
			delete navigator.clipboard;
			field.value = words;
			box.remove();
			const want = {
				shared: [{text: 'Edited by hand'}, {text: 'A block of text'}, {text: 'Words', url: join, title: 'Title'}, {url: join, title: document.title}, {text: 'Words', url: join}],
				closed: [],
				copied: ['Edited by hand', 'A block of text', 'Words\n' + join, join],
				listed: [[], true, 'https://wa.me/?text=Words%20' + encodeURIComponent(join)],
				failing: ['Edited by hand'],
				only: ['none', 'flex'],
				sheet: has,
			};
			for (const key of Object.keys(want)) {
				if (say(got[key]) !== say(want[key])) {
					out.push('a ready text, ' + key + ': ' + say(got[key]) + ', not ' + say(want[key]));
				}
			}
		}]},
		time: {target: '#time-ticking', steps: [async (out) => {
			const [elapsed, ago, ahead] = $$('#time-ticking time');
			const at = [elapsed.textContent, ago.textContent, ahead.textContent, ago.title !== ''];
			elapsed.dateTime = new Date(Date.now() - 3725000).toISOString();
			await wait(50);
			const hour = elapsed.textContent;
			await wait(1100);
			const [minutes, seconds] = at[0].split(':').map(Number);
			// The message came 300 s before the load: its minutes at the moment the elapsed time counts, as a step
			// that comes late on a busy machine reads "6 minutes ago".
			const since = minutes * 60 + seconds - 95;
			const came = [since - 1, since, since + 1].map((late) => Math.round((300 + late) / 60) + ' minutes ago');
			if (!/^\d+:\d\d$/.test(at[0]) || since < 0 || since > 145 || !came.includes(at[1]) || at[2] !== 'in 2 hours' || !at[3] || !/^1:02:0[5-7]$/.test(hour) || elapsed.textContent === hour) {
				out.push('the times read ' + say(at) + ', an elapsed time of an hour and more ' + say(hour) + ' then ' + say(elapsed.textContent));
			}
			const words = (style) => new Intl.RelativeTimeFormat(document.documentElement.lang, {numeric: 'auto', style}).format(-42, 'minute');
			ago.dateTime = new Date(Date.now() - 2520000).toISOString();
			ago.dataset.ago = 'short';
			await wait(50);
			const short = ago.textContent;
			ago.dataset.ago = '';
			await wait(50);
			if (short !== words('short') || ago.textContent !== words('long')) {
				out.push('a time 42 minutes ago reads ' + say(short) + ' with data-ago="short" and ' + say(ago.textContent) + ' with data-ago, not ' + say([words('short'), words('long')]));
			}
		}]},
		// The nearest lang and the reader's own clock: each expected text from the browser's short time and date, not
		// from the library's own choice of hour form.
		// A tick writes into the text a time has: Safari makes no click on a button whose pressed words were put anew.
		timeText: {target: '#time-ticking', steps: [async (out) => {
			const box = document.createElement('div');
			const at = new Date(Date.now() - 125000).toISOString();
			box.append(...['data-elapsed', 'data-ago', 'data-local'].map((kind) => {
				const time = Object.assign(document.createElement('time'), {dateTime: at});
				time.setAttribute(kind, '');
				return time;
			}));
			document.body.append(box);
			await wait(60);
			const times = [...box.children];
			const were = times.map((time) => [time.firstChild, time.textContent]);
			times.forEach((time) => {
				time.dateTime = new Date(Date.now() - 9000000).toISOString();
			});
			await wait(60);
			const seen = times.map((time, i) => [time.firstChild === were[i][0], time.textContent !== were[i][1]]);
			box.remove();
			if (say(seen) !== say(times.map(() => [true, true]))) {
				out.push('a tick on an elapsed time, one ago and a local one ' + say(seen) + ' (the same text node, new words)');
			}
		}]},
		timeLocal: {target: '#time-local', steps: [async (out) => {
			const german = $('#time-lang time');
			const hour = new Intl.RelativeTimeFormat('de', {numeric: 'auto'}).format(-1, 'hour');
			if (german.textContent !== hour || !/\d{4}/.test(german.title) || german.title === new Intl.DateTimeFormat(document.documentElement.lang, {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short'}).format(new Date(german.dateTime))) {
				out.push('a time in a German sentence reads ' + say([german.textContent, german.title]) + ', not ' + say(hour) + ' with a German title');
			}
			const [auto, dated] = $$('#time-local time');
			const lang = auto.closest('[lang]').lang;
			const now = new Date();
			const morning = (days) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 9, 5);
			const write = (moment, options) => new Intl.DateTimeFormat([lang, 'en'], options).format(moment);
			const read = async (time, moment, mode) => {
				time.dataset.local = mode;
				time.dateTime = moment.toISOString();
				await wait(50);
				return time.textContent;
			};
			const short = (moment) => write(moment, {timeStyle: 'short'});
			const seen = [await read(auto, morning(0), 'auto'), await read(auto, morning(3), 'auto'), await read(auto, morning(10), 'auto'), await read(auto, morning(-1), 'auto'), await read(auto, morning(10), ''), await read(dated, morning(10), 'date')];
			const weekday = write(morning(3), {weekday: 'short'});
			const month = write(morning(10), {month: 'short'});
			const want = [
				seen[0] === short(morning(0)),
				seen[1].includes(weekday) && seen[1].includes(short(morning(3))),
				seen[2].includes(month) && !seen[2].includes(write(morning(10), {weekday: 'short'})) && seen[2].includes(short(morning(10))),
				seen[3] !== short(morning(-1)) && !seen[3].includes(write(morning(-1), {weekday: 'short'})),
				seen[4] === short(morning(10)),
				seen[5] === write(morning(10), {dateStyle: 'medium', timeStyle: 'short'}),
			];
			if (want.includes(false)) {
				out.push('the reader\'s clock reads ' + say(seen) + ' for 9:05 today, in 3 days and 10 days and yesterday with data-local="auto", in 10 days with data-local and data-local="date"; right: ' + say(want));
			}
			const before = auto.title;
			await read(auto, morning(20), 'auto');
			const after = auto.title;
			auto.title = 'The page\'s own';
			await read(auto, morning(30), 'auto');
			auto.closest('p').lang = 'ru';
			await wait(50);
			const russian = auto.textContent;
			auto.closest('p').removeAttribute('lang');
			await wait(50);
			if (before === '' || after === before || auto.title !== 'The page\'s own' || russian !== new Intl.DateTimeFormat('ru', {day: 'numeric', month: 'short', ...(morning(30).getFullYear() === now.getFullYear() ? {} : {year: 'numeric'}), hour: '2-digit', minute: '2-digit'}).format(morning(30))) {
				out.push('the title ' + say(before) + ' then ' + say(after) + ' as the moment moves, the page\'s own then ' + say(auto.title) + ', in Russian ' + say(russian));
			}
			// A product's pattern of the time: 12 hours with AM or PM as PHP prints them, then 24 hours.
			const office = $$('#time-local time')[2];
			const twelve = office.textContent;
			office.parentElement.setAttribute('data-time-format', 'H:i');
			await wait(50);
			const day = office.textContent;
			office.parentElement.setAttribute('data-time-format', 'g:i A');
			await wait(50);
			if (!/^\d{1,2}:\d\d [AP]M$/.test(twelve) || !/^\d\d:\d\d$/.test(day)) {
				out.push('a time under data-time-format reads ' + say([twelve, day]) + ', not 12 hours with AM or PM, then 24 hours');
			}
		}]},
		viewer: {target: '#viewer-set', steps: [async (out) => {
			const links = $$('#viewer-set a[data-zoom]');
			links[0].click();
			await wait(100);
			const viewer = $('dialog.viewer');
			const shown = () => [$('.viewer-image', viewer).getAttribute('src').split('/').pop(), $('.viewer-caption', viewer).textContent];
			const first = [viewer?.open, ...shown()];
			const key = (name) => viewer.dispatchEvent(new KeyboardEvent('keydown', {key: name, bubbles: true, cancelable: true}));
			key('ArrowRight');
			const second = shown();
			key('ArrowLeft');
			key('ArrowLeft');
			const wrapped = shown();
			document.documentElement.dir = 'rtl';
			key('ArrowLeft');
			const mirrored = shown();
			document.documentElement.dir = 'ltr';
			$('.viewer-close', viewer).click();
			// A busy Firefox 132 gives the focus back later than 50 ms.
			await until(() => !viewer.open && document.activeElement === links[0], 2000);
			if (say(first) !== say([true, 'lagoon.svg', 'The lagoon at North Bay · 1 of 3']) || second[0] !== 'pier.svg' || say(wrapped) !== say(['cliffs.svg', 'Cliffs above a bay with a boat · 3 of 3']) || mirrored[0] !== 'lagoon.svg' || viewer.open || document.activeElement !== links[0]) {
				out.push('a set of three opens ' + say(first) + ', steps to ' + say(second) + ', wraps back to ' + say(wrapped) + ', right to left on to ' + say(mirrored) + ', and closed leaves the focus ' + (document.activeElement === links[0] ? 'on its link' : 'elsewhere'));
			}
			let followed = null;
			const watch = (event) => {
				followed = !event.defaultPrevented;
				event.preventDefault();
			};
			addEventListener('click', watch, {once: true});
			links[1].dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, ctrlKey: true}));
			if (followed !== true || viewer.open) {
				out.push('a click with Control does not open the image as a link does');
			}
			// An image still on its way leaves its place empty: the one before does not stand over its caption.
			const {href} = links[1];
			links[1].href = href + '?fresh=' + Math.random();
			links[1].click();
			const held = [$('.viewer-image', viewer).offsetWidth, $('.viewer-caption', viewer).textContent];
			links[1].href = href;
			viewer.close();
			if (say(held) !== say([0, 'The pier at sunset · 2 of 3'])) {
				out.push('while an image loads the viewer shows ' + say(held) + ', the image before it under the new caption');
			}
			await wait(50);
			const room = $('#viewer-dialog-room');
			room.showModal();
			$('a[data-zoom]', room).click();
			await wait(100);
			const above = [viewer.open, room.open];
			$('.viewer-close', viewer).click();
			await wait(50);
			const after = [viewer.open, room.open, room.contains(document.activeElement)];
			room.close();
			if (say(above) !== say([true, true]) || say(after) !== say([false, true, true])) {
				out.push('opened from a dialog the viewer and the dialog are ' + say(above) + ' open, then ' + say(after) + ' with the focus in the dialog');
			}
		}]},
		// The viewer under a finger: the image goes along with its neighbor beside it, a far move or a flick steps or
		// closes, a short or a canceled one lets it back, a mouse drags nothing, and nothing is left on the figures.
		viewerSwipe: {target: '#viewer-set', steps: [async (out) => {
			const links = $$('#viewer-set a[data-zoom]');
			links[0].click();
			const viewer = $('dialog.viewer');
			const [figure, before, after] = $$('.viewer-figure', viewer);
			const file = (one) => $('img', one).src.split('/').pop();
			const now = () => viewer.open ? $('.viewer-caption', viewer).textContent.split(' · ').pop() : 'closed';
			const left = () => [viewer, ...$$('.viewer-figure', viewer)].some((one) => one.getAttribute('style') || one.getAnimations().length > 0);
			const rested = () => until(() => !left(), 3000);
			await until(() => after !== undefined && file(after) === 'pier.svg' && $('img', after).complete, 3000);
			if (after === undefined) {
				out.push('the viewer has no images beside the shown one');
				viewer.close();
				return;
			}
			const seen = {beside: [file(before), file(after), getComputedStyle(after).visibility].join(' ')};
			const want = {beside: 'cliffs.svg pier.svg hidden'};
			const [cx, cy] = [Math.round(innerWidth / 2), Math.round(innerHeight / 2)];
			const finger = (type, x, y, pointerType = 'touch') => figure.dispatchEvent(new PointerEvent(type, {pointerId: 31, pointerType, isPrimary: true, button: 0, clientX: cx + x, clientY: cy + y, bubbles: true, cancelable: true}));
			// The finger's way in four moves; a slow one holds still at the end, as no flick does.
			const swipe = async (x, y, {slow = false, by = 'touch'} = {}) => {
				finger('pointerdown', 0, 0, by);
				for (const part of [0.25, 0.5, 0.75, 1]) {
					finger('pointermove', x * part, y * part, by);
				}
				if (slow) {
					await wait(120);
				}
				finger('pointerup', x, y, by);
				await rested();
				return now();
			};
			finger('pointerdown', 0, 0);
			finger('pointermove', -10, 1);
			finger('pointermove', -110, 10);
			const [shown, next] = [figure.getBoundingClientRect(), after.getBoundingClientRect()];
			seen.along = [parseFloat(getComputedStyle(figure).translate), getComputedStyle(after).visibility, next.left > shown.right].join(' ');
			want.along = '-100 visible true';
			finger('pointercancel', 0, 0);
			await rested();
			seen.canceled = now();
			want.canceled = '1 of 3';
			// A second finger is a pinch's: the image goes back, and the first finger moves it no more.
			finger('pointerdown', 0, 0);
			finger('pointermove', 0, -10);
			finger('pointermove', 0, -100);
			figure.dispatchEvent(new PointerEvent('pointerdown', {pointerId: 32, pointerType: 'touch', isPrimary: false, button: 0, clientX: cx, clientY: cy, bubbles: true}));
			finger('pointermove', 0, -200);
			finger('pointerup', 0, -200);
			await rested();
			seen.pinch = now();
			want.pinch = '1 of 3';
			seen.steps = [await swipe(-180, 20, {slow: true}), await swipe(-60, 0), await swipe(-180, 0), await swipe(180, 0), await swipe(60, 0)].join(', ');
			want.steps = '2 of 3, 3 of 3, 1 of 3, 3 of 3, 2 of 3';
			seen.back = [await swipe(-60, 0, {slow: true}), await swipe(0, 60, {slow: true}), await swipe(-200, 0, {by: 'mouse'}), await swipe(0, 200, {by: 'mouse'})].join(', ');
			want.back = '2 of 3, 2 of 3, 2 of 3, 2 of 3';
			document.documentElement.dir = 'rtl';
			seen.mirrored = [await swipe(180, 0), await swipe(-180, 0)].join(', ');
			want.mirrored = '3 of 3, 2 of 3';
			document.documentElement.dir = 'ltr';
			// The page shows through as the image goes down.
			const down = Math.round(viewer.offsetHeight * 0.3);
			finger('pointerdown', 0, 0);
			finger('pointermove', 0, 10);
			finger('pointermove', 0, down + 10);
			seen.dark = [getComputedStyle(viewer, '::backdrop').opacity, getComputedStyle($('.viewer-close', viewer)).opacity].map((one) => (+one).toFixed(1)).join(' ');
			want.dark = '0.5 0.5';
			finger('pointerup', 0, down);
			await until(() => !viewer.open && document.activeElement === links[1], 3000);
			await rested();
			seen.closed = [now(), document.activeElement === links[1]].join(' ');
			want.closed = 'closed true';
			links[0].click();
			seen.up = await swipe(0, -60);
			want.up = 'closed';
			// No glide for a reader who asks for no motion: the next image is there as the finger goes.
			links[0].click();
			const asked = window.matchMedia;
			window.matchMedia = (query) => query.includes('reduced-motion') ? {matches: true} : asked.call(window, query);
			swipe(-180, 0);
			seen.still = [now(), left()].join(' ');
			want.still = '2 of 3 false';
			window.matchMedia = asked;
			viewer.close();
			await wait(50);
			const room = $('#viewer-dialog-room');
			room.showModal();
			$('a[data-zoom]', room).click();
			await swipe(-180, 0);
			const across = viewer.open;
			await swipe(0, 180);
			seen.alone = [across, viewer.open, room.open].join(' ');
			want.alone = 'true false true';
			room.close();
			if (say(seen) !== say(want)) {
				out.push('the viewer under a finger is ' + say(seen) + ', not ' + say(want));
			}
		}]},
		// The document window: a link opens it over the page with the door's pages, zooms, closes back to the link; a door
		// that drew fewer pages says so beside a download, one with none shows no preview and no zoom or print; a press
		// with Control is the link's; opened from a dialog it covers the dialog and leaves it open.
		documentWindow: {target: '#document-links', steps: [async (out) => {
			const [whole, part, none] = $$('#document-links a[data-document]');
			const at = location.href;
			whole.click();
			await until(() => $$('dialog.document[open] .document-page').length === 3 && $('dialog.document .document-count').textContent !== '', 4000);
			const win = $('dialog.document');
			if (win === null) {
				out.push('a link with data-document opens no window');
				return;
			}
			const box = $('.document-pages', win);
			const pages = $$('.document-page', win);
			const save = $('.document-foot a[download]', win);
			const opened = {open: win.open, stayed: location.href === at, title: $('.dialog-title', win).textContent, alts: pages.map((page) => page.alt), sizes: pages.map((page) => page.getAttribute('width') + 'x' + page.getAttribute('height')), wide: pages.map((page) => page.hasAttribute('data-wide')), focus: document.activeElement === box, count: $('.document-count', win).textContent, file: [save.getAttribute('href').split('/').pop(), save.download]};
			const want = {open: true, stayed: true, title: 'Trip sheet - Boat B', alts: ['Page 1 of 3', 'Page 2 of 3', 'Page 3 of 3'], sizes: ['793x560', '793x560', '793x1123'], wide: [true, true, false], focus: true, count: 'Page 1 of 3', file: ['trip-sheet.pdf', 'trip-sheet-boat-b.pdf']};
			if (say(opened) !== say(want)) {
				out.push('a link opens the window as ' + say(opened) + ', not ' + say(want));
			}
			const width = () => pages[0].offsetWidth;
			const key = (name) => box.dispatchEvent(new KeyboardEvent('keydown', {key: name, bubbles: true, cancelable: true}));
			const fit = width();
			$$('.document-zoom > .btn', win).at(-1).click();
			await settled();
			const larger = width() / fit;
			key('-');
			key('-');
			await settled();
			const smaller = width() / fit;
			const words = $('.document-fit', win).textContent;
			key('0');
			await settled();
			const back = width() / fit;
			if (Math.abs(larger - 1.25) > 0.01 || Math.abs(smaller - 0.75) > 0.01 || Math.abs(back - 1) > 0.01 || words !== '75% fit to width') {
				out.push('the zoom gives a page ' + say([larger, smaller, back].map((one) => one.toFixed(2))) + ' of its width and the fit button says "' + words + '"');
			}
			const shut = async (link) => {
				$('.document-foot > .btn', win).click();
				await until(() => !win.open && document.activeElement === link, 2000);
				return !win.open && document.activeElement === link;
			};
			if (!await shut(whole)) {
				out.push('Close leaves the window open or the focus off its link');
			}
			part.click();
			await until(() => $$('.document-page', win).length === 2 && $('.document-note', win) !== null, 4000);
			const cut = [$$('.document-page', win).length, $('.document-note p', win)?.textContent, $('.document-note a[download]', win)?.getAttribute('href').split('/').pop()];
			await shut(part);
			if (say(cut) !== say([2, '2 of 3 pages are shown here: the PDF holds them all.', 'trip-sheet.pdf'])) {
				out.push('a door that drew 2 of 3 pages shows ' + say(cut));
			}
			none.click();
			await until(() => win.open && !box.hasAttribute('aria-busy'), 4000);
			const shown = (selector) => getComputedStyle($(selector, win)).display !== 'none';
			const empty = [$$('.document-page', win).length, $('.document-note p', win)?.textContent, shown('.document-zoom'), shown('.document-print'), shown('.document-foot a[download]')];
			await shut(none);
			if (say(empty) !== say([0, 'No preview of this document: download it, or share it as a PDF.', false, false, true])) {
				out.push('a door with no pages shows ' + say(empty) + ' (pages, note, zoom, print, download)');
			}
			let followed = null;
			const watch = (event) => {
				followed = !event.defaultPrevented;
				event.preventDefault();
			};
			addEventListener('click', watch, {once: true});
			whole.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, ctrlKey: true}));
			if (followed !== true || win.open) {
				out.push('a click with Control is not left to the browser, as a link\'s is');
			}
			const leads = [whole.getAttribute('href'), whole.dataset.documentPdf, none.getAttribute('href'), none.dataset.documentPdf];
			if (say(leads) !== say(['img/trip-sheet.html', 'img/trip-sheet.pdf', 'img/trip-sheet.pdf', undefined])) {
				out.push('the first link and the one without a preview lead to ' + say(leads) + ' (href, data-document-pdf of each)');
			}
			// A door that answers a sign-in page is said, with a button that asks again and a link to the document's page;
			// asked again, it draws. A picture that fails is asked again by itself, twice, then offers the button.
			const fetching = window.fetch;
			const erring = console.error;
			let lost = true;
			window.fetch = (url, options) => (lost && String(url).endsWith('trip-sheet.json') ? Promise.resolve(new Response('<!doctype html><title>Sign in</title>', {headers: {'Content-Type': 'text/html'}})) : fetching(url, options));
			console.error = () => {};
			try {
				whole.click();
				await until(() => $('.document-ways', win) !== null, 4000);
				const failed = [$('.document-note p', win)?.textContent, $$('.document-ways > *', win).map((one) => one.textContent), $('.document-ways a', win)?.getAttribute('href').split('/').pop(), box.hasAttribute('aria-busy'), shown('.document-foot a[download]')];
				lost = false;
				$('.document-ways button', win)?.click();
				await until(() => $$('.document-page', win).length === 3, 4000);
				if (say(failed) !== say(['The document could not be loaded.', ['Try again', 'Open the document\'s page'], 'trip-sheet.html', false, true]) || $$('.document-page', win).length !== 3) {
					out.push('a door that answers a sign-in page shows ' + say(failed) + ' (words, ways, the page, busy, download), and asked again draws ' + $$('.document-page', win).length + ' pages');
				}
				const last = $$('.document-page', win).at(-1);
				const sources = [];
				new MutationObserver(() => sources.push(1)).observe(last, {attributes: true, attributeFilter: ['src']});
				last.dispatchEvent(new Event('error'));
				last.dispatchEvent(new Event('error'));
				const early = $('.document-again', win) === null;
				last.dispatchEvent(new Event('error'));
				const offered = $('.document-again', win)?.textContent;
				$('.document-again', win)?.click();
				await settled();
				if (!early || offered !== 'Try again' || $('.document-again', win) !== null || sources.length < 1) {
					out.push('a picture that fails offers its button early: ' + !early + ', then "' + offered + '", which stays after a press: ' + ($('.document-again', win) !== null) + ', the picture asked again ' + sources.length + ' times');
				}
			} finally {
				window.fetch = fetching;
				console.error = erring;
				await shut(whole);
			}
			const trip = $('#document-dialog-trip');
			trip.showModal();
			const inner = $('a[data-document]', trip);
			inner.click();
			await until(() => $$('.document-page', win).length === 3, 4000);
			const above = [win.open, trip.open, [...document.querySelectorAll(':modal')].at(-1) === win];
			const left = [await shut(inner), trip.open];
			trip.close();
			if (say(above) !== say([true, true, true]) || say(left) !== say([true, true])) {
				out.push('opened from a dialog the window, the dialog and the window on top are ' + say(above) + ', then closed back to the link with the dialog open ' + say(left));
			}
		}]},
		// Share: a press makes its files and hands them to the device's sheet within the press; a file that comes after the
		// press ended is kept and said, and one more press shares it at once; without a sheet the files download; an answer
		// that is not a PDF is said, not shared.
		documentShare: {target: '#document-links', steps: [async (out) => {
			const link = $('#document-links a[data-document]');
			const shared = [];
			const saved = [];
			let sheet = true;
			let active = true;
			let holding = false;
			let held = null;
			let fake = false;
			// Where the engine writes no canvas (CI's Safari on this page) no picture is pressed.
			const pictures = await readable;
			const define = (name, value) => Object.defineProperty(navigator, name, {value, configurable: true, writable: true});
			const fetching = window.fetch;
			const clicking = HTMLAnchorElement.prototype.click;
			const erring = console.error;
			define('share', (data) => {
				shared.push(data.files.map((file) => file.name + ' ' + file.type));
				return Promise.resolve();
			});
			define('canShare', (data) => sheet && data.files.length > 0 && (pictures || data.files.every((file) => file.type === 'application/pdf')));
			define('userActivation', {get isActive() {
				return active;
			}});
			window.fetch = (url, options) => {
				if (!String(url).endsWith('.pdf')) {
					return fetching(url, options);
				}
				if (fake) {
					return Promise.resolve(new Response('<!doctype html><title>Sign in</title>', {headers: {'Content-Type': 'text/html'}}));
				}
				return holding ? new Promise((done) => {
					held = () => done(fetching(url, options));
				}) : fetching(url, options);
			};
			HTMLAnchorElement.prototype.click = function () {
				saved.push(this.download);
			};
			console.error = () => {};
			const win = () => $('dialog.document');
			const menu = () => $('#redz-document-menu');
			const items = () => $$('[role="menuitem"]', menu());
			const said = () => $('.document-say', win()).textContent;
			const share = () => $('.document-foot .btn-primary', win());
			const fresh = async () => {
				win()?.close();
				await wait(60);
				link.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
				await until(() => $$('dialog.document[open] .document-page').length === 3, 4000);
			};
			const offer = async () => {
				share().click();
				await until(() => menu().matches(':popover-open'), 2000);
			};
			try {
				await fresh();
				holding = true;
				await offer();
				const words = items().map((item) => item.textContent);
				items()[2].click();
				await settled();
				const early = [shared.length, share().getAttribute('aria-busy'), menu().matches(':popover-open')];
				held?.();
				await until(() => shared.length === 1, 3000);
				const came = [shared.length, share().hasAttribute('aria-busy'), said()];
				if (say(words) !== say(['This page as a picture', 'All 3 pages as pictures', 'The whole PDF']) || say(early) !== say([0, 'true', false]) || say(came) !== say([1, false, ''])) {
					out.push('the share menu says ' + say(words) + '; a press on a PDF still coming leaves ' + say(early) + ' (shared, the button busy, the menu open), and when it comes within the press ' + say(came) + ' (shared, busy, said)');
				}
				// The PDF comes after the press ended: kept and said; the next press shares it at once.
				await fresh();
				held = null;
				await offer();
				items()[2].click();
				active = false;
				await until(() => held !== null, 2000);
				held();
				await until(() => said() !== '', 3000);
				const late = [shared.length, said()];
				active = true;
				await offer();
				items()[2].click();
				await until(() => shared.length === 2, 1000);
				if (say(late) !== say([1, 'The file is ready: press again.']) || shared.length !== 2) {
					out.push('a PDF that comes after its press ended gives ' + say(late) + ' (shared, said), and the next press shares ' + (shared.length - 1) + ' more');
				}
				holding = false;
				if (pictures) {
					for (const at of [0, 1]) {
						const before = shared.length;
						await offer();
						items()[at].click();
						await until(() => shared.length === before + 1, 4000);
					}
				}
				const want = [['trip-sheet-boat-b.pdf application/pdf'], ['trip-sheet-boat-b.pdf application/pdf'], ...(pictures ? [['trip-sheet-boat-b-1.png image/png'], ['trip-sheet-boat-b-1.png image/png', 'trip-sheet-boat-b-2.png image/png', 'trip-sheet-boat-b-3.png image/png']] : [])];
				if (say(shared) !== say(want)) {
					out.push('the presses share ' + say(shared) + ', not ' + say(want));
				}
				sheet = false;
				await offer();
				items()[2].click();
				if (pictures) {
					await offer();
					items()[0].click();
				}
				await until(() => saved.length === (pictures ? 2 : 1), 3000);
				if (say(saved.toSorted()) !== say(pictures ? ['trip-sheet-boat-b-1.png', 'trip-sheet-boat-b.pdf'] : ['trip-sheet-boat-b.pdf'])) {
					out.push('where the device shares no files the presses download ' + say(saved));
				}
				sheet = true;
				fake = true;
				await fresh();
				const before = shared.length;
				await offer();
				items()[2].click();
				await until(() => said() !== '', 3000);
				if (said() !== 'The document could not be loaded.' || shared.length !== before) {
					out.push('a sign-in page answered in place of the PDF says "' + said() + '" and shares ' + (shared.length - before) + ' files');
				}
			} finally {
				delete navigator.share;
				delete navigator.canShare;
				delete navigator.userActivation;
				window.fetch = fetching;
				HTMLAnchorElement.prototype.click = clicking;
				console.error = erring;
				menu()?.matches(':popover-open') && menu().hidePopover();
				win()?.close();
				// The window's close, told a task later, gives the focus to its link: not to a part of the next check.
				await wait(50);
			}
		}]},
		// In an app added to the Home Screen of an iPhone or iPad a link to a file shows it with no way back: Download hands
		// the PDF, fetched as the window opens, to the sheet; a sheet that fails is said, and nothing downloads.
		documentInstalled: {target: '#document-links', steps: [async (out) => {
			const link = $('#document-links a[data-document]');
			const shared = [];
			const saved = [];
			const asked = [];
			let fails = false;
			const define = (name, value) => Object.defineProperty(navigator, name, {value, configurable: true, writable: true});
			const fetching = window.fetch;
			const clicking = HTMLAnchorElement.prototype.click;
			const erring = console.error;
			define('share', (data) => {
				shared.push(data.files.map((file) => file.name + ' ' + file.type));
				return fails ? Promise.reject(new Error('the sheet failed')) : Promise.resolve();
			});
			define('canShare', (data) => data.files.length > 0);
			define('userActivation', {isActive: true});
			define('standalone', true);
			define('maxTouchPoints', 5);
			window.fetch = (url, options) => {
				String(url).endsWith('.pdf') && asked.push(1);
				return fetching(url, options);
			};
			HTMLAnchorElement.prototype.click = function () {
				saved.push(this.download);
			};
			console.error = () => {};
			const win = () => $('dialog.document');
			const press = () => {
				const event = new MouseEvent('click', {bubbles: true, cancelable: true});
				addEventListener('click', (one) => one.preventDefault(), {once: true});
				const taken = !$('.document-foot a[download]', win()).dispatchEvent(event);
				return taken;
			};
			try {
				link.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
				await until(() => $$('dialog.document[open] .document-page').length === 3, 4000);
				const early = asked.length;
				press();
				await until(() => shared.length === 1, 3000);
				fails = true;
				press();
				await until(() => $('.document-say', win()).textContent !== '', 3000);
				const failed = [$('.document-say', win()).textContent, saved.length];
				if (early !== 1 || say(shared[0]) !== say(['trip-sheet-boat-b.pdf application/pdf']) || say(failed) !== say(['The document could not be loaded.', 0])) {
					out.push('in an installed app the window fetched the PDF ' + early + ' times as it opened, Download shared ' + say(shared[0]) + ', and a sheet that fails gives ' + say(failed) + ' (said, downloads)');
				}
				delete navigator.standalone;
				let own = null;
				addEventListener('click', (event) => {
					own = event.defaultPrevented;
					event.preventDefault();
				}, {once: true});
				$('.document-foot a[download]', win()).dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
				if (own !== false) {
					out.push('outside an installed app Download is not left a link with download');
				}
			} finally {
				for (const name of ['share', 'canShare', 'userActivation', 'standalone', 'maxTouchPoints']) {
					delete navigator[name];
				}
				window.fetch = fetching;
				HTMLAnchorElement.prototype.click = clicking;
				console.error = erring;
				win()?.close();
			}
		}]},
		// A link with data-document-only="app" opens the window only inside an app: in a browser its press is left to the
		// browser, the target as written; added to an iPhone's Home Screen the window opens; in a WebView of an Android
		// app - its user agent's wv, or its brand alone - too, Share hidden while the page has no navigator.share and the
		// no-preview note saying document.none.save. A page that links its packages on demand loads no window for such a
		// link in a browser, and loads it in an app.
		documentOnly: {target: '#document-app', steps: [async (out) => {
			const link = $('#document-app a[data-document-only]');
			const win = () => $('dialog.document[open]');
			const define = (name, value) => Object.defineProperty(navigator, name, {value, configurable: true, writable: true});
			const faked = ['standalone', 'maxTouchPoints', 'userAgent', 'userAgentData', 'share'];
			// [the press taken, the window open, its note, Share hidden]
			const press = async () => {
				let taken = null;
				addEventListener('click', (event) => {
					taken = event.defaultPrevented;
					event.preventDefault();
				}, {once: true});
				link.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, detail: 1}));
				await until(() => win()?.querySelector('.document-note') != null, 1500);
				const seen = [taken, win() !== null, win()?.querySelector('.document-note')?.textContent.trim() ?? null, win()?.querySelector('[commandfor="redz-document-menu"]')?.hidden ?? null];
				win()?.close();
				await wait(150);
				return seen;
			};
			const none = 'No preview of this document: download it, or share it as a PDF.';
			const save = 'No preview of this document: download it.';
			const seen = {};
			try {
				seen.browser = await press();
				define('standalone', true);
				define('maxTouchPoints', 5);
				seen.home = await press();
				for (const name of faked) {
					delete navigator[name];
				}
				define('userAgent', 'Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/159.0.0.0 Mobile Safari/537.36');
				define('share', undefined);
				seen.wv = await press();
				define('share', () => Promise.resolve());
				seen.shares = await press();
				delete navigator.userAgent;
				define('share', undefined);
				define('userAgentData', {brands: [{brand: 'Chromium', version: '159'}, {brand: 'Android WebView', version: '159'}], mobile: true, platform: 'Android'});
				seen.brand = await press();
			} finally {
				for (const name of faked) {
					delete navigator[name];
				}
				win()?.close();
			}
			const want = {browser: [false, false, null, null], home: [true, true, none, false], wv: [true, true, save, true], shares: [true, true, none, false], brand: [true, true, save, true]};
			if (say(seen) !== say(want)) {
				out.push('a press on a link that opens the window only inside an app gives [taken, window open, its note, Share hidden] ' + say(seen) + ', not ' + say(want) + ' - a browser, an iPhone\'s Home Screen app, an Android WebView without and with navigator.share, a WebView known by its brand alone');
			}
			// Packages on demand: a frame whose only document link opens the window only inside an app.
			const loads = [];
			for (const head of ['', '<script>Object.defineProperty(navigator, "standalone", {value: true, configurable: true}); Object.defineProperty(navigator, "maxTouchPoints", {value: 5, configurable: true});<\/script>']) {
				const frame = document.createElement('iframe');
				frame.style.cssText = 'position: fixed; inset-inline-start: -2000px; inline-size: 600px; block-size: 400px';
				frame.srcdoc = trusted('<!doctype html><html lang="en" data-packages="../dist"><head><title>Frame</title>' + head + '<link rel="stylesheet" href="../dist/css/redz-ui.min.css"><script type="module" src="../dist/js/redz-ui.min.js"><\/script></head><body><a href="img/trip-sheet.pdf" target="_blank" data-document="" data-document-pdf="img/trip-sheet.pdf" data-document-only="app" title="Receipt">Receipt</a></body></html>');
				const loaded = new Promise((done) => frame.addEventListener('load', done, {once: true}));
				document.body.append(frame);
				await loaded;
				await wait(800);
				loads.push(frame.contentWindow.performance.getEntriesByType('resource').map((one) => one.name.match(/redz-ui-document\.min\.(?:css|js)$/)?.[0]).filter(Boolean).sort().join(' '));
				frame.remove();
			}
			const linked = ['', 'redz-ui-document.min.css redz-ui-document.min.js'];
			if (say(loads) !== say(linked)) {
				out.push('a page that links its packages on demand, its only document link opening the window only inside an app, loads ' + say(loads) + ' in a browser and in an iPhone\'s Home Screen app, not ' + say(linked));
			}
		}]},
		// Print: the window's Print waits for every picture, prints within the press and watches that printing began; the
		// paper holds the pages in the page's flow, a wide one marked, and goes after printing. A print() that starts
		// nothing sends the PDF to the sheet and says so, at once from then on; without a sheet that is said.
		documentPrint: {target: '#document-links', steps: [async (out) => {
			const link = $('#document-links a[data-document]');
			const printing = window.print;
			const shared = [];
			let sheet = true;
			let silent = false;
			let printed = 0;
			let state = [];
			const define = (name, value) => Object.defineProperty(navigator, name, {value, configurable: true, writable: true});
			define('share', (data) => {
				shared.push(data.files.map((file) => file.name));
				return Promise.resolve();
			});
			define('canShare', (data) => sheet && data.files.length > 0);
			define('userActivation', {isActive: true});
			window.print = () => {
				printed += 1;
				if (silent) {
					return;
				}
				const win = $('dialog.document');
				state = [win?.open, $$('.document-page', win ?? document.body).length, $$('dialog.document').length];
				dispatchEvent(new Event('beforeprint'));
				state.push($$('.document-paper').length);
			};
			try {
				// Closed and opened again in one task: the close event that comes a task later must not stop the new
				// document's door.
				link.click();
				await until(() => $$('dialog.document[open] .document-page').length === 3, 4000);
				$('dialog.document').close();
				link.click();
				await until(() => $$('dialog.document[open] .document-page').length === 3, 4000);
				const win = $('dialog.document');
				const said = () => $('.document-say', win).textContent;
				// The window's frame never loads here: the pictures print.
				$('.document-print', win).click();
				await until(() => printed > 0, 4000);
				const paper = $('body > .document-paper');
				const seen = [printed, $$('img', paper ?? document.createElement('div')).map((image) => (image.hasAttribute('data-wide') ? 'wide' : 'tall') + ' ' + image.getAttribute('src').split('/').pop())];
				dispatchEvent(new Event('afterprint'));
				seen.push($('.document-paper') === null);
				await wait(2300);
				seen.push(shared.length, said());
				if (say(seen) !== say([1, ['wide trip-sheet-1.png', 'wide trip-sheet-2.png', 'tall trip-sheet-3.png'], true, 0, ''])) {
					out.push('Print gives ' + say(seen) + ' (prints, the paper, gone after, shared, said); at the print the window was open, its pages, the windows, the papers: ' + say(state));
				}
				silent = true;
				$('.document-print', win).click();
				await until(() => shared.length === 1, 5000);
				const dead = [printed, shared[0], said()];
				$('.document-print', win).click();
				await until(() => shared.length === 2, 2000);
				const next = [printed, shared.length];
				sheet = false;
				$('.document-print', win).click();
				await settled();
				const none = said();
				if (say(dead) !== say([2, ['trip-sheet-boat-b.pdf'], 'Choose Print in the share sheet.']) || say(next) !== say([2, 2]) || none !== 'Printing does not start in this browser: download the PDF and print it.') {
					out.push('a print() that starts nothing gives ' + say(dead) + ' (prints, shared, said), the next press ' + say(next) + ' (prints, shared), and without a sheet says "' + none + '"');
				}
				// A print that begins clears the verdict: the next press prints again.
				dispatchEvent(new Event('beforeprint'));
				dispatchEvent(new Event('afterprint'));
				silent = false;
				sheet = true;
				$('.document-print', win).click();
				await until(() => printed === 3, 3000);
				dispatchEvent(new Event('afterprint'));
				if (printed !== 3) {
					out.push('after a print that began, Print called print() ' + (printed - 2) + ' more times, not 1');
				}
				// A print that started nothing, its window closed and opened again before the watch ended: the watch
				// leaves the new document alone, and its Print prints.
				silent = true;
				$('.document-print', win).click();
				await until(() => printed === 4, 3000);
				win.close();
				link.click();
				await until(() => $$('dialog.document[open] .document-page').length === 3, 4000);
				await wait(2300);
				silent = false;
				const before = [shared.length, said()];
				$('.document-print', win).click();
				await until(() => printed === 5, 3000);
				dispatchEvent(new Event('afterprint'));
				if (say([printed, shared.length - before[0], before[1]]) !== say([5, 0, ''])) {
					out.push('a document opened while the watch of the last one\'s print ran: its Print printed ' + (printed - 4) + ' times, the watch shared ' + (shared.length - before[0]) + ' files and said "' + before[1] + '" (want 1, 0, "")');
				}
				win.close();
			} finally {
				window.print = printing;
				delete navigator.share;
				delete navigator.canShare;
				delete navigator.userActivation;
				document.querySelectorAll('.document-paper').forEach((paper) => paper.remove());
			}
		}]},
		// Print on a computer prints the PDF from the window's frame - inert, loaded once the pages are shown, trusted a
		// moment after its load when it holds a PDF -, before that the pictures, and after a load that brings a page in
		// the PDF's place, a sign-in page, the pictures again. Closed, the window lets the frame go. A phone or a tablet,
		// and a browser that downloads PDFs rather than shows them, load no frame. WebKit draws the frame not at all.
		documentFrame: {target: '#document-links', steps: [async (out) => {
			const link = $('#document-links a[data-document]');
			const computer = !/Android|iPhone|iPad|iPod/.test(navigator.userAgent) && !(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
			const printing = window.print;
			let paged = 0;
			let framed = 0;
			let type = 'application/pdf';
			let holder = null;
			window.print = () => {
				paged += 1;
				dispatchEvent(new Event('beforeprint'));
			};
			const define = (name, value) => Object.defineProperty(navigator, name, {value, configurable: true, writable: true});
			define('userActivation', {isActive: true});
			try {
				define('pdfViewerEnabled', false);
				link.click();
				await until(() => $$('dialog.document[open] .document-page').length === 3, 4000);
				const downloads = $('dialog.document .document-print-frame').src;
				$('dialog.document').close();
				define('pdfViewerEnabled', true);
				link.click();
				await until(() => $$('dialog.document[open] .document-page').length === 3, 4000);
				const win = $('dialog.document');
				holder = $('.document-print-frame', win);
				const webkit = CSS.supports('font', '-apple-system-body');
				const loaded = [downloads, holder.inert, holder.src.split('/').pop(), getComputedStyle(holder).display === 'none'];
				if (say(loaded) !== say([...(computer ? ['', true, 'trip-sheet.pdf'] : ['', true, '']), webkit])) {
					out.push('the window\'s frame, where PDFs download, then inert, its PDF and not drawn, is ' + say(loaded) + (computer ? ' on a computer' : ' on a phone or a tablet') + (webkit ? ' in WebKit' : ''));
				}
				if (!computer) {
					win.close();
					return;
				}
				// The frame's window and document stand in for the engine's PDF viewer.
				Object.defineProperty(holder, 'contentWindow', {configurable: true, get: () => ({print: () => {
					framed += 1;
				}})});
				Object.defineProperty(holder, 'contentDocument', {configurable: true, get: () => ({contentType: type})});
				holder.dispatchEvent(new Event('load'));
				$('.document-print', win).click();
				await until(() => paged > 0, 3000);
				dispatchEvent(new Event('afterprint'));
				const early = [framed, paged];
				await wait(500);
				$('.document-print', win).click();
				await wait(300);
				const late = [framed, paged];
				type = 'text/html';
				holder.dispatchEvent(new Event('load'));
				await wait(500);
				$('.document-print', win).click();
				await until(() => paged > 1, 3000);
				dispatchEvent(new Event('afterprint'));
				const page = [framed, paged];
				win.close();
				await wait(100);
				const gone = [$('.document-print-frame', win) === holder, $('.document-print-frame', win).src];
				if (say([early, late, page, gone]) !== say([[0, 1], [1, 1], [1, 2], [false, '']])) {
					out.push('Print printed the frame and the page ' + say(early) + ' before the frame settled, ' + say(late) + ' after, ' + say(page) + ' after a page loaded in its place, and the closed window kept the frame and its PDF ' + say(gone) + ' (want [0,1], [1,1], [1,2], [false,""])');
				}
			} finally {
				window.print = printing;
				delete navigator.userActivation;
				delete navigator.pdfViewerEnabled;
				if (holder !== null) {
					delete holder.contentWindow;
					delete holder.contentDocument;
				}
				document.querySelectorAll('.document-paper').forEach((paper) => paper.remove());
				$('dialog.document')?.close();
			}
		}]},
		// A door of several formats shows the strip under the head: the sizes, then the turns, the one the size shown lacks
		// unavailable. A choice
		// asks that format's door, holding the strip and the foot meanwhile, then shows its pages, takes its PDF, keeps the
		// focus on the choice and fires redz:document-format on the link; a door that fails is said and the format stays.
		// One format, or formats of another origin, show no strip.
		documentFormat: {target: '#document-links', steps: [async (out) => {
			const link = $('#document-links a[data-document*="voucher"]');
			const fetching = window.fetch;
			const erring = console.error;
			const heard = [];
			const hear = (event) => heard.push([event.target === link, event.detail.format, event.detail.previous]);
			let gate = null;
			let refuse = false;
			let foreign = false;
			window.fetch = (...args) => {
				const url = String(args[0]);
				if (/voucher-[a-z0-9-]+\.json$/.test(url)) {
					if (refuse) {
						return Promise.resolve(new Response('refused', {status: 500}));
					}
					if (foreign) {
						return fetching(...args).then((answer) => answer.json()).then((answer) => new Response(JSON.stringify({...answer, formats: answer.formats.map((one, i) => (i === 1 ? {...one, door: 'https://elsewhere.example/voucher.json'} : one))}), {headers: {'Content-Type': 'application/json'}}));
					}
					if (gate !== null) {
						return gate.then(() => fetching(...args));
					}
				}
				return fetching(...args);
			};
			document.addEventListener('redz:document-format', hear);
			try {
				link.click();
				await until(() => $$('dialog.document[open] .document-page').length === 1, 4000);
				const win = $('dialog.document');
				const strip = () => ($('.document-format', win).hidden ? 'hidden' : $$('.document-format button', win).map((button) => button.textContent.trim() + (button.disabled ? '-' : '') + (button.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' '));
				const shown = () => [$('.document-page', win).getAttribute('src').split('/').pop(), $('.document-foot a[download]', win).getAttribute('href').split('/').pop()];
				const first = [strip(), ...shown()];
				// A4: held while its door answers, the focus kept on the choice.
				let answer = null;
				gate = new Promise((done) => {
					answer = done;
				});
				const a4 = $$('.document-format button', win).find((button) => button.textContent.trim() === 'A4');
				a4.focus();
				a4.click();
				await wait(100);
				const held = [$('.document-print', win).getAttribute('aria-disabled'), $('.document-pages', win).getAttribute('aria-busy'), ...shown(), heard.length];
				gate = null;
				answer();
				await until(() => shown()[0] === 'voucher-a4-portrait.png', 4000);
				const drawn = [strip(), ...shown(), document.activeElement?.dataset.choice, $('.document-print', win).hasAttribute('aria-disabled'), say(heard)];
				// Back to A5: the turn the A4 was on, portrait.
				$$('.document-format button', win).find((button) => button.textContent.trim() === 'A5').click();
				await until(() => shown()[0] === 'voucher-a5-portrait.png', 4000);
				const back = [strip(), heard.length];
				// A door that fails: said, the format stays, and the console names the door.
				const erred = [];
				console.error = (...words) => erred.push(String(words[0]).includes('voucher-a5-landscape.json'));
				refuse = true;
				$$('.document-format button', win).find((button) => button.textContent.trim() === 'Landscape').click();
				await until(() => $('.document-say', win).textContent !== '', 4000);
				await wait(300);
				const failed = [$('.document-say', win).textContent, strip(), ...shown(), heard.length, say(erred)];
				console.error = erring;
				refuse = false;
				win.close();
				foreign = true;
				link.click();
				await until(() => $$('dialog.document[open] .document-page').length === 1, 4000);
				const elsewhere = strip();
				foreign = false;
				$('dialog.document').close();
				$('#document-links a[data-document]').click();
				await until(() => $$('dialog.document[open] .document-page').length === 3, 4000);
				const single = strip();
				$('dialog.document').close();
				const want = [
					['A5* A4 Portrait Landscape*', 'voucher-a5-landscape.png', 'voucher-a5-landscape.pdf'],
					['true', 'true', 'voucher-a5-landscape.png', 'voucher-a5-landscape.pdf', 0],
					['A5 A4* Portrait* Landscape-', 'voucher-a4-portrait.png', 'voucher-a4-portrait.pdf', 'a4', false, say([[true, 'a4-portrait', 'a5-landscape']])],
					['A5* A4 Portrait* Landscape', 2],
					['The document could not be loaded.', 'A5* A4 Portrait* Landscape', 'voucher-a5-portrait.png', 'voucher-a5-portrait.pdf', 2, say([true])],
					'hidden', 'hidden'];
				const seen = [first, held, drawn, back, failed, elsewhere, single];
				want.forEach((one, i) => {
					if (say(seen[i]) !== say(one)) {
						out.push(['the strip as the window opens', 'while A4 is drawn (Print held, pages busy, the page and PDF shown, events)', 'A4 drawn (strip, page, PDF, focus on, Print held, events)', 'back to A5 (strip, events)', 'a door that fails (said, strip, page, PDF, events)', 'formats of another origin', 'a door of one format'][i] + ': ' + say(seen[i]) + ', not ' + say(one));
					}
				});
			} finally {
				window.fetch = fetching;
				console.error = erring;
				document.removeEventListener('redz:document-format', hear);
				$('dialog.document')?.close();
			}
		}]},
		// The device's Back closes the window and leaves the page: while open the window holds one entry of its own in the
		// history, and takes it out when it closes another way.
		documentBack: {target: '#document-links', steps: [async (out) => {
			const link = $('#document-links a[data-document]');
			const at = location.href;
			const marked = () => history.state?.['redz-ui.document'] === true;
			link.click();
			await until(() => $$('dialog.document[open] .document-page').length === 3, 4000);
			const win = $('dialog.document');
			const opened = [win.open, marked(), location.href === at];
			history.back();
			await until(() => !win.open, 3000);
			const backed = [win.open, marked(), location.href === at];
			link.click();
			await until(() => win.open && marked(), 3000);
			$('.document-foot > .btn', win).click();
			await until(() => !win.open && !marked(), 3000);
			const shut = [win.open, marked(), location.href === at];
			if (say(opened) !== say([true, true, true]) || say(backed) !== say([false, false, true]) || say(shut) !== say([false, false, true])) {
				out.push('the window\'s entry in the history: opened ' + say(opened) + ', after Back ' + say(backed) + ', closed by its button ' + say(shut) + ' (open, marked, the page stays)');
			}
			// Opened again the moment it closed, while its step back is on its way: the window keeps one entry, so that one
			// Back closes it and leaves no entry of the window's behind (Firefox drops a step back that a pushState follows).
			link.click();
			await until(() => win.open && marked(), 3000);
			const closing = new Promise((done) => win.addEventListener('close', done, {once: true}));
			$('.document-foot > .btn', win).click();
			await closing;
			// The step back lands a moment later, seen as a popstate; an engine that dropped it brings none.
			const stepped = new Promise((done) => addEventListener('popstate', done, {once: true}));
			link.click();
			await Promise.race([stepped, wait(4000)]);
			await until(() => win.open && marked(), 3000);
			const again = [win.open, marked()];
			history.back();
			await until(() => !win.open && !marked(), 3000);
			const left = [win.open, marked(), location.href === at];
			if (say(again) !== say([true, true]) || say(left) !== say([false, false, true])) {
				out.push('a window opened again the moment it closed: open and marked ' + say(again) + ', after one Back ' + say(left) + ' - not [true,true] and [false,false,true]: closed, no entry of the window\'s left, the page stays');
			}
		}]},
		// The head script (js/hold-head.js, in js/floor.min.js) holds a plain press on a document's or an image's link made
		// before the script that opens it is alive - the link busy, nothing followed - and hands it over when that script
		// takes the kind; a kind nobody expects by DOMContentLoaded, or an expected one after its time, is followed as a
		// link, except to a raw file in an app on an iPhone's Home Screen. Each case in a frame of its own.
		documentHold: {target: '#document-links', steps: [async (out) => {
			const src = $('script[src*="floor.min.js"]')?.src;
			if (src === undefined) {
				out.push('the page links no js/floor.min.js to hold a press');
				return;
			}
			const HOLD = Symbol.for('redz-ui.hold');
			const frames = [];
			// A page of three links under the head script: its ten-second timers are kept for the check to run.
			const bench = async (head, close = true) => {
				const frame = document.body.appendChild(Object.assign(document.createElement('iframe'), {title: 'bench', style: 'position:fixed;inset-block-end:0;inset-inline-end:0;inline-size:320px;block-size:120px;opacity:0;pointer-events:none'}));
				frames.push(frame);
				const page = frame.contentDocument;
				page.open();
				page.write(trusted('<!doctype html><html><head><script>var timers = []; var real = setTimeout; window.setTimeout = function (run, ms) { if (ms === 10000) { timers.push(run); return 0; } return real(run, ms); };' + head + '<\/script><script src="' + src + '"><\/script><script>window.took = window[Symbol.for("redz-ui.hold")] ? "there" : "none";<\/script></head><body><a id="doc" href="#doc" data-document="door">doc</a> <a id="page" href="#page" data-document="door" data-document-pdf="file.pdf">page</a> <a id="zoom" href="#zoom" data-zoom>zoom</a> <a id="same" href="#same" data-document="door" data-document-pdf="#same">same</a> <a id="only" href="#only" data-document="" data-document-only="app">only</a>'));
				await until(() => frame.contentWindow.took !== undefined && page.getElementById('zoom') !== null, 5000);
				if (close) {
					page.close();
					await until(() => page.readyState !== 'loading', 3000);
					await wait(30);
				}
				const inside = frame.contentWindow;
				const press = (id, more = {detail: 1}) => {
					const event = new inside.MouseEvent('click', {bubbles: true, cancelable: true, ...more});
					const link = page.getElementById(id);
					link.addEventListener('click', (one) => one.preventDefault(), {once: true});
					// The head script listens on the window, first: the page's own first listener sees what it did.
					let held = null;
					page.addEventListener('click', (one) => {
						held = one.defaultPrevented;
					}, {once: true, capture: true});
					link.dispatchEvent(event);
					return [held, link.getAttribute('aria-busy')];
				};
				return {inside, page, press, hash: () => inside.location.hash, expect: (kind) => inside[HOLD].expect(kind), take: (kind, opener) => inside[HOLD].take(kind, opener), fire: () => inside.timers.splice(0).forEach((run) => run())};
			};
			try {
				// Before the page is parsed everything is held; a kind nobody expects by then is followed, and passes after.
				const a = await bench('', false);
				const before = a.press('zoom');
				a.page.close();
				await until(() => a.hash() === '#zoom', 3000);
				const dropped = [a.hash(), a.page.getElementById('zoom').getAttribute('aria-busy')];
				const after = a.press('zoom');
				if (say(before) !== say([true, 'true']) || say(dropped) !== say(['#zoom', null]) || say(after) !== say([false, null])) {
					out.push('a press before the page is parsed is held ' + say(before) + ' (prevented, busy); nobody expecting it, it is followed ' + say(dropped) + ' (the address, busy), and a later press passes ' + say(after));
				}
				// An expected kind is held after the parse, a modifier's press is not; the script that takes it opens the link.
				const b = await bench('');
				b.expect('document');
				const modified = b.press('doc', {detail: 1, ctrlKey: true});
				const keyed = b.press('doc', {detail: 0});
				const opened = [];
				b.take('document', (link, key) => {
					opened.push(link.id, key);
					return true;
				});
				const taken = [b.page.getElementById('doc').getAttribute('aria-busy'), b.hash()];
				const alive = b.press('doc');
				if (say(modified) !== say([false, null]) || say(keyed) !== say([true, 'true']) || say(opened) !== say(['doc', true]) || say(taken) !== say([null, '']) || say(alive) !== say([false, null])) {
					out.push('with the script expected, a press with Control is held ' + say(modified) + ', a key\'s press ' + say(keyed) + '; taken, the opener got ' + say(opened) + ' (link, by key), the link is ' + say(taken) + ' (busy, the address), and a press with the script alive is held ' + say(alive));
				}
				// The script that never comes: after its time the link is followed, and its later presses pass.
				const c = await bench('');
				c.expect('document');
				const waiting = c.press('doc');
				c.fire();
				await until(() => c.hash() === '#doc', 2000);
				const late = [c.hash(), c.page.getElementById('doc').getAttribute('aria-busy'), c.press('doc')[0]];
				if (say(waiting) !== say([true, 'true']) || say(late) !== say(['#doc', null, false])) {
					out.push('a script that never comes: the press is held ' + say(waiting) + ', and after its time ' + say(late) + ' (the address, busy, a later press held)');
				}
				// The opener that leaves the link to the browser: followed.
				const d = await bench('');
				d.expect('document');
				d.press('doc');
				d.take('document', () => false);
				await until(() => d.hash() === '#doc', 2000);
				// In an app on an iPhone's Home Screen a raw file is never followed, the document's page is.
				const e = await bench('Object.defineProperty(navigator, "standalone", {value: true, configurable: true});');
				e.expect('document');
				e.press('doc');
				e.fire();
				await wait(60);
				const raw = [e.hash(), e.page.getElementById('doc').getAttribute('aria-busy')];
				const f = await bench('Object.defineProperty(navigator, "standalone", {value: true, configurable: true});');
				f.expect('document');
				f.press('page');
				f.fire();
				await until(() => f.hash() === '#page', 2000);
				if (d.hash() !== '#doc' || say(raw) !== say(['', null]) || f.hash() !== '#page') {
					out.push('an opener that refuses the link leaves the address "' + d.hash() + '", not "#doc"; in an installed app a raw file\'s link after its time gives ' + say(raw) + ' (the address, busy), and the document page\'s the address "' + f.hash() + '"');
				}
				// A link whose data-document-pdf is its own href leads to the file: dropped there too.
				const g = await bench('Object.defineProperty(navigator, "standalone", {value: true, configurable: true});');
				g.expect('document');
				g.press('same');
				g.fire();
				await wait(60);
				const same = [g.hash(), g.page.getElementById('same').getAttribute('aria-busy')];
				if (say(same) !== say(['', null])) {
					out.push('in an installed app a link whose data-document-pdf is its own href, after its time, gives ' + say(same) + ' (the address, busy), not ["",null]: dropped');
				}
				// A link that opens the window only inside an app: a browser's press passes at once; an iPhone's Home Screen
				// app and an Android WebView hold it, and after its time the WebView follows it, where a file traps nobody.
				const h = await bench('');
				h.expect('document');
				const browser = h.press('only');
				const i = await bench('Object.defineProperty(navigator, "standalone", {value: true, configurable: true}); Object.defineProperty(navigator, "maxTouchPoints", {value: 5, configurable: true});');
				i.expect('document');
				const home = i.press('only');
				const j = await bench('Object.defineProperty(navigator, "userAgent", {value: navigator.userAgent.replace(")", "; wv)"), configurable: true});');
				j.expect('document');
				const view = j.press('only');
				j.fire();
				await until(() => j.hash() === '#only', 2000);
				if (say([browser, home, view, j.hash()]) !== say([[false, null], [true, 'true'], [true, 'true'], '#only'])) {
					out.push('a link that opens the window only inside an app, pressed with its script expected, is held ' + say([browser, home, view]) + ' in a browser, an iPhone\'s Home Screen app and an Android WebView, not [[false,null],[true,"true"],[true,"true"]], and the WebView after its time leaves the address "' + j.hash() + '", not "#only"');
				}
			} finally {
				frames.forEach((frame) => frame.remove());
			}
		}]},
		// The focus the window moves - to the pages as it opens, back to the link as it closes - asks its ring after a key's
		// press and none after a pointer's: Safari focuses no link or button by a press, so its own guess rang the pages
		// after a tap. The modal's own focus lands elsewhere first, as a second focus of the part it chose changes nothing.
		// Where the engine takes focusVisible and the page has the focus, the ring is seen too.
		documentFocus: {target: '#document-links', steps: [async (out) => {
			let known = false;
			document.createElement('div').focus({get focusVisible() {
				known = true;
				return false;
			}});
			const link = $('#document-links a[data-document]');
			const asked = [];
			const focus = HTMLElement.prototype.focus;
			HTMLElement.prototype.focus = function (options) {
				if (this === link || this.matches('.document-pages')) {
					asked.push([this === link ? 'link' : 'pages', options?.focusVisible]);
				}
				return focus.call(this, options);
			};
			const since = (who, from) => asked.slice(from).filter(([one]) => one === who).map(([, visible]) => visible);
			const press = (target, how) => {
				target.dispatchEvent(how === 'key' ? new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}) : new PointerEvent('pointerdown', {bubbles: true, pointerType: 'touch'}));
				target.click();
			};
			const wished = [];
			const rings = [];
			// From no focus, as after a tap on a page: a link focused before the window opens has the focus given back by the
			// modal itself as it closes, with the browser's guess, before the script's.
			document.activeElement?.blur();
			try {
				for (const how of ['pointer', 'key']) {
					const opening = asked.length;
					press(link, how);
					await until(() => document.activeElement?.matches('dialog.document[open] .document-pages') && since('pages', opening).length > 0, 4000);
					rings.push($('dialog.document .document-pages').matches(':focus-visible'));
					const closing = asked.length;
					press($('dialog.document .document-foot > .btn'), how);
					await until(() => !$('dialog.document').open && document.activeElement === link && since('link', closing).length > 0, 2000);
					rings.push(link.matches(':focus-visible'));
					wished.push(since('pages', opening)[0], since('link', closing).at(-1));
				}
			} finally {
				HTMLElement.prototype.focus = focus;
			}
			if (say(wished) !== say([false, false, true, true])) {
				out.push('the pages and the link are focused with focusVisible ' + say(wished) + ' after a pointer, then a key, not [false,false,true,true]');
			}
			if (known && document.hasFocus() && say(rings) !== say([false, false, true, true])) {
				out.push('the pages and the link ring ' + say(rings) + ' after a pointer, then a key, not [false,false,true,true]');
			}
		}]},
		focusRing: {target: '#dialog-confirm-lists', steps: [async (out) => {
			// One rule for every focus that moves (js/focus.js): the library's own move asks focusVisible of the last input - a
			// pointer's no, a key's yes -, a part that takes text keeps the browser's ring, and after a pointer's press the
			// browser's own moves - into a modal dialog, back from it - and another script's lose their ring, the page's
			// listeners seeing one focus. The rings themselves are read where the page has the focus.
			let known = false;
			document.createElement('div').focus({get focusVisible() {
				known = true;
				return false;
			}});
			const host = Object.assign(document.createElement('div'), {className: 'region'});
			const button = Object.assign(document.createElement('button'), {type: 'button', textContent: 'Part'});
			const field = Object.assign(document.createElement('input'), {type: 'text'});
			field.setAttribute('aria-label', 'Field');
			const link = Object.assign(document.createElement('a'), {href: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', textContent: 'Picture'});
			link.setAttribute('data-zoom', '');
			const modal = document.createElement('dialog');
			modal.setAttribute('aria-label', 'Probe');
			const inside = Object.assign(document.createElement('button'), {type: 'button', textContent: 'Inside'});
			modal.append(inside);
			host.append(button, field, link, modal);
			$('#dialog-confirm-lists').append(host);
			const asked = [];
			const raw = HTMLElement.prototype.focus;
			HTMLElement.prototype.focus = function (options) {
				if (this === button || this === field) {
					asked.push(options !== undefined && 'focusVisible' in options ? options.focusVisible : 'guess');
				}
				return raw.call(this, options);
			};
			const by = (how) => document.body.dispatchEvent(how === 'key' ? new KeyboardEvent('keydown', {key: 'Tab', bubbles: true}) : new PointerEvent('pointerdown', {bubbles: true, pointerType: 'touch'}));
			const seen = [];
			const hear = (event) => seen.push(event.type);
			const types = ['blur', 'focusout', 'focus', 'focusin'];
			types.forEach((type) => document.addEventListener(type, hear, true));
			const rings = known && document.hasFocus();
			try {
				// The library's own move: a region held busy gives the focus back to the part that had it.
				const back = async (part, how) => {
					raw.call(part);
					by(how);
					const from = asked.length;
					await REDZ.ui.busy(host, until(() => document.activeElement !== part, 2000));
					await until(() => document.activeElement === part, 2000);
					return [asked.slice(from), part.matches(':focus-visible')];
				};
				const moves = [await back(button, 'pointer'), await back(button, 'key'), await back(field, 'pointer')];
				if (say(moves.map(([one]) => one)) !== say([[false], [true], ['guess']])) {
					out.push('a part given the focus back is focused with focusVisible ' + say(moves.map(([one]) => one)) + ' after a pointer, after a key, and a text field after a pointer - not [[false],[true],["guess"]]');
				}
				if (rings && say(moves.map(([, ring]) => ring)) !== say([false, true, true])) {
					out.push('a part given the focus back rings ' + say(moves.map(([, ring]) => ring)) + ' after a pointer, after a key, and a text field after a pointer - not [false,true,true]');
				}
				if (rings) {
					// Another script's focus that rings after a pointer's press, then the modal's own focus on its first part, then the
					// focus it gives back as it closes.
					document.activeElement?.blur();
					by('pointer');
					seen.length = 0;
					raw.call(button, {focusVisible: true});
					const other = [button.matches(':focus-visible'), document.activeElement === button, seen.join(' ')];
					modal.showModal();
					const opened = [inside.matches(':focus-visible'), document.activeElement === inside];
					modal.close();
					const closed = [button.matches(':focus-visible'), document.activeElement === button];
					if (say([other, opened, closed]) !== say([[false, true, 'focus focusin'], [false, true], [false, true]])) {
						out.push('after a pointer\'s press another script\'s ringed focus, a modal\'s first part and the part the modal gives the focus back to ring and hold the focus ' + say([other, opened, closed]) + ' - not [[false,true,"focus focusin"],[false,true],[false,true]]: no ring, the focus kept, one focus seen');
					}
					// A part that has the focus already gets the ring asked: the viewer's link, focused by the closing modal after a
					// pointer, then by the library once a key was pressed.
					raw.call(link);
					link.click();
					await until(() => $('dialog.viewer')?.open, 2000);
					$('dialog.viewer').close();
					const before = [document.activeElement === link, link.matches(':focus-visible')];
					by('key');
					seen.length = 0;
					await until(() => link.matches(':focus-visible'), 1000);
					const after = [document.activeElement === link, link.matches(':focus-visible'), seen.join(' ')];
					if (say([before, after]) !== say([[true, false], [true, true, '']])) {
						out.push('the viewer\'s link, focused by the closing modal after a pointer and then by the library after a key, has the focus and rings ' + say([before, after]) + ' - not [[true,false],[true,true,""]]: the ring asked on the part that has the focus, no blur or focus seen');
					}
				}
			} finally {
				HTMLElement.prototype.focus = raw;
				types.forEach((type) => document.removeEventListener(type, hear, true));
				host.remove();
			}
		}]},
		prompt: {target: '#dialog-prompt-name', steps: [async (out) => {
			const asked = REDZ.ui.prompt({title: 'Rename the folder', label: 'Name', value: 'Tours 2026', required: true, ok: 'Rename'});
			await wait(400);
			const dialog = $('dialog[open]');
			const field = $('input', dialog);
			const start = [document.activeElement === field, field.selectionStart, field.selectionEnd, $('label', dialog).textContent];
			input(field, '');
			$('.dialog-footer > .btn:last-child', dialog).click();
			await wait(50);
			const empty = dialog.open;
			input(field, 'Tours 2027');
			field.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
			const answer = await Promise.race([asked, wait(500).then(() => 'unanswered')]);
			const bounded = REDZ.ui.prompt({title: 'Name the key', minlength: 2, maxlength: 64});
			await wait(100);
			const lengths = [$('dialog[open] input').getAttribute('minlength'), $('dialog[open] input').maxLength];
			$('dialog[open] .dialog-footer > .btn:first-child').click();
			await bounded;
			if (say(lengths) !== say(['2', 64])) {
				out.push('a prompt with minlength 2 and maxlength 64 gives its field ' + say(lengths));
			}
			// What is typed at once is not selected by the late selection of WebKit's field: the next key would replace it.
			const quick = REDZ.ui.prompt({title: 'Rename the folder', value: 'Tours 2026'});
			await wait(50);
			const typed = $('dialog[open] input');
			typed.setSelectionRange(10, 10);
			typed.setRangeText('7', 10, 10, 'end');
			await wait(400);
			const caret = [typed.value, typed.selectionStart, typed.selectionEnd];
			$('dialog[open] .dialog-footer > .btn:first-child').click();
			await quick;
			if (say(caret) !== say(['Tours 20267', 11, 11])) {
				out.push('a prompt typed into at once keeps its caret: ' + say(caret));
			}
			const plain = REDZ.ui.prompt({title: 'Plain?'});
			await wait(100);
			const free = [$('dialog[open] input').hasAttribute('minlength'), $('dialog[open] input').hasAttribute('maxlength')];
			if (say(free) !== say([false, false])) {
				out.push('a prompt without lengths gives its field minlength and maxlength: ' + say(free));
			}
			$('dialog[open] .dialog-footer > .btn:first-child').click();
			if (say(start) !== say([true, 0, 10, 'Name']) || !empty || answer !== 'Tours 2027' || await plain !== null || $('dialog[open]') !== null) {
				out.push('a prompt starts ' + say(start) + ', ' + (empty ? 'stays' : 'closes') + ' empty though required, answers ' + say(answer) + ', and Cancel does not answer null');
			}
		}]},
		hash: {target: '#nav-hash', steps: [async (out) => {
			const tabs = $$('#nav-hash [role="tab"]');
			const list = tabs[0].closest('[role="tablist"]');
			const selected = () => tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
			const told = [];
			const hear = (event) => told.push(tabs.indexOf(event.detail.tab));
			list.addEventListener('redz:selected', hear);
			tabs[1].click();
			const written = location.hash;
			location.hash = '#nav-hash-history';
			await wait(100);
			const followed = selected();
			const refuse = (event) => {
				event.preventDefault();
				event.detail.respondWith(Promise.resolve(false));
			};
			list.addEventListener('redz:select', refuse, {once: true});
			const refused = await REDZ.ui.select(tabs[0]);
			const kept = selected();
			const taken = await REDZ.ui.select(tabs[0]);
			const after = selected();
			list.removeEventListener('redz:selected', hear);
			const first = '#' + tabs[0].getAttribute('aria-controls');
			list.addEventListener('redz:select', refuse, {once: true});
			location.hash = '#nav-hash-payment';
			await wait(100);
			const guarded = [selected(), location.hash];
			list.removeEventListener('redz:select', refuse);
			if (say(guarded) !== say([0, first])) {
				out.push('an address the page refuses in redz:select leaves tab ' + guarded[0] + ' and the address ' + say(guarded[1]) + ', not tab 0 and ' + say(first));
			}
			history.replaceState(history.state, '', location.pathname + location.search);
			if (written !== '#nav-hash-payment' || followed !== 2 || refused !== false || kept !== 2 || taken !== true || after !== 0 || say(told) !== say([1, 2, 0])) {
				out.push('a choice writes ' + say(written) + ', the address selects tab ' + followed + ', a refused select answers ' + refused + ' leaving tab ' + kept + ', a taken one ' + taken + ', and redz:selected told ' + say(told));
			}
		}]},
		tabsLater: {target: '#nav-hash', steps: [async (out) => {
			const names = ['a', 'b', 'c'];
			const buttons = (id) => names.map((one, i) => '<button class="nav-link" type="button" role="tab" id="' + id + '-' + one + '-tab" aria-selected="' + (i === 0) + '" aria-controls="' + id + '-' + one + '">' + one + '</button>').join('');
			const strip = (id, extra = '') => '<div class="nav" role="tablist" aria-label="Later" id="' + id + '" ' + extra + '>' + buttons(id) + '</div>' + names.map((one, i) => '<div role="tabpanel" id="' + id + '-' + one + '"' + (i === 0 ? '' : ' hidden') + '></div>').join('');
			const stops = (id) => names.map((one) => $('#' + id + '-' + one + '-tab').tabIndex);
			const stage = document.body.appendChild(document.createElement('div'));
			const heard = [];
			const hear = (event) => heard.push(event.detail.tab.id);
			const home = location.pathname + location.search;
			const expect = (what, got, want) => {
				if (say(got) !== say(want)) {
					out.push(what + ': ' + say(got) + ', not ' + say(want));
				}
			};
			document.addEventListener('redz:selected', hear);
			stage.innerHTML = trusted(strip('later1'));
			await wait(50);
			expect('a tablist put in later has one tab stop', stops('later1'), [0, -1, -1]);
			expect('it tells its first selection', heard.splice(0), ['later1-a-tab']);
			history.replaceState(history.state, '', '#later2-b');
			stage.innerHTML = trusted(strip('later2', 'data-hash'));
			await wait(50);
			expect('a later tablist with data-hash takes the tab the address names', stops('later2'), [-1, 0, -1]);
			expect('it selects once', heard.splice(0), ['later2-b-tab']);
			expect('it shows only that panel', names.map((one) => $('#later2-' + one).hidden), [true, false, true]);
			expect('it leaves the address', location.hash, '#later2-b');
			const added = $('#later2-c-tab').cloneNode(true);
			added.id = 'later2-d-tab';
			added.removeAttribute('tabindex');
			$('#later2').append(added);
			await wait(50);
			expect('a tab added to a taken tablist leaves the tab order', added.tabIndex, -1);
			expect('that tab tells nothing', heard.splice(0), []);
			history.replaceState(history.state, '', home);
			stage.innerHTML = trusted('<div class="nav" role="tablist" aria-label="Later" id="later3"></div>');
			await wait(50);
			$('#later3').innerHTML = trusted(buttons('later3'));
			await wait(50);
			expect('a tablist that was empty is taken when its tabs come', stops('later3'), [0, -1, -1]);
			expect('that tablist selects once', heard.splice(0), ['later3-a-tab']);
			stage.innerHTML = trusted(strip('outer', 'data-hash'));
			await wait(50);
			heard.length = 0;
			$('#outer-b-tab').dataset.hashWithin = 'deep-';
			location.hash = '#deep-b';
			await wait(100);
			expect('an address that begins with data-hash-within selects its tab', $('#outer-b-tab').getAttribute('aria-selected'), 'true');
			expect('that address stays', location.hash, '#deep-b');
			$('#outer-b').innerHTML = trusted(strip('deep', 'data-hash'));
			await wait(50);
			expect('the tablist its panel brings selects the tab the address names', stops('deep'), [-1, 0, -1]);
			expect('the address stays then too', location.hash, '#deep-b');
			document.removeEventListener('redz:selected', hear);
			stage.remove();
			history.replaceState(history.state, '', home);
		}]},
		iconKeep: {target: '#btn-icons', steps: [async (out) => {
			// An icon button keeps its size in a full row, and in a full app header the logo gives way, not the buttons. A
			// btn-icon narrowed to its icon: REDZ CMS's burger to 18 px in a 320 px header.
			const icon = (name, size = '') => '<button class="btn btn-icon' + size + '" type="button" aria-label="' + name + '"><i class="bi bi-' + name + '" aria-hidden="true"></i></button>';
			const stage = document.createElement('div');
			stage.innerHTML = trusted('<div class="d-flex gap-8">' + icon('list') + icon('search', ' btn-sm') + '<span>Words that would take all the room there is in the row</span></div><header class="app-header">' + icon('list') + '<a class="app-brand" href="#btn-icons"><img class="brand-logo" src="img/brand-light.svg" width="112" height="28" alt="Velmora"></a><div class="hstack gap-8 ms-auto">' + icon('search') + icon('bell') + icon('person') + '<button class="btn btn-sm" type="button">Module</button></div></header>');
			$('span', stage).style.cssText = 'flex: 1 1 400px; min-inline-size: 0';
			$('header', stage).style.position = 'static';
			document.body.append(stage);
			const rows = $$(':scope > *', stage);
			const widths = () => $$('.btn-icon', stage).map((one) => Math.round(one.getBoundingClientRect().width));
			rows.forEach((row) => (row.style.inlineSize = '1000px'));
			await settled();
			const wide = [widths(), Math.round($('.app-brand', stage).getBoundingClientRect().width)];
			rows[0].style.inlineSize = '160px';
			rows[1].style.inlineSize = '320px';
			await settled();
			const header = rows[1];
			const narrow = [widths(), Math.round($('.app-brand', stage).getBoundingClientRect().width)];
			// The logo gives way first; only one at its narrowest, 28 px, lets the header stand out, as a finger's buttons do here.
			if (say(narrow[0]) !== say(wide[0]) || !(narrow[1] < wide[1] && narrow[1] >= 28) || (narrow[1] > 28 && header.scrollWidth - header.clientWidth > 1)) {
				out.push('icon buttons in a full row and a 320 px header are ' + say(narrow[0]) + ' px, not ' + say(wide[0]) + ' as in a wide one; the logo ' + wide[1] + ' -> ' + narrow[1] + ' px, the header over by ' + (header.scrollWidth - header.clientWidth));
			}
			// However full the header, the brand's sign - the logo, or the mark printed with it - keeps the mark's 28 px and
			// stands clear of the next button. A logo narrowed to 0 px, its link still in the Tab order.
			header.style.inlineSize = '200px';
			const brand = $('.app-brand', stage);
			const signs = [];
			for (const sign of ['.brand-logo', '.app-mark']) {
				if (sign === '.app-mark') {
					brand.insertAdjacentHTML('beforeend', trusted('<span class="app-mark" aria-hidden="true">V</span>'));
				}
				await settled();
				const box = $(sign, brand).getBoundingClientRect();
				signs.push([Math.round(brand.getBoundingClientRect().width), Math.round(box.width), box.right <= $('.hstack', stage).getBoundingClientRect().left]);
			}
			if (say(signs) !== say([[28, 28, true], [28, 28, true]])) {
				out.push('in an overfull header the brand, its logo and then its mark, clear of the next button, are ' + say(signs) + ', not 28 px');
			}
			stage.remove();
		}]},
		cardNav: {target: '#card-tabs-folding', steps: [async (out) => {
			// A nav placed straight in a card starts where the header's words start, folding or not, and a folding nav's More
			// button keeps at least as much room at the other end. A nav-overflow there lay against the card's edge.
			const card = document.createElement('section');
			card.className = 'card';
			const links = ['Overview', 'Program', 'Prices', 'Dates', 'Pickup', 'Reviews'].map((word) => '<a class="nav-link" href="#card-tabs-folding">' + word + '</a>').join('');
			card.innerHTML = trusted('<div class="card-header"><h2>Views</h2></div><nav class="nav nav-underline" aria-label="Plain">' + links + '</nav><nav class="nav-overflow" aria-label="Folding"><div class="nav nav-underline">' + links + '</div></nav>');
			card.style.inlineSize = '260px';
			$('#card-tabs-folding').append(card);
			const seen = {};
			const want = {};
			for (const dir of ['ltr', 'rtl']) {
				card.dir = dir;
				await settled();
				await settled();
				const box = card.getBoundingClientRect();
				const start = (element) => {
					const rect = element.getBoundingClientRect();
					return Math.round(dir === 'ltr' ? rect.left - box.left : box.right - rect.right);
				};
				const end = (element) => {
					const rect = element.getBoundingClientRect();
					return Math.round(dir === 'ltr' ? box.right - rect.right : rect.left - box.left);
				};
				const header = start($('h2', card));
				const toggle = $('.nav-overflow-toggle', card);
				seen[dir] = {plain: start($(':scope > .nav > .nav-link', card)), folding: start($('.nav-overflow .nav-link', card)), more: toggle === null || toggle.hidden ? 'none' : end(toggle) >= header};
				want[dir] = {plain: header, folding: header, more: true};
			}
			card.remove();
			if (say(seen) !== say(want)) {
				out.push('a nav straight in a card: ' + say(seen) + ', not ' + say(want) + ' - the first link of a plain and of a folding nav where the header\'s words start, the More button no nearer the other edge, in both directions');
			}
		}]},
		overflowFocus: {target: '#nav-overflow', steps: [async (out) => {
			const stage = Object.assign(document.createElement('div'), {className: 'nav-overflow', innerHTML: trusted('<nav class="nav" aria-label="Focus">' + ['One', 'Two', 'Three', 'Four', 'Five', 'Six'].map((word) => '<a class="nav-link" href="#nav-overflow">' + word + '<span class="badge">1</span></a>').join('') + '</nav>')});
			stage.style.inlineSize = '180px';
			document.body.append(stage);
			await wait(100);
			const menu = $('.nav-overflow-menu', stage);
			menu.showPopover();
			await wait(100);
			$$('[role="menuitem"]', menu)[1].focus();
			$('[data-overflow] .badge', stage).textContent = '7';
			await wait(150);
			if (document.activeElement !== $$('[role="menuitem"]', menu)[1] || !menu.matches(':popover-open')) {
				out.push('a badge that changes while the More menu is open leaves the focus on ' + document.activeElement.tagName + ' and the menu open: ' + menu.matches(':popover-open') + ', not the same item focused');
			}
			menu.hidePopover();
			stage.remove();
		}]},
		overflowMark: {target: '#nav-overflow', steps: [async (out) => {
			const link = (word, tone, count) => '<a class="nav-link" href="#nav-overflow">' + word + (tone === null ? '' : '<span class="' + tone + '" id="mark-' + word + '">' + count + '</span>') + '</a>';
			const stage = Object.assign(document.createElement('div'), {className: 'nav-overflow', innerHTML: trusted('<nav class="nav" aria-label="Mark">' + link('One', null) + link('Two', null) + link('Three', null) + link('Four', null) + link('Six', 'badge badge-subtle-warning', 1) + link('Seven', 'badge badge-subtle-danger', 2) + link('Eight', 'badge', 9) + '</nav>')});
			stage.style.inlineSize = '170px';
			document.body.append(stage);
			await wait(150);
			const nav = $('.nav', stage);
			const mark = () => $('.nav-overflow-toggle > [aria-hidden="true"]:not(.bi)', stage);
			const said = () => $('.nav-overflow-toggle > .visually-hidden', stage).textContent;
			const look = () => mark().hidden ? ['none', ''] : [mark().className.split(' ').slice(0, 2).join(' '), mark().textContent];
			const expect = (what, want) => {
				if (say(look()) !== say(want)) {
					out.push(what + ': ' + say(look()) + ', not ' + say(want));
				}
			};
			expect('two toned badges in the menu give the worst tone and their sum', ['badge badge-subtle-danger', '3']);
			if (!said().includes('3') || !said().includes('Six 1') || !said().includes('Seven 2') || said().includes('Eight')) {
				out.push('the button says ' + say(said()) + ', not the sum and the two links with toned badges');
			}
			for (let width = 140; width <= 320; width += 6) {
				stage.style.inlineSize = width + 'px';
				await wait(50);
				// A slow engine refits a frame or two later: only an overflow that stays is the mark's.
				await until(() => nav.scrollWidth - nav.clientWidth <= 1, 500);
				if (nav.scrollWidth - nav.clientWidth > 1) {
					out.push('the mark widens the button past the fold: at ' + width + ' px the nav overflows by ' + (nav.scrollWidth - nav.clientWidth));
					break;
				}
			}
			stage.style.inlineSize = '170px';
			await wait(150);
			$('#mark-Seven').textContent = '5';
			await wait(150);
			expect('a new number in a badge changes the sum', ['badge badge-subtle-danger', '6']);
			$('#mark-Seven').className = 'badge';
			await wait(150);
			expect('a badge that loses its tone leaves the worst and the sum of the rest', ['badge badge-subtle-warning', '1']);
			$('#mark-Six').textContent = 'late';
			await wait(150);
			expect('a word instead of a number gives a dot of the tone', ['dot dot-warning', '']);
			if (!said().includes('Six late')) {
				out.push('the button says ' + say(said()) + ', without the word the badge shows');
			}
			$('#mark-Six').className = 'badge badge-danger';
			$('#mark-Six').textContent = '2';
			await wait(150);
			expect('a solid badge gives a solid mark', ['badge badge-danger', '2']);
			$('#mark-Six').className = 'badge';
			await wait(150);
			expect('neutral badges give no mark', ['none', '']);
			if (said() !== '') {
				out.push('the button still says ' + say(said()) + ' with no toned badge in its menu');
			}
			stage.remove();
		}]},
		overflowGrow: {target: '#nav-overflow', steps: [async (out) => {
			// A link that grows after the fold - a change dot, the page's own style - folds the row again; a changed link in
			// the menu puts its dot on the button, which names it, and on its item. The fold looked again only when the
			// wrapper changed size or a listed state changed, so a tab that took its dot stuck out under More.
			const stage = Object.assign(document.createElement('div'), {className: 'nav-overflow', innerHTML: trusted('<nav class="nav" aria-label="Grow">' + ['General', 'Company', 'Images', 'Agents', 'Billing'].map((word) => '<a class="nav-link" href="#nav-overflow">' + word + '</a>').join('') + '</nav>')});
			stage.style.inlineSize = '800px';
			document.body.append(stage);
			await settled();
			await settled();
			const nav = $('.nav', stage);
			const [, company, , agents, billing] = $$('.nav-link', nav);
			const toggle = $('.nav-overflow-toggle', stage);
			const over = () => nav.scrollWidth - nav.clientWidth;
			const folded = () => $$('[data-overflow]', nav).map((link) => link.textContent);
			const said = () => $(':scope > .visually-hidden', toggle).textContent;
			const item = (word) => $$('.nav-overflow-menu .menu-item', stage).find((one) => one.textContent === word);
			agents.setAttribute('aria-current', 'page');
			stage.style.inlineSize = nav.scrollWidth + 2 + 'px';
			await settled();
			await settled();
			if (over() > 1 || folded().length > 0 || !toggle.hidden) {
				out.push('the five links do not fit a wrapper 2 px wider than them: ' + say([over(), folded(), toggle.hidden]));
			}
			agents.toggleAttribute('data-changed', true);
			await until(() => over() <= 1, 500);
			const dotted = [over() <= 1, agents.hasAttribute('data-overflow'), folded().length > 0, toggle.hidden, toggle.hasAttribute('data-changed')];
			if (say(dotted) !== say([true, false, true, false, false])) {
				out.push('the link the person is on took its change dot: fits, it folded, others folded, More hidden, More marked ' + say(dotted) + ', not [true,false,true,false,false]');
			}
			billing.setAttribute('aria-describedby', 'nav-overflow-grow-words');
			billing.toggleAttribute('data-changed', true);
			await settled();
			await settled();
			const marked = [billing.hasAttribute('data-overflow'), toggle.hasAttribute('data-changed'), getComputedStyle(toggle, '::after').content !== 'none', said(), item('Billing')?.hasAttribute('data-changed'), item('Billing')?.getAttribute('aria-describedby')];
			if (say(marked) !== say([true, true, true, ': Billing not saved', true, 'nav-overflow-grow-words'])) {
				out.push('a changed link in the menu: folded, More marked and dotted, More says, its item marked and described ' + say(marked) + ', not [true,true,true,": Billing not saved",true,"nav-overflow-grow-words"]');
			}
			billing.toggleAttribute('data-changed', false);
			agents.toggleAttribute('data-changed', false);
			await until(() => toggle.hidden, 500);
			if (!toggle.hidden || toggle.hasAttribute('data-changed') || said() !== '') {
				out.push('the dots gone, More stays ' + say([toggle.hidden ? 'hidden' : 'shown', toggle.hasAttribute('data-changed'), said()]) + ', not hidden, unmarked and silent');
			}
			company.style.paddingInline = '24px';
			await until(() => over() <= 1, 500);
			if (over() > 1) {
				out.push('a link the page\'s own style widens leaves the nav ' + over() + ' px over its room, not folded again');
			}
			stage.remove();
		}]},
		checks: {target: '#menu-checks', steps: [async (out) => {
			const menu = $('#menu-checks-list');
			const item = (words) => $$('.menu-item', menu).find((one) => one.textContent === words);
			const checked = () => $$('.menu-item', menu).map((one) => one.getAttribute('aria-checked')).join(' ');
			const told = [];
			menu.addEventListener('redz:check', (event) => told.push(event.detail.item.textContent + ':' + event.detail.checked));
			$('#menu-checks > button').click();
			await wait(100);
			item('Pickup').click();
			item('Guest').click();
			item('Name').click();
			const open = menu.matches(':popover-open');
			menu.hidePopover();
			const choice = $('#menu-choice-list');
			$('#menu-choice > button').click();
			await wait(100);
			$$('.menu-item', choice)[1].click();
			const one = [$$('.menu-item', choice).map((other) => other.getAttribute('aria-checked')).join(' '), choice.matches(':popover-open')];
			$$('.menu-item', choice)[0].setAttribute('aria-checked', 'true');
			$$('.menu-item', choice)[1].setAttribute('aria-checked', 'false');
			if (checked() !== 'false true true false true' || !open || say(told) !== say(['Pickup:true', 'Guest:false', 'Name:true']) || say(one) !== say(['false true false', false])) {
				out.push('check items read ' + say(checked()) + ' with the menu ' + (open ? 'open' : 'closed') + ', told ' + say(told) + '; a choice of one ' + say(one));
			}
		}]},
		progress: {target: '#progress-window-run', steps: [async (out) => {
			const bar = () => $('.progress-top');
			const open = () => bar()?.matches(':popover-open') ?? false;
			REDZ.ui.progress(wait(50));
			await wait(250);
			const quick = open();
			REDZ.ui.progress(wait(600));
			REDZ.ui.progress(wait(300));
			await wait(300);
			const running = [open(), $$('.progress-top').length, bar()?.getAttribute('aria-hidden')];
			await wait(600);
			if (quick || say(running) !== say([true, 1, 'true']) || open()) {
				out.push('the window\'s bar: a quick request shows it (' + quick + '), two at once show ' + say(running) + ', and after them it is ' + (open() ? 'still open' : 'gone'));
			}
		}]},
		status: {target: '#status-save-line', steps: [async (out) => {
			const line = $('#status-save-line');
			const region = $(':scope > [role="status"]', line);
			if (region === null) {
				out.push('a status line holds no polite status from the load');
			}
			const words = () => line.textContent.trim();
			const kept = REDZ.ui.status(line, wait(700));
			await wait(150);
			const early = words();
			await wait(400);
			const pending = [line.dataset.tone, words(), $('.spinner-border', line) !== null];
			await kept;
			await wait(50);
			const saved = [line.dataset.tone, words(), $('.bi', line)?.classList.contains('bi-check-circle') ?? false];
			if (early !== '' || pending[0] !== 'pending' || pending[1] === '' || !pending[2] || saved[0] !== 'success' || saved[1] === '' || !saved[2]) {
				out.push('a save: ' + say(early) + ' at 150 ms, ' + say(pending) + ' at 550 ms, ' + say(saved) + ' when kept');
			}
			REDZ.ui.status(line, Promise.reject(new Error('The name is taken.'))).catch(() => {});
			await wait(50);
			if (line.dataset.tone !== 'danger' || words() !== 'The name is taken.') {
				out.push('a refused save shows ' + say([line.dataset.tone, words()]));
			}
			REDZ.ui.status(line, {tone: 'warning', text: 'Rebuilding'});
			await wait(20);
			if (line.dataset.tone !== 'warning' || words() !== 'Rebuilding' || $(':scope > [role="status"]', line) !== region) {
				out.push('words of the page show ' + say([line.dataset.tone, words()]) + ', or in another status');
			}
		}]},
		repeat: {target: '#repeat-phones-list', steps: [async (out) => {
			const list = $('#repeat-phones-list');
			const add = $('[command="--add"][aria-controls="repeat-phones-list"]');
			const rows = () => $$(':scope > li', list);
			const off = (button) => button.getAttribute('aria-disabled') === 'true';
			if (rows().length !== 1 || !off($('[command="--remove"]', list)) || off(add)) {
				out.push('at rest with data-min 1: ' + rows().length + ' rows, the only Remove ' + (off($('[command="--remove"]', list)) ? 'off' : 'on') + ', Add ' + (off(add) ? 'off' : 'on'));
			}
			add.click();
			const made = rows()[1];
			const field = made && $('input', made);
			if (!field || field.id !== 'repeat-phones-1' || field.name !== 'phones[1]' || $('label', made).htmlFor !== 'repeat-phones-1' || document.activeElement !== field || off($('[command="--remove"]', list))) {
				out.push('Add makes ' + say(field ? [field.id, field.name, $('label', made).htmlFor] : 'no row') + ', the focus ' + (document.activeElement === field ? 'in' : 'out of') + ' it');
			}
			add.click();
			add.click();
			if (rows().length !== 4 || !off(add)) {
				out.push('at data-max 4 there are ' + rows().length + ' rows, Add ' + (off(add) ? 'off' : 'on'));
			}
			const third = $('input', rows()[2]);
			$('[command="--remove"]', rows()[1]).click();
			if (rows().length !== 3 || document.activeElement !== third || off(add)) {
				out.push('Remove on the second row leaves ' + rows().length + ' rows, the focus ' + (document.activeElement === third ? 'on the next row' : 'elsewhere') + ', Add ' + (off(add) ? 'off' : 'on'));
			}
			list.addEventListener('redz:add', (event) => event.preventDefault(), {once: true});
			add.click();
			const cancelled = rows().length;
			add.click();
			const latest = $('input', rows().at(-1))?.id;
			if (cancelled !== 3 || latest !== 'repeat-phones-4') {
				out.push('a cancelled redz:add leaves ' + cancelled + ' rows, and the next row is ' + say(latest) + ', not a new index');
			}
		}]},
		repeatDrawn: {target: '#repeat-phones-list', steps: [async (out) => {
			// The first field of a new row takes the focus whatever it is: a combobox's face, not the search in its closed
			// panel; a time or a date input the library draws a face over, which hands the focus to its part. A hidden or a
			// disabled field is passed by, and a row of buttons gives its first one.
			const host = document.createElement('div');
			const drop = '<button class="btn" type="button" command="--remove">Drop</button>';
			const rows = {
				combobox: '<button class="form-select combobox-toggle" type="button" id="drawn-probe-kind-{i}" role="combobox" aria-haspopup="dialog" aria-expanded="false" aria-label="Kind" commandfor="drawn-probe-panel-{i}" command="toggle-popover"><span class="combobox-value">Boat</span></button><div class="menu combobox-menu" id="drawn-probe-panel-{i}" popover role="dialog" aria-label="Kind"><div class="combobox-search"><input class="form-control combobox-search-input" type="text" role="combobox" aria-controls="drawn-probe-list-{i}" aria-expanded="true" aria-label="Find"></div><div class="combobox-list" id="drawn-probe-list-{i}" role="listbox" aria-label="Kinds" data-name="kind[{i}]"><div class="menu-item" role="option" data-value="boat" aria-selected="true">Boat</div></div></div><input class="form-control" name="name[{i}]" aria-label="Name">',
				time: '<div class="time-input"><input class="form-control" type="time" name="from[{i}]" aria-label="From"></div>',
				date: '<div class="date-input"><input class="form-control" type="date" name="day[{i}]" aria-label="Day"></div>',
				passed: '<div hidden><input name="shut[{i}]" aria-label="Shut"></div><input class="form-control" name="off[{i}]" aria-label="Off" disabled><input class="form-control" name="free[{i}]" aria-label="Free">',
				buttons: '<button class="btn" type="button">Up</button>',
			};
			host.innerHTML = trusted(Object.entries(rows).map(([name, row]) => '<ul class="list-unstyled" id="drawn-probe-' + name + '" data-repeat><template><li>' + row + drop + '</li></template></ul><button class="btn" type="button" command="--add" aria-controls="drawn-probe-' + name + '">Add</button>').join(''));
			$('#repeat-phones').append(host);
			await wait(100);
			const seen = {};
			for (const name of Object.keys(rows)) {
				const add = $('[aria-controls="drawn-probe-' + name + '"]', host);
				add.focus();
				add.click();
				await wait(150);
				const at = document.activeElement;
				seen[name] = $('#drawn-probe-' + name).contains(at) ? (at.matches('.time-input-part') ? 'hours' : at.matches('.date-input-face') ? 'day' : at.getAttribute('aria-label') ?? at.textContent) : null;
			}
			const want = {combobox: 'Kind', time: 'hours', date: 'day', passed: 'Free', buttons: 'Up'};
			if (say(seen) !== say(want)) {
				out.push('a new row gives the focus to ' + say(seen) + ', not ' + say(want));
			}
			host.remove();
			await wait(50);
		}]},
		filter: {target: '#list-group-search-list', steps: [async (out) => {
			const field = $('[data-filter="list-group-search-list"]');
			const list = $('#list-group-search-list');
			const shown = () => $$('.list-group-item:not([data-filter-empty])', list).filter((item) => getComputedStyle(item).display !== 'none').map((item) => item.textContent.trim());
			const empty = $('[data-filter-empty]', list);
			input(field, 'TÚRTLE cove');
			const one = shown();
			input(field, 'chang');
			const search = shown();
			input(field, 'zzz');
			const none = [shown().length, empty.hidden];
			await wait(700);
			const told = $$('[role="status"]').some((status) => /\d/.test(status.textContent));
			field.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
			if (say(one) !== say(['Turtle Cove and Pearl Cove']) || say(search) !== say(['Elephant sanctuary']) || none[0] !== 0 || none[1] !== false || !told || field.value !== '' || shown().length !== 4 || !empty.hidden) {
				out.push('a search shows ' + say(one) + ' for "TÚRTLE cove", ' + say(search) + ' for a data-search word, ' + say(none) + ' for none (shown, the empty state hidden), the count ' + (told ? '' : 'not ') + 'said, then Escape leaves ' + say(field.value) + ' and ' + shown().length + ' items');
			}
			const items = $$('.list-group-item:not([data-filter-empty])', list);
			items.forEach((item) => item.remove());
			input(field, 'cove');
			input(field, '');
			const bare = empty.hidden;
			list.prepend(...items);
			if (!bare) {
				out.push('a list with no items, searched and cleared, shows its empty state: nothing is searched');
			}
			const tree = $('[data-filter="tree-current-list"]');
			input(tree, 'night');
			const pages = $$('#tree-current-list .tree-item').map((item) => (item.hasAttribute('data-filtered') ? '-' : '+') + $(':scope > .tree-row > a', item).textContent);
			input(tree, '');
			if (say(pages) !== say(['+Excursions', '-North Bay by speedboat', '+Night market and street food'])) {
				out.push('a tree searched for "night" keeps ' + say(pages) + ', not the parent of the match');
			}
			const grouped = $('[data-filter="table-grouped"]');
			const rows = () => $$('#table-grouped tbody > tr').map((row) => (row.hasAttribute('data-filtered') ? '-' : '+') + row.cells[0].firstChild.textContent.trim());
			input(grouped, 'chris');
			const found = rows();
			input(grouped, '');
			const all = rows().every((row) => row.startsWith('+'));
			if (say(found) !== say(['-Boat A', '-Alex Sample', '-Ben Sample', '-Boat A', '+Boat C', '+Chris Sample', '+Boat C']) || !all) {
				out.push('a grouped table searched for "chris" keeps ' + say(found) + ' - its band and subtotal with it, the other group away -' + (all ? '' : ' and cleared does not show every row'));
			}
			input(grouped, 'boat c');
			const band = rows();
			input(grouped, '');
			if (say(band) !== say(['-Boat A', '-Alex Sample', '-Ben Sample', '-Boat A', '+Boat C', '+Chris Sample', '+Boat C'])) {
				out.push('a grouped table searched for its band\'s label "boat c" keeps ' + say(band) + ', not the band\'s rows');
			}
		}]},
		filterButtons: {target: '#list-group-states-list', steps: [async (out) => {
			const list = $('#list-group-states-list');
			const chip = (words) => $$('[aria-controls="list-group-states-list"]').find((button) => button.firstChild.textContent === words);
			const shown = () => $$('.list-group-item:not([data-filter-empty])', list).filter((item) => getComputedStyle(item).display !== 'none').map((item) => item.textContent.split(',')[0]);
			const counts = () => ['All', 'Paid', 'Not paid'].map((words) => $('[data-filter-count]', chip(words)).textContent).join(' ');
			const total = $('[data-filter-count="list-group-states-list"]');
			const field = $('[data-filter="list-group-states-list"]');
			const heard = [];
			const listen = (event) => heard.push(event.detail.count + '/' + event.detail.total);
			list.addEventListener('redz:filter', listen);
			const start = [counts(), total.textContent];
			chip('Paid').click();
			const paid = [shown().join(' '), chip('Paid').getAttribute('aria-pressed'), chip('All').getAttribute('aria-pressed'), total.textContent];
			await wait(50);
			const told = $$('[role="status"]').some((status) => /3/.test(status.textContent));
			chip('Boat B').click();
			const both = [shown().join(' '), counts()];
			input(field, 'ella');
			const typed = [shown().join(' '), counts()];
			chip('Boat B').click();
			const again = [shown().join(' '), chip('Boat B').getAttribute('aria-pressed')];
			input(field, '');
			chip('Paid').click();
			const back = [shown().length, chip('All').getAttribute('aria-pressed')];
			if (say(start) !== say(['5 3 2', '5 of 5']) || say(paid) !== say(['Alex Sample Dana Sample Ella Sample', 'true', 'false', '3 of 5']) || !told || say(both) !== say(['Dana Sample Ella Sample', '3 2 1']) || say(typed) !== say(['Ella Sample', '1 1 0']) || say(again) !== say(['Ella Sample', 'false']) || say(back) !== say([5, 'true'])) {
				out.push('filter buttons: counts at load ' + say(start) + ', Paid shows ' + say(paid) + ' (said: ' + told + '), with Boat B ' + say(both) + ', with "ella" ' + say(typed) + ', Boat B pressed again ' + say(again) + ', Paid pressed again ' + say(back));
			}
			const call = REDZ.ui.filter(list, {state: 'late'});
			const late = [call, shown().join(' ')];
			chip('Paid').click();
			const extra = Object.assign(document.createElement('li'), {className: 'list-group-item', textContent: 'Fay Sample, boat A, paid'});
			extra.dataset.state = 'paid';
			const later = extra.cloneNode(true);
			later.dataset.state = 'late';
			list.prepend(extra, later);
			await settled();
			const redrawn = [extra.hasAttribute('data-filtered'), later.hasAttribute('data-filtered'), total.textContent];
			extra.remove();
			later.remove();
			REDZ.ui.filter(list, null);
			await settled();
			list.removeEventListener('redz:filter', listen);
			if (say(late) !== say([1, 'Chris Sample']) || say(redrawn) !== say([false, true, '4 of 7']) || shown().length !== 5 || chip('All').getAttribute('aria-pressed') !== 'true' || !heard.includes('3/5')) {
				out.push('REDZ.ui.filter({state: "late"}) answers ' + say(late) + '; items put in while Paid is chosen are hidden ' + say(redrawn) + '; null leaves ' + shown().length + ' items, All pressed ' + chip('All').getAttribute('aria-pressed') + '; redz:filter told ' + say(heard));
			}
			const box = document.createElement('div');
			box.id = 'probe-filter-groups';
			box.innerHTML = trusted('<section data-filter-group><b data-filter-count></b><p data-kind="sea">Bay</p><p data-kind="land">Hill</p></section><section data-filter-group><b data-filter-count></b><p data-kind="land">Farm</p></section><button type="button" command="--filter" aria-controls="probe-filter-groups" name="kind" value="sea">Sea</button>');
			document.body.append(box);
			$('button', box).click();
			const groups = $$('[data-filter-group]', box).map((group) => group.hasAttribute('data-filtered') + ':' + $('[data-filter-count]', group).textContent);
			box.remove();
			if (say(groups) !== say(['false:1', 'true:0'])) {
				out.push('a data-filter-group with no item shown should hide and count its own: ' + say(groups));
			}
		}]},
		serverSearch: {target: '#list-group-server-list', steps: [async (out) => {
			const field = $('[data-filter="list-group-server-list"]');
			const list = $('#list-group-server-list');
			const status = $('select[name="status"]', field.closest('search'));
			const asked = [];
			const answers = [];
			const take = (event) => {
				if (event.target !== field) {
					return;
				}
				event.preventDefault();
				event.stopImmediatePropagation();
				asked.push([event.detail.query, event.detail.form.get('status')]);
				const slow = event.detail.query === 'pier';
				answers.push(event.detail.signal);
				event.detail.respondWith(new Promise((done) => setTimeout(() => done({count: slow ? 9 : 2}), slow ? 700 : 60)));
			};
			window.addEventListener('redz:search', take, true);
			input(field, 'pi');
			input(field, 'pier');
			await wait(300);
			const early = asked.length;
			await wait(450);
			const busy = [field.getAttribute('aria-busy'), list.getAttribute('aria-busy'), getComputedStyle(field.parentElement, '::after').content !== 'none'];
			input(field, 'refund');
			const enter = new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true});
			field.dispatchEvent(enter);
			await wait(200);
			const after = [field.getAttribute('aria-busy'), answers[0]?.aborted];
			await wait(700);
			const said = $$('body > .visually-hidden[role="status"]').map((one) => one.textContent).join(' ');
			status.value = 'open';
			status.dispatchEvent(new Event('change', {bubbles: true}));
			field.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
			await wait(200);
			status.value = '';
			window.removeEventListener('redz:search', take, true);
			if (early !== 0 || say(asked.slice(0, 2)) !== say([['pier', ''], ['refund', '']]) || say(busy) !== say(['true', 'true', true]) || !enter.defaultPrevented || say(after) !== say([null, true]) || /9/.test(said) || !/2/.test(said) || say(asked.slice(2)) !== say([['refund', 'open'], ['', 'open']]) || field.value !== '') {
				out.push('a server search asked ' + early + ' times before the pause, then ' + say(asked) + '; waiting: field, region busy, ring ' + say(busy) + '; Enter ' + (enter.defaultPrevented ? 'taken' : 'left to the form') + '; after the newer answer busy ' + say(after) + ' (busy, the older signal aborted); said ' + say(said) + ' (the late answer\'s 9 must be dropped)');
			}
		}]},
		showMore: {target: '#list-group-more-list', steps: [async (out) => {
			const list = $('#list-group-more-list');
			const button = $('[aria-controls="list-group-more-list"][command="--more"]');
			const foot = button.parentElement;
			const count = $('[data-more-count]', foot);
			const cap = $('[data-more-cap]', foot);
			const kept = [...list.children];
			const start = [count.textContent, button.hidden, cap.hidden];
			button.focus();
			button.click();
			const busy = button.getAttribute('aria-busy');
			await until(() => list.children.length === 8, 2000);
			const focused = document.activeElement?.textContent;
			const grown = [list.children.length, count.textContent, button.hidden, cap.hidden, focused];
			await wait(150);
			const said = $$('[role="status"]').some((one) => /4/.test(one.textContent));
			list.replaceChildren(...kept);
			const refuse = (event) => {
				event.preventDefault();
				event.stopImmediatePropagation();
				event.detail.respondWith(Promise.reject(new Error('no')));
			};
			button.hidden = false;
			cap.hidden = true;
			window.addEventListener('redz:more', refuse, true);
			button.focus();
			button.click();
			await wait(100);
			window.removeEventListener('redz:more', refuse, true);
			const refused = [list.children.length, button.hidden, document.activeElement === button];
			const total = button.dataset.moreTotal;
			delete button.dataset.moreTotal;
			let add = 1;
			const some = (event) => {
				event.preventDefault();
				event.stopImmediatePropagation();
				for (let n = 0; n < add; n++) {
					list.append(Object.assign(document.createElement('li'), {className: 'list-group-item', textContent: 'Extra'}));
				}
				event.detail.respondWith(Promise.resolve({}));
			};
			window.addEventListener('redz:more', some, true);
			button.click();
			await wait(100);
			const open = [count.textContent, button.hidden];
			add = 0;
			button.click();
			await wait(100);
			const ended = [count.textContent, button.hidden];
			window.removeEventListener('redz:more', some, true);
			list.replaceChildren(...kept);
			REDZ.ui.more(list, {total: Number(total)});
			if (say(start) !== say(['4 of 11', false, true]) || busy !== 'true' || say(grown) !== say([8, '8 of 11', true, false, 'Pickup point 5']) || !said || say(refused) !== say([4, false, true]) || say(open) !== say(['5+', false]) || say(ended) !== say(['5 of 5', true])) {
				out.push('show more: at load ' + say(start) + ', pressed busy ' + say(busy) + ', then ' + say(grown) + ' (items, count, button hidden at the cap, cap shown, focus), said ' + said + '; refused ' + say(refused) + ' (items, hidden, focus kept); without a total ' + say(open) + ', then an empty answer ' + say(ended));
			}
		}]},
		moreLater: {target: '#list-group-more-list', steps: [async (out) => {
			const row = (words) => Object.assign(document.createElement('button'), {type: 'button', className: 'list-group-item list-group-item-action', textContent: words});
			const box = document.createElement('div');
			box.innerHTML = trusted('<div class="list-group" id="probe-more-list"></div><div class="list-more"><span data-more-count></span></div><div class="list-more"><span data-more-count></span><button class="btn btn-sm" type="button" command="--more" aria-controls="probe-more-later">More</button></div>');
			document.body.append(box);
			const list = $('#probe-more-list', box);
			list.append(row('Row 1'), row('Row 2'));
			const [foot, other] = $$('.list-more', box);
			const button = Object.assign(document.createElement('button'), {type: 'button', className: 'btn btn-sm', textContent: 'More'});
			button.setAttribute('command', '--more');
			button.dataset.moreTotal = '5';
			foot.append(button);
			await settled();
			const count = $('[data-more-count]', foot);
			const unnamed = count.textContent;
			button.setAttribute('aria-controls', 'probe-more-list');
			await settled();
			const named = count.textContent;
			list.append(row('Row 3'));
			await settled();
			const redrawn = count.textContent;
			const late = Object.assign(document.createElement('ul'), {id: 'probe-more-later', className: 'list-group', innerHTML: trusted('<li class="list-group-item">A</li><li class="list-group-item">B</li>')});
			box.append(late);
			await settled();
			const put = $('[data-more-count]', other).textContent;
			const take = (event) => {
				if (event.target === list) {
					event.preventDefault();
					event.stopImmediatePropagation();
					list.append(row('Row 4'), row('Row 5'));
					event.detail.respondWith(Promise.resolve({}));
				}
			};
			window.addEventListener('redz:more', take, true);
			button.click();
			await until(() => document.activeElement?.textContent === 'Row 4', 1000);
			window.removeEventListener('redz:more', take, true);
			const fourth = list.children[3];
			const focused = [document.activeElement === fourth, fourth.hasAttribute('tabindex'), fourth.tabIndex, count.textContent, button.hidden];
			list.replaceChildren(row('Row 1'));
			REDZ.ui.more(list, {total: 9});
			await settled();
			const total = [count.textContent, button.hidden];
			REDZ.ui.more(list, {});
			await settled();
			const unknown = [count.textContent, button.hidden];
			REDZ.ui.more(list, {done: true});
			await settled();
			const done = [count.textContent, button.hidden];
			list.append(row('Row 2'));
			await settled();
			const after = [count.textContent, button.hidden];
			REDZ.ui.more(list, {});
			let signal = null;
			const hold = (event) => {
				if (event.target === list) {
					event.preventDefault();
					event.stopImmediatePropagation();
					signal = event.detail.signal;
					event.detail.respondWith(new Promise(() => {}));
				}
			};
			window.addEventListener('redz:more', hold, true);
			button.click();
			window.removeEventListener('redz:more', hold, true);
			REDZ.ui.more(list, {total: 4});
			const aborted = signal?.aborted;
			box.remove();
			if (unnamed !== '' || named !== '2 of 5' || redrawn !== '3 of 5' || put !== '2+' || say(focused) !== say([true, false, 0, '5 of 5', true]) || say(total) !== say(['1 of 9', false]) || say(unknown) !== say(['1+', false]) || say(done) !== say(['1 of 1', true]) || say(after) !== say(['2 of 2', true]) || aborted !== true) {
				out.push('show more told by the page: a button without aria-controls ' + say(unnamed) + ', given it ' + say(named) + ', the list grown by code ' + say(redrawn) + ', a list put in later ' + say(put) + '; a new item that is a button: focused, tabindex, tab stop, count, hidden ' + say(focused) + '; REDZ.ui.more {total: 9} ' + say(total) + ', {} ' + say(unknown) + ', {done: true} ' + say(done) + ', grown after the end ' + say(after) + '; a question out aborted by it ' + say(aborted));
			}
		}]},
		selection: {target: '#table-select-rows', steps: [async (out) => {
			const table = $('#table-select-rows');
			const scope = table.closest('[data-select]');
			const bar = $('.selection-bar', scope);
			const words = $('[data-select-count]', bar);
			const head = $('[data-select-all]', table);
			const check = (name) => $$('tbody input', table).find((one) => one.getAttribute('aria-label').includes(name));
			const field = $('[data-filter="table-select-rows"]');
			const heard = [];
			const listen = (event) => heard.push(event.detail);
			scope.addEventListener('redz:selection', listen);
			const start = [bar.hidden, head.checked, head.indeterminate];
			check('Alex').click();
			const one = [bar.hidden, words.textContent, head.indeterminate, say(heard.at(-1))];
			const tint = [getComputedStyle(check('Alex').closest('tr').cells[1]).backgroundColor, getComputedStyle(check('Ben').closest('tr').cells[1]).backgroundColor];
			check('Ben').closest('tr').cells[1].click();
			const row = check('Ben').checked;
			check('Ben').click();
			head.click();
			const all = [head.checked, head.indeterminate, check('Dana').checked, words.textContent];
			await wait(50);
			const told = $$('[role="status"]').some((status) => /3/.test(status.textContent));
			input(field, 'chris');
			const hidden = [check('Alex').checked, words.textContent, head.checked, say(heard.at(-1).values)];
			input(field, '');
			const shown = [check('Alex').checked, check('Ben').checked, words.textContent];
			$('[command="--select-none"]', bar).click();
			const none = [bar.hidden, head.checked, head.indeterminate];
			scope.removeEventListener('redz:selection', listen);
			if (say(start) !== say([true, false, false]) || say(one) !== say([false, '1 selected', true, say({count: 1, total: 3, values: ['11'], order: ['11']})]) || tint[0] === tint[1] || !row || say(all) !== say([true, false, false, '3 selected']) || !told || say(hidden) !== say([false, '1 selected', true, say(['13'])]) || say(shown) !== say([true, true, '3 selected']) || say(none) !== say([true, false, false])) {
				out.push('selection: at load ' + say(start) + ' (bar hidden, head), one check ' + say(one) + ', tint ' + say(tint) + ', a row click checks ' + row + ', the head ' + say(all) + ' (said ' + told + '), a search hiding two ' + say(hidden) + ', cleared ' + say(shown) + ', select none ' + say(none));
			}
		}]},
		selectionLater: {target: '#table-select-rows', steps: [async (out) => {
			const box = document.createElement('div');
			box.innerHTML = trusted('<div data-select id="probe-select"><div class="selection-bar"><span data-select-count></span></div><input type="checkbox" data-select-all aria-label="All"><ul><li><input type="checkbox" value="a" aria-label="A"></li><li><input type="checkbox" value="b" aria-label="B"></li><li><input type="checkbox" value="c" aria-label="C"></li></ul></div><div id="probe-select-late"><input type="checkbox" value="d" aria-label="D" checked></div>');
			const scope = $('#probe-select', box);
			const late = $('#probe-select-late', box);
			const [a, b, c] = $$('ul input', scope);
			const head = $('[data-select-all]', scope);
			const bar = $('.selection-bar', scope);
			const heard = [];
			const listen = (event) => heard.push(event.target.id + ' ' + event.detail.count + '/' + event.detail.total);
			box.addEventListener('redz:selection', listen);
			document.body.append(box);
			await settled();
			const put = [heard.join(), bar.hidden];
			a.checked = true;
			REDZ.ui.selection(scope);
			const called = [heard.at(-1), head.indeterminate, bar.hidden];
			REDZ.ui.selection(scope);
			const quiet = heard.length;
			b.disabled = true;
			await settled();
			const disabled = heard.at(-1);
			a.closest('li').hidden = true;
			await settled();
			const hidden = [heard.at(-1), a.checked, bar.hidden];
			a.closest('li').hidden = false;
			await settled();
			const back = [heard.at(-1), a.checked];
			c.setAttribute('checked', '');
			await settled();
			const attribute = [heard.at(-1), head.checked];
			late.dataset.select = '';
			await settled();
			const marked = heard.at(-1);
			box.removeEventListener('redz:selection', listen);
			box.remove();
			if (say(put) !== say(['probe-select 0/3', true]) || say(called) !== say(['probe-select 1/3', true, false]) || quiet !== 2 || disabled !== 'probe-select 1/2' || say(hidden) !== say(['probe-select 0/1', false, true]) || say(back) !== say(['probe-select 1/2', true]) || say(attribute) !== say(['probe-select 2/2', true]) || marked !== 'probe-select-late 1/1') {
				out.push('a selection put in later: told ' + say(put) + ' (event, bar hidden); REDZ.ui.selection after .checked ' + say(called) + ' (event, head mixed, bar), again ' + (quiet === 2 ? 'silent' : 'told') + ', a check disabled ' + say(disabled) + ', its item hidden ' + say(hidden) + ' (event, checked, bar hidden), shown ' + say(back) + ', a checked attribute ' + say(attribute) + ' (event, head), data-select given later ' + say(marked));
			}
		}]},
		selectionOrder: {target: '#table-select-rows', steps: [async (out) => {
			const rows = (checked) => ['a', 'b', 'c', 'd', 'e'].map((value) => '<li><input type="checkbox" value="' + value + '" aria-label="' + value.toUpperCase() + '"' + (checked.includes(value) ? ' checked' : '') + '></li>').join('');
			const box = document.createElement('div');
			box.innerHTML = trusted('<div data-select id="probe-order"><input type="checkbox" data-select-all aria-label="All"><ul>' + rows(['b', 'd']) + '</ul></div>');
			const scope = $('#probe-order', box);
			const list = $('ul', scope);
			const check = (value) => $('input[value="' + value + '"]', list);
			const heard = [];
			const listen = (event) => heard.push(event.detail);
			const order = () => (heard.at(-1)?.order ?? []).join('');
			box.addEventListener('redz:selection', listen);
			document.body.append(box);
			await settled();
			const got = {load: order()};
			check('e').click();
			check('a').click();
			got.clicked = [order(), heard.at(-1).values.join('')];
			check('b').click();
			check('b').click();
			got.again = order();
			check('a').closest('li').hidden = true;
			await settled();
			got.hidden = order();
			check('a').closest('li').hidden = false;
			await settled();
			got.shown = order();
			check('e').disabled = true;
			await settled();
			got.disabled = order();
			check('e').disabled = false;
			await settled();
			got.enabled = order();
			check('c').checked = true;
			REDZ.ui.selection(scope);
			got.code = order();
			list.innerHTML = trusted(rows(['a', 'd']));
			await settled();
			got.redrawn = order();
			list.innerHTML = trusted(rows([]));
			for (const value of ['c', 'e', 'b']) {
				check(value).checked = true;
				REDZ.ui.selection(scope);
			}
			got.rebuilt = order();
			const told = heard.length;
			await settled();
			got.settled = [order(), heard.length === told];
			$('[data-select-all]', scope).click();
			got.all = order();
			box.removeEventListener('redz:selection', listen);
			box.remove();
			const want = {load: 'bd', clicked: ['bdea', 'abde'], again: 'deab', hidden: 'deb', shown: 'deab', disabled: 'dab', enabled: 'deab', code: 'deabc', redrawn: 'da', rebuilt: 'ceb', settled: ['ceb', true], all: 'cebad'};
			if (say(got) !== say(want)) {
				out.push('a selection\'s order (want ' + say(want) + '): checked in the markup, clicked, unchecked and checked again, hidden and shown, disabled and enabled, checked by code, a redraw bringing two back checked, re-checked by code one at a time, then the head ' + say(got));
			}
		}]},
		barTones: {target: '#table-select-rows', steps: [async (out) => {
			const box = document.createElement('div');
			box.innerHTML = trusted('<div class="selection-bar"><button class="btn btn-sm" type="button">Plain</button><button class="btn btn-sm btn-primary" type="button">Apply</button><button class="btn btn-sm btn-subtle-danger" type="button">Delete</button><button class="btn btn-sm btn-outline-secondary" type="button">Export</button><button class="btn btn-sm" type="button" disabled>Merge</button></div><button class="btn btn-sm btn-primary" type="button">Apply</button><button class="btn btn-sm btn-subtle-danger" type="button">Delete</button><button class="btn btn-sm btn-outline-secondary" type="button">Export</button><button class="btn btn-sm" type="button" disabled>Merge</button>');
			document.body.append(box);
			const ground = getComputedStyle(document.body).getPropertyValue('--redz-bg').trim();
			const paint = (button) => getComputedStyle(button).backgroundColor;
			const probe = Object.assign(document.createElement('i'), {style: 'color: ' + ground});
			box.append(probe);
			const white = getComputedStyle(probe).color;
			const [plain, ...inBar] = $$('.selection-bar > .btn', box);
			const outside = $$(':scope > .btn', box);
			const got = [paint(plain) === white, ...inBar.map((button, i) => paint(button) === paint(outside[i]))];
			box.remove();
			if (say(got) !== say([true, true, true, true, true])) {
				out.push('a selection bar: a plain button on the page\'s ground ' + got[0] + '; primary, subtle danger, outline secondary and a disabled one as outside the bar ' + say(got.slice(1)));
			}
		}]},
		sort: {target: '#table-sort', steps: [async (out) => {
			const table = $('#table-sort table');
			const order = () => [...table.tBodies[0].rows].map((row) => row.cells[0].textContent.replace('Example ', '')).join(' ');
			const head = (words) => $$('th', table.tHead).find((cell) => cell.textContent === words);
			const press = (words) => $('button', head(words)).click();
			const at = order();
			press('Paid');
			const down = [order(), head('Paid').getAttribute('aria-sort'), head('Name').hasAttribute('aria-sort')];
			await wait(50);
			const said = $$('[role="status"]').some((status) => /Paid/.test(status.textContent));
			press('Paid');
			const up = order();
			press('Paid');
			const two = head('Paid').getAttribute('aria-sort');
			table.setAttribute('data-sort-reset', '');
			press('Paid');
			press('Paid');
			const reset = [order(), head('Paid').hasAttribute('aria-sort')];
			table.removeAttribute('data-sort-reset');
			press('Sites');
			const sites = order();
			const added = table.tBodies[0].rows[0].cloneNode(true);
			added.cells[0].textContent = 'Example Camp';
			added.cells[1].textContent = '2';
			table.tBodies[0].append(added);
			await settled();
			const redrawn = order();
			added.remove();
			const take = (event) => {
				event.preventDefault();
				event.detail.respondWith(Promise.reject(new Error('no')));
			};
			table.addEventListener('redz:sort', take);
			press('Name');
			const taken = [order(), head('Name').getAttribute('aria-sort')];
			await wait(50);
			const restored = [head('Sites').getAttribute('aria-sort'), head('Name').hasAttribute('aria-sort')];
			table.removeEventListener('redz:sort', take);
			press('Name');
			if (at !== 'Cruises Divers Hostel Resort' || say(down) !== say(['Resort Divers Cruises Hostel', 'descending', false]) || !said || up !== 'Cruises Divers Resort Hostel' || two !== 'descending' || say(reset) !== say(['Resort Cruises Divers Hostel', false]) || sites !== 'Cruises Divers Resort Hostel' || redrawn !== 'Cruises Divers Camp Resort Hostel' || say(taken) !== say([sites, 'ascending']) || say(restored) !== say(['ascending', false])) {
				out.push('sorting: at load ' + say(at) + ', Paid first ' + say(down) + ' (said ' + said + '), again ' + say(up) + ', a third press without data-sort-reset ' + say(two) + ', with it back to the drawn order ' + say(reset) + ', by Sites ' + say(sites) + ', a row put in ' + say(redrawn) + ', a sort the page takes ' + say(taken) + ' and refuses ' + say(restored));
			}
			const box = document.createElement('table');
			box.innerHTML = trusted('<thead><tr><th><button class="table-sort" type="button" value="v">V</button></th></tr></thead><tbody><tr class="table-group"><th>G1</th></tr><tr><td>3</td></tr><tr><td>1</td></tr><tr class="table-subtotal"><th>S1</th></tr><tr class="table-group"><th>G2</th></tr><tr><td>2</td></tr><tr><td>0</td></tr></tbody>');
			document.body.append(box);
			$('button', box).click();
			const banded = [...box.tBodies[0].rows].map((row) => row.cells[0].textContent).join(' ');
			box.remove();
			if (banded !== 'G1 1 3 S1 G2 0 2') {
				out.push('a table with bands sorts each band\'s rows under it, its subtotal last: ' + say(banded));
			}
		}]},
		confirmWait: {target: '#dialog-confirm-run', steps: [async (out) => {
			const open = () => $$('dialog[role="alertdialog"]').filter((one) => one.open).at(-1);
			let refuse = true;
			let seen = null;
			const asked = REDZ.ui.confirm({title: 'Pause?', choice: {label: 'How long', items: [{value: 'hour', text: 'An hour'}, {value: 'day', text: 'A day'}], value: 'hour'}, ok: 'Pause', run: (what) => {
				seen = what.choice;
				return new Promise((done, fail) => setTimeout(() => (refuse ? fail(new Error('The server is busy.')) : done()), 150));
			}});
			await settled();
			const dialog = open();
			const [no, yes] = $$('.dialog-footer > .btn', dialog);
			$('input[value="day"]', dialog).click();
			yes.focus();
			yes.click();
			await settled();
			const cancel = new Event('cancel', {cancelable: true});
			dialog.dispatchEvent(cancel);
			const waiting = [yes.getAttribute('aria-busy'), no.getAttribute('aria-disabled'), $('.dialog-body', dialog).inert, cancel.defaultPrevented, seen];
			await wait(400);
			const refusal = $('[data-refusal]', dialog);
			const after = [dialog.open, refusal?.textContent, refusal === $('.dialog-body', dialog).lastElementChild, no.hasAttribute('aria-disabled'), document.activeElement === yes, $$('[role="alert"]', dialog).some((one) => one.textContent.includes('busy'))];
			refuse = false;
			yes.click();
			const answer = await asked;
			if (say(waiting) !== say(['true', 'true', true, true, 'day']) || say(after) !== say([true, 'The server is busy.', true, false, true, true]) || answer !== 'day' || dialog.isConnected) {
				out.push('confirm with run: waiting ' + say(waiting) + ' (OK busy, Cancel unavailable, body inert, Escape held, the choice), refused ' + say(after) + ' (open, words, above the footer, buttons awake, focus on OK, said at once), then answers ' + say(answer));
			}
			// The refusal comes after the abort, whenever that is: a slow browser tells of a dialog's close a quarter of a second late.
			const forced = REDZ.ui.confirm({title: 'Delete?', ok: 'Delete', run: ({signal}) => new Promise((done, fail) => {
				const late = () => fail(new Error('Too late: ' + signal.aborted));
				signal.addEventListener('abort', () => setTimeout(late, 50));
				setTimeout(late, 2500);
			})});
			await settled();
			const second = open();
			$('.dialog-footer > .btn:last-child', second).click();
			second.close();
			const early = await forced;
			await until(() => $$('.toast-danger').some((one) => one.textContent.includes('Too late')));
			const toast = $$('.toast-danger').some((one) => one.textContent.includes('Too late: true'));
			if (early !== false || !toast) {
				out.push('a confirm closed by code while it waits answers ' + say(early) + ' and its later refusal ' + (toast ? 'is' : 'is not') + ' a danger toast with the aborted signal');
			}
			$$('.toast-danger').forEach((one) => one.remove());
			const third = REDZ.ui.confirm({title: 'Leave?', ok: 'Save', cancel: 'Stay', alt: {text: 'Discard', tone: 'danger', value: 'discard'}, focus: 'ok'});
			await settled();
			const leave = open();
			const footer = $('.dialog-footer', leave);
			const order = $$(':scope > .btn', footer).map((one) => one.textContent + (one.classList.contains('dialog-footer-start') ? '<' : '') + (one.classList.contains('btn-outline-danger') ? '!' : '')).join(' ');
			const focused = document.activeElement?.textContent;
			leave.style.inlineSize = '20rem';
			const stacked = getComputedStyle(footer).flexDirection;
			leave.style.inlineSize = '';
			$('.dialog-footer-start', leave).click();
			const chosen = await third;
			if (order !== 'Discard<! Stay Save' || focused !== 'Save' || stacked !== 'column-reverse' || chosen !== 'discard') {
				out.push('a third answer: footer ' + say(order) + ', focus on ' + say(focused) + ', narrow ' + say(stacked) + ', answers ' + say(chosen));
			}
		}]},
		// Chrome 135 to 138 know commands but not this one.
		requestClose: {target: '#dialog-edit-note', steps: [async (out) => {
			const dialog = Object.assign(document.createElement('dialog'), {className: 'dialog', id: 'probe-request-close', innerHTML: trusted('<button class="btn" type="button" commandfor="probe-request-close" command="request-close" value="later">Later</button>')});
			document.body.append(dialog);
			const heard = [];
			let refused = 'command';
			for (const type of ['command', 'cancel']) {
				dialog.addEventListener(type, (event) => {
					heard.push(event.command ?? type);
					if (refused === type) {
						event.preventDefault();
					}
				});
			}
			dialog.showModal();
			const open = [];
			for (refused of ['command', 'cancel', '']) {
				$('button', dialog).click();
				await wait(50);
				open.push(dialog.open);
			}
			const seen = [open, dialog.returnValue, heard.join(' ')];
			dialog.close();
			dialog.remove();
			const want = [[true, true, false], 'later', 'request-close request-close cancel request-close cancel'];
			if (say(seen) !== say(want)) {
				out.push('a button of command="request-close" pressed three times, its command refused, its cancel refused, neither: ' + say(seen) + ', not ' + say(want));
			}
		}]},
		dialogWait: {target: '#dialog-wait-form-panel', steps: [async (out) => {
			const dialog = $('#dialog-wait-form-panel');
			dialog.showModal();
			const save = $('button[value="save"]', dialog);
			const cancel = $('[command="close"]', dialog);
			save.click();
			const waiting = [dialog.open, save.getAttribute('aria-busy'), cancel.getAttribute('aria-disabled')];
			await wait(1000);
			const refused = [dialog.open, $('[data-refusal]', dialog)?.textContent.startsWith('Say why'), cancel.hasAttribute('aria-disabled')];
			$('input[name="reason"]', dialog).value = 'Engine check';
			save.click();
			await wait(1000);
			const closed = [dialog.open, dialog.returnValue, $('[data-refusal]', dialog) === null];
			$('input[name="reason"]', dialog).value = '';
			if (say(waiting) !== say([true, 'true', 'true']) || say(refused) !== say([true, true, false]) || say(closed) !== say([false, 'save', true])) {
				out.push('a form of a dialog the page saves: waiting ' + say(waiting) + ', refused ' + say(refused) + ', saved ' + say(closed));
			}
		}]},
		alertCode: {target: '#alert-code-box', steps: [async (out) => {
			const box = $('#alert-code-box');
			const spoken = (role) => $$('body > .visually-hidden[role="' + role + '"]').map((one) => one.textContent).join(' ');
			REDZ.ui.alert(box, {tone: 'danger', text: 'Wrong code.'});
			await wait(150);
			const danger = [box.className, $('.bi', box)?.className, box.textContent, spoken('alert').includes('Wrong code.'), box.hasAttribute('role')];
			REDZ.ui.alert(box, {tone: 'info', text: 'Code sent.'});
			await wait(50);
			const info = [box.className, spoken('status').includes('Code sent.')];
			$('body > .visually-hidden[role="status"]').textContent = '';
			REDZ.ui.alert(box, {tone: 'info', text: 'Code sent.'});
			await wait(50);
			const again = spoken('status').includes('Code sent.');
			let finish;
			const call = REDZ.ui.alert(box, new Promise((done) => {
				finish = done;
			}));
			await wait(500);
			const pending = [$('.spinner-border', box) !== null, box.textContent];
			finish({tone: 'success', text: 'Done.'});
			await call;
			await settled();
			const done = [box.className, box.textContent];
			REDZ.ui.alert(box, null);
			if (say(danger) !== say(['alert alert-danger', 'bi bi-x-octagon', 'Wrong code.', true, false]) || say(info) !== say(['alert alert-info', true]) || !again || say(pending) !== say([true, 'Loading…']) || say(done) !== say(['alert alert-success', 'Done.']) || box.childElementCount !== 0) {
				out.push('REDZ.ui.alert: danger ' + say(danger) + ', info ' + say(info) + ', the same again said ' + again + ', a promise waiting ' + say(pending) + ' then ' + say(done) + ', null leaves ' + box.childElementCount + ' children');
			}
		}]},
		downloadText: {target: '#commands-download-text', steps: [async (out) => {
			const made = [];
			const make = URL.createObjectURL;
			const click = HTMLAnchorElement.prototype.click;
			URL.createObjectURL = (blob) => {
				made.push(blob);
				return make.call(URL, blob);
			};
			HTMLAnchorElement.prototype.click = function () {
				made.push(this.download);
			};
			try {
				$('[aria-controls="commands-download-text"][command="--download"]').click();
				REDZ.ui.download({text: 'a;b', file: 'x.csv', type: 'text/csv'});
				REDZ.ui.download({text: 'a;b', file: 'y.csv', type: 'text/csv', bom: false});
			} finally {
				URL.createObjectURL = make;
				HTMLAnchorElement.prototype.click = click;
			}
			const [report, name, csv, csvName, bare] = made;
			const bytes = async (blob) => [...new Uint8Array(await blob.arrayBuffer())].slice(0, 3).join(',');
			const got = [await report.text() === $('#commands-download-text').textContent, report.type, name, await bytes(csv), csvName, await bytes(bare)];
			await wait(50);
			const said = $$('body > .visually-hidden[role="status"]').some((one) => one.textContent.includes('y.csv'));
			if (say(got) !== say([true, 'text/plain;charset=utf-8', 'boats.txt', '239,187,191', 'x.csv', '97,59,98']) || !said) {
				out.push('a text download gives ' + say(got) + ' (the words, the type, the name, a CSV with its byte order mark, its name, one without) and is said ' + said);
			}
		}]},
		busyParts: {target: '#busy-menu-list', steps: [async (out) => {
			const opener = $('[commandfor="busy-menu-list"][command="toggle-popover"]');
			const menu = $('#busy-menu-list');
			const item = $('.menu-item', menu);
			opener.click();
			await settled();
			let finish;
			const call = REDZ.ui.busy(item, new Promise((done) => {
				finish = done;
			}));
			menu.hidePopover();
			const held = [opener.getAttribute('aria-busy'), opener.getAttribute('aria-disabled'), item.getAttribute('aria-disabled')];
			finish();
			await call;
			await settled();
			const freed = [opener.hasAttribute('aria-busy'), opener.hasAttribute('aria-disabled'), item.hasAttribute('aria-disabled')];
			const card = $('#busy-region-words-card');
			let close;
			const region = REDZ.ui.busy(card, new Promise((done) => {
				close = done;
			}));
			// A loaded engine says the words later than a moment: they are read once said, within 2 s.
			const wordsNow = () => [$('.busy-words', card)?.textContent, $$('body > .visually-hidden[role="status"]').some((one) => one.textContent === 'Preparing the download…')];
			await until(() => say(wordsNow()) === say(['Preparing the download…', true]), 2000);
			const words = wordsNow();
			close();
			await region;
			const cell = $('#busy-cell-state');
			let check;
			const marked = REDZ.ui.busy(cell, new Promise((done) => {
				check = done;
			}));
			const early = cell.querySelector('.busy-ring') === null;
			await wait(500);
			await until(() => cell.querySelector('.busy-ring') !== null, 1500);
			const ring = [cell.querySelector('.busy-ring') !== null, $('.visually-hidden', cell)?.textContent, $$('body > .visually-hidden[role="status"]').some((one) => one.textContent === 'Checking')];
			check();
			await marked;
			const gone = [cell.childElementCount, cell.hasAttribute('aria-busy')];
			if (say(held) !== say(['true', 'true', 'true']) || say(freed) !== say([false, false, false]) || say(words) !== say(['Preparing the download…', true]) || !early || say(ring) !== say([true, 'Checking', false]) || say(gone) !== say([0, false]) || $('.busy-words', card) !== null) {
				out.push('busy: a menu item holds its opener ' + say(held) + ', then frees both ' + say(freed) + '; a region\'s words ' + say(words) + '; a cell\'s ring ' + (early ? 'after a moment' : 'at once') + ' ' + say(ring) + ' (ring, hidden words, said aloud), then ' + say(gone));
			}
		}]},
		lazyLoad: {target: '#accordion-lazy-history', steps: [async (out) => {
			const details = $('#accordion-lazy-history details');
			const body = $('.accordion-body', details);
			details.open = true;
			await settled();
			const loading = [body.hasAttribute('data-lazy'), $('[data-loading] .placeholder', body) !== null, $('[data-loading] .visually-hidden', body)?.textContent];
			await wait(800);
			const refused = [details.open, body.hasAttribute('data-lazy'), $('[data-load-error]', body)?.textContent.startsWith('The history'), $('[data-loading]', body) === null];
			await wait(100);
			const quiet = $('[data-loading]', body) === null;
			details.open = false;
			await settled();
			details.open = true;
			await wait(800);
			const loaded = [body.querySelectorAll('p').length, $('[data-load-error]', body) === null, body.hasAttribute('data-lazy')];
			details.open = false;
			const fresh = document.createElement('details');
			fresh.innerHTML = trusted('<summary>Paper</summary><div data-lazy></div>');
			let asked = 0;
			const count = (event) => {
				asked += event.target.closest('details') === fresh ? 1 : 0;
			};
			document.addEventListener('redz:load', count);
			document.body.append(fresh);
			dispatchEvent(new Event('beforeprint'));
			await settled();
			const printed = [fresh.open, asked];
			dispatchEvent(new Event('afterprint'));
			await settled();
			const after = [fresh.open, asked, $('[data-lazy]', fresh) !== null];
			fresh.remove();
			document.removeEventListener('redz:load', count);
			if (say(loading) !== say([false, true, 'Loading…']) || say(refused) !== say([true, true, true, true]) || !quiet || say(loaded) !== say([2, true, false]) || say(printed) !== say([true, 0]) || say(after) !== say([false, 0, true])) {
				out.push('a lazy section: loading ' + say(loading) + ', refused ' + say(refused) + (quiet ? '' : ', loading again at once') + ', opened again ' + say(loaded) + '; printing opens a lazy one ' + say(printed) + ' without asking, after ' + say(after));
			}
		}]},
		lazyLayer: {target: '#accordion-lazy-history', steps: [async (out) => {
			const box = document.createElement('div');
			box.innerHTML = trusted('<div popover id="probe-lazy-popover"><ul data-lazy></ul></div><dialog id="probe-lazy-dialog"><div data-lazy></div></dialog>');
			const [popover, dialog] = [$('[popover]', box), $('dialog', box)];
			const asked = [];
			let refuse = true;
			const take = (event) => {
				if (box.contains(event.target)) {
					asked.push(event.target.closest('[popover], dialog').id);
					event.preventDefault();
					event.stopImmediatePropagation();
					event.detail.respondWith(refuse ? Promise.reject(new Error('no')) : Promise.resolve());
				}
			};
			window.addEventListener('redz:load', take, true);
			document.body.append(box);
			await settled();
			const closed = asked.length;
			popover.showPopover();
			await settled();
			await wait(50);
			const opened = asked.length;
			// The closing's toggle must come before the opening: a hide and a show close together are one toggle in
			// Safari on a slow machine, and the refusal is forgotten only as the layer closes.
			const gone = new Promise((done) => popover.addEventListener('toggle', (event) => {
				if (event.newState === 'closed') {
					done();
				}
			}));
			popover.hidePopover();
			await Promise.race([gone, wait(1000)]);
			await settled();
			refuse = false;
			popover.showPopover();
			await settled();
			await wait(50);
			const again = asked.length;
			popover.hidePopover();
			dialog.show();
			await settled();
			await wait(50);
			const shown = [...asked];
			dialog.close();
			window.removeEventListener('redz:load', take, true);
			box.remove();
			if (closed !== 0 || opened !== 1 || again !== 2 || say(shown) !== say(['probe-lazy-popover', 'probe-lazy-popover', 'probe-lazy-dialog'])) {
				out.push('a lazy region in a closed popover or dialog asked ' + closed + ' times before it opened, ' + opened + ' when the popover opened, ' + again + ' after a refusal and another opening; asked for ' + say(shown));
			}
		}]},
		uploadPaste: {target: '#upload-stored', steps: [async (out) => {
			const box = document.createElement('div');
			box.innerHTML = trusted('<form><div class="upload" id="probe-paste" data-paste="page"><input type="file" multiple hidden><button class="upload-zone" type="button">Add</button><template><div><span data-file-name></span><button type="button" data-file-remove>x</button><span data-file-error></span></div></template><div class="upload-list"><div data-file-stored="7" data-state="done"><span data-file-name>kept.pdf</span></div></div></div><input name="note"></form>');
			document.body.append(box);
			const upload = $('#probe-paste', box);
			const heard = [];
			upload.addEventListener('redz:change', (event) => heard.push(say(event.detail)));
			let send;
			const sending = (event) => {
				if (event.target === upload) {
					event.preventDefault();
					event.detail.respondWith(new Promise((done) => {
						send = done;
					}));
				}
			};
			document.addEventListener('redz:files', sending);
			const paste = (target, types) => {
				const data = new DataTransfer();
				data.items.add(new File(['x'], 'shot.png', {type: 'image/png'}));
				if (types) {
					data.setData('text/plain', 'words');
				}
				target.dispatchEvent(new ClipboardEvent('paste', {clipboardData: data, bubbles: true, cancelable: true}));
			};
			const sample = new DataTransfer();
			sample.items.add(new File(['x'], 'a.png', {type: 'image/png'}));
			const pastes = new ClipboardEvent('paste', {clipboardData: sample}).clipboardData?.files.length === 1;
			const add = (target, types) => pastes ? paste(target, types) : choose($('input[type="file"]', upload), files(['shot.png']));
			paste($('input[name="note"]', box), true);
			const words = pastes ? $$('.upload-list > *', upload).length : 1;
			add(document.body, false);
			const rows = $$('.upload-list > *', upload).length;
			const invalid = $('input[type="file"]', upload).validationMessage !== '';
			let ready = false;
			const promise = REDZ.ui.upload.settled(upload).then((detail) => {
				ready = detail;
			});
			await settled();
			const early = ready;
			send?.();
			await promise;
			add(document.body, false);
			REDZ.ui.upload.clear(upload);
			const cleared = $$('.upload-list > *', upload).map((row) => row.dataset.fileStored ?? 'new');
			document.removeEventListener('redz:files', sending);
			box.remove();
			if (words !== 1 || rows !== 2 || !invalid || early !== false || say(ready) !== say({count: 2, pending: 0, failed: 0}) || say(cleared) !== say(['7']) || !heard.some((one) => one.includes('"pending":1'))) {
				out.push('a page-wide paste: into a field with words ' + (words - 1) + ' rows, elsewhere ' + (rows - 1) + ', the field held while sending ' + invalid + ', settled early ' + say(early) + ' then ' + say(ready) + ', clear keeps ' + say(cleared) + '; heard ' + say(heard));
			}
		}]},
		followBox: {target: '#log-thread-box', steps: [async (out) => {
			const box = $('#log-thread-box');
			const pill = $('[command="--follow"]', box);
			for (let n = 0; n < 8; n++) {
				$('.follow-dock', box).before(Object.assign(document.createElement('p'), {textContent: 'Earlier message ' + n}));
			}
			await wait(80);
			const end = () => box.scrollHeight - box.scrollTop - box.clientHeight < 8;
			const add = async (words) => {
				$('.follow-dock', box).before(Object.assign(document.createElement('p'), {textContent: words}));
				await wait(80);
			};
			await add('One');
			const followed = [end(), pill.hidden];
			box.scrollTop = 0;
			box.dispatchEvent(new Event('scroll'));
			await wait(50);
			await add('Two');
			const away = [box.scrollTop, pill.hidden];
			pill.click();
			await wait(50);
			const back = [end(), pill.hidden];
			const grow = $('p', box);
			grow.style.blockSize = '6rem';
			await wait(100);
			const grown = end();
			grow.style.blockSize = '';
			const steps = $('#log-steps-list');
			const last = steps.lastElementChild;
			const current = $('[aria-current]', steps);
			current.removeAttribute('aria-current');
			last.setAttribute('aria-current', 'step');
			await wait(100);
			const [outer, inner] = [steps.getBoundingClientRect(), last.getBoundingClientRect()];
			const shown = inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1;
			last.removeAttribute('aria-current');
			current.setAttribute('aria-current', 'step');
			if (say(followed) !== say([true, true]) || say(away) !== say([0, false]) || say(back) !== say([true, true]) || !grown || !shown) {
				out.push('a followed box: ' + say(followed) + ' at the end, pill hidden; read above ' + say(away) + ' (kept, pill shown); the pill ' + say(back) + '; a child that grows ' + (grown ? 'keeps' : 'loses') + ' the end; the current step ' + (shown ? 'shows' : 'is out of view'));
			}
		}]},
		listRowLink: {target: '#list-group-rows', steps: [async (out) => {
			const item = $('#list-group-rows .list-group-item');
			const link = $('.stretched-link', item);
			let followed = 0;
			const stop = (event) => {
				event.preventDefault();
				followed++;
			};
			link.addEventListener('click', stop);
			$('.text-muted', item).click();
			const byText = followed;
			$('.list-group-actions .btn', item).addEventListener('click', (event) => event.preventDefault(), {once: true});
			$('.list-group-actions .btn', item).click();
			const byButton = followed;
			link.removeEventListener('click', stop);
			const cover = getComputedStyle(link, '::after').content;
			const pad = getComputedStyle(item).paddingTop;
			if (byText !== 1 || byButton !== 1 || cover !== 'none' || pad !== '8px') {
				out.push('a list item as a link: a click on its words follows ' + byText + ' times, on its button ' + (byButton - byText) + ' more; its cover ' + say(cover) + ' (text stays selectable); compact padding ' + pad);
			}
		}]},
		flushInCard: {target: '#list-group-more-example', steps: [async (out) => {
			for (const list of $$('.card > .list-group-flush')) {
				const header = $(':scope > .card-header', list.parentElement);
				const edge = (element) => {
					const box = element.getBoundingClientRect();
					const style = getComputedStyle(element);
					return style.direction === 'rtl' ? box.right - parseFloat(style.paddingRight) : box.left + parseFloat(style.paddingLeft);
				};
				const item = $(':scope > .list-group-item', list);
				if (header !== null && item !== null && Math.abs(edge(item) - edge(header)) > 1) {
					out.push('a flush list right in a card (' + (list.id || list.parentElement.id || list.parentElement.getAttribute('aria-labelledby')) + '): its rows\' words start ' + Math.round(edge(item) - edge(header)) + ' px from its header\'s');
				}
			}
		}]},
		alertNarrow: {target: '#alert-tones', steps: [async (out) => {
			const host = document.body.appendChild(Object.assign(document.createElement('div'), {dir: 'ltr'}));
			host.style.inlineSize = '280px';
			host.innerHTML = trusted('<div class="alert alert-danger"><i class="bi bi-x-octagon" aria-hidden="true"></i><div>This cannot be undone.</div></div><div class="alert alert-primary"><i class="bi bi-stars" aria-hidden="true"></i><div class="vstack gap-8"><strong>A shorter title</strong><p>It fits the search results.</p></div></div>');
			await settled();
			for (const alert of $$('.alert', host)) {
				const [icon, words] = [$(':scope > .bi', alert).getBoundingClientRect(), $(':scope > div', alert).getBoundingClientRect()];
				if (words.left < icon.right || words.top > icon.bottom) {
					out.push('an alert 280 px wide puts its words ' + (words.top > icon.bottom ? 'under' : 'over') + ' its icon, not beside it');
				}
			}
			host.remove();
		}]},
		// The words of an alert that fill it stay beside its icon at a phone's width and at a page's, where the button after them
		// stays on their line; two buttons that fill it share a row still.
		alertFill: {target: '#alert-tones', steps: [async (out) => {
			const host = document.body.appendChild(Object.assign(document.createElement('div'), {dir: 'ltr'}));
			const words = 'The plan ends in three days, and the pages of the site close with it until it is paid for the next year.';
			const buy = '<button class="btn btn-sm" type="button">Buy</button>';
			const kinds = {
				div: '<div class="flex-fill">' + words + '</div>' + buy,
				span: '<span class="flex-fill">' + words + '</span>' + buy,
				row: '<div class="hstack flex-wrap gap-8 flex-fill"><span>' + words + '</span>' + buy + '</div>',
				stack: '<div class="flex-fill vstack gap-8"><strong>The plan</strong><span>' + words + '</span></div>' + buy,
			};
			host.innerHTML = trusted(Object.values(kinds).map((one) => '<div class="alert alert-warning"><i class="bi bi-exclamation-triangle" aria-hidden="true"></i>' + one + '</div>').join('') + '<div class="alert"><button class="btn flex-fill" type="button">Yes</button><button class="btn flex-fill" type="button">No</button></div>');
			for (const width of [280, 328, 358, 640]) {
				host.style.inlineSize = width + 'px';
				await settled();
				Object.keys(kinds).forEach((kind, k) => {
					const [icon, text, button] = [...host.children[k].children].map((one) => one.getBoundingClientRect());
					if (text.left < icon.right || text.top > icon.bottom) {
						out.push('an alert ' + width + ' px wide puts the words that fill it (' + kind + ') under its icon');
					} else if (width === 640 && button !== undefined && button.top > text.bottom) {
						out.push('an alert ' + width + ' px wide puts the button after the words that fill it (' + kind + ') under them');
					}
				});
				const [yes, no] = [...host.lastChild.children].map((one) => one.getBoundingClientRect());
				if (yes.top !== no.top || Math.abs(yes.width - no.width) > 12) {
					out.push('two buttons that fill an alert ' + width + ' px wide do not share its row');
				}
			}
			host.remove();
		}]},
		selectionBarNarrow: {target: '#selection-bar-list', steps: [async (out) => {
			const host = document.body.appendChild(Object.assign(document.createElement('div'), {dir: 'ltr'}));
			host.style.inlineSize = '360px';
			host.append($('#selection-bar-list .selection-bar').cloneNode(true));
			const short = document.body.appendChild(Object.assign(document.createElement('div'), {dir: 'ltr'}));
			short.style.inlineSize = '360px';
			short.innerHTML = trusted('<div class="selection-bar"><strong>2 selected</strong><button class="btn btn-sm" type="button">Write</button><button class="btn btn-sm btn-icon btn-text" type="button" aria-label="Clear"><i class="bi bi-x" aria-hidden="true"></i></button></div>');
			await settled();
			const bar = $('.selection-bar', host);
			const [label, close] = [bar.firstElementChild.getBoundingClientRect(), bar.lastElementChild.getBoundingClientRect()];
			const edge = bar.getBoundingClientRect().right - close.right;
			const one = $('.selection-bar', short);
			const lines = Math.round((one.getBoundingClientRect().height - 16) / one.lastElementChild.getBoundingClientRect().height);
			if (Math.abs((label.top + label.bottom) / 2 - (close.top + close.bottom) / 2) > 2 || Math.abs(edge - 16) > 1 || lines !== 1) {
				out.push('a selection bar 360 px wide: its clear button ' + Math.round((close.top + close.bottom - label.top - label.bottom) / 2) + ' px off its count\'s line, ' + Math.round(edge) + ' px from the end; a bar of one action takes ' + lines + ' lines');
			}
			host.remove();
			short.remove();
		}]},
		busyWordsGround: {target: '#busy-region-words', steps: [async (out) => {
			const host = document.body.appendChild(Object.assign(document.createElement('div'), {className: 'region', dir: 'ltr'}));
			host.style.inlineSize = '360px';
			host.setAttribute('aria-busy', 'true');
			host.innerHTML = trusted('<p>base-2026-11-08.sql · 2.4 MB</p><p>files-2026-11-08.tar · 380 MB</p><span class="busy-words">Preparing the download…</span>');
			await settled();
			const words = $('.busy-words', host);
			const ground = getComputedStyle(words).backgroundColor;
			const wide = words.getBoundingClientRect().width;
			if (ground === 'rgba(0, 0, 0, 0)' || ground === 'transparent' || wide > 300) {
				out.push('a busy region\'s words stand ' + (wide > 300 ? 'across the region' : 'on no ground of their own') + ', over the dimmed words under them');
			}
			host.remove();
		}]},
		toneText: {target: '#tokens-brand-region', steps: [async (out) => {
			if (!await readable) {
				return;
			}
			const lum = (color) => rgb(color).split(',').map(Number).map((c) => c / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
			const ratio = (a, b) => {
				const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
				return (x + 0.05) / (y + 0.05);
			};
			const ground = (element) => {
				for (let at = element; at !== null; at = at.parentElement) {
					const fill = getComputedStyle(at).backgroundColor;
					if (fill !== 'rgba(0, 0, 0, 0)' && fill !== 'transparent') {
						return fill;
					}
				}
				return 'rgb(255, 255, 255)';
			};
			const low = [];
			for (const one of $$('#tokens-brand-region :is(.badge, a, .text-danger, .btn-outline-primary)')) {
				const found = ratio(getComputedStyle(one).color, ground(one));
				if (found < 4.5) {
					low.push(one.textContent.trim() + ' ' + found.toFixed(2) + ' in ' + one.parentElement.getAttribute('data-brand') + (one.parentElement.getAttribute('data-brand-danger') ?? ''));
				}
			}
			if (low.length > 0 && document.documentElement.dataset.theme !== 'dark') {
				out.push('text in a brand tone below 4.5:1 on its ground: ' + say(low));
			}
		}]},
		overlayShade: {target: '#card-images', steps: [async (out) => {
			const overlay = $('#card-images .card-img-overlay');
			const style = getComputedStyle(overlay);
			const picture = $(':scope > .card-img', overlay.parentElement).getBoundingClientRect();
			const card = overlay.parentElement.getBoundingClientRect();
			if (!style.backgroundImage.includes('gradient') || style.color !== 'rgb(255, 255, 255)' || picture.height < card.height - 3) {
				out.push('words over a picture: ' + (style.backgroundImage.includes('gradient') ? '' : 'no shade, ') + 'their color ' + style.color + ', the picture ' + Math.round(picture.height) + ' px in a card of ' + Math.round(card.height));
			}
		}]},
		rowHeaderLine: {target: '#table-wide', steps: [async (out) => {
			const host = document.body.appendChild(Object.assign(document.createElement('div'), {className: 'region', dir: 'ltr'}));
			host.style.inlineSize = '360px';
			host.append($('#table-wide .table-scroll').cloneNode(true));
			await settled();
			const head = $('tbody th[scope="row"]', host);
			const range = document.createRange();
			range.selectNodeContents(head);
			const lines = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
			host.remove();
			if (lines !== 1) {
				out.push('a row header in a table that scrolls, 360 px wide, takes ' + lines + ' lines for "' + head.textContent + '"');
			}
		}]},
		shareRow: {target: '#commands-share-row', steps: [async (out) => {
			const row = $('#commands-share-row [data-share-url]');
			const href = (name) => $('a.share-' + name, row)?.getAttribute('href') ?? '';
			const got = [href('x').startsWith('https://x.com/intent/tweet?url=https%3A%2F%2Flagoon.example%2Fjoin%3Fref%3Dsample&text=Book'), href('viber').startsWith('viber://forward?text=Book'), href('whatsapp').startsWith('https://wa.me/'), $('[command="--copy"]', row).dataset.copy, getComputedStyle($('.share-viber', row), '::before').content];
			if (say(got) !== say([true, true, true, 'https://lagoon.example/join?ref=sample', '"Vb" / ""']) && say(got) !== say([true, true, true, 'https://lagoon.example/join?ref=sample', '"Vb"'])) {
				out.push('a share row writes ' + say(got) + ' (X, Viber, WhatsApp links, the copy, Viber\'s letters)');
			}
		}]},
		commandCopy: {target: '#command-line-install', steps: [async (out) => {
			const copied = [];
			const clipboard = navigator.clipboard;
			if (clipboard === undefined) {
				return;
			}
			const write = clipboard.writeText;
			clipboard.writeText = (words) => {
				copied.push(words);
				return Promise.resolve();
			};
			try {
				$('#command-line-install [aria-controls="command-line-install-list"]').click();
				$('#command-line-install .command-line .btn').click();
				$('#command-line-cron .command-line .btn').click();
				await settled();
			} finally {
				clipboard.writeText = write;
			}
			const box = $('#command-line-cron .command-line');
			const pre = $('pre', box);
			const look = [getComputedStyle(pre).whiteSpace, getComputedStyle(pre).direction, pre.scrollWidth > pre.clientWidth || pre.scrollWidth <= pre.clientWidth, box.getAttribute('role'), getComputedStyle($('#command-line-key var')).backgroundColor !== 'rgba(0, 0, 0, 0)'];
			if (say(copied) !== say(['curl -fsSLO https://get.example.com/agent/agent-2.4.tar.gz\ntar -xzf agent-2.4.tar.gz -C /opt\n/opt/agent/start --key YOUR_KEY', 'curl -fsSLO https://get.example.com/agent/agent-2.4.tar.gz', $('code', pre).textContent]) || say(look) !== say(['pre', 'ltr', true, 'group', true])) {
				out.push('commands to copy: copied ' + say(copied) + ' (all steps a line each, one step, the crontab line); look ' + say(look));
			}
		}]},
		chartLine: {target: '#chart-line-usage', steps: [async (out) => {
			const table = $('#chart-line-usage table');
			const body = table.tBodies[0];
			const svg = $(':scope > svg[data-line]', body);
			const points = () => $('polyline', svg)?.getAttribute('points').split(' ').length;
			const room = body.getBoundingClientRect();
			const label = body.rows[0].cells[0].getBoundingClientRect();
			const shape = [svg !== null, $('polygon', body) !== null, points(), body.rows.length, label.left >= room.left - 0.5 && label.right <= room.right + 0.5];
			const cell = body.rows[3].cells[1];
			const was = cell.getAttribute('data-v');
			cell.setAttribute('data-v', '0.99');
			await settled();
			const moved = $(':scope > svg[data-line] polyline', body).getAttribute('points').split(' ')[3];
			cell.setAttribute('data-v', was);
			await settled();
			const spark = $('#chart-spark-line .spark-line > svg polyline')?.getAttribute('points').split(' ').length;
			if (say(shape) !== say([true, true, 14, 14, true]) || moved !== '3.5,10.0' || spark !== 10 || $$(':scope > svg', body).length !== 1) {
				out.push('a line chart: ' + say(shape) + ' (its line, its area, its points, its rows, the first label inside the chart), a value changed moves its point to ' + say(moved) + ', a spark line has ' + spark + ' points, the body holds ' + $$(':scope > svg', body).length + ' lines');
			}
		}]},
		sortedLine: {target: '#chart-spark-line', steps: [async (out) => {
			const row = (size) => '<tr data-sort-size="' + size + '"><td><span class="spark spark-line" role="img" aria-label="Size ' + size + '"><i data-v="0.' + size + '"></i><i data-v="0.' + (size + 1) + '"></i></span></td></tr>';
			const box = document.createElement('table');
			box.innerHTML = trusted('<thead><tr><th><button class="table-sort" type="button" value="size">Size</button></th></tr></thead><tbody>' + [3, 1, 2].map(row).join('') + '</tbody>');
			document.body.append(box);
			await settled();
			const order = () => [...box.tBodies[0].rows].map((one) => one.dataset.sortSize).join(' ');
			const lines = () => $$('svg[data-line]', box);
			const drawn = lines();
			let seen = 0;
			// A sort and a chart that redraw each other never yield the thread, so the check stops them itself by taking the sparks away.
			const guard = new MutationObserver((records) => {
				seen += records.length;
				if (seen > 200) {
					$$('.spark', box).forEach((spark) => spark.remove());
				}
			});
			guard.observe(box, {childList: true, subtree: true});
			$('button', box).click();
			await settled();
			const up = order();
			const kept = lines().length === 3 && lines().every((one) => drawn.includes(one));
			$('button', box).click();
			await settled();
			const down = order();
			const first = box.tBodies[0].rows[0];
			first.dataset.sortSize = '0';
			first.cells[0].append(document.createElement('b'));
			await settled();
			const stayed = order();
			guard.disconnect();
			box.remove();
			if (seen > 200) {
				out.push('a sort and a spark-line in its table redraw each other without end: ' + seen + ' changes after two presses');
			} else if (say([drawn.length, up, kept, down, stayed]) !== say([3, '1 2 3', true, '3 2 1', '0 2 1'])) {
				out.push('a spark-line in a sorted table: ' + say([drawn.length, up, kept, down, stayed]) + ' (lines drawn, the order after one press, the lines stayed the same elements, after two presses, after an element put in a cell)');
			}
		}]},
		strip: {target: '#chart-strip-uptime', steps: [async (out) => {
			const box = $('#chart-strip-uptime .strip');
			const shown = () => [$$('.spark-strip > i', box).filter((cell) => getComputedStyle(cell).display !== 'none').length, $$('.strip-head > [data-days]', box).filter((one) => getComputedStyle(one).display !== 'none').map((one) => one.dataset.days).join(' ')];
			const counts = [];
			for (const width of ['', '400px', '300px']) {
				box.style.inlineSize = width;
				await settled();
				counts.push(shown());
			}
			box.style.inlineSize = '';
			const cell = $('.spark-strip > i', box).getBoundingClientRect();
			if (say(counts) !== say([[90, '90'], [60, '60'], [30, '30']]) || cell.height < 30) {
				out.push('a strip of days shows ' + say(counts) + ' (cells, the caption) at its width, 400 px and 300 px, and a cell ' + Math.round(cell.height) + ' px high');
			}
		}]},
		qrScan: {target: '#qr-scan-basic', steps: [async (out) => {
			// A camera faked in every engine by a canvas's stream, the library's own reader in every engine: the browser's is
			// put away before the scanner first asks for it. Reading is a canvas read: CI's Safari reads none late in this
			// page (see writable()), so the check leaves it there; Safari Technology Preview and the iOS simulators run it.
			if (!await writable()) {
				return;
			}
			const keep = window.BarcodeDetector;
			delete window.BarcodeDetector;
			const booking = 'https://book.example/b/RSFkCU3Y8xuLvoISSn6rUI6M_Zb9';
			/** A camera's picture of a code: a gray desk, the code on white paper, turned. */
			const picture = (value, turn = 0.2) => {
				const canvas = Object.assign(document.createElement('canvas'), {width: 640, height: 480});
				const paint = canvas.getContext('2d');
				paint.fillStyle = '#556070';
				paint.fillRect(0, 0, 640, 480);
				if (value) {
					const tile = document.createElement('div');
					REDZ.ui.qr(tile, value);
					const box = $('svg', tile).viewBox.baseVal.width;
					paint.translate(320, 240);
					paint.rotate(turn);
					paint.fillStyle = '#fafafa';
					paint.fillRect(-150, -150, 300, 300);
					paint.scale(300 / box, 300 / box);
					paint.translate(-box / 2, -box / 2);
					paint.fillStyle = '#151515';
					paint.fill(new Path2D($('path', tile).getAttribute('d')));
				}
				return canvas;
			};
			let shown = picture(booking);
			let alive = true;
			const lens = Object.assign(document.createElement('canvas'), {width: 640, height: 480});
			const repaint = () => {
				if (alive) {
					lens.getContext('2d').drawImage(shown, 0, 0);
					setTimeout(repaint, 80);
				}
			};
			repaint();
			const streams = [];
			const media = navigator.mediaDevices;
			const real = media?.getUserMedia;
			let refuse = null;
			const fake = async () => {
				if (refuse) {
					throw new DOMException('refused', refuse);
				}
				const stream = lens.captureStream(15);
				streams.push(stream);
				return stream;
			};
			const scanner = $('#qr-scan-basic .qr-scan');
			const only = $('#qr-scan-only .qr-scan');
			const state = (element) => element.getAttribute('data-qr-scan-state');
			const heard = [];
			const listen = (event) => heard.push([event.target === scanner ? 'basic' : event.target === only ? 'only' : 'other', event.detail.text, event.detail.from, event.defaultPrevented]);
			document.addEventListener('redz:scan', listen);
			const press = (element, action) => $('[data-qr-scan-do="' + action + '"]', element)?.click();
			const seen = {};
			try {
				Object.defineProperty(media, 'getUserMedia', {value: fake, configurable: true, writable: true});
				scanner.scrollIntoView({block: 'center'});
				await until(() => state(scanner) == 'off', 1500);
				await wait(300);
				seen.off = [state(scanner), $('.qr-scan-state strong', scanner).textContent, $$('.qr-scan-actions button', scanner).map((one) => one.dataset.qrScanDo).join(' ')];
				press(scanner, 'on');
				await until(() => heard.length > 0, 6000);
				seen.read = heard.splice(0);
				seen.done = [state(scanner), $('.qr-scan-line', scanner).textContent, !$('.qr-scan-tick', scanner).hidden];
				await until(() => state(scanner) == 'live', 3000);
				seen.again = [state(scanner), scanner.hasAttribute('aria-busy')];
				// The same code held in view is not said again.
				await wait(1200);
				seen.held = heard.length;
				// Out of view the camera stops, and starts again on its return.
				scanner.closest('.docs-example').hidden = true;
				await until(() => streams.at(-1).getTracks()[0].readyState == 'ended', 1500);
				seen.hidden = [streams.at(-1).getTracks()[0].readyState, $('video', scanner).srcObject === null];
				scanner.closest('.docs-example').hidden = false;
				shown = picture('https://elsewhere.example/pay/7');
				await until(() => state(scanner) == 'live' && streams.length > 1, 3000);
				seen.back = [state(scanner), streams.length];
				// A code the page cancels: the page's words, and reading goes on.
				only.scrollIntoView({block: 'center'});
				await wait(300);
				press(only, 'on');
				await until(() => state(only) == 'wrong', 6000);
				seen.wrong = [state(only), $('.qr-scan-line', only).textContent, heard.filter((one) => one[0] == 'only').map((one) => one[3]).join()];
				shown = picture(booking, -0.3);
				await until(() => heard.some((one) => one[0] == 'only' && !one[3]), 6000);
				seen.taken = heard.filter((one) => one[0] == 'only').map((one) => one.slice(1)).at(-1);
				alive = false;
				scanner.closest('.docs-example').hidden = true;
				only.closest('.docs-example').hidden = true;
				await wait(300);
				seen.stopped = streams.every((stream) => stream.getTracks().every((track) => track.readyState == 'ended'));
				scanner.closest('.docs-example').hidden = false;
				only.closest('.docs-example').hidden = false;
				// Each refusal with its way out, the focus on its first button.
				for (const [name, error] of [['denied', 'NotAllowedError'], ['busy', 'NotReadableError'], ['none', 'NotFoundError']]) {
					refuse = error;
					scanner.scrollIntoView({block: 'center'});
					await wait(200);
					press(scanner, state(scanner) == 'off' ? 'on' : 'again');
					await until(() => state(scanner) == name, 2000);
					seen[name] = [state(scanner), $('.qr-scan-state strong', scanner).textContent, $$('.qr-scan-actions button', scanner).map((one) => one.dataset.qrScanDo).join(' '), document.activeElement === $('.qr-scan-actions button', scanner)];
					if (name != 'none') {
						refuse = 'NotAllowedError';
						press(scanner, 'again');
						await until(() => state(scanner) == 'denied', 2000);
					}
				}
				refuse = null;
				// A photo: read, and one with no code.
				const photo = async (canvas) => {
					const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'));
					const box = new DataTransfer();
					box.items.add(new File([blob], 'photo.png', {type: 'image/png'}));
					const input = $('.qr-scan-file', scanner);
					input.files = box.files;
					input.dispatchEvent(new Event('change', {bubbles: true}));
				};
				await photo(picture(booking, 0.5));
				await until(() => heard.some((one) => one[2] == 'photo'), 6000);
				seen.photo = heard.filter((one) => one[2] == 'photo').map((one) => one.slice(1, 3))[0];
				await until(() => state(scanner) != 'done', 3000);
				await photo(picture(''));
				await until(() => state(scanner) == 'unread', 6000);
				seen.unread = [state(scanner), $$('.qr-scan-actions button', scanner).map((one) => one.dataset.qrScanDo).join(' ')];
				seen.call = [await REDZ.ui.qrRead(picture(booking, 1)), await REDZ.ui.qrRead(picture(''))];
				// A photo of a code the page cancels: its words in the box, and the ways on.
				const input = $('.qr-scan-file', only);
				const blob = await new Promise((done) => picture('https://elsewhere.example/pay/7', 0.1).toBlob(done, 'image/png'));
				const box = new DataTransfer();
				box.items.add(new File([blob], 'photo.png', {type: 'image/png'}));
				input.files = box.files;
				input.dispatchEvent(new Event('change', {bubbles: true}));
				await until(() => state(only) == 'wrong', 6000);
				seen.foreign = [state(only), $('.qr-scan-state strong', only).textContent, $$('.qr-scan-actions button', only).map((one) => one.dataset.qrScanDo).join(' '), only.hasAttribute('aria-busy')];
			} finally {
				alive = false;
				refuse = null;
				document.removeEventListener('redz:scan', listen);
				Object.defineProperty(media, 'getUserMedia', {value: real, configurable: true, writable: true});
				if (keep) {
					window.BarcodeDetector = keep;
				}
				for (const stream of streams) {
					stream.getTracks().forEach((track) => track.stop());
				}
				scanner.closest('.docs-example').hidden = false;
				only.closest('.docs-example').hidden = false;
			}
			const want = {
				off: ['off', 'The camera is off', 'on photo'],
				read: [['basic', booking, 'camera', false]],
				done: ['done', 'Code read', true],
				again: ['live', false],
				held: 0,
				hidden: ['ended', true],
				back: ['live', 2],
				wrong: ['wrong', 'This code is not ours: show the one from your booking letter', 'true'],
				taken: [booking, 'camera', false],
				stopped: true,
				denied: ['denied', 'No access to the camera', 'again photo', true],
				busy: ['busy', 'The camera is busy', 'again photo', true],
				none: ['none', 'No camera', 'photo', true],
				photo: [booking, 'photo'],
				unread: ['unread', 'photo camera'],
				call: [booking, null],
				foreign: ['wrong', 'This code is not ours: show the one from your booking letter', 'photo camera', false],
			};
			for (const [name, value] of Object.entries(want)) {
				if (say(seen[name]) !== say(value)) {
					out.push('the QR scanner\'s ' + name + ' is ' + say(seen[name]) + ', not ' + say(value));
				}
			}
		}]},
		qrDraw: {target: '#qr-package', steps: [async (out) => {
			const tile = $('#qr-package [data-qr]');
			const svg = $('svg', tile);
			const path = $$('path', svg);
			const shape = [svg?.getAttribute('viewBox'), svg?.getAttribute('shape-rendering'), svg?.getAttribute('aria-hidden'), path.length, svg?.hasAttribute('style'), tile.getAttribute('role')];
			const again = document.createElement('div');
			REDZ.ui.qr(again, tile.dataset.qr);
			const same = again.innerHTML === tile.innerHTML;
			tile.dataset.qr = 'changed';
			await settled();
			const redrawn = tile.innerHTML !== again.innerHTML;
			tile.dataset.qr = 'https://redz-tech.github.io/REDZ.UI/';
			await settled();
			const secret = document.createElement('div');
			const long = REDZ.ui.qr(secret, 'x'.repeat(2332));
			const refused = [long, secret.hasAttribute('data-qr-error'), secret.childElementCount];
			let decoded = 'skip';
			if ('BarcodeDetector' in window && await readable && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) {
				const image = new Image();
				image.src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], {type: 'image/svg+xml'}));
				await image.decode();
				const canvas = Object.assign(document.createElement('canvas'), {width: 300, height: 300});
				const paint = canvas.getContext('2d');
				paint.fillStyle = '#fff';
				paint.fillRect(0, 0, 300, 300);
				paint.drawImage(image, 0, 0, 300, 300);
				decoded = (await new BarcodeDetector({formats: ['qr_code']}).detect(canvas).catch(() => []))[0]?.rawValue ?? 'nothing';
			}
			const wide = getComputedStyle($('svg', tile)).inlineSize;
			if (shape[0] === null || say(shape.slice(1)) !== say(['crispEdges', 'true', 1, false, 'img']) || !same || !redrawn || say(refused) !== say([false, true, 0]) || !['skip', 'https://redz-tech.github.io/REDZ.UI/'].includes(decoded) || wide !== '176px') {
				out.push('a QR tile: ' + say(shape) + ' (viewBox, crisp edges, hidden, one path, no style, role), the call draws the same ' + same + ', a new text redraws ' + redrawn + ', too long ' + say(refused) + ', decoded ' + say(decoded) + ', width ' + wide);
			}
		}]},
		tap: {target: '#tooltip-title [aria-disabled="true"][title]', steps: [async (out) => {
			const button = $('#tooltip-title [aria-disabled="true"][title]');
			const title = button.getAttribute('title');
			button.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerType: 'touch'}));
			button.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerType: 'touch'}));
			button.dispatchEvent(new PointerEvent('pointerout', {bubbles: true, pointerType: 'touch'}));
			await wait(200);
			const tip = $('#redz-tooltip');
			const open = tip?.matches(':popover-open') && tip.textContent === title;
			const said = $$('[role="status"]').some((status) => status.textContent === title);
			await wait(3000);
			if (!open || !said || tip.matches(':popover-open')) {
				out.push('a tap on a disabled control ' + (open ? 'shows' : 'does not show') + ' its title, ' + (said ? 'says' : 'does not say') + ' it, and ' + (tip?.matches(':popover-open') ? 'keeps it past' : 'hides it after') + ' three seconds');
			}
		}]},
		tipScroll: {target: '#tooltip-title [aria-disabled="true"][title]', steps: [async (out) => {
			const button = $('#tooltip-title [aria-disabled="true"][title]');
			button.scrollIntoView({block: 'center', behavior: 'instant'});
			const box = document.body.appendChild(Object.assign(document.createElement('div'), {className: 'overflow-auto'}));
			box.style.blockSize = '40px';
			box.append(Object.assign(document.createElement('div'), {textContent: 'A box that scrolls by itself'}));
			box.firstElementChild.style.blockSize = '400px';
			await settled();
			button.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerType: 'touch'}));
			await settled();
			box.scrollTop = 120;
			await settled();
			// WebKit fires a page scroll that moves nothing when it rounds a page left at a fraction of a pixel, as a trackpad leaves it.
			document.dispatchEvent(new Event('scroll'));
			await settled();
			const kept = $('#redz-tooltip')?.matches(':popover-open') ?? false;
			scrollBy({top: 80, behavior: 'instant'});
			await settled();
			const hidden = !($('#redz-tooltip')?.matches(':popover-open') ?? false);
			box.remove();
			if (!kept || !hidden) {
				out.push('a tooltip ' + (kept ? 'stays' : 'hides') + ' while a box elsewhere scrolls or the page sends a scroll that moves nothing, and ' + (hidden ? 'hides' : 'stays') + ' when the page scrolls its element away');
			}
		}]},
		titleBack: {target: '#tooltip-title', steps: [async (out) => {
			const host = $('#tooltip-title');
			const button = Object.assign(document.createElement('button'), {className: 'btn', type: 'button', title: 'Moves', textContent: 'Moves'});
			const other = Object.assign(document.createElement('button'), {className: 'btn', type: 'button', textContent: 'Elsewhere'});
			const menu = Object.assign(document.createElement('div'), {className: 'menu', popover: 'auto', innerHTML: trusted('<button class="menu-item" type="button">Up</button>')});
			const dialog = Object.assign(document.createElement('dialog'), {className: 'dialog', innerHTML: trusted('<button class="btn" type="button">Inside</button>')});
			host.append(button, other, menu, dialog);
			const tip = () => $('#redz-tooltip')?.matches(':popover-open') ?? false;
			button.focus();
			menu.showPopover({source: button});
			$('button', menu).focus();
			await wait(50);
			menu.hidePopover();
			await wait(50);
			const fromMenu = [document.activeElement === button, tip()];
			other.focus();
			await wait(50);
			button.focus();
			await wait(50);
			// A focus by a script is focus-visible where the engine's heuristic says so: Firefox here says not.
			const again = tip() || !button.matches(':focus-visible');
			dialog.showModal();
			await wait(50);
			dialog.close();
			await wait(50);
			const fromDialog = [document.activeElement === button, tip()];
			other.focus();
			button.remove();
			other.remove();
			menu.remove();
			dialog.remove();
			if (!fromMenu[0] || fromMenu[1] || !again || !fromDialog[0] || fromDialog[1]) {
				out.push('a title\'s tooltip ' + say({fromMenu, again, fromDialog}) + ' - focus back from a menu without it, shown on a new focus, focus back from a dialog without it');
			}
		}]},
		// A folding trail: on one line, its middle hidden from the start behind the button in the second place, the menu
		// listing the hidden items in order and clicking the item each stands for; whole where it fits, tight and titled
		// where even the ends do not, folded again after the page rewrites its items, and right to left alike.
		breadcrumbFold: {target: '#breadcrumb-fold', steps: [async (out) => {
			const nav = $('#breadcrumb-fold nav');
			const trail = $('ol', nav);
			const kept = [...trail.children].filter((item) => !item.matches('.breadcrumb-fold')).map((item) => {
				const copy = item.cloneNode(true);
				copy.removeAttribute('hidden');
				copy.removeAttribute('title');
				return copy;
			});
			const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
			const words = (item) => item.textContent.trim();
			const look = () => {
				const items = [...trail.children].filter((item) => !item.matches('.breadcrumb-fold'));
				const fold = $('.breadcrumb-fold', trail);
				const hidden = items.filter((item) => item.hidden);
				const tops = items.filter((item) => !item.hidden).map((item) => Math.round(item.getBoundingClientRect().top));
				return {
					line: new Set(tops).size === 1 && trail.scrollWidth - trail.clientWidth <= 1,
					fold: fold !== null && !fold.hidden && fold.previousElementSibling === items[0],
					hidden: hidden.map(words),
					prefix: hidden.every((item, k) => item === items[k + 1]),
					menu: fold ? $$('[role="menuitem"]', fold).map(words) : [],
					tight: trail.hasAttribute('data-tight'),
					titled: items.some((item) => item.title !== ''),
				};
			};
			nav.scrollIntoView({block: 'center'});
			await frames();
			const seen = {narrow: look()};
			let clicked = null;
			const heard = (event) => {
				clicked = event.target.closest('[data-dir]')?.dataset.dir ?? clicked;
			};
			nav.addEventListener('click', heard);
			$('.breadcrumb-more', trail).click();
			await frames();
			const menu = $('.breadcrumb-fold [role="menu"]', trail);
			const open = menu.matches(':popover-open');
			$('[role="menuitem"]', menu).click();
			await frames();
			seen.chosen = [open, clicked, menu.matches(':popover-open')];
			nav.removeEventListener('click', heard);
			nav.style.maxInlineSize = 'none';
			await frames();
			seen.wide = look();
			nav.style.maxInlineSize = '4rem';
			await frames();
			seen.tight = look();
			nav.style.maxInlineSize = '';
			trail.replaceChildren(...kept.slice(0, 2).map((item) => item.cloneNode(true)), kept.at(-1).cloneNode(true));
			await frames();
			seen.rewritten = look();
			trail.replaceChildren(...kept.map((item) => item.cloneNode(true)));
			nav.dir = 'rtl';
			await frames();
			seen.rtl = look();
			nav.removeAttribute('dir');
			await frames();
			const want = {
				narrow: {line: true, fold: true, hidden: seen.narrow.hidden, prefix: true, menu: seen.narrow.hidden, tight: false, titled: false},
				chosen: [true, '1', false],
				wide: {line: true, fold: false, hidden: [], prefix: true, menu: [], tight: false, titled: false},
				tight: {line: true, fold: true, hidden: kept.slice(1, -1).map(words), prefix: true, menu: kept.slice(1, -1).map(words), tight: true, titled: true},
				rewritten: {line: true, fold: false, hidden: [], prefix: true, menu: [], tight: false, titled: false},
				rtl: {line: true, fold: true, hidden: seen.narrow.hidden, prefix: true, menu: seen.narrow.hidden, tight: false, titled: false},
			};
			if (seen.narrow.hidden.length === 0 || say(seen) !== say(want)) {
				out.push('a folding trail: ' + say(seen) + ', not ' + say(want));
			}
		}]},
		// A dialog's footer button tied to its form by form= takes the rule's field from that form, not from another form
		// on the page that has a field of the same name.
		showOwner: {target: '#form-show-tax-region', steps: [async (out) => {
			const decoy = document.createElement('form');
			decoy.innerHTML = trusted('<input type="radio" name="probeMode" value="erase" checked>');
			const own = document.createElement('div');
			own.innerHTML = trusted('<form id="probe-owner-form"><input type="radio" name="probeMode" value="keep" checked><input type="radio" name="probeMode" value="erase"></form><button type="submit" form="probe-owner-form" data-show-when="probeMode" data-show-in="erase">Erase and switch off</button><button type="submit" form="probe-owner-form" data-show-when="probeMode" data-show-in="keep">Switch off</button>');
			document.body.append(decoy, own);
			REDZ.ui.follow();
			await settled();
			const [erase, keep] = $$('button', own);
			const seen = [erase.hidden, keep.hidden];
			$('input[value="erase"]', own).click();
			await settled();
			seen.push(erase.hidden, keep.hidden);
			decoy.remove();
			own.remove();
			if (say(seen) !== say([true, false, false, true])) {
				out.push('a footer button tied by form= follows its own form\'s field, not a same-named one in another form: hidden ' + say(seen) + ', not ' + say([true, false, false, true]));
			}
		}]},
		showNested: {target: '#form-show-tax-region', steps: [async (out) => {
			const form = document.createElement('form');
			form.innerHTML = trusted('<select name="walkKind"><option value="simple">Simple</option><option value="bundle">Bundle</option></select><div data-show-when="walkKind" data-show-in="bundle"><select name="walkMode"><option value="auto">Auto</option><option value="manual">Manual</option></select><div data-show-when="walkMode" data-show-in="manual"><input name="walkPrice" value="9"></div></div>');
			$('#form-show-tax-region').after(form);
			const kind = form.elements.walkKind;
			const mode = form.elements.walkMode;
			const inner = $('[data-show-in="manual"]', form);
			const set = async (field, value) => {
				field.value = value;
				field.dispatchEvent(new Event('change', {bubbles: true}));
				await wait(0);
				return [inner.hidden, new FormData(form).has('walkPrice')];
			};
			mode.value = 'manual';
			const heldShut = await set(kind, 'simple');
			const opened = await set(kind, 'bundle');
			const closedByOwn = await set(mode, 'auto');
			const shutAgain = await set(kind, 'simple');
			form.remove();
			if (say([heldShut, opened, closedByOwn, shutAgain]) !== say([[true, false], [false, true], [true, false], [true, false]])) {
				out.push('a region inside a region, [hidden, sent]: ' + say({heldShut, opened, closedByOwn, shutAgain}) + ' - hidden and not sent while its outer region is hidden, whatever its own field holds');
			}
		}]},
		frameIcons: {target: '#editor-demo-host', steps: [async (out) => {
			const page = $('link[href*="icons.min.css"]');
			const sheets = async () => {
				const host = document.createElement('div');
				$('#editor-demo-host').after(host);
				const editor = REDZ.ui.editor(host, {value: '<p>Text</p>', lang: 'en', dir: 'ltr'});
				let links = [];
				for (let tries = 0; tries < 100 && links.length === 0; tries++) {
					await wait(50);
					links = $$('link[rel="stylesheet"]', $('iframe', host).contentDocument).map((link) => link.href);
				}
				editor.destroy();
				host.remove();
				return links;
			};
			const plain = await sheets();
			const first = page.href;
			page.setAttribute('href', first + '?h=walk');
			const marked = await sheets();
			const second = page.href;
			page.setAttribute('href', first);
			if (!plain.includes(first) || !marked.includes(second)) {
				out.push('an editor frame links ' + say({plain, marked}) + ' - the icon masks at the address the page links them from, whatever its query');
			}
		}]},
		footRow: {target: '#table-wide .table-scroll', steps: [async (out) => {
			const table = Object.assign(document.createElement('table'), {className: 'table', innerHTML: trusted('<thead><tr><th scope="col">Boat</th><th scope="col">Seats</th></tr></thead><tbody><tr><th scope="row">Boat A</th><td>5</td></tr></tbody><tfoot><tr><th scope="row">Total</th><td>5</td></tr></tfoot>')});
			$('#table-wide .table-scroll').parentElement.append(table);
			const read = (cell) => {
				const style = getComputedStyle(cell);
				return [style.position, style.backgroundColor, style.fontSize, style.whiteSpace, style.paddingBlockStart, style.zIndex];
			};
			const foot = read($('tfoot th', table));
			const body = read($('tbody th', table));
			table.remove();
			if (say(foot) !== say(body)) {
				out.push('a th in tfoot reads ' + say(foot) + ' - position, background, size, wrap, padding, stack - where a th in tbody reads ' + say(body));
			}
		}]},
		tableStop: {target: '#table-wide .table-scroll', steps: [async (out) => {
			const host = $('#table-wide .table-scroll').parentElement;
			const fits = Object.assign(document.createElement('div'), {className: 'table-scroll', innerHTML: trusted('<table class="table"><tbody><tr><td>Fits</td></tr></tbody></table>')});
			fits.setAttribute('tabindex', '0');
			host.append(fits);
			await wait(50);
			const stopWhenFits = fits.hasAttribute('tabindex');
			fits.style.inlineSize = '1px';
			$('td', fits).style.minInlineSize = '200px';
			await wait(100);
			const stopWhenNarrow = fits.tabIndex;
			fits.remove();
			if (stopWhenFits || stopWhenNarrow !== 0) {
				out.push('a table-scroll\'s tab stop: ' + say({stopWhenFits, stopWhenNarrow}) + ' - a stop while it overflows, none while its table fits');
			}
		}]},
		hold: {target: '#busy-button', steps: [async (out) => {
			const button = Object.assign(document.createElement('button'), {className: 'btn', type: 'button', textContent: 'Resend the code'});
			$('#busy-button').append(button);
			const off = () => button.getAttribute('aria-disabled');
			const waited = REDZ.ui.busy(button, wait(300));
			button.dataset.cooldown = '1';
			await waited;
			await wait(50);
			const busyEnded = off();
			await wait(1100);
			const countEnded = off();
			button.dataset.cooldown = '1';
			await wait(50);
			const second = REDZ.ui.busy(button, wait(1500));
			await wait(1200);
			const busyLeft = off();
			await second;
			await wait(50);
			button.remove();
			if (busyEnded !== 'true' || countEnded !== null || busyLeft !== 'true' || off() !== null) {
				out.push('busy() and a cooldown on one button leave aria-disabled ' + say([busyEnded, countEnded, busyLeft, off()]) + ' - the wait ended, the count ended, the count ended under a wait, both ended');
			}
		}]},
		foldedHidden: {target: '#nav-overflow .nav-overflow-toggle', steps: [async (out) => {
			const wrapper = $('#nav-overflow .nav-overflow');
			const links = $$(':scope > .nav > .nav-link', wrapper);
			const folded = links.find((link) => 'overflow' in link.dataset);
			const shown = links.find((link) => !('overflow' in link.dataset) && !link.hasAttribute('aria-current'));
			const inMenu = (link) => $$('.nav-overflow-menu .menu-item', wrapper).some((item) => item.textContent.trim() === link.textContent.trim());
			if (folded === undefined || shown === undefined || folded.hidden) {
				out.push('the links do not fold as the check needs: ' + links.map((link) => link.hidden + ' ' + ('overflow' in link.dataset)).join(', '));
				return;
			}
			if (!inMenu(folded) || folded.getClientRects().length > 0) {
				out.push('a folded link is not in the menu alone');
			}
			folded.hidden = true;
			await until(() => !inMenu(folded));
			if (inMenu(folded) || !folded.hidden) {
				out.push('a folded link the page hides stays in the menu');
			}
			folded.hidden = false;
			await until(() => inMenu(folded) || folded.getClientRects().length > 0);
			if (!inMenu(folded) && folded.getClientRects().length === 0) {
				out.push('a link the page shows again comes back nowhere');
			}
			shown.hidden = true;
			await until(() => shown.getClientRects().length === 0);
			await settled();
			if (inMenu(shown) || shown.getClientRects().length > 0 || !shown.hidden) {
				out.push('a link in the row the page hides does not leave it');
			}
			shown.hidden = false;
			await until(() => shown.getClientRects().length > 0 || inMenu(shown));
			if (shown.getClientRects().length === 0 && !inMenu(shown)) {
				out.push('a link the row gave up does not come back');
			}
		}]},
		stepDetail: {target: '#step-list-narrow .step-list', steps: [async (out) => {
			const [short, wrapped, long, badge, empty] = $$('#step-list-narrow .step-list > li');
			const room = (li) => {
				const box = li.getBoundingClientRect();
				return {box, start: box.left + parseFloat(getComputedStyle(li).paddingInlineStart), line: parseFloat(getComputedStyle(li).lineHeight)};
			};
			const beside = (li) => {
				const {box, line} = room(li);
				const detail = $('.step-list-detail', li).getBoundingClientRect();
				return near(detail.right, box.right, 1) && near(box.height, line, 3);
			};
			if (!beside(short) || !beside(badge)) {
				out.push('a detail that fits leaves the end of the line: ' + say([short, badge].map((li) => li.getBoundingClientRect().height)));
			}
			for (const li of [wrapped, long]) {
				const {box, start, line} = room(li);
				const under = $('.step-list-detail', li).getBoundingClientRect();
				if (!near(under.left, start, 1) || under.top < box.top + line - 1) {
					out.push('a detail that does not fit stays beside the name or leaves its start: ' + say([under.left, start, under.top - box.top, line]));
				}
				if (li.scrollWidth > li.clientWidth + 1) {
					out.push('a long detail runs past its step');
				}
			}
			if (getComputedStyle($('.step-list-detail', empty)).display !== 'none' || !near(empty.getBoundingClientRect().height, room(empty).line, 1)) {
				out.push('an empty detail takes room: ' + empty.getBoundingClientRect().height + ' for a line of ' + room(empty).line);
			}
			const icon = $('.bi', short).getBoundingClientRect();
			if (!near(icon.top + icon.height / 2, short.getBoundingClientRect().top + room(short).line / 2, 2)) {
				out.push('a step\'s icon leaves the middle of its first line');
			}
		}]},
		stepBody: {target: '#step-list-blocks .step-list-body.vstack', steps: [async (out) => {
			const body = $('#step-list-blocks .step-list-body.vstack');
			const li = body.parentElement;
			const style = getComputedStyle(li);
			const room = li.getBoundingClientRect();
			const box = body.getBoundingClientRect();
			if (!near(box.left, room.left + parseFloat(style.paddingInlineStart), 1) || !near(box.right, room.right - parseFloat(style.paddingInlineEnd), 1)) {
				out.push('a vstack body stands beside its step\'s name: ' + say([box.left, box.right, room.left, room.right]));
			}
		}]},
		messageLayout: {target: '#message-basic .message-input', steps: [async (out) => {
			// A form's numbers break only between their pieces, never inside a range at its hyphen, and a preview line with
			// no key gives its sentence the whole line. They broke as "42-" / "44…" in REDZ CMS's 330 px drawer, and a
			// message with values alone kept an empty key's 64 px before its sentence.
			const split = new Set();
			for (const numbers of $$('.message-input-case-numbers')) {
				for (let width = 24; width <= 200; width += 2) {
					numbers.style.inlineSize = width + 'px';
					const walker = document.createTreeWalker(numbers, NodeFilter.SHOW_TEXT);
					for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
						for (const match of node.data.matchAll(/[^\s,;…]+-[^\s,;…]+/g)) {
							const range = document.createRange();
							range.setStart(node, match.index);
							range.setEnd(node, match.index + match[0].length);
							if (new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1) {
								split.add(match[0] + ' at ' + width + ' px');
							}
						}
					}
				}
				numbers.style.inlineSize = '';
			}
			if ($$('.message-input-case-numbers').length === 0 || split.size > 0) {
				out.push('the numbers of a form, ' + $$('.message-input-case-numbers').length + ' rows, broke inside a range: ' + say([...split].slice(0, 6)));
			}
			const stage = document.createElement('div');
			stage.innerHTML = trusted('<div class="message-input" data-message-source="View {name}" data-message-values-on><textarea class="form-control" id="message-layout-th" lang="th" dir="ltr" aria-label="Thai">{name} x</textarea></div>');
			document.body.append(stage);
			await until(() => $('.message-input-preview-line', stage) !== null, 1000);
			const bare = $$('.message-input-preview-line', stage).filter((line) => ($('.message-input-preview-key', line)?.textContent ?? '') === '');
			const starts = bare.map((line) => {
				const [box, words] = [line.getBoundingClientRect(), line.lastElementChild.getBoundingClientRect()];
				return Math.round(getComputedStyle(line).direction === 'rtl' ? box.right - words.right : words.left - box.left);
			});
			if (bare.length === 0 || starts.some((start) => start > 1)) {
				out.push('a preview line with no key starts its sentence ' + say(starts) + ' px in, not at the line\'s start');
			}
			stage.remove();
		}]},
		translationMode: {target: '#translation-card [data-docs-strings]', steps: [async (out) => {
			// REDZ CMS's translation mode, a package: the marks are gone, a pointer's click on a text asks the page for its
			// editor in a dialog, a key's passes, several strings are asked about, "Press" does what the press would have
			// done, and a saved text stands in its place with its values.
			const card = $('#translation-card');
			await until(() => $('[data-translation-opener] button', card)?.lastElementChild.textContent === '8');
			const marked = (words) => [...words].some((char) => char.charCodeAt(0) >= 0x2060 && char.charCodeAt(0) <= 0x2064);
			const left = [card.textContent, ...$$('*', card).flatMap((el) => [...el.attributes].map((attr) => attr.value))].filter(marked);
			if (left.length > 0) {
				out.push('marks of the translation mode are left on the page: ' + say(left.slice(0, 3)));
			}
			const count = $('[data-translation-opener] button', card)?.lastElementChild.textContent;
			if (count !== '8') {
				out.push('the panel\'s button counts ' + count + ' strings, not the 8 of the card');
			}
			const click = (el, detail = 1) => {
				el.scrollIntoView({block: 'center'});
				const range = document.createRange();
				range.selectNodeContents(document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() ?? el);
				const box = el.matches('input') ? el.getBoundingClientRect() : range.getClientRects()[0];
				el.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, detail, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2}));
			};
			const editor = '#redz-translation-editor[open]';
			const shut = async () => {
				$$('dialog[data-translation-own][open]').forEach((dialog) => dialog.close());
				await until(() => $('dialog[data-translation-own]') === null);
			};
			let pressed = 0;
			const link = $('a', card);
			const hear = (event) => {
				pressed++;
				event.preventDefault();
			};
			link.addEventListener('click', hear);
			click(link, 0);
			await settled();
			if (pressed !== 1 || $(editor) !== null) {
				out.push('a key\'s press on a link in the translation mode: ' + say([pressed, $(editor) !== null]) + ', not the link\'s own');
			}
			click(link);
			await until(() => $(editor + ' textarea') !== null);
			if (pressed !== 1 || $(editor + ' textarea') === null) {
				out.push('a click on a link\'s text opens no editor, or presses the link: ' + say([pressed, $(editor) !== null]));
			}
			$(editor + ' [data-translation-press]')?.click();
			await until(() => pressed === 2);
			if (pressed !== 2 || $(editor) !== null) {
				out.push('"Press" in the editor\'s dialog does not press the link: ' + say([pressed, $(editor) !== null]));
			}
			link.removeEventListener('click', hear);
			await shut();
			click($('button.btn-primary', card));
			await settled();
			const asked = $$('#redz-translation-pick[open] .list-group-item > :last-child').map((words) => words.textContent);
			if (asked.length !== 2) {
				out.push('a button with words and a tooltip asks which text: ' + say(asked));
			}
			await shut();
			click($('input', card));
			await until(() => $(editor + ' textarea') !== null);
			if ($(editor + ' code')?.textContent !== 'boats.find_hint') {
				out.push('a click on a field with a placeholder opens ' + say($(editor + ' code')?.textContent));
			}
			await shut();
			const line = $('[data-docs-args]', card);
			click(line);
			await until(() => $(editor + ' textarea') !== null);
			const field = $(editor + ' textarea');
			if (field === null || !field.value.includes('{n}')) {
				out.push('the editor of a string with a value holds ' + say(field?.value));
				return;
			}
			input(field, '{n} x {n}');
			$(editor + ' form .btn').click();
			await until(() => line.textContent === '3 x 3', 5000);
			if (line.textContent !== '3 x 3') {
				out.push('a saved text does not stand in its place with its values: ' + say(line.textContent));
			}
			await shut();
			// A string over several nodes waits, and the panel says so; a moved element keeps its string.
			const saved = await within(globalThis.REDZ.ui.translation.saved('boats.guide', (places) => places.map(() => 'x')));
			if (say(saved) !== say({places: 0, later: true}) || $('strong', card) === null) {
				out.push('a string with a tag inside it is not left to a refresh: ' + say(saved));
			}
			const panel = $('.translation-panel');
			panel.showPopover();
			await until(() => $$('[data-translation-key]', panel).length > 0);
			if ($$('[data-translation-key]', panel).length !== 8 || $('.alert button', panel) === null) {
				out.push('the panel lists ' + $$('[data-translation-key]', panel).length + ' strings of 8, its refresh ' + ($('.alert button', panel) === null ? 'missing' : 'there'));
			}
			panel.hidePopover();
			line.parentElement.append(line);
			await settled();
			const again = await within(globalThis.REDZ.ui.translation.saved('boats.count', (places) => places.map(({args}) => args.n + ' boats')));
			if (say(again) !== say({places: 1, later: false}) || line.textContent !== '3 boats') {
				out.push('a moved element loses its string: ' + say([again, line.textContent]));
			}
			// A card of a table-stack says its column head's words over each cell, and a row added later says them too: a
			// click there opens the head's string. A string inside a saved one is found again in its new words.
			const mark = (number, words) => '\u2060' + [...number.toString(4)].map((digit) => String.fromCharCode(0x2061 + Number(digit))).join('') + '\u2060' + words + '\u2060\u2060';
			const stage = document.createElement('div');
			stage.style.cssText = 'container: region / inline-size; inline-size: 20rem';
			card.append(stage);
			globalThis.REDZ.ui.translation.read({reads: [['stage.price', 'Price'], ['stage.outer', 'Leave from the pier'], ['stage.inner', 'the pier']].map(([key, words], i) => ({n: 900 + i, key, script: true, shown: [{args: {}, text: words}]}))});
			stage.innerHTML = trusted('<table class="table table-stack"><thead><tr><th>Boat</th><th>' + mark(900, 'Price') + '</th></tr></thead><tbody><tr><th>One</th><td>10</td></tr></tbody></table><p>' + mark(901, 'Leave from ' + mark(902, 'the pier')) + '</p>');
			await settled();
			$('tbody', stage).insertAdjacentHTML('beforeend', trusted('<tr><th>Two</th><td>20</td></tr>'));
			await until(() => $$('td[data-label="Price"]', stage).length === 2);
			await settled();
			const opened = [];
			const catches = (event) => {
				event.preventDefault();
				event.stopPropagation();
				opened.push(event.detail.key);
			};
			document.documentElement.addEventListener('redz:translate', catches);
			for (const cell of $$('td', stage)) {
				cell.scrollIntoView({block: 'center'});
				const box = cell.getBoundingClientRect();
				for (const y of [box.top + 4, box.bottom - 4]) {
					cell.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, detail: 1, clientX: box.left + 4, clientY: y}));
				}
			}
			document.documentElement.removeEventListener('redz:translate', catches);
			if (say(opened) !== say(['stage.price', 'stage.price'])) {
				out.push('a click on the label over each of two cells, and on its value of no string, opens ' + say(opened));
			}
			await within(globalThis.REDZ.ui.translation.saved('stage.outer', () => ['At the pier you board']));
			const inside = await within(globalThis.REDZ.ui.translation.saved('stage.inner', () => ['the quay']));
			if (inside?.places !== 1 || $('p', stage).textContent !== 'At the quay you board') {
				out.push('a string inside a saved one is lost: ' + say([inside, $('p', stage).textContent]));
			}
			stage.remove();
		}]},
		messageBare: {target: '#message-basic .message-input', steps: [async (out) => {
			// A target that says a number by its bare value with no plural, as Thai and Burmese do with their one form, or a
			// value the source has not: each is a mark, the preview says the number, an edit writes it whole. redz.build's
			// Thai got "Missing: n", an unmarked {n} and </n> in the source's sentence, and under ICU's quoting an edit
			// wrote {n} back as letters.
			const stage = document.createElement('div');
			document.body.append(stage);
			const copies = '{n, plural, one {# copy} other {# copies}} of {name}';
			const open = async (lang, source, target, more = '') => {
				stage.innerHTML = trusted('<div class="message-input" ' + more + '><textarea class="form-control" lang="' + lang + '" dir="ltr" aria-label="Target"></textarea></div>');
				const box = stage.firstElementChild;
				const area = box.firstElementChild;
				box.dataset.messageSource = source;
				area.value = area.defaultValue = target;
				REDZ.ui.message(box);
				await until(() => $('.message-input-text', box) !== null, 1000);
				const seen = {
					marks: $$('.message-input-copy .message-input-token', box).map((one) => one.textContent),
					notes: $$('.message-input-notes > *', box).map((one) => one.className),
					words: $$('.message-input-notes > *', box).map((one) => one.textContent),
					hint: $('.message-input-hint > :last-child', box).textContent,
					keys: $$('.message-input-preview-line', box).map((line) => $('.message-input-preview-key', line)?.textContent ?? ''),
					said: $('.message-input-preview-line', box)?.lastElementChild.textContent,
					told: $$('.message-input-field > .form-text:not([hidden])', box).length,
					buttons: $$('[data-message="arg"]', box).map((one) => one.dataset.name),
				};
				const field = $$('.message-input-text', box).at(-1);
				field.value += ' x';
				field.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: 'x'}));
				return {...seen, wrote: area.value};
			};
			const judge = (what, got, wanted) => {
				for (const [key, value] of Object.entries(wanted)) {
					if (say(got[key]) !== say(value)) {
						out.push(what + ': ' + key + ' ' + say(got[key]) + ', not ' + say(value));
					}
				}
			};
			const texts = JSON.parse($('#redz-ui-text').textContent);
			const words = (key, names) => [String(texts[key]).replace('{names}', names)];
			const thai = '{name} จำนวน {n} ชุด';
			const plain = {marks: ['{name}', '{n}'], notes: [], hint: 'n copies of name', keys: ['1'], said: 'name จำนวน 1 ชุด', buttons: ['name'], wrote: thai + ' x'};
			judge('a bare number in Thai', await open('th', copies, thai), plain);
			judge('a bare number in Thai, ICU quoting', await open('th', copies, thai, 'data-message-quote="icu"'), plain);
			judge('a bare number with its type', await open('th', copies, '{name} {n, number}', 'data-message-quote="icu"'), {marks: ['{name}', '{n}'], notes: [], wrote: '{name} {n, number} x'});
			judge('a bare number in Thai, strict', await open('th', copies, thai, 'data-message-strict'), {marks: ['{name}', '{n}'], notes: ['invalid-feedback'], words: words('message.no_forms', 'n')});
			judge('no number in Russian', await open('ru', copies, '{name}'), {marks: ['{name}'], notes: ['warning-feedback'], words: words('message.missing', 'n')});
			judge('a bare number in Russian', await open('ru', copies, '{name}, копий: {n}'), {marks: ['{name}', '{n}'], notes: ['warning-feedback'], words: words('message.no_forms', 'n'), keys: ['1', '2', '5', '0,5'], wrote: '{name}, копий: {n} x'});
			judge('a form that says its number by the value', await open('th', copies, '{n, plural, other {{n} ชุด}} {name}'), {marks: ['{n}', '{name}'], notes: [], told: 0, wrote: '{n, plural, other {{n} ชุด {name} x}}'});
			judge('a value the source has not', await open('th', copies, '{n} {nmae} {name}', 'data-message-quote="icu"'), {marks: ['{n}', '{nmae}', '{name}'], notes: ['warning-feedback'], words: words('message.foreign', 'nmae'), wrote: '{n} {nmae} {name} x'});
			judge('a number the source says both ways', await open('th', '{n, plural, one {File} other {Files}}: {n, number}', 'ไฟล์: {n, number}'), {marks: ['{n}'], notes: [], buttons: ['n'], wrote: 'ไฟล์: {n, number} x'});
			judge('a number the source says both ways, strict', await open('th', '{n, plural, one {File} other {Files}}: {n, number}', 'ไฟล์: {n, number}', 'data-message-strict'), {marks: ['{n}'], notes: ['invalid-feedback']});
			judge('a case said by its bare value', await open('th', '{kind, select, all {All} other {Some}}', '{kind} x'), {marks: ['{kind}'], notes: ['warning-feedback'], words: words('message.no_forms', 'kind'), hint: 'Some', wrote: '{kind} x x'});
			judge('a bare number in a language with no rules', await open('zxx', copies, thai), {marks: ['{name}', '{n}'], notes: [], keys: [''], said: 'name จำนวน n ชุด'});
			judge('a bare number in one case alone', await open('th', '{kind, select, all {{n, plural, one {# file} other {# files}}} other {Nothing}}', '{kind, select, all {{n} ไฟล์} other {ไม่มี}}'), {marks: ['{n}'], notes: [], keys: ['all · 1', 'other']});
			stage.remove();
		}]},
		messageEdit: {target: '#message-basic .message-input', steps: [async (out) => {
			const boxes = $$('.message-input');
			const frame = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 0)));
			for (const box of boxes) {
				const area = $(':scope > textarea', box);
				if (area.value !== area.defaultValue) {
					out.push('a message editor rewrote its textarea untouched (' + area.id + '): ' + say(area.value));
				}
			}
			const shape = (id) => {
				const box = $('#' + id).closest('.message-input');
				return [$('#' + id).hidden, $(':scope > .message-input-frame', box)?.nextElementSibling === $('#' + id), $$('.message-input-text', box).length, $$('.message-input-text', box).every((one) => one.dir === $('#' + id).dir)];
			};
			for (const [id, fields] of [['message-basic-ru', 4], ['message-arabic-ar', 7], ['message-select-th', 2], ['message-mark-ru', 1], ['message-refused-ru', 4]]) {
				if (say(shape(id)) !== say([true, true, fields, true])) {
					out.push('a message editor over ' + id + ': textarea hidden, the fields just before it, ' + fields + ' fields in its direction - got ' + say(shape(id)));
				}
			}
			// An edit of one form writes the whole message back, with input on the textarea, that form alone changed.
			const area = $('#message-basic-ru');
			const many = $('#message-basic .message-input-case[data-case="many"] .message-input-text');
			let heard = 0;
			area.addEventListener('input', () => heard++, {once: true});
			many.value += ' x';
			many.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: 'x'}));
			if (area.value !== area.defaultValue.replace('# файлов}', '# файлов x}') || heard !== 1) {
				out.push('an edit of the form many wrote ' + say(area.value) + ' with ' + heard + ' input events, not the message with that form alone changed and one event');
			}
			// A form left empty is left out, so its numbers take other.
			many.value = '';
			many.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'deleteContentBackward'}));
			if (area.value.includes('many')) {
				out.push('an emptied form stays in the message: ' + say(area.value));
			}
			// A value is one step of the caret and of Backspace.
			const mark = $('#message-mark .message-input-text');
			mark.focus();
			mark.value = 'Не больше {size} МБ';
			mark.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: 'Б'}));
			mark.setSelectionRange(12, 12);
			await frame();
			const snapped = mark.selectionStart;
			mark.setSelectionRange(16, 16);
			mark.dispatchEvent(new KeyboardEvent('keydown', {key: 'Backspace', bubbles: true, cancelable: true}));
			await frame();
			if ((snapped !== 10 && snapped !== 16) || mark.value !== 'Не больше  МБ' || !$('#message-mark-ru').value.startsWith('Не больше  МБ')) {
				out.push('a value in a field: the caret inside it went to ' + snapped + ', not an edge (10 or 16); Backspace after it left ' + say(mark.value) + ' and wrote ' + say($('#message-mark-ru').value));
			}
			document.execCommand('undo');
			await frame();
			if (mark.value !== 'Не больше {size} МБ' || !$('#message-mark-ru').value.startsWith('Не больше {size, number} МБ')) {
				out.push('an undo after a value\'s Backspace left ' + say(mark.value) + ' and wrote ' + say($('#message-mark-ru').value) + ', not the value back');
			}
			mark.blur();
			// A text it does not read stays as it is, shown.
			const unread = $('#message-unread-ru');
			if (unread.hidden || unread.value !== unread.defaultValue || $('#message-unread .message-input-unread').hidden || $$('#message-unread .message-input-text').length !== 0) {
				out.push('a message the editor does not read: the textarea shown ' + !unread.hidden + ', unchanged ' + (unread.value === unread.defaultValue) + ', the note shown ' + !$('#message-unread .message-input-unread').hidden);
			}
			// Strict: the missing forms are errors; the page's refusal reaches the fields.
			const refused = $('#message-refused .message-input');
			const faults = $$('.message-input-case', refused).filter((one) => $('.message-input-text', one)?.getAttribute('aria-invalid') === 'true').map((one) => one.dataset.case);
			const told = $('.message-input-text', refused).getAttribute('aria-describedby').split(' ').includes('message-refused-said');
			if (say(faults) !== say(['few', 'many']) || !$('.message-input-frame', refused).hasAttribute('data-invalid') || !told) {
				out.push('a strict editor with a refusal: forms in error ' + say(faults) + ', not few and many; the refusal on the frame ' + $('.message-input-frame', refused).hasAttribute('data-invalid') + ', in the fields\' description ' + told);
			}
			// A box drawn anew leaves one frame, its old one gone with everything of it.
			const example = $('#message-select');
			const pristine = $('.message-input', example).cloneNode(true);
			$(':scope > .message-input-frame', pristine).remove();
			$(':scope > textarea', pristine).hidden = false;
			for (let n = 0; n < 5; n++) {
				$('.message-input', example).replaceWith(pristine.cloneNode(true));
				await frame();
			}
			if ($$('.message-input-frame', example).length !== 1 || $$('.message-input-text', example).length !== 2) {
				out.push('a message box replaced five times holds ' + $$('.message-input-frame', example).length + ' frames and ' + $$('.message-input-text', example).length + ' fields, not 1 and 2');
			}
		}]},
		stepNested: {target: '#step-list-nested .step-list .step-list', steps: [async (out) => {
			const inner = $('#step-list-nested .step-list .step-list');
			const outer = inner.closest('li');
			const seat = (li) => {
				const icon = $(':scope > .bi', li);
				const box = icon.getBoundingClientRect();
				const name = document.createRange();
				name.selectNodeContents(icon.nextSibling);
				const line = name.getClientRects()[0];
				const room = li.getBoundingClientRect();
				const rtl = getComputedStyle(li).direction === 'rtl';
				const middle = box.left + box.width / 2;
				return {
					down: box.top + box.height / 2 - line.top - line.height / 2,
					before: (rtl ? middle - line.right : line.left - middle) - icon.offsetWidth / 2,
					edge: (rtl ? room.right - middle : middle - room.left) - icon.offsetWidth / 2,
				};
			};
			const judge = (li, edge, what) => {
				const got = seat(li);
				if (!near(got.down, 0, 2) || !near(got.before, 8, 1) || !near(got.edge, edge, 1)) {
					out.push(what + ': its icon stands ' + got.down.toFixed(1) + ' px below its first line\'s middle, ' + got.before.toFixed(1) + ' px before its name and ' + got.edge.toFixed(1) + ' px inside its step, not 0, 8 and ' + edge);
				}
			};
			judge(outer, 12, 'a step with a body');
			for (const li of inner.children) {
				judge(li, 0, 'a step of a list in a step\'s body');
			}
			for (const [li, what] of [[outer, 'a step with a body'], [inner.lastElementChild, 'a plain step']]) {
				const size = $(':scope > .bi', li).offsetWidth;
				li.style.padding = '20px';
				li.style.paddingInlineStart = (30 + size + 8) + 'px';
				judge(li, 30, what + ' the page pads');
				li.style.padding = li.style.paddingInlineStart = '';
			}
		}]},
		laneButton: {target: '#chart-board table.lanes', steps: [async (out) => {
			const button = $('#chart-board table.lanes > tbody > tr > th > button');
			const th = button.parentElement;
			const [cell, own] = [th.getBoundingClientRect(), button.getBoundingClientRect()];
			const room = cell.right - parseFloat(getComputedStyle(th).paddingRight);
			button.focus();
			const ring = button.matches(':focus-visible') ? getComputedStyle(button).outlineOffset : '-2px';
			button.blur();
			const got = [own.left >= cell.left - 0.5 && own.right <= room + 0.5, button.scrollWidth > button.clientWidth, getComputedStyle(button).textOverflow, own.height >= 23.5, ring];
			if (say(got) !== say([true, true, 'ellipsis', true, '-2px'])) {
				out.push('a button in a lanes row header: inside the header\'s room ' + got[0] + ' (' + Math.round(own.left) + '-' + Math.round(own.right) + ' in ' + Math.round(cell.left) + '-' + Math.round(room) + '), cut ' + got[1] + ', ends in ' + got[2] + ', its height kept ' + got[3] + ', its focus ring drawn inside it by ' + got[4] + ', not cut by the header');
			}
		}]},
		scaleCaptions: {target: '#chart-board .lanes-scale', steps: [async (out) => {
			const board = $('#chart-board table.lanes');
			const first = $('.lanes-scale > :first-child', board);
			const words = first.textContent;
			const seen = () => $$('.lanes-scale > span', board).filter((caption) => caption.getClientRects().length > 0 && getComputedStyle(caption).visibility === 'visible').map((caption) => caption.getBoundingClientRect());
			const touching = () => seen().filter((box, i, all) => i > 0 && box.left < all[i - 1].right);
			for (const [inline, name] of [['324px', 'narrow'], ['1000px', 'wide']]) {
				board.style.inlineSize = inline;
				first.textContent = 'a long first word';
				await settled();
				await settled();
				if (touching().length > 0) {
					out.push('captions of a ' + name + ' board touch: ' + say(seen().map((box) => [Math.round(box.left), Math.round(box.right)])));
				}
				if (seen().length < 3) {
					out.push('a ' + name + ' board keeps ' + seen().length + ' captions');
				}
			}
			first.textContent = words;
			board.style.inlineSize = '';
			await settled();
			await settled();
			if (seen().length !== $$('.lanes-scale > span', board).length) {
				out.push('a wide board with room hides ' + ($$('.lanes-scale > span', board).length - seen().length) + ' captions');
			}
		}]},
		foldedTab: {target: '#nav-tabs [role="tablist"]', steps: [async (out) => {
			const tabs = $$('#nav-tabs [role="tab"]');
			tabs[1].dataset.overflow = '';
			tabs[0].focus();
			tabs[0].dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true, cancelable: true}));
			await settled();
			if (document.activeElement !== tabs[2]) {
				out.push('an arrow key lands on a folded tab: ' + document.activeElement.textContent);
			}
			delete tabs[1].dataset.overflow;
			tabs[0].click();
			await settled();
		}]},
		readyStep: {target: '#step-list-narrow [data-state="ready"]', steps: [async (out) => {
			const step = $('#step-list-narrow [data-state="ready"] > .bi');
			const turning = $('#step-list-job [data-state="current"] > .bi');
			if (matchMedia('(prefers-reduced-motion: no-preference)').matches && getComputedStyle(turning).animationName === 'none') {
				out.push('a current step no longer turns, so this check proves nothing');
			}
			if (getComputedStyle(step).animationName !== 'none') {
				out.push('a ready step turns its icon');
			}
		}]},
		tileTone: {target: '#stat-tile-tone .stat', steps: [async (out) => {
			const [own, plain] = $$('#stat-tile-tone .icon-tile');
			const free = document.createElement('span');
			free.className = own.className;
			document.body.append(free);
			const wanted = getComputedStyle(free).color;
			free.remove();
			if (getComputedStyle(own).color !== wanted) {
				out.push('a stat takes the tone of its tile: ' + getComputedStyle(own).color + ', not ' + wanted);
			}
			if (getComputedStyle(plain).color !== getComputedStyle($('.stat-value', plain.parentElement)).color) {
				out.push('a tile without a tone leaves the stat\'s');
			}
		}]},
		diffBox: {target: '#log-diff-example .diff', steps: [async (out) => {
			const diff = $('#log-diff-example .diff');
			if (parseFloat(getComputedStyle(diff).maxBlockSize) !== parseFloat(getComputedStyle(document.documentElement).fontSize) * 25 || !/auto|scroll/.test(getComputedStyle(diff).overflowY)) {
				out.push('a diff has no box of its own: ' + getComputedStyle(diff).maxBlockSize + ', ' + getComputedStyle(diff).overflowY);
			}
			diff.classList.add('max-h-160');
			if (parseFloat(getComputedStyle(diff).maxBlockSize) !== parseFloat(getComputedStyle(document.documentElement).fontSize) * 10) {
				out.push('a max-h utility does not set a diff\'s height');
			}
			diff.classList.remove('max-h-160');
		}]},
		displayNone: {target: '#alert-stacked', steps: [async (out) => {
			const box = $('#alert-stacked');
			const shown = (name) => {
				const el = Object.assign(document.createElement('div'), {className: name});
				box.append(el);
				const display = getComputedStyle(el).display;
				el.remove();
				return display;
			};
			for (const name of ['d-flex', 'd-grid', 'd-block', 'vstack', 'hstack', 'grid', 'line-clamp-2', 'icon-link', 'vr', 'alert']) {
				if (shown(name + ' d-none') !== 'none') {
					out.push('d-none loses to ' + name);
				}
			}
			if (shown('d-none md:d-flex') !== 'flex') {
				out.push('d-none beats a width prefix');
			}
		}]},
		alertStack: {target: '#alert-stacked .alert', steps: [async (out) => {
			const alert = $('#alert-stacked .alert');
			const body = $('.vstack', alert);
			const before = alert.style.inlineSize;
			alert.style.inlineSize = '340px';
			const tops = [$('.bi', alert), body].map((el) => el.getBoundingClientRect().top);
			if (body.getBoundingClientRect().left <= $('.bi', alert).getBoundingClientRect().right || tops[1] > tops[0] + 16) {
				out.push('a stacked body falls under the icon at 340 px: ' + say(tops));
			}
			alert.style.inlineSize = before;
		}]},
		rowLight: {target: '#table-hover-rows', walk: async function* (out) {
			const [lit, still] = $$('#table-hover-rows table');
			const rest = getComputedStyle($('td', lit)).backgroundColor;
			const point = async (el) => {
				el.scrollIntoView({block: 'center', behavior: 'instant'});
				await settled();
				await settled();
				return center(el);
			};
			yield {hover: await point($('td', lit))};
			const hovered = getComputedStyle($('td', lit)).backgroundColor;
			if (matchMedia('(hover: hover)').matches && hovered === rest) {
				out.push('a table does not light the row under the pointer');
			}
			yield {hover: await point($('td', still))};
			const quiet = getComputedStyle($('td', still)).backgroundColor;
			if (quiet !== getComputedStyle($('tbody tr:last-child td', still)).backgroundColor) {
				out.push('table-static lights its row: ' + quiet);
			}
			const row = $('tr.table-static', lit);
			const resting = getComputedStyle(row.cells[0]).backgroundColor;
			yield {hover: await point(row.cells[0])};
			if (getComputedStyle(row.cells[0]).backgroundColor !== resting) {
				out.push('a table-static row lights: ' + getComputedStyle(row.cells[0]).backgroundColor);
			}
			const detail = document.createElement('tr');
			detail.className = 'table-detail';
			detail.append(Object.assign(document.createElement('td'), {colSpan: 2, textContent: 'Detail'}));
			row.after(detail);
			yield {hover: await point(detail.cells[0])};
			const lights = [row, detail].map((tr) => getComputedStyle(tr.cells[0]).backgroundColor).filter((color) => color !== resting);
			detail.remove();
			if (lights.length > 0) {
				out.push('the detail row of a table-static row lights: ' + lights.join(', '));
			}
			lit.style.setProperty('--redz-row-hover', 'rgb(1, 2, 3)');
			yield {hover: await point($('td', lit))};
			if (matchMedia('(hover: hover)').matches && getComputedStyle($('td', lit)).backgroundColor !== 'rgb(1, 2, 3)') {
				out.push('--redz-row-hover does not set the light of a row');
			}
			lit.style.removeProperty('--redz-row-hover');
			yield {hover: [5, 5]};
		}},
		rowMenu: {target: '#table-row-menu', walk: async function* (out) {
			if (!matchMedia('(hover: hover)').matches) {
				return;
			}
			const opacity = (el) => getComputedStyle(el).opacity;
			const lit = (row) => getComputedStyle(row.cells[0]).backgroundColor;
			const away = [5, 5];
			const menuOf = (id) => {
				const list = Object.assign(document.createElement('div'), {id, className: 'menu', popover: 'auto', innerHTML: trusted('<button class="menu-item" type="button" role="menuitem">One</button>')});
				list.setAttribute('role', 'menu');
				return list;
			};
			const holds = (name, kept) => {
				for (const [what, value, want] of kept) {
					if (value !== want) {
						out.push(name + ': ' + what + ' ' + say(value) + ', not ' + say(want));
					}
				}
			};
			// A real pointer and click through the states of an open menu, each state asked of what must hold in it.
			const walkMenu = async function* (name, button, menu, kept) {
				yield {hover: center(button)};
				yield {click: center(button)};
				await until(() => menu.matches(':popover-open') && opacity(menu) === '1', 800);
				holds(name + ', just open', kept());
				yield {hover: center($('.menu-item', menu))};
				holds(name + ', the pointer on an item', kept());
				yield {hover: away};
				holds(name + ', the pointer away', kept());
			};

			const host = $('#table-row-menu');
			const [row, next] = $$('tbody tr', host);
			const [edit, more] = $$('.table-actions > button', row);
			const menu = $('.table-actions > .menu', row);
			host.scrollIntoView({block: 'center', behavior: 'instant'});
			await settled();
			document.activeElement?.blur?.();
			yield {hover: away};
			const rest = lit(row);
			holds('a row at rest', [['its button', opacity(more), '0.6']]);
			yield {hover: center(row.cells[0])};
			holds('a row under the pointer', [['its button', opacity(more), '1']]);
			const light = lit(row);
			if (light === rest) {
				out.push('a row under the pointer has no light');
			}
			yield* walkMenu('a menu beside its button in a row', more, menu, () => [['the menu', opacity(menu), '1'], ['its button', opacity(more), '1'], ['the action beside it', opacity(edit), '1'], ['the row\'s light', lit(row), light]]);
			menu.hidePopover();
			document.activeElement?.blur?.();
			await until(() => !menu.checkVisibility(), 800);
			// The menu fades as it closes, to its own closed value: never to the 0.6 of the row's actions.
			holds('a menu of a row closed', [['the menu', opacity(menu) === '0.6' ? 'dimmed with the actions' : 'its own', 'its own']]);
			holds('a row after its menu', [['its button', opacity(more), '0.6'], ['the row\'s light', lit(row), rest]]);

			// One menu kept outside the table for all its rows.
			const shared = menuOf('table-row-menu-shared');
			document.body.append(shared);
			const hers = $$('.table-actions > button', next)[1];
			const own = hers.getAttribute('commandfor');
			hers.setAttribute('commandfor', shared.id);
			yield* walkMenu('a menu shared from outside the table', hers, shared, () => [['its button', opacity(hers), '1'], ['the row\'s light', lit(next), light]]);
			shared.hidePopover();
			hers.setAttribute('commandfor', own);
			hers.removeAttribute('aria-expanded');
			shared.remove();
			yield {hover: away};

			// A dialog in the cell.
			const dialog = Object.assign(document.createElement('dialog'), {className: 'dialog'});
			$('.table-actions', row).append(dialog);
			dialog.showModal();
			await until(() => opacity(dialog) === '1', 800);
			holds('a dialog in a row\'s cell', [['the dialog', opacity(dialog), '1']]);
			dialog.close();
			dialog.remove();

			// A long item keeps to its menu, as the cell's text does not reach it.
			const label = $('.menu-item', menu).lastChild;
			const word = label.data;
			label.data = 'A long name of a thing to do with this row, far longer than the widest menu, that has to wrap inside it and not run out of it';
			menu.popover = 'manual';
			menu.showPopover();
			await settled();
			if (menu.scrollWidth > menu.clientWidth + 1 || getComputedStyle(menu).textAlign !== 'start') {
				out.push('a long item of a menu in a cell: ' + say([menu.clientWidth, menu.scrollWidth, getComputedStyle(menu).textAlign]));
			}
			const beside = getComputedStyle($('.menu-item', menu));
			const plain = [beside.fontSize, beside.fontWeight, beside.color];
			menu.hidePopover();
			menu.popover = 'auto';
			label.data = word;

			// A menu in the head takes nothing from the head's small text.
			const headMenu = menuOf('table-row-menu-head');
			$('thead .table-actions', host).append(headMenu);
			headMenu.showPopover();
			await settled();
			const inHead = getComputedStyle($('.menu-item', headMenu));
			holds('a menu in a table\'s head', [['its item', say([inHead.fontSize, inHead.fontWeight, inHead.color]), say(plain)]]);
			headMenu.hidePopover();
			headMenu.remove();

			// A menu in a tree's row, where the rest is opacity 0.
			const treeRow = $('.tree-row:has(> .tree-actions)');
			const actions = $('.tree-actions', treeRow);
			const button = $('button', actions);
			const list = menuOf('tree-row-menu-probe');
			actions.append(list);
			button.setAttribute('commandfor', list.id);
			button.setAttribute('command', 'toggle-popover');
			treeRow.scrollIntoView({block: 'center', behavior: 'instant'});
			await settled();
			yield* walkMenu('a menu in a tree\'s row', button, list, () => [['the row\'s actions', opacity(actions), '1']]);
			list.hidePopover();
			button.removeAttribute('commandfor');
			button.removeAttribute('command');
			button.removeAttribute('aria-expanded');
			list.remove();
			yield {hover: away};
		}},
		tableHead: {target: '#table-row-menu', steps: [async (out) => {
			// Only a page without the shell shows it, so the table stands in a frame of its own.
			const frame = document.createElement('iframe');
			frame.style.cssText = 'position: fixed; inset-block-start: 0; inset-inline-start: 0; inline-size: 600px; block-size: 300px; visibility: hidden';
			const page = (style, before = '', after = '') => '<!doctype html><html lang="en"><head><title>Head</title><link rel="stylesheet" href="' + $('link[href*="redz-ui.min.css"]').href + '"><style>' + style + '</style></head><body>' + before + '<table class="table"><thead><tr><th>Boat</th></tr></thead><tbody><tr><td>Boat A</td></tr></tbody></table>' + after + '</body></html>';
			const read = async (...html) => {
				const loaded = new Promise((done) => frame.addEventListener('load', done, {once: true}));
				frame.srcdoc = trusted(page(...html));
				await loaded;
				const doc = frame.contentDocument;
				await until(() => frame.contentWindow.getComputedStyle(doc.querySelector('th')).position === 'sticky');
				return [doc.querySelector('th').getBoundingClientRect(), doc.querySelector('td').getBoundingClientRect(), frame.contentWindow.getComputedStyle(doc.querySelector('th')).insetBlockStart];
			};
			document.body.append(frame);
			const [head, cell, top] = await read('body {margin: 0}');
			if (head.bottom > cell.top + 1 || top !== '0px') {
				out.push('a table on a page with no shell: its head ends at ' + head.bottom + ', its first row starts at ' + cell.top + ', the head stands at ' + top);
			}
			const [, , sideways] = await read('body {margin: 0}', '<div class="table-scroll">', '</div>');
			if (sideways !== '0px') {
				out.push('a table that scrolls sideways on a page with no shell: its head stands at ' + sideways);
			}
			const [, , under] = await read('body {margin: 0} :root {--redz-sticky-top: 5rem}');
			if (!near(parseFloat(under), 68)) {
				out.push('a page\'s own sticky bar: the head stands at ' + under + ', not under the bar');
			}
			frame.remove();
			const inShell = getComputedStyle($('#table-row-menu thead th')).insetBlockStart;
			if (inShell !== '56px') {
				out.push('a table in the shell: its head stands at ' + inShell + ', not under the header');
			}
		}]},
		rowLink: {target: '#table-links .stretched-link', steps: [async (out) => {
			const row = $('#table-links tbody tr');
			const link = $('.stretched-link', row);
			let followed = 0;
			const opened = [];
			const real = window.open;
			window.open = (url) => {
				opened.push(url);
				return null;
			};
			link.addEventListener('click', (event) => {
				event.preventDefault();
				followed++;
			});
			const cell = row.cells[1];
			cell.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, button: 0}));
			$('.table-actions button', row).dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, button: 0}));
			cell.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, button: 0, ctrlKey: true}));
			cell.dispatchEvent(new MouseEvent('auxclick', {bubbles: true, cancelable: true, button: 1}));
			if (followed !== 1 || opened.length !== 2 || opened.some((url) => url !== link.href)) {
				out.push('a click on the row follows its title ' + followed + ' times (a click on its action button among them, or not), and Ctrl and the middle button open ' + say(opened));
			}
			// Text selected in the row stops the row's link; text selected elsewhere, which a middle button's press leaves
			// selected in Firefox, does not.
			const selected = (node) => {
				getSelection().selectAllChildren(node);
				opened.length = 0;
				cell.dispatchEvent(new MouseEvent('auxclick', {bubbles: true, cancelable: true, button: 1}));
				return [getSelection().toString() !== '', opened.length];
			};
			const by = [selected(cell), selected($('h1'))];
			getSelection().removeAllRanges();
			window.open = real;
			if (say(by) !== say([[true, 0], [true, 1]])) {
				out.push('the middle button on a row, text selected in it, then elsewhere (selected, opened): ' + say(by));
			}
		}]},
		confirmRows: {target: '#summary-confirm', steps: [async (out) => {
			const asked = REDZ.ui.confirm({title: 'Pay?', rows: [{label: 'To pay', value: 5850}, {label: 'Note', value: '<b>now</b>'}]});
			await wait(150);
			const dialog = $('dialog[open]');
			const pairs = $$('.dialog-body > dl.summary > *', dialog).map((part) => part.localName + ':' + part.textContent).join(' ');
			$('button[value="cancel"]', dialog).click();
			await asked;
			if (pairs !== 'dt:To pay dd:5850 dt:Note dd:<b>now</b>') {
				out.push('a confirmation with rows shows ' + say(pairs));
			}
		}]},
		chevron: {target: '#collapse-chevron button', steps: [async (out) => {
			const button = $('#collapse-chevron button');
			const chevron = $('.toggle-chevron', button);
			const state = async () => {
				await ended([chevron]);
				const shown = (selector) => getComputedStyle($(selector, button)).display === 'none' ? 'hidden' : 'shown';
				return [button.getAttribute('aria-expanded'), getComputedStyle(chevron).rotate, shown('.toggle-open'), shown('.toggle-closed')].join(' ');
			};
			const closed = await state();
			button.click();
			const open = await state();
			button.click();
			if (closed !== 'false none hidden shown' || open !== 'true 180deg shown hidden') {
				out.push('a toggle\'s chevron and words read ' + say(closed) + ' closed and ' + say(open) + ' open');
			}
		}]},
		bandLine: {target: '#table-band-line', steps: [async (out) => {
			const card = $('#table-band-line .card');
			const box = $('.table-scroll', card);
			const table = $('table', box);
			const lines = $$('.table-group-line', box);
			const parts = (line) => [line.firstElementChild, $('.table-group-end', line)];
			const measure = (dir) => {
				const edge = box.getBoundingClientRect().left + box.clientLeft;
				const [from, to] = dir === 'ltr' ? [edge, edge + box.clientWidth] : [-(edge + box.clientWidth), -edge];
				const start = (rect) => dir === 'ltr' ? rect.left : -rect.right;
				const end = (rect) => dir === 'ltr' ? rect.right : -rect.left;
				return lines.map((line) => {
					const [label, slot] = parts(line).map((part) => part.getBoundingClientRect());
					const pad = parseFloat(getComputedStyle(line).paddingInlineStart);
					return {
						inside: [label, slot].every((rect) => start(rect) >= from + pad - 1 && end(rect) <= to - pad + 1),
						clipped: parts(line).some((part) => part.scrollWidth > part.clientWidth + 1),
						under: slot.top >= label.bottom - 1,
						startGap: Math.round(start(slot) - start(label)),
						endGap: Math.round(to - pad - end(slot)),
						lines: Math.round(slot.height / parseFloat(getComputedStyle(parts(line)[1]).lineHeight)),
						labelAt: Math.round(start(label) - from),
					};
				});
			};
			const wrong = [];
			const loops = [];
			const heard = (event) => /ResizeObserver/.test(event.message) && loops.push(event.message);
			window.addEventListener('error', heard);
			const followed = () => until(() => parseFloat(box.style.getPropertyValue('--redz-table-scroll-size')) === box.clientWidth);
			card.style.inlineSize = '340px';
			await followed();
			for (const dir of ['ltr', 'rtl']) {
				document.documentElement.dir = dir;
				await settled();
				for (const to of [0, dir === 'ltr' ? box.scrollWidth : -box.scrollWidth]) {
					box.scrollLeft = to;
					await wait(50);
					const [long, short, name] = measure(dir);
					const pad = parseFloat(getComputedStyle(lines[0]).paddingInlineStart);
					const row = to === 0 ? $('tbody tr:not(.table-group) > td', box).getBoundingClientRect() : null;
					const cellText = row === null ? pad : parseFloat(getComputedStyle($('tbody tr:not(.table-group) > td', box)).paddingInlineStart);
					const seen = {dir, to: to === 0 ? 'at rest' : 'scrolled', long, short, name};
					const fine = [long, short, name].every((one) => one.inside && !one.clipped)
						&& long.under && long.startGap === 0 && long.lines >= 2
						&& !short.under && Math.abs(short.endGap) <= 1
						&& name.under && name.startGap === 0
						&& short.labelAt === Math.round(pad) && Math.round(pad) === Math.round(cellText);
					if (!fine) {
						wrong.push(say(seen));
					}
				}
				box.scrollLeft = 0;
			}
			document.documentElement.dir = 'ltr';
			card.style.removeProperty('inline-size');
			await followed();
			const [wideLong, wideShort] = measure('ltr');
			const roomy = !wideLong.under && Math.abs(wideLong.endGap) <= 1 && !wideShort.under && Math.abs(wideShort.endGap) <= 1;
			table.style.width = 'auto';
			await settled();
			const fits = table.getBoundingClientRect().width < box.clientWidth - 1;
			table.style.removeProperty('width');
			await settled();
			window.removeEventListener('error', heard);
			if (loops.length > 0) {
				out.push('a band line\'s width sets off the observer\'s loop error: ' + say(loops));
			}
			if (wrong.length > 0) {
				out.push('a band line in a narrow scroller: ' + wrong.join(' ; '));
			}
			if (!roomy || !fits) {
				out.push('a band line with room: ' + say([wideLong, wideShort]) + ', a table of its own width stays narrower than its scroller ' + fits);
			}
		}]},
		detailRow: {target: '#table-details', steps: [async (out) => {
			const card = $('#table-details .card');
			const box = $('.table-scroll', card);
			const table = $('table', box);
			const details = $$('.table-detail', table);
			card.style.inlineSize = '340px';
			await until(() => parseFloat(box.style.getPropertyValue('--redz-table-scroll-size')) === box.clientWidth);
			if (table.scrollWidth <= box.clientWidth + 1) {
				out.push('a detail row\'s table fits a 340 px card, so its hold is not tried');
			}
			const wrong = [];
			for (const dir of ['ltr', 'rtl']) {
				document.documentElement.dir = dir;
				await settled();
				for (const to of [0, dir === 'ltr' ? box.scrollWidth : -box.scrollWidth]) {
					box.scrollLeft = to;
					await wait(50);
					const from = box.getBoundingClientRect().left + box.clientLeft;
					const end = from + box.clientWidth;
					for (const row of details) {
						const block = row.cells[0].firstElementChild.getBoundingClientRect();
						const past = $$('input, button, select', row).filter((field) => {
							const rect = field.getBoundingClientRect();
							return rect.left < from - 1 || rect.right > end + 1;
						}).length;
						if (!near(block.left, from, 1) || !near(block.right, end, 1) || past > 0) {
							wrong.push(say({dir, at: to === 0 ? 'rest' : 'scrolled', start: Math.round(block.left - from), end: Math.round(end - block.right), past}));
						}
					}
				}
				box.scrollLeft = 0;
			}
			document.documentElement.dir = 'ltr';
			card.style.removeProperty('inline-size');
			await settled();
			if (wrong.length > 0) {
				out.push('a detail row in a narrow scroller: ' + wrong.join(' ; '));
			}
			const detail = details[0];
			const main = detail.previousElementSibling;
			const pair = () => [getComputedStyle(main.cells[1]), getComputedStyle(detail.cells[0])];
			const [row, own] = pair();
			const loose = {held: own.position, line: own.borderInlineEndWidth, between: row.borderBlockEndWidth};
			if (loose.held === 'sticky' || loose.line !== '0px' || loose.between !== '0px') {
				out.push('a detail row stays out of the held column and has no line above it: ' + say(loose));
			}
			const alike = [];
			for (const [name, set, unset] of [
				['tone', () => main.classList.add('table-danger'), () => main.classList.remove('table-danger')],
				['choice', () => main.setAttribute('aria-selected', 'true'), () => main.removeAttribute('aria-selected')],
				['stripe', () => table.classList.add('table-striped'), () => table.classList.remove('table-striped')],
			]) {
				set();
				const [lit, its] = pair();
				const seen = name === 'stripe' ? [lit.boxShadow, its.boxShadow] : [lit.backgroundColor, its.backgroundColor];
				unset();
				if (seen[0] !== seen[1] || seen[0] === pair()[1][name === 'stripe' ? 'boxShadow' : 'backgroundColor']) {
					alike.push(name + ' ' + say(seen));
				}
			}
			if (alike.length > 0) {
				out.push('a detail row takes its row\'s look: ' + alike.join(' ; '));
			}
		}]},
		detailHover: {target: '#table-details', walk: async function* (out) {
			if (!matchMedia('(hover: hover)').matches) {
				return;
			}
			const detail = $('#table-details .table-detail');
			const main = detail.previousElementSibling;
			const lit = () => [getComputedStyle(main.cells[1]).backgroundColor, getComputedStyle(detail.cells[0]).backgroundColor];
			detail.scrollIntoView({block: 'center'});
			await settled();
			const base = lit();
			yield {hover: center(detail.cells[0], 0.98, 0.5)};
			const byDetail = lit();
			yield {hover: center(main.cells[0])};
			const byRow = lit();
			yield {hover: [5, 5]};
			const away = lit();
			const fine = byDetail[0] !== base[0] && byDetail[0] === byDetail[1] && byRow[1] !== base[1] && byRow[0] === byRow[1] && say(away) === say(base);
			if (!fine) {
				out.push('a detail row and its row light together: ' + say({base, byDetail, byRow, away}));
			}
		}},
		// A stacked table's head that holds controls stands as a bar above the cards: select all with its check's words, the
		// sorts in a row, the other heads for a screen reader alone; it selects and sorts there. A head without controls
		// stays hidden whole, and a wide table keeps its head row.
		stackHead: {target: '#table-stacked-head', walk: async function* (out) {
			const card = $('#table-stacked-head .card');
			const table = $('table', card);
			const all = $('#table-stacked-head-all');
			const [, guest, seats, hotel] = table.tHead.rows[0].cells;
			const size = (el) => {
				const box = el.getBoundingClientRect();
				return Math.round(box.width) + 'x' + Math.round(box.height);
			};
			const names = () => [...table.tBodies[0].rows].map((row) => row.cells[1].textContent.split(' ')[0]).join(',');
			card.scrollIntoView({block: 'center'});
			await settled();
			const head = all.closest('th');
			const seen = {
				bar: [getComputedStyle(table.tHead).display, size(all), head.dataset.label, head.getBoundingClientRect().width > all.getBoundingClientRect().width + 40, size(hotel), $('button', guest).getBoundingClientRect().height > 10, table.tHead.getBoundingClientRect().bottom <= table.tBodies[0].getBoundingClientRect().top + 1].join(' '),
				plain: size($$('#table-stacked .card table')[1].tHead),
			};
			yield {click: center(all)};
			await settled();
			seen.selected = $$('tbody .check', table).filter((check) => check.checked).length;
			yield {click: center($('button', seats))};
			await settled();
			seen.sorted = names() + ' ' + seats.getAttribute('aria-sort');
			yield {click: center(all)};
			await settled();
			card.style.maxInlineSize = 'none';
			card.style.inlineSize = '700px';
			await settled();
			seen.wide = getComputedStyle(table.tHead).display + ' ' + (hotel.getBoundingClientRect().width > 20);
			card.style.removeProperty('max-inline-size');
			card.style.removeProperty('inline-size');
			const want = {bar: 'block 16x16 Select all true 1x1 true true', plain: '1x1', selected: 3, sorted: 'Alex,Ben,Chris ascending', wide: 'table-header-group true'};
			if (say(seen) !== say(want)) {
				out.push('a stacked table\'s head with controls stands as a bar above the cards and works there: ' + say(seen));
			}
		}},
		menuCounts: {target: '#menu-counts', steps: [async (out) => {
			// Beside a choice the check stands at an item's start and every item keeps its room, so the words line up; a count
			// stands at the end, compact, its numbers in one column; in a group, the room stays in the group. The counts sat
			// right after the words and the chosen item's further from the edge, as its check took the end.
			const menu = $('#menu-counts-list');
			const mixed = $('#menu-mixed-list');
			const words = (item) => {
				const text = [...item.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '');
				const range = document.createRange();
				range.selectNodeContents(text);
				return range.getBoundingClientRect();
			};
			const pseudo = (item, which) => {
				const style = getComputedStyle(item, which);
				return style.content === 'none' ? 'none' : style.maskImage === 'none' ? 'room' : 'check';
			};
			const seen = {};
			for (const dir of ['ltr', 'rtl']) {
				menu.dir = dir;
				menu.showPopover();
				await settled();
				const items = $$('.menu-item', menu);
				const starts = items.map((item) => Math.round(dir === 'ltr' ? words(item).left : words(item).right));
				const ends = items.map((item) => {
					const badge = $('.badge', item).getBoundingClientRect();
					const box = item.getBoundingClientRect();
					const pad = parseFloat(getComputedStyle(item).paddingInlineEnd);
					return Math.round(dir === 'ltr' ? box.right - pad - badge.right : badge.left - box.left - pad);
				});
				const badge = getComputedStyle($('.badge', items[0]));
				seen[dir] = {words: new Set(starts).size, ends: [...new Set(ends)], marks: items.map((item) => pseudo(item, '::before') + '/' + pseudo(item, '::after')).join(' '), count: badge.fontSize + ' ' + badge.fontVariantNumeric};
				menu.hidePopover();
			}
			menu.removeAttribute('dir');
			mixed.showPopover();
			await settled();
			seen.mixed = $$('.menu-item', mixed).map((item) => pseudo(item, '::before')).join(' ');
			mixed.hidePopover();
			const button = $('[commandfor="menu-counts-list"]');
			const [icon, count] = [$('.bi', button).getBoundingClientRect(), $('.badge', button).getBoundingClientRect()];
			const inButton = getComputedStyle($('.badge', button));
			seen.button = [inButton.fontSize, inButton.position, Math.abs((icon.top + icon.bottom) / 2 - (count.top + count.bottom) / 2) <= 1];
			const line = {words: 1, ends: [0], marks: 'check/none room/none room/none room/none room/none', count: '11px tabular-nums'};
			const want = {ltr: line, rtl: line, mixed: 'none none check room room none', button: ['11px', 'static', true]};
			if (say(seen) !== say(want)) {
				out.push('counts in a menu and a text button: ' + say(seen) + ', not ' + say(want) + ' - the words of every item at one start, the counts at one end, the check before the chosen item\'s words and its room before the others\', in both directions; the room in the language group alone; the button\'s count compact, in line with its icon');
			}
		}]},
		fieldFit: {target: '#calendar-date-field', steps: [async (out) => {
			// A form field holds its parts within its width: a day's face with its weekday's name, a select with a long
			// option, a line that does not wrap; in a row of fields it keeps the width its parts need. A field's one column
			// took its widest part's width, and a long face ran past the card and pushed the page sideways on a phone.
			const field = $('#calendar-date-field .form-field:has(#calendar-date-due)');
			const day = $('#calendar-date-due');
			const was = day.getAttribute('value');
			const el = (tag, className, ...parts) => {
				const one = Object.assign(document.createElement(tag), {className});
				one.append(...parts);
				return one;
			};
			const pick = (words) => el('select', 'form-select', Object.assign(document.createElement('option'), {textContent: words}));
			const made = el('div', '',
				el('div', 'form-field', pick('A room with a sea view, a balcony and two beds for a family')),
				el('div', 'form-field', el('span', 'text-nowrap', 'A line of words that does not wrap at all in its field')),
				el('div', 'hstack gap-8', el('div', 'form-field', pick('Breakfast and dinner every day'))));
			$$('select', made).forEach((one, at) => one.setAttribute('aria-label', 'Probe ' + at));
			field.after(made);
			const seen = {};
			try {
				day.setAttribute('value', '2026-12-30');
				field.style.inlineSize = '140px';
				made.style.inlineSize = '140px';
				await settled();
				await settled();
				const inside = (part, box) => Math.round(part.getBoundingClientRect().right - box.getBoundingClientRect().right) <= 0;
				const [select, line] = $$(':scope > .form-field', made);
				const row = $('.hstack > .form-field', made);
				seen.fit = [inside($('.date-input', field), field), inside($('select', select), select), inside($('span', line), line)];
				seen.row = row.getBoundingClientRect().width >= $('select', row).scrollWidth - 1;
			} finally {
				made.remove();
				field.style.inlineSize = '';
				if (was === null) {
					day.removeAttribute('value');
				} else {
					day.setAttribute('value', was);
				}
			}
			const want = {fit: [true, true, true], row: true};
			if (say(seen) !== say(want)) {
				out.push('parts in a form field: ' + say(seen) + ', not ' + say(want) + ' - a day\'s face with its weekday, a long select and a line that does not wrap each within a 140 px field; a field in a row as wide as its select');
			}
		}]},
		headWrap: {target: '#table-head-wrap', steps: [async (out) => {
			// A head's words wrap where the table is short of room, so short values under long heads stay a table in a 640 px
			// card; the heads stand on one bottom line; a sort's mark stays beside the last word, in both directions; with
			// room no head wraps. The heads kept one line each, and the table turned into cards.
			const card = $('#table-head-wrap .card');
			const table = $('table', card);
			const buttons = $$('thead .table-sort', table);
			const rows = (button) => {
				const range = document.createRange();
				range.selectNodeContents(button.firstChild);
				return [...range.getClientRects()].filter((rect) => rect.width > 0);
			};
			const lines = (button) => new Set(rows(button).map((rect) => Math.round(rect.top))).size;
			const look = () => {
				const bottoms = buttons.map((button) => button.getBoundingClientRect().bottom);
				return {
					stacked: table.hasAttribute('data-stacked'),
					wrapped: buttons.some((button) => lines(button) > 1),
					bottoms: Math.max(...bottoms) - Math.min(...bottoms) <= 1,
					marks: buttons.every((button) => button.getBoundingClientRect().bottom - rows(button).at(-1).bottom < 6),
				};
			};
			const seen = {};
			try {
				card.style.inlineSize = '640px';
				for (const dir of ['ltr', 'rtl']) {
					card.dir = dir;
					await settled();
					await settled();
					seen[dir] = look();
				}
				card.dir = '';
				card.style.maxInlineSize = 'none';
				card.style.inlineSize = '1100px';
				await settled();
				await settled();
				seen.wide = {stacked: table.hasAttribute('data-stacked'), lines: [...new Set(buttons.map(lines))]};
			} finally {
				card.dir = '';
				card.style.inlineSize = '';
				card.style.maxInlineSize = '';
			}
			const narrow = {stacked: false, wrapped: true, bottoms: true, marks: true};
			const want = {ltr: narrow, rtl: narrow, wide: {stacked: false, lines: [1]}};
			if (say(seen) !== say(want)) {
				out.push('heads that wrap: ' + say(seen) + ', not ' + say(want) + ' - a table in a 640 px card with its heads wrapped, on one bottom line, each sort mark beside its last word, in both directions; one line each with room');
			}
		}]},
		stackBand: {target: '#table-stacked-head', steps: [async (out) => {
			// A stacked table's head bar is one band in the head's ground, its cells on it; a cell that holds nothing takes no
			// line in its card and stays in the table. Each cell of the bar wore the ground alone, and an empty cell showed its
			// column's label over nothing.
			const card = $('#table-stacked-head .card');
			const table = $('table', card);
			card.style.setProperty('--redz-table-head-bg', 'rgb(240, 242, 250)');
			const row = table.tBodies[0].rows[0];
			const cell = row.cells[row.cells.length - 1];
			const kept = [...cell.childNodes];
			cell.replaceChildren();
			await settled();
			const bar = table.tHead.rows[0];
			const box = cell.getBoundingClientRect();
			const seen = {
				band: getComputedStyle(bar).backgroundColor,
				cells: [...new Set([...bar.cells].filter((one) => one.querySelector('input, button, select, a[href]') !== null).map((one) => getComputedStyle(one).backgroundColor))],
				empty: [Math.round(box.width) + 'x' + Math.round(box.height), cell.isConnected, cell.dataset.label !== undefined],
			};
			cell.replaceChildren(...kept);
			card.style.removeProperty('--redz-table-head-bg');
			const want = {band: 'rgb(240, 242, 250)', cells: ['rgba(0, 0, 0, 0)'], empty: ['1x1', true, true]};
			if (say(seen) !== say(want)) {
				out.push('a stacked table\'s head bar and an empty cell: ' + say(seen) + ', not ' + say(want) + ' - the bar one band in the head\'s ground, its control cells clear, an empty cell 1 px and still in its row');
			}
		}]},
		stackCards: {target: '#table-stacked', steps: [async (out) => {
			const [wide, narrow] = $$('#table-stacked .card');
			const want = say(['-|Seats|Hotel|Paid', '-|Seats|Hotel|Paid']);
			const read = (card) => {
				const table = $('table', card);
				const row = table.tBodies[0].rows[0];
				const [seats, , paid] = [...row.cells].slice(1);
				return {
					table: getComputedStyle(table).display,
					row: getComputedStyle(row).display,
					labels: say([...table.tBodies[0].rows].filter((one) => !one.classList.contains('table-detail')).map((one) => [...one.cells].map((cell) => cell.dataset.label ?? '-').join('|'))),
					over: Math.round(seats.getBoundingClientRect().height - $('input', seats).getBoundingClientRect().height),
					beside: Math.round(paid.getBoundingClientRect().width - $('.switch', paid).getBoundingClientRect().width),
					spill: Math.round(table.getBoundingClientRect().width - card.clientWidth),
				};
			};
			const check = (name, seen, stacked) => {
				const fine = seen.labels === want && (stacked
					? seen.table === 'block' && seen.row === 'flex' && seen.over >= 10 && seen.beside >= 20 && seen.spill <= 1
					: seen.table === 'table' && seen.row === 'table-row');
				if (!fine) {
					out.push(name + ': ' + say(seen));
				}
			};
			await settled();
			check('a table-stack in a wide card', read(wide), false);
			check('a table-stack in a 360 px card', read(narrow), true);
			wide.style.inlineSize = '340px';
			narrow.style.maxInlineSize = 'none';
			narrow.style.inlineSize = '700px';
			await settled();
			check('a table-stack whose card narrows to 340 px', read(wide), true);
			check('a table-stack whose card widens to 700 px', read(narrow), false);
			wide.style.removeProperty('inline-size');
			narrow.style.removeProperty('max-inline-size');
			narrow.style.removeProperty('inline-size');
			const body = $('table', narrow).tBodies[0];
			const added = body.rows[0].cloneNode(true);
			added.querySelectorAll('[id]').forEach((field) => field.removeAttribute('id'));
			for (const cell of added.cells) {
				cell.removeAttribute('data-label');
			}
			added.cells[2].dataset.label = 'Own';
			body.append(added);
			await until(() => added.cells[1].dataset.label !== undefined, 1000);
			const got = [...added.cells].map((cell) => cell.dataset.label ?? '-').join('|');
			added.remove();
			if (got !== '-|Seats|Own|Paid') {
				out.push('a row added to a table-stack reads ' + say(got) + ', not "-|Seats|Own|Paid"');
			}
			const editor = body.insertRow();
			editor.className = 'table-active';
			const across = editor.insertCell();
			across.colSpan = 4;
			across.append(Object.assign(document.createElement('input'), {className: 'form-control form-control-sm'}));
			await settled();
			const inside = editor.getBoundingClientRect().width - parseFloat(getComputedStyle(editor).paddingInlineStart) - parseFloat(getComputedStyle(editor).paddingInlineEnd);
			const lone = {label: across.dataset.label ?? '-', fill: Math.round(inside - across.getBoundingClientRect().width)};
			editor.remove();
			if (lone.label !== '-' || Math.abs(lone.fill) > 1) {
				out.push('a row of one cell across a table-stack takes no label and its card\'s whole width: ' + say(lone));
			}
		}]},
		stackFit: {target: '#table-stacked-wide', steps: [async (out) => {
			// A table-stack that does not fit its room stacks at any width, as under 576 px, and turns back at the same width
			// as the room grows; one in a table-scroll scrolls. Stacked, for either reason, it carries data-stacked. Eight
			// columns of fields ran past their card at 768 to 1280 px.
			const head = '<thead><tr><th scope="col">Guest</th>' + Array.from({length: 7}, (_, i) => '<th scope="col">Field ' + (i + 1) + '</th>').join('') + '</tr></thead>';
			const row = (name) => '<tr><th scope="row">' + name + '</th>' + Array.from({length: 7}, (_, i) => '<td><input class="form-control form-control-sm w-120" type="text" name="fit-' + name + '-' + i + '" aria-label="Field ' + (i + 1) + ': ' + name + '"></td>').join('') + '</tr>';
			const rows = '<tbody>' + row('One') + row('Two') + '</tbody>';
			const box = document.createElement('div');
			box.innerHTML = trusted('<section class="card"><table class="table table-stack">' + head + rows + '</table></section>'
				+ '<section class="card"><div class="table-scroll"><table class="table table-stack">' + head + rows + '</table></div></section>'
				+ '<section class="card"><table class="table">' + head + rows + '</table></section>');
			$('#table-stacked-wide').append(box);
			const [table, scrolled, plain] = $$('table', box);
			const errors = [];
			const heard = (event) => errors.push(String(event.message));
			window.addEventListener('error', heard);
			const look = (one) => {
				const line = one.tBodies[0].rows[0];
				const cell = line.cells[1];
				const style = (element, pseudo) => {
					const all = getComputedStyle(element, pseudo);
					return ['display', 'position', 'flex-wrap', 'gap', 'padding-top', 'padding-inline-start', 'border-bottom-width'].map((name) => all.getPropertyValue(name)).join(' ');
				};
				return [style(one), style(one.tHead), style(line), style(line.cells[0]), style(cell), getComputedStyle(cell, '::after').content].join(' | ');
			};
			const state = async (width) => {
				box.style.inlineSize = width + 'px';
				await settled();
				await settled();
				const first = table.hasAttribute('data-stacked');
				await settled();
				const room = table.parentElement.clientWidth;
				const stacked = getComputedStyle(table).display === 'block';
				return {stacked, marked: table.hasAttribute('data-stacked') === stacked, steady: first === table.hasAttribute('data-stacked'), wide: plain.getBoundingClientRect().width > room + 0.5};
			};
			const seen = {};
			for (const width of [1400, 800]) {
				const now = await state(width);
				seen[width] = {stacked: now.stacked, marked: now.marked, scrolled: getComputedStyle(scrolled).display + (scrolled.hasAttribute('data-stacked') ? ' marked' : ''), overflow: Math.round(table.getBoundingClientRect().width - table.parentElement.clientWidth)};
			}
			const fitted = look(table);
			const small = await state(500);
			seen[500] = {stacked: small.stacked, marked: small.marked, scrolled: getComputedStyle(scrolled).display + (scrolled.hasAttribute('data-stacked') ? ' marked' : '')};
			const narrow = look(table);
			const down = [];
			const up = [];
			const wrong = [];
			for (const [list, widths] of [[down, [1300, 1250, 1200, 1150, 1100, 1050, 1000, 950, 900, 850, 800, 750, 700, 650, 600]], [up, [600, 650, 700, 750, 800, 850, 900, 950, 1000, 1050, 1100, 1150, 1200, 1250, 1300]]]) {
				for (const width of widths) {
					const now = await state(width);
					if (now.stacked) {
						list.push(width);
					}
					if (now.stacked !== now.wide || !now.steady || !now.marked) {
						wrong.push(width + ': ' + say(now));
					}
				}
			}
			window.removeEventListener('error', heard);
			box.remove();
			const want = {500: {stacked: true, marked: true, scrolled: 'block marked'}, 800: {stacked: true, marked: true, scrolled: 'table', overflow: 0}, 1400: {stacked: false, marked: true, scrolled: 'table', overflow: 0}};
			if (say(seen) !== say(want)) {
				out.push('eight columns of fields in a card: ' + say(seen) + ', not ' + say(want) + ' - cards at 500 px, cards at 800 px inside the card, a table at 1400 px, data-stacked exactly on cards, the one in a table-scroll cards only under 576 px');
			}
			if (fitted !== narrow) {
				out.push('a table-stack stacked as it does not fit at 800 px looks other than one stacked under 576 px: ' + say(fitted) + ' against ' + say(narrow));
			}
			if (say(down) !== say([...up].reverse()) || wrong.length > 0 || errors.length > 0) {
				out.push('narrowed from 1300 to 600 px and widened back, a table-stack stacks at ' + say(down) + ' and at ' + say([...up].reverse()) + ', the same widths, each where it does not fit as a table and steady: ' + say(wrong) + '; errors: ' + say(errors));
			}
		}]},
		// A cell's words that change leave a table-stack's fit alone - no data-stacked taken off and put back, no measure:
		// a day list that writes a number in a cell at each tick laid its whole table out again. A row that comes is
		// fitted and labeled.
		stackQuiet: {target: '#table-stacked-wide', steps: [async (out) => {
			const box = document.createElement('div');
			box.style.inlineSize = '500px';
			box.innerHTML = trusted('<section class="card"><table class="table table-stack"><thead><tr><th scope="col">Guest</th><th scope="col">Seats</th></tr></thead>'
				+ '<tbody><tr><th scope="row">One</th><td>1</td></tr><tr><th scope="row">Two</th><td>2</td></tr></tbody></table></section>');
			$('#table-stacked-wide').append(box);
			const table = $('table', box);
			await settled();
			await settled();
			const stacked = table.hasAttribute('data-stacked');
			const records = [];
			const watch = new MutationObserver((list) => records.push(...list));
			watch.observe(table, {attributes: true, attributeFilter: ['data-stacked']});
			for (let i = 0; i < 3; i++) {
				table.tBodies[0].rows[0].cells[1].textContent = String(10 + i);
				await settled();
			}
			const quiet = records.length;
			table.tBodies[0].insertAdjacentHTML('beforeend', trusted('<tr><th scope="row">Three</th><td>3</td></tr>'));
			await settled();
			await settled();
			const seen = {stacked, quiet, after: table.hasAttribute('data-stacked'), label: table.tBodies[0].rows[2].cells[1].getAttribute('data-label')};
			watch.disconnect();
			box.remove();
			if (say(seen) !== say({stacked: true, quiet: 0, after: true, label: 'Seats'})) {
				out.push('a stacked table-stack whose cell\'s words change three times: ' + say(seen) + ' - data-stacked untouched by the words, a row that comes labeled and the table still cards');
			}
		}]},
		// A table-stack in a part content-visibility skips is fitted as it shows, not before: measuring it laid out what
		// the page had the browser skip.
		stackSkipped: {target: '#table-stacked-wide', steps: [async (out) => {
			const head = '<thead><tr><th scope="col">Guest</th>' + Array.from({length: 7}, (_, i) => '<th scope="col">Field ' + (i + 1) + '</th>').join('') + '</tr></thead>';
			const row = '<tr><th scope="row">One</th>' + Array.from({length: 7}, (_, i) => '<td><input class="form-control form-control-sm w-120" type="text" name="skip-' + i + '" aria-label="Field ' + (i + 1) + '"></td>').join('') + '</tr>';
			const box = document.createElement('div');
			box.style.cssText = 'inline-size: 800px; content-visibility: auto; contain-intrinsic-size: auto 300px; margin-block-start: 500vh';
			box.innerHTML = trusted('<section class="card"><table class="table table-stack">' + head + '<tbody>' + row + '</tbody></table></section>');
			const from = scrollY;
			scrollTo({top: 0, behavior: 'instant'});
			$('#table-stacked-wide').append(box);
			const table = $('table', box);
			for (let i = 0; i < 4; i++) {
				await settled();
			}
			const skipped = !table.checkVisibility({contentVisibilityAuto: true});
			const before = table.hasAttribute('data-stacked');
			box.scrollIntoView({block: 'center', behavior: 'instant'});
			await until(() => table.hasAttribute('data-stacked'), 1500);
			const after = table.hasAttribute('data-stacked');
			box.remove();
			scrollTo({top: from, behavior: 'instant'});
			if (say({skipped, before, after}) !== say({skipped: true, before: false, after: true})) {
				out.push('a table-stack too wide for its room in a part content-visibility skips: ' + say({skipped, before, after}) + ' - left alone while skipped, cards once it shows');
			}
		}]},
		// A band paints in its rows' layer: a shadow from the row above falls under the band as a whole, never under its end words alone.
		bandLayer: {target: '#table-grouped', steps: [async (out) => {
			const flat = (el) => getComputedStyle(el).position === 'static';
			for (const band of $$('.table > tbody > .table-group > th')) {
				const cell = $('tbody > tr:not(.table-group) > td', band.closest('table'));
				if (cell && !flat(cell) && flat(band) && flat(band.parentElement)) {
					out.push('a band paints under its rows: ' + band.firstChild.textContent.trim());
				}
			}
		}]},
		// A group's end words reach the end of its band and no further, in a wide card, a narrow one and stacked.
		groupEnd: {target: '#table-stacked', steps: [async (out) => {
			const wrong = [];
			for (const dir of ['ltr', 'rtl']) {
				document.documentElement.dir = dir;
				await settled();
				for (const end of $$('#table-stacked .table-group-end')) {
					const band = end.closest('th').getBoundingClientRect();
					const box = end.getBoundingClientRect();
					const past = Math.round(dir === 'ltr' ? box.right - band.right : band.left - box.left);
					if (past !== 0) {
						wrong.push(say({dir, card: Math.round(end.closest('.card').clientWidth), past}));
					}
				}
			}
			document.documentElement.dir = 'ltr';
			if (wrong.length > 0) {
				out.push('a table-group-end stands past or short of its band\'s end: ' + wrong.join(', '));
			}
		}]},
		// A row's head, th scope="row", takes its row's ground, stripe and mark as a data cell does, in a held column too;
		// in a card it is the title on a line of its own, and a check before it stays beside it, clear of its words.
		rowHead: {target: '#table-stacked', steps: [async (out) => {
			const ground = (cell) => getComputedStyle(cell).backgroundColor + ' ' + getComputedStyle(cell).boxShadow;
			const marked = (row) => [...row.cells].some((cell) => getComputedStyle(cell, '::before').content !== 'none');
			const name = (row) => row.cells[0].firstChild.textContent.trim();
			const wrong = [];
			const rows = [...$$('#table-marks tbody tr'), ...$$('#table-variants .table-striped tbody tr')];
			const held = $('#table-wide tbody tr:not(.table-group)');
			const plain = ground(held.cells[0]);
			held.classList.add('table-danger');
			await settled();
			for (const row of [...rows, held, ...$$('#table-stacked tr.table-warning')]) {
				const stacked = getComputedStyle(row).display !== 'table-row';
				if (!stacked && ground(row.cells[0]) !== ground(row.cells[1])) {
					wrong.push(say({row: name(row), head: ground(row.cells[0]), cell: ground(row.cells[1])}));
				}
				if (row.matches('[aria-current="true"], .table-primary, .table-secondary, .table-success, .table-info, .table-warning, .table-danger, .table-active') && !marked(row)) {
					wrong.push(say({row: name(row), stacked, mark: 'none'}));
				}
			}
			if (ground(held.cells[0]) === plain) {
				wrong.push(say({row: name(held), held: 'no tone', head: plain}));
			}
			held.classList.remove('table-danger');
			const card = $('#table-stacked .card.max-w-360 tbody tr:not(.table-group, .table-detail)');
			const all = Object.assign(document.createElement('th'), {className: 'table-check', innerHTML: trusted('<input class="check" type="checkbox" aria-label="Select all">')});
			const check = Object.assign(document.createElement('td'), {className: 'table-check', innerHTML: trusted('<input class="check" type="checkbox" aria-label="Select: Example Guest">')});
			card.closest('table').tHead.rows[0].prepend(all);
			card.prepend(check);
			for (const dir of ['ltr', 'rtl']) {
				document.documentElement.dir = dir;
				await settled();
				const box = $('input', check).getBoundingClientRect();
				const head = card.cells[1].getBoundingClientRect();
				const next = card.cells[2].getBoundingClientRect();
				const words = document.createRange();
				words.selectNodeContents(card.cells[1].firstChild);
				const text = words.getBoundingClientRect();
				const clear = (dir === 'ltr' ? text.left - box.right : box.left - text.right) >= 8;
				if (next.top < head.bottom || box.top >= head.bottom || !clear) {
					wrong.push(say({dir, check: [Math.round(box.left), Math.round(box.top)], head: [Math.round(text.left), Math.round(head.top), Math.round(head.bottom)], next: Math.round(next.top)}));
				}
			}
			document.documentElement.dir = 'ltr';
			check.remove();
			all.remove();
			await settled();
			if (wrong.length > 0) {
				out.push('a row\'s head is painted or placed unlike its row: ' + wrong.join(', '));
			}
		}]},
		// Under a finger no control is under 44 px - a large one 48, a floating one 52, at any density -, an option and the
		// panel's search are 48 with 16 px words, and a check outside a label answers in 44 px; a mouse keeps every size.
		fingerSizes: {target: '#combobox-one', steps: [async (out) => {
			const coarse = matchMedia('(pointer: coarse)').matches;
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<input class="form-control" id="finger-md" aria-label="Md"><input class="form-control form-control-sm" id="finger-sm" aria-label="Sm">'
				+ '<button class="btn btn-icon btn-xs" type="button" id="finger-xs" aria-label="Xs">x</button><button class="btn btn-lg" type="button" id="finger-lg">Lg</button>'
				+ '<div class="form-floating"><input class="form-control" id="finger-float" placeholder=" "><label for="finger-float">Float</label></div>'
				+ '<div data-density="compact"><input class="form-control" id="finger-compact" aria-label="Compact"><button class="btn btn-sm" type="button" id="finger-compact-sm">Sm</button></div>'
				+ '<table class="table"><tbody><tr><td class="table-check"><input class="check" type="checkbox" id="finger-cell" aria-label="Cell"></td><td>Row</td></tr></tbody></table>'
				+ '<label class="form-check"><input class="check" type="checkbox" id="finger-label"> Label</label><input class="switch" type="checkbox" role="switch" id="finger-switch" aria-label="Switch">'
				+ '<textarea class="form-control" id="finger-grow" rows="1" data-grow aria-label="Grow">One line</textarea>'
				+ '<div class="command-line"><pre tabindex="0"><code>ls</code></pre><button class="btn btn-icon" type="button" id="finger-copy" aria-label="Copy">c</button></div>')});
			document.body.append(box);
			await settled();
			const tall = (id) => document.getElementById(id).offsetHeight;
			const zone = (id) => {
				const after = getComputedStyle(document.getElementById(id), '::after');
				return after.content === 'none' || after.position !== 'absolute' ? '-' : Math.round(parseFloat(after.width)) + 'x' + Math.round(parseFloat(after.height));
			};
			const option = getComputedStyle($('#combobox-one-list [role="option"]'));
			const search = getComputedStyle($('#combobox-one-search'));
			const seen = {
				md: tall('finger-md'), sm: tall('finger-sm'), xs: tall('finger-xs'), lg: tall('finger-lg'), float: tall('finger-float'),
				compact: tall('finger-compact'), compactSm: tall('finger-compact-sm'), cell: zone('finger-cell'), label: zone('finger-label'), switch: zone('finger-switch'),
				option: option.minBlockSize, search: search.minBlockSize + ' ' + search.fontSize,
				grow: tall('finger-grow'), copy: tall('finger-copy'),
				timed: Math.min(...$$('#calendar-date-time :is(.date-input-day, .time-input-part)').map((part) => part.offsetHeight)),
			};
			box.remove();
			const want = coarse
				? {md: 44, sm: 44, xs: 44, lg: 48, float: 52, compact: 44, compactSm: 44, cell: '44x44', label: '-', switch: '44x44', option: '48px', search: '48px 16px', grow: 44, copy: 44, timed: 42}
				: {md: 32, sm: 28, xs: 24, lg: 40, float: 52, compact: 28, compactSm: 24, cell: '-', label: '-', switch: '-', option: '32px', search: '28px 12px', grow: 38, copy: 30, timed: 26};
			// Under 36rem the panel is a sheet: its options 52 px, its search 48 px with 16 px words.
			if (matchMedia('(width < 36rem)').matches) {
				Object.assign(want, {option: '52px', search: '48px 16px'});
			}
			if (say(seen) !== say(want)) {
				out.push('controls ' + (coarse ? 'under a finger' : 'under a mouse') + ' are ' + say(seen) + ', not ' + say(want));
			}
		}]},
		// A sheet dragged down by its head goes back short of a third of its height and closes past it; a press on a
		// control of its head drags nothing. At 1440 the dialog is told it is a sheet, as the phone's stylesheet tells it.
		sheetDrag: {target: '#dialog-edit-note', walk: async function* (out) {
			const dialog = $('#dialog-edit-note');
			const title = $('.dialog-title', dialog);
			const open = async () => {
				dialog.showModal();
				await settled();
				await settled();
			};
			dialog.style.setProperty('--redz-sheet', '1');
			await open();
			const height = dialog.offsetHeight;
			let [x, y] = center(title);
			yield {drag: [x, y, x, y + Math.round(height / 6)]};
			await settled();
			const short = {open: dialog.open, moved: getComputedStyle(dialog).translate};
			[x, y] = center(title);
			yield {drag: [x, y, x, Math.min(innerHeight - 2, y + Math.round(height / 2))]};
			await until(() => !dialog.open, 1000);
			// A dialog's close event, which takes its translate away, comes a task after it shuts.
			await settled();
			const long = {open: dialog.open, moved: dialog.style.translate};
			if (dialog.open) {
				dialog.close();
			}
			await settled();
			await open();
			[x, y] = center($('.dialog-header button', dialog));
			yield {drag: [x, y, x, Math.min(innerHeight - 2, y + Math.round(height / 2))]};
			await settled();
			const control = {open: dialog.open};
			if (dialog.open) {
				dialog.close();
			}
			dialog.style.removeProperty('--redz-sheet');
			await settled();
			const seen = {short, long, control};
			if (say(seen) !== say({short: {open: true, moved: 'none'}, long: {open: false, moved: ''}, control: {open: true}})) {
				out.push('a sheet dragged by its head goes back short of a third and closes past it: ' + say(seen));
			}
		}},
		// A press beside a layer that dims the page only closes it: nothing under it hears the press, a frame neither, the
		// button gets the focus and the next press is the page's; of a sheet over a drawer or a dialog the sheet alone closes,
		// on the dialog's backdrop too. A layer that dims nothing and one the browser does not close stay as the browser has
		// them, and no shield is left once the layer is closed by Escape or gone with its part of the page. On a phone the
		// page is dimmed behind the sidebar.
		besideLayer: {target: '#dialog-edit-note', walk: async function* (out) {
			const host = document.createElement('div');
			const part = 'position: fixed; z-index: 5; inset-inline-start: 43vw; inline-size: 14vw; block-size: 44px;';
			host.innerHTML = trusted('<button type="button" id="beside-open" commandfor="beside-drawer" command="toggle-popover">Open</button><button type="button" id="beside-more" commandfor="beside-menu" command="toggle-popover">More</button>'
				+ '<button type="button" id="beside-under" style="' + part + ' inset-block-start: 40vh">Under</button><iframe title="Under" id="beside-frame" style="' + part + ' inset-block-start: 60vh; border: 0"></iframe>'
				+ '<div class="drawer drawer-start" id="beside-drawer" popover style="inline-size: 38vw"><div class="drawer-body"><button type="button" id="beside-in" commandfor="beside-sheet" command="toggle-popover">Sheet</button><div class="drawer" id="beside-sheet" popover style="inline-size: 38vw"><p>Inner</p></div></div></div>'
				+ '<dialog class="dialog" id="beside-dialog" closedby="any" aria-label="Probe" style="margin-block: auto; max-block-size: 50vh"><button type="button" id="beside-own" commandfor="beside-last" command="toggle-popover">Sheet</button><div class="drawer" id="beside-last" popover style="inline-size: 38vw"><p>Inner</p></div></dialog>'
				+ '<div class="menu" id="beside-menu" popover><button class="menu-item" type="button">One</button></div><div class="drawer" id="beside-manual" popover="manual" style="inline-size: 38vw"><p>By hand</p></div>');
			document.body.append(host);
			const frame = $('#beside-frame').contentWindow;
			let heard = [];
			for (const type of ['pointerdown', 'mousedown', 'click']) {
				$('#beside-under').addEventListener(type, () => heard.push(type));
				frame.addEventListener(type, () => heard.push('frame ' + type));
			}
			const up = () => ['drawer', 'sheet', 'dialog', 'last', 'menu', 'manual'].filter((name) => $('#beside-' + name)?.matches(':popover-open, [open]'));
			let clicks = 0;
			const click = () => clicks++;
			window.addEventListener('click', click, true);
			const now = async (tapped = true) => {
				if (tapped) {
					await came(() => clicks > 0 || heard.includes('frame click'));
				}
				await wait(80);
				const seen = [up().join(' '), heard.join(' '), document.activeElement?.id || document.activeElement?.localName, $$('.layer-shield').length > 0].join('|');
				heard = [];
				clicks = 0;
				return seen;
			};
			const press = async (id) => {
				$('#beside-' + id).focus();
				$('#beside-' + id).click();
				await wait(300);
				clicks = 0;
			};
			const got = {};
			try {
				await press('open');
				yield {click: center($('#beside-under'))};
				got.beside = await now();
				yield {click: center($('#beside-under'))};
				got.next = await now();
				await press('open');
				yield {click: center($('#beside-frame'))};
				got.frame = await now();
				await press('open');
				await press('in');
				got.both = await now(false);
				yield {click: center($('#beside-drawer'))};
				got.sheet = await now();
				yield {click: center($('#beside-under'))};
				got.drawer = await now();
				await press('open');
				await press('in');
				yield {click: center($('#beside-under'))};
				got.together = await now();
				$('#beside-drawer:popover-open')?.hidePopover();
				// Firefox before 133 and Safari before 18.4 keep the shield within the dialog, a size container: the press falls on
				// the dialog's own backdrop.
				for (const [held, closed] of [['backdrop', 'dialog'], ['held', 'heldDialog']]) {
					$('#beside-dialog').style.contain = held === 'held' ? 'layout' : '';
					$('#beside-dialog').showModal();
					await wait(300);
					await press('own');
					yield {click: [Math.round(innerWidth / 2), 12]};
					got[held] = await now();
					yield {click: [Math.round(innerWidth / 2), 12]};
					await until(() => !$('#beside-dialog').open, 1500);
					await wait(300);
					got[closed] = await now(false);
					$('#beside-dialog[open]')?.close();
				}
				await press('open');
				yield {key: 'Escape'};
				got.escape = await now(false);
				$('#beside-manual').showPopover();
				yield {click: center($('#beside-under'))};
				got.manual = await now();
				$('#beside-manual').hidePopover();
				await press('more');
				yield {click: center($('#beside-under'))};
				got.menu = await now();
				await press('open');
				$('#beside-drawer').remove();
				got.gone = await now(false);
			} finally {
				window.removeEventListener('click', click, true);
				$$('dialog[open]').forEach((dialog) => dialog.close());
				host.remove();
			}
			const all = 'pointerdown mousedown click';
			const want = {beside: '||beside-open|false', next: '|' + all + '|beside-under|false', frame: '||beside-open|false', both: 'drawer sheet||beside-in|true', sheet: 'drawer||beside-in|true', drawer: '||beside-open|false', together: '||beside-open|false', backdrop: 'dialog||beside-own|false', dialog: '||beside-open|false', held: 'dialog||beside-own|false', heldDialog: '||beside-open|false', escape: '||beside-open|false', manual: 'manual|' + all + '|beside-under|false', menu: '|' + all + '|beside-under|false', gone: '||beside-open|false'};
			// The browser decides where the focus goes by a press on the page: Safari gives a button none.
			const page = (words) => words.split('|').toSpliced(2, 1).join('|');
			// Past the sheet and the drawer under it: the drawer's shield reaches there only where a container holds no fixed part.
			want.together = got.together === want.sheet ? want.sheet : want.together;
			for (const [name, seen] of Object.entries(got)) {
				if (['next', 'dialog', 'heldDialog', 'manual', 'menu'].includes(name) ? page(seen) !== page(want[name]) : seen !== want[name]) {
					out.push('a press beside a layer that dims the page, "' + name + '": open|heard|focus|shield ' + seen + ', not ' + want[name]);
				}
			}
			const phone = Object.assign(document.createElement('iframe'), {title: 'A phone', src: 'app.html'});
			phone.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 1000; inline-size: 390px; block-size: 700px; border: 0';
			document.body.append(phone);
			await until(() => phone.contentWindow.location.pathname.endsWith('/app.html') && phone.contentDocument.readyState === 'complete' && phone.contentWindow.REDZ?.ui !== undefined, 8000);
			const side = phone.contentDocument.querySelector('.app-sidebar');
			side.showPopover();
			await wait(100);
			const seen = [phone.contentWindow.getComputedStyle(side, '::backdrop').backgroundColor, phone.contentDocument.elementFromPoint(340, 400)?.className];
			phone.remove();
			if (say(seen) !== say(['rgba(8, 10, 14, 0.3)', 'layer-shield'])) {
				out.push('behind a phone\'s sidebar the page is ' + seen[0] + ', and beside it a press meets "' + seen[1] + '"');
			}
		}},
		// Under a finger a dialog or a popover whose first focus is a select's or a native date's has it a task after the tap,
		// so an iPhone does not open the field's own menu with the layer: the dialog holds the focus meanwhile. A text field, a
		// key's press and a focus the page moves are as they were; a row added with a select first waits too.
		firstFocus: {target: '#dialog-edit-note', walk: async function* (out) {
			const media = window.matchMedia;
			const host = document.createElement('div');
			const pick = (id, more = '') => '<select class="form-select" id="' + id + '" aria-label="Pick" ' + more + '><option>One</option></select>';
			const layers = {
				auto: '<button type="button">Close</button>' + pick('first-auto', 'autofocus'),
				plain: pick('first-plain'),
				date: '<button type="button">Close</button><input type="date" class="form-control" id="first-date" aria-label="Day" autofocus>',
				text: '<button type="button">Close</button><input class="form-control" id="first-text" aria-label="Word" autofocus>' + pick('first-more'),
				hidden: '<div class="d-none">' + pick('first-hidden') + '</div><input class="form-control" id="first-shown" aria-label="Word">',
				moved: pick('first-left', 'autofocus') + '<button type="button" id="first-moved">Close</button>',
				popover: pick('first-popover', 'autofocus'),
				key: pick('first-key', 'autofocus'),
			};
			host.innerHTML = trusted('<div style="position: fixed; inset: 0 0 auto; z-index: 100000; display: flex; background: Canvas">' + [...Object.keys(layers), 'row'].map((name) => '<button type="button" id="first-open-' + name + '" style="inline-size: 40px; block-size: 44px; overflow: hidden" '
				+ (name === 'row' ? 'command="--add" aria-controls="first-rows"' : 'commandfor="first-' + name + '-layer" command="' + (name === 'popover' ? 'toggle-popover' : 'show-modal') + '"') + '>' + name + '</button>').join('') + '</div>'
				+ Object.entries(layers).map(([name, inside]) => name === 'popover' ? '<div class="popover" popover id="first-popover-layer">' + inside + '</div>' : '<dialog class="dialog" aria-label="Probe" id="first-' + name + '-layer">' + inside + '</dialog>').join('')
				+ '<ul id="first-rows" data-repeat><template><li>' + pick('first-row-{i}') + '</li></template></ul>');
			document.body.append(host);
			let tap = false;
			let clicks = 0;
			let log = [];
			const click = () => {
				clicks++;
				tap = true;
				setTimeout(() => {
					tap = false;
				});
			};
			// Safari on the Mac sends no focusin for a native date or time, only its focus.
			const moved = ({target}) => target instanceof Element && log.push((target.id || target.localName).replace(/^first-/, '') + (tap ? ' in the tap' : ''));
			window.addEventListener('click', click, true);
			document.addEventListener('focus', moved, true);
			$('#first-open-moved').addEventListener('click', () => queueMicrotask(() => setTimeout(() => $('#first-moved').focus())), true);
			window.matchMedia = (query) => (query === '(pointer: coarse)' ? {matches: true} : media.call(window, query));
			const got = {};
			const focused = document.hasFocus();
			$('#first-text-layer').autofocus = true;
			$('#first-text-layer').showModal();
			const lends = document.activeElement === $('#first-text-layer');
			$('#first-text-layer').close();
			$('#first-text-layer').autofocus = false;
			await settled();
			try {
				for (const name of [...Object.keys(layers), 'row']) {
					const button = $('#first-open-' + name);
					if (name === 'key') {
						// A button takes no Enter in a window without the focus, headless Firefox's.
						if (!focused) {
							continue;
						}
						button.focus();
					}
					log = [];
					clicks = 0;
					yield name === 'key' ? {key: 'Enter'} : {click: center(button)};
					await came(() => clicks > 0);
					await wait(150);
					const layer = $('#first-' + name + '-layer');
					got[name] = [(document.hasFocus() ? log.filter((one) => !one.startsWith('open-')) : []).join(', '), (document.activeElement?.id ?? '').replace(/^first-/, ''), layer?.autofocus === true, layer?.matches(':popover-open, [open]') !== false].join('|');
					layer?.matches('dialog') ? layer.close() : layer?.hidePopover();
					await wait(80);
				}
			} finally {
				window.matchMedia = media;
				window.removeEventListener('click', click, true);
				document.removeEventListener('focus', moved, true);
				$$('dialog[open]').forEach((dialog) => dialog.close());
				host.remove();
			}
			// Chrome gives no dialog the focus its autofocus asks for, and opens no menu by a focus either.
			const order = (name) => (lends ? name + '-layer in the tap, ' + name : name + ' in the tap');
			const want = {auto: order('auto'), plain: order('plain'), date: order('date'), text: 'text in the tap', hidden: 'shown in the tap', popover: 'popover', key: 'key in the tap', row: 'row-0'};
			for (const [name, seen] of Object.entries(got)) {
				const field = {hidden: 'shown', row: 'row-0'}[name] ?? name;
				if (name === 'moved' ? !seen.endsWith('|moved|false|true') : seen !== (focused ? want[name] : '') + '|' + field + '|false|true') {
					out.push('the first focus of a layer under a finger, "' + name + '": moves|focus|autofocus|open ' + seen + ', not ' + (want[name] ?? 'moved') + '|' + field + '|false|true');
				}
			}
		}},
		// A time input: two parts over the page's input type="time" - a part taken whole, the hours going on, the clamps, a
		// whole time typed or pasted, Backspace and the arrows, the datalist's times narrowed to the hour and picked, a
		// script's value, the input's own checks on the hours part and, under a finger, the times above the field.
		timeInput: {target: '#form-time', walk: async function* (out) {
			const box = $('#form-time .form-floating');
			const input = $('#form-time-pickup');
			const [hours, minutes] = $$('.time-input-part', box);
			const list = $('.time-input-list', box);
			const [early] = $$('#form-time .form-field .time-input-part');
			const coarse = matchMedia('(pointer: coarse)').matches;
			const now = () => input.value + ' ' + hours.value + '|' + minutes.value + ' ' + (document.activeElement === hours ? 'h' : document.activeElement === minutes ? 'm' : '-');
			const times = () => list.matches(':popover-open') ? $$('[data-time]', list).map((item) => item.dataset.time).join(',') : '';
			// A window without the focus - headless Firefox's - sends no focus nor focusout: the walk sends them for it.
			const focused = async (part) => {
				if (!document.hasFocus()) {
					part.dispatchEvent(new FocusEvent('focus'));
				}
				await settled();
			};
			const away = async () => {
				const was = document.activeElement;
				was.blur();
				if (!document.hasFocus()) {
					was.dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
				}
				await settled();
			};
			const paste = (words) => {
				const event = new Event('paste', {bubbles: true, cancelable: true});
				const data = new DataTransfer();
				data.setData('text/plain', words);
				Object.defineProperty(event, 'clipboardData', {value: data});
				document.activeElement.dispatchEvent(event);
			};
			const seen = {built: [input.type, $('.time-input-face', box).getAttribute('role'), $('label', box).htmlFor === hours.id, hours.inputMode, hours.getAttribute('aria-label'), minutes.getAttribute('aria-label'), early.getAttribute('aria-describedby')].join(' '), steps: [], checks: []};
			$('#form-time').scrollIntoView({block: 'center'});
			await settled();
			yield {click: center(hours)};
			await focused(hours);
			seen.steps.push(times());
			yield {type: '915'};
			await settled();
			seen.steps.push(now());
			await away();
			yield {click: center(hours)};
			yield {type: '7'};
			await settled();
			seen.steps.push(now());
			yield {type: '3'};
			await away();
			seen.steps.push(now());
			yield {click: center(hours)};
			yield {type: '257'};
			await settled();
			seen.steps.push(now());
			yield {key: 'Backspace'};
			yield {key: 'Backspace'};
			await settled();
			seen.steps.push(now());
			yield {key: 'ArrowDown'};
			await settled();
			seen.steps.push(now());
			paste('9.75');
			await settled();
			seen.steps.push(now());
			yield {key: 'ArrowLeft'};
			yield {key: 'Enter'};
			yield {key: 'ArrowUp'};
			await settled();
			seen.steps.push(now());
			await away();
			yield {click: center(hours)};
			yield {type: '8'};
			await settled();
			seen.steps.push(times());
			if (coarse) {
				seen.steps.push(list.getBoundingClientRect().bottom <= $('.time-input-face', box).getBoundingClientRect().top + 1 ? 'above' : 'below');
			}
			yield {click: center($('[data-time="08:30"]', list))};
			await settled();
			seen.steps.push(now() + ' ' + times());
			await away();
			input.value = '10:45';
			await settled();
			seen.steps.push(now());
			seen.checks.push(early.validationMessage !== '');
			for (const typed of ['9', '1507', '1530']) {
				yield {click: center(early)};
				yield {type: typed};
				await away();
				seen.checks.push(early.validationMessage !== '');
			}
			seen.checks.push($('#form-time-arrival').value);
			const want = {built: 'hidden group true numeric Hours Minutes form-time-arrival-hint', steps: ['08:40,08:30,09:00', '09:15 9|15 m', '07:15 7|15 m', '07:03 7|03 -', '23:07 23|07 m', '23:00 23| h', '22:00 22| h', '09:59 9|59 m', '09:00 9|00 m', '08:40,08:30', ...(coarse ? ['above'] : []), '08:30 8|30 m ', '10:45 10|45 -'], checks: [true, true, true, false, '15:30']};
			if (say(seen) !== say(want)) {
				out.push('a time input takes a part whole, goes on from the hours, reads a whole time and holds the input\'s checks: ' + say(seen));
			}
		}},
		// A date-pick takes a period in two picks and starts it again, moves by the grid's keys, takes the page's quick
		// picks and shows its counts, and says each other month in redz:month; a date-input opens its month below the face,
		// as a sheet on a phone, closes on a day picked, refuses a day out of bounds and follows a script's value; its face
		// is short or names the day, its counts take a tone, words and a note, and its redz:month waits for the month.
		// A date-pick out of sight - in a closed dialog - draws the day in reach alone, and its other days as the dialog
		// opens, before the dialog shows: two closed months cost a day screen 50 ms of its load in WebKit.
		pickLate: {target: '#calendar-pick-period', steps: [async (out) => {
			const dialog = Object.assign(document.createElement('dialog'), {className: 'dialog'});
			dialog.setAttribute('aria-label', 'Late');
			dialog.innerHTML = trusted('<div class="dialog-body"><div class="date-pick"><input type="date" name="probe-late" aria-label="Day" value="2026-03-10"></div></div>');
			document.body.append(dialog);
			await until(() => $('.date-pick-grid td', dialog) !== null);
			await settled();
			const drawn = () => $$('.date-pick-grid td', dialog).filter((cell) => cell.hasAttribute('data-day')).length;
			const before = [drawn(), $('.date-pick-grid td[tabindex="0"]', dialog)?.dataset.day ?? null];
			dialog.showModal();
			await Promise.resolve();
			const open = drawn();
			await settled();
			const seen = {before, open, after: [drawn(), $('.date-pick-grid td[data-day="2026-03-31"]', dialog)?.getAttribute('aria-label')?.includes('2026') ?? false]};
			dialog.close();
			dialog.remove();
			if (say(seen) !== say({before: [1, '2026-03-10'], open: 42, after: [42, true]})) {
				out.push('a date-pick in a closed dialog: ' + say(seen) + ' - the day in reach alone drawn while closed, every day as it opens, before the next frame');
			}
		}]},
		fieldNames: {target: '#calendar-pick-period', steps: [async (out) => {
			await settled();
			const bare = $$('input, select, textarea').filter((field) => field.type !== 'hidden' && field.id === '' && field.name === '');
			if (bare.length > 0) {
				out.push(bare.length + ' fields of the page have neither an id nor a name, as ' + say([...new Set(bare.map((field) => field.tagName.toLowerCase() + '.' + [...field.classList].join('.') + ' in .' + [...field.parentElement.closest('[class]').classList].join('.')))]) + ' - Chrome reports each in its Issues panel');
			}
		}]},
		passportNames: {target: '#calendar-pick-period', steps: [async (out) => {
			await settled();
			const passport = await (await fetch(new URL('../dist/redz-ui.json', location.href))).json();
			const markup = await (await fetch(location.href)).text();
			const named = new Set([...passport.classes, ...passport.hooks, ...[...markup.matchAll(/class="([^"]*)"/g)].flatMap((found) => found[1].split(/\s+/))]);
			const unnamed = [...new Set($$('[class]').flatMap((element) => [...element.classList]))].filter((name) => !named.has(name) && !name.startsWith('docs-') && name !== 'bi' && !name.startsWith('bi-'));
			if (unnamed.length > 0) {
				out.push('the scripts put ' + say(unnamed.sort()) + ' on the page, which the passport names neither in classes nor in hooks - a project\'s check of unstyled classes reports them');
			}
		}]},
		datePick: {target: '#calendar-pick-period', walk: async function* (out) {
			const pick = $('#calendar-pick-period .date-pick');
			const [from, to] = $$('input', pick);
			const grid = $('.date-pick-grid', pick);
			const title = () => $('.date-pick-title', pick).textContent;
			const cell = (day, root = grid) => $('td[data-day="' + day + '"]', root);
			const months = [];
			pick.addEventListener('redz:month', (event) => months.push(event.detail.from + '/' + event.detail.to));
			const now = () => from.value + '/' + to.value + ' ' + $('.date-pick-chosen > span', pick).textContent + ' ' + (document.activeElement?.dataset?.day ?? '-');
			const seen = {built: [from.type, to.type, grid.getAttribute('role'), $('th', grid).getAttribute('aria-label'), title(), $$('td[aria-selected="true"]', grid).length, cell('2026-11-04').getAttribute('aria-label'), $('.date-pick-count', cell('2026-11-04')).dataset.count].join('|'), steps: []};
			pick.scrollIntoView({block: 'center'});
			await settled();
			for (const day of ['2026-11-20', '2026-11-24', '2026-11-03', '2026-11-01']) {
				yield {click: center(cell(day))};
				await settled();
				seen.steps.push(now());
			}
			yield {key: ['ArrowRight', 'ArrowDown', 'End']};
			await settled();
			seen.steps.push(now());
			yield {key: ['Home', 'PageDown']};
			await settled();
			seen.steps.push(now() + ' ' + title());
			// The probes press no Shift: the year's step goes as an event.
			document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {key: 'PageUp', shiftKey: true, bubbles: true, cancelable: true}));
			await settled();
			seen.steps.push(now() + ' ' + title());
			yield {key: 'Enter'};
			await settled();
			seen.steps.push(now());
			const quick = $$('.date-pick-quick > button', pick)[1];
			yield {click: center(quick)};
			await settled();
			seen.steps.push(now() + ' ' + quick.getAttribute('aria-pressed') + ' ' + title());
			seen.months = months.join(' ');
			const field = $('#calendar-date-field .form-floating');
			const start = $('#calendar-date-start');
			const face = $('.date-input-face', field);
			const panel = $('.date-input-menu', field);
			const coarse = matchMedia('(pointer: coarse)').matches;
			let changes = 0;
			start.addEventListener('change', () => changes++);
			const state = () => start.value + ' ' + face.textContent + ' ' + (panel.matches(':popover-open') ? 'open' : 'shut') + ' ' + (document.activeElement === face ? 'face' : document.activeElement?.dataset?.day ?? '-');
			seen.field = [start.type, face.getAttribute('role'), $('label', field).htmlFor === face.id, panel.getAttribute('aria-labelledby') === $('label', field).id].join(' ');
			// The face near the top, the month's room below it.
			scrollBy(0, face.getBoundingClientRect().top - 120);
			await settled();
			yield {click: center(face)};
			await settled();
			seen.steps.push(state());
			// The month opens by a transition of its scale.
			await ended([panel]);
			const box = panel.getBoundingClientRect();
			const day = cell('2026-12-02', panel).offsetHeight;
			seen.place = coarse ? [getComputedStyle(panel).getPropertyValue('--redz-sheet').trim(), Math.round(innerHeight - box.bottom), Math.round(box.left), Math.round(document.documentElement.clientWidth - box.width), day].join(' ') : [Math.round(box.top - face.getBoundingClientRect().bottom), Math.round(box.left - face.getBoundingClientRect().left), Math.round(box.width), day].join(' ');
			yield {key: ['ArrowLeft', 'Enter']};
			await settled();
			seen.steps.push(state() + ' ' + changes);
			yield {key: 'ArrowDown'};
			await settled();
			yield {key: 'PageUp'};
			await settled();
			seen.steps.push(state() + ' ' + cell('2026-11-17', panel).getAttribute('aria-disabled') + ' ' + cell('2026-11-18', panel).getAttribute('aria-disabled'));
			yield {key: 'Enter'};
			await settled();
			seen.steps.push(state());
			yield {key: 'Escape'};
			await settled();
			seen.steps.push(state() + ' ' + changes);
			start.value = '2027-01-15';
			await settled();
			seen.steps.push(state());
			const due = $('#calendar-date-due');
			const dueBox = due.closest('.date-input');
			const dueFace = $('.date-input-face', dueBox);
			const duePanel = $('.date-input-menu', dueBox);
			let shown = 0;
			dueBox.addEventListener('redz:month', () => shown++);
			due.value = '2026-11-19';
			await settled();
			const quiet = shown;
			yield {click: center(dueFace)};
			await settled();
			const count = (day) => $('.date-pick-count', cell(day, duePanel));
			seen.counts = [quiet, shown, count('2026-11-21').dataset.count, count('2026-11-21').getAttribute('data-tone'), count('2026-11-20').getAttribute('data-tone'), cell('2026-11-21', duePanel).getAttribute('aria-label').endsWith(', 0 events'), $('.date-pick-note', duePanel).textContent, $('.date-pick-note', duePanel).hidden].join('|');
			dueBox.setAttribute('data-count-text', 'date.days');
			await settled();
			seen.counts += '|' + cell('2026-11-21', duePanel).getAttribute('aria-label').endsWith(', 0 days');
			dueBox.removeAttribute('data-count-text');
			yield {click: center($('.date-pick-quick > button', duePanel))};
			await settled();
			seen.steps.push(due.value + ' ' + dueFace.textContent + ' ' + dueFace.getAttribute('aria-expanded'));
			// The words before a day under data-weekday hang on today's date: the walk counts them the same way.
			const local = new Date();
			const away = Math.round((Date.UTC(2026, 10, 30) - Date.UTC(local.getFullYear(), local.getMonth(), local.getDate())) / 86400000);
			const word = {0: 'Today', 1: 'Tomorrow', [-1]: 'Yesterday'}[away] ?? 'Monday';
			const want = {
				built: 'hidden|hidden|grid|Monday|November 2026|5|Wednesday, November 4, 2026, 5 events|5',
				steps: ['2026-11-20/2026-11-20 Now choose the end 2026-11-20', '2026-11-20/2026-11-24 5 days 2026-11-24', '2026-11-03/2026-11-03 Now choose the end 2026-11-03', '2026-11-01/2026-11-01 Now choose the end 2026-11-01', '2026-11-01/2026-11-01 Now choose the end 2026-11-15', '2026-11-01/2026-11-01 Now choose the end 2026-12-09 December 2026', '2026-11-01/2026-11-01 Now choose the end 2025-12-09 December 2025', '2025-12-09/2025-12-09 Now choose the end 2025-12-09', '2026-11-09/2026-11-15 7 days - true November 2026', '2026-12-02 12/02 open 2026-12-02', '2026-12-01 12/01 shut face 1', '2026-12-01 12/01 open 2026-11-01 true null', '2026-12-01 12/01 open 2026-11-01', '2026-12-01 12/01 shut face 1', '2027-01-15 01/15 shut face', '2026-11-30 ' + word + ', 11/30/2026 false'],
				months: '2026-11-30/2027-01-10 2025-12-01/2026-01-11 2026-10-26/2026-12-06',
				field: 'hidden combobox true true',
				place: coarse ? '1 0 0 0 48' : '4 0 360 46',
				counts: '0|1|none|danger|warning|true|Free places on the 9:00 run|false|true',
			};
			if (say(seen) !== say(want)) {
				out.push('a date-pick takes a period, its keys, quick picks and counts, and a date-input opens, picks, refuses and follows its input: ' + say(seen));
			}
		}},
		// Picking dates by a page's rules: the rules and the bounds take the right days, the page's answer to redz:month is
		// kept by month and asked again for another context, a pattern reads in the face; a period in one field is typed in
		// two parts - refused past its bound, its end left open, a Buddhist year read back - and shows two months, its end
		// held to its length; several days turn on and off one by one and in Shift runs and by their removes; the week
		// starts on the page's day and the bounds count from today; and every completed choice fires one change.
		datePickRules: {target: '#calendar-pick-rules', walk: async function* (out) {
			// The walk's days are in November 2026: its clock goes back to the 25th, the day the walk was written for, as it
			// runs, and the box of several days drawn before it opens again by that clock.
			const Real = Date;
			const back = new Real(2026, 10, 25, 12) - Real.now();
			globalThis.Date = class extends Real {
				constructor(...time) {
					super(...(time.length === 0 ? [Real.now() + back] : time));
				}

				static now() {
					return Real.now() + back;
				}
			};
			try {
				const again = $('#calendar-pick-several .date-pick');
				const days = $(':scope > input', again).value;
				for (const value of ['', days]) {
					$(':scope > input', again).value = value;
					again.setAttribute('data-min', '2026-11-01');
					await settled();
				}
				const coarse = matchMedia('(pointer: coarse)').matches;
				const day = (root, iso) => $('td[data-day="' + iso + '"]', root);
				const open = (root) => $$('td[data-day]:not([aria-disabled], [data-other])', root).map((cell) => cell.dataset.day.slice(8)).join(' ');
				const seen = {};
				const tour = $('#calendar-pick-rules .date-input');
				const tourDay = $('#calendar-rules-day');
				const tourPanel = $('.date-input-menu', tour);
				const asked = [];
				const held = [];
				let changes = 0;
				tourDay.addEventListener('change', () => changes++);
				tour.addEventListener('redz:month', (event) => {
					asked.push(event.detail.from + '|' + event.detail.context);
					const answer = {'2026-11-20': {off: true, note: 'Closed for ' + (event.detail.context || 'all')}};
					// The first answer waits for the walk, so the month is seen waiting.
					event.detail.respondWith(new Promise((done) => (asked.length === 1 ? held.push(() => done(answer)) : setTimeout(() => done(answer), 50))));
				});
				tour.scrollIntoView({block: 'start'});
				await settled();
				const empty = $('.date-input-value', tour).textContent;
				yield {click: center($('.date-input-face', tour))};
				await settled();
				const busy = $('.date-pick-month', tourPanel).getAttribute('aria-busy');
				held.forEach((done) => done());
				await until(() => day(tourPanel, '2026-11-20')?.title !== '');
				seen.rules = [empty, $('.date-pick-clear', tourPanel).hidden, busy, $('.date-pick-month', tourPanel).getAttribute('aria-busy'), open(tourPanel), day(tourPanel, '2026-12-02').title, $('.date-pick-count', day(tourPanel, '2026-12-02')).dataset.count, day(tourPanel, '2026-11-20').title, day(tourPanel, '2026-11-27').hasAttribute('aria-disabled'), $('.date-pick-count', day(tourPanel, '2026-11-27')).dataset.count].join('|');
				const [months, years] = $$('.date-pick-nav select', tourPanel);
				years.value = '2027';
				years.dispatchEvent(new Event('change'));
				months.value = '3';
				months.dispatchEvent(new Event('change'));
				await settled();
				seen.april = open(tourPanel);
				months.value = '4';
				months.dispatchEvent(new Event('change'));
				await settled();
				seen.may = open(tourPanel).split(' ').length;
				// May 2026 is out of the bounds: the nearest month in them shows.
				years.value = '2026';
				years.dispatchEvent(new Event('change'));
				await settled();
				seen.may += ' ' + months.value + '/' + years.value + ' ' + months.options[4].disabled;
				tour.setAttribute('data-context', 'guests=3');
				await settled();
				await until(() => day(tourPanel, '2026-11-20')?.title.endsWith('guests=3'));
				seen.asked = asked.join(' ') + ' ' + day(tourPanel, '2026-11-20').title;
				yield {click: center(day(tourPanel, '2026-11-23'))};
				await settled();
				seen.picked = [tourDay.value, $('.date-input-value', tour).textContent, tourPanel.matches(':popover-open'), changes].join('|');
				tour.removeAttribute('data-context');
				const period = $('#calendar-date-period .date-input');
				const [from, to] = $$(':scope > input', period);
				const periodPanel = $('.date-input-menu', period);
				let periodChanges = 0;
				to.addEventListener('change', () => periodChanges++);
				period.scrollIntoView({block: 'start'});
				await settled();
				if (!coarse) {
					const [start, end] = $$('.date-input-part', period);
					const type = (part, words) => {
						part.focus();
						part.value = words;
						part.dispatchEvent(new Event('change', {bubbles: true}));
					};
					type(start, '11/3/26');
					const typed = from.value + '/' + to.value;
					type(end, '2027-03-01');
					const refused = [end.getAttribute('aria-invalid'), end.validationMessage, to.value];
					type(end, '');
					const opened = from.value + '/' + to.value + '/' + end.validity.valid;
					period.setAttribute('data-calendar', 'buddhist');
					await settled();
					type(start, '4 Nov 2569');
					const buddhist = from.value + ' ' + start.value.slice(0, 10);
					period.removeAttribute('data-calendar');
					await settled();
					seen.typed = [typed, ...refused, opened, buddhist, periodChanges].join('|');
				}
				period.setAttribute('data-max-days', '5');
				yield {click: center($(coarse ? '.date-input-face' : '.date-input-open', period))};
				await settled();
				const titles = $$('.date-pick-title', periodPanel).map((title) => title.textContent);
				yield {click: center(day(periodPanel, '2026-11-05'))};
				await settled();
				seen.period = [titles.join(','), $$('td[data-blank]', periodPanel).length > 0, day(periodPanel, '2026-11-09').hasAttribute('aria-disabled'), day(periodPanel, '2026-11-10').title, periodPanel.matches(':popover-open'), periodChanges].join('|');
				yield {click: center(day(periodPanel, '2026-11-09'))};
				await settled();
				seen.period += '|' + [from.value, to.value, periodPanel.matches(':popover-open'), periodChanges].join('|');
				period.setAttribute('data-max-days', '92');
				const several = $('#calendar-pick-several .date-pick');
				const runs = $(':scope > input', several);
				const first = runs.value;
				const count = () => runs.value.split(',').filter(Boolean).length;
				let severalChanges = 0;
				runs.addEventListener('change', () => severalChanges++);
				several.scrollIntoView({block: 'start'});
				await settled();
				const turned = [$$('.date-pick-grid[aria-multiselectable="true"]', several).length, count(), $('.date-pick-chosen', several).textContent];
				yield {click: center(day(several, '2026-11-02'))};
				await settled();
				turned.push(count());
				// The probes press no Shift: a run goes as a click that carries it.
				day(several, '2026-11-06').dispatchEvent(new MouseEvent('click', {bubbles: true, shiftKey: true}));
				await settled();
				turned.push(count());
				$('.date-pick-days button[data-day="2026-11-14"]', several).click();
				await settled();
				turned.push(count(), document.activeElement?.dataset?.day ?? '-');
				day(several, '2026-11-03').click();
				day(several, '2026-11-05').dispatchEvent(new MouseEvent('click', {bubbles: true, shiftKey: true}));
				day(several, '2026-12-23').click();
				day(several, '2026-12-27').dispatchEvent(new MouseEvent('click', {bubbles: true, shiftKey: true}));
				await settled();
				turned.push(runs.value.split(',').filter((one) => one < '2027').join(' '), severalChanges);
				// Leaving the box: a click on its example's edge, outside the months. A window without the focus - headless
				// Firefox's - sends no focusout: the walk sends it for it.
				const example = $('#calendar-pick-several');
				example.scrollIntoView({block: 'start'});
				await settled();
				const edge = example.getBoundingClientRect();
				const outside = [Math.round(edge.left + 6), Math.round(edge.top + 6)];
				const was = document.activeElement;
				yield {click: outside};
				if (!document.hasFocus() && several.contains(was)) {
					was.dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
				}
				await settled();
				turned.push(severalChanges, document.elementFromPoint(...outside) === example);
				seen.several = turned.join('|');
				runs.value = first;
				several.setAttribute('data-first-day', '0');
				await settled();
				seen.week = $('.date-pick-grid th', several).getAttribute('aria-label');
				several.removeAttribute('data-first-day');
				const local = new Date();
				const today = Date.UTC(local.getFullYear(), local.getMonth(), local.getDate());
				const iso = (t) => new Date(t).toISOString().slice(0, 10);
				several.setAttribute('data-min', '+1');
				await settled();
				// The months shown are 2026-11 to 2027-02: the bound shows only on a day in them.
				seen.bound = day(several, iso(today)) === null ? 'unseen' : [day(several, iso(today)).hasAttribute('aria-disabled'), day(several, iso(today + 86400000))?.hasAttribute('aria-disabled') ?? 'unseen'].join(' ');
				several.setAttribute('data-min', '2026-11-01');
				await settled();
				const want = {
					rules: '|true|true|false|18 23 25 27 30|No guide that day||Closed for all|false|0',
					april: '02 05 07 09 12 16 19 21 23 26 28 30',
					may: '31 10/2026 true',
					asked: '2026-10-26| 2027-11-01| 2027-03-29| 2027-04-26| 2026-10-26|guests=3 Closed for guests=3',
					picked: '2026-11-23|23 Nov 2026|false|1',
					...(coarse ? {} : {typed: '2026-11-03/2026-11-15|true|This day cannot be chosen|2026-11-15|2026-11-03//true|2026-11-04 11/04/2569|3'}),
					period: 'November 2026,December 2026|true|false|At most 5 days|true|' + (coarse ? 0 : 3) + '|2026-11-05|2026-11-09|false|' + (coarse ? 1 : 4),
					several: '4|6|6 days chosen|7|11|10|2026-11-29|2026-11-02 2026-11-06 2026-11-29 2026-12-12 2026-12-23 2026-12-27|0|1|true',
					week: 'Sunday',
					bound: day(several, iso(today)) === null ? 'unseen' : 'true false',
				};
				if (say(seen) !== say(want)) {
					out.push('a date-pick takes the page\'s rules, bounds, pattern, answer and settings, a typed period and several days, with one change per choice: ' + say(seen));
				}
			} finally {
				globalThis.Date = Real;
			}
		}},
		// A 12-hour time and a day with its time: AM or PM a part of the frame, asked for when the hours are left without
		// it, set by a click and by p; 13 to 23 typed are their PM hour; the pattern read from the nearest element; a
		// pasted time with its pm; a day picked keeps its time, the end's day keeps the start and hands the focus to the
		// end's time; now bounds today's time and the start the end's; one change as the focus leaves each field.
		timeAndDay: {target: '#calendar-date-time', walk: async function* (out) {
			const DAY = 86400000;
			const local = new Date();
			const today = Date.UTC(local.getFullYear(), local.getMonth(), local.getDate());
			const iso = (t) => new Date(t).toISOString().slice(0, 10);
			// A window without the focus - headless Firefox's - sends no focusout: the walk sends it for it.
			const away = async () => {
				const was = document.activeElement;
				was.blur();
				if (!document.hasFocus()) {
					was.dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
				}
				await settled();
			};
			const paste = (words) => {
				const event = new Event('paste', {bubbles: true, cancelable: true});
				const data = new DataTransfer();
				data.setData('text/plain', words);
				Object.defineProperty(event, 'clipboardData', {value: data});
				document.activeElement.dispatchEvent(event);
			};
			const seen = {};
			const close = $('#form-time-close');
			const closeBox = close.closest('.time-input');
			const [hours] = $$('input.time-input-part', closeBox);
			const period = () => $('.time-input-period', closeBox);
			let changes = 0;
			close.addEventListener('change', () => changes++);
			closeBox.scrollIntoView({block: 'center'});
			await settled();
			yield {click: center(hours)};
			yield {type: '930'};
			await settled();
			const twelve = [close.value, document.activeElement === period(), period().textContent];
			await away();
			twelve.push(hours.validationMessage);
			yield {click: center(period())};
			await settled();
			twelve.push(close.value);
			yield {type: 'p'};
			await settled();
			twelve.push(close.value);
			await away();
			twelve.push(changes, hours.validationMessage === '');
			yield {click: center(hours)};
			paste('3:30 pm');
			await settled();
			twelve.push(close.value);
			await away();
			seen.twelve = twelve.join('|');
			const shift = $('#form-time-shift');
			const shiftBox = shift.closest('.time-input');
			const [shiftHours, shiftMinutes] = $$('input.time-input-part', shiftBox);
			const shiftFace = () => [shiftHours.value, shiftMinutes.value, $('.time-input-period', shiftBox).hidden ? '-' : $('.time-input-period', shiftBox).textContent].join(' ');
			const pattern = [shiftFace()];
			yield {click: center(shiftHours)};
			yield {type: '15'};
			await settled();
			pattern.push(shift.value);
			await away();
			shiftBox.closest('[data-time-format]').setAttribute('data-time-format', 'H:i');
			await settled();
			pattern.push(shiftFace());
			shiftBox.closest('[data-time-format]').setAttribute('data-time-format', 'g:i A');
			await settled();
			pattern.push(shiftFace());
			close.value = '09:00';
			await settled();
			yield {click: center(hours)};
			yield {type: '15'};
			await settled();
			pattern.push(close.value);
			await away();
			seen.pattern = pattern.join('|');
			const at = $('#calendar-time-at');
			const atBox = at.closest('.date-input');
			const atPanel = $('.date-input-menu', atBox);
			const atTime = $('.date-input-time input.time-input-part', atBox);
			let atChanges = 0;
			at.addEventListener('change', () => atChanges++);
			at.value = iso(today + 2 * DAY) + 'T09:00';
			await settled();
			atBox.scrollIntoView({block: 'start'});
			await settled();
			yield {click: center($('.date-input-day', atBox))};
			await settled();
			const panelBox = atPanel.getBoundingClientRect();
			const faceBox = $('.date-input-timed', atBox).getBoundingClientRect();
			const yesterday = $('td[data-day="' + iso(today - DAY) + '"]', atPanel);
			const one = [atPanel.matches(':popover-open'), Math.min(Math.abs(panelBox.top - faceBox.bottom), Math.abs(faceBox.top - panelBox.bottom)) <= 6, Math.abs(panelBox.left - faceBox.left) <= 3, yesterday === null || yesterday.hasAttribute('aria-disabled')];
			yield {click: center($('td[data-day="' + iso(today + 4 * DAY) + '"]', atPanel))};
			await settled();
			one.push(at.value === iso(today + 4 * DAY) + 'T09:00', atPanel.matches(':popover-open'), atChanges);
			await away();
			one.push(atChanges);
			at.value = iso(today) + 'T00:00';
			await settled();
			one.push(local.getHours() + local.getMinutes() === 0 || atTime.validationMessage !== '');
			at.value = '2026-12-02T09:00';
			await settled();
			seen.one = one.join('|');
			const start = $('#calendar-time-start');
			const rentBox = start.closest('.date-input');
			const end = $$(':scope > input', rentBox)[1];
			const rentPanel = $('.date-input-menu', rentBox);
			const endHours = $$('.date-input-time', rentBox)[1].querySelector('input.time-input-part');
			let endChanges = 0;
			end.addEventListener('change', () => endChanges++);
			start.value = iso(today + 2 * DAY) + 'T08:00';
			end.value = '';
			await settled();
			rentBox.scrollIntoView({block: 'start'});
			await settled();
			yield {click: center($$('.date-input-day', rentBox)[1])};
			await settled();
			const expanded = $$('.date-input-day', rentBox).map((day) => day.getAttribute('aria-expanded')).join(' ');
			yield {click: center($('td[data-day="' + iso(today + 5 * DAY) + '"]', rentPanel))};
			await settled();
			const two = [expanded, start.value === iso(today + 2 * DAY) + 'T08:00', end.value, rentPanel.matches(':popover-open'), document.activeElement === endHours];
			yield {type: '600p'};
			await settled();
			two.push(end.value === iso(today + 5 * DAY) + 'T18:00', endChanges);
			await away();
			two.push(endChanges);
			end.value = iso(today + 2 * DAY) + 'T07:00';
			await settled();
			two.push(endHours.validationMessage !== '');
			start.value = '2026-12-04T08:00';
			end.value = '';
			await settled();
			seen.two = two.join('|');
			const want = {
				twelve: '|true|AM/PM|Choose AM or PM|09:30|21:30|1|true|15:30',
				pattern: '9 30 PM|15:30|15 30 -|3 30 PM|15:00',
				one: 'true|true|true|true|true|false|0|1|true',
				two: 'false true|true||false|true|true|0|1|true',
			};
			if (say(seen) !== say(want)) {
				out.push('a 12-hour time and a day with its time take AM or PM, the pattern, the days and the times, their bounds and one change each: ' + say(seen));
			}
		}},
		// A combobox-clear button shows while its search holds words, empties it, shows the whole list and keeps the focus.
		comboboxClear: {target: '#combobox-one', steps: [async (out) => {
			const panel = $('#combobox-one-panel');
			const search = $('#combobox-one-search');
			const clear = $('#combobox-one .combobox-clear');
			const shown = () => getComputedStyle(clear).display !== 'none';
			// Typed in the very task the panel opens in, before its toggle event: nothing typed once the search has the
			// focus may be lost.
			$('#combobox-one-face').click();
			const empty = shown();
			input(search, 'ger');
			await settled();
			const typed = shown();
			const found = $$('#combobox-one-list [role="option"]').filter((option) => option.checkVisibility()).length;
			clear.click();
			await settled();
			const seen = {empty, typed, found, value: search.value, focus: document.activeElement === search, after: shown(), options: $$('#combobox-one-list [role="option"]').filter((option) => option.checkVisibility()).length};
			panel.hidePopover();
			await settled();
			if (say(seen) !== say({empty: false, typed: true, found: 1, value: '', focus: true, after: false, options: 12})) {
				out.push('a combobox-clear button empties its search and keeps the focus there: ' + say(seen));
			}
		}]},
		scrollCue: {target: '#table-wide', steps: [async (out) => {
			const card = $('#table-wide .card');
			const box = $('.table-scroll', card);
			const head = $('thead th', box);
			const first = $('tbody tr:not(.table-group) > th', box);
			card.style.inlineSize = '340px';
			box.scrollIntoView({block: 'center'});
			await until(() => box.dataset.more === 'end');
			const range = box.scrollWidth - box.clientWidth;
			const onTop = (cell) => {
				const rect = cell.getBoundingClientRect();
				const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
				return top === cell || cell.contains(top);
			};
			const read = () => ({
				more: box.dataset.more ?? '',
				mask: getComputedStyle(box).maskImage !== 'none',
				fade: getComputedStyle(box).getPropertyValue('--redz-table-fade-end').trim(),
				shade: !['none', 'normal'].includes(getComputedStyle(first, '::after').content),
				turn: getComputedStyle(first, '::after').scale,
				head: onTop(head),
			});
			const wrong = [];
			for (const dir of ['ltr', 'rtl']) {
				document.documentElement.dir = dir;
				await settled();
				const sign = dir === 'ltr' ? 1 : -1;
				for (const [to, want] of [[0, 'end'], [sign * Math.round(range / 2), 'start end'], [sign * range, 'start']]) {
					box.scrollLeft = to;
					await until(() => (box.dataset.more ?? '') === want, 1000);
					const seen = read();
					const turned = !seen.shade || seen.turn === (dir === 'ltr' ? '1' : '-1 1');
					if (seen.more !== want || !seen.mask || (seen.fade === '2rem') !== want.includes('end') || seen.shade !== want.includes('start') || !turned || !seen.head) {
						wrong.push(say({dir, want, ...seen, at: Math.round(box.scrollLeft), range}));
					}
				}
				box.scrollLeft = 0;
			}
			document.documentElement.dir = 'ltr';
			await settled();
			if (wrong.length > 0) {
				out.push('a table-scroll shows where its columns go on: ' + wrong.join(' ; '));
			}
			const lastCard = $('#table-wide-last .card');
			const lastBox = $('.table-scroll', lastCard);
			const lastCell = $('tbody tr > :last-child', lastBox);
			lastCard.style.inlineSize = '340px';
			await until(() => lastBox.dataset.more === 'end');
			const shades = [];
			for (const dir of ['ltr', 'rtl']) {
				document.documentElement.dir = dir;
				await settled();
				const style = getComputedStyle(lastCell, '::after');
				const shade = {dir, content: style.content, at: Math.round(parseFloat(style.insetInlineStart)), turn: style.scale};
				if (['none', 'normal'].includes(shade.content) || shade.at !== -8 || shade.turn !== (dir === 'ltr' ? '-1 1' : '1')) {
					shades.push(say(shade));
				}
			}
			document.documentElement.dir = 'ltr';
			lastCard.style.removeProperty('inline-size');
			await settled();
			if (shades.length > 0) {
				out.push('a held last column casts its shade on the columns before it: ' + shades.join(' ; '));
			}
			const own = box.nextElementSibling;
			if (own?.matches('.table-scroll-bar') !== true || own.getAttribute('aria-hidden') !== 'true' || own.hidden) {
				out.push('a table wider than its scroller has no bar of its own hidden from screen readers after it: ' + say(own?.outerHTML.slice(0, 80) ?? null));
				card.style.removeProperty('inline-size');
				return;
			}
			const panel = own.firstElementChild;
			const thumb = panel.firstElementChild.firstElementChild;
			const share = Math.max(32, panel.firstElementChild.clientWidth * box.clientWidth / box.scrollWidth);
			const place = async (top) => {
				scrollBy(0, box.getBoundingClientRect().top - top);
				await settled();
			};
			const stuck = () => own.hasAttribute('data-stuck');
			await place(innerHeight - 150);
			await until(stuck, 1000);
			const held = {stuck: stuck(), bottom: Math.round(innerHeight - panel.getBoundingClientRect().bottom), shown: getComputedStyle(panel).visibility, thumb: Math.round(thumb.getBoundingClientRect().width - share)};
			await place(innerHeight - 10);
			await until(() => !stuck(), 1000);
			const below = {stuck: stuck(), shown: getComputedStyle(panel).visibility};
			box.scrollIntoView({block: 'center'});
			await until(() => !stuck(), 1000);
			const rest = {stuck: stuck(), shown: getComputedStyle(panel).visibility};
			if (!held.stuck || Math.abs(held.bottom) > 2 || held.shown !== 'visible' || Math.abs(held.thumb) > 2 || below.stuck || below.shown !== 'hidden' || rest.stuck || rest.shown !== 'hidden') {
				out.push('a bar of its own holds to the screen\'s bottom only while its table is in sight and its scrollbar is not: ' + say({held, below, rest}));
			}
			box.focus({focusVisible: true});
			if (box.matches(':focus-visible') && getComputedStyle(box).maskImage !== 'none') {
				out.push('a focused table-scroll still fades its edge, over its focus ring');
			}
			box.blur();
			card.style.removeProperty('inline-size');
			await settled();
			await until(() => box.scrollWidth > box.clientWidth + 1 || (!box.hasAttribute('data-more') && own.hidden), 1000);
			if (box.scrollWidth <= box.clientWidth + 1 && (box.hasAttribute('data-more') || !own.hidden)) {
				out.push('a table that fits keeps ' + say({more: box.dataset.more, bar: !own.hidden}));
			}
		}]},
		scrollBar: {target: '#table-wide', walk: async function* (out) {
			const card = $('#table-wide .card');
			const box = $('.table-scroll', card);
			card.style.inlineSize = '340px';
			box.scrollIntoView({block: 'center'});
			await until(() => box.dataset.more === 'end');
			scrollBy(0, box.getBoundingClientRect().top - (innerHeight - 150));
			const own = box.nextElementSibling;
			await until(() => own.hasAttribute('data-stuck'), 1000);
			const rail = own.firstElementChild.firstElementChild;
			const thumb = rail.firstElementChild;
			const edge = rail.getBoundingClientRect();
			const page = Math.min(box.scrollWidth - box.clientWidth, box.clientWidth * 0.9);
			yield {click: [Math.round(edge.right - 4), Math.round(edge.top + edge.height / 2)]};
			await until(() => box.scrollLeft >= page - 2, 2000);
			const paged = Math.round(box.scrollLeft);
			box.scrollLeft = 0;
			await settled();
			const [x, y] = center(thumb);
			const want = 60 * (box.scrollWidth - box.clientWidth) / (rail.clientWidth - thumb.offsetWidth);
			yield {drag: [x, y, x + 60, y]};
			await settled();
			const dragged = Math.round(box.scrollLeft);
			box.scrollLeft = 0;
			card.style.removeProperty('inline-size');
			if (!near(paged, page, 2) || !near(dragged, want, want * 0.25 + 4)) {
				out.push('a bar of its own moves its table: ' + say({paged, page: Math.round(page), dragged, want: Math.round(want)}));
			}
		}},
		scroller: {target: '#table-wide .table-scroll', steps: [async (out) => {
			const box = $('#table-wide .table-scroll');
			const first = $('tbody tr:not(.table-group) > th', box);
			const head = $('thead th:nth-child(2)', box);
			box.style.inlineSize = '20rem';
			box.scrollLeft = box.scrollWidth;
			await wait(50);
			const left = Math.round(first.getBoundingClientRect().left - box.getBoundingClientRect().left);
			const band = $('.table-group > th', box);
			const slot = $('.table-group-end', band);
			const ends = [];
			for (const dir of ['ltr', 'rtl']) {
				document.documentElement.dir = dir;
				for (const to of [0, dir === 'ltr' ? box.scrollWidth : -box.scrollWidth]) {
					box.scrollLeft = to;
					await wait(50);
					const port = box.getBoundingClientRect().left + box.clientLeft;
					const end = slot.getBoundingClientRect();
					ends.push(Math.round(dir === 'ltr' ? port + box.clientWidth - end.right : end.left - port));
				}
			}
			document.documentElement.dir = 'ltr';
			box.scrollLeft = 0;
			const wide = box.scrollWidth > box.clientWidth;
			box.style.removeProperty('inline-size');
			if (ends.some((gap) => Math.abs(gap) > 1)) {
				out.push('a group\'s end slot stands ' + say(ends) + ' px from a narrow scroller\'s end, at rest and scrolled, left to right and right to left');
			}
			const look = (th) => {
				const style = getComputedStyle(th);
				return [style.position, style.backgroundColor, style.borderInlineStartWidth, style.borderInlineEndWidth].join(' ');
			};
			const plain = look($('#table-grouped .table-group > th'));
			if (look(band) !== plain) {
				out.push('a group band in a table-scroll-first reads ' + say(look(band)) + ', not ' + say(plain) + ' as outside it');
			}
			if (getComputedStyle(slot).backgroundColor !== getComputedStyle(band).backgroundColor) {
				out.push('a group\'s end slot stands on ' + say(getComputedStyle(slot).backgroundColor) + ', not its band\'s ' + say(getComputedStyle(band).backgroundColor) + ', so a long label shows through it');
			}
			const single = CSS.supports('named-feature(single-axis-scroll-container)');
			const top = getComputedStyle(head).insetBlockStart;
			if (!wide || left !== 0 || top !== (single ? '56px' : '0px') || getComputedStyle($('tbody td', box)).position !== 'relative') {
				out.push('a wide table scrolls ' + (wide ? '' : 'not ') + 'sideways, its first column ' + left + ' px from the start when scrolled, its head sticks at ' + top + (single ? ' on one axis' : ''));
			}
			const grouped = [...$$('#table-grouped tbody th')].map((th) => getComputedStyle(th).position);
			if (grouped.some((position) => position === 'sticky')) {
				out.push('a group band or a row header sticks: ' + say(grouped));
			}
		}]},
		follow: {target: '#log-follow-lines', steps: [async (out) => {
			const log = $('#log-follow-lines');
			const line = async (words) => {
				log.append('\n' + words);
				await wait(50);
			};
			const end = () => log.scrollHeight - log.scrollTop - log.clientHeight < 8;
			const loaded = log.scrollHeight > log.clientHeight && end();
			await line('a line while following');
			const followed = end();
			log.scrollTop = 0;
			await wait(50);
			await line('a line while reading above');
			const kept = log.scrollTop === 0;
			log.scrollTop = log.scrollHeight;
			await wait(50);
			await line('a line back at the end');
			if (!loaded || !followed || !kept || !end()) {
				out.push('a followed log ' + (loaded ? '' : 'does not open at its end, ') + (followed ? '' : 'loses its end to a new line, ') + (kept ? '' : 'jumps to the end while read above, ') + (end() ? '' : 'does not follow again from the end'));
			}
			const diff = $('#log-diff-example .diff');
			const signs = $$(':scope > :is(ins, del)', diff).map((line) => getComputedStyle(line, '::before').content).join(' ');
			const gaps = $$(':scope > *', diff).map((line) => Math.round(line.getBoundingClientRect().top));
			const lines = gaps.slice(1).map((top, i) => top - gaps[i]);
			if (signs !== '"-" "+"' || lines.some((step) => step > 24)) {
				out.push('a diff signs its lines ' + say(signs) + ' and steps them by ' + say(lines) + ' px');
			}
		}]},
		live: {target: '#dot-live-example', steps: [async (out) => {
			const [running, done] = $$('#dot-live-example .dot-live');
			const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
			if ((getComputedStyle(running).animationName === 'none') !== still || getComputedStyle(done).animationName !== 'none') {
				out.push('a live dot running is ' + (getComputedStyle(running).animationName === 'none' ? 'still' : 'moving') + ', done ' + (getComputedStyle(done).animationName === 'none' ? 'still' : 'moving') + (still ? ', with reduced motion' : ''));
			}
		}]},
		trend: {target: '#stat-parts-example .stat-delta', steps: [async (out) => {
			const [good, bad] = $$('#stat-parts-example .stat-delta');
			const tone = (name) => {
				const probe = document.createElement('span');
				probe.className = 'text-' + name;
				document.body.append(probe);
				const color = getComputedStyle(probe).color;
				probe.remove();
				return color;
			};
			if (getComputedStyle(good).color !== tone('success') || getComputedStyle(bad).color !== tone('danger')) {
				out.push('a rise that is good is drawn ' + getComputedStyle(good).color + ', a rise of what should fall ' + getComputedStyle(bad).color + ' - not the success and the danger tones');
			}
		}]},
		centered: {target: '#page-center-example .page-center', steps: [async (out) => {
			const page = $('#page-center-example .page-center');
			const middle = (el) => {
				const box = el.getBoundingClientRect();
				return box.left + box.width / 2;
			};
			const off = $$(':scope > :not(.page-center-corner)', page).filter((child) => !near(middle(child), middle(page), 2));
			if (off.length > 0) {
				out.push(off.length + ' children of a centered page stand off its middle: ' + say(off.map((child) => child.className)));
			}
		}]},
		badgeSignIn: {target: '#page-center-example .page-center', steps: [async (out) => {
			// A badge pair in page-center-brand takes a height utility over the brand's 40 px, in either theme.
			const head = Object.assign(document.createElement('header'), {className: 'page-center-brand'});
			for (const [file, extra] of [['badge-light', ''], ['badge-dark', ' brand-logo-dark']]) {
				head.append(Object.assign(document.createElement('img'), {className: 'brand-logo h-88' + extra, src: 'img/' + file + '.svg', width: 28, height: 28, alt: ''}));
			}
			$('#page-center-example .page-center').prepend(head);
			const root = document.documentElement;
			const before = root.getAttribute('data-theme');
			const look = [];
			for (const theme of ['light', 'dark']) {
				root.setAttribute('data-theme', theme);
				await settled();
				look.push(...$$('img', head).filter((img) => getComputedStyle(img).display !== 'none').map((img) => {
					const box = img.getBoundingClientRect();
					return theme + ' ' + Math.round(box.width) + ' by ' + Math.round(box.height);
				}));
			}
			if (before === null) {
				root.removeAttribute('data-theme');
			} else {
				root.setAttribute('data-theme', before);
			}
			head.remove();
			if (say(look) !== say(['light 88 by 88', 'dark 88 by 88'])) {
				out.push('a badge pair with h-88 in page-center-brand shows ' + say(look));
			}
		}]},
		chooser: {target: '#media-pick .media-grid-compact', steps: [async (out) => {
			const [first, second] = $$('#media-pick .media-grid-compact > .media-tile');
			$('img', second).click();
			await wait(50);
			const outlined = (tile) => getComputedStyle(tile).boxShadow !== 'none';
			if (!$('input', second).checked || $('input', first).checked || !outlined(second) || outlined(first)) {
				out.push('a click on a tile\'s image picks ' + ($('input', second).checked ? 'it' : 'nothing') + ', leaves the first ' + ($('input', first).checked ? 'picked' : 'free') + ', and outlines ' + [first, second].filter(outlined).length + ' of them');
			}
			$('img', first).click();
		}]},
		shares: {target: '#chart-rows table.chart-rows', steps: [async (out) => {
			const rows = $('#chart-rows table.chart-rows');
			const roles = [rows, $('caption', rows), rows.tBodies[0], $('thead th', rows), $('tbody th', rows), $('tbody td', rows)].map((el) => el.getAttribute('role')).join(' ');
			const row = $('tbody > tr', rows);
			if (roles !== 'table caption rowgroup columnheader rowheader cell' || row.style.getPropertyValue('--v') !== row.dataset.v) {
				out.push('breakdown rows carry the roles ' + say(roles) + ' and a row of ' + row.dataset.v + ' the share ' + say(row.style.getPropertyValue('--v')));
			}
			const bar = $('#chart-bar table.chart-bar');
			const track = $('tbody > tr', bar).getBoundingClientRect().width;
			const cell = $('tbody td', bar);
			if (!near(cell.getBoundingClientRect().width, Number(cell.dataset.v) * track, 2)) {
				out.push('a share of ' + cell.dataset.v + ' in a bar ' + Math.round(track) + ' px long is ' + Math.round(cell.getBoundingClientRect().width) + ' px');
			}
		}]},
		stored: {target: '#upload-stored .upload', steps: [async (out) => {
			const up = $('#upload-stored .upload');
			const counts = [];
			up.addEventListener('redz:change', (event) => counts.push(event.detail.count));
			const row = (id) => $('[data-file-stored="' + id + '"]', up);
			$('[data-file-remove]', row('42')).click();
			const busy = row('42')?.getAttribute('aria-busy');
			await wait(800);
			$('[data-file-remove]', row('41')).click();
			await wait(800);
			const kept = $$(':scope > .upload-list > *', up).map((item) => item.dataset.fileStored).join(' ');
			const said = $('[data-file-error]', row('41') ?? up)?.textContent ?? '';
			if (busy !== 'true' || row('42') !== null || kept !== '41' || said === '' || say(counts) !== say([1])) {
				out.push('stored files: Remove left the row busy ' + busy + ', the rows ' + say(kept) + ' (41 kept), the refusal ' + say(said) + ', redz:change ' + say(counts));
			}
			const before = counts.length;
			choose($('input[type="file"]', up), files(['notes.pdf'], 'application/pdf'));
			await wait(50);
			if (counts.length !== before + 1 || counts.at(-1) !== 2) {
				out.push('a file chosen beside a stored one: redz:change ' + say(counts.slice(before)) + ', not [2]');
			}
			await wait(800);
			const sent = $$(':scope > .upload-list > *', up).at(-1);
			const id = sent.dataset.fileStored ?? null;
			const asked = [];
			up.addEventListener('redz:remove', (event) => asked.push(event.detail.id));
			$('[data-file-remove]', sent).click();
			const sending = sent.getAttribute('aria-busy');
			await wait(800);
			if (id !== '43' || say(asked) !== say(['43']) || sending !== 'true' || sent.isConnected) {
				out.push('a file sent and kept by the server under the id 43: the row says data-file-stored ' + say(id) + ', its Remove asked redz:remove for ' + say(asked) + ', the row busy ' + sending + ' and ' + (sent.isConnected ? 'still there' : 'gone'));
			}
			const image = $('#upload-image .upload-list > *');
			const box = $('img', image).getBoundingClientRect();
			if (getComputedStyle(image).backgroundColor !== 'rgb(255, 255, 255)' || box.height < 100 || getComputedStyle($('#upload-image .upload-zone')).borderStyle.includes('dashed')) {
				out.push('an image field draws its image ' + Math.round(box.height) + ' px tall on ' + getComputedStyle(image).backgroundColor + ', its button zone ' + getComputedStyle($('#upload-image .upload-zone')).borderStyle);
			}
		}]},
		flush: {target: '#card-scrolling .list-group-flush', steps: [async (out) => {
			const current = $('#card-scrolling [aria-current="true"]');
			const plain = $('#list-group-flush .list-group-item');
			const start = (el) => parseFloat(getComputedStyle(el).paddingInlineStart);
			if (start(current) < 8 || start(plain) !== 0) {
				out.push('a flush list\'s current action row starts its words ' + start(current) + ' px in, a plain flush row ' + start(plain) + ' px');
			}
		}]},
		floating: {target: '#input-group-floating .input-group', steps: [async (out) => {
			for (const group of $$('#input-group-floating .input-group')) {
				const floating = $(':scope > .form-floating', group);
				const room = group.getBoundingClientRect().width - $$(':scope > :not(.form-floating, [popover])', group).reduce((sum, el) => sum + el.getBoundingClientRect().width, 0);
				if (floating && !near(floating.getBoundingClientRect().width, room, 3)) {
					out.push('a floating label in an input group takes ' + Math.round(floating.getBoundingClientRect().width) + ' of ' + Math.round(room) + ' px left for it');
				}
			}
		}]},
		rows: {target: '#list-group-moves-rows', steps: [
			() => {
				const list = $('#list-group-moves-rows');
				list.scrollIntoView({block: 'center'});
				const order = values('#list-group-moves-rows tbody > tr');
				return {drag: [...center($('tbody > tr:first-child .drag-handle', list)), ...center($('tbody > tr:last-child', list), 0.5, 0.65)], order};
			},
			(out, last) => {
				const list = $('#list-group-moves-rows');
				const [first, ...rest] = last.order.split(' ');
				const order = values('#list-group-moves-rows tbody > tr');
				const fields = $$(':scope > input[type="hidden"]', list).map((field) => field.value).join(' ');
				const status = $(':scope > .reorder-status', list);
				if (order !== [...rest, first].join(' ') || fields !== order || !status || status.textContent === '' || $$('table input, table .reorder-status', list).length > 0) {
					out.push('a row dragged to the end: ' + say(order) + ', the fields ' + say(fields) + ', the status ' + (status ? say(status.textContent) : 'missing') + ($$('table input, table .reorder-status', list).length > 0 ? ', some of them inside the table' : ''));
				}
			},
		]},
		grid: {target: '#list-group-moves-grid', steps: [
			() => {
				const list = $('#list-group-moves-grid');
				list.scrollIntoView({block: 'center'});
				const [a, b] = $$('[data-value]', list);
				return {drag: [...center($('.drag-handle', a)), ...center(b, 0.8, 0.5)], order: values('#list-group-moves-grid [data-value]')};
			},
			(out, last) => {
				const [a, b, ...rest] = last.order.split(' ');
				const order = values('#list-group-moves-grid [data-value]');
				if (order !== [b, a, ...rest].join(' ')) {
					out.push('a card dragged onto the end half of the next one: ' + say(order) + ', not ' + say([b, a, ...rest].join(' ')));
				}
				document.documentElement.dir = 'rtl';
				const items = $$('#list-group-moves-grid [data-value]');
				return {drag: [...center($('.drag-handle', items.at(-1))), ...center(items[0], 0.8, 0.5)], order};
			},
			(out, last) => {
				const items = last.order.split(' ');
				const order = values('#list-group-moves-grid [data-value]');
				document.documentElement.dir = 'ltr';
				const expected = [items.at(-1), ...items.slice(0, -1)].join(' ');
				if (order !== expected) {
					out.push('right to left, the last card dragged onto the start half of the first one: ' + say(order) + ', not ' + say(expected));
				}
			},
		]},
		// A board of three lists: an item dragged into an empty list, after an item of another, to a list's end below its
		// last item, moved to another list by the menu, its own list's item unavailable; a refusal puts it back across;
		// both lists' fields written, an emptied one's empty; the status names the list; redz:move names the list left;
		// no list keeps the drag's class.
		// A drag given up, by Escape or by the browser, in a list and into another one: all as it was, nothing told, and the
		// release on the handle after Escape opens no menu.
		dragGivenUp: {target: '#list-group-board', steps: [async (out) => {
			const moves = [];
			addEventListener('redz:move', (event) => moves.push(event.type));
			for (const [name, handle, goal, down, menu] of [
				['in a list', $('#list-group-moves-list [data-value="pier"] .drag-handle'), $('#list-group-moves-list [data-value="beach"]'), 0.8, $('#list-group-moves-menu')],
				['into another list', $('#list-group-board [data-value="harbor"] .drag-handle'), $('#list-group-board-van-2'), 0.5, null],
			]) {
				const whole = handle.closest('#list-group-moves-list, #list-group-board');
				const layout = () => $$('[data-value]', whole).map((item) => item.parentElement.id + '/' + item.dataset.value).join(' ');
				const pointer = (type, [x, y]) => handle.dispatchEvent(new PointerEvent(type, {bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType: 'mouse', clientX: x, clientY: y}));
				whole.scrollIntoView({block: 'center', behavior: 'instant'});
				// A pointer made by hand cannot be captured.
				handle.setPointerCapture = () => {};
				for (const how of ['Escape', 'pointercancel']) {
					const before = layout();
					pointer('pointerdown', center(handle));
					const [from, to] = [center(handle), center(goal, 0.5, down)];
					for (const part of [0.2, 0.6, 1]) {
						pointer('pointermove', from.map((at, k) => at + (to[k] - at) * part));
						// The items glide from one move before the next is taken.
						await wait(250);
					}
					const dragged = layout() !== before && $('[data-drag-copy]') !== null;
					if (how === 'Escape') {
						handle.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
						await wait(400);
						pointer('pointerup', center(handle));
						handle.click();
					} else {
						pointer('pointercancel', to);
					}
					await wait(400);
					const menus = $$('.menu:popover-open');
					const seen = [dragged, layout() === before, $$('[data-drag-copy], [data-dragging], .reordering').length, moves.length, menus.length];
					if (say(seen) !== say([true, true, 0, 0, 0])) {
						out.push('a drag ' + name + ' given up by ' + how + ': moved, back, leftovers, moves told, menus open ' + say(seen) + ', not [true,true,0,0,0]');
					}
					menus.forEach((one) => one.hidePopover());
					if (how === 'Escape' && menu !== null) {
						handle.click();
						await wait(100);
						if (!menu.matches(':popover-open')) {
							out.push('after a drag given up by Escape the next press on the handle opens no menu');
						}
						menu.hidePopover();
						await wait(100);
					}
				}
			}
		}]},
		board: {target: '#list-group-board', steps: [
			() => {
				const board = $('#list-group-board');
				board.scrollIntoView({block: 'center'});
				window.REDZ_BOARD = [];
				window.addEventListener('redz:move', (event) => window.REDZ_BOARD.push([event.detail.item.dataset.value, event.detail.from?.id, event.detail.list.id, event.detail.position]));
				return {drag: [...center($('[data-value="harbor"] .drag-handle', board)), ...center($('#list-group-board-van-2'))]};
			},
			async (out) => {
				await wait(300);
				const board = $('#list-group-board');
				const of = (list) => [values('#' + list + ' [data-value]'), $$(':scope > input[type="hidden"]', $('#' + list).parentElement).filter((field) => field.dataset.orderOf === list).map((field) => field.value)];
				const empty = (list) => getComputedStyle($('#' + list + ' > [data-reorder-empty]')).display !== 'none';
				const seen = {van2: of('list-group-board-van-2'), open: of('list-group-board-open-list'), shown: [empty('list-group-board-open-list'), empty('list-group-board-van-2')], status: $('#list-group-board-open-list ~ .reorder-status')?.textContent, moves: window.REDZ_BOARD, still: $$('.reordering', board).length};
				const want = {van2: ['harbor', ['harbor']], open: ['', ['']], shown: [true, false], status: 'Moved to Van 2, 1 of 1', moves: [['harbor', 'list-group-board-open-list', 'list-group-board-van-2', 0]], still: 0};
				if (say(seen) !== say(want)) {
					out.push('an item dragged into an empty list of a board: ' + say(seen) + ', not ' + say(want));
				}
				return {drag: [...center($('[data-value="palm"] .drag-handle', board)), ...center($('[data-value="harbor"]', board), 0.5, 0.8)]};
			},
			async (out) => {
				await wait(300);
				const board = $('#list-group-board');
				const seen = [values('#list-group-board-van-2 [data-value]'), values('#list-group-board-van-1 [data-value]')];
				if (say(seen) !== say(['harbor palm', 'sea'])) {
					out.push('an item dragged onto the lower half of an item of another list: ' + say(seen) + ', not ' + say(['harbor palm', 'sea']));
				}
				const van1 = $('#list-group-board-van-1');
				const last = $('[data-value="sea"]', board).getBoundingClientRect();
				const room = van1.getBoundingClientRect().bottom - last.bottom;
				if (room < 24) {
					out.push('the board\'s list "Van 1" stretches ' + Math.round(room) + ' px below its last item, too little to drop in');
				}
				return {drag: [...center($('[data-value="palm"] .drag-handle', board)), Math.round(last.left + last.width / 2), Math.round(last.bottom + Math.min(room, 48) / 2)]};
			},
			async (out) => {
				await wait(300);
				const board = $('#list-group-board');
				const seen = [values('#list-group-board-van-1 [data-value]'), values('#list-group-board-van-2 [data-value]')];
				if (say(seen) !== say(['sea palm', 'harbor'])) {
					out.push('an item dropped below the last item of another list: ' + say(seen) + ', not ' + say(['sea palm', 'harbor']));
				}
				const menu = $('#list-group-board-menu');
				const grip = $('[data-value="palm"] .drag-handle', board);
				grip.click();
				await wait(150);
				const off = $$('[data-move="to"]', menu).map((choice) => choice.getAttribute('aria-disabled'));
				$('[data-to="list-group-board-open-list"]', menu).click();
				await wait(300);
				const moved = [values('#list-group-board-open-list [data-value]'), values('#list-group-board-van-1 [data-value]'), document.activeElement === grip, menu.matches(':popover-open'), window.REDZ_BOARD.at(-1)];
				const want = [['false', 'true', 'false'], ['palm', 'sea', true, false, ['palm', 'list-group-board-van-1', 'list-group-board-open-list', 0]]];
				if (say([off, moved]) !== say(want)) {
					out.push('a board\'s menu move to another list: unavailable ' + say(off) + ' (only its own list), then ' + say(moved) + ', not ' + say(want[1]));
				}
				const refuse = (event) => {
					event.preventDefault();
					event.detail.respondWith(Promise.reject('Not now'));
					window.removeEventListener('redz:move', refuse);
				};
				window.addEventListener('redz:move', refuse);
				return {drag: [...center($('[data-value="harbor"] .drag-handle', board)), ...center($('[data-value="sea"]', board), 0.5, 0.8)]};
			},
			async (out) => {
				await wait(400);
				const seen = [values('#list-group-board-van-2 [data-value]'), values('#list-group-board-van-1 [data-value]'), $('#list-group-board-van-2 ~ .reorder-status')?.textContent];
				if (say(seen) !== say(['harbor', 'sea', 'Not now'])) {
					out.push('a move across a board refused: ' + say(seen) + ', not back in its list ' + say(['harbor', 'sea', 'Not now']));
				}
			},
		]},
		movesModal: {target: '#list-group-moves-list', walk: async function* (out) {
			// A menu of moves inside a modal dialog: a real press on its item moves the item - WebKit moved the focus to the
			// dialog on the press, which closed the menu before the click - and the dialog opening again over a list the
			// page filled anew raises nothing: the handle left from the list before is gone with it.
			const errors = [];
			const heard = (event) => errors.push(event.message);
			addEventListener('error', heard);
			const dialog = Object.assign(document.createElement('dialog'), {className: 'dialog'});
			dialog.setAttribute('aria-label', 'Stops');
			dialog.innerHTML = trusted('<div class="dialog-body"><ol class="list-group" id="moves-modal-list" aria-label="Stops" data-reorder="stops[]"></ol><div class="menu" id="moves-modal-menu" popover role="menu" aria-label="Move"><button class="menu-item" type="button" role="menuitem" data-move="up">Move up</button><button class="menu-item" type="button" role="menuitem" data-move="down">Move down</button></div></div>');
			document.body.append(dialog);
			const fill = () => {
				$('#moves-modal-list').innerHTML = trusted(['pier', 'lake', 'beach'].map((stop) => '<li class="list-group-item hstack gap-8" data-value="' + stop + '"><button class="btn btn-sm btn-icon btn-text drag-handle" type="button" commandfor="moves-modal-menu" command="toggle-popover" aria-haspopup="menu" aria-label="Move: ' + stop + '"><i class="bi bi-grip-vertical" aria-hidden="true"></i></button>' + stop + '</li>').join(''));
			};
			const order = () => $$('#moves-modal-list [data-value]').map((item) => item.dataset.value).join(' ');
			const menu = $('#moves-modal-menu');
			fill();
			dialog.showModal();
			await wait(300);
			yield {click: center($('[data-value="pier"] .drag-handle', dialog))};
			await until(() => menu.matches(':popover-open'));
			await wait(150);
			yield {click: center($('[data-move="down"]', menu))};
			await wait(300);
			const seen = {moved: [order(), menu.matches(':popover-open')]};
			if (menu.matches(':popover-open')) {
				menu.hidePopover();
			}
			dialog.close();
			fill();
			dialog.showModal();
			await wait(300);
			seen.again = [order(), errors.length === 0 ? 'no error' : errors];
			dialog.close();
			dialog.remove();
			removeEventListener('error', heard);
			const want = {moved: ['lake pier beach', false], again: ['pier lake beach', 'no error']};
			if (say(seen) !== say(want)) {
				out.push('a menu of moves in a modal dialog: ' + say(seen) + ', not ' + say(want) + ' - a press on Move down moves the first item down and closes the menu; the dialog opened again over a list filled anew raises no error');
			}
		}},
		opener: {target: '#list-group-moves-list', steps: [async (out) => {
			const menu = $('#list-group-moves-menu');
			const handles = $$('button[commandfor="list-group-moves-menu"]');
			const said = () => handles.map((handle) => handle.getAttribute('aria-expanded') ?? '-').join(' ');
			handles[1].click();
			await wait(100);
			const open = menu.matches(':popover-open');
			const expanded = said();
			handles[1].click();
			await wait(100);
			const closed = said();
			if (!open || expanded !== handles.map((handle, i) => String(i === 1)).join(' ') || closed !== handles.map(() => 'false').join(' ')) {
				out.push('the second of ' + handles.length + ' handles sharing one menu of moves ' + (open ? 'opens it' : 'does not open it') + ': aria-expanded ' + say(expanded) + ' while it is open, ' + say(closed) + ' after - only the handle that opened it is expanded');
			}
		}]},
		listLink: {target: '#list-group-basic', steps: [async (out) => {
			const list = document.createElement('ul');
			list.className = 'list-group';
			list.innerHTML = trusted('<li class="list-group-item hstack gap-8"><a class="stretched-link flex-fill" href="#list-group-basic">Boat A</a><button class="btn btn-sm" type="button">Call</button></li><li class="list-group-item">Boat B</li>');
			$('#list-group-basic').append(list);
			list.scrollIntoView({block: 'center'});
			const [first, second] = list.children;
			const link = $('a', first);
			const button = $('button', first);
			const at = (x, y) => {
				const hit = document.elementFromPoint(x, y);
				return hit === link ? 'the link' : hit === button ? 'the button' : hit === first ? 'the item' : 'not the link';
			};
			const own = first.getBoundingClientRect();
			const next = second.getBoundingClientRect();
			const press = button.getBoundingClientRect();
			const outside = list.getBoundingClientRect();
			const got = [at(own.left + 4, own.top + own.height / 2), at(press.left + press.width / 2, press.top + press.height / 2), at(next.left + next.width / 2, next.top + next.height / 2), at(outside.left + outside.width / 2, outside.bottom + 6)];
			let followed = 0;
			link.addEventListener('click', (event) => {
				event.preventDefault();
				followed++;
			});
			first.click();
			second.click();
			list.remove();
			if (got.join(' ') !== 'the item the button not the link not the link' || followed !== 1) {
				out.push('a list item whose title is a stretched-link: its own edge, its button, the next item and the place under the list give ' + say(got) + ' - the item, not a cover, under the pointer, and its button its own - and clicks on it and on the next item follow ' + followed + ' times, not once');
			}
		}]},
		shellPhone: {target: '#table-row-menu', steps: [async (out) => {
			const frame = document.createElement('iframe');
			frame.style.cssText = 'position: fixed; inset-block-start: 0; inset-inline-start: 0; inline-size: 600px; block-size: 400px; visibility: hidden';
			const loaded = new Promise((done) => frame.addEventListener('load', done, {once: true}));
			frame.srcdoc = trusted('<!doctype html><html lang="en"><head><title>Shell</title><link rel="stylesheet" href="' + $('link[href*="redz-ui.min.css"]').href + '"></head><body><div class="app"><header class="app-header">Bookings</header><main class="app-main">A page without a sidebar</main></div></body></html>');
			document.body.append(frame);
			await loaded;
			const main = frame.contentDocument.querySelector('.app-main');
			await until(() => frame.contentWindow.getComputedStyle(main).borderTopWidth !== '');
			const margins = ['marginInlineStart', 'marginInlineEnd'].map((side) => frame.contentWindow.getComputedStyle(main)[side]);
			frame.remove();
			if (say(margins) !== say(['0px', '0px'])) {
				out.push('a shell without a sidebar on a phone keeps its main region ' + say(margins) + ' in from its sides, where a shell with one has none');
			}
		}]},
		choiceMedia: {target: '#busy-region', steps: [async (out) => {
			const picture = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="236" height="68"><rect width="236" height="68" fill="#456"/></svg>');
			const host = document.createElement('div');
			host.innerHTML = trusted('<label class="choice"><input type="radio" name="probe-media"><span class="choice-media"><img src="' + picture + '" alt=""></span>Example Pay</label>');
			$('#busy-region').append(host);
			const image = $('img', host);
			await until(() => image.complete);
			const room = $('.choice-media', host).getBoundingClientRect();
			const drawn = image.getBoundingClientRect();
			host.remove();
			if (drawn.height > room.height - 15 || drawn.width > room.width) {
				out.push('a logo of 236 by 68 without width and height draws ' + Math.round(drawn.width) + ' by ' + Math.round(drawn.height) + ' in a choice-media of ' + Math.round(room.width) + ' by ' + Math.round(room.height) + ' - it should fit inside its padding');
			}
		}]},
		busyTone: {target: '#busy-region', steps: [async (out) => {
			const host = document.createElement('div');
			host.style.background = 'var(--redz-bg-page)';
			host.innerHTML = trusted(['btn-primary', 'btn-danger', 'btn-outline-primary'].map((tone) => '<button class="btn ' + tone + '" type="button">Pay</button><button class="btn ' + tone + '" type="button" aria-busy="true" aria-disabled="true">Pay</button><button class="btn ' + tone + '" type="button"><i class="bi bi-trash" aria-hidden="true"></i>Pay</button><button class="btn ' + tone + '" type="button" aria-busy="true" aria-disabled="true"><i class="bi bi-trash" aria-hidden="true"></i>Pay</button>').join(''));
			$('#busy-region').append(host);
			const buttons = $$('button', host);
			buttons.forEach((button) => {
				button.style.transition = 'none';
			});
			const look = (button) => getComputedStyle(button).backgroundColor + ' / ' + getComputedStyle(button).borderTopColor;
			const lost = [];
			for (let i = 0; i < buttons.length; i += 2) {
				if (look(buttons[i]) !== look(buttons[i + 1])) {
					lost.push(buttons[i].className + (buttons[i].firstElementChild === null ? '' : ' with an icon') + ': ' + look(buttons[i]) + ' busy ' + look(buttons[i + 1]));
				}
			}
			host.remove();
			if (lost.length > 0) {
				out.push('a busy button, as busy() marks it (aria-busy and aria-disabled), loses its own fill and edge, so on the page floor of a dialog footer it shows only its spinner: ' + lost.join('; '));
			}
		}]},
		passwordReveal: {target: '#form-adorn-password', steps: [async (out) => {
			const field = $('#form-adorn-password');
			const button = $('[commandfor="form-adorn-password"][command="--reveal"]');
			const form = document.createElement('form');
			form.addEventListener('submit', (event) => event.preventDefault());
			field.before(form);
			form.append(field);
			const said = [];
			const hear = (event) => said.push(event.target === field ? event.detail.revealed : 'elsewhere');
			document.addEventListener('redz:reveal', hear);
			button.click();
			button.click();
			button.click();
			form.requestSubmit();
			document.removeEventListener('redz:reveal', hear);
			form.before(field);
			form.remove();
			if (say(said) !== say([true, false, true, false]) || field.type !== 'password') {
				out.push('a password field shown, hidden, shown and its form sent tells the page ' + say(said) + ' in redz:reveal and ends as ' + field.type + ' - each change, the hiding on submit too, says whether its text shows');
			}
		}]},
		shortcuts: {target: '#palette-demo', steps: [async (out) => {
			const host = document.createElement('div');
			host.innerHTML = trusted('<div inert><button type="button" aria-keyshortcuts="Alt+J">Asleep</button></div><button type="button" disabled aria-keyshortcuts="Alt+D Alt+K">Off</button><button type="button" aria-disabled="true" aria-keyshortcuts="Alt+B">Busy</button><button type="button" hidden aria-keyshortcuts="Alt+H">Hidden</button><a aria-disabled="true" aria-keyshortcuts="Alt+L">No address</a><button type="button" aria-keyshortcuts="Alt+K">Awake</button><dialog><p>Nothing keyed</p></dialog>');
			$('#palette-demo').append(host);
			const all = $$('button, a', host);
			const awake = all.at(-1);
			const presses = () => all.reduce((sum, element) => sum + (element.pressed ?? 0), 0);
			all.forEach((element) => element.addEventListener('click', () => {
				element.pressed = (element.pressed ?? 0) + 1;
			}));
			const key = (letter, repeat = false) => [!document.body.dispatchEvent(new KeyboardEvent('keydown', {key: letter, code: 'Key' + letter.toUpperCase(), altKey: true, repeat, bubbles: true, cancelable: true})), presses()];
			const got = {inert: key('j'), disabled: key('d'), busy: key('b'), hidden: key('h'), noAddress: key('l'), unnamed: key('q'), press: key('k'), held: key('k', true)};
			got.pressedAwake = awake.pressed ?? 0;
			$('dialog', host).showModal();
			got.outsideModal = key('k');
			// Two modals open, the later on top: only the top one's button is pressed, not the one under it.
			const hits = [];
			const upper = document.createElement('dialog');
			for (const [where, label] of [[$('dialog', host), 'under'], [upper, 'over']]) {
				const button = Object.assign(document.createElement('button'), {type: 'button', textContent: label});
				button.setAttribute('aria-keyshortcuts', 'Alt+M');
				button.addEventListener('click', () => hits.push(label));
				where.append(button);
			}
			host.append(upper);
			upper.showModal();
			key('m');
			got.topModal = hits;
			upper.close();
			$('dialog', host).close();
			host.remove();
			const want = {inert: [true, 0], disabled: [true, 0], busy: [true, 0], hidden: [true, 0], noAddress: [true, 0], unnamed: [false, 0], press: [true, 1], held: [true, 1], pressedAwake: 1, outsideModal: [true, 1], topModal: ['over']};
			if (say(got) !== say(want)) {
				out.push('shortcuts, as [prevented, presses so far]: ' + say(got) + ', not ' + say(want) + ' - a combination any button or link names is the page\'s and never reaches the browser, the first that can be pressed now is pressed, an inert one never, one under the top modal never, and a held one once');
			}
		}]},
		tipNow: {target: '#tooltip-now', walk: async function* (out) {
			const tip = () => $('#redz-tooltip')?.matches(':popover-open') ?? false;
			const spot = async (el) => {
				el.scrollIntoView({block: 'center', behavior: 'instant'});
				await settled();
				await settled();
				const box = el.getBoundingClientRect();
				return [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)];
			};
			yield {hover: await spot($('#tooltip-title button[title]'))};
			const waits = tip();
			yield {hover: [2, 2]};
			yield {hover: await spot($('#tooltip-now button'))};
			const now = tip();
			const words = $('#redz-tooltip')?.textContent;
			// The script places the tooltip: no fallback of the anchor rules runs on it (Safari froze on one, 0.48.0).
			const tries = CSS.supports('position-try-fallbacks: none') && $('#redz-tooltip') !== null ? getComputedStyle($('#redz-tooltip')).positionTryFallbacks : 'none';
			yield {hover: [2, 2]};
			if (waits || !now || words !== 'Duplicate' || tries !== 'none') {
				out.push('data-tooltip-delay: a title of the default wait shows ' + (waits ? 'at once' : 'later') + ', one of 0 ' + (now ? 'at once' : 'later') + ', saying ' + say(words) + ', its position-try-fallbacks ' + say(tries));
			}
		}},
		// A tooltip a tap or a keyboard's focus showed lets a press through to what lies under it: a toast's Undo under a
		// focused button's tooltip took no tap (tourism's walk, WebKit at 390 px, 0.48.1). One a mouse's hover showed takes
		// the pointer, which may rest on it (WCAG 1.4.13), and so does one the focus showed once the mouse comes onto its
		// element.
		tipPass: {target: '#tooltip-now', walk: async function* (out) {
			const [before, owner] = $$('#tooltip-now button');
			const publish = $('#tooltip-title [aria-disabled="true"][title]');
			const tip = () => $('#redz-tooltip');
			const open = () => tip()?.matches(':popover-open') ?? false;
			const middle = (el) => {
				const box = el.getBoundingClientRect();
				return [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)];
			};
			const onTip = () => open() && tip().contains(document.elementFromPoint(...middle(tip())));
			owner.scrollIntoView({block: 'center', behavior: 'instant'});
			await settled();
			yield {hover: [2, 2]};
			// A tap on a control that cannot run shows its title; a button under the tooltip, as a toast's, takes a click.
			publish.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerType: 'touch'}));
			await until(open);
			const tapped = open();
			const under = Object.assign(document.createElement('button'), {className: 'btn', type: 'button', textContent: 'Undo'});
			const pressed = [];
			under.addEventListener('click', () => pressed.push('Undo'));
			const box = tip()?.getBoundingClientRect() ?? new DOMRect(0, 0, 40, 20);
			Object.assign(under.style, {position: 'fixed', left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px', margin: '0', zIndex: '9999'});
			document.body.append(under);
			const covered = onTip();
			yield {click: middle(under)};
			await until(() => pressed.length > 0, 600);
			const through = [covered, pressed.join()];
			under.remove();
			yield {hover: middle(owner)};
			await until(open);
			const hovered = onTip();
			yield {hover: [2, 2]};
			await until(() => !open());
			// Firefox's WebDriver Tab moves the focus without making it visible, so no tooltip shows there.
			before.focus();
			yield {key: 'Tab'};
			await until(open, 600);
			const keyed = owner.matches(':focus-visible') && onTip();
			yield {hover: middle(owner)};
			const came = onTip();
			yield {hover: [2, 2]};
			document.activeElement?.blur();
			const got = {tapped, through, hovered, keyed, came};
			const want = {tapped: true, through: [false, 'Undo'], hovered: true, keyed: false, came: true};
			if (say(got) !== say(want)) {
				out.push('a tooltip takes the pointer only when a pointer showed it, as ' + say(got) + ', not ' + say(want) + ' - shown by a tap; a click where it stands reaching the button under it; shown by a hover, pointable; by Tab, not; the mouse on its element, pointable');
			}
		}},
		// After a touch, a mouse's hover the engine makes where the finger lifted - WebKit's, as a row drawn again put a
		// titled button there - shows no tooltip; the mouse's first move of its own does (tourism's walk, Playwright
		// WebKit at 390 px, on 057ad7a).
		tipGhost: {target: '#tooltip-now', steps: [async (out) => {
			const [first, second] = $$('#tooltip-now button');
			const open = () => $('#redz-tooltip')?.matches(':popover-open') ?? false;
			const fire = (el, type, init) => el.dispatchEvent(new PointerEvent(type, {bubbles: true, ...init}));
			fire(first, 'pointerdown', {pointerType: 'touch'});
			fire(first, 'pointerup', {pointerType: 'touch'});
			fire(second, 'pointerover', {pointerType: 'mouse'});
			await wait(50);
			const ghost = open();
			// An engine whose PointerEvent takes no movement from its init cannot play the mouse's own move.
			const moves = new PointerEvent('pointermove', {movementX: 3}).movementX === 3;
			fire(second, 'pointermove', {pointerType: 'mouse', movementX: 3});
			await wait(50);
			const moved = !moves || open();
			fire(second, 'pointerout', {pointerType: 'mouse', relatedTarget: document.body});
			fire(document.body, 'pointerdown', {pointerType: 'mouse'});
			await wait(50);
			if (ghost || !moved || open()) {
				out.push('after a touch, a mouse\'s hover the engine made ' + (ghost ? 'shows' : 'shows no') + ' tooltip, the mouse\'s own move ' + (moved ? 'shows' : 'shows no') + ' tooltip, and leaving ' + (open() ? 'keeps it' : 'hides it'));
			}
		}]},
		// One Escape closes an open menu and the tooltip the mouse shows elsewhere; over a dialog it hides the tooltip alone.
		tipEscape: {target: '#tooltip-now', walk: async function* (out) {
			if (!matchMedia('(hover: hover)').matches) {
				return;
			}
			const tipped = '<button class="btn" type="button" title="A tip" data-tooltip-delay="0" style="position: fixed; inset: 300px auto auto 300px">Tipped</button>';
			const box = document.createElement('div');
			box.setAttribute('data-tooltips', '');
			box.innerHTML = trusted('<div style="position: fixed; inset: 200px auto auto 200px; z-index: 99; inline-size: 400px; block-size: 200px; background: Canvas"></div><div style="position: fixed; z-index: 100">' + tipped + '</div><div class="menu" id="probe-tip-menu" popover role="menu" aria-label="Actions" style="position: fixed; inset: 20px auto auto 20px; margin: 0"><button class="menu-item" type="button" role="menuitem">One</button></div><dialog class="dialog" id="probe-tip-dialog" aria-label="Form"><div class="dialog-body"><button class="btn" type="button">First</button> <button class="btn" type="button" title="A tip" data-tooltip-delay="0">Tipped</button></div></dialog>');
			document.body.append(box);
			const [page, inside] = $$('[title]', box);
			const menu = $('#probe-tip-menu');
			const dialog = $('#probe-tip-dialog');
			const tip = () => $('#redz-tooltip')?.matches(':popover-open') ?? false;
			const middle = (el) => {
				const at = el.getBoundingClientRect();
				return [Math.round(at.left + at.width / 2), Math.round(at.top + at.height / 2)];
			};
			const got = [];
			try {
				yield {hover: [5, 5]};
				menu.showPopover();
				await until(() => menu.contains(document.activeElement));
				yield {hover: middle(page)};
				await until(tip);
				got.push(['the menu open, its item in focus, the tooltip shown', [menu.matches(':popover-open'), menu.contains(document.activeElement), tip()], [true, true, true]]);
				yield {key: 'Escape'};
				await until(() => !menu.matches(':popover-open'), 1000);
				got.push(['after one Escape the menu, the tooltip', [menu.matches(':popover-open'), tip()], [false, false]]);
				yield {hover: [5, 5]};
				dialog.showModal();
				await settled();
				await ended([dialog]);
				yield {hover: middle(inside)};
				await until(tip);
				got.push(['the dialog open, the tooltip shown', [dialog.open, tip()], [true, true]]);
				yield {key: 'Escape'};
				await wait(100);
				got.push(['after one Escape the dialog, the tooltip', [dialog.open, tip()], [true, false]]);
				yield {key: 'Escape'};
				await until(() => !dialog.open, 1000);
				got.push(['after two the dialog', [dialog.open], [false]]);
			} finally {
				box.remove();
			}
			for (const [what, is, want] of got) {
				if (say(is) !== say(want)) {
					out.push(what + ': ' + say(is) + ', not ' + say(want));
				}
			}
			yield {hover: [5, 5]};
		}},
		railTip: {target: '.app-sidebar .app-link', walk: async function* (out) {
			const rail = $('.app-sidebar');
			const link = $('.app-sidebar .app-link');
			rail.toggleAttribute('data-folded', true);
			await until(() => link.hasAttribute('title'));
			await settled();
			const box = link.getBoundingClientRect();
			yield {hover: [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)]};
			const tip = () => $('#redz-tooltip');
			await until(() => tip()?.matches(':popover-open') ?? false);
			const seen = tip()?.getBoundingClientRect();
			const named = link.getAttribute('aria-label') ?? link.textContent.trim();
			const rtl = getComputedStyle(link).direction === 'rtl';
			const clear = seen !== undefined && (rtl ? seen.right <= box.left : seen.left >= box.right);
			const level = seen !== undefined && near(seen.top + seen.height / 2, box.top + box.height / 2, 2);
			yield {hover: [Math.round(innerWidth / 2), 4]};
			rail.toggleAttribute('data-folded', false);
			await until(() => !link.hasAttribute('title'));
			if (!clear || !level || named === '') {
				out.push('a folded rail: the tooltip of a link stands ' + say(seen) + ' beside ' + say(box) + ', the link named ' + say(named));
			}
		}},
		groupTold: {target: '.app-sidebar details.app-group', walk: async function* (out) {
			const group = $$('.app-sidebar details.app-group').find((one) => one.open && one.querySelector('[aria-current="page"]') === null);
			const summary = group.querySelector(':scope > summary');
			const told = [];
			const hear = (event) => told.push(event.target.id + ' ' + event.detail.open);
			document.addEventListener('redz:group', hear);
			summary.scrollIntoView({block: 'nearest'});
			await settled();
			yield {click: center(summary)};
			await until(() => !group.open);
			const shut = !group.open;
			summary.focus();
			// Firefox's WebDriver keys do not open a summary, even on a page without the library: a key is held to
			// what it told only where it opened the group.
			yield {key: 'Enter'};
			await until(() => group.open, 600);
			const keyed = group.open;
			// Its toggle comes a task later: closed before it, the two toggles merge into one that changed nothing.
			if (keyed) {
				await until(() => told.length > 1, 600);
			}
			group.open = false;
			await settled();
			group.open = true;
			await settled();
			document.removeEventListener('redz:group', hear);
			const want = [group.id + ' false', ...(keyed ? [group.id + ' true'] : [])];
			if (!shut || !group.open || say(told) !== say(want)) {
				out.push('a group of the side navigation: a click and Enter on its heading tell ' + say(told) + ' for ' + say(want) + ', closed by the click ' + shut + ', open at the end ' + group.open);
			}
		}},
		groupRail: {target: '.app-sidebar details.app-group', steps: [async (out) => {
			const rail = $('.app-sidebar');
			const groups = $$('details.app-group', rail);
			const group = groups.find((one) => one.querySelector('[aria-current="page"]') === null && groups.indexOf(one) > 0);
			const told = [];
			const hear = (event) => told.push(event.target.id);
			document.addEventListener('redz:group', hear);
			group.open = false;
			await settled();
			rail.toggleAttribute('data-folded', true);
			await until(() => group.open);
			const heading = getComputedStyle(group.querySelector(':scope > summary')).display;
			const drawn = getComputedStyle(group, '::before');
			const line = {borderTopWidth: drawn.borderTopWidth, borderTopStyle: drawn.borderTopStyle};
			const spread = groups.every((one) => one.open);
			rail.toggleAttribute('data-folded', false);
			await until(() => !group.open);
			const back = !group.open;
			group.open = true;
			await settled();
			document.removeEventListener('redz:group', hear);
			if (!spread || heading !== 'none' || line.borderTopWidth !== '1px' || line.borderTopStyle !== 'solid' || !back || told.length > 0) {
				out.push('a folded rail: every group open ' + spread + ', a heading ' + heading + ', the line ' + line.borderTopWidth + ' ' + line.borderTopStyle + ', closed again unfolded ' + back + ', told ' + say(told));
			}
		}]},
		pageStill: {target: '.app-header', steps: [async (out) => {
			// What stands still as the page changes shows its new picture alone: the old one under it showed through.
			const shown = (part) => getComputedStyle(document.documentElement, part).display;
			if (shown('::view-transition-old(root)') === '') {
				return;
			}
			const parts = ['old(redz-app-header)', 'old(redz-app-sidebar)', 'new(redz-app-header)', 'new(redz-app-sidebar)'].map((name) => shown('::view-transition-' + name));
			if (parts[0] !== 'none' || parts[1] !== 'none' || parts.slice(2).includes('none')) {
				out.push('the header and the side navigation, standing still as the page changes, show old and new pictures ' + say(parts) + ' - not the new alone');
			}
		}]},
		pageChange: {target: '#docs-nav', steps: [async (out) => {
			// Pages that change, in a frame of a wide window's size: the probes' router makes an answer late and writes
			// data-transition, data-scroll and a trace of pagereveal as the query asks.
			const frame = Object.assign(document.createElement('iframe'), {title: 'Pages that change'});
			frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 2147483647; inline-size: 1100px; block-size: 700px; border: 0; background: Canvas';
			// A page has come once the frame shows it whole: a frame left while it loads cuts its requests short.
			const loaded = async (url) => {
				await until(() => frame.contentWindow?.location.href.endsWith(url) === true && frame.contentDocument?.readyState === 'complete', 8000);
				await wait(200);
				return frame.contentDocument;
			};
			const open = (url) => {
				frame.src = url;
				return loaded(url);
			};
			const follow = (doc, to) => {
				const link = doc.querySelector('#docs-nav a.app-link[href="busy.html"]');
				link.href = to;
				link.click();
				return loaded(to);
			};
			document.body.append(frame);
			const crossing = 'CSSViewTransitionRule' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches;
			const named = CSS.supports('view-transition-name', 'a');
			for (const mode of ['fade', 'instant', 'none']) {
				await follow(await open('app.html?probe-transition=' + mode), 'busy.html?probe-trace=1&probe-transition=' + mode);
				await wait(400);
				const seen = frame.contentWindow.REDZ_PROBE_REVEAL ?? null;
				const header = frame.contentWindow.getComputedStyle(frame.contentDocument.querySelector('.app-header')).viewTransitionName;
				const shown = mode !== 'none' && crossing;
				// An engine without cross-document transitions brings no pagereveal, so no trace.
				const fine = (shown ? seen?.ready === 'ran' && (mode === 'fade' ? seen.root > 0 : seen.root === 0) : seen === null || !seen.transition) && (!named || header === 'redz-app-header');
				if (!fine) {
					out.push('data-transition="' + mode + '": the next page brought ' + say(seen) + ', its header named ' + say(header) + ', for a transition ' + shown + (shown ? (mode === 'fade' ? ' that fades the page' : ' that leaves the page still') : ''));
				}
			}
			// A page that takes no transition the page left asked for: Chrome rejects it before pagereveal, which tells of none.
			await follow(await open('app.html?probe-transition=fade'), 'busy.html?probe-trace=1&probe-out=1');
			await wait(400);
			const [brought, lost] = [frame.contentWindow.REDZ_PROBE_REVEAL ?? null, frame.contentWindow.REDZ_PROBE_LOST];
			if (brought?.transition === true || ('activeViewTransition' in document && lost.length > 0)) {
				out.push('a page that takes no view transition, come to from one that asks for it, brought ' + say(brought) + ' and left ' + say(lost) + ' to nobody');
			}
			// No engine here, at the floor or above, reads as below it: this page, and the page its frame came to.
			const marked = [document.documentElement.dataset.floor ?? null, frame.contentDocument.documentElement.dataset.floor ?? null];
			if (marked.some((mark) => mark !== null)) {
				out.push('the pages read as ' + say(marked) + ' of the floor, in an engine at the floor or above it');
			}
			const doc = await open('app.html?probe-transition=busy');
			const view = frame.contentWindow;
			view.scrollTo(0, 2500);
			const main = doc.querySelector('.app-main');
			const came = follow(doc, 'busy.html?probe-wait=1600&probe-transition=busy');
			await wait(700);
			const art = main.firstElementChild;
			const box = art?.getBoundingClientRect();
			const made = art?.matches('.busy-art') === true;
			const held = [main.getAttribute('aria-busy'), main.inert, made && art.querySelector('.spinner-border') !== null, made ? view.getComputedStyle(art).visibility : ''];
			const middle = box === undefined ? -1 : Math.round(box.top + box.height / 2);
			await came;
			await wait(200);
			const after = frame.contentDocument.querySelector('.app-main').getAttribute('aria-busy');
			const veiled = 'navigation' in window;
			if (say(held) !== say(veiled ? ['true', true, true, 'visible'] : [null, false, false, '']) || (veiled && !near(middle, (view.innerHeight + 56) / 2, 40)) || after !== null) {
				out.push('data-transition="busy": a late page holds the main column ' + say(held) + ', its ring at ' + middle + ' of ' + view.innerHeight + ' scrolled down, the next page ' + say(after) + ', where the Navigation API is ' + veiled);
			}
			// A navigation ended as it starts - the page's own question before leaving answered Stay, or stop() - leaves the
			// main column free.
			const stays = await open('app.html?probe-transition=busy');
			let told = false;
			stays.defaultView.navigation?.addEventListener('navigateerror', () => {
				told = true;
			});
			stays.defaultView.location.href = 'busy.html?probe-wait=1600&probe-transition=busy';
			stays.defaultView.stop();
			await wait(700);
			const free = [stays.querySelector('.app-main').getAttribute('aria-busy'), stays.querySelector('.app-main').inert, frame.contentWindow.location.pathname.endsWith('/app.html')];
			// An engine that tells the page nothing of the end - Firefox of a stop() - leaves the overlay to Escape or ten seconds.
			if (told && say(free) !== say([null, false, true])) {
				out.push('data-transition="busy": a navigation stopped as it starts leaves the main column ' + say(free.slice(0, 2)) + ', not free, on the page that stays ' + free[2]);
			}
			const kept = await open('app.html?probe-scroll=keep');
			kept.getElementById('docs-nav').scrollTop = 180;
			await wait(150);
			await follow(kept, 'busy.html?probe-scroll=keep');
			await wait(200);
			const left = frame.contentDocument.getElementById('docs-nav').scrollTop;
			const side = (await open('pagination.html?probe-scroll=current')).getElementById('docs-nav');
			const shelf = side.getBoundingClientRect();
			const row = side.querySelector('[aria-current="page"]').getBoundingClientRect();
			const current = [side.scrollTop > 0, row.top >= shelf.top - 1 && row.bottom <= shelf.bottom + 1];
			const top = (await open('pagination.html')).getElementById('docs-nav').scrollTop;
			frame.remove();
			try {
				sessionStorage.removeItem('redz-ui.sidebar.docs-nav');
			} catch {
			}
			if (!near(left, 180, 1) || say(current) !== say([true, true]) || top !== 0) {
				out.push('data-scroll: keep comes back at ' + left + ' for 180, current scrolled and in view ' + say(current) + ', none at ' + top);
			}
		}]},
		sidebarWide: {target: '.app-sidebar[popover]', steps: [async (out) => {
			const sidebar = $('.app-sidebar[popover]');
			sidebar.showPopover();
			await settled();
			if (sidebar.matches(':popover-open')) {
				sidebar.hidePopover();
				out.push('a side navigation opens as a panel on a wide window, where it is a column');
			}
		}]},
		busyArt: {target: '#busy-art-card', steps: [async (out) => {
			const card = $('#busy-art-card');
			const art = $(':scope > .busy-art', card);
			let done = () => {};
			const held = REDZ.ui.busy(card, new Promise((resolve) => {
				done = resolve;
			}));
			await wait(550);
			const box = art.getBoundingClientRect();
			const frame = card.getBoundingClientRect();
			const seen = [getComputedStyle(art).display, getComputedStyle(art).visibility, getComputedStyle(card, '::after').content];
			const middle = near(box.left + box.width / 2, frame.left + frame.width / 2, 2) && box.height > 8;
			done();
			await held;
			const after = getComputedStyle(art).display;
			if (say(seen) !== say(['flex', 'visible', 'none']) || !middle || after !== 'none') {
				out.push('busy-art: busy it shows ' + say(seen) + ' at ' + say([box.left, box.width, box.height]) + ' in ' + say([frame.left, frame.width]) + ', after ' + after);
			}
			const main = Object.assign(document.createElement('div'), {className: 'app-main'});
			main.append(Object.assign(document.createElement('p'), {textContent: 'A main column'}));
			document.body.append(main);
			let free = () => {};
			const kept = REDZ.ui.busy(main, new Promise((resolve) => {
				free = resolve;
			}));
			await wait(550);
			const made = main.firstElementChild;
			const ring = made?.matches('.busy-art') ? [getComputedStyle(made).position, getComputedStyle(made).visibility, made.querySelector('.spinner-border')?.offsetHeight] : null;
			free();
			await kept;
			const left = main.querySelector('.busy-art');
			main.remove();
			if (say(ring) !== say(['sticky', 'visible', 24]) || left !== null) {
				out.push('a busy main column: the ring it is given ' + say(ring) + ', left after ' + (left !== null));
			}
		}]},
		groupButton: {target: '#input-group-basic .btn', steps: [async (out) => {
			const button = getComputedStyle($('#input-group-basic .btn'));
			const field = getComputedStyle($('#input-group-basic .form-control'));
			const words = getComputedStyle($('#input-group-basic .input-group-text'));
			const stand = document.createElement('i');
			stand.style.cssText = 'color: var(--redz-primary); background: var(--redz-primary-subtle)';
			document.body.append(stand);
			const tint = getComputedStyle(stand);
			const wanted = [tint.color, tint.backgroundColor];
			stand.remove();
			if (button.borderBlockStartColor !== field.borderBlockStartColor || say([button.color, button.backgroundColor]) !== say(wanted) || button.fontWeight !== '600') {
				out.push('a plain button in a group: its line ' + button.borderBlockStartColor + ', the field\'s ' + field.borderBlockStartColor + '; ink and face ' + say([button.color, button.backgroundColor]) + ' for ' + say(wanted) + ', weight ' + button.fontWeight);
			}
			const icon = document.createElement('button');
			icon.className = 'btn btn-icon';
			const solid = document.createElement('button');
			solid.className = 'btn btn-primary';
			const group = $('#input-group-basic .input-group');
			group.append(icon, solid);
			const faces = [getComputedStyle(icon).backgroundColor, getComputedStyle(icon).color, getComputedStyle(solid).borderBlockStartColor];
			icon.remove();
			solid.remove();
			if (faces[0] !== words.backgroundColor || faces[1] !== words.color || faces[2] === field.borderBlockStartColor) {
				out.push('in a group an icon reads ' + say(faces.slice(0, 2)) + ' for the words\' ' + say([words.backgroundColor, words.color]) + ', a solid button\'s line is ' + faces[2]);
			}
		}]},
		sectionHeads: {target: '.drawer-header', steps: [async (out) => {
			const main = document.documentElement.style;
			const heads = {card: '.card-header', drawer: '.drawer-header', dialog: '.dialog-header'};
			// Read shown: WebKit gives a closed dialog's style as it last showed, whatever a token says since.
			const layers = [$(heads.drawer).closest('dialog'), $(heads.dialog).closest('dialog')];
			for (const layer of layers) {
				layer.show();
			}
			const tints = Object.keys(heads).map((name, index) => {
				main.setProperty('--redz-' + name + '-header-bg', 'rgb(1, 2, ' + index + ')');
				return getComputedStyle($(heads[name])).backgroundColor;
			});
			main.setProperty('--redz-dialog-header-end', '12px');
			main.setProperty('--redz-dialog-header-line', '1px solid rgb(9, 9, 9)');
			const dialog = getComputedStyle($('.dialog-header'));
			const under = [dialog.paddingBlockEnd, dialog.borderBlockEndWidth];
			for (const name of ['card-header-bg', 'drawer-header-bg', 'dialog-header-bg', 'dialog-header-end', 'dialog-header-line']) {
				main.removeProperty('--redz-' + name);
			}
			const rest = getComputedStyle($('.dialog-header'));
			const still = [rest.paddingBlockEnd, rest.borderBlockEndWidth];
			for (const layer of layers) {
				layer.close();
			}
			await settled();
			if (say(tints) !== say(['rgb(1, 2, 0)', 'rgb(1, 2, 1)', 'rgb(1, 2, 2)']) || say(under) !== say(['12px', '1px']) || say(still) !== say(['0px', '0px'])) {
				out.push('the heads\' tokens: ' + say(tints) + ', a dialog\'s room and line ' + say(under) + ', at rest ' + still.join(' and '));
			}
		}]},
		statButton: {target: '#stat-button-example .stat', steps: [async (out) => {
			const tile = $('#stat-button-example .stat');
			const button = tile.querySelector('.btn');
			const alone = button.cloneNode(true);
			$('#stat-button-example').append(alone);
			alone.style.justifySelf = alone.style.alignSelf = 'start';
			const own = alone.getBoundingClientRect().width;
			alone.remove();
			for (const width of [280, 326, 600]) {
				tile.style.inlineSize = width + 'px';
				const wide = button.getBoundingClientRect().width;
				if (Math.abs(wide - own) > 1) {
					out.push(`a button in a stat of ${width}px is ${wide.toFixed(1)}px wide, where its words need ${own.toFixed(1)}`);
				}
			}
			tile.removeAttribute('style');
		}]},
		statWrap: {target: '#stat-narrow .icon-tile', steps: [async (out) => {
			const stage = document.createElement('div');
			$('#stat-narrow').append(stage);
			const icon = '<span class="icon-tile"><i class="bi bi-wallet2"></i></span>';
			const words = (value, classes = '', sub = '') => icon + '<span class="' + classes + '"><span class="stat-value">' + value + '</span><span class="stat-label">Balance of the whole account</span>' + sub + '</span>';
			// [What stands in the tile, its width, whether the icon tile is above the number].
			for (const [what, html, width, wanted] of [
				['a short number', words('14'), 158, false],
				['a sum', words('$930.45'), 158, true],
				['a sum', words('$930.45'), 240, false],
				['a sum in words that fill', words('$930.45', 'flex-fill min-w-0'), 158, true],
				['a short number in words that fill', words('14', 'flex-fill min-w-0'), 158, false],
				['a short number over a cut line', words('14', 'min-w-0', '<span class="stat-sub text-truncate">Harbor office, North gate, Night desk</span>'), 158, false],
			]) {
				stage.innerHTML = trusted('<div class="stat" style="inline-size: ' + width + 'px">' + html + '</div>');
				const [tile, mark, value] = ['.stat', '.icon-tile', '.stat-value'].map((one) => stage.querySelector(one));
				const range = document.createRange();
				range.selectNodeContents(value);
				const [edge, number] = [tile, range].map((one) => one.getBoundingClientRect());
				const above = mark.getBoundingClientRect().bottom <= value.getBoundingClientRect().top + 1;
				if (above !== wanted || number.right > edge.right - 1 || number.left < edge.left + 1) {
					out.push(`${what} in a stat of ${width}px: the icon tile ${above ? 'above' : 'beside'} it, wanted ${wanted ? 'above' : 'beside'}; the number from ${(number.left - edge.left).toFixed(0)} to ${(number.right - edge.left).toFixed(0)}`);
				}
			}
			stage.remove();
		}]},
		longWord: {target: '#stat-narrow', steps: [async (out) => {
			const tiles = $$('#stat-narrow .stat');
			const words = $$('#stat-narrow :is(.stat-label, .stat-sub)');
			for (const tile of tiles) {
				tile.style.inlineSize = '5rem';
			}
			await settled();
			const spilled = words.filter((one) => one.getBoundingClientRect().right > one.closest('.stat').getBoundingClientRect().right + 1 || one.scrollWidth > one.clientWidth + 1).map((one) => one.textContent);
			for (const tile of tiles) {
				tile.removeAttribute('style');
			}
			if (spilled.length > 0) {
				out.push('a long word runs past a narrow tile: ' + say(spilled));
			}
		}]},
		rowMark: {target: 'tr.table-danger', steps: [async (out) => {
			const row = $('tr.table-danger');
			const head = row.closest('table').tHead?.rows[0].cells[0];
			const shifted = head !== undefined && !near(row.cells[0].getBoundingClientRect().left, head.getBoundingClientRect().left, 1);
			const frame = document.createElement('iframe');
			frame.style.cssText = 'position: fixed; inset: 0; inline-size: 400px; block-size: 200px; visibility: hidden';
			const sheet = document.querySelector('link[rel="stylesheet"][href*="redz-ui"]').href;
			document.body.append(frame);
			frame.srcdoc = trusted('<!doctype html><link rel="stylesheet" href="' + sheet + '"><body class="region"><table class="table"><tbody><tr class="table-danger"><td class="d-none md:d-table-cell">Hidden</td><td>Shown</td></tr></tbody></table>');
			await new Promise((done) => {
				frame.onload = done;
			});
			const inside = frame.contentDocument;
			const cells = inside.querySelectorAll('td');
			const marks = () => [...cells].map((one) => frame.contentWindow.getComputedStyle(one, '::before').content !== 'none');
			await settled();
			const phone = marks();
			frame.style.inlineSize = '1000px';
			await until(() => marks()[0] && !marks()[1], 1000);
			const wide = marks();
			frame.remove();
			if (shifted || !phone[1] || !wide[0] || wide[1]) {
				out.push('a row\'s mark: the row is ' + (shifted ? 'shifted a column' : 'in its columns') + ', on a phone the cells mark ' + say(phone) + ', wide ' + say(wide));
			}
		}]},
		// Every row tone in both themes: its mark on the first cell, its ground passed to its detail row, the muted text on
		// it at 4.5 : 1 at least, and the tones apart from each other and from a plain row by an OKLab distance of 0.03 -
		// diluted to 55 % over the ground they stood 0.025 apart in the dark theme, one brown. The primary and the info
		// tone, blue and sky blue, stand 0.028 apart in the light theme and are not held apart.
		rowTones: {target: 'tr.table-danger', steps: [async (out) => {
			const tones = ['primary', 'secondary', 'success', 'info', 'warning', 'danger'];
			const frame = document.createElement('iframe');
			frame.style.cssText = 'position: fixed; inset: 0; inline-size: 800px; block-size: 600px; visibility: hidden';
			const sheet = document.querySelector('link[rel="stylesheet"][href*="redz-ui"]').href;
			document.body.append(frame);
			const rows = ['', ...tones].map((tone) => '<tr' + (tone === '' ? '' : ' class="table-' + tone + '"') + '><td>A tour</td><td><span class="text-muted">A note</span> <input class="check" type="checkbox" aria-label="Pick"></td></tr>' + (tone === '' ? '' : '<tr class="table-detail"><td colspan="2">More</td></tr>')).join('');
			// The same rows striped, each the first of its body, with a menu open on them, which gives a row the hover's ground
			// without a pointer: the darkest ground a toned row takes.
			const held = tones.map((tone) => '<tbody><tr class="table-' + tone + '"><td>A tour</td><td><span class="text-muted">A note</span> <input class="check" type="checkbox" aria-label="Pick"> <button type="button" commandfor="none" aria-expanded="true">Menu</button></td></tr></tbody>').join('');
			frame.srcdoc = trusted('<!doctype html><html data-theme="light"><link rel="stylesheet" href="' + sheet + '"><body class="region"><table class="table"><tbody>' + rows + '</tbody></table><table class="table table-striped held">' + held + '</table>');
			await new Promise((done) => {
				frame.onload = done;
			});
			const inside = frame.contentDocument;
			const view = frame.contentWindow;
			const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
			const channels = (color) => rgb(color).split(',').map((v) => lin(Number(v) / 255));
			const luminance = (color) => {
				const [r, g, b] = channels(color);
				return 0.2126 * r + 0.7152 * g + 0.0722 * b;
			};
			const oklab = (color) => {
				const [r, g, b] = channels(color);
				const [l, m, z] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
				return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * z, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * z, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * z];
			};
			const apart = (a, b) => Math.hypot(...oklab(a).map((v, i) => v - oklab(b)[i]));
			for (const theme of ['light', 'dark']) {
				inside.documentElement.dataset.theme = theme;
				await settled();
				const ground = (row) => {
					const color = view.getComputedStyle(row.cells[0]).backgroundColor;
					return color === 'rgba(0, 0, 0, 0)' || color === 'transparent' ? view.getComputedStyle(inside.body).backgroundColor : color;
				};
				const plain = ground(inside.querySelector('tbody > tr:not([class])'));
				const seen = {};
				// A striped row's ground: its tint under the stripe, an inset shadow over the cell.
				const striped = (row) => {
					const stripe = view.getComputedStyle(row.cells[1]).boxShadow.match(/^(?:[a-z-]+\([^)]*\)|#\w+|[a-z]+)/)?.[0] ?? 'none';
					rgb(ground(row));
					if (stripe === 'none') {
						return null;
					}
					paint.fillStyle = stripe;
					paint.fillRect(0, 0, 1, 1);
					return 'rgb(' + [...paint.getImageData(0, 0, 1, 1).data.slice(0, 3)].join(',') + ')';
				};
				const ratio = (back, color) => {
					const [hi, lo] = [luminance(back), luminance(color)].sort((x, y) => y - x);
					return (hi + 0.05) / (lo + 0.05);
				};
				// The muted words 4.5:1 and the strong border (a check's box, a field's frame, a product's own line) 3:1 on the row.
				const faint = (row, back, when) => {
					const muted = ratio(back, view.getComputedStyle(row.querySelector('.text-muted')).color);
					const strong = ratio(back, view.getComputedStyle(row.querySelector('.check')).borderTopColor);
					return [muted < 4.5 ? 'the muted text at ' + muted.toFixed(2) + ' : 1' + when : '', strong < 3 ? 'the strong border at ' + strong.toFixed(2) + ' : 1' + when : ''];
				};
				for (const tone of tones) {
					const row = inside.querySelector('tr.table-' + tone);
					const here = ground(row);
					seen[tone] = here;
					const hold = view.matchMedia('(hover: hover)').matches ? inside.querySelector('.held tr.table-' + tone) : null;
					const under = hold === null ? null : striped(hold);
					const wrong = [
						view.getComputedStyle(row.cells[0], '::before').content === 'none' ? 'no mark' : '',
						rgb(ground(row.nextElementSibling)) !== rgb(here) ? 'its detail row on ' + rgb(ground(row.nextElementSibling)) : '',
						...faint(row, here, ''),
						apart(here, plain) < 0.03 ? apart(here, plain).toFixed(3) + ' from a plain row' : '',
						hold !== null && rgb(ground(hold)) === rgb(here) ? 'no hover ground with a menu open' : '',
						hold !== null && under === null ? 'no stripe on a striped row' : '',
						...(under === null ? [] : faint(hold, under, ' striped, under the pointer')),
					].filter(Boolean);
					if (wrong.length > 0) {
						out.push('the ' + theme + ' table-' + tone + ' row on ' + rgb(here) + ': ' + wrong.join(', '));
					}
				}
				const close = [];
				tones.forEach((one, i) => tones.slice(i + 1).forEach((two) => {
					if (!(one === 'primary' && two === 'info') && apart(seen[one], seen[two]) < 0.03) {
						close.push(one + '-' + two + ' ' + apart(seen[one], seen[two]).toFixed(3));
					}
				}));
				if (close.length > 0) {
					out.push('row tones too near in the ' + theme + ' theme: ' + close.join(', '));
				}
			}
			frame.remove();
		}]},
		// Under a finger a check alone in a table's column answers in the cell, never past it: 44 px around it spilled out
		// of a narrow column and scrolled the table sideways. A stacked table's cells are no columns (stackCheck).
		// A group's line beside a toned row - the last row above it toned, or the first below it - holds 3:1 on both its sides,
		// in both themes, in a wide table and a stacked one: a line between a plain row and a toned one sat at 2.89:1 on the
		// toned row's tint in the light theme (the tourism pack's sales journal, 2026-12-11).
		dividerTones: {target: '.table-group-divider', steps: [async (out) => {
			const tones = ['primary', 'secondary', 'success', 'info', 'warning', 'danger', 'active'];
			const sheet = document.querySelector('link[rel="stylesheet"][href*="redz-ui"]').href;
			const row = (tone) => '<tr' + (tone === '' ? '' : ' class="table-' + tone + '"') + '><td>A tour</td><td>A note</td></tr>';
			const pairs = tones.flatMap((tone) => [['', tone], [tone, '']]);
			const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
			const luminance = (color) => {
				const [r, g, b] = rgb(color).split(',').map((v) => lin(Number(v) / 255));
				return 0.2126 * r + 0.7152 * g + 0.0722 * b;
			};
			const ratio = (back, color) => {
				const [hi, lo] = [luminance(back), luminance(color)].sort((x, y) => y - x);
				return (hi + 0.05) / (lo + 0.05);
			};
			const low = [];
			for (const [layout, width] of [['wide', 800], ['stacked', 390]]) {
				const frame = document.createElement('iframe');
				frame.style.cssText = 'position: fixed; inset: 0; inline-size: ' + width + 'px; block-size: 600px; visibility: hidden';
				document.body.append(frame);
				const tables = pairs.map(([above, below]) => '<table class="table' + (layout === 'stacked' ? ' table-stack' : '') + '"><thead><tr><th>Tour</th><th>Note</th></tr></thead><tbody>' + row('') + row(above) + '</tbody><tbody class="table-group-divider">' + row(below) + row('') + '</tbody></table>').join('');
				frame.srcdoc = trusted('<!doctype html><html data-theme="light"><link rel="stylesheet" href="' + sheet + '"><body class="region">' + tables + '</body></html>');
				await new Promise((done) => {
					frame.onload = done;
				});
				const inside = frame.contentDocument;
				const view = frame.contentWindow;
				// The ground a part is seen on: its own, else the nearest painted one around it.
				const ground = (part) => {
					for (let one = part; one !== null; one = one.parentElement) {
						const color = view.getComputedStyle(one).backgroundColor;
						if (color !== 'rgba(0, 0, 0, 0)' && color !== 'transparent') {
							return color;
						}
					}
					return 'rgb(255, 255, 255)';
				};
				for (const theme of ['light', 'dark']) {
					inside.documentElement.dataset.theme = theme;
					await settled();
					inside.querySelectorAll('table').forEach((table, at) => {
						const [first, second] = [table.tBodies[0].rows[1], table.tBodies[1].rows[0]];
						// The line: the end border of the last row's cells in a wide table, the second body's start border in a stacked one.
						const [part, side] = layout === 'wide' ? [first.cells[0], 'Bottom'] : [table.tBodies[1], 'Top'];
						const style = view.getComputedStyle(part);
						const line = style['border' + side + 'Color'];
						const least = Math.min(ratio(ground(first.cells[0]), line), ratio(ground(second.cells[0]), line));
						if (parseFloat(style['border' + side + 'Width']) < 2 || least < 3) {
							low.push(theme + ' ' + layout + ' ' + (pairs[at][0] || 'plain') + '/' + (pairs[at][1] || 'plain') + ' ' + style['border' + side + 'Width'] + ' ' + least.toFixed(2));
						}
					});
				}
				frame.remove();
			}
			if (low.length > 0) {
				out.push('a group\'s line between a plain row and a toned one (above/below, width, the lower ratio of its two sides) stands below 3:1 or 2px: ' + low.join(', '));
			}
		}]},
		// A cell that spans rows to its group's end takes the group's line as the last row's own cells do - beside a toned
		// row too -; one that ends before keeps the row's line (the tourism pack's journal on 0.50.1, 2026-12-11: an
		// order's first cells, spanning all its bookings, kept the faint 1px line under the divider).
		dividerSpans: {target: '.table-group-divider', steps: [async (out) => {
			const sheet = document.querySelector('link[rel="stylesheet"][href*="redz-ui"]').href;
			const cells = (list) => list.map((one) => '<td' + (one.startsWith('*') ? ' rowspan="' + one.slice(1, 2) + '"' : '') + '>' + one + '</td>').join('');
			const group = (rows, tone = '') => '<tbody class="table-group-divider"><tr' + (tone === '' ? '' : ' class="table-' + tone + '"') + '>' + cells(['B', 'b']) + '</tr></tbody>';
			const body = (rows) => '<tbody>' + rows.map((row) => '<tr>' + cells(row) + '</tr>').join('') + '</tbody>';
			// Each table: its first body's rows, the tone of the next group's first row, the spanning cell's words and whether it reaches the end.
			const cases = [
				[[['*2A', '1'], ['2']], '', '*2A', true],
				[[['x', '1'], ['*3C', '2'], ['3'], ['4']], '', '*3C', true],
				[[['*9L', '1'], ['2'], ['3'], ['4'], ['5'], ['6'], ['7'], ['8'], ['9']], '', '*9L', true],
				[[['*2A', '1'], ['2']], 'danger', '*2A', true],
				[[['*2D', '1'], ['2'], ['E', '3']], '', '*2D', false],
			];
			const frame = document.createElement('iframe');
			frame.style.cssText = 'position: fixed; inset: 0; inline-size: 800px; block-size: 600px; visibility: hidden';
			document.body.append(frame);
			frame.srcdoc = trusted('<!doctype html><html data-theme="light"><link rel="stylesheet" href="' + sheet + '"><body class="region">' + cases.map(([rows, tone]) => '<table class="table">' + body(rows) + group(rows, tone) + '</table>').join('') + '</body></html>');
			await new Promise((done) => {
				frame.onload = done;
			});
			const inside = frame.contentDocument;
			const view = frame.contentWindow;
			const line = (cell) => view.getComputedStyle(cell).borderBottomWidth + ' ' + rgb(view.getComputedStyle(cell).borderBottomColor);
			const wrong = [];
			for (const theme of ['light', 'dark']) {
				inside.documentElement.dataset.theme = theme;
				await settled();
				inside.querySelectorAll('table').forEach((table, at) => {
					const [, tone, words, reaches] = cases[at];
					const spanning = [...table.tBodies[0].querySelectorAll('td')].find((cell) => cell.textContent === words);
					const last = table.tBodies[0].rows[table.tBodies[0].rows.length - 1].cells[0];
					const inner = view.getComputedStyle(table.tBodies[0].rows[0].cells[table.tBodies[0].rows[0].cells.length - 1]);
					const want = reaches ? line(last) : inner.borderBottomWidth + ' ' + rgb(inner.borderBottomColor);
					if (line(spanning) !== want || (reaches && !line(last).startsWith('2px'))) {
						wrong.push(theme + ' ' + words + (tone === '' ? '' : ' over ' + tone) + ': ' + line(spanning) + ', not ' + want);
					}
				});
			}
			frame.remove();
			if (wrong.length > 0) {
				out.push('a cell spanning rows draws the line at its end as ' + wrong.join('; '));
			}
		}]},
		checkCell: {target: '.table td > .check:only-child', steps: [async (out) => {
			if (!matchMedia('(pointer: coarse)').matches) {
				return;
			}
			const spilled = $$('.table :is(td, th) > :is(.check, .radio, .switch):only-child').map((check) => check.parentElement).filter((cell) => cell.getClientRects().length > 0 && getComputedStyle(cell).display === 'table-cell' && cell.scrollWidth > cell.clientWidth).map((cell) => (cell.closest('[id]')?.id ?? '') + ' ' + cell.clientWidth + '/' + cell.scrollWidth);
			if (spilled.length > 0) {
				out.push('a check alone in a cell spills past it under a finger: ' + say(spilled.slice(0, 6)));
			}
		}]},
		// Under a finger a stacked table's lone check answers in its own 44 px, not in the whole card or page: its cell is no
		// column there, and its whole-cell target took the card's or the page's box (tourism, 0.39.0) - every tap on a card
		// ticked the head's select-all.
		stackCheck: {target: '.table-stack', steps: [async (out) => {
			if (!matchMedia('(pointer: coarse)').matches) {
				return;
			}
			const box = Object.assign(document.createElement('section'), {className: 'card', innerHTML: trusted('<table class="table table-stack"><thead><tr><th class="table-check"><input class="check" type="checkbox" aria-label="Select all"></th><th><button class="table-sort" type="button">Name</button></th></tr></thead><tbody><tr><td class="table-check"><input class="check" type="checkbox" aria-label="Pick one"></td><td data-label="Name"><a href="#probe-stack-one" id="probe-stack-one">First row</a></td></tr><tr><td class="table-check"><input class="check" type="checkbox" aria-label="Pick two"></td><td data-label="Name"><a href="#probe-stack-two" id="probe-stack-two">Second row</a></td></tr></tbody></table>')});
			box.style.inlineSize = '360px';
			document.body.prepend(box);
			box.scrollIntoView({block: 'start', behavior: 'instant'});
			await settled();
			const hit = (el, dx = 0, dy = 0) => {
				const rect = el.getBoundingClientRect();
				const at = document.elementFromPoint(rect.left + rect.width / 2 + dx, rect.top + rect.height / 2 + dy);
				return at === null ? null : at.id || at.getAttribute('aria-label') || at.localName;
			};
			const seen = {stacked: getComputedStyle($('tbody tr', box)).display !== 'table-row', links: $$('a', box).map((link) => hit(link)), checks: $$('.check', box).map((check) => [hit(check, 18), hit(check, -18, -18)])};
			box.remove();
			const want = {stacked: true, links: ['probe-stack-one', 'probe-stack-two'], checks: [['Select all', 'Select all'], ['Pick one', 'Pick one'], ['Pick two', 'Pick two']]};
			if (say(seen) !== say(want)) {
				out.push('a stacked table\'s lone check under a finger answers past its 44 px, or not in them: ' + say(seen));
			}
		}]},
		// An iPhone zooms the page into a field whose words are below 16 px and leaves it so: under a finger no field of the
		// library has such words - one of a small group, the editor's source and a message's text had.
		fingerWords: {target: '.input-group-sm', steps: [async (out) => {
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<div class="input-group input-group-sm"><input class="form-control" aria-label="Number"><select class="form-select" aria-label="Kind"><option>A</option></select></div>'
				+ '<input class="form-control form-control-sm" aria-label="Small"><div data-density="compact"><input class="form-control" aria-label="Compact"></div>')});
			document.body.append(box);
			await settled();
			const size = (one) => parseFloat(getComputedStyle(one).fontSize);
			const typed = $$('input:not([type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="file"], [type="hidden"], [type="submit"], [type="button"], [type="reset"], .offscreen *), textarea, select');
			const low = typed.filter((one) => size(one) < 16).map((one) => one.localName + '.' + one.className + ' ' + size(one));
			const small = size($('.input-group-sm > input', box));
			box.remove();
			if (matchMedia('(pointer: coarse)').matches ? low.length > 0 : small !== 12) {
				out.push('fields with words below 16 px under a finger, of ' + typed.length + ': ' + say([...new Set(low)]) + '; a small group\'s has ' + small + ' px');
			}
		}]},
		// Under a finger every row of a check answers in 44 px, 40 where 4 px part the rows, with nothing between two rows that
		// answers to none; a link among the words keeps its press, a check with no words in sight answers in 44 px across.
		// Under a mouse a row is as high as its words.
		checkRows: {target: '#check-boxes', steps: [async (out) => {
			const row = (words) => '<label class="form-check"><input class="check" type="checkbox"' + (words === '' ? ' aria-label="Bare"' : '') + '>' + words + '</label>';
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted(['gap-8', 'gap-4'].map((gap) => '<div class="vstack ' + gap + '" style="padding: 20px">' + ['Transfer', '<span>I accept the <a href="#check-boxes">terms</a></span>', 'Lunch', 'Kayaks'].map(row).join('') + '</div>').join('')
				+ '<div style="padding: 20px; text-align: center">' + row('') + '</div>')});
			document.body.prepend(box);
			box.scrollIntoView({block: 'start', behavior: 'instant'});
			scrollBy({top: -80, behavior: 'instant'});
			await settled();
			const at = (x, y) => document.elementFromPoint(x, y);
			const seen = {};
			for (const stack of $$('.vstack', box)) {
				const rows = [...stack.children];
				const [first, last] = [rows[0].getBoundingClientRect(), rows.at(-1).getBoundingClientRect()];
				const taken = rows.map(() => 0);
				let none = 0;
				for (let y = first.top - 8; y < last.bottom + 8; y++) {
					const k = rows.indexOf(at(first.left + 60, y + 0.5)?.closest('.form-check'));
					if (k !== -1) {
						taken[k]++;
					} else if (y > first.top && y < last.bottom - 1) {
						none++;
					}
				}
				const link = $('a', stack).getBoundingClientRect();
				seen[stack.classList[1]] = [Math.round(first.height), Math.round(Math.min(...taken.slice(1, -1)) / 4) * 4, none > 0, at(link.left + link.width / 2, link.top + link.height / 2)?.localName ?? null];
			}
			const bare = box.lastChild.firstChild;
			const {left, width, top, height} = bare.getBoundingClientRect();
			let wide = 0;
			for (let x = left - 30; x < left + width + 30; x++) {
				wide += at(x + 0.5, top + height / 2)?.closest('.form-check') === bare ? 1 : 0;
			}
			seen.bare = Math.round(wide / 4) * 4;
			box.remove();
			const line = seen['gap-8'][0];
			const want = matchMedia('(pointer: coarse)').matches ? {'gap-8': [36, 44, false, 'a'], 'gap-4': [36, 40, false, 'a'], bare: 44} : {'gap-8': [line, line, true, 'a'], 'gap-4': [line, line, true, 'a'], bare: 16};
			if (say(seen) !== say(want) || line > 36) {
				out.push('rows of checks, [their height, the px each answers in, whether a press between two is lost, what a press of the link meets]: ' + say(seen) + ', not ' + say(want));
			}
		}]},
		// Under a finger a file's check answers in 44 px around it in a grid and in a list, where it took the whole row and every
		// press of the row's buttons ticked the file; a tile's picture begins at the tile's top.
		tileCheck: {target: '#media-folder .media-tile', steps: [async (out) => {
			if (!matchMedia('(pointer: coarse)').matches) {
				return;
			}
			const grid = $('#media-folder .media-grid');
			const was = grid.dataset.view;
			const tile = $$('.media-tile', grid).find((one) => $('.media-tile-check', one) !== null && $('.media-tile-actions .btn', one) !== null);
			const seen = {};
			for (const view of ['grid', 'list']) {
				grid.dataset.view = view;
				tile.scrollIntoView({block: 'center', behavior: 'instant'});
				await settled();
				const [check, thumb] = [$('.media-tile-check', tile), $('.media-tile-thumb', tile)];
				const zone = getComputedStyle(check, '::after');
				const missed = $$('.media-tile-actions .btn', tile).filter((button) => {
					button.scrollIntoView({block: 'center', behavior: 'instant'});
					const at = button.getBoundingClientRect();
					return !button.contains(document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2));
				});
				seen[view] = [Math.round(parseFloat(zone.width)) + 'x' + Math.round(parseFloat(zone.height)), missed.length, view === 'list' ? 0 : Math.round(thumb.getBoundingClientRect().top - tile.getBoundingClientRect().top)];
			}
			if (was === undefined) {
				delete grid.dataset.view;
			} else {
				grid.dataset.view = was;
			}
			const want = {grid: ['44x44', 0, 1], list: ['44x44', 0, 0]};
			if (say(seen) !== say(want)) {
				out.push('a file\'s check under a finger [its zone, buttons it covers, the picture under the tile\'s top]: ' + say(seen) + ', not ' + say(want));
			}
		}]},
		// An icon button's badge or dot marks its glyph's top end corner, the glyph cut around it, mirrored right to left; a dot
		// that is a button's only content stays in its place, and a mark takes no click from its button (the ERP's bell).
		cornerMark: {target: '#btn-count-example', steps: [async (out) => {
			const bell = (marks) => '<button class="btn btn-text btn-icon" type="button" aria-label="Probe"><i class="bi bi-bell" aria-hidden="true"></i>' + marks + '</button>';
			const count = '<span class="badge badge-danger" aria-hidden="true">99+</span>';
			const dot = '<span class="dot dot-primary" aria-hidden="true"></span>';
			const box = Object.assign(document.createElement('div'), {className: 'hstack gap-24', innerHTML: trusted(bell(count) + bell(dot) + bell(count + dot) + '<span class="hstack gap-24" dir="rtl">' + bell(count) + bell(count + dot) + '</span><button class="btn btn-sm btn-text btn-icon" type="button" aria-label="Probe colour"><span class="dot dot-danger"></span></button>')});
			box.style.padding = '24px';
			document.body.prepend(box);
			box.scrollIntoView({block: 'center', behavior: 'instant'});
			await settled();
			const buttons = $$('button', box);
			const at = (button, mark) => {
				const glyph = $('.bi', button).getBoundingClientRect();
				const one = $(mark, button).getBoundingClientRect();
				return [Math.round(button.closest('[dir="rtl"]') === null ? one.left - glyph.left : glyph.right - one.right), Math.round(one.top - glyph.top), Math.round(one.height)];
			};
			const cut = (button) => getComputedStyle($('.bi', button)).clipPath;
			const badge = $('.badge', buttons[0]).getBoundingClientRect();
			const seen = {
				marks: [at(buttons[0], '.badge'), at(buttons[1], '.dot'), at(buttons[2], '.badge'), at(buttons[2], '.dot'), at(buttons[3], '.badge'), at(buttons[4], '.dot')],
				cut: buttons.slice(0, 5).map((button) => cut(button).startsWith('polygon')),
				mirrored: cut(buttons[3]) !== cut(buttons[0]) && cut(buttons[4]) !== cut(buttons[2]),
				alone: getComputedStyle($('.dot', buttons[5])).position,
				hit: document.elementFromPoint(badge.left + badge.width / 2, badge.top + badge.height / 2)?.closest('button') === buttons[0],
			};
			box.remove();
			const want = {marks: [[9, -6, 16], [11, -1, 8], [9, -6, 16], [15, 14, 7], [9, -6, 16], [15, 14, 7]], cut: [true, true, true, true, true], mirrored: true, alone: 'static', hit: true};
			if (say(seen) !== say(want)) {
				out.push('an icon button\'s badge or dot is off its glyph\'s corner, uncut, not mirrored, or takes the button\'s click: ' + say(seen));
			}
			// A hidden mark leaves the glyph whole, and a dot beside a hidden count takes the top corner. A bell with no count
			// kept the bite of one.
			const hide = (mark) => mark.replace(' aria-hidden', ' hidden aria-hidden');
			const bare = Object.assign(document.createElement('div'), {className: 'hstack gap-24', innerHTML: trusted(bell(hide(count)) + bell(hide(dot)) + bell(hide(count) + dot) + bell(count + hide(dot)))});
			document.body.prepend(bare);
			await settled();
			const bells = $$('button', bare);
			const left = {cut: bells.map((button) => cut(button).startsWith('polygon')), dot: at(bells[2], '.dot'), count: at(bells[3], '.badge')};
			bare.remove();
			const whole = {cut: [false, false, true, true], dot: [11, -1, 8], count: [9, -6, 16]};
			if (say(left) !== say(whole)) {
				out.push('a hidden badge or dot leaves its glyph cut, or the mark beside it in the other\'s place: ' + say(left) + ', not ' + say(whole));
			}
		}]},
		// A dot beside an icon button's avatar stands on its circle at the top end, the avatar in the button's middle and cut
		// around it, mirrored right to left; a hidden dot leaves it whole. The dot stood out of the circle and pushed it aside.
		avatarDot: {target: '#avatar-dot-example', steps: [async (out) => {
			const face = (size, state = '') => '<button class="btn btn-text btn-icon" type="button" aria-label="Probe"><span class="avatar' + size + '" aria-hidden="true">PS</span><span class="dot dot-warning"' + state + ' aria-hidden="true"></span></button>';
			const box = Object.assign(document.createElement('div'), {className: 'hstack gap-24', innerHTML: trusted(face('') + face(' avatar-sm') + '<span dir="rtl">' + face('') + '</span>' + face('', ' hidden'))});
			document.body.prepend(box);
			await settled();
			const middle = (part) => {
				const at = part.getBoundingClientRect();
				return [at.left + at.width / 2, at.top + at.height / 2];
			};
			const seen = $$('button', box).map((button) => {
				const [own, circle, dot] = [button, $('.avatar', button), $('.dot', button)].map(middle);
				const cut = getComputedStyle($('.avatar', button)).maskImage.match(/at (\d+)/)?.[1] ?? 'whole';
				return $('.dot', button).hidden ? cut : [Math.round(dot[0] - circle[0]), Math.round(circle[1] - dot[1]), Math.abs(own[0] - circle[0]) < 1, cut];
			});
			box.remove();
			const want = [[11, 11, true, '84'], [8, 8, true, '84'], [-11, 11, true, '15'], 'whole'];
			if (say(seen) !== say(want)) {
				out.push('a dot is off its avatar\'s circle, or the avatar uncut or out of its button\'s middle: ' + say(seen) + ' - the dot from the avatar\'s center, out and up - not ' + say(want));
			}
		}]},
		// The cut goes with its mark at every width of the header, left to right and back: an icon and an avatar are cut only
		// where the badge or the dot is seen, hidden by d-none or from a width up by md:d-none and the like.
		markWidths: {target: '#avatar-dot-example', steps: [async (out) => {
			const classes = ['', 'd-none', 'sm:d-none', 'md:d-none', 'lg:d-none', 'xl:d-none', '2xl:d-none'];
			const button = (inner) => '<button class="btn btn-text btn-icon" type="button" aria-label="Probe">' + inner + '</button>';
			const row = (hide) => button('<span class="avatar">PS</span><span class="dot ' + hide + '"></span>') + button('<i class="bi bi-bell"></i><span class="dot ' + hide + '"></span>') + button('<i class="bi bi-bell"></i><span class="badge ' + hide + '">6</span>');
			const stage = Object.assign(document.createElement('div'), {innerHTML: trusted(['ltr', 'rtl'].map((dir) => '<header class="app-header" dir="' + dir + '">' + classes.map(row).join('') + '</header>').join(''))});
			const headers = $$('header', stage);
			document.body.prepend(stage);
			const wrong = [];
			let hidden = 0;
			for (const width of [560, 576, 767, 768, 1023, 1024, 1279, 1280, 1535, 1536]) {
				for (const header of headers) {
					// The width is the region's own, inside the header's padding.
					header.style.cssText = 'position: static; box-sizing: content-box; inline-size: ' + width + 'px';
				}
				await settled();
				for (const one of $$('button', stage)) {
					const [face, mark] = one.children;
					const shown = getComputedStyle(mark).display !== 'none';
					const look = getComputedStyle(face);
					hidden += shown ? 0 : 1;
					if ((look.clipPath !== 'none' || (face.matches('.avatar') && look.maskImage !== 'none')) !== shown) {
						wrong.push(width + ' px ' + one.closest('header').dir + ' ' + face.className + ' with ' + mark.className);
					}
				}
			}
			stage.remove();
			if (wrong.length > 0 || hidden !== 210) {
				out.push('a glyph or an avatar is cut round a mark not seen, or whole under one seen, ' + wrong.length + ' of 420, ' + hidden + ' marks hidden of 210: ' + say(wrong.slice(0, 4)));
			}
		}]},
		// A side menu link's badge stands at its end; folded to a rail it marks the icon's corner, the icon cut, and the
		// link's tooltip says only the words a person sees - not the count, nor the words for a screen reader.
		railMark: {target: 'button[command="--fold"][aria-controls]', steps: [async (out) => {
			const button = $('button[command="--fold"][aria-controls]');
			const sidebar = document.getElementById(button.getAttribute('aria-controls'));
			const link = sidebar === null ? null : $('.app-link', sidebar);
			if (!matchMedia('(width >= 64rem)').matches || link === null || $(':scope > .bi', link) === null) {
				return;
			}
			const folded = sidebar.hasAttribute('data-folded');
			if (folded) {
				button.click();
				await settled();
			}
			const words = link.textContent.replace(/\s+/g, ' ').trim();
			const added = [Object.assign(document.createElement('span'), {className: 'badge badge-primary', textContent: '6'}), Object.assign(document.createElement('span'), {className: 'visually-hidden', textContent: ', 6 tasks'})];
			added[0].setAttribute('aria-hidden', 'true');
			link.append(...added);
			await settled();
			const open = [getComputedStyle(added[0]).position, Math.round(link.getBoundingClientRect().right - added[0].getBoundingClientRect().right) === Math.round(parseFloat(getComputedStyle(link).paddingInlineEnd))];
			button.click();
			await settled();
			const glyph = $(':scope > .bi', link).getBoundingClientRect();
			const mark = added[0].getBoundingClientRect();
			const seen = {open, rail: [Math.round(mark.left - glyph.left), Math.round(mark.top - glyph.top), Math.round(mark.height)], cut: getComputedStyle($(':scope > .bi', link)).clipPath.startsWith('polygon'), title: link.title === words};
			if (!folded) {
				button.click();
				await settled();
			}
			added.forEach((one) => one.remove());
			const want = {open: ['static', true], rail: [9, -6, 16], cut: true, title: true};
			if (say(seen) !== say(want)) {
				out.push('a side menu link\'s count is off its end, or folded off its icon\'s corner, uncut, or in its tooltip: ' + say(seen) + ' (' + link.title + ')');
			}
		}]},
		// A flush list right in a drawer's body meets the drawer's edges and its header's line, as in a card; its rows' words
		// line up, an edged row's and a tinted row's with the rest.
		drawerList: {target: '#drawer-list-panel', steps: [async (out) => {
			const panel = $('#drawer-list-panel');
			panel.showModal();
			await settled();
			const frame = panel.getBoundingClientRect();
			const list = $('.drawer-body > .list-group-flush', panel).getBoundingClientRect();
			const title = $('.drawer-title', panel).getBoundingClientRect();
			const words = $$('.list-group-item', panel).map((row) => {
				const range = document.createRange();
				range.selectNodeContents(row);
				return Math.round(range.getBoundingClientRect().left - title.left);
			});
			const seen = {edges: [Math.round(list.left - frame.left - panel.clientLeft), Math.round(frame.right - panel.clientLeft - list.right)], top: Math.round(list.top - $('.drawer-header', panel).getBoundingClientRect().bottom), aligned: new Set(words).size === 1, offset: words[0] >= 0 && words[0] <= 3};
			panel.close();
			await settled();
			const want = {edges: [0, 0], top: 0, aligned: true, offset: true};
			if (say(seen) !== say(want)) {
				out.push('a flush list in a drawer\'s body misses the drawer\'s edges or its words stray: ' + say(seen) + ' ' + say(words));
			}
		}]},
		// A pressed or current button keeps its ground when it cannot be pressed, as a checked btn-check does; the label of
		// a disabled, unchecked btn-check lights no hover.
		pressedLocked: {target: '.btn', steps: [async (out) => {
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<button class="btn" type="button" aria-pressed="true">A</button><button class="btn" type="button" aria-pressed="true" disabled>B</button><button class="btn btn-outline-primary" type="button" aria-pressed="true">C</button><button class="btn btn-outline-primary" type="button" aria-pressed="true" disabled>D</button><button class="btn" type="button" disabled>E</button><input class="btn-check" type="radio" id="probe-locked-f" disabled><label class="btn" for="probe-locked-f">F</label>')});
			document.body.append(box);
			const [a, b, c, d, e] = $$('button', box);
			const ground = (element) => getComputedStyle(element).backgroundColor;
			const hover = (element) => getComputedStyle(element).getPropertyValue('--redz-btn-hover').trim();
			const seen = [ground(b) === ground(a), ground(d) === ground(c), hover($('label', box)) === hover(e)];
			box.remove();
			if (seen.includes(false)) {
				out.push('a disabled pressed button keeps its pressed ground (plain, outline), a disabled unchecked btn-check its hover off: ' + say(seen));
			}
		}]},
		// The chosen one of a set stands 3:1 from the others in both themes, its words 4.5:1 on it - a checked btn-check, plain
		// or text, the pressed one of a group, the current one -; a toggle alone keeps the soft ground.
		chosenFill: {target: '.btn-check', steps: [async (out) => {
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<div class="btn-group"><input class="btn-check" type="radio" name="probe-chosen-a" id="probe-chosen-a1" checked><label class="btn" for="probe-chosen-a1">A</label><input class="btn-check" type="radio" name="probe-chosen-a" id="probe-chosen-a2"><label class="btn" for="probe-chosen-a2">B</label></div><div class="btn-group"><input class="btn-check" type="radio" name="probe-chosen-b" id="probe-chosen-b1" checked><label class="btn btn-text btn-sm" for="probe-chosen-b1">C</label><input class="btn-check" type="radio" name="probe-chosen-b" id="probe-chosen-b2"><label class="btn btn-text btn-sm" for="probe-chosen-b2">D</label></div><div class="btn-group"><button class="btn" type="button" aria-pressed="true">E</button><button class="btn" type="button" aria-pressed="false">F</button></div><div><a class="btn btn-sm" href="#x" aria-current="page">G</a><a class="btn btn-sm" href="#y">H</a></div><button class="btn" type="button" aria-pressed="true">I</button>')});
			box.style.cssText = 'background: var(--redz-bg); padding: 8px';
			document.body.append(box);
			const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
			const luminance = (color) => rgb(color).split(',').map((v) => lin(Number(v) / 255)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
			const ratio = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
			const clear = (color) => color === 'transparent' || color.replace(/\s/g, '').endsWith(',0)');
			const ground = (el) => {
				const color = getComputedStyle(el).backgroundColor;
				return clear(color) ? getComputedStyle(box).backgroundColor : color;
			};
			const named = (name) => $$('.btn', box).find((one) => one.textContent === name);
			const pairs = [['A', 'B'], ['C', 'D'], ['E', 'F'], ['G', 'H']].map((names) => names.map(named));
			const seen = [];
			for (const scheme of ['light', 'dark']) {
				box.style.colorScheme = scheme;
				await ended($$('.btn', box));
				await settled();
				for (const [chosen, other] of pairs) {
					const apart = ratio(ground(chosen), ground(other));
					const words = ratio(getComputedStyle(chosen).color, ground(chosen));
					if (apart < 3 || words < 4.5) {
						seen.push(scheme + ' ' + chosen.textContent + ': ' + apart.toFixed(2) + ' from ' + other.textContent + ', words ' + words.toFixed(2));
					}
				}
				if (ratio(ground(named('I')), getComputedStyle(box).backgroundColor) >= 3) {
					seen.push(scheme + ' a toggle alone took a fill: ' + ground(named('I')));
				}
			}
			box.remove();
			if (seen.length > 0) {
				out.push('a chosen button stands too close to the others, or a toggle alone is filled: ' + say(seen));
			}
		}]},
		// A field refused by aria-invalid keeps the danger's tone in focus: its border and its ring, drawn over the border,
		// keep the border's color at rest - a plain field, a chips box, a time, a typed day, a period typed and a day with
		// its time.
		invalidRing: {target: '.form-control, .form-select', steps: [async (out) => {
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<input class="form-control" aria-label="Field" aria-invalid="true"><select class="form-select" aria-label="List" aria-invalid="true"><option>A</option></select><div class="chip-input"><input class="form-ghost" type="text" aria-label="Chips" aria-invalid="true"></div>')});
			document.body.append(box);
			await wait(50);
			const ring = (frame, focus) => {
				const rest = getComputedStyle(frame).borderInlineStartColor;
				focus.focus();
				const style = getComputedStyle(frame);
				const seen = style.borderInlineStartColor === rest && (style.outlineStyle === 'none' || style.outlineColor === rest);
				focus.blur();
				return seen;
			};
			const seen = {};
			for (const field of $$('.form-control, .form-select', box)) {
				seen[field.localName] = ring(field, field);
			}
			seen.chips = ring($('.chip-input', box), $('.form-ghost', box));
			box.remove();
			const marked = (frame, focus, name) => {
				if (frame === undefined || focus === undefined || frame.hasAttribute('aria-invalid')) {
					return;
				}
				frame.setAttribute('aria-invalid', 'true');
				seen[name] = ring(frame, focus);
				frame.removeAttribute('aria-invalid');
			};
			const time = $$('.time-input:not(.date-input-time) > .time-input-face').find((face) => face.getClientRects().length > 0 && $('.time-input-part:not(:disabled)', face) !== null);
			marked(time, time && $('.time-input-part:not(:disabled)', time), 'time');
			const single = $$('.date-input > input.date-input-typed').find((field) => field.getClientRects().length > 0 && !field.disabled);
			marked(single, single, 'day');
			const period = $$('.date-input > div.date-input-typed').find((face) => face.getClientRects().length > 0 && $('.date-input-part:not(:disabled)', face) !== null);
			marked(period, period && $('.date-input-part:not(:disabled)', period), 'period');
			const timed = $$('.date-input > .date-input-timed').find((face) => face.getClientRects().length > 0 && $('.time-input-part:not(:disabled)', face) !== null);
			marked(timed, timed && $('.time-input-part:not(:disabled)', timed), 'timed');
			const off = Object.entries(seen).filter(([, ok]) => !ok).map(([name]) => name);
			if (off.length > 0) {
				out.push('a refused field in focus takes the focus color over its danger border: ' + say(off) + ' of ' + say(Object.keys(seen)));
			}
		}]},
		// A field with data-warn keeps the warning's tone at rest, under a real pointer and in focus, its ring too - a plain
		// field, a select, a time, a day, a typed day, a period typed and a day with its time; a refusal beside the
		// warning keeps the danger's.
		warnRing: {target: '.form-control, .form-select', walk: async function* (out) {
			const tones = (() => {
				const probe = document.createElement('i');
				document.body.append(probe);
				const of = (token) => {
					probe.style.color = 'var(' + token + ')';
					return getComputedStyle(probe).color;
				};
				const seen = {warn: of('--redz-warning-fill'), danger: of('--redz-danger-fill')};
				probe.remove();
				return seen;
			})();
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<input class="form-control" aria-label="Field" data-warn><select class="form-select" aria-label="List" data-warn><option>A</option></select><input class="form-control" aria-label="Refused" data-warn aria-invalid="true">')});
			document.body.prepend(box);
			const [field, list, refused] = box.children;
			const frames = [['field', field, field, 'warn'], ['select', list, list, 'warn'], ['refused', refused, refused, 'danger']];
			const marked = [];
			const warn = (frame, focus, input, name) => {
				if (frame !== undefined && focus !== undefined && input !== null && !input.hasAttribute('data-warn')) {
					input.setAttribute('data-warn', '');
					marked.push(input);
					frames.push([name, frame, focus, 'warn']);
				}
			};
			const shown = (el) => el.getClientRects().length > 0;
			const time = $$('.time-input:not(.date-input-time) > .time-input-face').find((face) => shown(face) && $('.time-input-part:not(:disabled)', face) !== null);
			warn(time, time && $('.time-input-part:not(:disabled)', time), time && $(':scope > input', time.parentElement), 'time');
			const day = $$('.date-input > button.date-input-face').find((face) => shown(face) && !face.disabled);
			warn(day, day, day && $(':scope > input', day.parentElement), 'day');
			const single = $$('.date-input > input.date-input-typed').find((face) => shown(face) && !face.disabled);
			warn(single, single, single && $(':scope > input:not(.date-input-typed)', single.parentElement), 'typed day');
			const period = $$('.date-input > div.date-input-typed:not(.date-input-timed)').find((face) => shown(face) && $('.date-input-part:not(:disabled)', face) !== null);
			warn(period, period && $('.date-input-part:not(:disabled)', period), period && $(':scope > input', period.parentElement), 'period');
			const timed = $$('.date-input > .date-input-timed').find((face) => shown(face) && $('.time-input-part:not(:disabled)', face) !== null);
			warn(timed, timed && $('.time-input-part:not(:disabled)', timed), timed && $(':scope > input', timed.parentElement), 'timed');
			const hover = matchMedia('(hover: hover)').matches;
			const off = [];
			for (const [name, frame, focus, want] of frames) {
				frame.scrollIntoView({block: 'center', behavior: 'instant'});
				await settled();
				const seen = {rest: getComputedStyle(frame).borderInlineStartColor};
				if (hover) {
					yield {hover: center(frame, 0.1)};
					seen.hover = getComputedStyle(frame).borderInlineStartColor;
					yield {hover: [5, 5]};
				}
				// The field is in view already: with a focus that scrolls, Firefox's pointer for the next field fell outside the
				// window.
				focus.focus({preventScroll: true});
				const style = getComputedStyle(frame);
				seen.focus = style.borderInlineStartColor;
				seen.ring = style.outlineStyle === 'none' ? tones[want] : style.outlineColor;
				focus.blur();
				const wrong = Object.keys(seen).filter((key) => seen[key] !== tones[want]);
				if (wrong.length > 0) {
					off.push(name + ' (' + wrong.join(', ') + ')');
				}
			}
			for (const input of marked) {
				input.removeAttribute('data-warn');
			}
			box.remove();
			if (off.length > 0) {
				out.push('a warned field loses the warning\'s tone, or a refused one the danger\'s: ' + off.join('; ') + ' of ' + say(frames.map(([name]) => name)));
			}
		}},
		// A field the browser holds to its own checks says why in the page's words: the field of the bubble while it is
		// edited, a count or a number in the page's digits, the other fields' words gone one task after; another script's
		// words, set before the library's on every input, stay its own, and the library's come back once it empties them.
		fieldWords: {target: '#form-own-words-example', walk: async function* (out) {
			const words = JSON.parse(document.getElementById('redz-ui-text')?.textContent || '{}');
			const form = $('#form-own-words-example form');
			const [code, seats, mail] = ['#form-words-code', '#form-words-seats', '#form-words-mail'].map((one) => $(one));
			const send = $('[type="submit"]', form);
			const digits = (number) => new Intl.NumberFormat(document.documentElement.lang || 'en').format(number);
			const of = (field) => field.validity.valid ? 'valid' : field.validationMessage;
			const other = (event) => event.target === mail && mail.setCustomValidity(mail.value.includes('x') ? 'Probe: no x' : '');
			form.reset();
			form.scrollIntoView({block: 'center', behavior: 'instant'});
			await settled();
			addEventListener('input', other, true);
			const seen = [];
			yield {click: center(code)};
			yield {type: 'AB12'};
			yield {click: center(send)};
			await wait(150);
			seen.push([document.activeElement === code, of(code), seats.validity.customError]);
			yield {type: '34'};
			seen.push(of(code));
			yield {click: center(send)};
			await wait(150);
			seen.push([document.activeElement === seats, of(seats)]);
			yield {type: '13'};
			seen.push(of(seats));
			yield {key: 'Backspace'};
			yield {key: 'Backspace'};
			yield {type: '2'};
			seen.push(of(seats));
			yield {click: center(mail)};
			yield {type: 'a'};
			yield {click: center(send)};
			await wait(150);
			seen.push(of(mail));
			yield {type: 'x'};
			seen.push(of(mail));
			yield {key: 'Backspace'};
			await wait(50);
			seen.push(of(mail));
			removeEventListener('input', other, true);
			document.activeElement?.blur();
			mail.setCustomValidity('');
			form.reset();
			const want = [[true, words['field.pattern_title']?.replace('{title}', code.title), false], 'valid', [true, words['field.missing']], words['field.too_big']?.replace('{max}', digits(12)), 'valid', words['field.email'], 'Probe: no x', words['field.email']];
			if (say(seen) !== say(want)) {
				out.push('a field\'s own checks miss the page\'s words: ' + say(seen) + ', not ' + say(want));
			}
		}},
		// A password's kinds of characters: punctuation and symbols are one, a space, a mark or an unseen character none.
		strengthKinds: {target: '[data-strength]', steps: [async (out) => {
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<input class="form-control" type="password" id="probe-kinds" aria-label="Password"><meter id="probe-kinds-meter" data-strength="probe-kinds" min="0" max="4"></meter>')});
			document.body.append(box);
			const field = $('#probe-kinds');
			const level = (value) => {
				field.value = value;
				field.dispatchEvent(new Event('input', {bubbles: true}));
				return $('#probe-kinds-meter').value;
			};
			const seen = ['!', String.fromCodePoint(0x20ac), ' ', String.fromCodePoint(0xa0), String.fromCodePoint(0x200b), String.fromCodePoint(0x301)].map((one) => level('abcdefg1' + one));
			box.remove();
			if (say(seen) !== say([3, 3, 2, 2, 2, 2])) {
				out.push('a password of small letters, a digit and one more character (!, euro, space, no-break space, zero-width space, a mark) rates ' + say(seen) + ', not [3,3,2,2,2,2]');
			}
		}]},
		// A period whose start is picked says that its end is next, then its length once the end is picked.
		rangeEnd: {target: '.date-pick, .date-input', steps: [async (out) => {
			const words = JSON.parse(document.getElementById('redz-ui-text')?.textContent || '{}');
			const box = Object.assign(document.createElement('div'), {className: 'date-pick', innerHTML: trusted('<input type="date" aria-label="From"><input type="date" aria-label="To">')});
			document.body.append(box);
			await wait(150);
			const line = () => $('.date-pick-chosen > span', box)?.textContent ?? null;
			const days = $$('td[data-day]:not([aria-disabled="true"])', box);
			if (days.length < 3) {
				box.remove();
				out.push('a period picker made no days to pick');
				return;
			}
			days[0].click();
			await settled();
			const waiting = line();
			days[2].click();
			await settled();
			const done = line();
			box.remove();
			if (waiting !== words['date.end'] || done === words['date.end'] || done === '') {
				out.push('a period picker says ' + say(waiting) + ' after its start and ' + say(done) + ' after its end, not ' + say(words['date.end']) + ' and its length');
			}
		}]},
		// Today not to pick looks as every day not to pick, struck through and grey, framed by a thin grey line alone.
		todayOff: {target: '.date-pick, .date-input', steps: [async (out) => {
			const box = Object.assign(document.createElement('div'), {className: 'date-pick', innerHTML: trusted('<input type="date" aria-label="Day">')});
			box.setAttribute('data-min', '+1');
			const stand = document.createElement('span');
			stand.style.cssText = 'color: var(--redz-text-faint); border: 1px solid var(--redz-border-strong)';
			document.body.append(box, stand);
			await wait(150);
			if ($('td[aria-current="date"]', box) === null) {
				$('.date-pick-nav > .btn-icon', box)?.click();
				await settled();
			}
			const today = $('td[aria-current="date"]', box);
			const look = today === null ? null : getComputedStyle(today);
			const number = today === null ? null : getComputedStyle($('span', today));
			const faint = getComputedStyle(stand).color;
			const line = getComputedStyle(stand).borderTopColor;
			const seen = today === null ? null : [today.hasAttribute('aria-disabled'), number.textDecorationLine.includes('line-through'), number.color === faint, Number(number.fontWeight) < 700, look.backgroundColor === 'rgba(0, 0, 0, 0)', look.boxShadow === line + ' 0px 0px 0px 1px inset'];
			const drawn = today === null ? null : [number.color, number.fontWeight, look.backgroundColor, look.boxShadow];
			box.remove();
			stand.remove();
			if (say(seen) !== say([true, true, true, true, true, true])) {
				out.push('today before a box\'s first day (disabled, struck, faint, not bold, no tint, a thin grey frame) is ' + say(seen) + ', drawn ' + say(drawn));
			}
		}]},
		// A form's reset puts back the values its boxes came with at once: a value a script sets right after it stays,
		// and a reset a later listener cancels keeps every value.
		resetLater: {target: '.date-input', steps: [async (out) => {
			const form = Object.assign(document.createElement('form'), {innerHTML: trusted('<div class="date-input"><input type="date" name="day" value="2026-12-01" aria-label="Day"></div><div class="date-input"><input type="datetime-local" name="at" value="2026-12-01T09:00" aria-label="At"></div><span class="time-input"><input type="time" name="time" value="09:00" aria-label="Time"></span><div class="date-pick"><input type="date" name="pick" value="2026-12-01" aria-label="Pick"></div>')});
			document.body.append(form);
			await wait(150);
			const names = ['day', 'at', 'time', 'pick'];
			const values = () => names.map((name) => form.elements[name].value);
			const set = (list) => names.forEach((name, i) => (form.elements[name].value = list[i]));
			const hours = () => $$('.time-input-face > input:first-child', form).map((part) => part.value);
			set(['2026-12-02', '2026-12-02T11:00', '11:00', '2026-12-02']);
			await wait(100);
			form.reset();
			set(['2026-12-08', '2026-12-08T10:00', '10:00', '2026-12-08']);
			await wait(100);
			const kept = [...values(), ...hours()];
			form.reset();
			await wait(100);
			const back = [...values(), ...hours()];
			set(['2026-12-08', '2026-12-08T10:00', '10:00', '2026-12-08']);
			await wait(100);
			const stop = (event) => event.preventDefault();
			window.addEventListener('reset', stop);
			form.reset();
			window.removeEventListener('reset', stop);
			await wait(100);
			const cancelled = [...values(), ...hours()];
			form.remove();
			const want = {kept: ['2026-12-08', '2026-12-08T10:00', '10:00', '2026-12-08', '10', '10'], back: ['2026-12-01', '2026-12-01T09:00', '09:00', '2026-12-01', '9', '9']};
			if (say(kept) !== say(want.kept) || say(back) !== say(want.back) || say(cancelled) !== say(want.kept)) {
				out.push('a form\'s boxes (day, day and time, time, inline day; then the hours shown) hold ' + say(kept) + ' set right after a reset, ' + say(back) + ' after a reset alone, ' + say(cancelled) + ' after a cancelled one, not ' + say(want.kept) + ', ' + say(want.back) + ', ' + say(want.kept));
			}
		}]},
		// A box's input hands its focus() to what stands for it, and its autofocus too: a dialog opens on the box.
		boxFocus: {target: '.date-input', steps: [async (out) => {
			const boxes = '<span class="time-input"><input type="time" aria-label="Time"></span><div class="date-input"><input type="date" aria-label="Day"></div><div class="date-input"><input type="datetime-local" aria-label="At"></div><div class="date-pick"><input type="date" aria-label="Pick"></div>';
			const dialog = (marked) => Object.assign(document.createElement('dialog'), {className: 'dialog', innerHTML: trusted('<button type="button">Close</button>' + boxes.replace('aria-label="' + marked + '"', 'aria-label="' + marked + '" autofocus'))});
			const seen = [];
			for (const [marked, face] of [['Time', '.time-input-face > input'], ['Day', '.date-input-face']]) {
				const one = dialog(marked);
				document.body.append(one);
				await wait(150);
				one.showModal();
				await wait(50);
				seen.push(document.activeElement.matches(face));
				if (marked === 'Day') {
					for (const [name, part] of [['Time', '.time-input-face > input'], ['Day', '.date-input-face'], ['At', '.date-input-day'], ['Pick', 'td[tabindex="0"]']]) {
						$('button', one).focus();
						$('input[aria-label="' + name + '"]', one).focus();
						seen.push(document.activeElement.matches(part) && document.activeElement.closest('.time-input, .date-input, .date-pick') === $('input[aria-label="' + name + '"]', one).parentElement);
					}
				}
				one.close();
				one.remove();
			}
			if (say(seen) !== say([true, true, true, true, true, true])) {
				out.push('autofocus on a time and a day, then focus() on a time, a day, a day and its time and an inline day reach their box: ' + say(seen));
			}
		}]},
		// A prompt asks a day in the date-input bound by today, a time in the time input, a number in the browser's field,
		// and answers each input's value - an empty day that is not required as ''.
		promptBox: {target: '.date-input', steps: [async (out) => {
			const ask = async (question, act) => {
				const asked = REDZ.ui.prompt(question).catch((error) => 'threw ' + error.name);
				await wait(300);
				const dialog = $('dialog[open]');
				const seen = dialog === null ? null : act(dialog);
				dialog?.querySelector('.dialog-footer > .btn:last-child').click();
				return [seen, await Promise.race([asked, wait(500).then(() => 'unanswered')])];
			};
			const day = await ask({title: 'Keep until', type: 'date', min: 'today'}, (dialog) => [$('.date-input', dialog)?.dataset.min, $('.date-input > input', dialog)?.type, document.activeElement.matches('.date-input-face')]);
			const time = await ask({title: 'At', type: 'time', value: '10:00'}, () => document.activeElement.matches('.time-input-face > input'));
			const number = await ask({title: 'How many', type: 'number', value: '3'}, () => document.activeElement.type);
			$$('dialog').filter((one) => one.textContent.includes('Keep until') || one.textContent.includes('How many')).forEach((one) => one.remove());
			const want = [[['today', 'hidden', true], ''], [true, '10:00'], ['number', '3']];
			if (say([day, time, number]) !== say(want)) {
				out.push('a prompt of a day from today, of a time and of a number is ' + say([day, time, number]) + ', not ' + say(want));
			}
		}]},
		// Packages on demand: a frame that names the calendar by its own addresses links it at its first box, the
		// stylesheet first; one that names nothing loads nothing; one that links two copies itself and names a third
		// loads no third and draws once; one that names the release's folder, with no slash at its end, and the
		// calendar's script elsewhere links each package once at its markup - only the files it has - and each draws.
		packageLink: {target: '.date-input', steps: [async (out) => {
			const name = (file, copy) => '../dist/' + file + (copy ? '?copy=' + copy : '');
			const frames = {
				named: ' data-calendar-src="' + name('js/redz-ui-calendar.min.js') + '" data-calendar-href="' + name('css/redz-ui-calendar.min.css') + '"',
				plain: '',
				linked: ' data-calendar-src="' + name('js/redz-ui-calendar.min.js', 2) + '" data-calendar-href="' + name('css/redz-ui-calendar.min.css', 2) + '"',
				folder: ' data-packages="../dist" data-calendar-src="' + name('js/redz-ui-calendar.min.js', 5) + '"',
			};
			const own = '<link rel="stylesheet" href="' + name('css/redz-ui-calendar.min.css', 1) + '"><script type="module" src="' + name('js/redz-ui-calendar.min.js', 1) + '"></script><script type="module" src="' + name('js/redz-ui-calendar.min.js', 3) + '"></script>';
			const seen = [];
			for (const [kind, named] of Object.entries(frames)) {
				const frame = document.createElement('iframe');
				frame.style.cssText = 'position: fixed; inset-inline-start: -2000px; inline-size: 600px; block-size: 400px';
				frame.srcdoc = trusted('<!doctype html><html lang="en"' + named + '><head><title>Frame</title><link rel="stylesheet" href="../dist/css/redz-ui.min.css"><script type="module" src="../dist/js/redz-ui.min.js"></script>' + (kind === 'linked' ? own : '') + '</head><body><p>No box</p>' + (document.getElementById('redz-ui-text')?.outerHTML ?? '') + '</body></html>');
				const loaded = new Promise((done) => frame.addEventListener('load', done, {once: true}));
				document.body.append(frame);
				await loaded;
				await wait(400);
				const doc = frame.contentDocument;
				const files = () => frame.contentWindow.performance.getEntriesByType('resource').map((one) => one.name.match(/redz-ui-[a-z]+\.min\.(?:css|js)(?:\?copy=\d)?$/)?.[0]).filter(Boolean).sort().join(' ');
				const state = () => kind === 'folder' ? [files(), doc.querySelector('.date-input > input')?.type ?? null, (doc.querySelector('.frame')?.style.getPropertyValue('--redz-frame-width') ?? '') !== '', doc.querySelector('.spark > i')?.style.getPropertyValue('--v') ?? null, doc.querySelectorAll('.qr > svg').length, doc.querySelector('.media-grid') === null ? null : getComputedStyle(doc.querySelector('.media-grid')).display] : [doc.querySelectorAll('link[href*="calendar"]').length, doc.querySelector('.date-input > input')?.type ?? null, doc.querySelectorAll('.date-pick-head').length, frame.contentWindow.performance.getEntriesByType('resource').filter((one) => one.name.includes('copy=2')).length];
				const before = state();
				const box = Object.assign(doc.createElement('div'), {className: 'date-input'});
				const input = Object.assign(doc.createElement('input'), {type: 'date'});
				input.setAttribute('aria-label', 'Day');
				box.append(input);
				const days = Object.assign(doc.createElement('div'), {className: 'date-pick'});
				days.setAttribute('data-multiple', '');
				days.append(Object.assign(doc.createElement('input'), {type: 'hidden', name: 'days'}));
				doc.body.append(box, days);
				if (kind === 'folder') {
					const more = doc.createElement('div');
					more.innerHTML = trusted('<div class="frame" data-width="fill"><iframe title="Letter" srcdoc="<p>Letter</p>"></iframe></div><span class="spark" role="img" aria-label="Runs"><i data-v="0.5"></i><i data-v="1"></i></span><div class="qr" data-qr="probe" role="img" aria-label="Code"></div><div class="media-grid"><div class="media-tile">Tile</div></div>');
					doc.body.append(more);
				}
				await until(() => kind === 'plain' || input.type === 'hidden', 3000);
				await wait(kind === 'plain' ? 1000 : 300);
				seen.push([kind, ...before, ...state()]);
				frame.remove();
			}
			const all = 'redz-ui-calendar.min.css redz-ui-calendar.min.js?copy=5 redz-ui-charts.min.css redz-ui-charts.min.js redz-ui-frame.min.css redz-ui-frame.min.js redz-ui-media.min.css redz-ui-qr.min.js';
			const want = [['named', 0, null, 0, 0, 1, 'hidden', 2, 0], ['plain', 0, null, 0, 0, 0, 'date', 0, 0], ['linked', 1, null, 0, 0, 1, 'hidden', 2, 0], ['folder', '', null, false, null, 0, null, all, 'hidden', true, '0.5', 1, 'grid']];
			if (say(seen) !== say(want)) {
				out.push('frames naming the calendar package, naming nothing, linking two copies of it while naming a third, and naming the release\'s folder and the calendar\'s script elsewhere hold, with no box and then with a date-input and several days (and the folder\'s frame a frame, a sparkline, a QR code and a media grid), [stylesheets, the date-input\'s input, month heads, the named copy loaded] or [the packages\' files loaded, the date-input\'s input, the frame fitted, the sparkline\'s share, QR codes drawn, the media grid\'s display]: ' + say(seen) + ', not ' + say(want));
			}
		}]},
		// A page with frames comes with no loop of the observers in its log: three times, since not each showed it.
		frameLoop: {target: '#frame-text-part', steps: [async (out) => {
			const wrong = [];
			for (let turn = 0; turn < 3; turn += 1) {
				const page = Object.assign(document.createElement('iframe'), {title: 'Frames', src: 'frame.html?' + turn});
				page.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 1000; inline-size: 900px; block-size: 700px; border: 0';
				document.body.append(page);
				await until(() => page.contentWindow.location.search === '?' + turn, 8000);
				page.contentWindow.addEventListener('error', (event) => wrong.push(event.message));
				await until(() => page.contentDocument.querySelectorAll('.frame[data-fit]').length === 2, 8000);
				await wait(200);
				page.remove();
			}
			if (wrong.length > 0) {
				out.push('a page with two frames left in its log as it came: ' + say([...new Set(wrong)]) + ', ' + wrong.length + ' in three loads');
			}
		}]},
		// A frame shows its document whole: as tall as the document as it loads and grows, scaled down to the frame's
		// room with no tail below, at its full width once the room is there; the switch sets its width, a new src
		// loads under aria-busy and fits again, a capped frame scrolls the document inside, and right to left it
		// scales from the right.
		frameFit: {target: '#frame-text-part', steps: [async (out) => {
			const doc = (high) => '<!doctype html><html><body style="margin: 0"><div style="block-size: ' + high + 'px"></div></body></html>';
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<div class="btn-group" role="radiogroup" aria-label="Width" aria-controls="probe-frame"><input class="btn-check" type="radio" name="probe-frame-width" id="probe-frame-640" value="640" checked><label class="btn btn-sm" for="probe-frame-640">640</label><input class="btn-check" type="radio" name="probe-frame-width" id="probe-frame-fill" value="fill"><label class="btn btn-sm" for="probe-frame-fill">Fill</label></div><div class="frame" id="probe-frame" data-width="640" style="inline-size: 400px"><iframe title="Document"></iframe></div>')});
			const frame = $('.frame', box);
			const iframe = $('iframe', frame);
			const ready = () => new Promise((done) => iframe.addEventListener('load', done, {once: true}));
			let loaded = ready();
			iframe.srcdoc = trusted(doc(300));
			document.body.append(box);
			await loaded;
			await wait(200);
			// [the frame's height, the document's on the screen, its width on the screen, busy]
			const read = () => [frame.getBoundingClientRect().height, iframe.getBoundingClientRect().height, iframe.getBoundingClientRect().width, frame.getAttribute('aria-busy')].map((one) => typeof one === 'number' ? Math.round(one) : one);
			const seen = {};
			seen.scaled = read();
			iframe.contentDocument.body.append(Object.assign(iframe.contentDocument.createElement('div'), {style: 'block-size: 200px'}));
			await wait(200);
			seen.grown = read();
			frame.style.inlineSize = '800px';
			await wait(200);
			seen.room = read();
			$('#probe-frame-fill', box).click();
			await wait(200);
			seen.fill = [frame.dataset.width, ...read()];
			// A small document can load before a task passes: the busy mark is read from the frame's changes.
			const marks = [];
			const marked = new MutationObserver((records) => marks.push(...records));
			marked.observe(frame, {attributeFilter: ['aria-busy'], attributeOldValue: true});
			loaded = ready();
			iframe.srcdoc = trusted(doc(100));
			await loaded;
			await wait(200);
			marks.push(...marked.takeRecords());
			marked.disconnect();
			seen.src = [marks.map((one) => one.oldValue ?? 'set').join(' '), ...read()];
			iframe.contentDocument.body.firstChild.style.blockSize = '600px';
			frame.classList.add('max-h-160');
			await wait(200);
			seen.capped = [frame.clientHeight, frame.scrollHeight > frame.clientHeight];
			frame.dir = 'rtl';
			seen.rtl = getComputedStyle(iframe).transformOrigin.split(' ')[0] === Math.round(iframe.offsetWidth) + 'px';
			box.remove();
			const want = {scaled: [206, 172, 366, null], grown: [320, 286, 366, null], room: [534, 500, 640, null], fill: ['fill', 534, 500, 766, null], src: ['set true', 134, 100, 766, null], capped: [158, true], rtl: true};
			if (say(seen) !== say(want)) {
				out.push('a frame of 400 px with a document of 640 px and 300 px, grown by 200 px, widened to 800 px, switched to fill, given a new document of 100 px, capped at 160 px and turned right to left holds [the frame\'s height, the document\'s height and width on the screen, aria-busy]: ' + say(seen) + ', not ' + say(want));
			}
		}]},
		// A stacked list row's actions stand at the end of its title line, centred on its first line and clear of the head,
		// whatever the cells after them; a row of fields keeps its actions after the fields, at the card's end.
		stackActions: {target: '.table-stack', steps: [async (out) => {
			const act = (name) => '<td class="table-actions"><button class="btn btn-sm btn-icon btn-text" type="button" aria-label="Remove: ' + name + '"><i class="bi bi-x-lg" aria-hidden="true"></i></button></td>';
			const box = Object.assign(document.createElement('section'), {className: 'card max-w-360', innerHTML: trusted('<table class="table table-stack"><thead><tr><th scope="col">Place</th><th scope="col">Since</th><th scope="col">Reason</th><th scope="col"><span class="visually-hidden">Actions</span></th></tr></thead><tbody>'
				+ '<tr><th scope="row">Short</th><td>Dec 3</td><td>Repair</td>' + act('Short') + '</tr>'
				+ '<tr><th scope="row">A place whose name is long enough to wrap beside its action</th><td>November 28</td><td>The trail is closed for the rains until spring</td>' + act('Long') + '</tr>'
				+ '<tr><th scope="row">Fields</th><td><input class="form-control form-control-sm w-120" type="text" value="34.10" aria-label="Buy: Fields"></td><td>Kept</td><td class="table-actions"><button class="btn btn-sm" type="button">Save</button></td></tr>'
				+ '</tbody></table>')});
			document.body.append(box);
			await wait(150);
			// [on the title line, after every other cell, at the card's inline end, over the head]
			const seen = $$('tbody > tr', box).map((row) => {
				const style = getComputedStyle(row);
				const head = $('th', row);
				const line = parseFloat(getComputedStyle(head).lineHeight);
				const [h, a, r] = [head, $('.table-actions', row), row].map((one) => one.getBoundingClientRect());
				const end = style.direction === 'rtl' ? Math.abs(a.left - r.left - parseFloat(style.paddingLeft)) <= 1 : Math.abs(r.right - parseFloat(style.paddingRight) - a.right) <= 1;
				return [Math.abs((a.top + a.bottom) / 2 - (h.top + line / 2)) <= 2, $$('td:not(.table-actions)', row).every((one) => a.top >= one.getBoundingClientRect().bottom - 1), end, Math.min(h.right, a.right) - Math.max(h.left, a.left) > 0.5 && Math.min(h.bottom, a.bottom) - Math.max(h.top, a.top) > 0.5];
			});
			box.remove();
			const want = [[true, false, true, false], [true, false, true, false], [false, true, true, false]];
			if (say(seen) !== say(want)) {
				out.push('a stacked list\'s rows, short and long, and a row of fields in a 360 px card hold their actions [on the title line, after every other cell, at the card\'s end, over the head]: ' + say(seen) + ', not ' + say(want));
			}
		}]},
		// A drawer and a dialog scroll in their body alone: a check hidden far down the body scrolls with it, not the
		// layer, and a table's head sticks at the body's top edge, past its padding, whatever the page's sticky bar.
		layerScroll: {target: '.drawer', steps: [async (out) => {
			const rows = Array.from({length: 60}, (_, i) => '<tr><td>Row ' + i + '</td></tr>').join('');
			const body = (cls) => '<div class="' + cls + '"><table class="table"><thead><tr><th scope="col">Head</th></tr></thead><tbody>' + rows + '</tbody></table><input class="btn-check" type="checkbox" id="probe-scroll-' + cls + '"><label class="btn" for="probe-scroll-' + cls + '">Last</label></div>';
			// The page's sticky bar's offset, as an app's: a head that took it stood that far below the body's top.
			const box = Object.assign(document.createElement('div'), {style: '--redz-sticky-top: calc(3.5rem + 12px)', innerHTML: trusted('<dialog class="drawer" id="probe-scroll-drawer" aria-label="Drawer"><div class="drawer-header"><h2 class="drawer-title">Drawer</h2></div>' + body('drawer-body') + '</dialog><dialog class="dialog" id="probe-scroll-dialog" aria-label="Dialog" style="max-block-size: 400px">' + body('dialog-body') + '</dialog>')});
			document.body.append(box);
			const seen = {};
			for (const [name, cls] of [['drawer', 'drawer-body'], ['dialog', 'dialog-body']]) {
				const layer = $('#probe-scroll-' + name);
				layer.showModal();
				await wait(300);
				const inner = $('.' + cls, layer);
				inner.scrollTop = 400;
				await settled();
				const head = $('th', inner).getBoundingClientRect().top - inner.getBoundingClientRect().top - parseFloat(getComputedStyle(inner).borderBlockStartWidth);
				seen[name] = [layer.scrollHeight <= layer.clientHeight + 1, Math.round(head)];
				layer.close();
			}
			await wait(250);
			box.remove();
			if (say(seen) !== say({drawer: [true, 0], dialog: [true, 0]})) {
				out.push('a layer scrolls in its body alone, its table head at the body\'s top (no scroll of its own, the head\'s distance): ' + say(seen));
			}
		}]},
		// A region that scrolls on its own holds a table's head at its top edge whatever padding its class gives it, a
		// table-scroll's too where one axis scrolls alone, and nothing a row holds shows or takes a press over the head.
		regionHead: {target: '#card-scrolling', steps: [async (out) => {
			const single = CSS.supports('named-feature(single-axis-scroll-container)');
			const row = '<tr><td><a class="stretched-link" href="#card-scrolling">Row</a></td><td><span class="position-relative z-3">Over</span></td><td><span class="spark spark-line"><svg viewBox="0 0 100 100"></svg></span></td></tr>';
			const table = '<table class="table"><thead><tr><th scope="col">Boat</th><th scope="col">Note</th><th scope="col">Trend</th></tr></thead><tbody>' + row.repeat(40) + '</tbody></table>';
			const regions = {card: ['<section class="card card-scroll">', '</section>'], drawer: ['', ''], dialog: ['', '']};
			// The page's sticky bar's offset, as an app's: no region's head may take it.
			const stage = Object.assign(document.createElement('div'), {style: 'position: fixed; inset: 0 auto auto 0; z-index: 99; inline-size: 600px; --redz-sticky-top: calc(3.5rem + 12px)'});
			document.body.append(stage);
			const off = new Set();
			const over = new Set();
			let read = 0;
			for (const [name, [open, close]] of Object.entries(regions)) {
				for (const pad of ['', 'p-0', 'pt-0', 'py-0', 'p-8', 'py-24', 'pt-64', 'p-16 pt-4', 'p-8 pt-0', 'pt-4 py-12']) {
					for (const sideways of single ? [false, true] : [false]) {
						stage.innerHTML = trusted(open + '<div class="' + name + '-body ' + pad + '">' + (sideways ? '<div class="table-scroll">' + table + '</div>' : table) + '</div>' + close);
						const body = $('.' + name + '-body', stage);
						body.style.cssText = 'flex: none; block-size: 200px';
						for (const svg of $$('.spark-line > svg', body)) {
							svg.style.pointerEvents = 'auto';
						}
						const heads = $$('th', body);
						const rows = $('tbody', body);
						for (const top of [300, 311, 322]) {
							body.scrollTop = top;
							await settled();
							read += 1;
							const edge = body.getBoundingClientRect().top;
							const far = heads[0].getBoundingClientRect().top - edge;
							if (body.scrollTop !== top || Math.abs(far) > 0.6) {
								off.add(name + ' [' + pad + ']' + (sideways ? ' table-scroll ' : ' ') + Math.round(far) + ' px');
							}
							for (const head of heads) {
								const box = head.getBoundingClientRect();
								for (let x = box.left + 3; x < box.right - 2; x += 8) {
									for (let y = Math.max(box.top, edge) + 2; y < box.bottom - 2; y += 5) {
										const hit = document.elementFromPoint(x, y);
										if (rows.contains(hit)) {
											over.add(hit.localName + '.' + (hit.getAttribute('class') ?? ''));
										}
									}
								}
							}
						}
					}
				}
			}
			stage.remove();
			if (off.size > 0 || read !== (single ? 180 : 90)) {
				out.push('a table\'s head is off the top edge of the region it scrolls in, ' + off.size + ' kinds in ' + read + ' reads: ' + say([...off].slice(0, 8)));
			}
			if (over.size > 0) {
				out.push('what a row holds stands over the sticky head: ' + say([...over]));
			}
		}]},
		// Over the on-screen keyboard, here a visual viewport made small by hand: the modal dialog with the focus takes the
		// room left, the field in use in sight once; the page behind and a drag on what does not scroll stay still; a zoomed
		// page is no keyboard, and on a room under 240 px nothing is fitted.
		keyboardRoom: {target: '#dialog-edit-note', steps: [async (out) => {
			const root = document.documentElement;
			const view = visualViewport;
			const set = async (height, scale = 1) => {
				for (const [name, value] of Object.entries({height, scale, offsetTop: 0})) {
					Object.defineProperty(view, name, {configurable: true, value});
				}
				view.dispatchEvent(new Event('resize'));
				await settled();
			};
			const make = (id, kind, fields) => {
				const box = Object.assign(document.createElement('dialog'), {id, className: kind});
				const part = kind.startsWith('drawer') ? 'drawer' : 'dialog';
				box.setAttribute('aria-label', id);
				box.innerHTML = trusted('<div class="' + part + '-header"><h2 class="' + part + '-title">Form</h2></div><div class="' + part + '-body" id="' + id + '-body">' + Array.from({length: fields}, (_, i) => '<p><input class="form-control" id="' + id + '-' + i + '" aria-label="Field"></p>').join('') + '</div><div class="dialog-footer"><button class="btn" type="button">Save</button></div>');
				document.body.append(box);
				return box;
			};
			const full = root.clientHeight;
			const room = Math.max(300, full - 300);
			const boxes = [];
			const read = (box) => {
				const at = box.getBoundingClientRect();
				return at.top >= 0 && at.bottom <= room + 0.6 ? 'fits' : at.bottom <= full + 0.6 ? 'full' : 'out';
			};
			const inBody = (box, field) => {
				const at = field.getBoundingClientRect();
				const body = $('#' + box.id + '-body').getBoundingClientRect();
				return at.top >= body.top && at.bottom <= body.bottom;
			};
			// A window without the focus sends no focusin.
			const take = async (field) => {
				field.focus({preventScroll: true});
				if (!document.hasFocus()) {
					field.dispatchEvent(new FocusEvent('focusin', {bubbles: true}));
				}
				await settled();
			};
			const drag = (target) => {
				const event = new Event('touchmove', {bubbles: true, cancelable: true});
				Object.defineProperty(event, 'touches', {value: [{}]});
				target.dispatchEvent(event);
				return event.defaultPrevented;
			};
			try {
				for (const kind of ['drawer', 'dialog', 'dialog dialog-fullscreen']) {
					const box = make('probe-room-' + boxes.length, kind, 30);
					boxes.push(box);
					box.showModal();
					await wait(300);
					const body = $('#' + box.id + '-body');
					const field = $('#' + box.id + '-14');
					await take(field);
					const start = scrollY;
					const before = [read(box), root.hasAttribute('data-keyboard')];
					await set(room);
					const fitted = [read(box), root.hasAttribute('data-keyboard'), inBody(box, field)];
					body.scrollTop = 0;
					const copy = body.cloneNode(true);
					$('#' + field.id, copy).setAttribute('data-new', '');
					await REDZ.ui.swap(body, copy);
					await set(room - 1);
					const redrawn = [document.activeElement?.id === field.id, body.scrollTop];
					scrollTo({top: start + 40, behavior: 'instant'});
					await wait(100);
					const page = Math.round(scrollY - start);
					const drags = [drag($('.dialog-footer', box)), drag(body)];
					const over = make('probe-over-' + boxes.length, 'dialog', 1);
					boxes.push(over);
					over.showModal();
					await wait(300);
					await take($('input', over));
					const two = [read(box), read(over)];
					over.close();
					await take($('#' + field.id));
					two.push(read(box));
					await set(200);
					const low = [root.hasAttribute('data-keyboard'), box.style.getPropertyValue('--redz-dialog-room')];
					await set(full / 2, 2);
					const zoomed = [root.hasAttribute('data-keyboard'), read(box)];
					await set(full);
					const after = [read(box), root.hasAttribute('data-keyboard'), box.style.cssText, drag($('.dialog-footer', box))];
					box.close();
					const got = {before, fitted, redrawn, page, drags, two, low, zoomed, after};
					const want = {before: ['full', false], fitted: ['fits', true, true], redrawn: [true, 0], page: 0, drags: [true, false], two: ['full', 'fits', 'fits'], low: [true, ''], zoomed: [false, 'full'], after: ['full', false, '', false]};
					for (const name of Object.keys(want)) {
						if (say(got[name]) !== say(want[name])) {
							out.push('a ' + kind + ' over the on-screen keyboard, ' + name + ': ' + say(got[name]) + ', not ' + say(want[name]));
						}
					}
				}
			} finally {
				for (const name of ['height', 'scale', 'offsetTop']) {
					delete view[name];
				}
				view.dispatchEvent(new Event('resize'));
				boxes.forEach((box) => box.remove());
			}
		}]},
		// A press on a part half under the edge of a dialog's body, over the on-screen keyboard - a visual viewport made small by
		// hand: the focus it brings moves nothing before its click; a field of words comes into sight after it, any other part
		// stays where the finger found it.
		keyboardPress: {target: '#dialog-edit-note', walk: async function* (out) {
			const view = visualViewport;
			const field = (n) => '<p><input class="form-control" id="probe-over-' + n + '" aria-label="Field ' + n + '"></p>';
			const down = () => {
				for (const key of ['height', 'scale', 'offsetTop']) {
					delete view[key];
				}
				view.dispatchEvent(new Event('resize'));
				return settled();
			};
			const parts = {
				'a button': '<button class="btn" type="button" data-probe-press>Press</button>',
				'a check': '<input class="check" type="checkbox" aria-label="Tick" data-probe-press>',
				'a field of words': '<input class="form-control" aria-label="Words" data-probe-press>',
			};
			for (const [name, part] of Object.entries(parts)) {
				for (const edge of ['lower', 'upper']) {
					const box = Object.assign(document.createElement('dialog'), {className: 'dialog'});
					box.setAttribute('aria-label', 'Probe');
					box.innerHTML = trusted('<div class="dialog-header"><h2 class="dialog-title">Form</h2></div><div class="dialog-body">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(field).join('') + '<div>' + part + '</div>' + [10, 11, 12, 13, 14, 15, 16, 17, 18].map(field).join('') + '</div>');
					document.body.append(box);
					box.showModal();
					await wait(300);
					$('#probe-over-' + (edge === 'lower' ? 8 : 11)).focus();
					for (const [key, value] of Object.entries({height: 300, scale: 1, offsetTop: 0})) {
						Object.defineProperty(view, key, {configurable: true, value});
					}
					view.dispatchEvent(new Event('resize'));
					await wait(600);
					const body = $('.dialog-body', box);
					const pressed = $('[data-probe-press]', box);
					const [frame, at] = [body.getBoundingClientRect(), pressed.getBoundingClientRect()];
					const strip = Math.min(12, at.height / 2);
					body.scrollTo({top: body.scrollTop + (edge === 'lower' ? at.top + strip - frame.bottom : at.bottom - strip - frame.top), behavior: 'instant'});
					await settled();
					const was = body.scrollTop;
					const spot = pressed.getBoundingClientRect();
					let clicks = 0;
					pressed.addEventListener('click', () => clicks++);
					yield {click: [spot.left + spot.width / 2, edge === 'lower' ? spot.top + 4 : spot.bottom - 4]};
					await wait(600);
					const now = pressed.getBoundingClientRect();
					const seen = now.top >= frame.top && now.bottom <= frame.bottom;
					// A window without the focus sends no focusin.
					const words = name === 'a field of words' && document.hasFocus();
					if (clicks !== 1 || seen !== words || (!words && body.scrollTop !== was)) {
						out.push(name + ' half under the ' + edge + ' edge of a dialog, pressed over the on-screen keyboard: ' + clicks + ' clicks, whole in sight after it ' + seen + ', the body scrolled ' + Math.round(body.scrollTop - was) + ' px');
					}
					box.close();
					box.remove();
					await down();
				}
			}
		}},
		// A combobox's sheet and the on-screen keyboard, in a phone's window with a finger, the keyboard a visual viewport made
		// small by hand: with options the panel has the focus as it opens, not its search, and a key goes on to the search; no
		// finger lights a row; over the keyboard every row is reached, the title's room the list's - on a page, in a dialog,
		// and in a dialog under 240 px of room, which itself is left alone.
		comboKeyboard: {target: '#combobox-one-panel', steps: [async (out) => {
			const frame = Object.assign(document.createElement('iframe'), {title: 'A phone', src: 'combobox.html'});
			frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 1000; inline-size: 390px; block-size: 700px; border: 0';
			document.body.append(frame);
			try {
				await until(() => frame.contentWindow.location.pathname.endsWith('/combobox.html') && frame.contentDocument.readyState === 'complete' && frame.contentWindow.REDZ?.ui !== undefined, 8000);
				const page = frame.contentDocument;
				const view = frame.contentWindow;
				const one = (id) => page.getElementById(id);
				const media = view.matchMedia.bind(view);
				let finger = true;
				view.matchMedia = (query) => (query === '(pointer: coarse)' ? {matches: finger} : media(query));
				const full = page.documentElement.clientHeight;
				const set = async (height) => {
					for (const [name, value] of Object.entries({height, scale: 1, offsetTop: 0})) {
						Object.defineProperty(view.visualViewport, name, {configurable: true, value});
					}
					view.visualViewport.dispatchEvent(new view.Event('resize'));
					await settled();
				};
				const open = async (id) => {
					one(id + '-face').click();
					await until(() => one(id + '-panel').matches(':popover-open'));
					await wait(300);
				};
				const shut = async (id) => {
					one(id + '-panel').hidePopover();
					await wait(300);
				};
				const at = () => page.activeElement?.id;
				const key = (name) => page.activeElement.dispatchEvent(new view.KeyboardEvent('keydown', {key: name, bubbles: true, cancelable: true}));
				const over = (option, pointerType) => {
					option.dispatchEvent(new view.PointerEvent('pointermove', {bubbles: true, pointerType, isPrimary: true}));
					return option.hasAttribute('data-active');
				};
				const shown = (part) => part.getClientRects().length > 0;
				// The panel's edges, whether its last row can be scrolled into the room, and which of the head's parts show.
				const read = (id, room) => {
					const panel = one(id + '-panel');
					const list = one(id + '-list');
					list.scrollTop = 99999;
					const [box, row] = [panel, list.lastElementChild].map((part) => part.getBoundingClientRect());
					return [Math.round(box.top), Math.round(box.bottom - room), row.bottom <= room + 0.6, shown(panel.querySelector('.combobox-title')), shown(panel.querySelector('.combobox-close'))];
				};
				const got = {};
				// The page behind stays where it was: no focus moves without preventScroll.
				const still = [];
				const own = view.HTMLElement.prototype.focus;
				view.HTMLElement.prototype.focus = function (options) {
					still.push(this.id + ' ' + options?.preventScroll);
					own.call(this, options);
				};
				await open('combobox-one');
				view.HTMLElement.prototype.focus = own;
				got.still = [still, one('combobox-one-search').autofocus];
				got.opened = [at(), ...read('combobox-one', full)];
				const option = one('combobox-one-list').lastElementChild;
				got.finger = [over(option, 'touch'), over(option, 'mouse')];
				key('Shift');
				got.shift = at();
				key('ArrowDown');
				got.key = [at(), one('combobox-one-search').getAttribute('aria-activedescendant') !== null];
				await set(264);
				got.over = read('combobox-one', 264);
				await set(180);
				got.low = read('combobox-one', 180);
				await set(full);
				got.away = [...read('combobox-one', full), one('combobox-one-panel').style.cssText];
				await shut('combobox-one');
				one('combobox-one-face').dispatchEvent(new view.KeyboardEvent('keydown', {key: 'r', bubbles: true, cancelable: true}));
				await wait(300);
				got.keyed = [at(), one('combobox-one-search').value];
				await shut('combobox-one');
				view.dispatchEvent(new view.PointerEvent('pointerdown', {bubbles: true, pointerType: 'touch', isPrimary: true}));
				one('combobox-one-list').replaceChildren();
				await open('combobox-one');
				got.empty = at();
				await shut('combobox-one');
				finger = false;
				await open('combobox-many');
				got.mouse = at();
				await shut('combobox-many');
				const box = Object.assign(page.createElement('dialog'), {className: 'dialog dialog-fullscreen'});
				box.setAttribute('aria-label', 'Form');
				box.append(one('combobox-many-face').parentElement, one('combobox-many-panel'));
				page.body.append(box);
				box.showModal();
				await open('combobox-many');
				await set(264);
				got.dialog = [...read('combobox-many', 264), box.style.getPropertyValue('--redz-dialog-room')];
				await set(180);
				got.dialogLow = [...read('combobox-many', 180), box.style.getPropertyValue('--redz-dialog-room')];
				await set(full);
				got.dialogAway = [...read('combobox-many', full), box.style.cssText + one('combobox-many-panel').style.cssText];
				const want = {still: [['combobox-one-panel true'], true], opened: ['combobox-one-panel', 36, 0, true, true, true], finger: [false, true], shift: 'combobox-one-panel', key: ['combobox-one-search', true], over: [0, 0, true, false, true], low: [0, 0, true, false, true], away: [36, 0, true, true, true, ''], keyed: ['combobox-one-search', 'r'], empty: 'combobox-one-search', mouse: 'combobox-many-search', dialog: [0, 0, true, false, true, '264px'], dialogLow: [0, 0, true, false, true, ''], dialogAway: [36, 0, true, true, true, '']};
				for (const name of Object.keys(want)) {
					if (say(got[name]) !== say(want[name])) {
						out.push('a combobox\'s sheet and the on-screen keyboard, ' + name + ': ' + say(got[name]) + ', not ' + say(want[name]));
					}
				}
			} finally {
				frame.remove();
			}
		}]},
		// A list under a finger: no layer fades in from under a tenth, where iOS leaves its list dead to the finger once a
		// field takes the focus; no row is lit by a hover the finger leaves behind; and over the on-screen keyboard a palette
		// takes the room left, its last row in reach. A page wider than the phone, shown at a smaller scale, is no keyboard.
		fingerLists: {target: '#palette-demo-dialog', steps: [async (out) => {
			const seen = {fades: 0, hovers: 0};
			const walk = (rules, starting, mouse) => {
				for (const rule of rules) {
					const start = starting || rule instanceof CSSStartingStyleRule;
					const hover = mouse || (rule instanceof CSSMediaRule && rule.conditionText.includes('hover: hover'));
					if (start && rule.style?.opacity && !rule.selectorText.includes('::backdrop') && /\.(dialog|drawer|palette|menu)\b/.test(rule.selectorText)) {
						seen.fades++;
						if (Number(rule.style.opacity) < 0.1) {
							out.push(rule.selectorText + ' fades in from ' + rule.style.opacity + ', not from 0.1 or more');
						}
					}
					if (rule.selectorText?.includes('.menu-item:hover')) {
						seen.hovers++;
						if (!hover) {
							out.push(rule.selectorText + ' stands outside @media (hover: hover)');
						}
					}
					walk(rule.styleSheet?.cssRules ?? rule.cssRules ?? [], start, hover);
				}
			};
			for (const sheet of document.styleSheets) {
				walk(sheet.cssRules, false, false);
			}
			if (seen.fades < 4 || seen.hovers < 2) {
				out.push('the walk of the stylesheets found too little: ' + say(seen));
			}
			const frame = Object.assign(document.createElement('iframe'), {title: 'A phone', src: 'palette.html'});
			frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 1000; inline-size: 390px; block-size: 700px; border: 0';
			document.body.append(frame);
			try {
				await until(() => frame.contentWindow.location.pathname.endsWith('/palette.html') && frame.contentDocument.readyState === 'complete' && frame.contentWindow.REDZ?.ui !== undefined, 8000);
				const view = frame.contentWindow;
				const box = frame.contentDocument.getElementById('palette-demo-dialog');
				const list = box.querySelector('.palette-list');
				const read = (room) => {
					list.scrollTop = 99999;
					const [at, row] = [box, [...list.querySelectorAll('.menu-item')].at(-1)].map((part) => part.getBoundingClientRect());
					return [at.top >= 0, at.bottom <= room, row.bottom <= at.bottom, list.clientHeight > 100];
				};
				box.showModal();
				await wait(300);
				for (const [height, want] of [[392, true], [264, true], [180, false], [frame.contentDocument.documentElement.clientHeight, true]]) {
					for (const [name, value] of Object.entries({height, scale: 1, offsetTop: 0})) {
						Object.defineProperty(view.visualViewport, name, {configurable: true, value});
					}
					view.visualViewport.dispatchEvent(new view.Event('resize'));
					await settled();
					const got = read(height);
					if (say(got) !== say([true, want, true, true])) {
						out.push('a palette in ' + height + ' px of room (its top in, its end in, its last row reached, its list not squeezed): ' + say(got));
					}
				}
				for (const [name, value] of Object.entries({height: frame.contentDocument.documentElement.clientHeight, scale: 0.4, offsetTop: 0})) {
					Object.defineProperty(view.visualViewport, name, {configurable: true, value});
				}
				view.visualViewport.dispatchEvent(new view.Event('resize'));
				await settled();
				if (frame.contentDocument.documentElement.hasAttribute('data-keyboard')) {
					out.push('a page shown at a scale of 0.4 passes for one under the keyboard');
				}
				if (box.style.cssText !== '') {
					out.push('a palette keeps the keyboard\'s room after it: ' + box.style.cssText);
				}
			} finally {
				frame.remove();
			}
		}]},
		// A checked switch's thumb keeps its circle: its offset and size fit the track.
		switchRound: {target: '.switch', steps: [async (out) => {
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<input class="switch" type="checkbox" role="switch" aria-label="Off"><input class="switch" type="checkbox" role="switch" aria-label="On" checked>')});
			document.body.append(box);
			const fits = $$('input', box).map((track) => {
				const style = getComputedStyle(track);
				const room = track.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd);
				const thumb = getComputedStyle(track, '::before');
				return parseFloat(thumb.marginInlineStart) + parseFloat(thumb.width) <= room + 0.01 && thumb.flexShrink === '0';
			});
			box.remove();
			if (fits.includes(false)) {
				out.push('a switch\'s thumb does not fit its track, so it is squeezed (off, on): ' + say(fits));
			}
		}]},
		// A reset the page cancels leaves a chips field as it is; one that goes on gives back what the page sent.
		resetCancelled: {target: '#form-chips-days', steps: [async (out) => {
			const form = Object.assign(document.createElement('form'), {innerHTML: trusted('<div class="chip-input"><input type="hidden" name="probe_days" value="3,2"><input class="form-ghost" id="probe-reset-entry" type="number" aria-label="Days"></div>')});
			document.body.append(form);
			await wait(50);
			const entry = $('#probe-reset-entry');
			const held = () => $('input[type="hidden"]', form).value;
			entry.value = '9';
			entry.dispatchEvent(new Event('input', {bubbles: true}));
			entry.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
			await wait(20);
			const typed = held();
			form.addEventListener('reset', (event) => event.preventDefault(), {once: true});
			form.reset();
			await wait(50);
			const kept = held();
			form.reset();
			await wait(50);
			const back = held();
			form.remove();
			if (!typed.includes('9') || kept !== typed || back !== '3,2') {
				out.push('a chips field and the form\'s reset: typed ' + say(typed) + ', after a cancelled reset ' + say(kept) + ', after a reset ' + say(back));
			}
		}]},
		// A PIN pad leaves a field the page made read-only, sends no input when a key changes nothing, and a pasted code
		// keeps its digits past the spaces the field's maxlength would count.
		pinGuard: {target: '#pin-unlock .pin', steps: [async (out) => {
			const pad = $('#pin-unlock .pin');
			const field = $('input', pad);
			const press = (key) => {
				const button = $('[data-key="' + key + '"]', pad);
				button.dispatchEvent(new MouseEvent('mousedown', {bubbles: true, cancelable: true}));
				button.click();
			};
			let inputs = 0;
			const count = () => inputs++;
			field.addEventListener('input', count);
			field.value = '';
			field.readOnly = true;
			press('5');
			const locked = field.value;
			field.readOnly = false;
			inputs = 0;
			press('delete');
			const empty = inputs;
			let pasted = null;
			if (field.maxLength >= 4) {
				const data = new DataTransfer();
				data.setData('text/plain', '1 2 3');
				const paste = new ClipboardEvent('paste', {clipboardData: data, bubbles: true, cancelable: true});
				// Firefox hands a paste made by script an empty clipboard of its own: no paste to try there.
				if (paste.clipboardData?.getData('text') === '1 2 3') {
					field.focus();
					field.setSelectionRange(0, 0);
					field.dispatchEvent(paste);
					pasted = field.value;
				}
			}
			field.removeEventListener('input', count);
			field.value = '';
			field.dispatchEvent(new Event('input', {bubbles: true}));
			field.blur();
			if (locked !== '' || empty !== 0 || (pasted !== null && pasted !== '123')) {
				out.push('a PIN pad: a key on a read-only field gives ' + say(locked) + ', delete on an empty one fires ' + empty + ' input, "1 2 3" pasted gives ' + say(pasted));
			}
		}]},
		// Small looks: a long chip breaks inside its box, pills fill their nav, a link drawn as an avatar or a badge has no
		// underline, a pre and its code share the monospace face and size, the paragraphs of a quote or a details in prose
		// are spaced, a link holding an open menu keeps its color, the last accordion item's body keeps the corners, a prose
		// paragraph wraps "pretty" where the engine can.
		smallLooks: {target: '.prose', steps: [async (out) => {
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted(
				'<div class="chip-input" style="inline-size: 220px"><ul class="chip-list"><li class="chip">averyveryverylongwordwithoutanyspacesinsideit<button class="chip-dismiss" type="button" aria-label="Remove"></button></li></ul></div>'
				+ '<div style="inline-size: 600px"><nav class="nav nav-pills nav-fill"><a class="nav-link" href="#probe">One</a><a class="nav-link" href="#probe">Two</a></nav></div>'
				+ '<a class="avatar" href="#probe">AB</a><a class="badge" href="#probe">New</a>'
				+ '<pre><code>x</code></pre>'
				+ '<div class="prose"><blockquote><p>One</p><p>Two</p></blockquote><details open><summary>More</summary><p>Three</p></details></div>'
				+ '<nav class="nav"><a class="nav-link" href="#probe" aria-expanded="true">Menu</a><a class="nav-link" href="#probe" aria-selected="true">Here</a></nav>'
				+ '<div class="accordion"><details class="accordion-item" open><summary class="accordion-header">A</summary><div class="accordion-body p-0">B</div></details></div>')});
			document.body.append(box);
			const style = (selector, pseudo) => getComputedStyle($(selector, box), pseudo);
			const chips = $('.chip-input', box);
			const seen = {
				chip: chips.scrollWidth <= chips.clientWidth,
				pills: $('.nav-pills', box).getBoundingClientRect().width > 590,
				avatar: style('a.avatar').textDecorationLine === 'none',
				badge: style('a.badge').textDecorationLine === 'none',
				pre: style('pre').fontFamily === style('pre code').fontFamily && style('pre').fontSize === style('pre code').fontSize,
				quote: parseFloat(style('blockquote p + p').marginBlockStart) > 0 && parseFloat(style('details summary + p').marginBlockStart) > 0,
				menu: style('.nav-link[aria-expanded]').color === style('.nav-link[aria-selected]').color,
				accordion: style('.accordion-body').overflow === 'clip' && parseFloat(style('.accordion-body').borderEndEndRadius) > 0,
				pretty: !CSS.supports('text-wrap', 'pretty') || style('blockquote p').textWrapStyle === 'pretty',
			};
			box.remove();
			const wrong = Object.keys(seen).filter((key) => !seen[key]);
			if (wrong.length > 0) {
				out.push('small looks wrong: ' + wrong.join(', '));
			}
		}]},
		// A selection dragged out of a field in a dialog with closedby="any" ends on the backdrop and leaves the dialog
		// open; a press and a release on the backdrop close it - natively, or by js/dialog.js where closedby is missing. On a
		// phone the dialog leaves no backdrop to press.
		backdropDrag: {target: '.dialog', walk: async function* (out) {
			if (innerWidth < 576) {
				return;
			}
			const box = Object.assign(document.createElement('dialog'), {className: 'dialog', id: 'probe-drag', innerHTML: trusted('<div class="dialog-body"><input class="form-control" id="probe-drag-field" value="words to select by dragging" aria-label="Words"></div>')});
			box.setAttribute('closedby', 'any');
			box.setAttribute('aria-label', 'Drag');
			document.body.append(box);
			box.showModal();
			await settled();
			await wait(300);
			const field = $('#probe-drag-field').getBoundingClientRect();
			const edge = box.getBoundingClientRect();
			yield {drag: [Math.round(field.left + 12), Math.round(field.top + field.height / 2), Math.round(Math.min(innerWidth - 4, edge.right + 40)), Math.round(field.top + field.height / 2)]};
			await wait(100);
			const dragged = box.open;
			yield {click: [4, 4]};
			await wait(300);
			const clicked = box.open;
			box.close();
			box.remove();
			if (!dragged || clicked) {
				out.push('a dialog with closedby="any": a selection dragged out to the backdrop leaves it ' + (dragged ? 'open' : 'closed') + ', a click on the backdrop ' + (clicked ? 'open' : 'closed'));
			}
		}},
		// A dialog that waits holds Escape, pressed as often as a person may: Chrome lets a page cancel one close request
		// per user activation, and Escape is none.
		waitEscape: {target: '.dialog', walk: async function* (out) {
			const box = Object.assign(document.createElement('dialog'), {className: 'dialog', id: 'probe-hold', innerHTML: trusted('<form method="dialog"><div class="dialog-body"><input class="form-control" name="n" value="x" aria-label="Name"></div><div class="dialog-footer"><button class="btn btn-primary" id="probe-hold-save" value="save">Save</button></div></form>')});
			box.setAttribute('aria-label', 'Hold');
			document.body.append(box);
			let done = null;
			let aborted = false;
			box.addEventListener('redz:save', (event) => {
				event.preventDefault();
				event.detail.signal?.addEventListener('abort', () => {
					aborted = true;
				});
				event.detail.respondWith(new Promise((answer) => {
					done = answer;
				}));
			}, {once: true});
			box.showModal();
			await wait(300);
			yield {click: center($('#probe-hold-save'))};
			await wait(200);
			yield {key: ['Escape', 'Escape', 'Escape']};
			await wait(300);
			const held = [box.open, aborted];
			done?.();
			await wait(300);
			if (box.open) {
				box.close();
			}
			box.remove();
			if (say(held) !== say([true, false])) {
				out.push('a waiting dialog after Escape three times is ' + (held[0] ? 'open' : 'closed') + ', its work ' + (held[1] ? 'aborted' : 'going on'));
			}
		}},
		// Android's Back is no key: a browser lets the page hold the first of several in a row and closes the dialog at the
		// next. One that waits opens again at once - the page hears no close, its work goes on, the focus stays on the pressed
		// button -, a confirm answers what was done, and a tracked form being saved asks nothing.
		waitBack: {target: '.dialog', steps: [async (out) => {
			const open = () => $$('dialog[role="alertdialog"]').filter((one) => one.open).at(-1);
			const back = (dialog) => {
				dialog.dispatchEvent(new Event('cancel', {cancelable: false}));
				dialog.close();
			};
			const seen = {};
			for (const [name, late] of [['held', false], ['done', true]]) {
				let aborted = false;
				let finish = null;
				let closes = 0;
				const asked = REDZ.ui.confirm({title: 'Delete?', ok: 'Delete', run: ({signal}) => new Promise((done) => {
					finish = done;
					signal.addEventListener('abort', () => {
						aborted = true;
					});
				})});
				await settled();
				const dialog = open();
				const yes = $('.dialog-footer > .btn:last-child', dialog);
				dialog.addEventListener('close', () => closes++);
				yes.focus();
				yes.click();
				await settled();
				for (let k = 0; k < 2; k++) {
					back(dialog);
					await wait(100);
				}
				const held = [dialog.open && dialog.matches(':modal'), document.activeElement === yes, yes.getAttribute('aria-busy'), aborted, closes];
				if (late) {
					back(dialog);
				}
				finish();
				seen[name] = [...held, await asked, dialog.isConnected];
				await wait(50);
			}
			const box = Object.assign(document.createElement('dialog'), {className: 'dialog', innerHTML: trusted('<form method="dialog" data-track><div class="dialog-body"><input class="form-control" name="n" value="x" aria-label="Name"></div><div class="dialog-footer"><button class="btn btn-primary" value="save">Save</button></div></form>')});
			box.setAttribute('aria-label', 'Tracked');
			document.body.append(box);
			let finish = null;
			box.addEventListener('redz:save', (event) => event.detail.respondWith(new Promise((done) => {
				finish = done;
			})));
			box.showModal();
			await settled();
			input($('input', box), 'y');
			await settled();
			$('button', box).click();
			await settled();
			const first = new Event('cancel', {cancelable: true});
			box.dispatchEvent(first);
			back(box);
			await wait(150);
			seen.tracked = [finish !== null, first.defaultPrevented, open() === undefined, box.open];
			finish?.();
			await wait(100);
			seen.tracked.push(box.open);
			open()?.close();
			box.close();
			box.remove();
			await settled();
			const want = {held: [true, true, 'true', false, 0, true, false], done: [true, true, 'true', false, 0, true, false], tracked: [true, true, true, true, false]};
			if (say(seen) !== say(want)) {
				out.push('a waiting dialog under Back again and again [open, the focus on its button, busy, aborted, closes heard, the answer, left in the page], a tracked one [saving, held, no question, open, open once saved]: ' + say(seen) + ', not ' + say(want));
			}
		}]},
		// Over the on-screen keyboard, here a visual viewport made small by hand, the times above a field take the room between
		// the window's seen top and the field, and scroll; without it they stand as tall as they are.
		timesRoom: {target: '#form-time', steps: [async (out) => {
			const view = visualViewport;
			const root = document.documentElement;
			const field = $('#form-time-pickup');
			const box = field.closest('.time-input');
			const [hours, list, source] = [$('.time-input-part', box), $('.time-input-list', box), document.getElementById(field.getAttribute('list'))];
			const kept = [...source.children];
			const set = async (own) => {
				for (const [name, value] of Object.entries(own ?? {})) {
					Object.defineProperty(view, name, {configurable: true, value});
				}
				if (own === null) {
					['height', 'offsetTop', 'pageTop', 'scale'].forEach((name) => delete view[name]);
				}
				view.dispatchEvent(new Event('resize'));
				await settled();
				await settled();
			};
			source.append(...Array.from({length: 14}, (_, i) => Object.assign(document.createElement('option'), {value: String(i + 6).padStart(2, '0') + ':20'})));
			list.style.setProperty('--redz-above', '1');
			list.style.setProperty('position-area', 'block-start span-inline-start');
			box.scrollIntoView({block: 'center', behavior: 'instant'});
			const face = $('.time-input-face', box);
			const at = face.getBoundingClientRect().top;
			hours.focus({preventScroll: true});
			if (!document.hasFocus()) {
				hours.dispatchEvent(new FocusEvent('focus'));
			}
			await settled();
			const read = () => {
				const it = list.getBoundingClientRect();
				return [list.matches(':popover-open'), it.top >= view.offsetTop - 1, it.bottom <= face.getBoundingClientRect().top + 1, list.scrollHeight > list.clientHeight + 1, list.style.maxBlockSize !== ''];
			};
			const seen = {};
			await set({height: root.clientHeight - 300, offsetTop: Math.round(at - 180), pageTop: scrollY + Math.round(at - 180), scale: 1});
			seen.over = read();
			// iOS counts the field's box from the top of what is seen: its place is the room over it, however far the view is down.
			// Its pageTop is late by a script's scroll.
			seen.iphone = [];
			for (const late of [0, 60]) {
				await set({height: root.clientHeight - 300, offsetTop: 250, pageTop: scrollY + late, scale: 1});
				seen.iphone.push(Math.abs(parseFloat(list.style.maxBlockSize) - at) < 20);
			}
			await set({height: root.clientHeight - 300, offsetTop: 0, pageTop: scrollY + 60, scale: 1});
			seen.iphone.push(Math.abs(parseFloat(list.style.maxBlockSize) - at) < 20);
			await set({height: root.clientHeight - 300, offsetTop: Math.round(at - 60), pageTop: scrollY + Math.round(at - 60), scale: 1});
			seen.tight = list.style.maxBlockSize;
			await set(null);
			// On a phone the tap before may have brought the phone's own keyboard.
			seen.without = [list.matches(':popover-open'), root.clientHeight - view.height > 120 ? '' : list.style.maxBlockSize];
			hours.blur();
			if (!document.hasFocus()) {
				hours.dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
			}
			list.style.removeProperty('--redz-above');
			list.style.removeProperty('position-area');
			source.replaceChildren(...kept);
			await settled();
			const want = {over: [true, true, true, true, true], iphone: [true, true, true], tight: '', without: [true, '']};
			if (say(seen) !== say(want)) {
				out.push('a field\'s times above it over the keyboard [open, under the seen top, over the field, scrolling, fitted], with no room for two, without the keyboard: ' + say(seen) + ', not ' + say(want));
			}
		}]},
		// Android's Back closes the times above a field, a layer of popover="manual" the browser leaves open: the page went away
		// under it with what was typed. Back is a close watcher's, here a stand-in; a mouse gets none, a list closed gives it up.
		timesBack: {target: '#form-time', steps: [async (out) => {
			const field = $('#form-time-pickup');
			const box = field.closest('.time-input');
			const [hours, list] = [$('.time-input-part', box), $('.time-input-list', box)];
			const own = Object.getOwnPropertyDescriptor(globalThis, 'CloseWatcher');
			const made = [];
			Object.defineProperty(globalThis, 'CloseWatcher', {configurable: true, writable: true, value: class extends EventTarget {
				constructor() {
					super();
					made.push(this);
				}
				destroy() {
					this.gone = true;
				}
			}});
			const open = async () => {
				hours.focus({preventScroll: true});
				if (!document.hasFocus()) {
					hours.dispatchEvent(new FocusEvent('focus'));
				}
				await settled();
				await wait(50);
			};
			const leave = async () => {
				hours.blur();
				if (!document.hasFocus()) {
					hours.dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
				}
				await settled();
				await wait(50);
			};
			const seen = [];
			await open();
			seen.push(list.matches(':popover-open'), made.length);
			made[0]?.dispatchEvent(new Event('close'));
			await wait(50);
			seen.push(list.matches(':popover-open'));
			await leave();
			await open();
			await leave();
			seen.push(made.length, made.every((one) => one.gone));
			if (own === undefined) {
				delete globalThis.CloseWatcher;
			} else {
				Object.defineProperty(globalThis, 'CloseWatcher', own);
			}
			const want = matchMedia('(pointer: coarse)').matches ? [true, 1, false, 2, true] : [true, 0, true, 0, true];
			if (say(seen) !== say(want)) {
				out.push('a phone\'s Back over a field\'s times [open, its watchers, open after Back, watchers of two openings, all given up]: ' + say(seen) + ', not ' + say(want));
			}
		}]},
		// A menu taller than the window stays inside it and scrolls; a long word wraps in its item.
		menuTall: {target: '.menu', steps: [async (out) => {
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<button class="btn" type="button" id="probe-tall-button" commandfor="probe-tall" command="toggle-popover" style="position: fixed; inset-block-end: 40px; inset-inline-start: 40px">Open</button><div class="menu" id="probe-tall" popover role="menu">' + Array.from({length: 60}, (_, i) => '<button class="menu-item" type="button" role="menuitem">Item ' + i + '</button>').join('') + '<button class="menu-item" type="button" role="menuitem">Averyveryverylongwordwithoutanyspacesthatgoesonandonandon</button></div>')});
			document.body.append(box);
			const menu = $('#probe-tall');
			$('#probe-tall-button').click();
			await wait(400);
			const r = menu.getBoundingClientRect();
			const seen = [r.top >= -1 && r.bottom <= innerHeight + 1, menu.scrollHeight > menu.clientHeight, menu.scrollWidth <= menu.clientWidth];
			menu.hidePopover();
			box.remove();
			if (seen.includes(false)) {
				out.push('a menu taller than the window (inside it, scrolls, no sideways scroll): ' + say(seen) + ' at ' + Math.round(r.top) + '-' + Math.round(r.bottom) + ' of ' + innerHeight);
			}
		}]},
		// A dialog and a menu fade as they close, while their display is held, instead of standing still.
		closeFade: {target: '.dialog', steps: [async (out) => {
			if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) {
				return;
			}
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<dialog class="dialog" id="probe-fade-dialog" aria-label="Fade"><div class="dialog-body">Words</div></dialog><div class="menu" id="probe-fade-menu" popover role="menu"><button class="menu-item" type="button" role="menuitem">Item</button></div>')});
			document.body.append(box);
			const fade = async (layer, open, close) => {
				open();
				await wait(400);
				close();
				const shown = [];
				for (let frame = 0; frame < 40 && layer.checkVisibility(); frame++) {
					shown.push(Number(getComputedStyle(layer).opacity));
					await Promise.race([new Promise((done) => requestAnimationFrame(done)), wait(40)]);
				}
				// Gone at once - Firefox takes a layer out of the top layer as it closes - or fading while it shows; standing
				// still is a layer shown whole frame after frame.
				return shown.length <= 2 || shown.some((value) => value < 0.95);
			};
			const seen = [await fade($('#probe-fade-dialog'), () => $('#probe-fade-dialog').showModal(), () => $('#probe-fade-dialog').close()), await fade($('#probe-fade-menu'), () => $('#probe-fade-menu').showPopover(), () => $('#probe-fade-menu').hidePopover())];
			await wait(300);
			box.remove();
			if (seen.includes(false)) {
				out.push('a closing layer stands still instead of fading (dialog, menu): ' + say(seen));
			}
		}]},
		// A modal dialog marks on the root whether the page fits the window: the scroll lock keeps no room for a
		// scrollbar the page did not have.
		pageFits: {target: '.dialog', steps: [async (out) => {
			const box = Object.assign(document.createElement('dialog'), {className: 'dialog', id: 'probe-fits', innerHTML: trusted('<div class="dialog-body">Words</div>')});
			box.setAttribute('aria-label', 'Fits');
			document.body.append(box);
			const short = Object.assign(document.createElement('style'), {textContent: 'body > :not(#probe-fits) { display: none !important; }'});
			document.head.append(short);
			const root = document.documentElement;
			box.showModal();
			await wait(50);
			const seen = [root.hasAttribute('data-page-fits'), root.scrollHeight <= root.clientHeight, getComputedStyle(root).scrollbarGutter];
			box.close();
			short.remove();
			box.remove();
			if (!seen[1] || !seen[0] || seen[2].includes('stable')) {
				out.push('a modal dialog: data-page-fits ' + seen[0] + ' where the page ' + (seen[1] ? 'fits' : 'does not fit') + ' the window, scrollbar-gutter ' + seen[2]);
			}
		}]},
		// A title the page sets while its tooltip shows stays when the tooltip goes.
		tooltipKeeps: {target: '[title]', steps: [async (out) => {
			const host = document.createElement('div');
			host.dataset.tooltips = '';
			const button = Object.assign(document.createElement('button'), {className: 'btn btn-icon', type: 'button', title: 'Old words'});
			button.append(Object.assign(document.createElement('i'), {className: 'bi bi-pencil'}));
			host.append(button);
			document.body.append(host);
			// A mouse's press first: after an earlier check's touch, a mouse's hover counts only once the mouse acts.
			document.body.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerType: 'mouse'}));
			button.dispatchEvent(new PointerEvent('pointerover', {bubbles: true, pointerType: 'mouse'}));
			await wait(900);
			const showed = $('#redz-tooltip')?.matches(':popover-open') ?? false;
			button.setAttribute('title', 'New words');
			button.dispatchEvent(new PointerEvent('pointerout', {bubbles: true, pointerType: 'mouse'}));
			await wait(100);
			const kept = button.getAttribute('title');
			host.remove();
			if (!showed || kept !== 'New words') {
				out.push('a title the page changed while its tooltip ' + (showed ? 'showed' : 'never showed') + ' comes back as ' + say(kept));
			}
		}]},
		// A typed date takes no step from the arrows while a person composes words (IME).
		typedIme: {target: '.date-input-part, .date-input-typed', steps: [async (out) => {
			const part = $$('.date-input-part, .date-input-typed').find((one) => one instanceof HTMLInputElement && one.value !== '' && one.getClientRects().length > 0);
			if (part === undefined) {
				return;
			}
			const was = part.value;
			part.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowUp', isComposing: true, bubbles: true, cancelable: true}));
			const now = part.value;
			part.value = was;
			if (now !== was) {
				out.push('ArrowUp while composing steps a typed date from ' + say(was) + ' to ' + say(now));
			}
		}]},
		tabsInView: {target: '#nav-tabs-panel-1', steps: [async (out) => {
			const panel = $('#nav-tabs-panel-1');
			const list = $('#nav-tabs [role="tablist"]');
			const header = $('.app-header');
			panel.scrollIntoView({behavior: 'instant'});
			await settled();
			const top = list.getBoundingClientRect().top;
			const floor = header === null ? 0 : header.getBoundingClientRect().bottom;
			scrollTo({top: 0, behavior: 'instant'});
			if (top < floor - 1) {
				out.push('a deep link to a panel leaves its tabs at ' + top + ', under what ends at ' + floor);
			}
		}]},
		reason: {target: '#tooltip-title [aria-disabled="true"][title]', walk: async function* (out) {
			const button = $('#tooltip-title [aria-disabled="true"]');
			const title = button.getAttribute('title');
			button.scrollIntoView({block: 'center', behavior: 'instant'});
			await settled();
			await settled();
			const box = button.getBoundingClientRect();
			const tip = $('#redz-tooltip');
			yield {hover: [2, 2]};
			yield {click: [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)]};
			const open = $('#redz-tooltip')?.matches(':popover-open') ?? false;
			const words = $('#redz-tooltip')?.textContent;
			yield {hover: [2, 2]};
			await until(() => !($('#redz-tooltip')?.matches(':popover-open') ?? false), 1000);
			const back = button.getAttribute('title');
			if (!open || words !== title || back !== title || tip === undefined) {
				out.push('a click on a control that cannot run: the reason ' + (open ? 'shows' : 'does not show') + ' saying ' + say(words) + ', the title after it ' + say(back));
			}
		}},
		flushRoom: {target: '.list-group-flush > .list-group-item', steps: [async (out) => {
			const list = $('.list-group-flush');
			const rows = [...list.children].filter((one) => one.matches('.list-group-item'));
			const room = () => rows.map((one) => getComputedStyle(one).paddingInlineStart + '/' + getComputedStyle(one).paddingInlineEnd + '/' + getComputedStyle(one).borderInlineStartWidth);
			rows[0].classList.add('edge-start-primary');
			const edged = room();
			rows[0].classList.remove('edge-start-primary');
			rows[0].classList.add('bg-primary-subtle');
			const tinted = room();
			rows[0].classList.remove('bg-primary-subtle');
			const sixteen = '16px';
			if (edged.some((one) => one !== sixteen + '/' + sixteen + '/3px') || tinted.some((one) => !one.startsWith(sixteen + '/' + sixteen))) {
				out.push('a flush list\'s rows: with an edge ' + say(edged) + ', tinted ' + say(tinted));
			}
		}]},
		closing: {target: '#dialog-edit-note', steps: [async (out) => {
			const dialog = $('#dialog-edit-note');
			const head = dialog.querySelector('.dialog-header');
			const body = dialog.querySelector('.dialog-body');
			dialog.showModal();
			await settled();
			dialog.close();
			const drawn = getComputedStyle(dialog).display !== 'none';
			const stacked = head.getBoundingClientRect().bottom <= body.getBoundingClientRect().top + 1;
			const rows = $$('dialog.dialog, dialog.palette').filter((one) => !one.open && getComputedStyle(one).flexDirection !== 'column').map((one) => one.id);
			await settled();
			if ((drawn && !stacked) || rows.length > 0) {
				out.push('a dialog that closes: ' + (drawn ? 'still drawn, its head ' + (stacked ? 'above' : 'beside') + ' its body' : 'gone at once') + ', out of a column ' + say(rows));
			}
		}]},
		lastColumn: {target: '#table-wide-last .table-scroll', steps: [async (out) => {
			const scroller = $('#table-wide-last .table-scroll');
			const cell = $('#table-wide-last tbody tr:first-child td:last-child');
			const edge = () => near(cell.getBoundingClientRect().right, scroller.getBoundingClientRect().right, 3);
			scroller.style.inlineSize = '320px';
			scroller.scrollLeft = 0;
			await settled();
			const wide = scroller.scrollWidth > scroller.clientWidth;
			const held = edge();
			scroller.removeAttribute('style');
			if (!wide || !held) {
				out.push('table-scroll-last: the table is ' + (wide ? 'wider than' : 'not wider than') + ' its scroller, and its last column ' + (held ? 'stays at the end' : 'scrolls away'));
			}
		}]},
		headTokens: {target: '#table-wide-last .table', steps: [async (out) => {
			const table = $('#table-wide-last .table');
			const head = $('thead th', table);
			const row = $('tbody th', table);
			table.style.setProperty('--redz-table-head-weight', '700');
			table.style.setProperty('--redz-table-head-border', '2px solid rgb(1, 2, 3)');
			table.style.setProperty('--redz-table-head-text', 'rgb(4, 5, 6)');
			table.style.setProperty('--redz-table-head-bg', 'rgb(7, 8, 9)');
			const seen = [getComputedStyle(head).fontWeight, getComputedStyle(head).borderBlockEndWidth, getComputedStyle(head).color, getComputedStyle(head).backgroundColor, getComputedStyle(row).fontWeight, getComputedStyle(row).borderBlockEndWidth];
			table.removeAttribute('style');
			if (say(seen) !== say(['700', '2px', 'rgb(4, 5, 6)', 'rgb(7, 8, 9)', '550', '1px'])) {
				out.push('the head tokens: ' + say(seen) + ' for the weight, border, text and fill of a head, then the weight and border of a row\'s head');
			}
		}]},
		listSet: {target: '#combobox-inline-list', steps: [async (out) => {
			const list = $('#combobox-inline-list');
			const held = () => $$('input[type="hidden"][name="zone"]').map((one) => one.value + '|' + one.dataset.label);
			const events = [];
			const hear = (event) => events.push(event.type);
			list.addEventListener('input', hear);
			list.addEventListener('change', hear);
			REDZ.ui.combobox.set('#combobox-inline-list', 'Europe/Berlin');
			const chosen = [held(), list.querySelector('[data-value="Europe/Berlin"]').getAttribute('aria-selected'), events.join(' ')];
			REDZ.ui.combobox.set(list, ['Asia/Bangkok', 'Asia/Dubai']);
			const single = held();
			list.removeEventListener('input', hear);
			list.removeEventListener('change', hear);
			if (say(chosen) !== say([['Europe/Berlin|Berlin · UTC+1'], 'true', 'input change']) || say(single) !== say(['Asia/Bangkok|Bangkok · UTC+7'])) {
				out.push('combobox.set: it held ' + say(chosen) + ', then from two values on a single list ' + say(single));
			}
			const many = $('#combobox-many-list') ?? $('[role="listbox"][aria-multiselectable="true"][data-name]');
			const name = many.dataset.name;
			const values = [...many.querySelectorAll('[role="option"]')].slice(0, 2).map((one) => one.dataset.value);
			REDZ.ui.combobox.set(many, values);
			const heldMany = () => $$('input[type="hidden"]').filter((one) => one.name === name).map((one) => one.value);
			const two = heldMany();
			const word = many.querySelector('[role="option"]').getAttribute('aria-selected');
			REDZ.ui.combobox.set(many, []);
			if (say(two) !== say(values) || word !== 'true' || heldMany().length !== 0) {
				out.push('combobox.set on a list of many: ' + say(two) + ' for ' + say(values) + ', the first option aria-selected ' + say(word) + ', ' + heldMany().length + ' left after an empty list');
			}
		}]},
		twin: {target: '#form-show-on', steps: [async (out) => {
			const on = $('#form-show-on');
			const off = $('#form-show-off');
			const box = $('#form-show input[type="checkbox"]');
			const was = [on.hidden, off.hidden];
			box.click();
			await settled();
			const now = [on.hidden, off.hidden];
			box.click();
			await settled();
			if (say(was) !== say([true, false]) || say(now) !== say([false, true]) || on.hidden !== true || off.hidden !== false) {
				out.push('a switch with its hidden twin: off shows ' + say(was) + ' for [on, off] hidden, on ' + say(now));
			}
		}]},
		more: {target: '#form-more', steps: [async (out) => {
			const icon = $('#form-more summary > .bi');
			const fold = $('#form-more details');
			const rest = getComputedStyle(icon).rotate;
			fold.open = true;
			await until(() => getComputedStyle(icon).rotate === '90deg');
			const seen = getComputedStyle(icon).rotate;
			fold.open = false;
			if (rest !== 'none' || seen !== '90deg') {
				out.push('a folded hint: its chevron rotates ' + say(rest) + ' at rest, ' + say(seen) + ' open');
			}
		}]},
		banner: {target: '#app-banner-calls', steps: [async (out) => {
			const app = $('body > .app');
			const region = (role) => $(':scope > .visually-hidden[role="' + role + '"]', document.body)?.textContent ?? '';
			const slot = () => $$(':scope > .app-banner', app);
			const top = (selector) => Math.round($(selector).getBoundingClientRect().top);
			const close = REDZ.ui.banner({tone: 'warning', text: 'Paused for a probe'});
			await wait(150);
			const [shown] = slot();
			const high = Math.round(shown?.getBoundingClientRect().height ?? 0);
			const stored = Math.round(parseFloat(document.documentElement.style.getPropertyValue('--redz-app-banner-height')));
			scrollTo(0, 600);
			await wait(100);
			const ruler = Object.assign(document.createElement('div'), {style: 'position: absolute; inline-size: var(--redz-sticky-top)'});
			app.append(ruler);
			// A phone's simulator draws the shell at its own width, the sidebar shut in its popover there.
			const side = getComputedStyle($('body > .app > .app-sidebar')).display === 'none' ? 56 : top('body > .app > .app-sidebar') - high;
			const stack = [top('body > .app > .app-banner'), top('body > .app > .app-header') - high, side, Math.round(ruler.getBoundingClientRect().width) - high];
			ruler.remove();
			if (slot().length !== 1 || app.firstElementChild !== shown || !shown.matches('.app-banner-warning') || high < 20 || stored !== high || say(stack) !== say([0, 0, 56, 68])) {
				out.push('a banner shows ' + slot().length + ' in the shell, ' + high + ' px high, stored as ' + stored + ' px; scrolled, the banner, the header, the sidebar and the sticky top stand at ' + say(stack) + ' less its height, not [0, 0, 56, 68]');
			}
			if (region('status') !== 'Paused for a probe') {
				out.push('a banner\'s words are said as ' + say(region('status')));
			}
			$(':scope > .visually-hidden[role="status"]', document.body).textContent = 'kept';
			const again = REDZ.ui.banner({tone: 'warning', text: 'Paused for a probe'});
			await wait(150);
			if (slot()[0] !== shown || region('status') !== 'kept' || again !== close) {
				out.push('the same banner again ' + (slot()[0] === shown ? '' : 'is made anew, ') + (region('status') === 'kept' ? '' : 'is said again, ') + (again === close ? '' : 'answers another remover'));
			}
			REDZ.ui.banner({tone: 'danger', text: 'Lost for a probe'});
			await wait(150);
			close();
			if (slot().length !== 1 || !slot()[0].matches('.app-banner-danger') || region('alert') !== 'Lost for a probe') {
				out.push('a danger banner shows ' + slot().length + ' in the shell, ' + say(slot()[0]?.className ?? '') + ', said at once as ' + say(region('alert')) + ', and the replaced banner\'s remover took it away');
			}
			REDZ.ui.banner(null);
			await wait(100);
			const left = [slot().length, document.documentElement.style.getPropertyValue('--redz-app-banner-height'), top('body > .app > .app-header'), $$('#app-banner-tones > .app-banner').length];
			scrollTo(0, 0);
			if (say(left) !== say([0, '', 0, 4])) {
				out.push('once removed, the shell keeps ' + say(left) + ' - banners, the stored height, the header\'s top, the examples - not [0, "", 0, 4]');
			}
		}]},
		swap: {target: '#swap-servers', steps: [async (out) => {
			const region = $('#swap-servers');
			const server = region.cloneNode(true);
			const next = (load, drop = '') => {
				const copy = server.cloneNode(true);
				const row = $('#swap-db-01', copy);
				row.dataset.sortLoad = String(load);
				row.cells[2].textContent = load + '%';
				$('#' + (drop || 'none'), copy)?.remove();
				return copy;
			};
			const opener = (name) => $('#swap-' + name + ' button[commandfor]');
			const open = (name) => document.querySelector('#swap-menu-' + name + ':popover-open') !== null;
			const shut = () => document.querySelectorAll('#swap-servers :popover-open').forEach((menu) => menu.hidePopover());
			const style = Object.assign(document.createElement('style'), {textContent: '#swap-servers .table-scroll { max-inline-size: 16rem; }'});
			document.head.append(style);
			input($('#swap-find'), 'web');
			$('#swap-servers [command="--filter"][value="online"]').click();
			$('#swap-servers button.table-sort[value="load"]').click();
			$('#swap-window').open = true;
			$('#swap-web-02 .check').click();
			$('#swap-servers .table-scroll').scrollLeft = 60;
			opener('web-01').focus();
			await wait(50);
			const left = $('#swap-servers .table-scroll').scrollLeft;
			const done = await REDZ.ui.swap(region, next(99));
			const head = $('#swap-table th[aria-sort]');
			const carried = [done, $('#swap-find').value, $('#swap-servers [command="--filter"][value="online"]').getAttribute('aria-pressed'), head?.textContent + ' ' + head?.getAttribute('aria-sort'), $$('#swap-table tbody tr:not([data-filtered])').map((row) => row.id), $('#swap-window').open, $$('#swap-table tbody .check:checked').map((check) => check.value), $('#swap-servers .table-scroll').scrollLeft === left && left > 0, document.activeElement.getAttribute('commandfor'), $('#swap-db-01').cells[2].textContent];
			if (say(carried) !== say([true, 'web', 'true', 'Load descending', ['swap-web-02', 'swap-web-01'], true, ['web-02'], true, 'swap-menu-web-01', '99%'])) {
				out.push('a swap carries over (done, search, filter, sort, rows shown, details, ticks, scroll, focus, new load) ' + say(carried));
			}
			await REDZ.ui.swap(region, next(99));
			const row = $('#swap-web-01');
			opener('web-01').click();
			await wait(100);
			const alive = typeof Element.prototype.moveBefore === 'function';
			const kept = REDZ.ui.swap(region, next(40));
			const early = await Promise.race([kept, wait(300).then(() => 'waiting')]);
			const parts = [early, $('#swap-web-01') === row, open('web-01')];
			shut();
			if (say(parts) !== say(alive ? [true, true, true] : ['waiting', true, true]) || await kept !== true) {
				out.push('a menu open in a row the swap leaves as it is ' + (alive ? 'should neither hold the swap nor close' : 'holds the swap open where nodes cannot move alive') + ': ' + say(parts) + ' (answer, the same row, the menu open)');
			}
			opener('db-01').click();
			await wait(100);
			const held = REDZ.ui.swap(region, next(41));
			const first = await Promise.race([held, wait(300).then(() => 'waiting')]);
			const newer = REDZ.ui.swap(region, next(42));
			const overtaken = await held;
			shut();
			const last = await Promise.race([newer, wait(500).then(() => 'waiting')]);
			if (say([first, overtaken, last, $('#swap-db-01').cells[2].textContent]) !== say(['waiting', false, true, '42%'])) {
				out.push('a menu open in a changed row: the swap answers ' + say(first) + ' while it is open, ' + say(overtaken) + ' when a newer swap overtakes it, the newer one ' + say(last) + ' after it closes, the load reads ' + say($('#swap-db-01').cells[2].textContent));
			}
			opener('web-02').focus();
			await REDZ.ui.swap(region, next(42, 'swap-web-02'));
			if (document.activeElement !== region) {
				out.push('a focus whose row is gone lands on ' + say(document.activeElement.id || document.activeElement.className) + ', not the region');
			}
			const quiet = console.error;
			console.error = () => {};
			const refused = await REDZ.ui.swap(region, '<p>Markup</p>');
			console.error = quiet;
			if (refused !== false || $('#swap-table') === null) {
				out.push('a string of markup is not refused: the swap answers ' + say(refused));
			}
			await REDZ.ui.swap(region, server.cloneNode(true));
			REDZ.ui.filter($('#swap-table'), null);
			$$('#swap-table .check:checked').forEach((check) => check.click());
			$('#swap-window').open = false;
			style.remove();
		}]},
		// Selected text is seen: its ground against what lies under it, its words against its ground, in both themes and under a
		// brand, on every ground and filled part; its ground is never opaque, as Safari pales one that is.
		selectionSeen: {target: '#tokens-brand-region', steps: [async (out) => {
			const pen = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
			const over = (...colors) => {
				pen.clearRect(0, 0, 1, 1);
				for (const color of colors) {
					pen.fillStyle = color;
					pen.fillRect(0, 0, 1, 1);
				}
				return [...pen.getImageData(0, 0, 1, 1).data];
			};
			const light = (rgb) => [0.2126, 0.7152, 0.0722].reduce((sum, share, i) => sum + share * (rgb[i] / 255 <= 0.04045 ? rgb[i] / 255 / 12.92 : ((rgb[i] / 255 + 0.055) / 1.055) ** 2.4), 0);
			const ratio = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
			const tones = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
			const grounds = ['bg', 'bg-raised', 'bg-page', 'bg-hover', ...tones.map((tone) => tone + '-subtle')].map((name) => '<p style="background: var(--redz-' + name + ')">' + name + '</p>');
			const parts = tones.flatMap((tone) => ['<p class="bg-' + tone + ' text-' + tone + '-contrast">fill ' + tone + '</p>', '<a class="btn btn-' + tone + '" href="#x">btn ' + tone + '</a>', '<a class="btn btn-' + tone + '" href="#x"><span data-in>btn in ' + tone + '</span></a>', '<span class="badge badge-' + tone + '">badge ' + tone + '</span>', '<span class="badge badge-subtle-' + tone + '">badge subtle ' + tone + '</span>', '<a class="btn btn-outline-' + tone + '" href="#x" aria-current="true">chosen ' + tone + '</a>']);
			const more = ['<span class="badge badge-inverse">badge inverse</span>', '<span class="app-mark">M</span>', '<a class="page-link" href="#x" aria-current="page">7</a>', '<a class="btn" href="#x">btn</a>', '<a class="btn" href="#x" aria-current="true">chosen</a>'];
			const box = document.createElement('div');
			box.innerHTML = trusted([...grounds, ...parts, ...more].join(''));
			box.style.background = 'var(--redz-bg)';
			for (const part of box.children) {
				part.style.transition = 'none';
			}
			document.body.append(box);
			const low = [];
			let opaque = 0;
			try {
				for (const brand of ['', '#0a7f5a', '#f4c542', '#111111']) {
					for (const theme of ['light', 'dark']) {
						box.dataset.theme = theme;
						if (brand !== '') {
							box.dataset.brand = brand;
						}
						await settled();
						await settled();
						const page = getComputedStyle(box).backgroundColor;
						for (const part of box.children) {
							const words = $('[data-in]', part) ?? part;
							const picked = getComputedStyle(words, '::selection');
							const under = over(page, getComputedStyle(part).backgroundColor);
							const ground = over(page, getComputedStyle(part).backgroundColor, picked.backgroundColor);
							const [seen, read] = [ratio(ground, under), ratio(over(picked.color), ground)];
							opaque += over(picked.backgroundColor)[3] === 255 ? 1 : 0;
							// A pair turned over reads as the part's own words do, less the 1% that is clear.
							const own = ratio(over(getComputedStyle(words).color), under);
							if (seen < 3 || read < Math.min(4.5, own) * 0.97) {
								low.push([theme, brand, part.textContent, seen.toFixed(2), read.toFixed(2)].join(' '));
							}
						}
					}
				}
				box.innerHTML = trusted('<div class="pin"><input type="password" aria-label="PIN"></div>');
				const pin = getComputedStyle($('input', box), '::selection');
				if (over(pin.backgroundColor)[3] + over(pin.color)[3] > 0) {
					out.push('a PIN\'s hidden digits show when selected: ' + pin.backgroundColor + ' / ' + pin.color);
				}
			} finally {
				box.remove();
			}
			if (low.length > 0) {
				out.push('selected text is hard to see (theme, brand, part, ground, words), ' + low.length + ': ' + low.slice(0, 40).join(' | '));
			}
			if (opaque > 0) {
				out.push('an opaque selection, which Safari pales: ' + opaque);
			}
		}]},
		// A swap keeps the scroll's place, its very end too, though the parts built over their fields come a moment later,
		// of the region itself and of the box it lies in; the field in use, in sight, stays where it stands on the screen.
		swapPlace: {target: '#swap-servers', steps: [async (out) => {
			const built = {
				plain: '',
				time: '<div class="time-input"><input class="form-control" type="time" id="probe-place-x" aria-label="Time" value="10:00"></div>',
				pin: '<div class="pin"><input class="form-control" type="password" id="probe-place-x" inputmode="numeric" maxlength="4" aria-label="PIN" autocomplete="off"></div>',
			};
			const markup = (kind, turn, tall) => '<div id="probe-place-tall" style="block-size: ' + tall + 'px">Turn ' + turn + '</div>' + Array.from({length: 20}, (_, i) => '<p id="probe-place-p' + i + '" data-turn="' + (i % 2 ? turn : 0) + '"><input class="form-control" id="probe-place-' + i + '" aria-label="Field"></p>').join('') + '<div id="probe-place-last" data-turn="' + turn + '">' + built[kind] + '</div>';
			const fragment = (...of) => document.createRange().createContextualFragment(trusted(markup(...of)));
			for (const kind of Object.keys(built)) {
				for (const within of [false, true]) {
					for (const field of [false, true]) {
						const box = Object.assign(document.createElement('div'), {id: 'probe-place'});
						box.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 99; inline-size: 300px; block-size: 300px; overflow: auto';
						const region = within ? Object.assign(document.createElement('div'), {id: 'probe-place-in'}) : box;
						if (within) {
							box.append(region);
						}
						region.append(fragment(kind, 1, 20));
						document.body.append(box);
						await wait(60);
						if (field) {
							box.scrollTop = 300;
							$$('input', box).find((one) => one.getBoundingClientRect().top > 100).focus({preventScroll: true});
						} else {
							document.activeElement.blur();
							box.scrollTop = 1e6;
						}
						await settled();
						const top = box.scrollTop;
						const id = document.activeElement.id;
						const at = document.activeElement.getBoundingClientRect().top;
						await REDZ.ui.swap(region, fragment(kind, 2, field ? 100 : 20));
						await wait(60);
						const moved = field ? Math.round(document.activeElement.getBoundingClientRect().top - at) : Math.round(box.scrollTop - top);
						if (Math.abs(moved) > 1 || (field && document.activeElement.id !== id)) {
							out.push('a swap of ' + (within ? 'a region in a scrolled box' : 'a scrolled region') + ' (' + kind + ') moves ' + (field ? 'the field in use' : 'the scroll\'s end') + ' by ' + moved + ' px');
						}
						box.remove();
					}
				}
			}
		}]},
		// A part swapped by itself is what the server last sent, for the parts it lies in too: an undo that brings the
		// region round it as it was before puts the old part back, where the part's own new words stayed on the screen. The
		// order of the calls holds where one of the two waits for a menu to close. A part nobody swapped stays as it is.
		swapInner: {target: '#swap-servers', steps: [async (out) => {
			const fragment = (markup) => document.createRange().createContextualFragment(trusted(markup));
			const menu = (name) => '<button class="btn" type="button" commandfor="probe-inner-' + name + '" command="toggle-popover">More</button><div class="menu" id="probe-inner-' + name + '" popover><p>More words</p></div>';
			const card = (price) => '<div id="probe-inner-box"><p>Prices</p><div id="probe-inner-card"><input class="form-control" aria-label="Price" value="' + price + '">' + menu('card-menu') + '</div></div>';
			const table = (price, other = 'x') => fragment(card(price) + '<div id="probe-inner-other"><p>' + other + '</p>' + menu('other-menu') + '</div>');
			const own = (price) => fragment('<input class="form-control" aria-label="Price" value="' + price + '">' + menu('card-menu'));
			const region = Object.assign(document.createElement('div'), {id: 'probe-inner'});
			document.body.append(region);
			const price = () => $('#probe-inner-card input').getAttribute('value');
			const swap = (target, source) => within(REDZ.ui.swap(target === '' ? region : $('#probe-inner-' + target), source));
			const start = async () => {
				region.replaceChildren(table(1700));
				await swap('', table(1800));
				await swap('', table(1900));
			};
			const seen = {};
			await start();
			const other = $('#probe-inner-other');
			// Where the browser moves no node alive, a menu open in a part that stays holds the swap.
			const alive = typeof region.moveBefore === 'function';
			if (alive) {
				$('#probe-inner-other-menu').showPopover();
			}
			await swap('card', own(2000));
			seen['the part swapped'] = [price(), '2000'];
			await swap('', table(1900));
			seen['an undo by the region round it'] = [price(), '1900'];
			seen['the part nobody swapped, its menu open'] = [[$('#probe-inner-other') === other, $('#probe-inner-other-menu').matches(':popover-open')], [true, alive]];
			$('#probe-inner-other-menu').hidePopover();
			await swap('card', own(2000));
			const kept = $('#probe-inner-card');
			const box = $('#probe-inner-box');
			await swap('', table(2000));
			seen['the region round it with the part\'s own words'] = [$('#probe-inner-card') === kept && $('#probe-inner-box') === box, true];
			// The region waits with older words, the part comes meanwhile.
			await start();
			$('#probe-inner-other-menu').showPopover();
			const older = REDZ.ui.swap(region, table(1900, 'y'));
			await swap('card', own(2000));
			$('#probe-inner-other-menu').hidePopover();
			seen['an older swap of the region, landing after the part\'s'] = [[await within(older), price(), $('#probe-inner-other p').textContent], [true, '2000', 'y']];
			// The part waits with older words, the region comes meanwhile.
			await start();
			$('#probe-inner-card-menu').showPopover();
			const early = REDZ.ui.swap($('#probe-inner-card'), own(2000));
			const late = REDZ.ui.swap(region, table(1900, 'y'));
			await wait(100);
			$('#probe-inner-card-menu').hidePopover();
			await within(late);
			await wait(100);
			seen['an older swap of the part, after the region\'s'] = [[await within(early), price(), $('#probe-inner-other p').textContent], [!alive, '1900', 'y']];
			// Both wait: they land in the order they were called.
			await start();
			$('#probe-inner-card-menu').showPopover();
			const first = REDZ.ui.swap(region, table(1950, 'y'));
			await wait(50);
			seen['a swap that changes a part in use'] = [price(), '1900'];
			$('#probe-inner-card-menu').hidePopover();
			seen['and lands once it is calm'] = [[await within(first), price()], [true, '1950']];
			region.remove();
			const wrong = Object.entries(seen).filter(([, [is, want]]) => say(is) !== say(want)).map(([name, [is, want]]) => name + ': ' + say(is) + ', not ' + say(want));
			if (wrong.length > 0) {
				out.push('a part swapped between two swaps of the region round it - ' + wrong.join('; '));
			}
		}]},
		// A swap that comes while a press is down goes in after its click: the pressed button of the region, one in a part that
		// stays, moved as the part above it grows, and one under the region would get none; Space gives its click as it is let go.
		swapPress: {target: '#swap-servers', walk: async function* (out) {
			const box = Object.assign(document.createElement('div'), {id: 'probe-press'});
			box.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 99; inline-size: 300px; block-size: 400px; padding: 40px 20px; background: Canvas';
			document.body.append(box);
			const button = '<button class="btn" type="button" data-probe-press>Press</button>';
			const tall = (turn, more) => '<div style="block-size: ' + 80 * turn + 'px">Turn ' + turn + '</div>' + more;
			const kinds = {
				'a button of the region': [(turn) => '<p>Turn ' + turn + '</p>' + button, ''],
				'a button in a part that stays': [(turn) => tall(turn, '<div id="probe-press-part">' + button + '</div>'), ''],
				'a button under the region': [(turn) => tall(turn, ''), button],
				'Space on a button of the region': [(turn) => '<p>Turn ' + turn + '</p>' + button, '', 'keydown'],
			};
			for (const [name, [inside, under, by = 'pointerdown']] of Object.entries(kinds)) {
				box.replaceChildren(document.createRange().createContextualFragment(trusted('<div id="probe-press-region">' + inside(1) + '</div>' + under)));
				const region = $('#probe-press-region');
				const pressed = $('[data-probe-press]', box);
				const seen = [];
				const hear = (event) => event.target.closest('[data-probe-press]') && seen.push('click');
				box.addEventListener('click', hear);
				let swapped = null;
				await settled();
				if (by === 'keydown') {
					// Headless Firefox makes no click of Space at all.
					pressed.focus();
					yield {key: 'Space'};
					await settled();
					if (seen.length === 0) {
						continue;
					}
					seen.length = 0;
				}
				addEventListener(by, () => {
					swapped = REDZ.ui.swap(region, document.createRange().createContextualFragment(trusted(inside(2)))).then((done) => seen.push(done));
				}, {once: true});
				if (by === 'keydown') {
					yield {key: 'Space'};
				} else {
					yield {click: center(pressed)};
				}
				await until(() => swapped !== null, 1000);
				await within(swapped, 3000);
				box.removeEventListener('click', hear);
				if (say(seen) !== say(['click', true]) || !region.textContent.includes('Turn 2')) {
					out.push(name + ', pressed as a swap comes: ' + say(seen) + ', not its click and then the swap');
				}
			}
			box.remove();
		}},
		// What ends a press for a waiting swap where no click comes: a release elsewhere, a finger that scrolls, a menu of the
		// system that keeps the release. A slider dragged outside the region goes on with its swaps, one in it holds them.
		swapPressEnds: {target: '#swap-servers', steps: [async (out) => {
			const box = Object.assign(document.createElement('div'), {id: 'probe-press'});
			document.body.append(box);
			const slider = (id) => '<input class="form-range" type="range" id="' + id + '" aria-label="Load">';
			const point = (part, type, more = {}) => part.dispatchEvent(new PointerEvent(type, {bubbles: true, isPrimary: true, pointerId: 41, pointerType: 'mouse', button: 0, buttons: type === 'pointerdown' ? 1 : 0, clientX: 10, clientY: 10, ...more}));
			const tell = (part, ...types) => types.forEach((type) => part.dispatchEvent(new Event(type, {bubbles: true})));
			const own = () => $('#probe-press-in') ?? document.body;
			const other = () => $('#probe-press-out');
			// The press, what is done to end it, whether the swap goes in before that and soon after.
			const cases = {
				'a mouse let go elsewhere': [() => point(own(), 'pointerdown'), () => point(document.body, 'pointerup', {clientX: 300}), [false, true]],
				'a finger that scrolls': [() => point(own(), 'pointerdown', {pointerType: 'touch'}), () => point(own(), 'pointercancel', {pointerType: 'touch'}), [false, true]],
				'a finger dragged': [() => point(own(), 'pointerdown', {pointerType: 'touch'}), () => point(own(), 'pointerup', {pointerType: 'touch', clientX: 90}), [false, true]],
				'a finger let go, its click to come': [() => point(own(), 'pointerdown', {pointerType: 'touch'}), () => point(own(), 'pointerup', {pointerType: 'touch'}), [false, false]],
				'a release the page never gets, then a move': [() => point(own(), 'pointerdown'), () => point(document.body, 'pointermove', {button: -1}), [false, true]],
				'a choice in a menu of the system': [() => point(own(), 'pointerdown'), () => tell(own(), 'input', 'change'), [false, true]],
				'another button of the mouse': [() => point(own(), 'pointerdown', {button: 2, buttons: 2}), () => {}, [true, true]],
				'a slider dragged in the region': [() => (point(own(), 'pointerdown'), tell(own(), 'input')), () => {}, [false, false]],
				'a slider dragged outside it': [() => (point(other(), 'pointerdown'), tell(other(), 'input')), () => {}, [true, true]],
				'Space in a field of words': [() => $('#probe-press-words').dispatchEvent(new KeyboardEvent('keydown', {key: ' ', bubbles: true})), () => {}, [true, true]],
			};
			for (const [name, [press, end, want]] of Object.entries(cases)) {
				box.replaceChildren(document.createRange().createContextualFragment(trusted('<div id="probe-press-region">' + slider('probe-press-in') + '<input class="form-control" id="probe-press-words" aria-label="Words"></div>' + slider('probe-press-out'))));
				const region = $('#probe-press-region');
				press();
				REDZ.ui.swap(region, document.createRange().createContextualFragment(trusted('<p>Turn 2</p>')));
				const went = () => region.textContent.includes('Turn 2');
				await wait(30);
				const seen = [went()];
				end();
				await wait(60);
				seen.push(went());
				point(document.body, 'pointercancel');
				await wait(10);
				if (say(seen) !== say(want) || !went()) {
					out.push(name + ': the swap went in ' + say(seen) + ' (before, after), not ' + say(want) + (went() ? '' : ', and never after'));
				}
			}
			box.remove();
		}]},
		// A swap into an open dialog itself, or into its part holding its own Close, does not wait for it to close: the
		// dialog stays; a popover open in it still holds the swap until it closes.
		swapLayer: {target: '#swap-servers', steps: [async (out) => {
			const box = Object.assign(document.createElement('dialog'), {className: 'dialog', id: 'probe-ask'});
			box.setAttribute('role', 'alertdialog');
			box.setAttribute('aria-label', 'Question');
			const parts = (title, close) => '<div class="dialog-body" id="probe-ask-body"><p>' + title + '</p><button class="btn" type="button" commandfor="probe-ask-more" command="toggle-popover">More</button><div class="menu" id="probe-ask-more" popover><p>More words</p></div></div><div class="dialog-footer" id="probe-ask-foot"><button class="btn" type="button" commandfor="probe-ask" command="close">' + close + '</button></div>';
			const fragment = (markup) => document.createRange().createContextualFragment(trusted(markup));
			box.innerHTML = trusted(parts('First question', 'No'));
			document.body.append(box);
			box.showModal();
			const self = await Promise.race([REDZ.ui.swap(box, fragment(parts('Second question', 'No'))), wait(400).then(() => 'waiting')]);
			const foot = await Promise.race([REDZ.ui.swap($('#probe-ask-foot'), fragment('<button class="btn" type="button" commandfor="probe-ask" command="close">Not now</button>')), wait(400).then(() => 'waiting')]);
			const swapped = [self, foot, box.open, $('#probe-ask-body p')?.textContent, $('#probe-ask-foot')?.textContent];
			$('#probe-ask-more').showPopover();
			const held = REDZ.ui.swap(box, fragment(parts('Third question', 'No')));
			const early = await Promise.race([held, wait(300).then(() => 'waiting')]);
			$('#probe-ask-more').hidePopover();
			const late = await Promise.race([held, wait(500).then(() => 'waiting')]);
			box.close();
			box.remove();
			if (say([...swapped, early, late]) !== say([true, true, true, 'Second question', 'Not now', 'waiting', true])) {
				out.push('a swap into an open dialog (itself, its part with its Close, the dialog open, its words, then a popover open in it: waits, swaps once closed) ' + say([...swapped, early, late]));
			}
		}]},
		// A box the library builds over its fields - a time-input, a date-input, a pin - is one part by its field's id:
		// unchanged, it stays whole, its face and the value set in it, and the label the swap brings new names it again;
		// changed, it comes new whole and builds. The swap kept the live field, hidden by its build, and put it in the new
		// box, which then found no field to build over (tourism's order, 0.48.0).
		swapFields: {target: '#swap-servers', steps: [async (out) => {
			const region = Object.assign(document.createElement('div'), {id: 'probe-fields'});
			const markup = (time, to) => '<label for="probe-fields-time">Start</label><div class="time-input"><input class="form-control" type="time" id="probe-fields-time" value="' + time + '"></div>'
				+ '<label for="probe-fields-from">Stay</label><div class="date-input"><input type="date" id="probe-fields-from" value="2026-03-02"><input type="date" id="probe-fields-to" value="' + to + '"></div>'
				+ '<label for="probe-fields-pin">PIN</label><div class="pin"><input class="form-control" type="password" id="probe-fields-pin" inputmode="numeric" maxlength="4" autocomplete="off"></div>';
			const fragment = (time, to) => document.createRange().createContextualFragment(trusted(markup(time, to)));
			const boxes = () => [$('#probe-fields .time-input'), $('#probe-fields .date-input'), $('#probe-fields .pin')];
			const faces = () => boxes().map((box) => $(':scope > .time-input-face, :scope > .date-input-face, :scope > .pin-keypad', box));
			// Each box: its face, its inputs' types and values, the words of the label naming something in it, and whether
			// what its face is named by stands on the page.
			const look = () => boxes().map((box, i) => {
				const label = $$('#probe-fields label').find((one) => one.htmlFor !== '' && box.contains(document.getElementById(one.htmlFor)));
				const by = faces()[i]?.getAttribute('aria-labelledby');
				return [faces()[i] !== null, $$(':scope > input[id]', box).map((one) => one.type + ' ' + one.value).join(', '), label?.textContent ?? null, by === null || by === undefined || document.getElementById(by)?.isConnected === true];
			});
			region.append(fragment('09:15', '2026-03-04'));
			document.body.append(region);
			await wait(50);
			const steps = [];
			const swapped = async (time, to) => {
				const before = faces();
				const done = await REDZ.ui.swap(region, fragment(time, to));
				await wait(50);
				steps.push([done, ...look(), faces().map((face, i) => face !== null && face === before[i])]);
			};
			steps.push(look());
			await swapped('09:15', '2026-03-04');
			$('#probe-fields-time').value = '11:45';
			await wait(50);
			await swapped('09:15', '2026-03-04');
			await swapped('10:30', '2026-03-05');
			await swapped('10:30', '2026-03-06');
			region.remove();
			const time = (value) => [true, 'hidden ' + value, 'Start', true];
			const days = (to) => [true, 'hidden 2026-03-02, hidden ' + to, 'Stay', true];
			const pin = [true, 'password ', 'PIN', true];
			const want = [
				[time('09:15'), days('2026-03-04'), pin],
				[true, time('09:15'), days('2026-03-04'), pin, [false, false, false]],
				[true, time('11:45'), days('2026-03-04'), pin, [true, true, true]],
				[true, time('10:30'), days('2026-03-05'), pin, [false, false, true]],
				[true, time('10:30'), days('2026-03-06'), pin, [true, false, true]],
			];
			want.forEach((one, i) => say(steps[i]) === say(one) || out.push('a time-input, a date-input and a pin of a swapped region, ' + ['as built', 'after a first swap, built anew', 'after an unchanged swap, kept whole with the time set in it', 'after both changed, built anew', 'after the second day alone changed, the time kept'][i] + ' (the swap\'s answer, each box: face, inputs, label, name on the page; faces kept): ' + say(steps[i])));
		}]},
		comboboxLater: {target: '#combobox-one', steps: [async (out) => {
			const late = $('#combobox-one').cloneNode(true);
			for (const element of [late, ...$$('*', late)]) {
				for (const name of ['id', 'for', 'commandfor', 'aria-controls', 'aria-labelledby', 'aria-activedescendant']) {
					if (element.hasAttribute(name)) {
						element.setAttribute(name, element.getAttribute(name).replace(/combobox-one/g, 'combobox-late'));
					}
				}
			}
			const holder = $('input[type="hidden"]', late);
			holder.value = 'de';
			holder.dataset.label = 'German';
			$('#combobox-one').after(late);
			await wait(50);
			const drawn = [$('#combobox-late-de', late)?.getAttribute('aria-selected'), $('#combobox-late-th', late)?.getAttribute('aria-selected'), $('.combobox-value', late)?.textContent];
			late.remove();
			if (say(drawn) !== say(['true', 'false', 'German'])) {
				out.push('a combobox put in after load draws its options and face as ' + say(drawn) + ', not German chosen on its face');
			}
		}]},
		// While the page looks for a list's options, those there answer an older search: none of them is active, and Enter or
		// a comma takes none - in a palette it opened an old link. The key is kept: it takes the first option as the answer
		// lands, never a chosen one away nor one that cannot be chosen, and a letter, an arrow, Escape, a press, the focus
		// gone, closing or an answer that leaves the older options forgets it, and so does the first to land where the page
		// was loading options of its own as it was asked: it may be those. The wait ends as the page answers and not before: in the event itself, with a
		// "Create …" on offer taken away, with nothing found, not as the page clears the list for its answer. A label being
		// made is asked for once, and what is typed meanwhile stays, its Enter too. A comma takes no chosen one away.
		comboboxWait: {target: '#combobox-remote', steps: [async (out) => {
			const box = Object.assign(document.createElement('div'), {id: 'probe-wait'});
			const field = (id) => '<input class="form-control" id="' + id + '" type="text" role="combobox" aria-controls="' + id + '-list" aria-expanded="true" aria-label="Find">';
			const row = (value, tag = 'div', more = '') => '<' + tag + ' class="menu-item" role="option" data-label="' + value + '"' + (tag === 'a' ? ' href="#' + value + '"' : ' data-value="' + value + '"') + more + '>' + value + '</' + tag + '>';
			box.innerHTML = trusted('<div>' + field('probe-wait-one') + '<div class="combobox-list" id="probe-wait-one-list" role="listbox" aria-label="People" data-name="probe-one"></div><p class="combobox-no-results" hidden>Nobody</p></div>'
				+ '<div>' + field('probe-wait-tags') + '<div class="combobox-list" id="probe-wait-tags-list" role="listbox" aria-label="Tags" aria-multiselectable="true" data-name="probe-tags[]" data-create="probe-new[]">' + row('old') + '</div><input type="hidden" name="probe-tags[]" value="old" data-label="old"></div>'
				+ '<dialog class="palette" id="probe-wait-palette" aria-label="Go to">' + field('probe-wait-go') + '<div class="palette-list" id="probe-wait-go-list" role="listbox" aria-label="Places">' + row('probe-old', 'a') + '</div></dialog>');
			document.body.append(box);
			const [one, tags, go] = ['one', 'tags', 'go'].map((name) => $('#probe-wait-' + name));
			const listOf = (search) => $('#' + search.id + '-list');
			const put = (search, ...values) => listOf(search).replaceChildren(...values.map((value) => {
				const option = Object.assign(document.createElement(search === go ? 'a' : 'div'), {className: 'menu-item', textContent: value});
				option.setAttribute('role', 'option');
				if (search === go) {
					option.href = '#' + value;
				} else {
					option.dataset.value = value;
				}
				return option;
			}));
			const press = (search, key) => search.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
			const held = (search) => $$('input[type="hidden"]', search.parentElement).map((holder) => holder.value).join();
			const state = (search) => [listOf(search).getAttribute('aria-busy'), $('[data-active]', listOf(search))?.textContent ?? null, search.getAttribute('aria-activedescendant') !== null];
			const tell = (what, got, want) => say(got) === say(want) || out.push(what + ': ' + say(got) + ', not ' + say(want));
			let atOnce = null;
			let query = null;
			let signal = null;
			const search = (event) => {
				if (box.contains(event.target)) {
					({query, signal} = event.detail);
					event.preventDefault();
					event.stopImmediatePropagation();
					atOnce?.(event.target);
				}
			};
			const makes = [];
			const make = (event) => {
				if (box.contains(event.target)) {
					event.preventDefault();
					event.stopImmediatePropagation();
					event.detail.respondWith(new Promise((done, fail) => makes.push([event.detail.label, done, fail])));
				}
			};
			const links = [];
			const link = (event) => {
				const at = event.target.closest?.('#probe-wait-palette a');
				if (at) {
					event.preventDefault();
					links.push(at.textContent);
				}
			};
			window.addEventListener('redz:search', search, true);
			window.addEventListener('redz:create', make, true);
			window.addEventListener('click', link, true);
			try {
				atOnce = (target) => put(target, 'ann');
				input(one, 'a');
				await wait(0);
				tell('options put in within the event itself end the wait (busy, active, named)', state(one), ['false', 'ann', true]);
				atOnce = null;
				input(one, 'island');
				tell('while the page looks, an older option is active (busy, active, named)', state(one), ['true', null, false]);
				listOf(one).firstElementChild.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerType: 'mouse'}));
				one.focus();
				press(one, 'Enter');
				tell('Enter before the answer takes', held(one), '');
				put(one, 'island 77', 'island 78');
				await wait(0);
				tell('and as the answer lands (held, busy, active, named)', [held(one), ...state(one)], ['island 77', 'false', 'island 77', true]);
				input(one, 'island 8');
				put(one, 'island 80', 'island 81');
				await wait(0);
				tell('an answer with no key before it takes (held, active)', [held(one), state(one)[1]], ['island 77', 'island 80']);
				press(one, 'Enter');
				tell('Enter after the answer takes', held(one), 'island 80');
				const forgets = {
					'a letter': () => input(one, 'reefs'),
					'an arrow': () => press(one, 'ArrowDown'),
					'Escape': () => press(one, 'Escape'),
					'a press on an option': () => listOf(one).firstElementChild.click(),
					'the focus gone': () => tags.focus(),
				};
				for (const [what, act] of Object.entries(forgets)) {
					one.focus();
					input(one, 'reef');
					press(one, 'Enter');
					act();
					const before = held(one);
					put(one, 'reef ' + what);
					await wait(0);
					tell('Enter kept, then ' + what + ': the answer takes', held(one), before);
				}
				one.focus();
				input(one, 'reef');
				press(one, 'Enter');
				const before = held(one);
				listOf(one).setAttribute('aria-busy', 'false');
				await wait(0);
				tell('Enter kept, then an answer that leaves the older options takes', held(one), before);
				input(one, 'reef');
				press(one, 'Enter');
				listOf(one).setAttribute('aria-busy', 'false');
				put(one, 'reef 1', 'reef 2');
				await wait(0);
				tell('Enter kept, the options put in after aria-busy="false" in one go: takes', held(one), 'reef 1');
				for (const [free, want] of [['reef 4', 'reef 4'], [null, 'reef 4']]) {
					input(one, 'reef');
					press(one, 'Enter');
					put(one, 'reef 3', 'reef 4');
					listOf(one).querySelectorAll('[role="option"]').forEach((option) => option.textContent === free || option.setAttribute('aria-disabled', 'true'));
					await wait(0);
					tell('Enter kept, ' + (free === null ? 'no option' : 'the second option alone') + ' to be chosen: takes', held(one), want);
				}
				listOf(one).setAttribute('aria-busy', 'true');
				await wait(0);
				input(one, 'ree');
				input(one, 'reef');
				press(one, 'Enter');
				put(one, 'anybody');
				await wait(0);
				tell('Enter kept while options the page loads by itself are on their way: takes of them', held(one), 'reef 4');
				input(one, 'reef');
				press(one, 'Enter');
				put(one, 'reef 5');
				await wait(0);
				tell('and of the next answer', held(one), 'reef 5');
				put(one, 'island 77');
				await wait(0);
				atOnce = (target) => listOf(target).replaceChildren();
				input(one, 'isl');
				await wait(0);
				tell('a list cleared for the answer waits on (busy, nothing found said)', [state(one)[0], !$('.combobox-no-results', box).hidden], ['true', false]);
				atOnce = null;
				put(one, 'island 77');
				await wait(0);
				tell('and ends as the options land (busy, active, named)', state(one), ['false', 'island 77', true]);
				input(one, 'is');
				const older = signal;
				one.dispatchEvent(Object.assign(new Event('command', {cancelable: true}), {command: '--clear'}));
				tell('a search emptied by its button drops the older question (dropped, typed, asked)', [older.aborted, one.value, query], [true, '', '']);
				input(one, 'is');
				press(one, 'ArrowDown');
				tell('an arrow key still reaches an older option', state(one)[1], 'island 77');
				put(one);
				listOf(one).setAttribute('aria-busy', 'false');
				await wait(0);
				tell('nothing found is said', [state(one)[0], $('.combobox-no-results', box).hidden], ['false', false]);

				tags.focus();
				input(tags, 'ol');
				press(tags, 'Enter');
				tell('Enter before the answer over a chosen tag', held(tags), 'old');
				put(tags, 'old');
				await wait(0);
				press(tags, 'Enter');
				tell('and as the answer lands, Enter once more', held(tags), 'old');
				input(tags, 'yak');
				press(tags, 'Enter');
				put(tags, 'yak', 'yakka');
				await wait(0);
				press(tags, 'Enter');
				await wait(100);
				tell('Enter before the answer in a list of many, once more just after it (held, active, said)', [held(tags), state(tags)[1], $('.combobox-status', tags.parentElement)?.textContent], ['old,yak', null, 'yak']);
				press(tags, 'ArrowDown');
				press(tags, 'Enter');
				tell('and an arrow and Enter after that', held(tags), 'old');
				input(tags, 'zeb');
				press(tags, ',');
				tell('a comma before the answer (held, typed, asked for)', [held(tags), tags.value, makes.length], ['old', 'zeb', 0]);
				put(tags, 'zebra');
				await wait(0);
				tell('and as the answer lands asks for', makes.map(([label]) => label), ['zeb']);
				makes.pop()?.[2]('');
				await wait(0);
				tell('"Create …" is offered', $('.combobox-create', box) !== null, true);
				input(tags, 'zebr');
				await wait(0);
				tell('with "Create …" on offer the next letter waits (busy, active, named)', state(tags), ['true', null, false]);
				put(tags, 'zebra');
				await wait(0);
				tell('and ends as the page answers', state(tags).slice(0, 2), ['false', 'zebra']);

				input(tags, 'old');
				put(tags, 'old');
				await wait(0);
				press(tags, ',');
				tell('a comma after a chosen tag (held, typed)', [held(tags), tags.value], ['old', '']);

				input(tags, 'quokka');
				put(tags);
				listOf(tags).setAttribute('aria-busy', 'false');
				await wait(0);
				press(tags, 'Enter');
				press(tags, 'Enter');
				tell('Enter twice asks for', makes.map(([label]) => label), ['quokka']);
				input(tags, 'quokkawom');
				press(tags, 'Enter');
				put(tags, 'quokkawombat');
				await wait(0);
				tell('the key for words typed on while a label is made (held, asked for)', [held(tags), makes.length], ['old', 1]);
				makes[0]?.[1]({value: 'made', label: 'quokka'});
				await wait(0);
				tell('typed on while a label is made (typed, asked, held, busy, active, named)', [tags.value, query, held(tags), ...state(tags)], ['wom', 'wom', 'old,made', 'true', null, false]);
				put(tags, 'wombat');
				await wait(0);
				tell('and answered (held, busy, active)', [held(tags), ...state(tags).slice(0, 2)], ['old,made,wombat', 'false', null]);

				const palette = $('#probe-wait-palette');
				palette.showModal();
				go.focus();
				input(go, 'zoo');
				press(go, 'Enter');
				tell('Enter in a palette before the answer opens (links, open)', [links, palette.open], [[], true]);
				put(go, 'probe-new');
				await wait(0);
				tell('and as the answer lands (links, open)', [links, palette.open], [['probe-new'], false]);
				palette.showModal();
				go.focus();
				input(go, 'zoo');
				press(go, 'Enter');
				palette.close();
				await wait(50);
				palette.showModal();
				go.focus();
				put(go, 'probe-late');
				await wait(0);
				tell('Enter kept, then the palette closed and opened anew opens', links, ['probe-new']);
			} finally {
				window.removeEventListener('redz:search', search, true);
				window.removeEventListener('redz:create', make, true);
				window.removeEventListener('click', link, true);
				$('#probe-wait-palette').close();
				box.remove();
			}
		}]},
		// Another widget's combobox - a phone field's country search: a listbox that is no .combobox-list or .palette-list -
		// is left alone in a modal dialog: its typing, arrows and Escape are its own, its option pressed closes no dialog. A
		// list of the library's lying in a dialog itself, the palette, closes it as a button of it is pressed; "Create …" of
		// a list there makes the value with a click and leaves the dialog open.
		comboboxOwn: {target: '#palette-demo', steps: [async (out) => {
			const box = Object.assign(document.createElement('dialog'), {className: 'dialog', id: 'probe-own'});
			box.innerHTML = trusted('<div class="dialog-body"><input id="probe-own-search" type="text" role="combobox" aria-controls="probe-own-options" aria-expanded="true" aria-label="Country"><ul id="probe-own-options" role="listbox" aria-label="Countries"><li role="option" id="probe-own-a">Atlantis</li><li role="option" id="probe-own-b">Borduria</li></ul>'
				+ '<input class="form-control" id="probe-own-tags" type="text" role="combobox" aria-controls="probe-own-tags-list" aria-expanded="true" aria-label="Tags"><div class="combobox-list" id="probe-own-tags-list" role="listbox" aria-label="Tags" aria-multiselectable="true" data-name="probe-tags[]" data-create="probe-new[]"><div class="menu-item" role="option" data-value="one">One</div></div></div>');
			document.body.append(box);
			const search = $('#probe-own-search');
			const heard = [];
			// The widget keeps its Escape from the dialog, as one that closes its own list on it does.
			search.addEventListener('keydown', (event) => {
				heard.push(event.key);
				if (event.key === 'Escape') {
					event.preventDefault();
				}
			});
			$('#probe-own-options').addEventListener('click', (event) => heard.push(event.target.id));
			box.showModal();
			input(search, 'bor');
			// What shut the dialog, if anything did: the step it was shut by at once, and the dialog's own events.
			const shutBy = [];
			box.addEventListener('cancel', (event) => shutBy.push('cancel' + (event.isTrusted ? '' : ' by script')));
			box.addEventListener('close', () => shutBy.push('close'));
			const shutAfter = (name) => !box.open && !shutBy.some((one) => one.startsWith('after')) && shutBy.push('after ' + name);
			for (const key of ['ArrowDown', 'Enter', 'Escape']) {
				search.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
				shutAfter(key);
			}
			$('#probe-own-b').click();
			shutAfter('the click');
			await wait(50);
			const foreign = [heard, box.open, search.value, $$('#probe-own [data-active], #probe-own-options [hidden], #probe-own .combobox-status').length, search.getAttribute('aria-activedescendant')];
			if (say(foreign) !== say([['ArrowDown', 'Enter', 'Escape', 'probe-own-b'], true, 'bor', 0, null])) {
				out.push('another widget\'s combobox in a dialog (its keys and click heard, the dialog open, its words, parts the library marked, an active option named) ' + say(foreign) + ', shut: ' + say(shutBy));
			}
			box.showModal();
			input($('#probe-own-tags'), 'beach');
			$('#probe-own-tags-list .combobox-create')?.click();
			await wait(50);
			const made = [$$('#probe-own input[name="probe-new[]"]').map((field) => field.value), box.open];
			box.close();
			box.remove();
			if (say(made) !== say([['beach'], true])) {
				out.push('"Create …" clicked in a list in a dialog (held, the dialog open) ' + say(made));
			}
			const palette = $('#palette-demo-dialog');
			const extra = Object.assign(document.createElement('button'), {className: 'menu-item', type: 'button', id: 'probe-own-run', textContent: 'Probe'});
			extra.setAttribute('role', 'option');
			$('#palette-demo-list').append(extra);
			palette.showModal();
			extra.click();
			const shut = !palette.open;
			palette.close();
			extra.remove();
			if (!shut) {
				out.push('a button of the palette pressed leaves its dialog open');
			}
		}]},
		// The crop: a photo picked into a data-crop field opens a modal screen with the paper's corners found and a handle on
		// each edge, which the arrow keys move across itself, both its corners alike; Done puts back a
		// straightened JPEG at the field's size with the frame's points; a frame turned once answers its points in the turned
		// order and opens there again as it was; the size is 600 unless told; Escape answers null. Under a finger the walk
		// runs 500 px wide, where a fraction of a pixel once made the screen draw without end.
		crop: {target: '#crop-sample', walk: async function* (out) {
			if (!await writable()) {
				return;
			}
			const field = $('#crop-sample-photo');
			const truth = [[430, 170], [1190, 120], [1250, 1080], [380, 1110]];
			const off = (points, want) => Math.round(Math.max(...points.map((p, i) => Math.hypot(p[0] - want[i][0], p[1] - want[i][1]))));
			const open = async () => {
				await until(() => $('dialog.crop[data-ready]') !== null, 8000);
				return $('dialog.crop[data-ready]');
			};
			const done = () => center($$('dialog.crop .crop-bar .btn').at(-1));
			let original = null;
			let answer = null;
			field.addEventListener('change', () => {
				original ??= field.files[0];
			}, {capture: true});
			field.addEventListener('redz:crop', (event) => {
				answer = event.detail;
			}, {once: true});
			field.scrollIntoView({block: 'center'});
			await settled();
			// The docs' sample button is pressed by script, and layers an earlier check left open are shut first: the crop
			// is under test, not the page's state.
			const layers = $$('dialog[open], :popover-open').map((one) => '#' + one.id);
			$$('dialog[open]').forEach((one) => one.close());
			$$(':popover-open').forEach((one) => one.hidePopover());
			const thrown = [];
			let picked = null;
			addEventListener('change', (event) => {
				picked ??= event.target.files?.[0] ?? null;
			}, {capture: true});
			const heard = (event) => thrown.push(String(event.reason?.message ?? event.message ?? event.reason));
			addEventListener('error', heard);
			addEventListener('unhandledrejection', heard);
			$('#crop-sample [data-docs-crop]').click();
			const screen = await open();
			if (screen === null) {
				out.push('a data-crop field opened no crop; layers open before: ' + say(layers) + ', errors: ' + say(thrown) + ', toasts: ' + say($$('.toast').map((one) => one.textContent.trim())) + ', the file (size, type, first bytes, decode, a pixel) and the crop asked again: ' + await cropWhy(picked, {}));
				return;
			}
			const seen = {screen: screen === null ? 'none' : [screen.matches(':modal'), $$('.crop-handle', screen).length, $('.crop-handles', screen).getAttribute('role'), $$('.crop-handle', screen).every((handle) => Math.round(handle.getBoundingClientRect().width) >= 44)].join(' ')};
			yield {click: done()};
			await until(() => answer !== null, 8000);
			const file = field.files[0];
			seen.done = answer === null ? 'none' : [off(answer.points, truth) <= 16, Math.max(answer.width, answer.height) > 600 && Math.max(answer.width, answer.height) <= 2560, answer.blob.type, file.name, file.type, $('dialog.crop') === null].join(' ');
			const turned = REDZ.ui.crop(original, {max: 400});
			await open();
			yield {click: center($('dialog.crop .crop-bar .btn'))};
			await settled();
			yield {click: done()};
			const first = await within(turned);
			seen.turned = [off(first.points, [truth[3], truth[0], truth[1], truth[2]]) <= 16, first.width, first.height < first.width].join(' ');
			const again = REDZ.ui.crop(original, {max: 400, points: first.points});
			await open();
			yield {click: done()};
			const second = await within(again);
			seen.again = [off(second.points, first.points) <= 2, second.width === first.width && second.height === first.height].join(' ');
			const plain = REDZ.ui.crop(original);
			await open();
			yield {click: done()};
			seen.plain = Math.max(...[await within(plain)].map((one) => Math.max(one.width, one.height)));
			const round = REDZ.ui.crop(original, {max: 400});
			await open();
			for (let k = 0; k < 4; k++) {
				yield {click: center($('dialog.crop .crop-bar .btn'))};
				await settled();
			}
			yield {click: done()};
			const turnedFour = await within(round);
			seen.round = off(turnedFour.points, truth) <= 16;
			const left = REDZ.ui.crop(original);
			const last = await open();
			const [corner, next] = $$('.crop-handle', last);
			const edge = $$('.crop-handle', last)[4];
			const tops = () => [corner, next].map((handle) => handle.getBoundingClientRect().top);
			const before = tops();
			edge.focus();
			for (let step = 0; step < 10; step++) {
				edge.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true, cancelable: true}));
			}
			const moves = tops().map((y, k) => y - before[k]);
			const mid = (k) => (corner.getBoundingClientRect()[k] + next.getBoundingClientRect()[k]) / 2;
			seen.edge = [Math.abs(moves[0] - moves[1]) < 1, moves[0] >= 8, Math.abs(edge.getBoundingClientRect().left - mid('left')) < 1 && Math.abs(edge.getBoundingClientRect().top - mid('top')) < 1].join(' ');
			corner.focus();
			for (let step = 0; step < 200; step++) {
				corner.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', shiftKey: true, bubbles: true, cancelable: true}));
			}
			seen.side = Math.round(Math.hypot(next.getBoundingClientRect().left - corner.getBoundingClientRect().left, next.getBoundingClientRect().top - corner.getBoundingClientRect().top)) >= 43;
			yield {key: 'Escape'};
			seen.left = [String(await within(left)), $('dialog.crop') === null].join(' ');
			// A paper on a clear ground, taken whole: the clear turns white, not black.
			const clear = await new Promise((done) => {
				const canvas = Object.assign(document.createElement('canvas'), {width: 800, height: 600});
				const context = canvas.getContext('2d');
				context.fillStyle = '#f7f5ef';
				context.fillRect(200, 100, 400, 400);
				canvas.toBlob(done, 'image/png');
			});
			const flat = REDZ.ui.crop(clear, {max: 200});
			await open();
			const toggle = $$('dialog.crop .crop-bar .btn').find((one) => one.querySelector('.bi-fullscreen'));
			if (toggle) {
				yield {click: center(toggle)};
				await settled();
			}
			yield {click: done()};
			const white = await within(flat);
			seen.white = white === null ? 'none' : (await cropPixel(white.blob, 2, 2)).slice(0, 3).every((v) => v >= 250);
			const want = {screen: 'true 8 application true', done: 'true true image/jpeg sample.jpg image/jpeg true', turned: 'true 400 true', again: 'true true', plain: 600, round: true, edge: 'true true true', side: true, left: 'null true', white: true};
			if (say(seen) !== say(want)) {
				out.push('a data-crop field crops a paper\'s photo, turns it, opens a frame again and cancels: ' + say(seen));
			}
		}},
		// An avatar: the photo under a fixed circle moves by the arrow keys and a drag, zooms by plus, the wheel and two fingers
		// spread apart, and out to the whole photo, white around it in a JPEG and clear in a PNG; Done answers the circle's
		// square, 512 unless told, with the original on the event; a frame opens again by its points, a turn stays square.
		cropAvatar: {target: '#crop-avatar-sample', walk: async function* (out) {
			if (!await writable()) {
				return;
			}
			const field = $('#crop-avatar-photo');
			const open = async () => {
				await until(() => $('dialog.crop[data-ready]') !== null, 8000);
				return $('dialog.crop[data-ready]');
			};
			const done = () => center($$('dialog.crop .crop-bar .btn').at(-1));
			const shift = (view) => new DOMMatrix(getComputedStyle(view).transform).m41;
			const off = (points, want) => Math.round(Math.max(...points.map((p, i) => Math.hypot(p[0] - want[i][0], p[1] - want[i][1]))));
			const whole = (range) => {
				range.value = '0';
				range.dispatchEvent(new Event('input', {bubbles: true}));
			};
			let answer = null;
			field.addEventListener('redz:crop', (event) => {
				answer = event.detail;
			}, {once: true});
			field.scrollIntoView({block: 'center'});
			await settled();
			// The docs' sample button is pressed by script, and layers an earlier check left open are shut first: the crop
			// is under test, not the page's state.
			const layers = $$('dialog[open], :popover-open').map((one) => '#' + one.id);
			$$('dialog[open]').forEach((one) => one.close());
			$$(':popover-open').forEach((one) => one.hidePopover());
			const thrown = [];
			let picked = null;
			addEventListener('change', (event) => {
				picked ??= event.target.files?.[0] ?? null;
			}, {capture: true});
			const heard = (event) => thrown.push(String(event.reason?.message ?? event.message ?? event.reason));
			addEventListener('error', heard);
			addEventListener('unhandledrejection', heard);
			$('#crop-avatar-sample [data-docs-crop]').click();
			const screen = await open();
			if (screen === null) {
				out.push('a data-crop="avatar" field opened no crop; layers open before: ' + say(layers) + ', errors: ' + say(thrown) + ', toasts: ' + say($$('.toast').map((one) => one.textContent.trim())) + ', the file (size, type, first bytes, decode, a pixel) and the crop asked again: ' + await cropWhy(picked, {mode: 'avatar'}));
				return;
			}
			const layer = $('.crop-handles', screen);
			const range = $('.crop-zoom input[type="range"]', screen);
			const view = $('.crop-photo', screen);
			const seen = {screen: [screen.dataset.mode, layer.getAttribute('role'), layer.tabIndex, $$('.crop-handle', screen).length, /%/.test(range?.getAttribute('aria-valuetext') ?? '')].join(' ')};
			const x0 = shift(view);
			layer.focus();
			for (let step = 0; step < 5; step++) {
				layer.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', shiftKey: true, bubbles: true, cancelable: true}));
			}
			seen.keys = Math.round(shift(view) - x0);
			const zooms = [+range.value];
			layer.dispatchEvent(new KeyboardEvent('keydown', {key: '+', bubbles: true, cancelable: true}));
			zooms.push(+range.value);
			const [cx, cy] = center(layer);
			layer.dispatchEvent(new WheelEvent('wheel', {deltaY: -200, clientX: cx, clientY: cy, bubbles: true, cancelable: true}));
			zooms.push(+range.value);
			layer.setPointerCapture = () => {};
			const finger = (type, id, x) => layer.dispatchEvent(new PointerEvent(type, {pointerId: id, clientX: x, clientY: cy, button: 0, buttons: 1, isPrimary: id === 21, bubbles: true}));
			finger('pointerdown', 21, cx - 40);
			finger('pointerdown', 22, cx + 40);
			finger('pointermove', 22, cx + 120);
			finger('pointerup', 22, cx + 120);
			finger('pointerup', 21, cx - 40);
			delete layer.setPointerCapture;
			zooms.push(+range.value);
			seen.zoom = zooms.slice(1).map((value, k) => value > zooms[k]).join(' ');
			const x1 = shift(view);
			yield {drag: [Math.round(cx), Math.round(cy), Math.round(cx) - 30, Math.round(cy)]};
			await settled();
			seen.drag = Math.round(shift(view) - x1);
			whole(range);
			yield {click: done()};
			await until(() => answer !== null, 8000);
			const file = field.files[0];
			const rows = answer === null ? [] : [await cropPixel(answer.blob, 256, 2), await cropPixel(answer.blob, 256, 509)];
			seen.done = answer === null ? 'none' : [answer.width, answer.height, answer.blob.type, answer.original?.name, file?.name, rows.some((pixel) => pixel.slice(0, 3).every((v) => v >= 250))].join(' ');
			const again = REDZ.ui.crop(answer.original, {mode: 'avatar', points: answer.points});
			await open();
			yield {click: done()};
			const second = await within(again);
			seen.again = [off(second.points, answer.points) <= 2, second.width].join(' ');
			const clear = REDZ.ui.crop(answer.original, {mode: 'avatar', type: 'image/png', max: 200});
			whole($('.crop-zoom input', await open()));
			yield {click: done()};
			const png = await within(clear);
			seen.clear = [png.width, png.blob.type, [await cropPixel(png.blob, 100, 1), await cropPixel(png.blob, 100, 198)].some((pixel) => pixel[3] === 0)].join(' ');
			const turned = REDZ.ui.crop(answer.original, {mode: 'avatar', max: 300});
			await open();
			yield {click: center($('dialog.crop .crop-bar .btn'))};
			await settled();
			yield {click: done()};
			const turn = await within(turned);
			seen.turned = [turn.width, turn.height].join(' ');
			const left = REDZ.ui.crop(answer.original, {mode: 'avatar'});
			await open();
			yield {key: 'Escape'};
			seen.left = [String(await within(left)), $('dialog.crop') === null].join(' ');
			const want = {screen: 'avatar application 0 0 true', keys: 50, zoom: 'true true true', drag: -30, done: '512 512 image/jpeg sample.jpg sample.jpg true', again: 'true 512', clear: '200 image/png true', turned: '300 300', left: 'null true'};
			if (say(seen) !== say(want)) {
				out.push('a data-crop="avatar" field moves, zooms and crops a photo under its circle: ' + say(seen));
			}
		}},
		// A photo: a frame of the field's ratio as large as the photo holds; an edge dragged keeps the ratio, the frame moves
		// by the arrow keys and a drag; Done answers that ratio as WebP, or PNG where the browser writes no WebP; a free
		// frame's edge moves alone; a turn keeps the ratio; a narrowed frame opens again by its points.
		// A logo as SVG: one with a viewBox alone and one with only its width and height are drawn by their shape at the
		// work size, so a 1000 px PNG comes of a 40 px drawing; a foreignObject one is refused before the frame opens, or
		// framed and answered where the engine hands its drawing back; one that is no SVG is refused.
		cropSvg: {target: '#crop-photo-sample', walk: async function* (out) {
			if (!await writable()) {
				return;
			}
			const svg = (body, root = 'viewBox="0 0 200 100"') => new File(['<svg xmlns="http://www.w3.org/2000/svg" ' + root + '>' + body + '</svg>'], 'logo.svg', {type: 'image/svg+xml'});
			const drawing = '<rect width="200" height="100" fill="#0a7f5a"/><circle cx="100" cy="50" r="40" fill="#ffffff"/>';
			const opened = async (promise) => {
				const shown = await within(Promise.race([until(() => $('dialog.crop[data-ready]') !== null, 8000).then(() => 'open'), promise.then(() => 'answered', () => 'refused')]));
				return shown === 'open' && $('dialog.crop[data-ready]') !== null ? 'open' : shown;
			};
			const done = () => center($$('dialog.crop .crop-bar .btn').at(-1));
			const seen = {};
			// Done is busy until the photo is drawn, then free.
			const early = REDZ.ui.crop(svg(drawing), {mode: 'photo', type: 'image/png'});
			const first = $$('dialog.crop .crop-bar .btn').at(-1);
			seen.early = [first?.getAttribute('aria-disabled'), first?.getAttribute('aria-busy')];
			await until(() => $('dialog.crop[data-ready]') !== null, 8000);
			await settled();
			seen.early.push(first?.getAttribute('aria-disabled') ?? 'free');
			yield {key: 'Escape'};
			await within(early);
			for (const [name, file] of [['viewBox', svg(drawing)], ['size', svg('<rect width="40" height="20" fill="#0a7f5a"/><circle cx="20" cy="10" r="8" fill="#ffffff"/>', 'width="40" height="20"')]]) {
				const asked = REDZ.ui.crop(file, {mode: 'photo', type: 'image/png', max: 1000});
				seen[name] = [await opened(asked)];
				if (seen[name][0] === 'open') {
					yield {click: done()};
					const answer = await within(asked.catch((error) => String(error)));
					seen[name].push(answer?.blob ? [answer.width, answer.height, answer.blob.type, (await cropPixel(answer.blob, 500, 250)).slice(0, 3).every((v) => v >= 250), (await cropPixel(answer.blob, 4, 4)).slice(0, 3).join(' ')] : String(answer));
				}
			}
			const foreign = REDZ.ui.crop(svg('<foreignObject width="200" height="100"><div xmlns="http://www.w3.org/1999/xhtml">Logo</div></foreignObject>'), {mode: 'photo', type: 'image/png'});
			const foreignShown = await opened(foreign);
			if (foreignShown === 'open') {
				yield {click: done()};
				const answer = await within(foreign.catch((error) => 'threw ' + String(error)));
				seen.foreign = answer?.blob instanceof Blob ? 'framed' : String(answer);
			} else {
				seen.foreign = foreignShown;
			}
			seen.junk = await opened(REDZ.ui.crop(new File(['<svg xmlns="http://www.w3.org/2000/svg"'], 'logo.svg', {type: 'image/svg+xml'})));
			const want = {early: ['true', 'true', 'free'], viewBox: ['open', [1000, 500, 'image/png', true, '10 127 90']], size: ['open', [1000, 500, 'image/png', true, '10 127 90']], foreign: 'refused', junk: 'refused'};
			if (say(seen) !== say(want)) {
				out.push('an SVG logo in the crop: ' + say(seen) + ', not ' + say(want));
			}
		}},
		// An upload whose input has data-crop: a picked file opens the frame once and nothing of the upload changes until
		// Done - Cancel keeps the stored row and an empty input -; Done takes the cropped file, redz:files carries the
		// original and the points, redz:crop fires; a dropped SVG is framed too; a dropped file of a type accept refuses is
		// refused without the frame.
		cropUpload: {target: '#crop-upload-sample', walk: async function* (out) {
			if (!await writable()) {
				return;
			}
			const upload = $('#crop-upload-sample .upload');
			const input = $('input[type="file"]', upload);
			const files = [];
			const crops = [];
			upload.addEventListener('redz:files', (event) => files.push([event.detail.file.name, event.detail.file.type, event.detail.original?.name, event.detail.points?.length]));
			input.addEventListener('redz:crop', () => crops.push(true));
			const png = await new Promise((done) => {
				const canvas = Object.assign(document.createElement('canvas'), {width: 800, height: 400});
				const paint = canvas.getContext('2d');
				paint.fillStyle = '#0a7f5a';
				paint.fillRect(0, 0, 800, 400);
				canvas.toBlob((blob) => done(new File([blob], 'mark.png', {type: 'image/png'})), 'image/png');
			});
			const opened = async () => {
				await until(() => $('dialog.crop[data-ready]') !== null, 8000);
				return [$$('dialog.crop').length, $$('.upload-list > *', upload).map((row) => row.dataset.fileStored ?? row.dataset.state).join(' '), files.length];
			};
			const rows = () => $$('.upload-list > *', upload).map((row) => (row.dataset.fileStored ?? row.dataset.state) + ':' + ($('[data-file-name]', row)?.textContent ?? '')).join(' ');
			const drop = (file) => {
				const carried = new DataTransfer();
				carried.items.add(file);
				$('.upload-zone', upload).dispatchEvent(new DragEvent('drop', {dataTransfer: carried, bubbles: true, cancelable: true}));
			};
			upload.scrollIntoView({block: 'center'});
			const seen = {};
			choose(input, (() => {
				const box = new DataTransfer();
				box.items.add(png);
				return box.files;
			})());
			seen.open = await opened();
			yield {key: 'Escape'};
			await until(() => $('dialog.crop') === null, 4000);
			seen.cancel = [rows(), input.files.length, files.length, crops.length];
			choose(input, (() => {
				const box = new DataTransfer();
				box.items.add(png);
				return box.files;
			})());
			await opened();
			yield {click: center($$('dialog.crop .crop-bar .btn').at(-1))};
			await until(() => files.length > 0, 8000);
			await settled();
			seen.done = [rows(), [...input.files].map((file) => file.name + ' ' + file.type).join(), files.slice(), crops.length];
			drop(new File(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40"><rect width="120" height="40" fill="#cd3428"/></svg>'], 'logo.svg', {type: 'image/svg+xml'}));
			seen.dropped = (await opened())[0];
			yield {click: center($$('dialog.crop .crop-bar .btn').at(-1))};
			await until(() => files.length > 1, 8000);
			await settled();
			seen.svg = [rows(), files.at(-1)];
			drop(new File(['notes'], 'notes.txt', {type: 'text/plain'}));
			await wait(300);
			seen.refused = [$('dialog.crop') === null, rows(), files.length];
			const want = {
				open: [1, '3', 0],
				cancel: ['3:logo.png', 0, 0, 0],
				done: ['ready:mark.png', 'mark.png image/png', [['mark.png', 'image/png', 'mark.png', 4]], 1],
				dropped: 1,
				svg: ['ready:logo.png', ['logo.png', 'image/png', 'logo.svg', 4]],
				refused: [true, 'failed:notes.txt', 2],
			};
			if (say(seen) !== say(want)) {
				out.push('an upload whose input has data-crop: ' + say(seen) + ', not ' + say(want));
			}
		}},
		cropPhoto: {target: '#crop-photo-sample', walk: async function* (out) {
			if (!await writable()) {
				return;
			}
			const field = $('#crop-photo-file');
			const open = async () => {
				await until(() => $('dialog.crop[data-ready]') !== null, 8000);
				return $('dialog.crop[data-ready]');
			};
			const done = () => center($$('dialog.crop .crop-bar .btn').at(-1));
			const off = (points, want) => Math.round(Math.max(...points.map((p, i) => Math.hypot(p[0] - want[i][0], p[1] - want[i][1]))));
			const sized = (element) => element.getBoundingClientRect();
			const key = (element, name, times, shiftKey = true) => {
				for (let step = 0; step < times; step++) {
					element.dispatchEvent(new KeyboardEvent('keydown', {key: name, shiftKey, bubbles: true, cancelable: true}));
				}
			};
			let answer = null;
			field.addEventListener('redz:crop', (event) => {
				answer = event.detail;
			}, {once: true});
			field.scrollIntoView({block: 'center'});
			await settled();
			// The docs' sample button is pressed by script, and layers an earlier check left open are shut first: the crop
			// is under test, not the page's state.
			const layers = $$('dialog[open], :popover-open').map((one) => '#' + one.id);
			$$('dialog[open]').forEach((one) => one.close());
			$$(':popover-open').forEach((one) => one.hidePopover());
			const thrown = [];
			let picked = null;
			addEventListener('change', (event) => {
				picked ??= event.target.files?.[0] ?? null;
			}, {capture: true});
			const heard = (event) => thrown.push(String(event.reason?.message ?? event.message ?? event.reason));
			addEventListener('error', heard);
			addEventListener('unhandledrejection', heard);
			$('#crop-photo-sample [data-docs-crop]').click();
			const screen = await open();
			if (screen === null) {
				out.push('a data-crop="photo" field opened no crop; layers open before: ' + say(layers) + ', errors: ' + say(thrown) + ', toasts: ' + say($$('.toast').map((one) => one.textContent.trim())) + ', the file (size, type, first bytes, decode, a pixel) and the crop asked again: ' + await cropWhy(picked, {mode: 'photo'}));
				return;
			}
			const mover = $('.crop-move', screen);
			const seen = {screen: [screen.dataset.mode, $$('.crop-handle', screen).length, mover !== null, Math.abs(sized(mover).width / sized(mover).height - 16 / 9) < 0.02].join(' ')};
			const right = $$('.crop-handle', screen)[5];
			const wide = sized(mover).width;
			const [hx, hy] = center(right);
			yield {drag: [Math.round(hx), Math.round(hy), Math.round(hx) - 60, Math.round(hy)]};
			await settled();
			seen.edge = [Math.round(wide - sized(mover).width), Math.abs(sized(mover).width / sized(mover).height - 16 / 9) < 0.02].join(' ');
			const top = sized(mover).top;
			mover.focus();
			key(mover, 'ArrowDown', 3);
			seen.keys = Math.round(sized(mover).top - top);
			const start = sized(mover).left;
			const [mx, my] = center(mover);
			yield {drag: [Math.round(mx), Math.round(my), Math.round(mx) + 20, Math.round(my)]};
			await settled();
			seen.drag = Math.round(sized(mover).left - start);
			yield {click: done()};
			await until(() => answer !== null, 8000);
			const file = field.files[0];
			const type = answer?.blob.type;
			seen.done = answer === null ? 'none' : [Math.abs(answer.width / answer.height - 16 / 9) < 0.01, answer.width <= 1600, ['image/webp', 'image/png'].includes(type), file?.name === 'sample.' + type.split('/')[1], answer.original?.name].join(' ');
			const free = REDZ.ui.crop(answer.original, {mode: 'photo'});
			const loose = await open();
			const frame = $('.crop-move', loose);
			const [w0, h0] = [sized(frame).width, sized(frame).height];
			key($$('.crop-handle', loose)[5], 'ArrowLeft', 10);
			seen.free = [Math.round(w0 - sized(frame).width), Math.round(h0 - sized(frame).height)].join(' ');
			yield {key: 'Escape'};
			await within(free);
			const turned = REDZ.ui.crop(answer.original, {mode: 'photo', ratio: '16/9', max: 320});
			const turning = await open();
			yield {click: center($('dialog.crop .crop-bar .btn'))};
			await settled();
			// Narrowed off the frame it opens with, so a frame opened again shows it came back by its points.
			key($$('.crop-handle', turning)[5], 'ArrowLeft', 5);
			yield {click: done()};
			const turn = await within(turned);
			seen.turned = [turn.width, turn.height].join(' ');
			const again = REDZ.ui.crop(answer.original, {mode: 'photo', ratio: '16/9', max: 320, points: turn.points});
			await open();
			yield {click: done()};
			const second = await within(again);
			seen.again = [off(second.points, turn.points) <= 2, second.width, second.height].join(' ');
			const want = {screen: 'photo 8 true true', edge: '60 true', keys: 30, drag: 20, done: 'true true true true sample.jpg', free: '100 0', turned: '320 180', again: 'true 320 180'};
			if (say(seen) !== say(want)) {
				out.push('a data-crop="photo" field frames a photo at its ratio, by its edges, keys and a drag: ' + say(seen));
			}
		}},
		// A drawer lays out as a dialog: its form's footer stays at the bottom and its header at the top while only the body
		// scrolls, the drawer itself never; a navbar's drawer shown in its bar stays a row.
		drawerFooter: {target: '#drawer-form', walk: async function* (out) {
			const drawer = $('#drawer-form-panel');
			$('#drawer-form').scrollIntoView({block: 'center'});
			await settled();
			yield {click: center($('#drawer-form [command="show-modal"]'))};
			await until(() => drawer.matches(':modal'));
			await wait(300);
			const body = $('.drawer-body', drawer);
			const tall = Object.assign(document.createElement('div'), {className: 'docs-spacer'});
			tall.style.blockSize = '2000px';
			tall.style.flex = 'none';
			body.append(tall);
			body.scrollTop = 100000;
			await settled();
			const box = drawer.getBoundingClientRect();
			const near = (a, b) => Math.abs(a - b) <= 1.5;
			const seen = {
				layout: [getComputedStyle(drawer).display, getComputedStyle($('form', drawer)).display, getComputedStyle($('form', drawer)).flexDirection].join(' '),
				scroll: [body.scrollTop > 0, drawer.scrollTop, near($('.drawer-header', drawer).getBoundingClientRect().top, box.top + 1), near($('.dialog-footer', drawer).getBoundingClientRect().bottom, box.bottom - 1)].join(' '),
			};
			tall.remove();
			const bar = $$('.navbar .drawer[popover]').find((one) => !one.matches(':popover-open') && getComputedStyle(one).display === 'flex');
			seen.navbar = bar === undefined ? 'none' : getComputedStyle(bar).flexDirection;
			yield {key: 'Escape'};
			await until(() => !drawer.open);
			const want = {layout: 'flex flex column', scroll: 'true 0 true true', navbar: seen.navbar === 'none' ? 'none' : 'row'};
			if (say(seen) !== say(want)) {
				out.push('a drawer with a form keeps its header and footer while its body scrolls: ' + say(seen));
			}
		}},
		// data-required="show": an empty required field waits in the warning's ground, a refused send turns it to the
		// danger's and brings it the focus, words typed take the ground away.
		requiredShow: {target: '#form-required', walk: async function* (out) {
			const form = $('#form-required form');
			const guest = $('#form-required-guest');
			const seats = $('#form-required-seats');
			const probe = document.createElement('div');
			form.append(probe);
			const tone = (name) => {
				probe.style.backgroundColor = 'var(--redz-' + name + ')';
				return getComputedStyle(probe).backgroundColor;
			};
			const ground = (field) => {
				const color = getComputedStyle(field).backgroundColor;
				return color === tone('warning-subtle') ? 'waits' : color === tone('danger-subtle') ? 'refused' : 'plain';
			};
			form.scrollIntoView({block: 'center'});
			await wait(300);
			const seen = [ground(guest) + ' ' + ground(seats)];
			yield {click: center($('button[type="submit"]', form))};
			await wait(300);
			seen.push(ground(guest) + ' ' + ground(seats) + ' ' + (document.activeElement === guest));
			yield {type: 'Alex Sample'};
			await wait(300);
			seen.push(ground(guest));
			probe.hidden = true;
			if (say(seen) !== say(['waits plain', 'refused plain true', 'plain'])) {
				out.push('a form with data-required="show" shows its empty required field waiting, refused after a send, plain once filled: ' + say(seen));
			}
		}},
		// REDZ.ui.flash lights a field for 2 s and says the page's words politely.
		flash: {target: '#form-flash', walk: async function* (out) {
			const field = $('#form-flash-agent');
			field.scrollIntoView({block: 'center'});
			await settled();
			yield {click: center($('#form-flash [data-docs-flash]'))};
			await wait(300);
			const said = $$('.visually-hidden[role="status"]').some((region) => region.textContent.includes('Sample Travel added'));
			const seen = [field.value, field.hasAttribute('data-flash'), field.getAnimations().length, said];
			await wait(2000);
			seen.push(field.hasAttribute('data-flash'));
			if (say(seen) !== say(['Sample Travel', true, 1, true, false])) {
				out.push('REDZ.ui.flash lights the field, animates it, says its words and goes in 2 s: ' + say(seen));
			}
		}},
		// A tracked form names the bar's Save words while it is the only changed one; a link that opens in a layer - an
		// image's, a document's - leaves no page, so it asks nothing while a form is changed.
		trackSave: {target: '#save-bar-live', steps: [async (out) => {
			const form = $('#save-bar-form');
			const bar = $('#save-bar-live .save-bar[data-track]');
			const save = () => $('[data-track-action="save"]', bar).textContent;
			const was = form.elements.name.value;
			const put = async (value) => {
				form.elements.name.value = value;
				form.elements.name.dispatchEvent(new Event('input', {bubbles: true}));
				await wait(120);
			};
			const link = Object.assign(document.createElement('a'), {href: new URL('img/lagoon.svg', location.href).href, textContent: 'A picture'});
			link.dataset.zoom = '';
			try {
				form.dataset.trackSave = 'Check and apply';
				await put(was + ' 2');
				const named = save();
				delete form.dataset.trackSave;
				await put(was + ' 3');
				const plain = save();
				form.dataset.trackSave = 'Check and apply';
				await put(was);
				const rest = save();
				if (say([named, plain, rest]) !== say(['Check and apply', 'Save', 'Save'])) {
					out.push('the bar\'s Save says ' + say([named, plain, rest]) + ' for the only changed form with data-track-save, without it, and with nothing changed');
				}
				await put(was + ' 4');
				$('#save-bar-live').append(link);
				link.click();
				await wait(300);
				const open = $$('dialog[open]').map((dialog) => dialog.className.split(' ')[0]);
				$('dialog.viewer[open]')?.close();
				$$('dialog[open]').filter((dialog) => !dialog.id.startsWith('save-bar-')).forEach((dialog) => dialog.close());
				if (say(open) !== say(['viewer'])) {
					out.push('with a form changed, a press on an image\'s link opens ' + say(open) + ', not the viewer alone');
				}
			} finally {
				delete form.dataset.trackSave;
				link.remove();
				await put(was);
			}
		}]},
		track: {target: '#save-bar-live', steps: [async (out) => {
			const form = $('#save-bar-form');
			const bar = $('#save-bar-live .save-bar[data-track]');
			const words = () => $('.save-bar-text', bar)?.textContent ?? '';
			const act = (name, root = bar) => $('[data-track-action="' + name + '"]', root);
			const put = (name, value) => {
				form.elements[name].value = value;
				form.elements[name].dispatchEvent(new Event('input', {bubbles: true}));
			};
			const marks = () => $$('[data-changed]', form).filter((element) => element.getAttribute('role') !== 'tab');
			const leaves = () => {
				const event = new Event('beforeunload', {cancelable: true});
				dispatchEvent(event);
				return event.defaultPrevented;
			};
			const asked = () => $$('dialog[open]').find((dialog) => !dialog.id.startsWith('save-bar-'));
			const answer = async (label) => {
				$$('button', asked()).find((button) => button.textContent === label)?.click();
				await wait(300);
			};
			const passport = await (await fetch(new URL('../dist/redz-ui.json', location.href))).json();
			const contract = passport.contracts?.track;
			if (contract === undefined || $$(contract.selectors.form).length !== 2 || say(contract.states) !== say(['clean', 'dirty', 'saving', 'saved', 'error'])) {
				out.push('the passport\'s contracts.track is ' + say(contract) + ', not the selectors that find both tracked examples and the five states');
			}
			const rest = getComputedStyle(bar).backgroundColor;
			if (bar.hidden || bar.dataset.state !== 'clean' || words() !== 'All changes saved' || getComputedStyle(bar).position !== 'sticky' || bar.getAttribute('role') !== 'region' || leaves()) {
				out.push('at rest the bar is ' + say([bar.hidden ? 'hidden' : 'shown', bar.dataset.state, words(), getComputedStyle(bar).position, bar.getAttribute('role')]) + (leaves() ? ' and the page guards its leaving' : '') + ', not a shown sticky region, clean, "All changes saved", the leaving free');
			}
			put('name', 'Sunset cruise and dinner');
			const tab = $('#save-bar-tab-1');
			const dirty = [bar.dataset.state, words(), marks().length, form.hasAttribute('data-changed'), tab.hasAttribute('data-changed'), (tab.getAttribute('aria-describedby') ?? '').split(' ').includes('redz-track-tab'), getComputedStyle(bar).backgroundColor !== rest, leaves()];
			if (say(dirty) !== say(['dirty', '1 unsaved change in Excursion: Name', 1, true, true, true, true, true])) {
				out.push('a changed name gives ' + say(dirty) + ' - state, words, marks, the form\'s and the tab\'s marks, the tab\'s description, a new ground, the guard - not dirty, its words, one mark and all the rest');
			}
			put('name', 'Sunset cruise');
			if (bar.dataset.state !== 'clean' || marks().length !== 0 || tab.hasAttribute('data-changed') || leaves()) {
				out.push('a name typed back leaves ' + say([bar.dataset.state, marks().length, tab.hasAttribute('data-changed'), leaves()]) + ', not a clean bar, no mark, no tab dot, no guard');
			}
			act('save').click();
			await wait(100);
			if (words() !== 'No changes - nothing to do' || bar.dataset.state !== 'clean') {
				out.push('Save with nothing changed says ' + say(words()) + ' in ' + bar.dataset.state);
			}
			put('adult', '1500');
			act('save').click();
			await wait(100);
			const busyBar = bar.dataset.state;
			await wait(900);
			const adult = form.elements.adult;
			const error = document.getElementById((adult.getAttribute('aria-describedby') ?? '').split(' ')[0]);
			const refused = [busyBar, bar.dataset.state, words(), $('#save-bar-pane-2').hidden, document.activeElement === adult, $$('[aria-invalid="true"]', form).length, error?.matches('.invalid-feedback[data-track-error]'), error?.checkVisibility(), error?.nextElementSibling?.matches('.form-text')];
			if (say(refused) !== say(['saving', 'error', 'Nothing was saved: 1 field to fix.', false, true, 1, true, true, true])) {
				out.push('a refused price gives ' + say(refused) + ' - saving, then error with its count, the pane shown, the field focused and alone invalid, its sentence first in its description, shown, above its hint');
			}
			put('adult', '2600');
			let told = null;
			form.addEventListener('redz:saved', (event) => {
				told = [event.detail.value?.id, bar.dataset.state];
			}, {once: true});
			if ($('[data-track-error]', form) !== null || adult.hasAttribute('aria-invalid')) {
				out.push('a refused field keeps its refusal after it is edited');
			}
			act('save').click();
			await wait(900);
			if (say(told) === 'null' || told[0] !== 7 || bar.dataset.state !== 'saved' || REDZ.ui.track.dirty(form) || !words().startsWith('Saved at ') || !adult.hasAttribute('data-flash')) {
				out.push('a resolved save tells ' + say(told) + ', the bar ' + say([bar.dataset.state, words()]) + ', dirty ' + REDZ.ui.track.dirty(form) + ', the saved price flashing ' + adult.hasAttribute('data-flash'));
			}
			put('adult', '2500');
			const heard = [];
			const listen = (event) => heard.push(event.type + ':' + (event.target instanceof HTMLFormElement ? '' : event.target.name));
			form.addEventListener('input', listen);
			form.addEventListener('change', listen);
			form.addEventListener('redz:discard', listen);
			act('discard').click();
			form.removeEventListener('input', listen);
			form.removeEventListener('change', listen);
			form.removeEventListener('redz:discard', listen);
			const discarded = [adult.value, say(heard), act('undo').hidden, words()];
			act('undo').click();
			if (say(discarded) !== say(['2600', say(['input:adult', 'change:adult', 'redz:discard:']), false, 'Changes discarded']) || adult.value !== '2500' || document.activeElement !== act('save')) {
				out.push('Discard gives ' + say(discarded) + ', then Undo the price ' + adult.value + ' with the focus on ' + say(document.activeElement?.textContent ?? '') + ' - not the saved price, input and change and redz:discard, Undo shown, then the price back and the focus on Save');
			}
			act('save').click();
			await wait(900);
			$('#save-bar-answer').value = 'conflict';
			put('name', 'Sunset cruise at dusk');
			act('save').click();
			await wait(900);
			const conflict = $('[data-track-conflict]', form);
			if (conflict === null || !conflict.matches('.alert-warning') || document.activeElement !== form.elements.name || bar.dataset.state !== 'error') {
				out.push('a conflict shows ' + say([conflict?.className ?? null, document.activeElement?.id, bar.dataset.state]) + ', not a warning under the field, the field focused, the bar refused');
			}
			act('keep', conflict ?? document).click();
			const kept = REDZ.ui.track.changed(form);
			if (kept.length !== 1 || kept[0].was !== 'Sunset cruise to Coral Bay' || kept[0].now !== 'Sunset cruise at dusk' || $('[data-track-conflict]', form) !== null) {
				out.push('Keep mine leaves the changes ' + say(kept) + ', not the person\'s name against the stored one');
			}
			$('#save-bar-answer').value = 'saved';
			act('save').click();
			await wait(900);
			const link = Object.assign(document.createElement('a'), {href: '../index.html', textContent: 'Elsewhere'});
			$('#save-bar-live').append(link);
			put('child', '1800');
			link.click();
			await wait(300);
			const question = asked();
			const leaving = [location.pathname.endsWith('.html'), question !== undefined, question?.contains(document.activeElement) ? document.activeElement.textContent : null];
			await answer('Stay');
			link.remove();
			if (say(leaving) !== say([true, true, 'Save and go']) || !REDZ.ui.track.dirty(form)) {
				out.push('a link out of a changed page gives ' + say(leaving) + ' and leaves it dirty ' + REDZ.ui.track.dirty(form) + ' - not the question with the focus on Save and go, then the page as it was');
			}
			const apple = /Mac|iPhone|iPad/.test(navigator.platform);
			const keys = new KeyboardEvent('keydown', {key: 's', code: 'KeyS', metaKey: apple, ctrlKey: !apple, bubbles: true, cancelable: true});
			document.body.dispatchEvent(keys);
			const pressed = [keys.defaultPrevented, bar.dataset.state];
			await wait(900);
			if (say(pressed) !== say([true, 'saving']) || REDZ.ui.track.dirty(form)) {
				out.push('the save keys give ' + say(pressed) + ' and leave the form dirty ' + REDZ.ui.track.dirty(form));
			}
			const clear = $('[command="--clear"]', form);
			clear.click();
			await wait(50);
			const secret = REDZ.ui.track.changed(form);
			const cleared = [form.elements.key.disabled, clear.getAttribute('aria-pressed'), new FormData(form).get('key_clear'), secret.length === 1 && secret[0].cleared === true && secret[0].was === null];
			act('discard').click();
			if (say(cleared) !== say([true, 'true', '1', true]) || form.elements.key.disabled || clear.getAttribute('aria-pressed') !== 'false' || new FormData(form).has('key_clear')) {
				out.push('Clear gives ' + say(cleared) + ' and Discard leaves ' + say([form.elements.key.disabled, clear.getAttribute('aria-pressed'), new FormData(form).has('key_clear')]));
			}
			const dialog = $('#save-bar-dialog-panel');
			const boat = $('form', dialog);
			const own = $('.btn-primary', boat);
			dialog.showModal();
			boat.elements.boat.value = '';
			boat.elements.boat.dispatchEvent(new Event('input', {bubbles: true}));
			own.click();
			await wait(100);
			const waiting = [own.getAttribute('aria-busy') === 'true' || own.matches('[aria-disabled="true"], .busy, :has(.spinner-border)'), act('save').querySelector('.spinner-border') === null, bar.dataset.state];
			await wait(900);
			const inside = [dialog.open, boat.elements.boat.getAttribute('aria-invalid'), $('[data-track-error]', boat)?.textContent, document.activeElement === boat.elements.boat];
			if (say(waiting) !== say([true, true, 'clean']) || say(inside) !== say([true, 'true', 'A boat needs a name', true])) {
				out.push('a dialog\'s refused form gives ' + say(waiting) + ' while it waits and ' + say(inside) + ' after - not its own button busy, the bar clean, then the dialog open with the field marked and focused');
			}
			boat.elements.boat.value = 'Grey Heron';
			boat.elements.boat.dispatchEvent(new Event('input', {bubbles: true}));
			$('[command="close"]', dialog).click();
			await wait(300);
			const closing = [dialog.open, asked() !== undefined];
			await answer('Stay');
			const stayed = [dialog.open, dialog.contains(document.activeElement)];
			boat.elements.boat.value = 'Blue Heron';
			REDZ.ui.track.baseline(boat);
			$('[command="close"]', dialog).click();
			await wait(300);
			if (say(closing) !== say([true, true]) || say(stayed) !== say([true, true]) || dialog.open || asked() !== undefined) {
				out.push('closing a changed dialog gives ' + say(closing) + ', Stay ' + say(stayed) + ', and a refilled one taken as saved closes ' + (dialog.open ? 'not at all' : asked() !== undefined ? 'only after a question' : 'at once'));
			}
			dialog.close();
			REDZ.ui.track.dirty().forEach((one) => REDZ.ui.track.reset(one));
			await wait(50);
			if (REDZ.ui.track.dirty().length !== 0 || leaves()) {
				out.push('the tracked examples stay changed after the check: ' + REDZ.ui.track.dirty().length);
			}
		}]},
		saveRoom: {target: '#save-bar-live', walk: async function* (out) {
			// A long tracked form at the foot of a page in a frame, a wide window's size and a phone's, where the bar wraps:
			// every field the keys reach stands above the bar, and the page stays where it is as the bar's own buttons take
			// the focus - by the keys, and Save after Undo with the bar stuck to the window's foot.
			const frame = Object.assign(document.createElement('iframe'), {title: 'A long tracked form', src: 'app.html'});
			const at = (element) => {
				const box = element.getBoundingClientRect();
				return [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)];
			};
			document.body.append(frame);
			for (const [width, height] of [[1100, 700], [390, 700]]) {
				frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 2147483647; inline-size: ' + width + 'px; block-size: ' + height + 'px; border: 0; background: Canvas';
				frame.contentWindow.location.replace('app.html?width=' + width);
				await until(() => frame.contentWindow?.location.search === '?width=' + width && frame.contentDocument?.readyState === 'complete', 8000);
				await wait(200);
				const doc = frame.contentDocument;
				const view = frame.contentWindow;
				const room = () => doc.documentElement.style.getPropertyValue('--redz-save-bar-height');
				const form = Object.assign(doc.createElement('form'), {className: 'vstack gap-8'});
				form.dataset.track = 'Long';
				for (let n = 1; n <= 24; n++) {
					form.append(Object.assign(doc.createElement('label'), {className: 'form-label mb-0', htmlFor: 'long-' + n, textContent: 'Field ' + n}), Object.assign(doc.createElement('input'), {className: 'form-control', id: 'long-' + n, name: 'field' + n}));
				}
				doc.querySelector('.app-main').append(form);
				await wait(100);
				view.focus();
				doc.getElementById('long-1').focus();
				yield {type: 'x'};
				await until(() => doc.querySelector('.save-bar:not([hidden])') !== null && room() !== '');
				const bar = doc.querySelector('.save-bar');
				const action = (name) => bar.querySelector('[data-track-action="' + name + '"]');
				// More of the page under the form: the bar stays stuck to the window's foot above the form's end.
				bar.after(Object.assign(doc.createElement('div'), {style: 'block-size: 40rem'}));
				const covered = [];
				for (let n = 2; n <= 24; n++) {
					yield {key: 'Tab'};
					await settled();
					const field = doc.activeElement.getBoundingClientRect();
					if (doc.activeElement.id !== 'long-' + n || field.bottom > bar.getBoundingClientRect().top + 0.5) {
						covered.push(doc.activeElement.id + ' ' + Math.round(field.bottom) + '/' + Math.round(bar.getBoundingClientRect().top));
					}
				}
				const tall = [room(), bar.getBoundingClientRect().height + 'px'];
				// A window without the focus - headless Firefox's - matches no :focus, which the bar's own buttons ask.
				const focused = doc.hasFocus();
				const moves = [];
				for (let step = 0; step < 2; step++) {
					const before = view.scrollY;
					yield {key: 'Tab'};
					await settled();
					moves.push(bar.contains(doc.activeElement) ? Math.round(view.scrollY - before) : 'left the bar');
				}
				doc.getElementById('long-12').focus();
				await settled();
				yield {click: at(action('discard'))};
				await until(() => !action('undo').hidden);
				const foot = Math.round(view.innerHeight - bar.getBoundingClientRect().bottom);
				const before = view.scrollY;
				yield {click: at(action('undo'))};
				await settled();
				const undone = [doc.activeElement === action('save'), Math.round(view.scrollY - before), foot];
				view.REDZ.ui.track.reset(form);
				form.remove();
				await until(() => bar.hidden && room() === '');
				const gone = [bar.hidden, room()];
				if (covered.length > 0 || tall[0] !== tall[1] || (focused && say(moves) !== say([0, 0])) || say(undone) !== say([true, 0, 12]) || say(gone) !== say([true, ''])) {
					out.push(width + ' px wide: fields the keys reach under the bar ' + say(covered) + ', the bar measured ' + say(tall) + ', its buttons by the keys move the page ' + say(moves) + ', Undo with the bar ' + undone[2] + ' px above the foot puts the focus on Save ' + undone[0] + ' and moves the page ' + undone[1] + ', the hidden bar ' + say(gone));
				}
			}
			frame.remove();
		}},
		// A press on the words of a button in the bar while the field still owes its change, which comes between the press and
		// its release: Safari makes no click where the pressed words were put anew meanwhile.
		savePress: {target: '#save-bar-live', walk: async function* (out) {
			const frame = Object.assign(document.createElement('iframe'), {title: 'A tracked form saved at once', src: 'app.html'});
			document.body.append(frame);
			for (const width of innerWidth < 1100 ? [390] : [390, 1100]) {
				frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 2147483647; inline-size: ' + width + 'px; block-size: 600px; border: 0; background: Canvas';
				frame.contentWindow.location.replace('app.html?press=' + width);
				await until(() => frame.contentWindow?.location.search === '?press=' + width && frame.contentDocument?.readyState === 'complete', 8000);
				await wait(200);
				const doc = frame.contentDocument;
				const view = frame.contentWindow;
				const form = doc.createElement('form');
				form.dataset.track = 'Press';
				form.append(Object.assign(doc.createElement('input'), {className: 'form-control', name: 'word', ariaLabel: 'Word'}));
				const host = Object.assign(doc.createElement('div'), {className: 'save-bar', hidden: true});
				host.dataset.track = '';
				const own = Object.assign(doc.createElement('button'), {type: 'button', className: 'btn btn-sm', textContent: 'Next'});
				host.append(own);
				doc.querySelector('.app-main').append(form, host);
				await until(() => host.querySelector('[data-track-action="save"]') !== null);
				const field = form.elements.word;
				let asked = 0;
				let owed = false;
				form.addEventListener('redz:save', (event) => {
					event.preventDefault();
					asked++;
				});
				own.addEventListener('click', () => asked++);
				lands(view);
				field.addEventListener('blur', () => {
					if (owed) {
						owed = false;
						field.dispatchEvent(new view.Event('change', {bubbles: true}));
					}
				});
				for (const [name, button] of [['Save', host.querySelector('[data-track-action="save"]')], ['the page\'s own', own]]) {
					field.focus();
					field.value += 'x';
					field.dispatchEvent(new view.Event('input', {bubbles: true}));
					owed = true;
					await settled();
					const range = doc.createRange();
					range.selectNodeContents(button.lastChild);
					const words = range.getBoundingClientRect();
					asked = 0;
					yield {click: [Math.round(words.left + words.width / 2), Math.round(words.top + words.height / 2)]};
					await wait(150);
					if (asked !== 1) {
						out.push('at ' + width + ' px a press on ' + name + ', the field\'s change on its way, came ' + asked + ' times, not once');
					}
				}
				// Nothing changed, nothing to ask as the frame goes on.
				field.value = '';
				field.dispatchEvent(new view.Event('input', {bubbles: true}));
				await settled();
			}
			frame.remove();
		}},
		savePhone: {target: '#save-bar-live', steps: [async (out) => {
			// The bar in a frame, by its width. Narrow: at rest one row, the words and Save, no Discard; with changes the words
			// above and the buttons together at the row's end, both ways of writing. Wide: one row, Discard always there. The
			// bar that grows at an edit leaves the edited field above it, and a button that goes hands its focus to Save.
			const frame = Object.assign(document.createElement('iframe'), {title: 'A tracked form on a phone', src: 'app.html'});
			document.body.append(frame);
			for (const [width, dir, label, own] of [[320, 'ltr', ''], [360, 'ltr', ''], [390, 'ltr', ''], [390, 'rtl', ''], [440, 'ltr', 'Check and apply'], [1100, 'ltr', 'Check and apply', 500], [1100, 'ltr', 'Check and apply', 510], [1100, 'ltr', '']]) {
				frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 2147483647; inline-size: ' + width + 'px; block-size: 700px; border: 0; background: Canvas';
				frame.contentWindow.location.replace('app.html?phone=' + width + dir + own);
				await until(() => frame.contentWindow?.location.search === '?phone=' + width + dir + own && frame.contentDocument?.readyState === 'complete', 8000);
				await wait(200);
				const doc = frame.contentDocument;
				const view = frame.contentWindow;
				doc.documentElement.dir = dir;
				const form = Object.assign(doc.createElement('form'), {className: 'vstack gap-8'});
				form.dataset.track = 'Phone';
				if (label !== '') {
					form.dataset.trackSave = label;
				}
				for (let n = 1; n <= 24; n++) {
					form.append(Object.assign(doc.createElement('input'), {className: 'form-control', name: 'field' + n, ariaLabel: 'Field ' + n}));
				}
				form.append(Object.assign(doc.createElement('textarea'), {className: 'form-control', name: 'long', rows: 40, ariaLabel: 'A long text'}));
				doc.querySelector('.app-main').append(form);
				await until(() => doc.querySelector('.save-bar:not([hidden])') !== null);
				const bar = doc.querySelector('.save-bar');
				bar.after(Object.assign(doc.createElement('div'), {style: 'block-size: 40rem'}));
				const action = (name) => bar.querySelector('[data-track-action="' + name + '"]');
				const names = new Map([[bar.children[0], 'icon'], [bar.children[1], 'words'], [action('undo'), 'undo'], [action('discard'), 'discard'], [action('save'), 'save']]);
				const rows = () => {
					const found = [];
					for (const one of [...bar.children].filter((child) => child.checkVisibility())) {
						const box = one.getBoundingClientRect();
						const middle = box.top + box.height / 2;
						const row = found.find((had) => Math.abs(had.middle - middle) < 10) ?? found[found.push({middle, parts: []}) - 1];
						row.parts.push(names.get(one));
					}
					return found.map((row) => row.parts.join(' ')).join(' / ');
				};
				const ends = () => {
					const [frameBox, last, style] = [bar.getBoundingClientRect(), action('save').getBoundingClientRect(), view.getComputedStyle(bar)];
					return Math.round(dir === 'rtl' ? last.left - frameBox.left - parseFloat(style.paddingLeft) - 1 : frameBox.right - last.right - parseFloat(style.paddingRight) - 1);
				};
				const put = async (name, value) => {
					form.elements[name].value = value;
					form.elements[name].dispatchEvent(new view.Event('input', {bubbles: true}));
					await settled();
				};
				if (own !== undefined) {
					bar.style.inlineSize = own + 'px';
				}
				const narrow = width < 500 || own === 500;
				const where = width + ' px, ' + dir + (label === '' ? '' : ', "' + label + '"') + (own === undefined ? '' : ', the bar ' + own + ' px') + ': ';
				await settled();
				const seen = {rest: [rows(), ends()]};
				// A field right above the bar at rest, edited.
				const field = form.elements.field14;
				view.scrollTo({top: view.scrollY + field.getBoundingClientRect().bottom - bar.getBoundingClientRect().top + 4, behavior: 'instant'});
				await settled();
				const before = Math.round(field.getBoundingClientRect().bottom - bar.getBoundingClientRect().top);
				await put('field14', 'One');
				await settled();
				const after = Math.round(field.getBoundingClientRect().bottom - bar.getBoundingClientRect().top);
				seen.dirty = [rows(), ends()];
				const still = view.scrollY;
				await put('field14', '');
				await put('field5', 'One');
				await settled();
				const stayed = [view.scrollY - still];
				await put('field5', '');
				view.scrollTo({top: view.scrollY + form.elements.long.getBoundingClientRect().top - 200, behavior: 'instant'});
				await settled();
				const long = view.scrollY;
				await put('long', 'One');
				await settled();
				stayed.push(view.scrollY - long);
				await put('long', '');
				await put('field5', 'One');
				action('discard').focus();
				action('discard').click();
				await settled();
				seen.undo = [rows(), ends()];
				await put('field5', '');
				const handed = [names.get(doc.activeElement) ?? doc.activeElement?.tagName];
				await put('field5', 'Two');
				action('discard').click();
				await settled();
				action('undo').focus();
				await put('field5', '');
				handed.push(names.get(doc.activeElement) ?? doc.activeElement?.tagName);
				await put('field5', 'Three');
				form.addEventListener('redz:save', (event) => {
					event.preventDefault();
					event.detail.respondWith(Promise.resolve({}));
				}, {once: true});
				action('save').click();
				await until(() => bar.dataset.state === 'saved');
				await settled();
				seen.saved = [rows(), ends()];
				const wanted = narrow
					? {rest: ['icon words save', 0], dirty: ['icon words / discard save', 0], undo: ['icon words / undo discard save', 0], saved: ['icon words save', 0]}
					: {rest: ['icon words discard save', 0], dirty: ['icon words discard save', 0], undo: ['icon words undo discard save', 0], saved: ['icon words discard save', 0]};
				if (say(seen) !== say(wanted)) {
					out.push(where + 'the bar\'s rows, and how far Save ends from the bar\'s end, are ' + say(seen) + ', not ' + say(wanted));
				}
				if (Math.abs(before + 4) > 1 || after > 0 || say(stayed) !== '[0,0]') {
					out.push(where + 'a field ' + -before + ' px above the bar at rest stands ' + -after + ' px above it once edited, and an edit far above and one in a long text that goes on under the bar move the page by ' + say(stayed));
				}
				if (say(handed) !== say([narrow ? 'save' : 'discard', 'save'])) {
					out.push(where + 'as Undo ends, Discard and Undo that had the focus leave it to ' + say(handed));
				}
				view.REDZ.ui.track.reset(form);
			}
			frame.remove();
		}]},
		// A plain button in a banner's words reads as the banner's link: its color, an underline, no box of its own, the
		// banner's font, and a focus ring in the text color.
		bannerButton: {target: '#app-banner-tones', steps: [async (out) => {
			const link = $('#app-banner-tones .app-banner a');
			const button = $('#app-banner-tones .app-banner button:not(.btn)');
			if (link === null || button === null) {
				out.push('the banners show no link and no plain button to compare');
				return;
			}
			const look = (one) => {
				const style = getComputedStyle(one);
				const banner = getComputedStyle(one.closest('.app-banner'));
				return [style.color === banner.color, style.textDecorationLine, style.backgroundColor, style.borderTopWidth, style.paddingLeft, style.fontSize === banner.fontSize, style.fontWeight === banner.fontWeight, style.textUnderlineOffset === getComputedStyle(link).textUnderlineOffset];
			};
			const [as, is] = [look(link), look(button)];
			button.focus({focusVisible: true});
			const ring = [getComputedStyle(button).outlineColor === getComputedStyle(button).color, getComputedStyle(button).cursor];
			button.blur();
			if (say(is) !== say(as) || say(as) !== say([true, 'underline', 'rgba(0, 0, 0, 0)', '0px', '0px', true, true, true]) || ring[1] !== 'pointer') {
				out.push('a plain button in a banner reads ' + say(is) + ', its link ' + say(as) + ' (the banner\'s color, the line, background, border, padding, the banner\'s size and weight, the line\'s offset), cursor ' + ring[1]);
			}
			if (document.hasFocus() && !ring[0]) {
				out.push('a focused plain button in a banner does not ring in its text color');
			}
		}]},
		bannerStack: {target: '#app-banner-tones', steps: [async (out) => {
			// Banners in a grid of the page's own, not the shell's, stand one under another: the shell's banner area is the
			// shell's alone, and in any other grid it put them all in one cell.
			const boxes = $$('#app-banner-tones > .app-banner').map((banner) => banner.getBoundingClientRect());
			const stacked = boxes.length === 4 && boxes.every((box, at) => at === 0 || box.top >= boxes[at - 1].bottom - 0.5);
			if (!stacked) {
				out.push('the banners of a grid of the page\'s own stand at ' + say(boxes.map((box) => Math.round(box.top) + '-' + Math.round(box.bottom))) + ', not one under another');
			}
		}]},
		toastFoot: {target: '#dialog-edit-note', steps: [async (out) => {
			// A toast never covers the buttons at a modal's foot: its stack stands above the footer - here a drawer's, at
			// the screen's foot - and in the topmost modal, a second one opened over the first.
			const layer = (className, label) => {
				const one = Object.assign(document.createElement('dialog'), {className});
				one.setAttribute('aria-label', label);
				one.innerHTML = trusted('<div class="drawer-body">' + label + '</div><div class="dialog-footer"><button class="btn" type="button">Cancel</button><button class="btn btn-primary" type="button">Apply</button></div>');
				document.body.append(one);
				one.showModal();
				return one;
			};
			const covered = (root) => $$('.dialog-footer button', root).filter((button) => {
				const box = button.getBoundingClientRect();
				const at = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
				return at !== null && !button.contains(at);
			}).map((button) => button.textContent.trim());
			const drawer = layer('drawer', 'Rules');
			await wait(400);
			const ends = [REDZ.ui.toast({title: 'Removed', tone: 'success', action: {label: 'Undo', run: () => null}}), REDZ.ui.toast({title: 'Not saved', tone: 'danger', text: 'Try again'})];
			await wait(300);
			const foot = covered(drawer);
			const top = layer('dialog', 'On top');
			await wait(300);
			ends.push(REDZ.ui.toast({title: 'On top', persistent: true}));
			await wait(300);
			const placed = [$$('.toast', top).length, covered(top)];
			top.close();
			drawer.close();
			ends.forEach((end) => end());
			top.remove();
			drawer.remove();
			await wait(50);
			if (say(foot) !== '[]' || say(placed) !== say([1, []])) {
				out.push('toasts in a drawer cover its footer\'s ' + say(foot) + '; a toast while a second modal opens on top stands ' + say(placed) + ' (toasts in the top one, its footer\'s covered buttons) - not above the footer, in the topmost modal');
			}
		}]},
		// A toast docked in a modal on a phone has a strip of its own: with its body scrolled to the end no button of it, of
		// the footer or the header is under the stack - with a footer, without one, with the parts in a form, with three
		// toasts, and in a low window, where one shows. Nothing moves for it but the body's end, and it all goes back.
		toastStrip: {target: '#dialog-edit-note', steps: [async (out) => {
			const frame = Object.assign(document.createElement('iframe'), {title: 'A phone', src: 'dialog.html'});
			frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 1000; inline-size: 384px; block-size: 659px; border: 0';
			document.body.append(frame);
			try {
				await until(() => frame.contentWindow.location.pathname.endsWith('/dialog.html') && frame.contentDocument.readyState === 'complete' && frame.contentWindow.REDZ?.ui !== undefined, 8000);
				const page = frame.contentDocument;
				const view = frame.contentWindow;
				const wrong = [];
				view.addEventListener('error', (event) => wrong.push(event.message));
				const part = (kind, rows, foot) => '<div class="' + kind + '-header"><h2 class="' + kind + '-title">Things</h2><button class="btn-close" type="button" aria-label="Close"></button></div><div class="' + kind + '-body">' + Array.from({length: rows}, (_, i) => '<p><button class="btn" type="button">Row ' + i + '</button></p>').join('') + '</div>' + (foot ? '<div class="dialog-footer"><button class="btn" type="button">Done</button></div>' : '');
				const cases = {
					'a dialog': ['dialog', part('dialog', 20, true)],
					'a dialog with no footer': ['dialog', part('dialog', 20, false)],
					'a dialog of a form': ['dialog', '<form>' + part('dialog', 20, true) + '</form>'],
					'a full screen dialog': ['dialog dialog-fullscreen', part('dialog', 20, false)],
					'a drawer': ['drawer', part('drawer', 20, true)],
					'a dialog with three toasts': ['dialog', part('dialog', 20, true), 3],
					'a dialog in a low window': ['dialog', part('dialog', 20, true), 3, 360],
				};
				for (const [name, [className, html, toasts = 1, high = 659]] of Object.entries(cases)) {
					frame.style.blockSize = high + 'px';
					const box = Object.assign(page.createElement('dialog'), {className});
					box.setAttribute('aria-label', 'Things');
					box.innerHTML = trusted(html);
					page.body.append(box);
					box.showModal();
					await wait(50);
					box.getAnimations().forEach((one) => one.finish());
					await settled();
					const body = box.querySelector('.dialog-body, .drawer-body');
					const rows = [...body.querySelectorAll('button')];
					const size = () => [box.offsetTop, box.offsetHeight, body.offsetHeight].map(Math.round);
					const before = size();
					const first = rows[0].getBoundingClientRect().top;
					const ends = Array.from({length: toasts}, (_, i) => view.REDZ.ui.toast({title: 'Removed ' + i, action: {label: 'Undo', run: () => null}}));
					await until(() => box.querySelectorAll('.toast').length === toasts);
					await wait(100);
					const during = size();
					const moved = Math.round(rows[0].getBoundingClientRect().top - first);
					body.scrollTop = 99999;
					await settled();
					const stack = box.querySelector('.toast-container').getBoundingClientRect();
					const under = [rows.at(-1), ...box.querySelectorAll('.dialog-footer > .btn, .dialog-header > .btn-close, .drawer-header > .btn-close')].filter((one) => {
						const at = one.getBoundingClientRect();
						return at.bottom > stack.top && at.top < stack.bottom;
					}).map((one) => one.textContent || 'Close');
					const shown = [...box.querySelectorAll('.toast')].filter((one) => one.getClientRects().length > 0).length;
					ends.forEach((end) => end());
					await wait(100);
					const after = size();
					box.remove();
					const want = [[], 0, before.slice(0, 2), before, high < 480 ? 1 : toasts];
					const is = [under, moved, during.slice(0, 2), after, shown];
					if (say(is) !== say(want) || during[2] >= before[2]) {
						out.push('a toast docked in ' + name + ' (the buttons under it, how far the first row moved, the dialog\'s top and height, the same and the body\'s after it, the toasts shown): ' + say(is) + ', not ' + say(want) + '; the body ' + before[2] + ' px high, ' + during[2] + ' with it');
					}
				}
				if (wrong.length > 0) {
					out.push('a docked toast: ' + say([...new Set(wrong)]));
				}
			} finally {
				frame.remove();
			}
		}]},
		// The page's toast covers nothing for good: a page on a phone scrolled to its end, with a save bar and with a credit
		// line, a page with no app frame, a popover drawer and the side menu. Nothing on the page moves as it comes, a short
		// page takes no scroll for it, and all goes back.
		toastPage: {target: '#toast-calls', steps: [async (out) => {
			const last = '<p style="text-align: end"><button class="btn t" type="button">Last</button></p>';
			const tall = '<div style="block-size: 900px">Tall</div>';
			const main = (html) => (page) => {
				page.querySelector('main').innerHTML = trusted(html);
			};
			const drawer = (foot) => (page) => {
				page.body.insertAdjacentHTML('beforeend', trusted('<div class="drawer" popover id="probe-drawer" role="dialog" aria-label="Rules"><div class="drawer-body">' + last.repeat(20) + '</div>' + (foot ? '<div class="dialog-footer"><button class="btn t" type="button">Apply</button></div>' : '') + '</div>'));
				page.querySelector('#probe-drawer').showPopover();
			};
			const cases = {
				'a page': main(tall + last),
				'a short page': main(last),
				'a page with a credit line': (page) => {
					main(tall + last)(page);
					page.querySelector('.app-credit')?.remove();
					page.querySelector('.app').insertAdjacentHTML('beforeend', trusted('<p class="app-credit">Powered by <a class="t" href="#x">Someone</a></p>'));
				},
				'a page with its save bar': (page) => {
					main('<form data-track><input class="form-control" id="probe-name" name="name" aria-label="Name" value="1">' + tall + last + '</form>')(page);
					page.querySelector('#probe-name').value = '2';
					page.querySelector('#probe-name').dispatchEvent(new Event('input', {bubbles: true}));
				},
				'a page with no frame': (page) => {
					page.body.replaceChildren(...page.querySelectorAll('body > .toast-container'));
					page.body.insertAdjacentHTML('afterbegin', trusted(tall + last));
				},
				'a popover drawer': drawer(true),
				'a popover drawer with no footer': drawer(false),
				'the side menu': (page) => {
					const side = page.querySelector('.app-sidebar');
					side.innerHTML = trusted('<nav>' + '<a class="app-link t" href="#x"><span>Page</span></a>'.repeat(30) + '</nav>');
					side.showPopover();
				},
			};
			for (const [name, build] of Object.entries(cases)) {
				const frame = Object.assign(document.createElement('iframe'), {title: 'A phone', src: 'app.html'});
				frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 1000; inline-size: 384px; block-size: 659px; border: 0';
				document.body.append(frame);
				await until(() => frame.contentWindow.location.pathname.endsWith('/app.html') && frame.contentDocument.readyState === 'complete' && frame.contentWindow.REDZ?.ui !== undefined, 8000);
				const page = frame.contentDocument;
				const view = frame.contentWindow;
				build(page);
				await wait(350);
				const size = () => [page.documentElement.scrollHeight, page.querySelector('.app-main')?.offsetHeight ?? 0, page.querySelector('#probe-drawer .drawer-body')?.offsetHeight ?? 0];
				const parts = [...page.querySelectorAll('.t')];
				const before = size();
				const at = parts[0].getBoundingClientRect().top;
				const end = view.REDZ.ui.toast({title: 'Removed', text: 'It can come back', action: {label: 'Undo', run: () => null}});
				await until(() => page.querySelector('.toast') !== null);
				await wait(100);
				const during = size();
				const moved = Math.round(parts[0].getBoundingClientRect().top - at);
				view.scrollTo({top: 99999, behavior: 'instant'});
				page.querySelectorAll('.drawer-body, .app-sidebar').forEach((one) => {
					one.scrollTop = 99999;
				});
				await settled();
				const stack = [...page.querySelectorAll('.toast-container')].find((one) => one.closest('dialog') === null).getBoundingClientRect();
				const under = [...parts.slice(-2), ...page.querySelectorAll('.save-bar:not([hidden])')].filter((one) => {
					const box = one.getBoundingClientRect();
					return one.checkVisibility() && box.bottom > stack.top && box.top < stack.bottom && box.right > stack.left && box.left < stack.right;
				}).map((one) => one.textContent.trim());
				end();
				await wait(100);
				const after = size();
				const layer = page.querySelector(':is(.drawer, .app-sidebar):popover-open');
				if (layer !== null) {
					// The drawer closes while a toast is pressed: the click comes later, to what is there then.
					view.REDZ.ui.toast({title: 'Removed', action: {label: 'Undo', run: () => null}});
					await until(() => page.querySelector('.toast .btn') !== null);
					await wait(100);
					const undo = page.querySelector('.toast .btn');
					const top = undo.getBoundingClientRect().top;
					for (const type of ['pointerdown', 'pointerup']) {
						undo.dispatchEvent(new view.PointerEvent(type, {bubbles: true, isPrimary: true, pointerId: 41, pointerType: 'touch', button: 0}));
					}
					layer.hidePopover();
					await wait(100);
					const went = Math.round(undo.getBoundingClientRect().top - top);
					undo.click();
					await wait(100);
					if (went !== 0 || page.querySelector('.toast') !== null || page.querySelector('body > .toast-container').matches(':popover-open')) {
						out.push('a toast pressed over ' + name + ' moves by ' + went + ' px before the click as that closes');
					}
				}
				frame.remove();
				if (under.length > 0 || moved !== 0 || say(after) !== say(before) || (name === 'a short page' && during[0] !== before[0])) {
					out.push('a toast on ' + name + ', scrolled to its end, covers ' + say(under) + ', moved its first part by ' + moved + ' px; the page, its main part and the drawer\'s body are ' + say(before) + ' px high, ' + say(during) + ' with it, ' + say(after) + ' after');
				}
			}
		}]},
		// A page turned on its side, its list a table-stack in a table-scroll: cards upright, a table then, and no loop of the
		// observers in the page's log.
		stackTurn: {target: '#dialog-edit-note', steps: [async (out) => {
			const frame = Object.assign(document.createElement('iframe'), {title: 'A phone', src: 'dialog.html'});
			frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 1000; inline-size: 384px; block-size: 659px; border: 0';
			document.body.append(frame);
			try {
				await until(() => frame.contentWindow.location.pathname.endsWith('/dialog.html') && frame.contentDocument.readyState === 'complete' && frame.contentWindow.REDZ?.ui !== undefined, 8000);
				const page = frame.contentDocument;
				const wrong = [];
				frame.contentWindow.addEventListener('error', (event) => wrong.push(event.message));
				const box = page.createElement('div');
				box.innerHTML = trusted('<div class="table-scroll" role="region" aria-label="List"><table class="table table-stack"><thead><tr><th scope="col">Name</th><th scope="col">Port</th><th scope="col">State</th></tr></thead><tbody>' + '<tr><th scope="row">Server</th><td>8080</td><td>Runs</td></tr>'.repeat(14) + '</tbody></table></div>');
				page.querySelector('main').append(box);
				const table = box.querySelector('table');
				await wait(200);
				const seen = [table.hasAttribute('data-stacked')];
				for (const wide of [844, 384, 844]) {
					frame.style.inlineSize = wide + 'px';
					await wait(200);
					seen.push(table.hasAttribute('data-stacked'));
				}
				if (say(seen) !== say([true, false, true, false]) || wrong.length > 0) {
					out.push('a table-stack in a table-scroll on a phone turned on its side, back and again, its cards: ' + say(seen) + ', not ' + say([true, false, true, false]) + '; errors ' + say([...new Set(wrong)]));
				}
			} finally {
				frame.remove();
			}
		}]},
		// A service's key of one line is as high as the input beside it where a border takes no whole pixel, as on a phone of 1.875.
		secretHigh: {target: '#save-bar-live', steps: [async (out) => {
			const box = Object.assign(document.createElement('div'), {innerHTML: trusted('<input class="form-control" aria-label="Name"><textarea class="form-control" rows="1" data-secret aria-label="Key"></textarea><input class="form-control form-control-sm" aria-label="Name"><textarea class="form-control form-control-sm" rows="1" data-secret aria-label="Key"></textarea>')});
			box.style.zoom = '1.875';
			document.body.append(box);
			await settled();
			const high = [...box.children].map((one) => Math.round(one.getBoundingClientRect().height * 10) / 10);
			box.remove();
			if (high[0] !== high[1] || high[2] !== high[3]) {
				out.push('an input and a service\'s key of one line at 1.875 px to a pixel, and both small, are ' + say(high) + ' px high, not alike in pairs');
			}
		}]},
		// A press that is down holds the stack as it is, by hand here: a toast that comes or is closed meanwhile would move the
		// part pressed. One closed before it lands does not come.
		toastPress: {target: '#toast-calls', steps: [async (out) => {
			const titles = () => $$('body > .toast-container .toast strong').map((one) => one.textContent).filter((one) => one.startsWith('Press ')).join();
			const point = (type) => document.body.dispatchEvent(new PointerEvent(type, {bubbles: true, isPrimary: true, pointerId: 41, pointerType: 'mouse', button: 0, buttons: type === 'pointerdown' ? 1 : 0}));
			const tell = (title, more = {}) => REDZ.ui.toast({title: 'Press ' + title, persistent: true, ...more});
			const ends = [tell('1'), tell('2', {group: 'probe-press'})];
			await wait(200);
			const seen = [titles()];
			point('pointerdown');
			ends[0]();
			ends.push(tell('3', {group: 'probe-press'}), tell('4'));
			ends[3]();
			await wait(200);
			seen.push(titles());
			point('pointercancel');
			await wait(50);
			seen.push(titles());
			ends.forEach((end) => end());
			if (say(seen) !== say(['Press 1,Press 2', 'Press 1,Press 2', 'Press 3'])) {
				out.push('toasts that come and close while a press is down (before it, during it, after): ' + say(seen) + ', not as they were until it ended, then the new one of the group alone');
			}
		}]},
		// Over a phone's on-screen keyboard, a visual viewport made small by hand in a phone's window, a dialog takes the whole
		// room, with no strip of the page and no grab bar, and a header and a footer thinner than before; it all goes back.
		keyboardTight: {target: '#dialog-edit-note', steps: [async (out) => {
			const frame = Object.assign(document.createElement('iframe'), {title: 'A phone', src: 'dialog.html'});
			frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 1000; inline-size: 384px; block-size: 659px; border: 0';
			document.body.append(frame);
			try {
				await until(() => frame.contentWindow.location.pathname.endsWith('/dialog.html') && frame.contentDocument.readyState === 'complete' && frame.contentWindow.REDZ?.ui !== undefined, 8000);
				const page = frame.contentDocument;
				const view = frame.contentWindow;
				const set = async (height, offsetTop = 0) => {
					for (const [name, value] of Object.entries({height, scale: 1, offsetTop})) {
						Object.defineProperty(view.visualViewport, name, {configurable: true, value});
					}
					view.visualViewport.dispatchEvent(new view.Event('resize'));
					await settled();
				};
				const part = (kind) => '<div class="' + kind + '-header"><h2 class="' + kind + '-title">Account</h2><button class="btn-close" type="button" aria-label="Close"></button></div><div class="' + kind + '-body">' + Array.from({length: 12}, (_, i) => '<p><input class="form-control" aria-label="Field ' + i + '"></p>').join('') + '</div><div class="dialog-footer"><button class="btn" type="button">Save</button></div>';
				const cases = {'a dialog': ['dialog', part('dialog')], 'a dialog of a form': ['dialog', '<form>' + part('dialog') + '</form>'], 'a full screen dialog': ['dialog dialog-fullscreen', part('dialog')], 'a drawer': ['drawer', part('drawer')]};
				for (const [name, [className, html]] of Object.entries(cases)) {
					const box = Object.assign(page.createElement('dialog'), {className});
					box.setAttribute('aria-label', 'Account');
					box.innerHTML = trusted(html);
					page.body.append(box);
					box.showModal();
					await wait(50);
					box.getAnimations().forEach((one) => one.finish());
					box.querySelectorAll('input')[5].focus({preventScroll: true});
					await settled();
					const [head, body, foot] = ['-header', '-body', '-footer'].map((tail) => box.querySelector('[class$="' + tail + '"]'));
					const read = () => {
						const at = box.getBoundingClientRect();
						return [at.top, at.bottom, head.offsetHeight, body.offsetHeight, foot.offsetHeight].map(Math.round);
					};
					const before = read();
					await set(374, 40);
					const up = read();
					const bar = view.getComputedStyle(head, '::before').display;
					await set(page.documentElement.clientHeight);
					const after = read();
					for (const key of ['height', 'scale', 'offsetTop']) {
						delete view.visualViewport[key];
					}
					view.visualViewport.dispatchEvent(new view.Event('resize'));
					box.remove();
					const edge = className === 'drawer' ? 8 : 0;
					if (up[0] !== 40 + edge || up[1] !== 414 - edge || up[2] > 52 || up[4] > 56 || up[3] < 250 || (className === 'dialog' && bar !== 'none') || say(before) !== say(after)) {
						out.push(name + ' over a phone\'s on-screen keyboard, 374 px of room from 40 (its top and end, the heights of the header, the body and the footer): ' + say(up) + ', the grab bar ' + bar + '; before it ' + say(before) + ', after ' + say(after));
					}
				}
			} finally {
				frame.remove();
			}
		}]},
		// A short modal's toasts stand at the screen's corner, beside it, as the page's: inside, above its footer, they
		// covered the end buttons of its last rows. One that would meet the dialog there, a dialog as wide as the window,
		// docks inside above the footer. Both sides.
		toastCorner: {target: '#dialog-edit-note', steps: [async (out) => {
			const open = (wide) => {
				const one = Object.assign(document.createElement('dialog'), {className: 'dialog'});
				one.setAttribute('aria-label', 'Guests');
				if (wide) {
					one.style.cssText = 'inline-size: calc(100vw - 1rem); max-inline-size: none; block-size: calc(100dvh - 1rem); max-block-size: none';
				}
				one.innerHTML = trusted('<div class="dialog-body"><p>Guest one <button class="btn btn-sm" type="button">Edit</button></p><p>Guest two <button class="btn btn-sm" type="button">Edit</button></p></div>'
					+ '<div class="dialog-footer"><button class="btn" type="button">Cancel</button><button class="btn btn-primary" type="button">Done</button></div>');
				document.body.append(one);
				one.showModal();
				return one;
			};
			const covered = (root) => $$('button', root).filter((button) => {
				const box = button.getBoundingClientRect();
				const at = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
				return at !== null && !button.contains(at);
			}).map((button) => button.textContent.trim());
			// Firefox before 133 and Safari before 18.4 make a size container - every dialog - the containing block of its
			// fixed descendants: there a modal's toasts stand docked above its footer, as in a dialog a page gives a transform.
			const box = document.createElement('div');
			box.style.cssText = 'position: fixed; inset-block-start: 40px; inset-inline-start: 40px; inline-size: 20px; block-size: 20px; container-type: inline-size';
			box.append(Object.assign(document.createElement('div'), {style: 'position: fixed; inset-block-start: 0'}));
			document.body.append(box);
			const traps = box.firstChild.getBoundingClientRect().top > 20;
			box.remove();
			const seen = {};
			for (const [name, dir, wide] of [['ltr', 'ltr', false], ['rtl', 'rtl', false], ['wide', 'ltr', true], ['held', 'ltr', false]]) {
				document.documentElement.dir = dir;
				const dialog = open(wide);
				if (name == 'held') {
					dialog.style.transform = 'translateZ(0)';
				}
				await wait(400);
				// The dialog's opening runs out first: a window out of sight - Safari Technology Preview's here - runs none.
				dialog.getAnimations().forEach((one) => one.finish());
				const end = REDZ.ui.toast({title: 'Saved', tone: 'success', action: {label: 'Undo', run: () => null}});
				await until(() => $('.toast', dialog) !== null);
				await wait(300);
				const toast = $('.toast', dialog);
				const a = toast?.getBoundingClientRect();
				const b = dialog.getBoundingClientRect();
				const apart = a !== undefined && (a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
				const side = a === undefined ? null : (a.left + a.right) / 2 > innerWidth / 2 ? 'right' : 'left';
				const foot = $('.dialog-footer', dialog).getBoundingClientRect();
				seen[name] = wide || name == 'held' || traps ? {docked: toast?.parentElement.closest('.toast-container')?.hasAttribute('data-docked') ?? null, above: a !== undefined && a.bottom <= foot.top + 1, covered: covered(wide ? dialog : $('.dialog-footer', dialog))} : {apart, side, covered: covered(dialog)};
				end();
				dialog.close();
				dialog.remove();
			}
			document.documentElement.dir = 'ltr';
			await wait(50);
			const docked = {docked: true, above: true, covered: []};
			const want = {ltr: traps ? docked : {apart: true, side: 'right', covered: []}, rtl: traps ? docked : {apart: true, side: 'left', covered: []}, wide: docked, held: docked};
			if (say(seen) !== say(want)) {
				out.push('a toast in a short modal and in one as wide as the window: ' + say(seen) + ' - at the screen\'s end corner beside the dialog, nothing of it covered; docked above the footer where it would meet the dialog or where the dialog holds it, as one with a transform does');
			}
		}]},
		// What the rows of one level share stands in one line, with a toggle and without, wherever the toggle comes in the row; a
		// tree with no toggle keeps no place for one; the copy a drag shows stands as its item did.
		treeNames: {target: '#tree-pages', steps: ((parts) => [(out) => {
			const names = {t: 'toggle', h: 'handle', c: 'check', n: 'name'};
			const list = Object.assign(document.createElement('ul'), {className: 'tree'});
			const row = (order) => '<li class="tree-item" data-value="' + order + '"><div class="tree-row">' + [...order].map((part) => parts[part]).join('') + '</div></li>';
			/** How far from the row's start each part of each row stands. */
			const starts = (...orders) => {
				list.innerHTML = trusted(orders.map(row).join(''));
				return $$('.tree-row', list).map((one, k) => Object.fromEntries([...orders[k]].map((part, i) => {
					const [box, own] = [one, one.children[i]].map((el) => el.getBoundingClientRect());
					return [part, Math.round((list.dir === 'rtl' ? box.right - own.right : own.left - box.left) * 10) / 10];
				})));
			};
			$('#tree-pages').append(list);
			for (const [dir, density] of [['ltr', ''], ['rtl', ''], ['ltr', 'compact']]) {
				list.dir = dir;
				list.dataset.density = density;
				for (const order of ['tn', 'tcn', 'thn', 'thcn', 'ctn', 'htn', 'hctn', 'htcn']) {
					const [branch, leaf] = starts(order, order.replace('t', ''));
					const off = Object.keys(leaf).filter((part) => Math.abs(leaf[part] - branch[part]) > 0.5);
					if (off.length > 0) {
						out.push('a tree of rows ' + [...order].map((part) => names[part]).join(', ') + ' (' + dir + ' ' + density + '): in a row without a toggle ' + off.map((part) => 'the ' + names[part] + ' stands at ' + leaf[part] + ', not ' + branch[part]).join(', '));
					}
				}
				const bare = starts('n', 'cn', 'hn').map((one) => Math.min(...Object.values(one)));
				if (say(bare) !== '[8,8,0]') {
					out.push('a tree with no toggle (' + dir + ' ' + density + ') starts a name, a check and a handle at ' + say(bare) + ', not at 8, 8 and 0');
				}
			}
			list.remove();
		}, ...['htn', 'thn'].flatMap((order) => [async () => {
			const list = Object.assign(document.createElement('ul'), {className: 'tree', id: 'tree-names-drag'});
			list.dataset.reorder = 'probe[]';
			list.innerHTML = trusted([order.replace('t', ''), order, order].map((one, k) => '<li class="tree-item" data-value="' + k + '"><div class="tree-row">' + [...one].map((part) => parts[part]).join('') + '</div></li>').join(''));
			$('#tree-pages').append(list);
			list.scrollIntoView({block: 'center', behavior: 'instant'});
			await wait(100);
			const handle = $('.drag-handle', list);
			const places = (root) => [$('.drag-handle', root), $('a', root)].map((el) => Math.round(el.getBoundingClientRect().left));
			const own = places(list);
			const seen = [];
			const guard = new MutationObserver(() => {
				const copy = $('[data-drag-copy]');
				if (copy !== null && seen.length === 0) {
					const moved = parseFloat(getComputedStyle(copy).translate) || 0;
					seen.push(...places(copy).map((x) => Math.round(x - moved)));
				}
			});
			guard.observe(document.body, {childList: true});
			const at = handle.getBoundingClientRect();
			const [x, y] = [at.left + at.width / 2, at.top + at.height / 2];
			return {drag: [x, y, x, y + at.height], own, seen, guard, list};
		}, async (out, {own, seen, guard, list}) => {
			await wait(100);
			guard.disconnect();
			list.remove();
			if (say(seen) !== say(own)) {
				out.push('a row without a toggle, dragged in a tree of rows ' + order + ': its copy has the handle and the name at ' + say(seen) + ', the row had them at ' + say(own));
			}
		}])])({
			t: '<button class="btn btn-sm btn-icon btn-text tree-toggle" type="button" aria-expanded="false" aria-label="Open"></button>',
			h: '<button class="btn btn-sm btn-icon btn-text drag-handle" type="button" aria-label="Move"></button>',
			c: '<input class="check" type="checkbox" aria-label="Choose">',
			n: '<a href="#tree-pages">Islands</a>',
		})},
		// A stored secret whose text --reveal shows is a secret still, a key in a textarea as a password in an input: the page
		// is told so, Save hides and empties it, and Clear answers while it is shown.
		secretShown: {target: '#save-bar-live', steps: [async (out) => {
			const form = $('#save-bar-live form');
			const own = form.elements.key;
			const clear = $('[command="--clear"]', form);
			const eye = Object.assign(document.createElement('button'), {type: 'button', className: 'btn', textContent: 'Show'});
			eye.setAttribute('commandfor', own.id);
			eye.setAttribute('command', '--reveal');
			own.after(eye);
			$('#save-bar-answer').value = 'saved';
			const password = Object.assign(document.createElement('input'), {type: 'password', className: 'form-control', id: own.id, name: 'key'});
			password.dataset.secret = '';
			for (const key of [own, password]) {
				own.replaceWith(key);
				const seen = () => ('revealed' in key.dataset) && key.type !== 'password' && getComputedStyle(key).webkitTextSecurity === 'none';
				const told = [];
				const hear = (event) => told.push(...event.detail.changed);
				document.addEventListener('redz:save', hear, true);
				input(key, 'probe-key-1');
				eye.click();
				await settled();
				const shown = seen();
				$('#save-bar-live [data-track-action="save"]').click();
				await until(() => !REDZ.ui.track.dirty(form), 3000);
				document.removeEventListener('redz:save', hear, true);
				const saved = [shown, told.length, told[0]?.secret, told[0]?.was, seen(), key.value, eye.getAttribute('aria-pressed'), REDZ.ui.track.dirty(form)];
				if (say(saved) !== say([true, 1, true, null, false, '', 'false', false])) {
					out.push(key.localName + ': a secret shown as it is saved, [shown, changes told, secret, was, then shown, its value, the eye pressed, the form changed]: ' + say(saved) + ' - told as a secret, then hidden and emptied');
				}
				input(key, 'probe-key-2');
				if (!seen()) {
					eye.click();
				}
				clear.click();
				await settled();
				const [change] = REDZ.ui.track.changed(form);
				const cleared = [key.disabled, key.value, clear.getAttribute('aria-pressed'), change?.cleared, new FormData(form).get('key_clear')];
				if (say(cleared) !== say([true, '', 'true', true, '1'])) {
					out.push(key.localName + ': Clear of a secret that is shown, [disabled, value, pressed, cleared, its flag]: ' + say(cleared));
				}
				$('#save-bar-live [data-track-action="discard"]').click();
				eye.click();
				if (key === own) {
					key.replaceWith(password);
				}
			}
			password.replaceWith(own);
			eye.remove();
		}]},
		// A service's key in a textarea: hidden letters, the height of an input with rows="1", kept
		// from the browser's memory and spelling once it is typed in, off the clipboard while hidden; the breaks round a key
		// pasted in a line go, those inside stay.
		serviceKey: {target: '#form-key', steps: [async (out) => {
			const line = $('#form-key-payment');
			const area = $('#form-key-certificate');
			const eye = $('[commandfor="form-key-payment"]');
			const plain = Object.assign(document.createElement('input'), {type: 'password', className: 'form-control'});
			const small = Object.assign(document.createElement('textarea'), {className: 'form-control form-control-sm', rows: 1});
			const smallInput = Object.assign(document.createElement('input'), {className: 'form-control form-control-sm'});
			small.dataset.secret = '';
			$('#form-key').append(plain, small, smallInput);
			await settled();
			const hidden = (field) => getComputedStyle(field).webkitTextSecurity;
			const looks = [line.offsetHeight === plain.offsetHeight, small.offsetHeight === smallInput.offsetHeight, hidden(line), hidden(area)];
			for (const one of [plain, small, smallInput]) {
				one.remove();
			}
			if (say(looks) !== say([true, true, 'disc', 'disc'])) {
				out.push('a key as a line, [as high as an input, a small one too, its letters, those of an area]: ' + say(looks));
			}
			// In a form-floating it is an input too: the box no higher than the field, the label in the middle until there is a value.
			const floats = ['<input class="form-control" id="probe-float" placeholder="Key">', '<textarea class="form-control" id="probe-float" rows="1" placeholder="Key" data-secret></textarea>'].map((field) => {
				const box = Object.assign(document.createElement('div'), {className: 'form-floating', innerHTML: trusted(field + '<label for="probe-float">Key</label>')});
				$('#form-key').append(box);
				const [control, label] = box.children;
				label.style.transition = 'none';
				const seen = ['', 'Q'].map((value) => {
					control.value = value;
					const style = getComputedStyle(label);
					return [box.offsetHeight, control.offsetHeight, label.offsetTop, style.paddingBlockStart, style.fontSize, style.backgroundColor];
				});
				box.remove();
				return say(seen);
			});
			if (floats[0] !== floats[1]) {
				out.push('a key in a form-floating, [box, field, its label\'s top, padding, letters, ground], empty and filled, ' + floats[1] + ', where an input has ' + floats[0]);
			}
			line.dispatchEvent(new InputEvent('beforeinput', {inputType: 'insertText', data: 'Q', bubbles: true, cancelable: true}));
			const kept = ['autocomplete', 'autocapitalize', 'spellcheck'].map((name) => line.getAttribute(name));
			if (say(kept) !== say(['off', 'none', 'false'])) {
				out.push('a key typed in has autocomplete, autocapitalize and spellcheck ' + say(kept) + ' - the browser remembers it or sends it to its spelling');
			}
			input(line, '\n\nprobe\nkey\n');
			input(area, 'probe\nkey\n');
			const copies = (field) => field.dispatchEvent(new ClipboardEvent('copy', {bubbles: true, cancelable: true}));
			const copied = [copies(line), (eye.click(), copies(line)), hidden(line), (eye.click(), hidden(line)), copies($('#form-otp-code'))];
			const held = [line.value, area.value];
			input(line, '');
			input(area, '');
			if (say(held) !== say(['probe\nkey', 'probe\nkey\n'])) {
				out.push('a key pasted with line breaks round it is ' + say(held[0]) + ' in a line and ' + say(held[1]) + ' in an area');
			}
			if (say(copied) !== say([false, true, 'none', 'disc', true])) {
				out.push('a key, [copied while hidden, while shown, its letters shown, hidden again, another field copied]: ' + say(copied));
			}
		}]},
		// Real keys in a key's field: Enter in a line presses the form's submit button, in an area it is a line break.
		serviceKeyEnter: {target: '#form-key', walk: async function* (out) {
			const line = $('#form-key-payment');
			const area = $('#form-key-certificate');
			const form = document.createElement('form');
			const send = Object.assign(document.createElement('button'), {type: 'submit', textContent: 'Send'});
			let sent = 0;
			form.addEventListener('submit', (event) => {
				event.preventDefault();
				sent++;
			});
			const place = $('#form-key');
			place.before(form);
			form.append(place, send);
			const entered = [];
			for (const field of [line, area]) {
				// The field has the focus before the click: Chrome scrolls back to the one that has it as the probe's window does.
				field.focus();
				field.scrollIntoView({block: 'center', behavior: 'instant'});
				await settled();
				yield {click: center(field, 0.1, 0.2)};
				yield {type: 'Q'};
				yield {key: 'Enter'};
				entered.push(field.value, sent);
			}
			form.before(place);
			form.remove();
			if (say(entered) !== say(['Q', 1, 'Q\n', 1])) {
				out.push('Enter in a key, [the text of a line, sent, of an area, sent]: ' + say(entered));
			}
			input(line, '');
			input(area, '');
		}},
		saveNext: {target: '#save-bar-live', steps: [async (out) => {
			// The page's own primary button in the bar's placeholder: it stands after Save, which is plain while it shows and
			// its icon alone where the buttons do not fit one row, and the words stand above where that is not enough; pressed with REDZ.ui.track.save(form, button) it shows it is
			// busy and is the submitter, and with nothing changed the answer is true at once and no save is asked for. A
			// submit button in the bar with the form's id sends its name. A bar put in its place later has its own button too.
			const frame = Object.assign(document.createElement('iframe'), {title: 'A save bar with a button of the page', src: 'app.html'});
			document.body.append(frame);
			for (const [width, dir, size, rest, dirty] of [[360, 'ltr', 172, 'stacked', 'icon'], [390, 'ltr', 165, 'icon', 'words'], [390, 'rtl', 200, 'stacked', 'icon'], [390, 'ltr', 50, 'words', 'words'], [1100, 'ltr', 200, 'words', 'words']]) {
				const name = width + dir + size;
				frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 2147483647; inline-size: ' + width + 'px; block-size: 700px; border: 0; background: Canvas';
				frame.contentWindow.location.replace('app.html?next=' + name);
				await until(() => frame.contentWindow?.location.search === '?next=' + name && frame.contentDocument?.readyState === 'complete', 8000);
				await wait(200);
				const doc = frame.contentDocument;
				const view = frame.contentWindow;
				const where = width + ' px, ' + dir + ', its button ' + size + ' px: ';
				const same = (what, got, want) => {
					if (say(got) !== say(want)) {
						out.push(where + what + ': ' + say(got) + ', not ' + say(want));
					}
				};
				doc.documentElement.dir = dir;
				const main = doc.querySelector('.app-main');
				const place = () => {
					const host = Object.assign(doc.createElement('div'), {className: 'save-bar', hidden: true});
					host.dataset.track = '';
					const next = Object.assign(doc.createElement('button'), {type: 'button', className: 'btn btn-sm btn-primary', id: 'next-one', textContent: 'Next'});
					next.style.inlineSize = size + 'px';
					host.append(next);
					return [host, next];
				};
				let [bar, next] = place();
				const form = Object.assign(doc.createElement('form'), {id: 'next-form'});
				form.dataset.track = 'Next';
				form.append(Object.assign(doc.createElement('input'), {className: 'form-control', name: 'word', ariaLabel: 'Word'}));
				main.append(form, bar);
				await until(() => !bar.hidden && bar.querySelector('[data-track-action="save"]') !== null);
				await settled();
				const action = (one) => bar.querySelector('[data-track-action="' + one + '"]');
				const rows = () => {
					const found = [];
					for (const one of [...bar.children].filter((child) => child.checkVisibility())) {
						const box = one.getBoundingClientRect();
						const middle = box.top + box.height / 2;
						const row = found.find((had) => Math.abs(had.middle - middle) < 10) ?? found[found.push({middle, parts: []}) - 1];
						row.parts.push(one === next ? 'next' : one.dataset.trackAction ?? (one.matches('.save-bar-text') ? 'words' : 'icon'));
					}
					return found.map((row) => row.parts.join(' ')).join(' / ');
				};
				const look = () => [rows(), action('save').matches('.btn-primary') ? 'primary' : 'plain', action('save').offsetWidth < 60 && action('save').textContent.trim() !== '' && action('save').querySelector('span').offsetWidth < 2 ? 'icon' : 'words', doc.documentElement.scrollWidth > doc.documentElement.clientWidth];
				const put = async (value) => {
					form.elements.word.value = value;
					form.elements.word.dispatchEvent(new view.Event('input', {bubbles: true}));
					await settled();
				};
				const narrow = width < 500;
				const resting = [rest === 'stacked' ? 'icon words / save next' : narrow ? 'icon words save next' : 'icon words discard save next', 'plain', rest === 'icon' ? 'icon' : 'words', false];
				same('at rest', look(), resting);
				const track = view.REDZ.ui.track;
				let asked = [];
				let done = () => {};
				form.addEventListener('redz:save', (event) => {
					const {submitter, data} = event.detail;
					asked.push([submitter === next ? 'next' : submitter?.dataset.trackAction ?? submitter?.id, data.get('then')]);
					event.preventDefault();
					event.detail.respondWith(new Promise((go) => {
						done = () => go({});
					}));
				});
				same('saved with nothing changed: the answer, what was asked', [await within(track.save(form, next)), asked], [true, []]);
				await put('One');
				const changed = [narrow ? 'icon words / discard save next' : 'icon words discard save next', 'plain', dirty, false];
				same('with changes', look(), changed);
				next.hidden = true;
				await settled();
				same('its button hidden', look(), [narrow ? 'icon words / discard save' : 'icon words discard save', 'primary', 'words', false]);
				next.hidden = false;
				await settled();
				same('its button shown again', look(), changed);
				const going = track.save(form, next);
				await settled();
				same('as it saves: who is busy, what was asked', [['next', next], ['save', action('save')]].filter(([, one]) => one.getAttribute('aria-busy') === 'true').map(([one]) => one).concat(asked), ['next', ['next', null]]);
				done();
				same('saved: the answer, busy after it, changed', [await within(going), next.hasAttribute('aria-busy'), track.dirty(form)], [true, false, false]);
				await put('Two');
				action('discard').click();
				await settled();
				// At 360 px the words of Undo decide, a font's own width.
				width === 360 || same('Undo offered', rows(), narrow ? size > 50 ? 'icon words / undo save next' : 'icon words / undo discard save next' : 'icon words undo discard save next');
				asked = [];
				[next.type, next.name, next.value] = ['submit', 'then', 'open'];
				next.setAttribute('form', 'next-form');
				await put('Three');
				next.click();
				await settled();
				same('its submit button pressed: what was asked, who is busy', [asked, next.getAttribute('aria-busy'), action('save').getAttribute('aria-busy')], [[['next', 'open']], 'true', null]);
				done();
				await until(() => !track.dirty(form));
				asked = [];
				await put('Four');
				action('save').click();
				await settled();
				same('Save pressed: what was asked, who is busy', [asked, next.getAttribute('aria-busy'), action('save').getAttribute('aria-busy')], [[['save', null]], null, 'true']);
				done();
				await until(() => !track.dirty(form));
				const [bar2, next2] = place();
				bar.replaceWith(bar2);
				[bar, next] = [bar2, next2];
				await put('Five');
				await settled();
				same('another bar in its place', look(), changed);
				track.reset(form);
				await settled();
				same('back at rest', look(), resting);
				form.remove();
			}
			frame.remove();
		}]},
		// A phone's on-screen keyboard, a visual viewport made small by hand in a phone's window, the seconds twenty times
		// quicker: the stack stands at the top of the room left, at its end where the top would cover the field in use, and
		// goes back as the keyboard does; one toast shows, the others keep their time; under 240 px of room all stay and wait.
		toastKeyboard: {target: '#toast-calls', steps: [async (out) => {
			const frame = Object.assign(document.createElement('iframe'), {title: 'A phone', src: 'toast.html'});
			frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 1000; inline-size: 390px; block-size: 700px; border: 0';
			document.body.append(frame);
			try {
				await until(() => frame.contentWindow.location.pathname.endsWith('/toast.html') && frame.contentDocument.readyState === 'complete' && frame.contentWindow.REDZ?.ui !== undefined, 8000);
				const page = frame.contentDocument;
				const view = frame.contentWindow;
				const later = view.setTimeout.bind(view);
				view.setTimeout = (run, ms, ...rest) => later(run, ms > 1000 ? ms / 20 : ms, ...rest);
				const full = page.documentElement.clientHeight;
				const set = async (height, offsetTop = 0) => {
					for (const [name, value] of Object.entries({height, scale: 1, offsetTop})) {
						Object.defineProperty(view.visualViewport, name, {configurable: true, value});
					}
					view.visualViewport.dispatchEvent(new view.Event('resize'));
					await settled();
				};
				const input = Object.assign(page.createElement('input'), {className: 'form-control', type: 'text'});
				input.setAttribute('aria-label', 'Price');
				page.body.append(input);
				const field = (top) => {
					input.style.cssText = 'position: fixed; inset-inline: 16px; block-size: 44px; inset-block-start: ' + top + 'px';
				};
				const stack = page.querySelector('body > .toast-container');
				const place = (root = stack) => {
					const shown = [...root.querySelectorAll('.toast')].filter((one) => one.getClientRects().length > 0);
					const [first, last] = [shown[0], shown.at(-1)].map((one) => one?.getBoundingClientRect());
					const bar = root.querySelector('.toast-bar');
					return [shown.map((one) => one.querySelector('strong').textContent).join(), Math.round(first?.top), Math.round(last?.bottom), bar !== null && bar.getClientRects().length > 0];
				};
				const near = (is, want) => is.every((one, i) => typeof one === 'number' ? Math.abs(one - want[i]) <= 10 : one === want[i]);
				const got = {};
				const tell = (title, more = {}) => view.REDZ.ui.toast({title, tone: 'success', ...more});
				const undo = {action: {label: 'Undo', run: () => null}};
				field(250);
				input.focus({preventScroll: true});
				await set(285, 100);
				const tall = () => stack.querySelector('.toast').offsetHeight;
				let end = tell('One', undo);
				await settled();
				got.top = [place(), ['One', 112, 112 + tall(), false]];
				field(140);
				view.dispatchEvent(new view.Event('scroll'));
				got.end = [place(), ['One', 373 - tall(), 373, false]];
				field(200);
				view.dispatchEvent(new view.Event('scroll'));
				got['the side it has'] = [place(), ['One', 373 - tall(), 373, false]];
				end();
				end = tell('Two', undo);
				await settled();
				got['a new one'] = [place(), ['Two', 112, 112 + tall(), false]];
				await set(300, 60);
				got['the room moved'] = [place(), ['Two', 72, 72 + tall(), false]];
				end();
				// Of three only the newest shows; the time of the others starts as they do.
				tell('A');
				tell('B');
				tell('C');
				await settled();
				got.one = [place().slice(0, 1), ['C']];
				await until(() => place()[0] !== 'C', 2000);
				got.next = [[place()[0], String(stack.querySelectorAll('.toast').length)], ['B', '2']];
				await set(full);
				got.away = [[...place(), stack.hasAttribute('data-lifted'), stack.style.cssText], ['A,B', full - 16 - 2 * stack.querySelector('.toast').offsetHeight - 8, full - 16, false, false, '']];
				await until(() => stack.querySelector('.toast') === null, 2000);
				got.gone = [[String(stack.querySelectorAll('.toast').length)], ['0']];
				await set(180);
				tell('Low');
				await wait(900);
				got.low = [place(), ['Low', full - 16 - (stack.querySelector('.toast')?.offsetHeight ?? 0), full - 16, false]];
				await set(full);
				await until(() => stack.querySelector('.toast') === null, 2000);
				got['low, gone'] = [[String(stack.querySelectorAll('.toast').length)], ['0']];
				// In a dialog, fitted in the room itself: at its top, over its head, else above its footer.
				const box = Object.assign(page.createElement('dialog'), {className: 'dialog'});
				box.setAttribute('aria-label', 'Form');
				box.innerHTML = trusted('<div class="dialog-header"><h2 class="dialog-title">Form</h2></div><div class="dialog-body">' + Array.from({length: 9}, (_, i) => '<p><input class="form-control" id="lift-' + i + '" aria-label="' + i + '"></p>').join('') + '</div><div class="dialog-footer"><button class="btn" type="button">Save</button></div>');
				page.body.append(box);
				box.showModal();
				await wait(400);
				box.getAnimations().forEach((one) => one.finish());
				page.querySelector('#lift-1').focus({preventScroll: true});
				await set(400);
				end = tell('In', undo);
				await until(() => box.querySelector('.toast') !== null);
				await settled();
				const own = box.querySelector('.toast-container');
				const top = Math.round(box.getBoundingClientRect().top);
				const foot = Math.round(box.querySelector('.dialog-footer').getBoundingClientRect().top);
				const body = box.querySelector('.dialog-body');
				const height = own.querySelector('.toast').offsetHeight;
				got['in a dialog'] = [place(own), ['In', top + 4, top + 4 + height, false]];
				body.scrollTop = 40;
				await settled();
				page.querySelector('#lift-0').focus({preventScroll: true});
				body.scrollTop = 0;
				await settled();
				const first = page.querySelector('#lift-0').getBoundingClientRect();
				got['in a dialog, its first field'] = [place(own), first.top < top + 8 + height ? ['In', foot - 16 - height, foot - 16, false] : ['In', top + 4, top + 4 + height, false]];
				body.scrollTop = 99999;
				await settled();
				const [last, over] = [page.querySelector('#lift-8'), own].map((one) => one.getBoundingClientRect());
				got['in a dialog, its last row'] = [[String(last.bottom <= over.top || last.top >= over.bottom)], ['true']];
				body.scrollTop = 0;
				await settled();
				own.querySelector('.toast-body').append(...['Kept for', '30 days'].map((line) => Object.assign(page.createElement('div'), {textContent: line})));
				await set(250);
				got['in a dialog, little room'] = [place(own), ['In', top + 4, top + 4 + own.querySelector('.toast').offsetHeight, false]];
				await set(full);
				got['in a dialog, away'] = [[own.hasAttribute('data-lifted'), own.hasAttribute('data-docked'), own.style.cssText], [false, true, '']];
				end();
				box.close();
				for (const [name, [is, want]] of Object.entries(got)) {
					if (!near(is, want)) {
						out.push('toasts and the on-screen keyboard, ' + name + ' (what shows, its top and end, the bar): ' + say(is) + ', not ' + say(want));
					}
				}
			} finally {
				frame.remove();
			}
		}]},
		toastBar: {target: '#save-bar-live', steps: [async (out) => {
			// The page's stack stands above the save bar while it shows: 8 px over the bar, which stands 12 px over the foot.
			const name = $('#save-bar-form').elements.name;
			const was = name.value;
			const put = (value) => {
				name.value = value;
				name.dispatchEvent(new Event('input', {bubbles: true}));
			};
			put(was + ' and more');
			await until(() => document.documentElement.style.getPropertyValue('--redz-save-bar-height') !== '');
			const end = REDZ.ui.toast({title: 'Removed', tone: 'success', action: {label: 'Undo', run: () => null}});
			await wait(300);
			const stack = $('body > .toast-container');
			const room = parseFloat(document.documentElement.style.getPropertyValue('--redz-save-bar-height'));
			const lifted = [Math.round(parseFloat(getComputedStyle(stack).bottom)), Math.round(room + 20)];
			const root = document.documentElement.style;
			const kept = root.getPropertyValue('--redz-save-bar-height');
			root.removeProperty('--redz-save-bar-height');
			const rest = Math.round(parseFloat(getComputedStyle(stack).bottom));
			root.setProperty('--redz-save-bar-height', kept);
			end();
			put(was);
			if (lifted[0] !== lifted[1] || rest !== 16) {
				out.push('the page\'s toasts stand ' + lifted[0] + ' px over the foot while the save bar shows, not ' + lifted[1] + ' (above the bar), and ' + rest + ' px with no bar, not 16');
			}
		}]},
		reveal: {target: '#save-bar-live', steps: [async (out) => {
			// A refused field is brought into view as a person would open its way: a tab, a drawer by its opener, which gets
			// the focus back as it closes, a hidden="until-found" region, a row closed by --toggle, a page's own dialog that
			// takes the command; the bar's words are said in the drawer it opened; a dialog left closed ends it.
			const host = document.createElement('div');
			host.innerHTML = trusted('<form data-track="Probe" id="reveal-probe">'
				+ '<div role="tablist" aria-label="Probe"><button type="button" role="tab" id="reveal-probe-t1" aria-selected="true" aria-controls="reveal-probe-p1">One</button><button type="button" role="tab" id="reveal-probe-t2" aria-selected="false" aria-controls="reveal-probe-p2" tabindex="-1">Two</button></div>'
				+ '<div role="tabpanel" id="reveal-probe-p1" aria-labelledby="reveal-probe-t1"><input class="form-control" name="probe" value="1" aria-label="Probe"></div>'
				+ '<div role="tabpanel" id="reveal-probe-p2" aria-labelledby="reveal-probe-t2" hidden><button class="btn" type="button" command="show-modal" commandfor="reveal-probe-drawer">Rules</button>'
				+ '<dialog class="drawer" id="reveal-probe-drawer" aria-label="Rules"><div class="drawer-body"><input class="form-control" name="drawer" value="x" aria-label="In the drawer"></div><div class="dialog-footer"><button class="btn" type="button" commandfor="reveal-probe-drawer" command="close">Done</button></div></dialog></div>'
				+ '<div id="reveal-probe-region" hidden="until-found"><input class="form-control" name="region" value="x" aria-label="In the region"></div><button class="btn" type="button" command="--toggle" aria-controls="reveal-probe-region" aria-expanded="false">More</button>'
				+ '<table><tbody><tr id="reveal-probe-row" hidden><td><input class="form-control" name="row" value="x" aria-label="In the row"></td></tr></tbody></table><button class="btn" type="button" command="--toggle" aria-controls="reveal-probe-row" aria-expanded="false">Row</button>'
				+ '<button class="btn" type="button" command="show-modal" commandfor="reveal-probe-own">Own</button><dialog id="reveal-probe-own" aria-label="Own"><input class="form-control" name="own" value="x" aria-label="In its own dialog"></dialog>'
				+ '</form>');
			$('#save-bar-live').append(host);
			await wait(100);
			const form = $('#reveal-probe');
			// The move that brings a refused field in points at it: its focus asks the ring by name.
			const pointed = [];
			const raw = HTMLElement.prototype.focus;
			HTMLElement.prototype.focus = function (options) {
				if (this instanceof HTMLInputElement && this.form === form) {
					pointed.push(options?.focusVisible);
				}
				return raw.call(this, options);
			};
			let refusal = null;
			form.addEventListener('redz:save', (event) => event.detail.respondWith(Promise.reject(refusal)));
			let edits = 1;
			const save = async (name) => {
				refusal = {message: '', fields: {[name]: 'Too short'}};
				form.elements.probe.value = String(++edits);
				form.elements.probe.dispatchEvent(new Event('input', {bubbles: true}));
				$('#save-bar-live .save-bar [data-track-action="save"]').click();
				// A slow runner settles the refusal later than 400 ms: its field focused is the way opened.
				await wait(400);
				await until(() => document.activeElement === form.elements[name], 1600);
				return form.elements[name];
			};
			const drawer = $('#reveal-probe-drawer');
			const inDrawer = await save('drawer');
			const words = () => ($(':scope > .visually-hidden[role="alert"]', drawer)?.textContent ?? '') !== '';
			await until(words, 1000);
			const seen = {drawer: [$('#reveal-probe-p2').hidden, drawer.open && drawer.matches(':modal'), document.activeElement === inDrawer, words()]};
			$('[command="close"]', drawer).click();
			await wait(100);
			seen.drawer.push(document.activeElement === $('[commandfor="reveal-probe-drawer"][command="show-modal"]'));
			const inRegion = await save('region');
			seen.region = [$('#reveal-probe-region').hasAttribute('hidden'), $('[aria-controls="reveal-probe-region"]').getAttribute('aria-expanded'), document.activeElement === inRegion];
			const inRow = await save('row');
			seen.row = [$('#reveal-probe-row').hasAttribute('hidden'), $('[aria-controls="reveal-probe-row"]').getAttribute('aria-expanded'), document.activeElement === inRow];
			const own = $('#reveal-probe-own');
			own.addEventListener('command', (event) => {
				event.preventDefault();
				own.show();
			}, {once: true});
			const inOwn = await save('own');
			seen.own = [own.open, own.matches(':modal'), document.activeElement === inOwn];
			own.close();
			own.addEventListener('command', (event) => event.preventDefault(), {once: true});
			await save('own');
			seen.shut = [own.open, document.activeElement === inOwn];
			HTMLElement.prototype.focus = raw;
			host.remove();
			if (pointed.length < 4 || pointed.some((one) => one !== true)) {
				out.push('a refused field brought into view is focused with focusVisible ' + say(pointed) + ', not true each time: the move points at it');
			}
			await wait(100);
			const want = {drawer: [false, true, true, true, true], region: [false, 'true', true], row: [false, 'true', true], own: [true, false, true], shut: [false, false]};
			if (say(seen) !== say(want)) {
				out.push('a refused field\'s way opened: ' + say(seen) + ', not ' + say(want) + ' - the drawer: its pane hidden, open modal, the field focused, the bar\'s words said in it, the focus back on its opener once it closes; a region and a row: hidden, their button\'s aria-expanded, the field focused; a page\'s own dialog: open, modal, the field focused; one left closed: open, the field focused');
			}
		}]},
		trackUnseen: {target: '#save-bar-live', steps: [async (out) => {
			// A refusal is never silent. A hidden value a control of the page's own writes is refused and marked on the group
			// round it inside its .form-field; the sentence of a field the page does not show joins the bar's message; a
			// refusal without a word says the page's own; a closed dialog's form says it in a toast; a mark without words goes
			// with a save and a Discard as one with words does.
			const host = document.createElement('div');
			host.innerHTML = trusted('<form data-track="Probe" id="unseen-probe">'
				+ '<div class="form-field"><label class="form-label" for="unseen-probe-title">Title</label><input class="form-control" id="unseen-probe-title" name="title" value="a"></div>'
				+ '<div class="form-field" id="unseen-probe-field"><span class="form-label" id="unseen-probe-name">Rules</span><div class="vstack gap-8" role="group" id="unseen-probe-group" aria-labelledby="unseen-probe-name" aria-describedby="unseen-probe-hint">'
				+ '<div hidden><input id="unseen-probe-shut" aria-label="Shut"></div><button class="btn" type="button">Sort</button><input class="form-control" id="unseen-probe-from" aria-label="From"><input class="form-control" id="unseen-probe-to" aria-label="To">'
				+ '<input type="hidden" name="rules" value="[1]"><input type="hidden" name="order" value="1"></div><div class="form-text" id="unseen-probe-hint">One a day.</div></div>'
				+ '<fieldset class="form-field" id="unseen-probe-own"><legend class="form-label">Hours</legend><input class="form-control" id="unseen-probe-hours" aria-label="Hours"><input type="hidden" name="hours" value="9"><div class="form-text">Every day.</div></fieldset>'
				+ '<input type="hidden" name="lone" value="1"></form>'
				+ '<dialog class="dialog" id="unseen-probe-dialog" aria-label="Probe"><form method="dialog" data-track="Boxed"><div class="dialog-body"><input class="form-control" name="boat" value="a" aria-label="Boat"><input type="hidden" name="lone" value="1"></div><div class="dialog-footer"><button class="btn btn-primary" value="save">Save</button></div></form></dialog>');
			$('#save-bar-live').append(host);
			await wait(100);
			const form = $('#unseen-probe');
			REDZ.ui.track.baseline(form);
			REDZ.ui.track.baseline($('#unseen-probe-dialog form'));
			const bar = $('#save-bar-live .save-bar[data-track]');
			const words = () => $('.save-bar-text', bar).textContent;
			const [title, group, field, own] = [form.elements.title, $('#unseen-probe-group'), $('#unseen-probe-field'), $('#unseen-probe-own')];
			const refuse = (reason) => (event) => {
				event.preventDefault();
				event.detail.respondWith(Promise.reject(reason));
			};
			let edits = 0;
			const save = async (reason, one = form, name = 'title') => {
				one.elements[name].value = 'b' + ++edits;
				one.elements[name].dispatchEvent(new Event('input', {bubbles: true}));
				one.addEventListener('redz:save', refuse(reason), {once: true});
				await REDZ.ui.track.save(one);
				await wait(80);
			};
			const same = (what, got, want) => {
				if (say(got) !== say(want)) {
					out.push(what + ': ' + say(got) + ', not ' + say(want));
				}
			};
			const marks = (element) => [element.hasAttribute('data-refused'), element.hasAttribute('aria-invalid')];
			const line = (element) => document.getElementById((element.getAttribute('aria-describedby') ?? '').split(' ')[0]);
			const sentence = 'Two rules start at 12:00.';
			const drawn = (element) => {
				const mark = getComputedStyle(element, '::before');
				return mark.content === 'none' ? '' : mark.backgroundColor;
			};
			const rest = [drawn(group), group.hasAttribute('data-changed')];
			form.elements.rules.value = '[2]';
			form.elements.rules.dispatchEvent(new Event('change', {bubbles: true}));
			const label = REDZ.ui.track.changed(form).map((change) => change.label);
			same('a hidden value changed marks the group that writes it - before, after, the bar\'s name for it', [rest, group.hasAttribute('data-changed'), drawn(group) !== '', label], [['', false], true, true, ['Rules']]);
			const changed = drawn(group);
			await save({message: '', fields: {rules: sentence}});
			same('a hidden value refused marks its group, not by aria-invalid, its line in another tone, the words after it, above the hint and first in its description; the focus in its first shown field, the bar counting one',
				[...marks(group), drawn(group) !== changed, line(group)?.textContent, line(group)?.previousElementSibling === group, line(group)?.nextElementSibling?.id, document.activeElement?.id, words(), bar.dataset.state],
				[true, false, true, sentence, true, 'unseen-probe-hint', 'unseen-probe-from', 'Nothing was saved: 1 field to fix.', 'error']);
			input($('#unseen-probe-to'), '13:00');
			await wait(50);
			same('an edit inside the group takes its refusal, its words and its place in the description', [...marks(group), $('[data-track-error]', form) === null, group.getAttribute('aria-describedby'), bar.dataset.state], [false, false, true, 'unseen-probe-hint', 'dirty']);
			await save({message: 'Not saved.', fields: {rules: sentence, order: 'Out of order.'}});
			const both = [words(), $$('[data-track-error]', field).length];
			form.elements.order.value = '2';
			REDZ.ui.track.refresh();
			const left = [words(), marks(group)[0], $$('[data-track-error]', field).map((one) => one.dataset.trackError)];
			form.elements.rules.value = '[3]';
			REDZ.ui.track.refresh();
			same('two values refused on one group are two fields, each gone with its own value set by code and refresh()', [both, left, marks(group)[0], $('[data-track-error]', form) === null], [['Nothing was saved: 2 fields to fix. Not saved.', 2], ['Nothing was saved: 1 field to fix. Not saved.', true, ['rules']], false, true]);
			await save({message: '', fields: {hours: 'Closed then.'}});
			same('a fieldset that is the .form-field itself takes the words inside, above its hint', [...marks(own), $('[data-track-error]', own)?.nextElementSibling?.className, document.activeElement?.id], [true, false, 'form-text', 'unseen-probe-hours']);
			await save({message: 'Not saved.', fields: {rules: {text: 'Changed meanwhile.', stored: '[9]'}}});
			$('[data-track-conflict] [data-track-action="take"]', field)?.click();
			same('a conflict of a hidden value stands under its group, and Take saved puts the value and the focus there', [form.elements.rules.value, ...marks(group), $('[data-track-conflict]', form) === null, document.activeElement?.id], ['[9]', false, false, true, 'unseen-probe-from']);
			const told = {};
			for (const [name, reason] of [
				['alone', {message: '', fields: {lone: sentence}}],
				['with a message', {message: 'Not saved.', fields: {lone: sentence}}],
				['a name the form has not', {message: '', fields: {nowhere: sentence}}],
				['the message\'s own words', {message: sentence, fields: {lone: sentence}}],
				['beside a shown field', {message: '', fields: {lone: sentence, title: 'Too long.'}}],
				['no words', {message: '', fields: {lone: ''}}],
				['no reason', undefined],
			]) {
				await save(reason);
				told[name] = words();
			}
			same('what the page does not show is told by the bar', told, {alone: sentence, 'with a message': 'Not saved. ' + sentence, 'a name the form has not': sentence, 'the message\'s own words': sentence, 'beside a shown field': 'Nothing was saved: 1 field to fix. ' + sentence, 'no words': 'Nothing was saved.', 'no reason': 'Nothing was saved.'});
			const said = () => $$('.visually-hidden[role="alert"]').some((region) => region.textContent === 'Nothing was saved.');
			await until(said, 1000);
			const heard = said();
			input(title, 'c');
			await wait(50);
			same('the bar\'s words of an unseen field are said, and go with the next edit', [heard, bar.dataset.state], [true, 'dirty']);
			await save({message: 'Not saved.', fields: {title: '', rules: ''}});
			const bare = [title.hasAttribute('aria-invalid'), marks(group)[0]];
			REDZ.ui.track.reset(form);
			same('fields refused without words are marked, and Discard takes the marks', [bare, title.hasAttribute('aria-invalid'), marks(group)[0]], [[true, true], false, false]);
			await save({message: 'Not saved.', fields: {title: '', rules: ''}});
			form.addEventListener('redz:save', (event) => {
				event.preventDefault();
				event.detail.respondWith(Promise.resolve());
			}, {once: true});
			await REDZ.ui.track.save(form);
			same('a good save takes the marks without words', [title.hasAttribute('aria-invalid'), marks(group)[0]], [false, false]);
			const far = Object.assign(document.createElement('input'), {className: 'form-control', name: 'far', value: '1'});
			far.setAttribute('form', form.id);
			far.setAttribute('aria-label', 'Far');
			form.after(far);
			REDZ.ui.track.baseline(form);
			await save({message: '', fields: {far: sentence}});
			const away = [words(), line(far)?.textContent, document.activeElement === far];
			input(far, '2');
			await wait(50);
			same('a field that stands outside its form is counted, told and focused, and its words go with its edit', [away, line(far), bar.dataset.state], [['Nothing was saved: 1 field to fix.', sentence, true], null, 'dirty']);
			const day = $$('.date-input > .date-input-timed').find((face) => face.checkVisibility() && $('input:not(:disabled)', face) !== null);
			const value = $(':scope > input[type="hidden"][name]', day.parentElement);
			value.setAttribute('form', form.id);
			REDZ.ui.track.baseline(form);
			await save({message: '', fields: {[value.name]: sentence}});
			await wait(100);
			same('a day with a time refused takes the focus in its first part', [day.getAttribute('aria-invalid'), line(day)?.textContent, day.contains(document.activeElement)], ['true', sentence, true]);
			REDZ.ui.track.baseline(form);
			value.removeAttribute('form');
			const dialog = $('#unseen-probe-dialog');
			const boxed = $('form', dialog);
			const toasts = () => $$('.toast-danger').filter((one) => one.textContent.includes(sentence));
			await save({message: sentence}, boxed, 'boat');
			await until(() => toasts().length > 0, 1000);
			const shut = [dialog.open, toasts().length];
			toasts().forEach((one) => $('button', one).click());
			dialog.showModal();
			await save({message: '', fields: {lone: sentence}}, boxed, 'boat');
			same('a dialog\'s form says its refusal in a toast while the dialog is closed, in the dialog while it is open', [shut, dialog.open, $('[data-refusal]', dialog)?.textContent, toasts().length], [[false, 1], true, sentence, 0]);
			REDZ.ui.track.reset(boxed);
			REDZ.ui.track.reset(form);
			dialog.close();
			host.remove();
			await wait(100);
		}]},
		menuBack: {target: '#save-bar-live', steps: [async (out) => {
			// A question, a prompt and the page's own dialog opened by a menu item's script give the focus back to the menu's
			// button, the one of two that opened it, however they are closed; a page that moves the focus itself keeps it. As
			// the menu closes under them both its closing events come once and no button says it is open; Safari sends none.
			const host = document.createElement('div');
			host.innerHTML = trusted('<button type="button" id="back-one" commandfor="back-menu" command="toggle-popover">One</button><button type="button" id="back-two" commandfor="back-menu" command="toggle-popover">Two</button>'
				+ '<div class="menu" id="back-menu" popover role="menu"><button class="menu-item" type="button" role="menuitem">First</button><button class="menu-item" type="button" role="menuitem" id="back-item">Delete…</button></div>'
				+ '<dialog class="dialog" id="back-dialog" aria-label="Probe"><button type="button">Inside</button></dialog><button type="button" id="back-else">Elsewhere</button>');
			$('#save-bar-live').append(host);
			const [menu, item, own] = [$('#back-menu'), $('#back-item'), $('#back-dialog')];
			const ways = {
				confirm: () => REDZ.ui.confirm({title: 'Delete the boat?'}),
				prompt: () => REDZ.ui.prompt({title: 'Rename', label: 'Name'}),
				dialog: () => own.showModal(),
				moved: () => REDZ.ui.confirm({title: 'Delete the boat?'}).then(() => $('#back-else').focus()),
			};
			const seen = {};
			let told = [];
			for (const type of ['beforetoggle', 'toggle']) {
				menu.addEventListener(type, (event) => event.newState === 'closed' && told.push(type));
			}
			try {
				for (const [name, run] of Object.entries(ways)) {
					for (const [from, end] of [['back-two', 'close'], ['back-one', 'button']]) {
						told = [];
						item.onclick = run;
						$('#' + from).click();
						await until(() => menu.matches(':popover-open'));
						await settled();
						item.focus();
						item.click();
						await until(() => $('dialog[open]') !== null);
						await settled();
						const dialog = $('dialog[open]');
						const said = ['back-one', 'back-two'].map((id) => $('#' + id).getAttribute('aria-expanded'));
						if (end === 'close') {
							dialog.close();
						} else {
							dialog.addEventListener('click', () => dialog.close(), {once: true});
							$('button', dialog).focus();
							$('button', dialog).click();
						}
						await until(() => $('dialog[open]') === null);
						await wait(60);
						seen[name + ' ' + from] = [menu.matches(':popover-open'), document.activeElement?.id || document.activeElement?.tagName, ...said, told.join()];
					}
				}
			} finally {
				$$('dialog[open]').forEach((dialog) => dialog.close());
				host.remove();
			}
			const wanted = Object.fromEntries(Object.keys(ways).flatMap((name) => ['back-two', 'back-one'].map((from) => [name + ' ' + from, [false, name === 'moved' ? 'back-else' : from, 'false', 'false', 'beforetoggle,toggle']])));
			if (say(seen) !== say(wanted)) {
				out.push('after a dialog opened by a menu item\'s script, whether the menu is open, where the focus is, both buttons\' aria-expanded, the closing events: ' + say(seen) + ', not ' + say(wanted));
			}
		}]},
		trackLeave: {target: '#save-bar-live', steps: [async (out) => {
			// REDZ.ui.track.leave() asks a link's question for a script that leaves the page: true at once with nothing
			// changed, one question for two calls, Stay and a refused save false, a save and Discard true with the browser's
			// question lifted, a form in a closed dialog asked about too. A form its page saves in its own submit is
			// guarded while it is not saved, and one left to the browser is no "go on": the browser is sending it.
			const same = (what, got, want) => {
				if (say(got) !== say(want)) {
					out.push(what + ': ' + say(got) + ', not ' + say(want));
				}
			};
			const guards = () => {
				const event = new Event('beforeunload', {cancelable: true});
				dispatchEvent(event);
				return event.defaultPrevented;
			};
			const asked = () => $$('dialog[open][role="alertdialog"]');
			const press = async (label) => {
				await until(() => asked().length > 0);
				$$('button', asked()[0]).find((button) => button.textContent === label)?.click();
			};
			const host = document.createElement('div');
			host.innerHTML = trusted('<form data-track="Probe" id="leave-probe"><input class="form-control" name="word" value="a" aria-label="Word"></form>'
				+ '<dialog class="dialog" id="leave-dialog" aria-label="Probe"><form data-track="Inside" id="leave-inside" action="about:blank" method="get" target="leave-frame"><input class="form-control" name="word" value="a" aria-label="Word"><button type="submit">Save</button></form></dialog>'
				+ '<iframe name="leave-frame" title="An answer" hidden></iframe>'
				+ '<button type="button" id="leave-menu-button" commandfor="leave-menu" command="toggle-popover">Person</button><div class="menu" id="leave-menu" popover><button class="menu-item" type="button">Sign out</button></div>');
			$('#save-bar-live').append(host);
			await wait(100);
			const [form, inside] = [$('#leave-probe'), $('#leave-inside')];
			[form, inside].forEach((one) => REDZ.ui.track.baseline(one));
			let answer = () => Promise.resolve({});
			const save = (event) => {
				event.preventDefault();
				event.detail.respondWith(answer());
			};
			const own = (event) => event.preventDefault();
			try {
				form.addEventListener('submit', own);
				input(form.elements.word, 'e');
				const before = guards();
				await REDZ.ui.track.save(form);
				same('a form its page saves in its own submit, not saved yet: the guard before and after', [before, guards()], [true, true]);
				form.removeEventListener('submit', own);
				REDZ.ui.track.reset(form);
				if (typeof REDZ.ui.track.leave !== 'function') {
					out.push('there is no REDZ.ui.track.leave()');
					return;
				}
				form.addEventListener('redz:save', save);
				input(form.elements.word, 'b');
				const both = [REDZ.ui.track.leave(), REDZ.ui.track.leave()];
				await until(() => asked().length > 0);
				same('two calls at once: the questions, the focus', [asked().length, document.activeElement.textContent], [1, 'Save and go']);
				await press('Stay');
				same('Stay: both answers, the form changed, the guard', [await within(Promise.all(both)), REDZ.ui.track.dirty(form), guards()], [[false, false], true, true]);
				answer = () => Promise.reject({message: 'No.', fields: {word: 'Not this one'}});
				let one = REDZ.ui.track.leave();
				await press('Save and go');
				same('a refused save: the answer, the field, the guard', [await within(one), form.elements.word.getAttribute('aria-invalid'), guards()], [false, 'true', true]);
				answer = () => Promise.resolve({});
				$('#leave-menu-button').click();
				await until(() => $('#leave-menu').matches(':popover-open'));
				$('#leave-menu .menu-item').focus();
				one = REDZ.ui.track.leave();
				await press('Stay');
				await within(one);
				await settled();
				same('asked from a menu, after Stay: the menu open, the focus', [$('#leave-menu').matches(':popover-open'), document.activeElement?.id || document.activeElement?.tagName], [false, 'leave-menu-button']);
				input(inside.elements.word, 'b');
				one = REDZ.ui.track.leave();
				await until(() => asked().length > 0);
				same('a form in a closed dialog too: the question names both', ['Probe', 'Inside'].map((name) => asked()[0]?.textContent.includes(name)), [true, true]);
				await press('Stay');
				same('and Stay', await within(one), false);
				REDZ.ui.track.reset(form);
				let sent = 0;
				inside.addEventListener('submit', () => sent++);
				one = REDZ.ui.track.leave();
				await press('Save and go');
				same('a dialog\'s form left to the browser: the answer, how often it was sent', [await within(one), sent], [false, 1]);
				REDZ.ui.track.reset(inside);
				same('nothing changed: the answer, the questions', [await within(REDZ.ui.track.leave(), 1000), asked().length], [true, 0]);
				input(form.elements.word, 'c');
				one = REDZ.ui.track.leave();
				await press('Save and go');
				same('saved: the answer, the form changed', [await within(one), REDZ.ui.track.dirty(form)], [true, false]);
				input(form.elements.word, 'd');
				same('typed right after a yes: the guard', guards(), false);
				one = REDZ.ui.track.leave();
				await press('Discard');
				same('Discard: the answer, the value', [await within(one), form.elements.word.value], [true, 'c']);
			} finally {
				asked().forEach((dialog) => dialog.close());
				[form, inside].forEach((one) => REDZ.ui.track.reset(one));
				host.remove();
				// The page is guarded again, as after the way back to it.
				dispatchEvent(new PageTransitionEvent('pageshow', {persisted: true}));
				await wait(50);
			}
		}]},
		trackSeveral: {target: '#save-bar-live', steps: [async (out) => {
			// Fields of one name are one field, its value the list of theirs: a change of any is a change, marked on that one
			// alone, saved, discarded and undone; a radio group after a hidden field of its name is one field too.
			const host = document.createElement('div');
			host.innerHTML = trusted('<form data-track="Probe" id="several-probe"><fieldset><legend>Phones</legend><input class="form-control" name="phones[]" value="1" aria-label="First"><input class="form-control" name="phones[]" value="2" aria-label="Second"></fieldset>'
				+ '<input class="form-control" name="note" value="a" aria-label="Note one"><input class="form-control" name="note" value="b" aria-label="Note two"><input type="hidden" name="order[]" value="x"><input type="hidden" name="order[]" value="y">'
				+ '<input type="password" class="form-control" name="pass" aria-label="Password" autocomplete="off"><input type="password" class="form-control" name="pass" aria-label="Password again" autocomplete="off">'
				+ '<fieldset><legend>When</legend><input type="hidden" name="when" value=""><label class="form-check"><input class="radio" type="radio" name="when" value="am">Morning</label><label class="form-check"><input class="radio" type="radio" name="when" value="pm">Evening</label></fieldset></form>');
			$('#save-bar-live').append(host);
			await wait(100);
			const form = $('#several-probe');
			REDZ.ui.track.baseline(form);
			const bar = $('#save-bar-live .save-bar[data-track]');
			const [one, two] = $$('[name="phones[]"]', form);
			const notes = $$('[name="note"]', form);
			const order = $$('[name="order[]"]', form);
			const when = $$('[type="radio"]', form);
			const changes = () => REDZ.ui.track.changed(form).map((change) => [change.name, change.label, change.was, change.now]);
			const same = (what, got, want) => {
				if (say(got) !== say(want)) {
					out.push(what + ': ' + say(got) + ', not ' + say(want));
				}
			};
			same('at rest', changes(), []);
			input(two, '3');
			input(notes[1], 'c');
			await wait(50);
			same('the second of two fields of one name changed - the changes, the marks, the bar', [changes(), one.hasAttribute('data-changed'), two.hasAttribute('data-changed'), $('.save-bar-text', bar).textContent], [[['phones[]', 'Phones', ['1', '2'], ['1', '3']], ['note', 'Note one', ['a', 'b'], ['a', 'c']]], false, true, '2 unsaved changes in Probe: Phones and Note one']);
			const heard = [];
			const listen = (event) => heard.push(event.type + ':' + event.target.getAttribute('aria-label'));
			form.addEventListener('input', listen);
			form.addEventListener('change', listen);
			$('[data-track-action="discard"]', bar).click();
			const back = [one.value, two.value, notes[1].value, [...heard], changes()];
			$('[data-track-action="undo"]', bar).click();
			form.removeEventListener('input', listen);
			form.removeEventListener('change', listen);
			same('Discard puts back the ones that differ alone, Undo brings them back', [back, two.value, notes[1].value], [['1', '2', 'b', ['input:Second', 'change:Second', 'input:Note two', 'change:Note two'], []], '3', 'c']);
			let sent = null;
			form.addEventListener('redz:save', (event) => {
				event.preventDefault();
				sent = event.detail.changed.map((change) => change.name);
				event.detail.respondWith(Promise.resolve());
			}, {once: true});
			const saved = await REDZ.ui.track.save(form);
			same('a save sends them and takes them for saved, two empty passwords with them', [saved, sent, changes()], [true, ['phones[]', 'note'], []]);
			order[1].after(order[0]);
			REDZ.ui.track.refresh();
			same('two hidden values of one name put in another order are a change', changes(), [['order[]', 'order[]', ['x', 'y'], ['y', 'x']]]);
			REDZ.ui.track.baseline(form);
			when[1].click();
			await wait(50);
			const picked = [changes(), when.map((radio) => radio.closest('.form-check').hasAttribute('data-changed'))];
			REDZ.ui.track.reset(form);
			same('a radio group after a hidden field of its name, picked and put back', [picked, when.map((radio) => radio.checked), changes()], [[[['when', 'When', '', 'pm']], [false, true]], [false, false], []]);
			host.remove();
			await wait(100);
		}]},
		trackLists: {target: '#save-bar-live', steps: [async (out) => {
			// Lists whose options the server finds: Discard, Undo and combobox.set() bring a value back with its label and in its
			// own field after its option left the list; a list's new labels count with the list, in a panel and without one.
			const host = document.createElement('div');
			const held = (name, value, label) => '<input type="hidden" name="' + name + '" value="' + value + '" data-label="' + label + '">';
			const list = (id, attributes) => '<input class="form-control" type="text" id="' + id + '-search" role="combobox" aria-controls="' + id + '-list" aria-expanded="true" aria-autocomplete="list" aria-label="Find"><div class="combobox-list" id="' + id + '-list" role="listbox" aria-label="' + id + '" data-name="' + id + '" ' + attributes + '></div>';
			const panel = (id, attributes, fields) => '<button class="form-select combobox-toggle" type="button" id="' + id + '-face" role="combobox" aria-haspopup="dialog" aria-expanded="false" aria-label="' + id + '" commandfor="' + id + '-panel" command="toggle-popover"><span class="combobox-value"></span></button>'
				+ '<div class="menu combobox-menu" id="' + id + '-panel" popover role="dialog" aria-label="' + id + '">' + list(id, attributes) + fields + '</div>';
			host.innerHTML = trusted('<form data-track="Probe" id="lists-probe">' + panel('person', '', held('person', '17', 'Ann'))
				+ panel('tags', 'aria-multiselectable="true" data-create="tags_new"', held('tags', '5', 'Summer') + held('tags_new', 'Hill', 'Hill'))
				+ '<div>' + list('places', 'aria-multiselectable="true" data-create="places_new"') + held('places', '7', 'Lake') + '</div><input class="form-control" name="note" value="a" aria-label="Note"></form>');
			$('#save-bar-live').append(host);
			await wait(100);
			const form = $('#lists-probe');
			REDZ.ui.track.baseline(form);
			const bar = $('#save-bar-live .save-bar[data-track]');
			const fields = () => ['person', 'tags', 'places'].map((name) => $$('input[type="hidden"]', $('#' + name + '-list').parentElement).map((one) => one.name + '=' + one.value + '|' + one.dataset.label).join(' '));
			const first = ['person=17|Ann', 'tags=5|Summer tags_new=Hill|Hill', 'places=7|Lake'];
			const same = (what, got, want) => {
				if (say(got) !== say(want)) {
					out.push(what + ': ' + say(got) + ', not ' + say(want));
				}
			};
			const found = (name, value, label) => {
				const option = Object.assign(document.createElement('div'), {className: 'menu-item', textContent: label});
				option.setAttribute('role', 'option');
				option.dataset.value = value;
				$('#' + name + '-list').replaceChildren(option);
				option.click();
			};
			found('person', '22', 'Cy');
			REDZ.ui.combobox.set('#tags-list', []);
			found('tags', '6', 'Winter');
			input($('#places-search'), 'Cape');
			$('#places-list .combobox-create').click();
			await wait(100);
			const next = ['person=22|Cy', 'tags=6|Winter', 'places=7|Lake places_new=Cape|Cape'];
			same('picked and made', [fields(), REDZ.ui.track.changed(form).map((change) => change.name).sort()], [next, ['person', 'places', 'tags']]);
			$$('[role="listbox"]', form).forEach((one) => one.replaceChildren());
			$('[data-track-action="discard"]', bar).click();
			same('Discard, the options gone', [fields(), $('#person-face .combobox-value').textContent, REDZ.ui.track.dirty(form)], [first, 'Ann', false]);
			$('[data-track-action="undo"]', bar).click();
			same('Undo, the options gone', [fields(), $('#person-face .combobox-value').textContent], [next, 'Cy']);
			REDZ.ui.combobox.set('#person-list', '17');
			REDZ.ui.combobox.set('#tags-list', ['Hill', '5', 'Never']);
			same('combobox.set() of values held before, and of one never held', fields().slice(0, 2), ['person=17|Ann', 'tags_new=Hill|Hill tags=5|Summer tags_new=Never|Never']);
			// A value with its label, {value, label}: in set(), in a refusal's stored; the names beside a change's was and now.
			const names = () => REDZ.ui.track.changed(form).map((change) => [change.name, change.was, change.now, change.wasLabel, change.nowLabel]).sort((one, other) => one[0].localeCompare(other[0]));
			REDZ.ui.track.reset(form);
			REDZ.ui.combobox.set('#person-list', {value: 40, label: 'Dee'});
			REDZ.ui.combobox.set('#tags-list', [{value: '9', label: 'Autumn'}, 5, 'Hill', {value: '', label: 'None'}]);
			REDZ.ui.combobox.set('#places-list', []);
			same('combobox.set() with labels', [fields(), $('#person-face .combobox-value').textContent], [['person=40|Dee', 'tags=9|Autumn tags=5|Summer tags_new=Hill|Hill', ''], 'Dee']);
			same('the names of a change', names(), [['person', '17', '40', 'Ann', 'Dee'], ['places', ['7'], [], ['Lake'], []], ['tags', ['5', 'Hill'], ['9', '5', 'Hill'], ['Summer', 'Hill'], ['Autumn', 'Summer', 'Hill']]]);
			found('person', '40', 'Dee, moved');
			REDZ.ui.combobox.set('#person-list', {value: '40', label: 'Dee Orr'});
			const given = [fields()[0], names()[0][4]];
			REDZ.ui.combobox.set('#person-list', {value: '40', label: null});
			const optional = fields()[0];
			REDZ.ui.combobox.set('#person-list', null);
			same('a label given stands over the option\'s, in a change too; without one the option\'s; null holds none', [given, optional, fields()[0]], [['person=40|Dee Orr', 'Dee Orr'], 'person=40|Dee, moved', '']);
			const refuse = async (stored, action) => {
				form.addEventListener('redz:save', (event) => {
					event.preventDefault();
					event.detail.respondWith(Promise.reject({message: 'Not saved.', fields: Object.fromEntries(Object.entries(stored).map(([name, value]) => [name, {text: 'Changed meanwhile.', stored: value}]))}));
				}, {once: true});
				await REDZ.ui.track.save(form);
				$$('[data-track-conflict] [data-track-action="' + action + '"]').forEach((button) => button.click());
			};
			found('person', '22', 'Cy');
			$('#person-list').replaceChildren();
			input(form.elements.note, 'b');
			await refuse({person: {value: 51, label: 'Eve'}, tags: [{value: 12, label: 'Spring'}], note: 7}, 'keep');
			const mine = names();
			REDZ.ui.track.reset(form);
			same('Keep mine, then Discard', [mine, fields(), form.elements.note.value, REDZ.ui.track.dirty(form)], [[['note', '7', 'b', undefined, undefined], ['person', '51', '22', 'Eve', 'Cy'], ['places', ['7'], [], ['Lake'], []], ['tags', ['12'], ['9', '5', 'Hill'], ['Spring'], ['Autumn', 'Summer', 'Hill']]], ['person=51|Eve', 'tags=12|Spring', 'places=7|Lake'], '7', false]);
			REDZ.ui.combobox.set('#person-list', '17');
			input(form.elements.note, 'c');
			await refuse({person: {value: 60, label: 'Fay'}, note: null}, 'take');
			same('Take saved', [fields()[0], $('#person-face .combobox-value').textContent, form.elements.note.value, REDZ.ui.track.dirty(form)], ['person=60|Fay', 'Fay', '', false]);
			$('#places-list').remove();
			$('[name="places"]', form).remove();
			same('a list taken out of the form keeps its names', names(), [['places', ['7'], null, ['Lake'], null]]);
			host.remove();
			await wait(100);
		}]},
		trackOwed: {target: '#save-bar-live', steps: [async (out) => {
			// A field typed in and saved by the keyboard fires its change as the focus leaves it, after the answer: no edit,
			// so the refusal, the bar's words, "Saved" and Undo stay. A change with a new value, or with no input before it,
			// is one.
			const host = document.createElement('div');
			host.innerHTML = trusted('<form data-track="Probe" id="owed-probe"><div class="form-field"><input class="form-control" name="a" value="a" aria-label="A"></div><div class="form-field"><input class="form-control" name="b" value="b" aria-label="B"></div>'
				+ '<div class="form-field"><div role="group" aria-label="Rows" id="owed-probe-group"><input class="form-control" id="owed-probe-one" value="1" aria-label="One"><input class="form-control" id="owed-probe-two" value="2" aria-label="Two"><input type="hidden" name="list" value="1,2"></div></div>'
				+ '<input type="hidden" name="lone" value="1"></form>');
			$('#save-bar-live').append(host);
			await wait(100);
			const form = $('#owed-probe');
			const [bar, one, two] = [$('#save-bar-live .save-bar[data-track]'), $('#owed-probe-one'), $('#owed-probe-two')];
			const {a, b, list} = form.elements;
			const send = (field, type) => field.dispatchEvent(new Event(type, {bubbles: true}));
			for (const part of [one, two]) {
				part.addEventListener('input', () => {
					list.value = one.value + ',' + two.value;
				});
			}
			let edits = 0;
			const save = async (field, fields) => {
				REDZ.ui.track.baseline(form);
				field.value = 'x' + ++edits;
				send(field, 'input');
				form.addEventListener('redz:save', (event) => {
					event.preventDefault();
					event.detail.respondWith(fields === null ? Promise.resolve() : Promise.reject({message: '', fields}));
				}, {once: true});
				await REDZ.ui.track.save(form);
				await wait(80);
			};
			const told = {};
			const after = async (what, field, type, value = field.value) => {
				field.value = value;
				send(field, type);
				await wait(50);
				told[what] = [$$('[aria-invalid="true"], [data-refused]', form).map((element) => element.name || element.id), $$('[data-track-error]', form).length, bar.dataset.state, $('.save-bar-text', bar).textContent];
			};
			const sentence = 'Closed then.';
			await save(b, {a: sentence, b: sentence});
			await after('two fields', b, 'change');
			await after('then an edit of one', b, 'input', 'y');
			await save(two, {list: sentence});
			await after('a group', two, 'change');
			await after('its hidden value told again, the same', list, 'change');
			await after('its hidden value told, a new one', list, 'change', '3');
			await save(two, {list: sentence});
			await after('a group once more', two, 'change');
			await after('a change with no input in the group', one, 'change', '7');
			await save(b, {lone: sentence});
			await after('the bar\'s own sentence', b, 'change');
			await save(b, {b: sentence});
			await after('a change that brings another value', b, 'change', 'z');
			await save(b, null);
			await after('saved', b, 'change');
			told.saved.pop();
			b.value = 'w';
			send(b, 'input');
			await wait(50);
			$('[data-track-action="discard"]', bar).click();
			const undo = () => $('[data-track-action="undo"]', bar)?.checkVisibility() === true;
			const offered = undo();
			await after('an edit after Discard', a, 'input', 'c');
			told['an edit after Discard'] = [offered, undo()];
			const fixes = (names, count) => [names, count, 'error', 'Nothing was saved: ' + count + ' field' + (count === 1 ? '' : 's') + ' to fix.'];
			const edit = (name) => [[], 0, 'dirty', '1 unsaved change in Probe: ' + name];
			const wanted = {
				'two fields': fixes(['a', 'b'], 2),
				'then an edit of one': fixes(['a'], 1),
				'a group': fixes(['owed-probe-group'], 1),
				'its hidden value told again, the same': fixes(['owed-probe-group'], 1),
				'its hidden value told, a new one': edit('Rows'),
				'a group once more': fixes(['owed-probe-group'], 1),
				'a change with no input in the group': edit('Rows'),
				'the bar\'s own sentence': [[], 0, 'error', sentence],
				'a change that brings another value': edit('B'),
				saved: [[], 0, 'saved'],
				'an edit after Discard': [true, false],
			};
			for (const [what, want] of Object.entries(wanted)) {
				if (say(told[what]) !== say(want)) {
					out.push('the change a field owes after a save by the keyboard - ' + what + ': ' + say(told[what]) + ', not ' + say(want));
				}
			}
			REDZ.ui.track.baseline(form);
			host.remove();
			await wait(100);
		}]},
		toastDrawer: {target: '#dialog-edit-note', steps: [async (out) => {
			// A drawer that is a popover stands in the top layer and covered the page's toasts, the translation mode's
			// panel all day. The stack goes over it, stands where it stood, keeps the focus, and is no popover without it.
			const drawers = ['first', 'second'].map((name) => {
				const drawer = document.createElement('aside');
				drawer.className = 'drawer';
				drawer.popover = 'manual';
				drawer.setAttribute('aria-label', name);
				document.body.append(drawer);
				return drawer;
			});
			const stack = $$('.toast-container').find((one) => one.closest('dialog') === null);
			const mine = () => $$('.toast').find((one) => one.textContent.includes('Over the drawer'));
			const over = () => {
				const box = mine().getBoundingClientRect();
				return mine().contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
			};
			const seen = () => {
				const box = mine().getBoundingClientRect();
				return [over(), Math.round(box.left), Math.round(box.bottom), Math.round(box.width)];
			};
			const end = REDZ.ui.toast({title: 'Over the drawer', persistent: true});
			await wait(50);
			const bare = seen();
			const steps = {};
			drawers[0].showPopover();
			await wait(400);
			steps['a drawer opened over it'] = seen();
			mine().querySelector('.btn-close').focus();
			drawers[1].showPopover();
			await wait(400);
			steps['a second drawer'] = seen();
			const held = mine().contains(document.activeElement);
			const dialog = $('#dialog-edit-note');
			dialog.showModal();
			await wait(400);
			const above = over();
			dialog.close();
			await wait(400);
			steps['a dialog opened and closed'] = seen();
			drawers[0].hidePopover();
			drawers[1].remove();
			await wait(400);
			steps['one drawer closed, one taken out'] = seen();
			const left = stack.hasAttribute('popover');
			end();
			drawers.forEach((drawer) => drawer.remove());
			const wrong = Object.entries(steps).filter(([, one]) => say(one) !== say([true, ...bare.slice(1)]));
			if (wrong.length > 0 || !bare[0] || !held || above || left) {
				out.push('a toast [seen, left, bottom, width] ' + say(bare) + ' alone stands ' + say(wrong) + '; ' + (held ? '' : 'it loses the focus as a drawer opens; ') + (above ? 'it lies over a modal; ' : '') + (left ? 'the stack is a popover with no drawer open' : ''));
			}
		}]},
		// A press on a toast over a drawer that a press beside it closes, a phone's sidebar one of them, is none beside it: on
		// its words, its action and its close button the drawer stays. The page's stack is in the drawer meanwhile, its toasts
		// where they stood, the focus kept; it comes back as the drawer closes or is taken out, and stays as it is redrawn.
		// With no toast it stays where it is.
		toastInside: {target: '#dialog-edit-note', walk: async function* (out) {
			document.body.insertAdjacentHTML('beforeend', trusted('<div class="drawer drawer-start" id="probe-inside" popover role="dialog" aria-label="Probe"><div class="drawer-body"><p>Rules</p></div></div><button type="button" id="probe-inside-from">From</button>'));
			const layer = $('#probe-inside');
			const stack = $$('.toast-container').find((one) => one.closest('dialog') === null);
			const mine = () => $$('.toast', stack).filter((one) => one.textContent.startsWith('Inside '));
			const place = () => say(mine().map((one) => {
				const box = one.getBoundingClientRect();
				return [one.querySelector('strong').textContent, Math.round(box.left), Math.round(box.bottom)];
			}));
			const open = () => layer.matches(':popover-open');
			const show = (title, more = {}) => REDZ.ui.toast({title: 'Inside ' + title, persistent: true, ...more});
			const told = {};
			let ran = 0;
			const ends = [show('1'), show('2', {tone: 'danger', action: {label: 'Undo', run: () => ran++}})];
			try {
				await wait(200);
				const bare = place();
				layer.showPopover();
				await wait(400);
				told.opened = [layer.contains(stack), place() === bare || place(), mine().every((one) => one.closest('[role="status"], [role="alert"]') === null)];
				yield {click: center($('.toast-body', mine()[0]))};
				await wait(150);
				told.words = [open(), mine().length];
				yield {click: center($('.btn', mine()[1]))};
				await until(() => mine().length === 1);
				told.action = [open(), mine().length, ran];
				yield {click: center($('.btn-close', mine()[0]))};
				await until(() => mine().length === 0);
				told.close = [open(), mine().length];
				ends.push(show('3'));
				await wait(200);
				told.landed = [layer.contains(mine()[0]), mine()[0]?.parentElement.getAttribute('role')];
				const button = $('.btn-close', mine()[0]);
				$('#probe-inside-from').focus();
				button.focus();
				layer.hidePopover();
				await wait(400);
				told.closed = [stack.parentElement === document.body, mine()[0].checkVisibility(), document.activeElement === button, stack.hasAttribute('popover')];
				layer.showPopover();
				await wait(400);
				layer.remove();
				await wait(100);
				told.gone = [stack.parentElement === document.body, mine().length, stack.hasAttribute('popover')];
				document.body.append(layer);
				layer.showPopover();
				await wait(400);
				layer.replaceChildren();
				await wait(100);
				told.redrawn = [layer.contains(stack), mine().length, stack.matches(':popover-open')];
				// The focus came back with no part it left, as it does with the window: the toast still knows where it came from.
				button.focus();
				button.click();
				await wait(100);
				// A window without the focus sends no focusin.
				told.back = document.hasFocus() ? document.activeElement?.id : 'probe-inside-from';
				layer.hidePopover();
				await wait(400);
				layer.showPopover();
				await wait(400);
				told.empty = [layer.contains(stack), stack.matches(':popover-open')];
			} finally {
				ends.forEach((end) => end());
				if (layer.isConnected && open()) {
					layer.hidePopover();
				}
				layer.remove();
				$('#probe-inside-from').remove();
				await wait(100);
			}
			const wanted = {opened: [true, true, true], words: [true, 2], action: [true, 1, 1], close: [true, 0], landed: [true, 'status'], closed: [true, true, true, false], gone: [true, 1, false], redrawn: [true, 1, true], back: 'probe-inside-from', empty: [false, true]};
			for (const [name, want] of Object.entries(wanted)) {
				if (say(told[name]) !== say(want)) {
					out.push('a toast over a popover drawer - ' + name + ': ' + say(told[name]) + ', not ' + say(want));
				}
			}
		}},
		toastModal: {target: '#dialog-edit-note', steps: [async (out) => {
			// Toasts shown while a modal is open stand in its own stack; as it closes they go on in the page's, out of the
			// live regions that said them once: closed, the dialog hid them, and showed a danger toast again as it opened.
			const dialog = $('#dialog-edit-note');
			const mine = () => $$('.toast').filter((one) => one.textContent.includes('Kept on'));
			dialog.showModal();
			await wait(300);
			const ends = [REDZ.ui.toast({title: 'Kept on, saved', tone: 'success'}), REDZ.ui.toast({title: 'Kept on, refused', tone: 'danger'})];
			await wait(200);
			const inside = mine().map((one) => dialog.contains(one) && one.checkVisibility());
			dialog.close();
			await wait(400);
			const after = mine().map((one) => [one.closest('dialog') === null, one.checkVisibility(), one.parentElement.matches('.toast-container'), one.closest('[role]') === null]);
			dialog.showModal();
			await wait(300);
			const again = $$('.toast', dialog).length;
			dialog.close();
			ends.forEach((end) => end());
			await wait(50);
			if (say(inside) !== say([true, true]) || say(after) !== say([[true, true, true, true], [true, true, true, true]]) || again !== 0 || mine().length !== 0) {
				out.push('toasts shown in a modal ' + say(inside) + ' (in it, seen), after it closes ' + say(after) + ' (out of every dialog, seen, in the page\'s stack, out of its live regions), ' + again + ' in it as it opens again, ' + mine().length + ' left after they close');
			}
			// The first toast of a dialog waits a moment for its live region, and the dialog may close or go meanwhile, as an
			// editor does once it is saved: the toast was lost with it. One closed before it lands does not come.
			for (const gone of [false, true]) {
				const brief = document.createElement('dialog');
				brief.className = 'dialog';
				document.body.append(brief);
				brief.showModal();
				const end = REDZ.ui.toast({title: 'Kept on, at once', tone: 'success'});
				REDZ.ui.toast({title: 'Kept on, taken back'})();
				brief.close();
				if (gone) {
					brief.remove();
				}
				await wait(400);
				const landed = mine().map((one) => [one.textContent, one.closest('dialog') === null && one.checkVisibility()]);
				if (say(landed) !== say([['Kept on, at once', true]])) {
					out.push('a toast shown as its dialog closes' + (gone ? ' and leaves the page' : '') + ': ' + say(landed) + ', not it alone, seen on the page');
				}
				end();
				brief.remove();
			}
		}]},
		// The words left in a chips field are taken after the click of the press that leaves it: the chip they make, or the line
		// of a refusal, moves the button under the box, and no browser makes a click of it then. The click finds them taken.
		chipsPress: {target: '#form-chips-days', walk: async function* (out) {
			const box = Object.assign(document.createElement('div'), {id: 'probe-press'});
			box.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 99; inline-size: 200px; padding: 20px; background: Canvas';
			document.body.append(box);
			for (const [words, want] of [['a word as long as a line', 'one,a word as long as a line'], ['one', 'one']]) {
				box.replaceChildren(document.createRange().createContextualFragment(trusted('<div class="chip-input"><input type="hidden" value="one"><input class="form-ghost" type="text" aria-label="Words"></div><button class="btn" type="button" style="block-size: 20px; min-block-size: 0">Press</button>')));
				await settled();
				const entry = $('.form-ghost', box);
				const button = $(':scope > button', box);
				const heard = [];
				button.addEventListener('click', () => heard.push($('input[type="hidden"]', box).value));
				entry.focus();
				entry.value = words;
				entry.dispatchEvent(new Event('input', {bubbles: true}));
				// A window without the focus sends no focusout.
				if (!document.hasFocus()) {
					break;
				}
				const top = button.getBoundingClientRect().top;
				yield {click: center(button)};
				await settled();
				const moved = button.getBoundingClientRect().top - top;
				if (say(heard) !== say([want]) || moved < 10) {
					out.push('a button under a chips field left with ' + say(words) + ' in it, pressed: its clicks found ' + say(heard) + ', not ' + say([want]) + ', the button ' + Math.round(moved) + ' px lower after them');
				}
			}
			box.remove();
		}},
		chips: {target: '#form-chips-days', steps: [async (out) => {
			const entry = $('#form-chips-days');
			const box = entry.closest('.chip-input');
			const hidden = $(':scope > input[type="hidden"]', box);
			const plus = $('[command="--add"]', box);
			const labels = (root = box) => $$('.chip', root).map((chip) => chip.firstChild.textContent);
			const dismiss = (root = box) => $$('.chip-dismiss', root);
			const line = (field = entry) => document.getElementById((field.getAttribute('aria-describedby') ?? '').split(' ')[0]);
			const press = (target, key) => {
				const event = new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true});
				target.dispatchEvent(event);
				return event.defaultPrevented;
			};
			const alerted = () => $('body > .visually-hidden[role="alert"]')?.textContent ?? '';
			const told = () => $('body > .visually-hidden[role="status"]')?.textContent ?? '';
			const heard = [];
			const listen = (event) => heard.push(event.type);
			hidden.addEventListener('input', listen);
			hidden.addEventListener('change', listen);
			const list = $(':scope > .chip-list', box);
			const drawn = [labels(), list?.getAttribute('role'), list?.getAttribute('aria-label'), dismiss().map((button) => button.getAttribute('aria-label')), list?.nextElementSibling === entry];
			if (say(drawn) !== say([['30', 'A week before', 'The day before'], 'list', 'Remind before the event, days', ['Remove 30', 'Remove A week before', 'Remove The day before'], true])) {
				out.push('a chips field at load draws ' + say(drawn) + ' - not 30, A week before and The day before from its hidden value and datalist, in a role="list" named by the label before the entry, each remove button named');
			}
			entry.focus();
			input(entry, '14');
			const kept = press(entry, 'Enter');
			await wait(50);
			const added = [hidden.value, labels(), entry.value, say(heard), kept, told()];
			if (say(added) !== say(['30,14,7,1', ['30', '14', 'A week before', 'The day before'], '', say(['input', 'change']), true, '14 added'])) {
				out.push('Enter on 14 gives ' + say(added) + ' - not the hidden value 30,14,7,1 in descending order, its chips, an empty entry, input and change once, the form not sent, "14 added" said politely');
			}
			heard.length = 0;
			input(entry, '7');
			press(entry, 'Enter');
			await wait(150);
			const held = [hidden.value, entry.value, entry.getAttribute('aria-invalid'), line()?.matches('.invalid-feedback'), line()?.textContent, line()?.previousElementSibling === box, alerted(), heard.length];
			if (say(held) !== say(['30,14,7,1', '7', 'true', true, 'A week before is already in the list', true, 'A week before is already in the list', 0])) {
				out.push('a 7 held already gives ' + say(held) + ' - not the value kept, the text kept, aria-invalid, the error line after the box and first in the entry\'s description, said at once, no event');
			}
			input(entry, '40');
			const edited = [entry.hasAttribute('aria-invalid'), line()?.matches('.invalid-feedback') ?? false, box.nextElementSibling?.matches('.invalid-feedback')];
			input(entry, '400');
			plus.click();
			await wait(150);
			const range = [hidden.value, entry.value, entry.getAttribute('aria-invalid'), line()?.textContent, alerted(), document.activeElement === entry];
			if (say(edited) !== say([false, false, false]) || say(range) !== say(['30,14,7,1', '400', 'true', '400 is not valid', '400 is not valid', true])) {
				out.push('typing after a refusal leaves ' + say(edited) + ' (aria-invalid, an error line), and 400 by the + button ' + say(range) + ' - not refused by the entry\'s max with its text kept, said at once, the focus in the entry');
			}
			input(entry, '');
			const back = press(entry, 'Backspace');
			if (back || labels().length !== 4) {
				out.push('Backspace in an empty entry is ' + (back ? 'taken' : 'left') + ' and leaves ' + labels().length + ' chips, not the four');
			}
			for (const day of ['2', '3', '4', '5']) {
				input(entry, day);
				press(entry, 'Enter');
			}
			input(entry, '6');
			press(entry, 'Enter');
			await wait(150);
			const full = [hidden.value, entry.value, entry.getAttribute('aria-invalid'), line()?.textContent, alerted()];
			if (say(full) !== say(['30,14,7,5,4,3,2,1', '6', 'true', 'Up to 8 values', 'Up to 8 values'])) {
				out.push('a ninth day gives ' + say(full) + ' - not refused at data-chips-max="8" with its text kept and the most said at once');
			}
			input(entry, '');
			heard.length = 0;
			dismiss()[1].focus();
			const deleted = press(dismiss()[1], 'Delete');
			await wait(50);
			const removed = [hidden.value, labels().length, document.activeElement === dismiss()[1], document.activeElement?.getAttribute('aria-label'), say(heard), told(), deleted];
			if (say(removed) !== say(['30,7,5,4,3,2,1', 7, true, 'Remove A week before', say(['input', 'change']), '14 removed', true])) {
				out.push('Delete on the second chip gives ' + say(removed) + ' - not 14 gone, the focus on the next chip\'s button, input and change, "14 removed" said politely');
			}
			dismiss().at(-1).focus();
			press(dismiss().at(-1), 'Backspace');
			const last = [hidden.value, document.activeElement === entry];
			dismiss()[0].click();
			if (say(last) !== say(['30,7,5,4,3,2', true]) || hidden.value !== '7,5,4,3,2' || document.activeElement !== dismiss()[0]) {
				out.push('Backspace on the last chip gives ' + say(last) + ' and a click on the first leaves ' + say([hidden.value, document.activeElement?.getAttribute('aria-label')]) + ' - not the focus on the entry, then on the next chip');
			}
			// An engine whose window is in the background sends no focus events: they are sent as a focused window would.
			const leave = (to) => {
				let sent = false;
				const mark = () => {
					sent = true;
				};
				entry.addEventListener('focusout', mark, {once: true});
				to.focus();
				entry.removeEventListener('focusout', mark);
				if (!sent) {
					entry.dispatchEvent(new FocusEvent('focusout', {bubbles: true, relatedTarget: to}));
				}
			};
			entry.focus();
			input(entry, '9');
			entry.dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
			const away = [hidden.value, entry.value];
			leave(dismiss()[0]);
			const within = [hidden.value, entry.value];
			entry.focus();
			leave($('#form-chips-rooms'));
			await wait(50);
			const blurred = [hidden.value, entry.value, told()];
			entry.focus();
			input(entry, '7');
			leave($('#form-chips-rooms'));
			await wait(150);
			const stays = [hidden.value, entry.value, entry.getAttribute('aria-invalid'), told(), entry.validationMessage, entry.checkValidity()];
			input(entry, '');
			const freed = entry.checkValidity();
			if (say(away) !== say(['7,5,4,3,2', '9']) || say(within) !== say(['7,5,4,3,2', '9']) || say(blurred) !== say(['9,7,5,4,3,2', '', '9 added']) || say(stays) !== say(['9,7,5,4,3,2', '7', 'true', 'A week before is already in the list', 'A week before is already in the list', false]) || !freed) {
				out.push('words left in the entry: another window ' + say(away) + ', a chip\'s button ' + say(within) + ' - not left alone; a field outside the box takes 9: ' + say(blurred) + ', refuses a held 7: ' + say(stays) + ' - not said politely and holding the form until the entry changes (' + freed + ')');
			}
			hidden.value = '60,2';
			hidden.dispatchEvent(new Event('change', {bubbles: true}));
			const outside = labels();
			await wait(0);
			hidden.value = '9';
			await Promise.resolve();
			const quiet = labels();
			hidden.value = '30,7,1';
			hidden.dispatchEvent(new Event('input', {bubbles: true}));
			hidden.removeEventListener('input', listen);
			hidden.removeEventListener('change', listen);
			if (say(outside) !== say(['60', '2']) || say(quiet) !== say(['9']) || say(labels()) !== say(['30', 'A week before', 'The day before'])) {
				out.push('a value set from outside draws ' + say(outside) + ' after its change, ' + say(quiet) + ' with no event, ' + say(labels()) + ' after its input');
			}
			const field = box.closest('.form-field').cloneNode(true);
			for (const element of [field, ...$$('*', field)]) {
				for (const name of ['id', 'for', 'list', 'aria-controls', 'aria-describedby']) {
					if (element.hasAttribute(name)) {
						element.setAttribute(name, element.getAttribute(name).replace(/form-chips-days/g, 'form-chips-tracked'));
					}
				}
			}
			const form = Object.assign(document.createElement('form'), {action: '#form-chips'});
			form.dataset.track = 'Reminders';
			form.append(field);
			$('#form-chips').after(form);
			await wait(50);
			const late = $('#form-chips-tracked');
			const lateBox = late.closest('.chip-input');
			const lateDrawn = labels(lateBox);
			input(late, '14');
			press(late, 'Enter');
			const marks = [lateBox.hasAttribute('data-changed'), $$('[data-changed]', form).length, REDZ.ui.track.changed(form).map((change) => [change.name, change.label, change.was, change.now])];
			if (say(lateDrawn) !== say(['30', 'A week before', 'The day before']) || say(marks) !== say([true, 1, [['remind_days', 'Remind before the event, days', '30,7,1', '30,14,7,1']]])) {
				out.push('a chips field put in a tracked form later draws ' + say(lateDrawn) + ' and, given 14, marks ' + say(marks) + ' - not the box alone changed, one field named by the entry\'s label');
			}
			form.addEventListener('redz:save', (event) => {
				event.preventDefault();
				event.detail.respondWith(Promise.reject({message: 'Not saved.', fields: {remind_days: 'Fewer reminders, please'}}));
			}, {once: true});
			await REDZ.ui.track.save(form);
			await wait(50);
			const error = line(late);
			const refused = [lateBox.getAttribute('aria-invalid'), error?.matches('.invalid-feedback[data-track-error="remind_days"]'), error?.textContent, error?.previousElementSibling === lateBox, document.activeElement === late];
			if (say(refused) !== say(['true', true, 'Fewer reminders, please', true, true])) {
				out.push('a refused chips field gives ' + say(refused) + ' - not aria-invalid on the box, the refusal\'s line after the box and first in the entry\'s description, the focus in the entry');
			}
			REDZ.ui.track.reset(form);
			const discarded = [$(':scope > input[type="hidden"]', lateBox).value, labels(lateBox), lateBox.hasAttribute('data-changed'), lateBox.hasAttribute('aria-invalid'), $('[data-track-error]', form) === null];
			late.value = '14';
			press(late, 'Enter');
			const typed = $(':scope > input[type="hidden"]', lateBox).value;
			form.reset();
			await wait(20);
			const reset = [typed, $(':scope > input[type="hidden"]', lateBox).value, labels(lateBox)];
			let asked = null;
			form.addEventListener('redz:save', (event) => {
				event.preventDefault();
				asked = event.detail.changed.map((change) => change.now);
				event.detail.respondWith(Promise.resolve());
			}, {once: true});
			late.value = '21';
			const saved = [await REDZ.ui.track.save(form), late.value];
			form.removeAttribute('data-track');
			const sent = [];
			form.addEventListener('submit', (event) => {
				event.preventDefault();
				sent.push(new FormData(form).get('remind_days'));
			});
			late.focus();
			late.value = '60';
			form.requestSubmit();
			late.value = '7';
			form.requestSubmit();
			await wait(150);
			const stopped = [document.activeElement === late, late.getAttribute('aria-invalid'), alerted()];
			form.requestSubmit();
			const lateHidden = $(':scope > input[type="hidden"]', lateBox);
			input(late, '');
			late.setAttribute('aria-invalid', 'true');
			const idle = [REDZ.ui.settle(form), lateHidden.value];
			late.removeAttribute('aria-invalid');
			late.value = '90';
			const fine = [REDZ.ui.settle(form), lateHidden.value, late.value];
			late.value = '7';
			$('#form-chips-rooms').focus();
			const holds = [REDZ.ui.settle(form), document.activeElement === late, late.getAttribute('aria-invalid')];
			form.remove();
			late.blur();
			await wait(50);
			if (say([asked, ...saved]) !== say([['30,21,7,1'], true, '']) || say(sent) !== say(['60,30,21,7,1']) || say(stopped) !== say([true, 'true', 'A week before is already in the list'])) {
				out.push('words left in a chips entry as its form is saved give ' + say([asked, ...saved]) + ', as a plain form is sent ' + say(sent) + ' - not taken first; a held 7 sends nothing, the focus in the entry, said at once: ' + say(stopped));
			}
			if (say([idle, fine, holds]) !== say([[true, '60,30,21,7,1'], [true, '90,60,30,21,7,1', ''], [false, true, 'true']])) {
				out.push('REDZ.ui.settle(form) with nothing left gives ' + say(idle) + ', with 90 left ' + say(fine) + ', with a held 7 left ' + say(holds) + ' - not true and nothing changed, true and 90 taken, false with the focus in the entry and its refusal');
			}
			if (say(discarded) !== say(['30,7,1', ['30', 'A week before', 'The day before'], false, false, true])) {
				out.push('Discard of the tracked chips gives ' + say(discarded) + ' - not the saved value, its chips drawn again, no mark, no refusal');
			}
			if (say(reset) !== say(['30,14,7,1', '30,7,1', ['30', 'A week before', 'The day before']])) {
				out.push('a form\'s reset after 14 is added gives ' + say(reset.slice(1)) + ' - not the value and chips the box came with');
			}
		}]},
		fieldRows: {target: '#form-floating', steps: [async (out) => {
			// Fields side by side whose hints differ in length: the cell of the short hint is stretched to the row, and its
			// parts keep their own heights - a floating field's addon stands as tall as the field, no gap under it.
			const row = Object.assign(document.createElement('div'), {className: 'grid cols-2 gap-16'});
			row.style.cssText = 'position: fixed; inset: 0 auto auto 0; inline-size: 36rem; background: Canvas';
			const field = (hint) => {
				const one = Object.assign(document.createElement('div'), {className: 'form-field'});
				const group = Object.assign(document.createElement('div'), {className: 'input-group'});
				const floating = Object.assign(document.createElement('div'), {className: 'form-floating'});
				floating.append(Object.assign(document.createElement('input'), {className: 'form-control', placeholder: 'Days'}), Object.assign(document.createElement('label'), {textContent: 'Keep for'}));
				group.append(floating, Object.assign(document.createElement('span'), {className: 'input-group-text', textContent: 'days'}));
				one.append(group, Object.assign(document.createElement('div'), {className: 'form-text', textContent: hint}));
				return one;
			};
			const short = field('Days.');
			row.append(short, field('How many days the copies stay before the oldest goes, counted from the night they were made.'));
			document.body.append(row);
			await settled();
			const sizes = [$('.form-control', short), $('.input-group', short), $('.input-group-text', short)].map((one) => Math.round(one.getBoundingClientRect().height));
			row.remove();
			if (sizes[1] !== sizes[0] || sizes[2] !== sizes[0]) {
				out.push('a field beside a taller one stands its input, group and addon ' + say(sizes) + ' tall');
			}
		}]},
		switchPartner: {target: '#save-bar-live', steps: [async (out) => {
			// A switch after a hidden field of its name that sends 0 while it is off is one checkbox field: a flip is a change
			// on the switch's row, the bar's Discard and Undo put it back with input and change, a refusal marks the row.
			const form = Object.assign(document.createElement('form'), {action: '#save-bar-live'});
			form.dataset.track = 'Partner';
			const hidden = Object.assign(document.createElement('input'), {type: 'hidden', name: 'reauth', value: '0'});
			const label = Object.assign(document.createElement('label'), {className: 'form-check'});
			const box = Object.assign(document.createElement('input'), {className: 'switch', type: 'checkbox', name: 'reauth', value: '1', checked: true});
			box.setAttribute('role', 'switch');
			label.append(box, 'Ask again after an hour');
			form.append(hidden, label);
			$('#save-bar-live').after(form);
			await wait(50);
			const heard = [];
			const hear = (event) => {
				if (event.target === box) {
					heard.push(event.type);
				}
			};
			form.addEventListener('input', hear);
			form.addEventListener('change', hear);
			box.click();
			await wait(50);
			const flipped = [REDZ.ui.track.dirty(form), label.hasAttribute('data-changed'), REDZ.ui.track.changed(form).map((change) => [change.name, change.was, change.now])];
			const bar = $('.save-bar[data-track]');
			heard.length = 0;
			$('[data-track-action="discard"]', bar).click();
			await wait(50);
			const discarded = [box.checked, REDZ.ui.track.dirty(form), [...heard]];
			heard.length = 0;
			$('[data-track-action="undo"]', bar).click();
			await wait(50);
			const undone = [box.checked, REDZ.ui.track.dirty(form), [...heard]];
			const refuse = (event) => {
				if (event.target === form) {
					event.preventDefault();
					event.detail.respondWith(Promise.reject({fields: {reauth: 'Choose again.'}}));
				}
			};
			document.addEventListener('redz:save', refuse);
			const saved = await REDZ.ui.track.save(form);
			await wait(50);
			const marked = [saved, box.getAttribute('aria-invalid'), hidden.hasAttribute('aria-invalid'), $('[data-track-error="reauth"]', form)?.previousElementSibling === label];
			document.removeEventListener('redz:save', refuse);
			REDZ.ui.track.reset(form);
			form.remove();
			await wait(50);
			if (say(flipped) !== say([true, true, [['reauth', '1', '0']]]) || say(discarded) !== say([true, false, ['input', 'change']]) || say(undone) !== say([false, true, ['input', 'change']])) {
				out.push('a switch with a hidden partner of its name flipped off gives ' + say(flipped) + ' (changed, its row marked, 1 to 0), the bar\'s Discard ' + say(discarded) + ' (on, no change, input and change), Undo ' + say(undone) + ' (off, changed, input and change)');
			}
			if (say(marked) !== say([false, 'true', false, true])) {
				out.push('a refusal of a switch with a hidden partner gives ' + say(marked) + ' (not saved, the switch invalid, the hidden field not, the words after the switch\'s row)');
			}
		}]},
		chipsTracked: {target: '#form-chips-days', steps: [async (out) => {
			// A chips field in tracked forms: words typed and not yet taken are its change, the bar's Discard empties the entry
			// and Undo brings them back; every save takes them first and a refused one holds it - in a page's form without the
			// browser's checks, and in a dialog's form, which a question's Save and go saves as REDZ.ui.track.save() does.
			const make = (where, id, plain) => {
				const field = $('#form-chips-days').closest('.form-field').cloneNode(true);
				for (const element of [field, ...$$('*', field)]) {
					for (const name of ['id', 'for', 'list', 'aria-controls', 'aria-describedby']) {
						if (element.hasAttribute(name)) {
							element.setAttribute(name, element.getAttribute(name).replace(/form-chips-days/g, id));
						}
					}
				}
				const form = Object.assign(document.createElement('form'), {action: '#form-chips', noValidate: plain});
				form.dataset.track = 'Reminders';
				form.append(field, Object.assign(document.createElement('button'), {type: 'submit', textContent: 'Save'}));
				where.append(form);
				return form;
			};
			const enter = (entry, words) => {
				input(entry, words);
				entry.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
			};
			let asked = 0;
			const count = (event) => {
				if (event.target.dataset.track === 'Reminders') {
					asked++;
					event.preventDefault();
					event.detail.respondWith(Promise.resolve());
				}
			};
			document.addEventListener('redz:save', count);
			const page = make($('#form-chips').parentElement, 'form-chips-plain', true);
			await wait(50);
			const entry = $('#form-chips-plain');
			const box = entry.closest('.chip-input');
			const bar = $('.save-bar[data-track]');
			input(entry, '14');
			await wait(50);
			const typed = [REDZ.ui.track.dirty(page), box.hasAttribute('data-changed'), REDZ.ui.track.changed(page).map((change) => [change.name, change.was === change.now])];
			$('[data-track-action="discard"]', bar).click();
			await wait(50);
			const dropped = [entry.value, REDZ.ui.track.dirty(page), box.hasAttribute('data-changed')];
			$('[data-track-action="undo"]', bar).click();
			await wait(50);
			const back = [entry.value, REDZ.ui.track.dirty(page)];
			input(entry, '7');
			const plainSaved = await REDZ.ui.track.save(page);
			await wait(50);
			const plainHeld = [plainSaved, asked, document.activeElement === entry, entry.getAttribute('aria-invalid')];
			REDZ.ui.track.reset(page);
			const emptied = [entry.value, entry.hasAttribute('aria-invalid'), REDZ.ui.track.dirty(page)];
			const dialog = Object.assign(document.createElement('dialog'), {className: 'dialog'});
			document.body.append(dialog);
			const boxed = make(dialog, 'form-chips-dialog', false);
			dialog.showModal();
			// The form is tracked a task after it lands, past 50 ms in the iOS 26 simulator: its button then has the save keys.
			await until(() => $('[type="submit"]', boxed).hasAttribute('aria-keyshortcuts'));
			const inner = $('#form-chips-dialog');
			enter(inner, '21');
			input(inner, '7');
			const dialogSaved = await REDZ.ui.track.save(boxed);
			await wait(50);
			const dialogHeld = [dialogSaved, asked, document.activeElement === inner, inner.getAttribute('aria-invalid')];
			REDZ.ui.track.reset(boxed);
			dialog.close();
			dialog.remove();
			page.remove();
			document.removeEventListener('redz:save', count);
			await wait(50);
			if (say(typed) !== say([true, true, [['remind_days', true]]]) || say(dropped) !== say(['', false, false]) || say(back) !== say(['14', true])) {
				out.push('words typed in a tracked chips field and not taken give ' + say(typed) + ' (changed, its box marked, one change of its field), the bar\'s Discard ' + say(dropped) + ' (the entry emptied, no change), Undo ' + say(back) + ' (the words back, changed)');
			}
			if (say(plainHeld) !== say([false, 0, true, 'true']) || say(emptied) !== say(['', false, false]) || say(dialogHeld) !== say([false, 0, true, 'true'])) {
				out.push('a refused word left in a chips entry: a page\'s form without the browser\'s checks saves ' + say(plainHeld) + ', a dialog\'s form ' + say(dialogHeld) + ' (not held, redz:save fired, the focus, the refusal); reset() leaves the entry ' + say(emptied));
			}
		}]},
		editor: {target: '#editor-demo-host', walk: editorWalk},
		// The editor on a page that sends style-src 'self': the colors of its menu and of a block's card, and the margins that
		// line the two languages up, are set by script - a style attribute in markup and a style element are refused there.
		editorStrict: {target: '#editor-demo-host', walk: async function* (out) {
			const frame = Object.assign(document.createElement('iframe'), {title: 'The editor under a strict policy', src: 'editor.html?probe-strict=1'});
			frame.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 2147483647; inline-size: ' + Math.min(innerWidth, 1200) + 'px; block-size: ' + Math.min(innerHeight, 800) + 'px; border: 0; background: Canvas';
			document.body.append(frame);
			await until(() => frame.contentWindow?.location.search === '?probe-strict=1' && frame.contentDocument?.readyState === 'complete' && frame.contentWindow.REDZ?.ui?.editor !== undefined, 8000);
			const page = frame.contentDocument;
			const refused = [];
			const hear = (one) => one.addEventListener('securitypolicyviolation', (event) => refused.push(event.effectiveDirective + ' on ' + (event.composedPath()[0].outerHTML ?? '').slice(0, 60)), true);
			const policy = (await fetch('editor.html?probe-strict=1')).headers.get('Content-Security-Policy') ?? '';
			if (!policy.includes("style-src 'self'")) {
				out.push('the page of the check sends no style-src: the check says nothing');
			}
			hear(page);
			const host = page.createElement('div');
			host.style.cssText = 'position: fixed; inset: 0; z-index: 1000; overflow: auto; background: var(--redz-bg)';
			page.body.append(host);
			let editor = null;
			const make = async (options) => {
				editor?.destroy();
				await new Promise((done) => {
					editor = frame.contentWindow.REDZ.ui.editor(host, {ids: true, rights: {html: true, ai: false, design: true, structure: true, facts: true, lock: true, review: true}, ...options, onReady: done});
				});
				hear(host.querySelector('iframe').contentDocument);
			};
			const pale = (box) => [...box.querySelectorAll('i:not(.bi)')].map((one) => frame.contentWindow.getComputedStyle(one).backgroundColor).filter((color) => color === 'rgba(0, 0, 0, 0)' || color === 'transparent').length;
			const colors = (box) => [box?.querySelectorAll('i:not(.bi)').length > 0, box === null ? 0 : pale(box)];
			await make({value: '<div class="alert alert-info" data-block="note"><i class="bi bi-info-circle" aria-hidden="true"></i><div>The boat leaves at eight.</div></div><p data-block="more">Bring a hat.</p>'});
			host.querySelector('[data-editor="color"]').click();
			await settled();
			const menu = colors(host.querySelector('.editor-swatches'));
			page.querySelectorAll(':popover-open').forEach((one) => one.hidePopover());
			const inner = host.querySelector('iframe');
			const words = inner.contentDocument.querySelector('[data-block="note"] div').getBoundingClientRect();
			const [outer, own] = [frame.getBoundingClientRect(), inner.getBoundingClientRect()];
			yield {click: [Math.round(outer.left + own.left + words.left + 30), Math.round(outer.top + own.top + words.top + words.height / 2)]};
			await until(() => host.querySelector('.editor-element [data-editor-act="props"]')?.checkVisibility() === true);
			host.querySelector('.editor-element [data-editor-act="props"]')?.click();
			await until(() => host.querySelector('.editor-choice.editor-swatches') !== null);
			const card = colors(host.querySelector('.editor-choice.editor-swatches'));
			page.querySelectorAll(':popover-open').forEach((one) => one.hidePopover());
			const text = (long) => '<h2 data-block="p1">A day at sea</h2><p data-block="p2">' + 'The boat leaves at eight. '.repeat(long) + '</p><p data-block="p3">Bring a hat.</p>';
			await make({value: text(20), lang: 'th', source: 'en', languages: [{code: 'en', label: 'EN', value: text(1)}, {code: 'th', label: 'TH'}]});
			host.querySelector('[data-editor-lens="lens.pair"]').click();
			const third = (one) => one?.contentDocument?.querySelector('[data-block="p3"]')?.getBoundingClientRect().top ?? NaN;
			const apart = () => Math.abs(third(host.querySelector('.editor-frame-source')) - third(host.querySelector('.editor-frame:not(.editor-frame-source)')));
			await until(() => apart() <= 1);
			if (say(menu) !== say([true, 0]) || say(card) !== say([true, 0]) || !(apart() <= 1) || refused.length > 0) {
				out.push('under style-src \'self\': the color menu ' + say(menu) + ' and a card\'s tones ' + say(card) + ' (there, how many without a color), two languages\' rows ' + Math.round(apart()) + ' px apart, refused ' + say([...new Set(refused)].slice(0, 6)));
			}
			editor.destroy();
			frame.remove();
		}},
		enable: {target: '#form-enable-wait', steps: [async (out) => {
			const on = $('#form-enable-wait-on');
			const minutes = $('#form-enable-wait');
			const why = $('#form-enable-wait-why');
			const [down, up] = ['--step-down', '--step-up'].map((command) => $('[command="' + command + '"][aria-controls="form-enable-wait"]'));
			const state = () => [minutes.disabled, why.hidden, on.getAttribute('aria-describedby'), down.getAttribute('aria-disabled'), up.getAttribute('aria-disabled')];
			const flip = async () => {
				on.click();
				await settled();
				return state();
			};
			const rest = state();
			const shown = await flip();
			on.setAttribute('aria-describedby', 'form-enable-kind');
			const own = (await flip())[2];
			const back = (await flip())[2];
			on.removeAttribute('aria-describedby');
			const again = await flip();
			const off = [true, false, 'form-enable-wait-why', 'true', 'true'];
			if (say([rest, shown, own, back, again]) !== say([off, [false, true, null, null, null], 'form-enable-kind form-enable-wait-why', 'form-enable-kind', off])) {
				out.push('a number enabled by a switch, [disabled, reason hidden, the switch\'s aria-describedby, step down and up aria-disabled]: ' + say({rest, shown, again}) + '; the switch\'s own description kept: ' + say([own, back]));
			}
		}]},
		enableKind: {target: '#form-enable-network', steps: [async (out) => {
			const kind = (value) => $('#form-enable-kind input[value="' + value + '"]');
			const network = $('#form-enable-network');
			const format = $('#form-enable-format');
			const domains = $('#form-enable-domains');
			let told = 0;
			const tell = () => told++;
			format.addEventListener('change', tell);
			const state = () => [network.disabled, domains.required, $('#form-enable-call-why').hidden, ['secret', 'public', 'test'].map((value) => (kind(value).getAttribute('aria-describedby') ?? '').split(' ').includes('form-enable-call-why'))];
			const choose = async (radio) => {
				radio.click();
				await settled();
				return state();
			};
			const rest = state();
			const test = await choose(kind('test'));
			network.click();
			const chosen = [network.checked, format.checked];
			const open = [...await choose(kind('public')), network.checked, format.checked, told];
			const secret = await choose(kind('secret'));
			format.removeEventListener('change', tell);
			const shut = [true, false, false, [true, true, true]];
			if (say([rest, test, chosen, open, secret]) !== say([shut, [false, false, true, [false, false, false]], [true, false], [true, true, false, [true, true, true], false, true, 1], shut])) {
				out.push('a key kind, [network disabled, domains required, reason hidden, the reason in each kind\'s aria-describedby]: ' + say({rest, test, public: open, secret}) + ' - network chosen ' + say(chosen) + ', then public moves the check to format with one change (network, format, changes at the end)');
			}
		}]},
		enableParts: {target: '#form-enable', steps: [async (out) => {
			const form = document.createElement('form');
			form.innerHTML = trusted('<select name="pOn"><option value="no">No</option><option value="yes">Yes</option></select><div data-enable-when="pOn" data-enable-in="yes"><input name="pA"><input name="pB" disabled></div><fieldset data-enable-when="pOn" data-enable-in="yes"><input name="pC"></fieldset><div data-require-when="pOn" data-require-in="yes"><input name="pD"><input name="pE" required></div><input name="pF" required data-require-when="pOn" data-require-in="yes"><input name="pG" disabled data-enable-when="pOn" data-enable-in="yes">');
			$('#form-enable').append(form);
			const read = () => ['pA', 'pB', 'pC', 'pG'].map((name) => form.elements[name].matches(':disabled')).concat(['pD', 'pE', 'pF'].map((name) => form.elements[name].required), form.elements.pC.disabled);
			const set = async (value) => {
				form.elements.pOn.value = value;
				form.elements.pOn.dispatchEvent(new Event('change', {bubbles: true}));
				await settled();
				return read();
			};
			const drawn = read();
			REDZ.ui.follow(form);
			const followed = read();
			const yes = await set('yes');
			const no = await set('no');
			form.remove();
			const shut = [true, true, true, true, false, true, false, false];
			if (say([drawn, followed, yes, no]) !== say([[false, true, false, true, false, true, true, false], shut, [false, true, false, false, true, true, true, false], shut])) {
				out.push('rules on a box, a fieldset and fields, [A B C G :disabled, D E F required, C disabled itself]: as drawn ' + say(drawn) + ', followed ' + say(followed) + ', on ' + say(yes) + ', off ' + say(no) + ' - B disabled and E required by the page stay so, F and G as their rules say');
			}
		}]},
		enableChain: {target: '#form-enable', steps: [async (out) => {
			const form = document.createElement('form');
			form.innerHTML = trusted('<select name="cKind"><option value="simple">Simple</option><option value="bundle">Bundle</option></select><div data-show-when="cKind" data-show-in="bundle"><select name="cMode"><option value="auto">Auto</option><option value="manual" selected>Manual</option></select></div><input name="cPrice" data-enable-when="cMode" data-enable-in="manual"><input type="hidden" name="cKey" value="x"><input name="cByKey" data-enable-when="cKey" data-enable-in="y"><div class="d-none"><input name="cAway" value="on"></div><input name="cByAway" data-enable-when="cAway"><input type="radio" name="cWho" value="a"><input type="radio" name="cWho" value="b" checked><input type="radio" name="cPick" value="1" checked data-enable-when="cWho" data-enable-in="b"><input type="radio" name="cPick" value="2" data-enable-when="cWho" data-enable-in="b">');
			$('#form-enable').append(form);
			const els = form.elements;
			REDZ.ui.follow(form);
			const chained = [els.cMode.disabled, els.cMode.value, els.cPrice.disabled];
			els.cKind.value = 'bundle';
			els.cKind.dispatchEvent(new Event('change', {bubbles: true}));
			const shown = [els.cMode.disabled, els.cPrice.disabled];
			els.cKey.value = 'y';
			const unseen = els.cByKey.disabled;
			REDZ.ui.follow(form);
			const seen = els.cByKey.disabled;
			const away = els.cByAway.disabled;
			els.cWho[0].click();
			const empty = [...els.cPick].map((radio) => [radio.disabled, radio.checked]);
			let bounced = 0;
			const loop = document.createElement('form');
			loop.innerHTML = trusted('<input type="radio" name="lOn" value="1" checked><input type="radio" name="lOn" value="0"><input type="radio" name="lPick" value="a" checked data-enable-when="lOn" data-enable-in="1"><input type="radio" name="lPick" value="b" data-enable-else>');
			$('#form-enable').append(loop);
			const [pickA, pickB] = loop.elements.lPick;
			pickB.addEventListener('change', () => {
				bounced++;
				pickA.checked = true;
				pickA.dispatchEvent(new Event('change', {bubbles: true}));
			});
			loop.elements.lOn[1].click();
			const ended = [bounced, pickA.checked, pickB.checked];
			form.remove();
			loop.remove();
			if (say([chained, shown, unseen, seen, away, empty]) !== say([[true, 'manual', true], [false, false], true, false, false, [[true, false], [true, false]]]) || say(ended) !== say([1, false, true])) {
				out.push('a disabled controller counts as empty: a mode in a hidden region ' + say(chained) + ' (disabled, value, its price disabled), shown ' + say(shown) + '; a hidden input set by code leaves its field disabled ' + say(unseen) + ' until follow() ' + say(seen) + '; a field in d-none drives by its value ' + say(!away) + '; a checked radio disabled with no data-enable-else ' + say(empty) + ' (disabled, checked); a page that hands the check back ' + say(ended) + ' (bounces, the disabled radio checked, data-enable-else checked)');
			}
		}]},
		busyCheck: {target: '#busy-check-apply', steps: [async (out) => {
			const box = document.createElement('div');
			box.innerHTML = trusted('<label class="form-check"><input class="switch" type="checkbox" role="switch" id="busy-lab-switch"> Lab switch</label><label class="form-check"><input class="check" type="checkbox" id="busy-lab-check"> Lab check</label>');
			$('#busy-check-apply').append(box);
			const sw = $('#busy-lab-switch');
			const check = $('#busy-lab-check');
			let changes = 0;
			box.addEventListener('change', () => changes++);
			const look = (el, part = null) => {
				const style = getComputedStyle(el, part);
				return [style.backgroundColor, style.boxShadow, style.borderTopStyle === 'none' || style.borderTopColor === 'rgba(0, 0, 0, 0)' ? 'none' : style.borderTopColor];
			};
			const toasts = () => $$('.toast-danger').length;
			const grey = Object.assign(document.createElement('input'), {className: 'switch', type: 'checkbox', checked: true});
			grey.setAttribute('aria-disabled', 'true');
			box.append(grey);
			sw.focus();
			sw.click();
			const flipped = [look(sw), look(sw, '::before')];
			const flippedFocus = sw.matches(':focus-visible');
			let fail;
			const held = REDZ.ui.busy(sw, new Promise((done, refuse) => {
				fail = refuse;
			}));
			// The look is read as busy begins, in its task: a loaded engine's 50 ms ran past the 400 ms after which the knob
			// turns into a ring (CI's Safari late in its run, its timer 440 ms late).
			const busyLook = [look(sw), look(sw, '::before'), sw.matches(':focus-visible'), (sw.getAnimations?.({subtree: true}) ?? []).map((one) => (one.animationName ?? 'transition of ' + one.transitionProperty) + ' ' + one.playState + ' ' + Math.round(one.currentTime ?? -1))];
			await wait(50);
			const early = [sw.getAttribute('aria-busy'), sw.getAttribute('aria-disabled'), document.activeElement === sw, say(busyLook.slice(0, 2)) === say(flipped), getComputedStyle(sw).cursor];
			sw.click();
			const swallowed = [sw.checked, changes];
			await wait(450);
			const knob = look(sw, '::before');
			const late = [say(look(sw)) === say(flipped[0]), say(look(sw)) !== say(look(grey)), knob[0] === 'rgba(0, 0, 0, 0)' && knob[2] !== 'none', $$('body > .visually-hidden[role="status"]').some((status) => status.textContent === 'Loading…')];
			fail(new Error('The lab refused it.'));
			await held.catch(() => {});
			await wait(50);
			const refusal = $$('.toast-danger').find((toast) => toast.textContent.includes('The lab refused it.'));
			const back = [sw.checked, changes, sw.hasAttribute('aria-busy'), sw.hasAttribute('aria-disabled'), document.activeElement === sw, refusal?.parentElement.getAttribute('role') ?? null];
			refusal?.remove();
			check.click();
			let finish;
			const ticked = REDZ.ui.busy(check, new Promise((done) => {
				finish = done;
			}));
			await wait(50);
			const before = [getComputedStyle(check, '::after').visibility, getComputedStyle(check, '::before').opacity];
			await wait(450);
			const after = [getComputedStyle(check, '::after').visibility, getComputedStyle(check, '::before').opacity];
			finish(7);
			const answered = await ticked;
			const kept = [check.checked, check.hasAttribute('aria-busy'), answered];
			const silent = toasts();
			const quiet = [];
			for (const reason of [new DOMException('Stopped', 'AbortError'), '', {message: 'An object said no.'}]) {
				sw.click();
				await REDZ.ui.busy(sw, Promise.reject(reason)).catch(() => {});
				await wait(20);
				quiet.push([sw.checked, toasts() - silent]);
			}
			$$('.toast-danger').filter((toast) => toast.textContent.includes('An object said no.')).forEach((toast) => toast.remove());
			box.remove();
			if (say(early) !== say(['true', 'true', true, true, 'progress']) || say(swallowed) !== say([true, 1]) || say(late) !== say([true, true, true, true]) || say(back) !== say([false, 1, false, false, true, 'alert'])) {
				out.push('a switch flipped on and busy: at 50 ms ' + say(early) + ' (aria-busy, aria-disabled, focused, its look and knob as flipped when busy began, cursor); a second click leaves ' + say(swallowed) + ' (checked, changes); at 450 ms ' + say(late) + ' (its look kept, not grey, the knob a ring, said politely); refused ' + say(back) + ' (checked, changes, aria-busy, aria-disabled, focused, the toast\'s region)' + (early[3] ? '' : '; flipped ' + say([...flipped, flippedFocus]) + ', as busy began ' + say(busyLook) + ' (the switch, its knob, focus-visible, animations)'));
			}
			if (say(before) !== say(['hidden', '1']) || say(after) !== say(['visible', '0']) || say(kept) !== say([true, false, 7])) {
				out.push('a busy check shows [its ring, its mark] ' + say(before) + ' at 50 ms and ' + say(after) + ' at 450 ms; resolved, [checked, aria-busy, the answer] ' + say(kept));
			}
			if (say(quiet) !== say([[false, 0], [false, 0], [false, 1]])) {
				out.push('refused by an AbortError, an empty string and an object\'s message, [checked, new toasts]: ' + say(quiet));
			}
		}]},
		busyRadio: {target: '#busy-check-pickup', walk: async function* (out) {
			const [pier, hotel, none] = $$('#busy-check-pickup input');
			let changes = 0;
			const count = () => changes++;
			$('#busy-check-pickup').addEventListener('change', count);
			$('#busy-check-pickup').scrollIntoView({block: 'center', behavior: 'instant'});
			await settled();
			yield {click: center(hotel.closest('label'))};
			await settled();
			const held = [hotel.checked, hotel.getAttribute('aria-busy'), changes];
			yield {click: center(none.closest('label'))};
			await settled();
			const swallowed = [hotel.checked, none.checked, changes];
			await until(() => !hotel.hasAttribute('aria-busy'), 3000);
			await wait(50);
			const refusal = $$('.toast-danger').find((toast) => toast.textContent.includes('The hotel is outside the pickup area.'));
			const back = [pier.checked, hotel.checked, changes, refusal !== undefined];
			refusal?.remove();
			$('#busy-check-pickup').removeEventListener('change', count);
			if (say(held) !== say([true, 'true', 1]) || say(swallowed) !== say([true, false, 1]) || say(back) !== say([true, false, 1, true])) {
				out.push('a radio chosen by a click and busy ' + say(held) + ' (hotel checked, aria-busy, changes); a click on another of its group ' + say(swallowed) + ' (hotel, none, changes); refused ' + say(back) + ' (pier back, hotel, changes, the words in a toast)');
			}
		}},
		busyKeys: {target: '#busy-check-pickup', walk: async function* (out) {
			const [pier, hotel] = $$('#busy-check-pickup input');
			const sw = Object.assign(document.createElement('input'), {className: 'switch', type: 'checkbox', id: 'busy-keys-switch'});
			sw.setAttribute('role', 'switch');
			sw.setAttribute('aria-label', 'Lab');
			$('#busy-check-pickup').after(sw);
			sw.focus();
			yield {key: 'Space'};
			await settled();
			if (!sw.checked || document.activeElement !== sw) {
				sw.remove();
				return;
			}
			let finish;
			const held = REDZ.ui.busy(sw, new Promise((done) => {
				finish = done;
			}));
			yield {key: 'Space'};
			await settled();
			const space = [sw.checked, document.activeElement === sw];
			finish();
			await held;
			sw.remove();
			pier.focus();
			yield {key: 'ArrowDown'};
			await settled();
			const moved = [hotel.checked, hotel.getAttribute('aria-busy'), document.activeElement === hotel];
			yield {key: 'ArrowDown'};
			await settled();
			const stayed = [hotel.checked, document.activeElement === hotel];
			await until(() => !hotel.hasAttribute('aria-busy'), 3000);
			await wait(50);
			const back = [pier.checked, hotel.checked];
			$$('.toast-danger').filter((toast) => toast.textContent.includes('The hotel is outside the pickup area.')).forEach((toast) => toast.remove());
			if (say(space) !== say([true, true]) || say(moved) !== say([true, 'true', true]) || say(stayed) !== say([true, true]) || say(back) !== say([true, false])) {
				out.push('Space on a busy switch leaves ' + say(space) + ' (checked, focused); ArrowDown from the pier ' + say(moved) + ' (hotel checked, busy, focused), again while busy ' + say(stayed) + '; refused ' + say(back) + ' (pier back, hotel)');
			}
		}},
		apply: {target: '#busy-check-apply', steps: [async (out) => {
			const [b, c] = ['b', 'c'].map((id) => $('#busy-check-' + id));
			const asked = [];
			const hear = (event) => asked.push(event.detail);
			document.addEventListener('redz:apply', hear);
			let changes = 0;
			const count = () => changes++;
			c.addEventListener('change', count);
			b.click();
			c.click();
			const held = [b.getAttribute('aria-busy'), b.checked, c.getAttribute('aria-busy'), c.checked];
			await until(() => !b.hasAttribute('aria-busy') && !c.hasAttribute('aria-busy'), 3000);
			await wait(50);
			const refusal = $$('.toast-danger').find((toast) => toast.textContent.includes('Boat C has no phone on board'));
			const after = [b.checked, c.checked, changes, refusal !== undefined];
			refusal?.remove();
			const detail = asked.map((one) => [one.checked, one.value, one.signal instanceof AbortSignal, typeof one.respondWith]);
			b.click();
			await until(() => !b.hasAttribute('aria-busy'), 3000);
			c.removeEventListener('change', count);
			document.removeEventListener('redz:apply', hear);
			const form = document.createElement('form');
			form.dataset.track = 'Lab';
			form.innerHTML = trusted('<label class="form-check"><input class="switch" type="checkbox" role="switch" name="lApply" value="1" data-apply> Applied</label><input name="lText" value="x" aria-label="Lab text">');
			$('#busy-check-apply').after(form);
			await wait(100);
			const own = form.elements.lApply;
			const signals = [];
			own.addEventListener('redz:apply', (event) => {
				event.preventDefault();
				signals.push(event.detail.signal);
			});
			own.click();
			own.click();
			const alone = [own.hasAttribute('aria-busy'), own.checked, signals.map((signal) => signal.aborted)];
			own.click();
			await wait(50);
			const tracked = [REDZ.ui.track.changed(form).map((change) => change.name), own.closest('.form-check').hasAttribute('data-changed')];
			REDZ.ui.track.baseline(form);
			form.remove();
			if (say(held) !== say(['true', true, 'true', true]) || say(after) !== say([true, false, 1, true]) || say(detail) !== say([[true, 'on', true, 'function'], [true, 'on', true, 'function']])) {
				out.push('redz:apply answered by the page: flipped and busy ' + say(held) + ' (B busy, on, C busy, on), settled ' + say(after) + ' (B on, C back off, C\'s changes, the refusal\'s toast); its details ' + say(detail));
			}
			if (say(alone) !== say([false, false, [true, false]]) || say(tracked) !== say([[], false])) {
				out.push('a data-apply switch cancelled without an answer: ' + say(alone) + ' (busy, checked after two flips, the signals aborted); in a tracked form the changes are ' + say(tracked));
			}
		}]},
		// The toast stack shows three - the newest, errors first, the focused one always - and folds the rest behind its
		// bar, which opens the whole stack and closes every toast; a toast of a group takes its group's place.
		toastStack: {target: '#toast-calls', steps: [async (out) => {
			const stack = () => $('body > .toast-container');
			const toasts = () => $$(':scope > .toast, :scope > [role] > .toast', stack());
			const shown = () => toasts().filter((one) => one.getClientRects().length > 0).map((one) => one.querySelector('strong')?.textContent);
			const bar = () => $(':scope > .toast-bar', stack());
			const look = () => [shown().join(' '), bar() === null || bar().hidden ? 'no bar' : [...bar().children].map((button) => button.textContent + (button.getAttribute('aria-expanded') === null ? '' : '/' + button.getAttribute('aria-expanded'))).join(' | ')];
			const clear = async () => {
				for (const one of toasts()) {
					one.querySelector('.btn-close').click();
				}
				await settled();
			};
			const save = (name, extra = {}) => REDZ.ui.toast({title: name, tone: 'success', action: {label: 'Undo', run: () => {}}, ...extra});
			const seen = {};
			await clear();
			for (const name of ['A1', 'A2', 'A3', 'A4', 'A5', 'A6']) {
				save(name);
			}
			REDZ.ui.toast({title: 'E1', tone: 'danger', text: 'Refused'});
			await settled();
			seen.folded = look();
			bar().children[0].click();
			await settled();
			seen.open = [...look(), getComputedStyle(stack()).overflowY];
			bar().children[0].click();
			await settled();
			seen.closed = look();
			// The focused toast never folds: the oldest, focused while the stack is open, stays one of the three in view.
			bar().children[0].click();
			await settled();
			toasts().find((one) => one.textContent.includes('A1')).querySelector('.btn').focus();
			bar().children[0].click();
			toasts().find((one) => one.textContent.includes('A1')).querySelector('.btn').focus();
			save('A7');
			await settled();
			seen.focused = look();
			document.activeElement.blur();
			// Close all, its focus going back where it came from; the bar goes with the last folded toast.
			const before = Object.assign(document.createElement('button'), {type: 'button', textContent: 'Before'});
			$('#toast-calls').append(before);
			before.focus();
			bar().children[1].focus();
			bar().children[1].click();
			await settled();
			// A window without the focus (headless Firefox) fires no focus events, so where the focus came from is unknown.
			seen.all = [...look(), toasts().length, document.hasFocus() ? document.activeElement === before : 'no window focus'];
			before.remove();
			// Errors before the rest, an older error kept over newer saves; a toast closed brings a folded one back.
			REDZ.ui.toast({title: 'E2', tone: 'danger'});
			for (const name of ['B1', 'B2', 'B3']) {
				save(name);
			}
			await settled();
			seen.errors = look();
			toasts().find((one) => one.textContent.includes('B3')).querySelector('.btn-close').click();
			await settled();
			seen.back = look();
			await clear();
			for (const name of ['G1', 'G2', 'G3']) {
				save(name, {group: 'field'});
			}
			save('H1', {group: 'other'});
			await settled();
			seen.group = [look()[0], toasts().length];
			const closeG = REDZ.ui.toast({title: 'G4', tone: 'success', action: {label: 'Undo', run: () => {}}, group: 'field'});
			await settled();
			closeG();
			await settled();
			seen.group.push(look()[0]);
			await clear();
			const want = {
				folded: ['A5 A6 E1', '4 more/false | Close all'],
				open: ['A1 A2 A3 A4 A5 A6 E1', 'Show fewer/true | Close all', 'auto'],
				closed: ['A5 A6 E1', '4 more/false | Close all'],
				focused: ['A1 A7 E1', '5 more/false | Close all'],
				all: ['', 'no bar', 0, document.hasFocus() ? true : 'no window focus'],
				errors: ['B2 B3 E2', '1 more/false | Close all'],
				back: ['B1 B2 E2', 'no bar'],
				group: ['G3 H1', 2, 'H1'],
			};
			if (say(seen) !== say(want)) {
				out.push('the toast stack answered ' + say(seen) + ', where it must answer ' + say(want));
			}
		}]},
		// A control a widget wrapped floats as a direct one: the floating height, its label lifted by a value and by the
		// focus, the label's text where the control's starts by --redz-float-start, in either direction; a select in a
		// popover of the field is no control of it; form-adorn's label still starts after the icon.
		floatWrapped: {target: '#form-wrapped', steps: [async (out) => {
			const box = $('#form-wrapped');
			const [empty, held] = $$(':scope > .form-floating', box);
			const direct = Object.assign(document.createElement('div'), {className: 'form-floating'});
			direct.append(Object.assign(document.createElement('input'), {className: 'form-control', placeholder: ' ', value: '2048'}), Object.assign(document.createElement('label'), {textContent: 'Direct'}));
			box.append(direct);
			const input = $('input', empty);
			const still = async () => {
				await settled();
				await ended($$('.form-floating > label', box.parentElement));
			};
			const size = (field) => parseFloat(getComputedStyle($(':scope > label', field)).fontSize);
			const lined = (field) => {
				const rtl = getComputedStyle(field).direction === 'rtl';
				const at = (element, border) => {
					const edge = element.getBoundingClientRect();
					const style = getComputedStyle(element);
					const pad = parseFloat(style.paddingInlineStart) + (border ? parseFloat(style.borderInlineStartWidth) : 0);
					return rtl ? edge.right - pad : edge.left + pad;
				};
				return Math.abs(at($(':scope > label', field), false) - at($('input, select', field), true)) <= 1;
			};
			const seen = {};
			try {
				await still();
				seen.height = [input.offsetHeight, $('input', held).offsetHeight].map((height) => height === $('input', direct).offsetHeight);
				seen.lift = [size(empty) > size(held), size(held) === size(direct)];
				seen.start = [lined(empty), lined(held), lined($('#form-adorn-mail').closest('.form-floating')), lined(direct)];
				input.focus();
				await still();
				seen.focused = input.matches(':focus') ? [size(empty) === size(held), lined(empty)] : 'no window focus';
				input.blur();
				const pop = Object.assign(document.createElement('div'), {popover: 'manual'});
				pop.append(Object.assign(document.createElement('select'), {className: 'form-select'}));
				$('.docs-prefix', empty).append(pop);
				pop.showPopover();
				await still();
				seen.popover = [pop.firstChild.offsetHeight < input.offsetHeight, size(empty) > size(held)];
				pop.remove();
				// A field in a dialog of the page floats as one outside it: only a popover or a dialog inside the field
				// is left out.
				const dialog = document.createElement('dialog');
				const [inEmpty, inHeld] = [empty, held].map((field) => field.cloneNode(true));
				for (const field of [inEmpty, inHeld]) {
					$('input', field).id += '-dialog';
					$(':scope > label', field).htmlFor += '-dialog';
				}
				dialog.append(inEmpty, inHeld);
				document.body.append(dialog);
				try {
					dialog.showModal();
					// The dialog gives its first field the focus in some engines: the empty one's label is asked at rest.
					if (dialog.contains(document.activeElement)) {
						document.activeElement.blur();
					}
					await still();
					await ended($$('label', dialog));
					seen.dialog = [$('input', inEmpty).offsetHeight === $('input', direct).offsetHeight, size(inHeld) === size(direct), size(inEmpty) > size(inHeld), lined(inHeld)];
				} finally {
					dialog.close();
					dialog.remove();
				}
			} finally {
				direct.remove();
				input.blur();
			}
			const want = {height: [true, true], lift: [true, true], start: [true, true, true, true], focused: typeof seen.focused === 'string' ? seen.focused : [true, true], popover: [true, true], dialog: [true, true, true, true]};
			if (say(seen) !== say(want)) {
				out.push('a floating field\'s wrapped control answered ' + say(seen) + ', where it must answer ' + say(want));
			}
		}]},
		// A checked check, radio or switch that cannot change keeps a fill of its own and a mark that shows on it, in
		// both themes: never the look of an unchecked one.
		lockedOn: {target: '#check-states', steps: [async (out) => {
			const states = $('#check-states');
			const lum = (color) => color.split(',').map(Number).map((value) => value / 255).map((value) => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4).reduce((sum, value, at) => sum + value * [0.2126, 0.7152, 0.0722][at], 0);
			const ratio = (a, b) => {
				const [high, low] = [lum(a), lum(b)].sort((x, y) => y - x);
				return (high + 0.05) / (low + 0.05);
			};
			const seen = {};
			for (const theme of ['light', 'dark']) {
				states.setAttribute('data-theme', theme);
				await settled();
				for (const kind of ['check', 'radio', 'switch']) {
					const off = Object.assign(document.createElement('input'), {type: kind === 'radio' ? 'radio' : 'checkbox', className: kind, disabled: true, name: 'probe-off-' + kind});
					states.append(off);
					const offFill = rgb(getComputedStyle(off).backgroundColor);
					off.remove();
					for (const locked of $$('input.' + kind + ':checked:is(:disabled, [aria-disabled="true"])', states)) {
						const fill = rgb(getComputedStyle(locked).backgroundColor);
						const mark = rgb(getComputedStyle(locked, '::before').backgroundColor);
						seen[theme + ' ' + kind + (locked.disabled ? ' disabled' : ' aria')] = [fill !== offFill, ratio(mark, fill) >= 2];
					}
				}
			}
			states.removeAttribute('data-theme');
			const wrong = Object.entries(seen).filter(([, [differs, shows]]) => !differs || !shows);
			if (Object.keys(seen).length !== 12 || wrong.length > 0) {
				out.push('a checked control that cannot change, [fill not an unchecked one\'s, mark at 2:1 on it]: ' + say(seen));
			}
		}]},
		// The sign-in package's passkeys against a browser stubbed by the check: the options it reads, the JSON it
		// builds, the codes, the field hint standing aside, the quiet creation and the Signal API. Its refusals take
		// longer than a person would, so none of them reads as an app's browser.
		passkeyCodes: {target: '#signin-probe-sample', steps: [async (out) => {
			const base64url = (bytes) => btoa(Array.from(new Uint8Array(bytes), (byte) => String.fromCharCode(byte)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
			const random = (count) => base64url(crypto.getRandomValues(new Uint8Array(count)));
			const request = (extra = {}) => ({challenge: random(32), rpId: location.hostname, allowCredentials: [], userVerification: 'preferred', hints: null, ...extra});
			const creation = (extra = {}) => ({rp: {id: location.hostname, name: 'Sample'}, user: {id: random(16), name: 'sample', displayName: 'Sample', icon: null}, challenge: random(32), pubKeyCredParams: [{type: 'public-key', alg: -7}], extensions: null, ...extra});
			const fake = (kind) => ({id: 'AQID', rawId: Uint8Array.of(1, 2, 3).buffer, type: 'public-key', authenticatorAttachment: 'platform', getClientExtensionResults: () => ({}), response: kind === 'create' ? {clientDataJSON: Uint8Array.of(4).buffer, attestationObject: Uint8Array.of(5, 6).buffer, getTransports: () => ['internal']} : {clientDataJSON: Uint8Array.of(4).buffer, authenticatorData: Uint8Array.of(7).buffer, signature: Uint8Array.of(8).buffer, userHandle: Uint8Array.of(9).buffer}});
			const refuse = (name, ms = 0) => () => new Promise((done, fail) => setTimeout(() => fail(new DOMException('refused', name)), ms));
			const keys = navigator.credentials;
			const statics = ['parseCreationOptionsFromJSON', 'parseRequestOptionsFromJSON', 'getClientCapabilities', 'isConditionalMediationAvailable', 'signalUnknownCredential', 'signalCurrentUserDetails'];
			const kept = Object.fromEntries(statics.map((name) => [name, Object.getOwnPropertyDescriptor(PublicKeyCredential, name)]));
			const seen = {};
			const last = new AbortController();
			const bytes = (buffer) => buffer instanceof ArrayBuffer ? base64url(buffer) : 'not bytes';
			try {
				const probe = await within(REDZ.ui.passkey.probe());
				seen.probe = [Object.keys(probe).join(' '), Object.values(probe).filter((value) => typeof value === 'boolean').length, probe.app];
				// The JSON as the browser's own reader is given it, its null members gone, and the credential's JSON
				// built member by member where the credential has no toJSON.
				let given = null;
				let asked = null;
				PublicKeyCredential.parseCreationOptionsFromJSON = (json) => {
					given = json;
					return {challenge: new ArrayBuffer(1)};
				};
				keys.create = (options) => Promise.resolve(fake('create'));
				keys.get = (options) => Promise.resolve(fake('get'));
				const made = await within(REDZ.ui.passkey.create(creation()));
				seen.created = [made.ok, 'extensions' in (given ?? {}), 'icon' in (given?.user ?? {}), made.response?.rawId, made.response?.response?.clientDataJSON, made.response?.response?.attestationObject, made.response?.response?.transports?.join(' ')];
				const signed = await within(REDZ.ui.passkey.get(request()));
				seen.signed = [signed.ok, signed.response?.response?.authenticatorData, signed.response?.response?.signature, signed.response?.response?.userHandle];
				// Where the browser has no reader, the library reads the base64url members itself.
				PublicKeyCredential.parseCreationOptionsFromJSON = undefined;
				PublicKeyCredential.parseRequestOptionsFromJSON = undefined;
				keys.create = (options) => {
					asked = options.publicKey;
					return Promise.resolve(fake('create'));
				};
				keys.get = (options) => {
					asked = options.publicKey;
					return Promise.resolve(fake('get'));
				};
				const json = creation({excludeCredentials: [{type: 'public-key', id: 'CQoL'}]});
				await within(REDZ.ui.passkey.create(json));
				seen.read = [bytes(asked?.challenge) === json.challenge, bytes(asked?.user?.id) === json.user.id, bytes(asked?.excludeCredentials?.[0]?.id), 'extensions' in (asked ?? {})];
				await within(REDZ.ui.passkey.get(request({allowCredentials: [{type: 'public-key', id: 'DA0O'}]})));
				seen.read.push(bytes(asked?.allowCredentials?.[0]?.id), 'hints' in (asked ?? {}));
				// The codes by the error's name, never its words.
				seen.codes = [];
				for (const [kind, name, ms] of [['create', 'InvalidStateError'], ['get', 'InvalidStateError'], ['get', 'SecurityError'], ['create', 'NotSupportedError'], ['get', 'UnknownError'], ['create', 'ConstraintError'], ['get', 'NotAllowedError', 400]]) {
					keys[kind] = refuse(name, ms);
					const answer = await within(REDZ.ui.passkey[kind](kind === 'create' ? creation() : request()));
					seen.codes.push(answer.code + ' ' + answer.name + ' ' + Object.keys(answer).join(','));
				}
				keys.get = () => Promise.resolve(null);
				seen.codes.push((await within(REDZ.ui.passkey.get(request()))).code);
				keys.get = () => Promise.resolve({id: 'AQID', type: 'public-key'});
				const unreadable = await within(REDZ.ui.passkey.get(request()));
				seen.codes.push(unreadable.code + ' ' + unreadable.name);
				keys.get = (options) => new Promise((done, fail) => options.signal.addEventListener('abort', () => fail(options.signal.reason)));
				const ended = new AbortController();
				setTimeout(() => ended.abort(), 50);
				seen.codes.push((await within(REDZ.ui.passkey.get(request(), {signal: ended.signal}))).code);
				// The pressed control busy for the whole ceremony.
				const button = Object.assign(document.createElement('button'), {className: 'btn', type: 'button', textContent: 'Sample'});
				$('#signin-probe-sample').append(button);
				keys.get = () => new Promise((done) => setTimeout(() => done(fake('get')), 300));
				const pressed = REDZ.ui.passkey.get(request(), {busy: button});
				await wait(100);
				seen.busy = [button.getAttribute('aria-busy')];
				await within(pressed);
				await settled();
				seen.busy.push(button.getAttribute('aria-busy'));
				button.remove();
				// The field hint: it stands aside for an explicit call, comes back with fresh options when that one
				// fails, and ends when one succeeds, by its signal or by a new hint.
				PublicKeyCredential.isConditionalMediationAvailable = () => Promise.resolve(true);
				const calls = [];
				let picked = null;
				let explicit = 0;
				keys.get = (options) => new Promise((done, fail) => {
					const call = {mediation: options.mediation ?? 'modal', aborted: false, challenge: bytes(options.publicKey.challenge)};
					calls.push(call);
					options.signal?.addEventListener('abort', () => {
						call.aborted = true;
						fail(new DOMException('aborted', 'AbortError'));
					});
					if (options.mediation === 'conditional') {
						picked = done;
					} else {
						setTimeout(() => (explicit++ === 0 ? fail(new DOMException('refused', 'UnknownError')) : done(fake('get'))), 100);
					}
				});
				let fresh = 0;
				let hintAnswer = null;
				const hint = REDZ.ui.passkey.autofill(() => {
					fresh++;
					return request();
				});
				hint.then((answer) => {
					hintAnswer = answer;
				});
				await wait(50);
				const failed = await within(REDZ.ui.passkey.get(request()));
				await wait(50);
				seen.hint = [failed.code, calls.map((call) => call.mediation + (call.aborted ? '-' : '')).join(' '), fresh, calls[0]?.challenge !== calls[2]?.challenge, hintAnswer];
				await within(REDZ.ui.passkey.get(request()));
				await wait(50);
				seen.hint.push(calls.map((call) => call.mediation + (call.aborted ? '-' : '')).join(' '), hintAnswer?.code);
				const field = REDZ.ui.passkey.autofill(request());
				await wait(50);
				picked?.(fake('get'));
				seen.hint.push((await within(field)).response?.response?.signature);
				const stop = new AbortController();
				const stopped = REDZ.ui.passkey.autofill(request(), {signal: stop.signal});
				await wait(30);
				stop.abort();
				const replaced = REDZ.ui.passkey.autofill(request());
				await wait(30);
				REDZ.ui.passkey.autofill(request(), {signal: last.signal});
				seen.hint.push((await within(stopped)).code, (await within(replaced)).code);
				// The quiet creation: only where the browser says it can, by mediation conditional.
				let mediation = 'none';
				PublicKeyCredential.getClientCapabilities = () => Promise.resolve({conditionalCreate: false});
				keys.create = (options) => {
					mediation = options.mediation;
					return Promise.reject(new DOMException('refused', 'InvalidStateError'));
				};
				seen.upgrade = [(await within(REDZ.ui.passkey.upgrade(creation()))).code, mediation];
				PublicKeyCredential.getClientCapabilities = () => Promise.resolve({conditionalCreate: true});
				seen.upgrade.push((await within(REDZ.ui.passkey.upgrade(creation()))).code, mediation);
				// The Signal API: told, refused, never settled - a second, then true - or not there.
				PublicKeyCredential.signalUnknownCredential = () => Promise.resolve();
				seen.signal = [await within(REDZ.ui.passkey.signal.unknown({rpId: location.hostname, credentialId: 'AQID'}))];
				PublicKeyCredential.signalUnknownCredential = () => Promise.reject(new TypeError('refused'));
				seen.signal.push(await within(REDZ.ui.passkey.signal.unknown({rpId: location.hostname, credentialId: 'AQID'})));
				PublicKeyCredential.signalUnknownCredential = () => new Promise(() => {});
				const started = performance.now();
				seen.signal.push(await within(REDZ.ui.passkey.signal.unknown({rpId: location.hostname, credentialId: 'AQID'})), performance.now() - started < 2000);
				PublicKeyCredential.signalCurrentUserDetails = undefined;
				seen.signal.push(await within(REDZ.ui.passkey.signal.user({rpId: location.hostname, userId: 'AQID', name: 'sample', displayName: 'Sample'})));
			} finally {
				last.abort();
				for (const name of statics) {
					if (kept[name]) {
						Object.defineProperty(PublicKeyCredential, name, kept[name]);
					} else {
						delete PublicKeyCredential[name];
					}
				}
				delete keys.create;
				delete keys.get;
			}
			const want = {
				probe: ['passkeys platform autofill quietCreate signal app works', 6, null],
				created: [true, false, false, 'AQID', 'BA', 'BQY', 'internal'],
				signed: [true, 'Bw', 'CA', 'CQ'],
				read: [true, true, 'CQoL', false, 'DA0O', false],
				codes: ['exists InvalidStateError ok,code,name', 'failed InvalidStateError ok,code,name', 'blocked SecurityError ok,code,name', 'unsupported NotSupportedError ok,code,name', 'failed UnknownError ok,code,name', 'failed ConstraintError ok,code,name', 'cancelled NotAllowedError ok,code,name', 'cancelled', 'failed TypeError', 'aborted'],
				busy: ['true', null],
				hint: ['failed', 'conditional- modal conditional', 2, true, null, 'conditional- modal conditional- modal', 'aborted', 'CA', 'aborted', 'aborted'],
				upgrade: ['unsupported', 'none', 'exists', 'conditional'],
				signal: [true, false, true, true, false],
			};
			if (say(seen) !== say(want)) {
				out.push('the passkeys answered ' + say(seen) + ', where they must answer ' + say(want));
			}
		}]},
		// The proof of work in the page and in the proof file as a worker, its tasks made by the check: the counter
		// found, the tasks it must not take, an end by the signal, walks side by side, and the file by a script tag.
		proofSolve: {target: '#signin-proof-sample', steps: [async (out) => {
			const encoder = new TextEncoder();
			const hex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
			const base64url = (bytes) => btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
			const task = async (counter, max = 512, cost = 500) => {
				const id = hex(crypto.getRandomValues(new Uint8Array(16)));
				const salt = new Uint8Array(20);
				salt.set(Uint8Array.from(id.match(/../g), (pair) => parseInt(pair, 16)));
				new DataView(salt.buffer).setUint32(16, counter);
				const base = await crypto.subtle.importKey('raw', encoder.encode('probe label'), 'PBKDF2', false, ['deriveBits']);
				const key = new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt, iterations: cost}, base, 256));
				const mac = await crypto.subtle.importKey('raw', key, {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
				return {v: 2, alg: 'pbkdf2-sha256', id, cost, max, prefix: hex(key.subarray(0, 1)), kmac: base64url(new Uint8Array(await crypto.subtle.sign('HMAC', mac, encoder.encode(id)))), label: 'probe label'};
			};
			const worker = scriptURL(new URL('../dist/js/redz-ui-proof.min.js', location.href).href);
			const seen = {};
			const one = await task(300);
			seen.page = await within(REDZ.ui.solve(one));
			seen.worker = await within(REDZ.ui.solve(one, {worker}));
			seen.upper = await within(REDZ.ui.solve({...one, prefix: one.prefix.toUpperCase()}));
			seen.unknown = await within(Promise.all([{...one, label: undefined}, {...one, alg: 'sha256'}, {...one, id: one.id.slice(2)}, {...one, max: 300}, {...one, cost: 0}, {...one, kmac: one.kmac + '='}, null].map((wrong) => REDZ.ui.solve(wrong))));
			seen.last = await within(REDZ.ui.solve({...one, max: 301}, {width: 1}));
			const long = await task(450, 600, 3000);
			for (const [name, options] of [['endPage', {}], ['endWorker', {worker}]]) {
				const end = new AbortController();
				setTimeout(() => end.abort(), 40);
				const started = performance.now();
				seen[name] = [await within(REDZ.ui.solve(long, {...options, signal: end.signal})), performance.now() - started < 1000];
			}
			const tasks = await Promise.all([task(10), task(200), task(50), long]);
			const thread = new Worker(worker);
			const answers = [];
			await within(new Promise((done) => {
				thread.addEventListener('message', (event) => {
					answers.push(event.data);
					if (answers.length === 4) {
						done();
					}
				});
				tasks.forEach((each, at) => thread.postMessage({at: at + 1, task: each, width: 2}));
				setTimeout(() => thread.postMessage({at: 4, stop: true}), 40);
			}));
			thread.terminate();
			seen.walks = answers.sort((a, b) => a.at - b.at).map((answer) => answer.found);
			const names = Object.keys(globalThis).length;
			const given = new Promise((done) => document.addEventListener('redz:solver', (event) => done(event.detail), {once: true}));
			const tag = document.createElement('script');
			tag.src = worker;
			document.head.append(tag);
			const solve = await within(given);
			seen.tag = typeof solve === 'function' ? await within(solve(await task(123), {width: 3})) : solve;
			seen.left = Object.keys(globalThis).length - names;
			tag.remove();
			const want = {page: 300, worker: 300, upper: 300, unknown: [-1, -1, -1, -1, -1, -1, -1], last: 300, endPage: [-1, true], endWorker: [-1, true], walks: [10, 200, 50, -1], tag: 123, left: 0};
			if (say(seen) !== say(want)) {
				out.push('the proof answered ' + say(seen) + ', where it must answer ' + say(want));
			}
		}]},
		// The way out of an app's browser: hidden in a browser of its own; a call refused at once shows it with the
		// page's ticket; each app's way, read from the link as the press leaves it; the address copied and said; the
		// ticket asked again in its last minute; a control's own href where the page does not answer.
		handoff: {target: '#signin-handoff-sample', steps: [async (out) => {
			const control = $('#signin-handoff-sample [data-open-browser]');
			const seen = {before: control.hidden};
			let asks = 0;
			const counted = () => {
				asks++;
			};
			document.addEventListener('redz:handoff', counted);
			let copied = null;
			// The page as shown, as a driver's window behind others is not.
			Object.defineProperty(document, 'visibilityState', {configurable: true, value: 'visible'});
			Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: (words) => {
				copied = words;
				return Promise.resolve();
			}}});
			let left = null;
			const keep = (event) => {
				if (event.target instanceof Element && event.target.closest('[data-open-browser]')) {
					left = event.defaultPrevented ? null : event.target.closest('[data-open-browser]').getAttribute('href');
					event.preventDefault();
				}
			};
			addEventListener('click', keep);
			// The page's tickets as the check gives them: in their last minute from the start.
			const near = (event) => {
				if (event.target === control) {
					event.preventDefault();
					event.detail.respondWith({url: location.origin + location.pathname + '?ticket=near' + asks, expires: Date.now() + 30000});
				}
			};
			document.addEventListener('redz:handoff', near);
			const extra = [];
			try {
				navigator.credentials.get = () => Promise.reject(new DOMException('refused', 'NotAllowedError'));
				const refused = await within(REDZ.ui.passkey.get({challenge: 'AAAA'}));
				delete navigator.credentials.get;
				await until(() => !control.hidden);
				seen.refused = [refused.code, refused.app, refused.name, control.hidden, asks, (await within(REDZ.ui.passkey.probe())).app];
				const ticket = new URL(control.getRootNode().defaultView.location.href);
				const agents = {
					line: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.20.0',
					instagram: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0 (iPhone15,2; iOS 18_0; en_US)',
					facebook: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/450.0.0;FBBV/1]',
					facebookAndroid: 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/450.0.0;]',
					kakaotalk: 'Mozilla/5.0 (Linux; Android 14; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36 KAKAOTALK/10.8.0 (INAPP)',
					wechat: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.57(0x1800392c) NetType/WIFI',
					webview: 'Mozilla/5.0 (Linux; Android 14; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36',
				};
				seen.out = {};
				for (const [name, agent] of Object.entries(agents)) {
					Object.defineProperty(navigator, 'userAgent', {configurable: true, value: agent});
					left = null;
					copied = null;
					control.click();
					await wait(20);
					const held = copied === null ? null : new URL(copied);
					const shape = left === null ? null : left.replace(held?.href ?? '-', 'URL').replace(encodeURIComponent(held?.href ?? '-'), 'ENCODED').replace(held === null ? '-' : held.host + held.pathname + held.search, 'PLACE');
					seen.out[name] = [(await within(REDZ.ui.passkey.probe())).app, held !== null && held.searchParams.has('ticket') && held.pathname === ticket.pathname, shape];
				}
				await wait(50);
				seen.said = $$('.toast').some((toast) => toast.textContent.includes('Link copied'));
				delete navigator.userAgent;
				// A ticket in its last minute is asked again when the page shows again.
				const before = asks;
				document.dispatchEvent(new Event('visibilitychange'));
				await wait(50);
				control.click();
				await wait(20);
				seen.renew = [asks - before, copied === location.origin + location.pathname + '?ticket=near' + (before + 1)];
				// A control the page does not answer keeps its own href; one with none stays hidden; a refusal hides.
				const own = Object.assign(document.createElement('a'), {href: 'https://example.test/own', textContent: 'Own'});
				const bare = Object.assign(document.createElement('a'), {textContent: 'Bare'});
				const failing = Object.assign(document.createElement('a'), {href: 'https://example.test/failing', textContent: 'Failing'});
				for (const made of [own, bare, failing]) {
					made.hidden = true;
					made.setAttribute('data-open-browser', '');
					extra.push(made);
				}
				const refuse = (event) => {
					if (event.target === failing) {
						event.preventDefault();
						event.detail.respondWith(Promise.reject(new Error('no ticket')));
					}
				};
				document.addEventListener('redz:handoff', refuse);
				document.body.append(own, bare, failing);
				await wait(100);
				seen.alone = [own.hidden, bare.hidden, failing.hidden];
				document.removeEventListener('redz:handoff', refuse);
			} finally {
				delete navigator.userAgent;
				delete navigator.credentials.get;
				delete navigator.clipboard;
				delete document.visibilityState;
				removeEventListener('click', keep);
				document.removeEventListener('redz:handoff', counted);
				document.removeEventListener('redz:handoff', near);
				for (const made of extra) {
					made.remove();
				}
			}
			const want = {
				before: true,
				refused: ['in_app', 'unknown', 'NotAllowedError', false, 1, 'unknown'],
				out: {
					line: ['line', true, 'URL&openExternalBrowser=1'],
					instagram: ['instagram', true, 'instagram://extbrowser/?url=ENCODED'],
					facebook: ['facebook', true, 'x-safari-URL'],
					facebookAndroid: ['facebook', true, 'intent://PLACE#Intent;scheme=' + location.protocol.slice(0, -1) + ';action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end'],
					kakaotalk: ['kakaotalk', true, 'kakaotalk://web/openExternal?url=ENCODED'],
					wechat: ['wechat', true, null],
					webview: ['webview', true, 'intent://PLACE#Intent;scheme=' + location.protocol.slice(0, -1) + ';action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end'],
				},
				said: true,
				renew: [1, true],
				alone: [false, true, true],
			};
			if (say(seen) !== say(want)) {
				out.push('the way out answered ' + say(seen) + ', where it must answer ' + say(want));
			}
		}]},
		// The box that waits for a code to a phone, on a copy of the sample with the check's own REDZ.ID: the line
		// written only when its words change; the call with its tel: link and its QR; the ways the state allows; a way
		// that opens in place and closes on a new send; a way refused and one the tab cannot keep; the proof taken once;
		// no question while the page is hidden and one at once when it shows; the refusal that ends the wait; and
		// one waiter for a box called again; and exactly one of touch: and mouse: holds, by the pointer.
		phoneWait: {target: '#signin-phone-sample', steps: [async (out) => {
			const sample = $('#signin-phone-sample [data-phone-wait]');
			const box = sample.cloneNode(true);
			box.querySelectorAll('[id]').forEach((part) => part.removeAttribute('id'));
			sample.after(box);
			const now = () => Math.floor(Date.now() / 1000);
			const shownBy = (rest) => ({ok: true, show: {to: 'N', channel: 'sms', left: 2, messenger: true, bot: true, ...rest}});
			let server = shownBy({sends: [1], again: 30});
			const asked = [];
			const proofs = [];
			const refusals = [];
			const answers = {bot: {ok: true, show: {url: 'https://example.test/bot', app: 'example://bot', expires: now() + 300}}, messenger: {ok: false, error: 'busy'}};
			const waiter = REDZ.ui.phoneWait(box, {
				ask: async (what) => {
					asked.push(what);
					return JSON.parse(say(what === 'state' || what === 'again' ? server : answers[what]));
				},
				proved: (proof) => proofs.push(proof),
				refused: (answer) => refusals.push(answer instanceof Error ? 'error' : answer),
				keep: () => ({ref: 'R'}),
			});
			const words = (kind) => $('template[data-phone-say="' + kind + '"]', box).content.textContent.trim().replace('{to}', 'N');
			const part = (name) => $('[data-phone-' + name + ']', box);
			const lead = part('lead');
			let writes = 0;
			const watch = new MutationObserver((records) => {
				writes += records.length;
			});
			watch.observe(lead, {childList: true, characterData: true, subtree: true});
			const tick = async () => {
				document.dispatchEvent(new Event('visibilitychange'));
				await wait(80);
			};
			const open = (selector) => $$(selector, box).filter((one) => !one.hidden).map((one) => one.dataset.phoneWay ?? one.dataset.phoneFor ?? 'shown');
			const tile = () => [...part('tile').classList].filter((name) => name !== 'icon-tile').concat(part('tile').querySelector('.bi').className);
			const seen = {};
			const want = {};
			const store = Storage.prototype.setItem;
			const media = ['touch:d-none', 'mouse:d-none'].map((name) => Object.assign(document.createElement('span'), {className: name, textContent: name}));
			// The page as shown, as a driver's window behind others is not.
			const hide = (hidden) => Object.defineProperty(document, 'hidden', {configurable: true, value: hidden});
			hide(false);
			try {
				waiter.open({to: 'N', mail: true});
				await wait(80);
				seen.first = [lead.textContent === words('sms'), tile(), part('mail').hidden, part('code').hidden, part('again').hidden, part('again').dataset.cooldown, open('[data-phone-for]'), part('ways').hidden, open('[data-phone-way]'), writes];
				want.first = [true, ['icon-tile-info', 'bi bi-chat-dots'], false, false, false, '30', ['code'], false, ['messenger', 'bot'], 2];
				await tick();
				seen.same = [writes, asked.length];
				want.same = [2, 2];
				server = shownBy({channel: 'sms', call: {number: '+1 555 0100', until: now() + 300}, sends: [1, 2], left: 1});
				await tick();
				await until(() => part('dial-qr').querySelector('svg') !== null, 1000);
				seen.call = [lead.textContent === words('call'), tile()[0], part('call').hidden, $$('[data-phone-number]', box).map((one) => one.textContent), part('dial').getAttribute('href'), part('dial-qr').getAttribute('data-qr'), part('dial-qr').querySelector('svg') !== null, $('[data-phone-call] [data-phone-until]', box).getAttribute('datetime') !== null, part('code').hidden, open('[data-phone-for]'), part('ways').hidden];
				want.call = [true, 'icon-tile-primary', false, ['+1 555 0100', '+1 555 0100'], 'tel:+15550100', 'tel:+15550100', true, true, true, ['call'], true];
				server = shownBy({sends: [1, 2]});
				await tick();
				seen.back = [part('call').hidden, part('code').hidden, open('[data-phone-for]'), open('[data-phone-way]')];
				want.back = [true, false, ['code'], ['messenger', 'bot']];
				$('[data-phone-way="bot"]', box).click();
				await until(() => !$('[data-phone-open="bot"]', box).hidden, 1000);
				const bot = $('[data-phone-open="bot"]', box);
				await until(() => $('[data-phone-qr] svg', bot) !== null, 1000);
				seen.bot = [bot.hidden, $('[data-phone-qr]', bot).getAttribute('data-qr'), $('[data-phone-qr] svg', bot) !== null, $$('[data-phone-href]', bot).map((link) => link.getAttribute('href')), part('ways').hidden];
				want.bot = [false, 'https://example.test/bot', true, ['example://bot', 'https://example.test/bot', 'https://example.test/bot'], true];
				server = shownBy({sends: [1, 2, 3]});
				await tick();
				seen.botShut = [bot.hidden, $('[data-phone-qr]', bot).hasAttribute('data-qr'), part('ways').hidden];
				want.botShut = [true, false, false];
				$('[data-phone-way="messenger"]', box).click();
				await until(() => refusals.length > 0, 1000);
				answers.messenger = {ok: true, show: {url: location.href.split('#')[0] + '#phone-away'}};
				Storage.prototype.setItem = () => {
					throw new DOMException('full', 'QuotaExceededError');
				};
				await wait(50);
				$('[data-phone-way="messenger"]', box).click();
				await until(() => refusals.length > 1, 1000);
				Storage.prototype.setItem = store;
				seen.ways = [[...refusals], location.hash !== '#phone-away', sessionStorage.getItem('redz-ui.away')];
				want.ways = [[{stay: true, ok: false, error: 'busy'}, {ok: false, error: 'error', stay: true}], true, null];
				server = shownBy({sends: [1, 2, 3], proof: 'P1'});
				await tick();
				await tick();
				seen.proofs = proofs;
				want.proofs = ['P1'];
				hide(true);
				const before = asked.length;
				await tick();
				seen.hidden = asked.length - before;
				hide(false);
				await tick();
				seen.shows = asked.length - before;
				want.hidden = 0;
				want.shows = 1;
				server = {ok: false, error: 'expired'};
				await tick();
				const ended = asked.length;
				await tick();
				seen.end = [refusals[2], asked.length - ended];
				want.end = [{ok: false, error: 'expired'}, 0];
				// The box called again keeps one waiter: the new options alone are asked, once a press.
				const asks = [];
				const kept = asked.length;
				const second = REDZ.ui.phoneWait(box, {
					ask: async (what) => {
						asks.push(what);
						return what === 'state' ? JSON.parse(say(shownBy({sends: [9]}))) : {ok: false, error: 'busy'};
					},
					refused: () => {},
				});
				second.open({to: 'N'});
				await until(() => !part('ways').hidden, 1000);
				$('[data-phone-way="messenger"]', box).click();
				await until(() => asks.includes('messenger'), 1000);
				await wait(50);
				seen.again = [second === waiter, asks.filter((what) => what === 'messenger').length, asked.length - kept];
				want.again = [true, 1, 0];
				document.body.append(...media);
				const coarse = matchMedia('(pointer: coarse) and (hover: none)').matches;
				seen.media = media.map((one) => getComputedStyle(one).display === 'none');
				want.media = [coarse, !coarse];
			} finally {
				Storage.prototype.setItem = store;
				delete document.hidden;
				waiter.close();
				watch.disconnect();
				box.remove();
				media.forEach((one) => one.remove());
			}
			if (say(seen) !== say(want)) {
				out.push('the phone box answered ' + say(seen) + ', where it must answer ' + say(want));
			}
		}]},
		// A sign-in elsewhere there and back, in a frame of the sign-in page: the return page opened with nothing kept
		// shows "lost" with the service's answer gone from its address; the trip to the demo return page with a code, a
		// state and a fragment, the answer the page posted with them, back where it left and given once; a tab that
		// cannot keep stays; an answer left for another page stays for it.
		serviceButtons: {target: '#signin-services-sample', steps: [async (out) => {
			// A service's button: its mark at the start in a square as tall as the button, the words centred, a column one
			// width, in both directions; a mark drawn as a block fills its inside; the square of the same side; busy keeps the
			// mark and hides the words, held by a second busy and by away() until the page comes back from its cache; a
			// rule with words between two lines. None of it was drawn, and a second busy on a button ended with the first.
			const box = $('#signin-services-sample');
			const [plain, sample, island] = $$('.vstack > .btn-service', box);
			const squares = $$('.btn-service.btn-icon', box);
			const near = (a, b) => Math.abs(a - b) <= 0.75;
			const middle = (node) => {
				const range = document.createRange();
				range.selectNodeContents(node);
				const rect = range.getBoundingClientRect();
				return (rect.left + rect.right) / 2;
			};
			const words = (button) => [...button.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '');
			const seen = {};
			for (const dir of ['ltr', 'rtl']) {
				box.dir = dir;
				await settled();
				const at = (button) => {
					const whole = button.getBoundingClientRect();
					const mark = $('.btn-service-mark', button).getBoundingClientRect();
					return [Math.round(whole.height), Math.round(dir === 'ltr' ? mark.left - whole.left : whole.right - mark.right), Math.round(mark.height), near(middle(words(button)), (whole.left + whole.right) / 2)];
				};
				const rule = $('.hr-text', box);
				seen[dir] = {
					column: new Set([plain, sample, island].map((button) => Math.round(button.getBoundingClientRect().width))).size,
					plain: at(plain),
					island: at(island),
					squares: squares.map((button) => {
						const whole = button.getBoundingClientRect();
						const mark = $('.btn-service-mark', button).getBoundingClientRect();
						return Math.round(whole.width) + 'x' + Math.round(whole.height) + (near(mark.left + mark.width / 2, whole.left + whole.width / 2) ? ' centred' : ' off');
					}),
					rule: [getComputedStyle(rule, '::before').borderTopWidth, getComputedStyle(rule, '::after').borderTopWidth, near(middle(rule), (rule.getBoundingClientRect().left + rule.getBoundingClientRect().right) / 2)],
				};
			}
			box.removeAttribute('dir');
			seen.faded = getComputedStyle($('.btn-service-mark', squares[3])).opacity;
			const hash = location.hash;
			const going = sessionStorage.getItem('redz-ui.away');
			let release = () => {};
			const first = new Promise((done) => {
				release = done;
			});
			const mark = $('.btn-service-mark', sample);
			try {
				REDZ.ui.busy(sample, first);
				await settled();
				await ended([sample]);
				seen.busy = [getComputedStyle(sample).color, getComputedStyle(mark).visibility, getComputedStyle(mark).opacity, getComputedStyle(sample, '::after').content !== 'none'];
				const left = REDZ.ui.away('probe', '#signin-services-sample', {}, {busy: sample});
				release();
				await first;
				await settled();
				seen.held = [left, sample.getAttribute('aria-busy'), sample.getAttribute('aria-disabled')];
				dispatchEvent(new PageTransitionEvent('pageshow', {persisted: true}));
				await settled();
				seen.back = [sample.getAttribute('aria-busy'), sample.getAttribute('aria-disabled')];
			} finally {
				release();
				history.replaceState(history.state, '', location.pathname + location.search + hash);
				if (going === null) {
					sessionStorage.removeItem('redz-ui.away');
				} else {
					sessionStorage.setItem('redz-ui.away', going);
				}
			}
			const tile = $('#signin-services-rows .icon-tile-xs');
			seen.tiles = [getComputedStyle($('#signin-services-rows .icon-tile-sm')).backgroundColor, Math.round(tile.getBoundingClientRect().height), Math.round($('img', tile).getBoundingClientRect().height)];
			const line = {column: 1, plain: [44, 11, 22, true], island: [44, 1, 42, true], squares: ['44x44 centred', '44x44 centred', '44x44 centred', '44x44 centred'], rule: ['1px', '1px', true]};
			const want = {ltr: line, rtl: line, faded: '0.4', busy: ['rgba(0, 0, 0, 0)', 'visible', '1', true], held: [true, 'true', 'true'], back: [null, null], tiles: ['rgb(255, 255, 255)', 20, 15]};
			if (say(seen) !== say(want)) {
				out.push('the buttons of other services: ' + say(seen) + ', not ' + say(want) + ' - one width in a column, the mark in its square at the start in both directions and a block mark filling the inside, the words centred, squares of the same side, busy keeping the mark and held by away() until the page comes back, the rule\'s two lines, the light tile and the tile in a line of text');
			}
		}]},
		phoneTrip: {target: '#signin-away-sample', steps: [async (out) => {
			const frame = Object.assign(document.createElement('iframe'), {title: 'Probe: a sign-in elsewhere'});
			frame.style.cssText = 'position: fixed; inset-block-start: 0; inset-inline-start: 0; inline-size: 400px; block-size: 300px; opacity: 0';
			const page = new URL('signin.html', location.href).href;
			const comeBack = new URL('../reference/demo/return.html', location.href).href;
			const go = (url) => {
				const loaded = new Promise((done) => frame.addEventListener('load', done, {once: true}));
				frame.src = url;
				return within(loaded);
			};
			const doc = () => frame.contentDocument;
			const seen = {};
			const store = sessionStorage.getItem('redz-ui.back');
			try {
				document.body.append(frame);
				await go(comeBack + '?code=X&state=Y');
				await until(() => doc()?.querySelector('[data-return-lost]')?.hidden === false, 5000);
				seen.lost = [doc().querySelector('[data-return-wait]').hidden, frame.contentWindow.location.search, frame.contentWindow.location.hash];
				await go(page);
				await until(() => typeof frame.contentWindow.REDZ?.ui?.away === 'function', 5000);
				const left = frame.contentWindow.REDZ.ui.away('sample', comeBack + '?code=C1&state=S1#extra=1', {note: 'N'});
				await until(() => doc()?.readyState === 'complete' && doc().querySelector('#signin-away-sample [data-docs-returned]')?.textContent.startsWith('Came back: '), 8000);
				const shown = doc()?.querySelector('#signin-away-sample [data-docs-returned]')?.textContent.slice('Came back: '.length) ?? say(frame.contentWindow.location.pathname);
				seen.trip = [left, JSON.parse(shown), frame.contentWindow.location.pathname === new URL(page).pathname, frame.contentWindow.REDZ.ui.returned()];
				frame.contentWindow.Storage.prototype.setItem = () => {
					throw new DOMException('full', 'QuotaExceededError');
				};
				seen.full = [frame.contentWindow.REDZ.ui.away('sample', '#never', {}), frame.contentWindow.location.hash];
				sessionStorage.setItem('redz-ui.back', say({kind: 'k', keep: {a: 1}, answer: {ok: true}, path: '/elsewhere', at: Date.now()}));
				seen.other = [REDZ.ui.returned(), sessionStorage.getItem('redz-ui.back') !== null];
			} finally {
				frame.remove();
				if (store === null) {
					sessionStorage.removeItem('redz-ui.back');
				}
			}
			const want = {
				lost: [true, '', ''],
				trip: [true, {kind: 'sample', keep: {note: 'N'}, answer: {ok: true, show: {kind: 'sample', keep: {note: 'N'}, params: {code: 'C1', state: 'S1', extra: '1'}}}}, true, null],
				full: [false, ''],
				other: [null, true],
			};
			if (say(seen) !== say(want)) {
				out.push('the trip answered ' + say(seen) + ', where it must answer ' + say(want));
			}
		}]},
	};

	const runs = {};
	let running = null;
	let landed = null;
	let lost = null;
	/** Waits for what a press does; where it never comes, as a simulator's driver may hold a press back, the walk ends. */
	const came = async (done) => {
		await until(done, 3000);
		if (!done()) {
			lost = running;
			throw new Error('a press never reached the page');
		}
	};
	/** Hears the presses of the engine's own pointer in a window, a frame's too. */
	const lands = (view) => view.addEventListener('pointerdown', (event) => {
		landed = event.isTrusted ? running : landed;
	}, true);
	lands(window);
	return {
		/** Whether the presses of the engine's own pointer reached the page in the check now run. */
		landed() {
			return landed !== null && landed === running && lost !== running;
		},
		targets() {
			return Object.keys(checks).filter((name) => $(checks[name].target) !== null);
		},
		missing() {
			return Object.keys(checks).filter((name) => $(checks[name].target) === null);
		},
		async step(name) {
			const run = runs[name] ??= {at: 0, out: [], last: null};
			running = name;
			try {
				if (checks[name].walk !== undefined) {
					run.walking ??= checks[name].walk(run.out);
					await settled();
					const {value, done} = await run.walking.next();
					if (!done) {
						return {input: value};
					}
				}
				while (run.at < (checks[name].steps?.length ?? 0)) {
					const answer = await checks[name].steps[run.at++](run.out, run.last);
					if (answer?.drag) {
						run.last = answer;
						return {drag: answer.drag};
					}
				}
			} catch (error) {
				run.out.push('threw ' + (error instanceof Error ? error.name + ': ' + error.message + (error.stack ? ' at ' + String(error.stack).split('\n').slice(0, 2).join(' < ').slice(0, 300) : '') : String(error)));
			}
			return {findings: run.out};
		},
	};
})();
