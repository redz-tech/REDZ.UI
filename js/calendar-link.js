// REDZ.UI, the calendar package on demand: a page that names it on <html> - data-calendar-src its script,
// data-calendar-href its stylesheet, each as a link would name it - has it linked the first time a .date-input or a
// .date-pick is on the page, the stylesheet first, and never on a page without one. It waits for the page's own
// scripts, and once the package is on the page, by whatever address, it loads nothing; the library loads nothing the
// page did not name.
const BOXES = '.date-input, .date-pick';
const root = document.documentElement;
const src = root.getAttribute('data-calendar-src');

if (src !== null) {
	const watch = new MutationObserver(() => link());
	const link = () => {
		if (document.querySelector(BOXES) === null) {
			return;
		}
		watch.disconnect();
		if (globalThis[Symbol.for('redz-ui.calendar')]) {
			return;
		}
		const href = root.getAttribute('data-calendar-href');
		const url = (name) => new URL(name, document.baseURI).href;
		const sheet = href === null || [...document.querySelectorAll('link[rel="stylesheet"]')].some((one) => one.href === url(href)) ? null : Object.assign(document.createElement('link'), {rel: 'stylesheet', href: url(href)});
		new Promise((done) => {
			if (sheet === null) {
				done();
			} else {
				sheet.onload = sheet.onerror = done;
				document.head.append(sheet);
			}
		}).then(() => import(url(src)));
	};
	const begin = () => {
		watch.observe(root, {childList: true, subtree: true});
		link();
	};
	const page = performance.getEntriesByType('navigation')[0];
	page !== undefined && page.domContentLoadedEventStart === 0 ? document.addEventListener('DOMContentLoaded', begin, {once: true}) : begin();
}
