// REDZ.UI, the QR scanner (a package of the release, linked apart or on demand): an element with class qr-scan shows the
// device's camera with a frame and reads the QR code held in it - by the browser's BarcodeDetector where it reads QR
// codes, else by qr/read.js -, or reads a photo of one. A code read is said on the element in redz:scan, {text, from:
// 'camera' | 'photo'}, which bubbles and may be cancelled: not cancelled, the frame turns green and the device beeps
// where data-qr-scan-sound asks and vibrates where it can; cancelled - a code the page does not take -, the page's
// scan.wrong is shown and reading goes on. The same text from the camera is said again only once it has been out of
// view for 3 seconds. The text is the page's to judge: the scanner never opens it.
// The camera starts by itself when the element comes into view and the camera is already allowed, else on a press of
// scan.on - an app added to the Home Screen of an iPhone or iPad asks on every launch. It stops whenever the element
// is out of view - its dialog closed, its panel hidden, the page in the background - and starts again on its return.
// The back camera first, the front one where data-qr-scan="front"; a person's switch is kept on the device and wins
// over the attribute. The flashlight shows where the camera has one, and a back camera that zooms is zoomed a little,
// so a phone's lens that cannot focus close reads a code held farther away. No camera, no permission and a camera held
// by another app are said, each with its way out; a photo is the way out of all three. Nothing leaves the device, and no
// picture is kept. The words are the page's texts scan.*.
import {read} from './read.js';
import {text} from '../js/text.js';
import {focus} from '../js/focus.js';
import {announce} from '../js/say.js';

const KEY = 'redz-ui.qr-scan.camera';
// How long a read shows before reading goes on, and how long a text read stays said.
const SHOWN = 1500;
const QUIET = 3000;
// A frame looked at every so many milliseconds, and the longest side of a picture read.
const EVERY = 120;
const SIDE = 720;
const scanners = new Map();
let detector;
let made = 0;

/** The browser's reader of QR codes, null where it has none. */
const native = async () => {
	if (detector === undefined) {
		detector = null;
		try {
			if ((await globalThis.BarcodeDetector?.getSupportedFormats())?.includes('qr_code')) {
				detector = new BarcodeDetector({formats: ['qr_code']});
			}
		} catch {
			detector = null;
		}
	}
	return detector;
};

/** The camera a person chose on this device, front or back, else the element's. */
const facing = (element) => {
	try {
		const kept = localStorage.getItem(KEY);
		if (kept === 'front' || kept === 'back') {
			return kept;
		}
	} catch {
		// Storage refused: the element's choice.
	}
	return element.getAttribute('data-qr-scan') === 'front' ? 'front' : 'back';
};

/** An element with a class, of a tag, its attributes and children. */
const make = (className, tag, attributes = {}, ...children) => {
	const element = document.createElement(tag);
	if (className) {
		element.className = className;
	}
	for (const [name, value] of Object.entries(attributes)) {
		element.setAttribute(name, value);
	}
	element.append(...children);
	return element;
};

/** An icon of Bootstrap Icons. */
const icon = (name) => make('bi bi-' + name, 'i', {'aria-hidden': 'true'});

/** A round button over the picture with its caption. */
const tool = (name, glyph) => make('qr-scan-tool', 'button', {type: 'button', 'data-qr-scan-do': name}, make('qr-scan-round', 'span', {}, icon(glyph)), make('', 'span'));

/** The text of the QR code in a picture, a canvas drawn from it at a size: the browser's reader, else ours. */
const look = async (source, canvas, sx, sy, sw, sh, size, pass) => {
	const reader = await native();
	if (reader) {
		const found = await reader.detect(source).catch(() => []);
		return found[0]?.rawValue ?? null;
	}
	const width = Math.round(sw * size / Math.max(sw, sh));
	const height = Math.round(sh * size / Math.max(sw, sh));
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d', {willReadFrequently: true});
	context.drawImage(source, sx, sy, sw, sh, 0, 0, width, height);
	return read(context.getImageData(0, 0, width, height).data, width, height, pass);
};

/** The text of the QR code in a picture - a file, a bitmap, a canvas, an image or a video -, or null where none reads. */
export const qrRead = async (image) => {
	const source = image instanceof Blob ? await createImageBitmap(image) : image;
	const width = source.videoWidth || source.naturalWidth || source.width;
	const height = source.videoHeight || source.naturalHeight || source.height;
	const canvas = document.createElement('canvas');
	try {
		for (const size of [1600, 1000, 640]) {
			if (size <= Math.max(width, height) * 1.2 || size == 640) {
				const result = await look(source, canvas, 0, 0, width, height, Math.min(size, Math.max(width, height)), -1);
				if (result !== null || detector) {
					return result;
				}
			}
		}
		return null;
	} finally {
		if (source !== image) {
			source.close?.();
		}
	}
};

