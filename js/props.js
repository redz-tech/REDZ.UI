// REDZ.UI, values a page writes in attributes and the CSS reads: under a strict CSP a page sets no style, so the library
// sets the custom property through the CSSOM - data-color (a stored color) as --redz-color on .dot, .badge, edge-*-color,
// .choice-media and .icon-tile, data-brand (a white label's color) as --redz-brand and data-brand-secondary, -success,
// -info, -warning and -danger as --redz-brand-TONE, data-brand-link (a white label's links) as --redz-brand-link, data-ratio (an element's width by its height) as --redz-ratio, a
// rating's data-v (a share, 0 to 1) as --v. A value the engine cannot read as a color or a number is taken off.
const TONES = ['secondary', 'success', 'info', 'warning', 'danger'];
const PROPS = {'data-color': ['--redz-color', 'color'], 'data-brand': ['--redz-brand', 'color'], 'data-brand-link': ['--redz-brand-link', 'color'], ...Object.fromEntries(TONES.map((tone) => ['data-brand-' + tone, ['--redz-brand-' + tone, 'color']])), 'data-ratio': ['--redz-ratio', 'number'], 'data-v': ['--v', 'number']};
const SELECTOR = Object.keys(PROPS).map((name) => name === 'data-v' ? '.rating[data-v]' : '[' + name + ']').join(', ');

/** Sets the custom property of one of the element's attributes, or takes it off where the value is none the engine
 *  reads; only a value that changes is written. */
const write = (element, attribute) => {
	const [property, kind] = PROPS[attribute];
	if (attribute === 'data-v' && !element.matches('.rating')) {
		return;
	}
	const value = element.getAttribute(attribute)?.trim() ?? '';
	const valid = kind === 'color' ? value !== '' && CSS.supports('color', value) : value !== '' && Number.isFinite(Number(value));
	const now = element.style.getPropertyValue(property);
	if (valid && now !== value) {
		element.style.setProperty(property, value);
	} else if (!valid && now !== '') {
		element.style.removeProperty(property);
	}
};

/** Sets the custom properties of every attribute of the element that gives one. */
const writeAll = (element) => {
	for (const attribute of element.getAttributeNames()) {
		if (Object.hasOwn(PROPS, attribute)) {
			write(element, attribute);
		}
	}
};

document.querySelectorAll(SELECTOR).forEach(writeAll);

new MutationObserver((records) => {
	for (const record of records) {
		if (record.type === 'attributes' && record.target instanceof HTMLElement) {
			write(record.target, record.attributeName);
		}
		for (const node of record.addedNodes) {
			if (node instanceof Element) {
				(node.matches(SELECTOR) ? [node] : []).concat([...node.querySelectorAll(SELECTOR)]).forEach(writeAll);
			}
		}
	}
}).observe(document.documentElement, {subtree: true, childList: true, attributes: true, attributeFilter: Object.keys(PROPS)});
