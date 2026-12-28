// REDZ.UI editor, what comes in: escaping, the addresses that may stay, the cleaner every value passes through, and the
// editor's one Trusted Types policy, redz-editor, made once as the package loads: a page that requires Trusted Types names
// it in its trusted-types directive. Markup reaches it only as the editor's own panels, a value through the cleaner, or
// raw markup parsed inert, by DOMParser or a template, to be cleaned or read.
const POLICY = globalThis.trustedTypes?.createPolicy('redz-editor', {createHTML: (markup) => markup});
// Named as the parser names them: in an svg or a math too, where tagName keeps small letters. An animate and a set give a
// link of an svg its address.
export const DROP = ['script', 'style', 'link', 'meta', 'base', 'object', 'embed', 'noscript', 'template', 'frame', 'frameset', 'applet', 'animate', 'set'];
const URLS = new Set(['href', 'src', 'action', 'poster', 'cite', 'data', 'xlink:href', 'background']);

/** Markup as a sink takes it: TrustedHTML where the browser has Trusted Types, the string itself elsewhere. */
export const trusted = (markup) => (POLICY === undefined ? markup : POLICY.createHTML(markup));

/** Escapes text for an attribute or an element's words. */
export const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);

/** Whether a URL may stay: a path, a fragment, or http(s), mailto, tel. Read as a browser reads it: without the tabs and
 *  the line breaks in it and the spaces and control characters before it. */
export const safe = (value) => {
	const read = String(value).replace(/^[\0-\x20\s]+|[\t\n\r]+/g, '');
	return !/^[a-z][a-z0-9+.-]*:/i.test(read) || /^(https?|mailto|tel):/i.test(read);
};

/** Whether an attribute runs something, or holds a URL that may not stay. */
export const harmful = ({name, value}) => /^(on.*|srcdoc|formaction)$/i.test(name) || (URLS.has(name.toLowerCase()) && !safe(value));

/** The HTML read and cleaned once, and whether anything was taken out of it. */
const pass = (html) => {
	let took = false;
	const doc = new DOMParser().parseFromString(trusted('<!doctype html><body>' + html), 'text/html');
	const walk = (node) => {
		for (const child of [...node.childNodes]) {
			if (child.nodeType === Node.COMMENT_NODE) {
				child.remove();
				took = true;
				continue;
			}
			if (child.nodeType !== Node.ELEMENT_NODE) {
				continue;
			}
			if (DROP.includes(child.localName) || (child.localName === 'iframe' && !/^\s*https:/i.test(child.getAttribute('src') || ''))) {
				child.remove();
				took = true;
				continue;
			}
			for (const attribute of [...child.attributes].filter(harmful)) {
				child.removeAttributeNode(attribute);
				took = true;
			}
			walk(child);
		}
	};
	walk(doc.body);
	return [doc.body.innerHTML, took];
};

/** The HTML with nothing that runs or reaches away. What is written out may be read another way than what came in, so it
 *  is read again until there is nothing to take; empty when there is no end to it. */
export const clean = (html) => {
	let [out] = pass(html);
	for (let turn = 0; turn < 20; turn++) {
		const [next, took] = pass(out);
		if (!took) {
			return out;
		}
		out = next;
	}
	return '';
};