/** A scanner of an element: its parts drawn into it, and its life. */
const scanner = (element) => {
	const video = make('qr-scan-video', 'video', {playsinline: '', muted: '', 'aria-hidden': 'true'});
	video.muted = true;
	const aim = make('qr-scan-aim', 'div', {'aria-hidden': 'true'});
	const tick = make('qr-scan-tick', 'span', {hidden: ''}, icon('check-lg'));
	const line = make('qr-scan-line', 'p', {role: 'status'});
	const turn = tool('switch', 'arrow-repeat');
	const torch = tool('torch', 'lightning-charge');
	const photo = tool('photo', 'camera');
	torch.setAttribute('aria-pressed', 'false');
	const tools = make('qr-scan-tools', 'div', {}, turn, torch, photo);
	const mark = icon('camera-video');
	const title = make('text-body', 'strong');
	const words = make('', 'p');
	const actions = make('qr-scan-actions', 'div');
	const state = make('qr-scan-state', 'div', {'data-theme': 'dark', hidden: ''}, make('empty-state', 'div', {}, mark, title, words, actions));
	const file = make('qr-scan-file', 'input', {type: 'file', id: 'redz-qr-scan-' + ++made + '-photo', accept: 'image/*', hidden: '', tabindex: '-1', 'aria-hidden': 'true'});
	element.replaceChildren(video, aim, tick, line, tools, state, file);
	if (!element.hasAttribute('role')) {
		element.setAttribute('role', 'group');
	}
	if (!element.hasAttribute('aria-label')) {
		element.setAttribute('aria-label', text('scan.label'));
	}
	photo.lastChild.textContent = text('scan.photo');
	torch.lastChild.textContent = text('scan.torch');
	const canvas = document.createElement('canvas');
	let stream = null;
	let wanted = false;
	let seen = false;
	let now = 'off';
	let side = facing(element);
	let timer = 0;
	let frames = 0;
	let last = {text: '', time: 0};
	let audio = null;
	let starting = null;

	/** Shows a state: the camera's picture, a read, or a word with its way out. */
	const show = (name, focusing = false) => {
		now = name;
		element.setAttribute('data-qr-scan-state', name);
		element.toggleAttribute('aria-busy', name == 'starting' || name == 'reading');
		const live = name == 'live' || name == 'done' || (name == 'wrong' && stream !== null);
		state.hidden = live;
		tools.hidden = name != 'live' && name != 'wrong';
		line.hidden = !live;
		tick.hidden = name != 'done';
		if (live) {
			line.className = 'qr-scan-line' + (name == 'done' ? ' qr-scan-line-done' : name == 'wrong' ? ' qr-scan-line-wrong' : '');
			line.replaceChildren(...(name == 'done' ? [icon('check-circle-fill')] : name == 'wrong' ? [icon('exclamation-triangle-fill')] : []), name == 'done' ? text('scan.done') : name == 'wrong' ? text('scan.wrong', {}, true) : text('scan.hint'));
			return;
		}
		const {glyph, head, body, buttons} = {
			off: {glyph: 'camera-video', head: text('scan.off.title'), body: text('scan.off'), buttons: ['on', 'photo']},
			starting: {glyph: 'camera-video', head: '', body: '', buttons: []},
			denied: {glyph: 'camera-video-off', head: text('scan.denied.title'), body: text('scan.denied'), buttons: ['again', 'photo']},
			none: {glyph: 'camera-video-off', head: text('scan.none.title'), body: text('scan.none'), buttons: ['photo']},
			busy: {glyph: 'hourglass-split', head: text('scan.busy.title'), body: text('scan.busy'), buttons: ['again', 'photo']},
			unread: {glyph: 'qr-code-scan', head: text('scan.unread.title'), body: text('scan.unread'), buttons: ['photo', ...(navigator.mediaDevices?.getUserMedia ? ['camera'] : [])]},
			wrong: {glyph: 'exclamation-triangle', head: text('scan.wrong', {}, true), body: '', buttons: ['photo', ...(navigator.mediaDevices?.getUserMedia ? ['camera'] : [])]},
			reading: {glyph: 'qr-code-scan', head: '', body: '', buttons: []},
		}[name];
		mark.className = 'bi bi-' + glyph;
		title.textContent = head;
		words.textContent = body;
		title.hidden = !head;
		words.hidden = !body;
		const labels = {on: [text('scan.on'), 'camera-video'], again: [text('scan.again'), 'arrow-clockwise'], photo: [text('scan.photo'), 'camera'], camera: [text('scan.camera'), 'camera-video']};
		actions.replaceChildren(...buttons.map((name, i) => make('btn' + (i ? '' : ' btn-primary'), 'button', {type: 'button', 'data-qr-scan-do': name}, icon(labels[name][1]), labels[name][0])));
		if (head) {
			announce([head, body].filter(Boolean).join('. '));
		}
		if (focusing && actions.firstChild) {
			focus(actions.firstChild);
		}
	};

	/** Stops the camera, the flashlight with it; reading stops. */
	const stop = () => {
		clearTimeout(timer);
		timer = 0;
		stream?.getTracks().forEach((track) => track.stop());
		stream = null;
		video.srcObject = null;
		starting = null;
		torch.setAttribute('aria-pressed', 'false');
	};

	/** Tells a code read, and shows what the page made of it. */
	const said = (value, from) => {
		const time = Date.now();
		if (from == 'camera' && value == last.text && time - last.time < QUIET) {
			last.time = time;
			return;
		}
		last = {text: value, time};
		const taken = element.dispatchEvent(new CustomEvent('redz:scan', {bubbles: true, cancelable: true, detail: {text: value, from}}));
		if (!taken) {
			if (stream) {
				show('wrong');
				clearTimeout(timer);
				timer = setTimeout(() => {
					if (now == 'wrong') {
						show('live');
					}
					loop();
				}, SHOWN);
			} else {
				show('wrong', true);
			}
			return;
		}
		if (navigator.userActivation?.hasBeenActive) {
			navigator.vibrate?.(60);
		}
		if (audio) {
			const tone = audio.createOscillator();
			const gain = audio.createGain();
			tone.frequency.value = 1320;
			gain.gain.setValueAtTime(0.12, audio.currentTime);
			gain.gain.setTargetAtTime(0, audio.currentTime + 0.06, 0.02);
			tone.connect(gain).connect(audio.destination);
			tone.start();
			tone.stop(audio.currentTime + 0.12);
		}
		show('done');
		clearTimeout(timer);
		timer = setTimeout(() => {
			if (now == 'done') {
				if (stream) {
					show('live');
					loop();
				} else {
					show(wanted ? 'starting' : 'off');
					run();
				}
			}
		}, SHOWN);
	};

	/** Looks at the next frame, then at the one after it. */
	const loop = () => {
		clearTimeout(timer);
		timer = setTimeout(async () => {
			if (!stream || now != 'live') {
				return;
			}
			if (video.readyState >= 2 && video.videoWidth) {
				const width = video.videoWidth;
				const height = video.videoHeight;
				const square = Math.min(width, height) * 0.8;
				frames++;
				const value = await look(video, canvas, (width - square) / 2, (height - square) / 2, square, square, Math.min(SIDE, square), frames % 4 == 3 ? 2 : 0);
				if (value !== null && stream && now == 'live') {
					said(value, 'camera');
					return;
				}
				if (value === null && last.text && Date.now() - last.time >= QUIET) {
					last = {text: '', time: 0};
				}
			}
			loop();
		}, EVERY);
	};

	/** Starts the camera the person chose, and reading; a refusal shows its state. */
	const start = async (focusing = false) => {
		if (stream || starting) {
			return;
		}
		if (!navigator.mediaDevices?.getUserMedia) {
			show('none', focusing);
			return;
		}
		show('starting');
		const asked = starting = navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: side == 'front' ? 'user' : 'environment'}, width: {ideal: 1280}, height: {ideal: 720}}});
		let got;
		try {
			got = await asked;
		} catch (error) {
			if (starting === asked) {
				starting = null;
				show({NotAllowedError: 'denied', SecurityError: 'denied', NotFoundError: 'none', OverconstrainedError: 'none', TypeError: 'none'}[error?.name] ?? 'busy', focusing);
			}
			return;
		}
		if (starting !== asked || !seen || document.hidden) {
			got.getTracks().forEach((track) => track.stop());
			if (starting === asked) {
				starting = null;
				show('off');
			}
			return;
		}
		starting = null;
		stream = got;
		const track = got.getVideoTracks()[0];
		track.addEventListener('ended', () => {
			if (stream === got) {
				stop();
				show('busy');
			}
		});
		video.classList.toggle('qr-scan-mirror', track.getSettings?.().facingMode == 'user' || (side == 'front' && !track.getSettings?.().facingMode));
		video.srcObject = got;
		video.play().catch(() => {});
		const can = track.getCapabilities?.() ?? {};
		torch.hidden = !can.torch;
		if (can.zoom && track.getSettings?.().facingMode == 'environment' && can.zoom.max >= 1.5) {
			track.applyConstraints({advanced: [{zoom: Math.max(can.zoom.min, 1.5)}]}).catch(() => {});
		}
		const cameras = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter((device) => device.kind == 'videoinput');
		turn.hidden = cameras.length < 2;
		turn.lastChild.textContent = side == 'front' ? text('scan.back') : text('scan.front');
		if (stream === got) {
			show('live');
			if (focusing) {
				focus(turn.hidden ? photo : turn);
			}
			loop();
		}
	};

	/** Starts the camera where the element is in view and the person asked or the camera is already allowed. */
	const run = async () => {
		if (!seen || document.hidden || stream || starting) {
			return;
		}
		if (wanted) {
			start();
			return;
		}
		let allowed = false;
		try {
			allowed = (await navigator.permissions?.query({name: 'camera'}))?.state == 'granted';
		} catch {
			allowed = false;
		}
		if (allowed && seen && !document.hidden) {
			wanted = true;
			start();
		} else if (now == 'off' || now == 'starting') {
			show('off');
		}
	};

	/** Reads a photo the person took or picked. */
	const take = async () => {
		const picked = file.files?.[0];
		file.value = '';
		if (!picked) {
			return;
		}
		stop();
		show('reading');
		let value = null;
		try {
			value = await qrRead(picked);
		} catch {
			value = null;
		}
		if (value === null) {
			show('unread', true);
		} else {
			said(value, 'photo');
		}
	};

	element.addEventListener('click', async (event) => {
		const button = event.target instanceof Element ? event.target.closest('[data-qr-scan-do]') : null;
		if (!button || !element.contains(button)) {
			return;
		}
		const action = button.getAttribute('data-qr-scan-do');
		if (action == 'photo') {
			file.click();
		} else if (action == 'on' || action == 'again' || action == 'camera') {
			wanted = true;
			start(true);
		} else if (action == 'switch') {
			side = side == 'front' ? 'back' : 'front';
			try {
				localStorage.setItem(KEY, side);
			} catch {
				// Storage refused: the choice lasts as long as the page.
			}
			stop();
			start(true);
		} else if (action == 'torch') {
			const on = button.getAttribute('aria-pressed') != 'true';
			const track = stream?.getVideoTracks()[0];
			try {
				await track?.applyConstraints({advanced: [{torch: on}]});
				button.setAttribute('aria-pressed', String(on));
			} catch {
				button.hidden = true;
			}
		}
	});
	// A tone needs the press of a person to be heard: the first press on the scanner makes the sound's context.
	element.addEventListener('pointerdown', () => {
		if (!audio && element.hasAttribute('data-qr-scan-sound') && globalThis.AudioContext) {
			audio = new AudioContext();
		}
		audio?.resume?.();
	});
	file.addEventListener('change', take);
	show('off');
	return {
		/** Whether the element is in view now. */
		view(visible) {
			seen = visible;
			if (visible) {
				run();
			} else {
				stop();
				if (now == 'live' || now == 'done' || now == 'wrong' || now == 'starting') {
					show(wanted ? 'starting' : 'off');
				}
			}
		},
		/** Whether the page is shown now. */
		page() {
			if (document.hidden) {
				stop();
				if (now != 'off' && now != 'denied' && now != 'none' && now != 'unread') {
					show(wanted ? 'starting' : 'off');
				}
			} else {
				run();
			}
		},
		stop,
	};
};

