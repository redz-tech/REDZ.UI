// REDZ.UI, packages on demand: a page that names the release's folder on <html> - data-packages, as a link would name
// it, the folder that holds css/ and js/ - has a package linked the first time its markup is on the page, the
// stylesheet first, and never on a page without it. data-<name>-src and data-<name>-href name one package's script and
// stylesheet by their own address, before the folder, and either alone links that much of it. It waits for the page's
// own scripts; a package whose script is on the page, by whatever address, loads nothing, and a stylesheet the page
// links already is not linked again. The library loads nothing the page did not name. A document's link that opens
// its window only inside an app, data-document-only="app", needs the window nowhere else.
import {inApp} from './in-app.js';

// Each package: its name, the markup that needs it, and the kinds of file it has - a stylesheet, a script.
const root = document.documentElement;
const at = (name, from) => new URL(name, from ?? document.baseURI).href;
const folder = root.dataset.packages;
let wait = [['calendar', '.date-input,.date-pick', 'css', 'js'], ['frame', '.frame', 'css', 'js'], ['document', 'a[data-document]' + (inApp() ? '' : ':not([data-document-only="app"])'), 'css', 'js'], ['charts', '.chart,.chart-rows,.spark,.lanes', 'css', 'js'], ['qr', '[data-qr]', '', 'js'], ['qr-scan', '.qr-scan', 'css', 'js'], ['message', '.message-input', 'css', 'js'], ['media', '.media-grid', 'css', '']].map(([name, boxes, ...kinds]) => [name, boxes, ...kinds.map((kind, i) => {
	const own = root.dataset[name.replace(/-(.)/g, (dash, letter) => letter.toUpperCase()) + ['Href', 'Src'][i]];
	return own ? at(own) : kind && folder ? at(kind + '/redz-ui-' + name + '.min.' + kind, at(folder.replace(/\/?$/, '/'))) : null;
})]).filter((one) => one[2] ?? one[3]);

if (wait.length > 0) {
	// A press on a package's link made before its script is alive is held from the head (js/hold-head.js): it is on its way.
	wait.forEach(([name]) => globalThis[Symbol.for('redz-ui.hold')]?.expect(name));
	const watch = new MutationObserver(() => link());
	const link = () => {
		if (document.querySelector(wait.map((one) => one[1]).join()) === null) {
			return;
		}
		wait = wait.filter(([name, boxes, href, src]) => {
			const now = document.querySelector(boxes) !== null;
			if (now && !globalThis[Symbol.for('redz-ui.' + name)]) {
				new Promise((done) => href === null || [...document.styleSheets].some((one) => one.href === href) ? done() : document.head.append(Object.assign(document.createElement('link'), {rel: 'stylesheet', href, onload: done, onerror: done}))).then(() => src && import(src));
			}
			return !now;
		});
		wait.length > 0 || watch.disconnect();
	};
	const begin = () => {
		watch.observe(root, {childList: true, subtree: true});
		link();
	};
	const page = performance.getEntriesByType('navigation')[0];
	page !== undefined && page.domContentLoadedEventStart === 0 ? document.addEventListener('DOMContentLoaded', begin, {once: true}) : begin();
}