// The first copy of the package on a page runs every scanner; a copy linked again, from another address, runs none.
const ON = Symbol.for('redz-ui.qr-scan');
if (!globalThis[ON]) {
	globalThis[ON] = true;
	const views = new IntersectionObserver((entries) => {
		for (const entry of entries) {
			scanners.get(entry.target)?.view(entry.isIntersecting);
		}
	});
	/** Runs a scanner in an element, once. */
	const add = (element) => {
		if (!scanners.has(element)) {
			scanners.set(element, scanner(element));
			views.observe(element);
		}
	};
	document.querySelectorAll('.qr-scan').forEach(add);
	new MutationObserver((records) => {
		for (const record of records) {
			for (const node of record.addedNodes) {
				if (node instanceof Element) {
					[node, ...node.querySelectorAll('.qr-scan')].forEach((element) => element.classList.contains('qr-scan') && add(element));
				}
			}
			for (const node of record.removedNodes) {
				if (node instanceof Element) {
					[node, ...node.querySelectorAll('.qr-scan')].forEach((element) => {
						if (scanners.has(element) && !element.isConnected) {
							scanners.get(element).stop();
							scanners.delete(element);
							views.unobserve(element);
						}
					});
				}
			}
		}
	}).observe(document.documentElement, {childList: true, subtree: true});
	document.addEventListener('visibilitychange', () => scanners.forEach((one) => one.page()));
}
globalThis.REDZ = Object.assign(globalThis.REDZ ?? {}, {ui: {...globalThis.REDZ?.ui, qrRead}});
