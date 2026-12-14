// REDZ.UI, presses held from the head: a plain script, not a module, that tools/build.php puts into js/floor.min.js
// after the floor's tests, so it listens before the first frame. A plain press on a link that opens in a layer - a
// document (a[data-document], of the page's origin), an image (a[data-zoom]) - made before the script that opens it is
// alive is held, the link busy, and handed to that script the moment it is: nothing is followed in between, so a press
// at any moment opens the same window. The scripts speak through the registry at Symbol.for('redz-ui.hold'):
// expect(kind) - the script is on its way, as js/package-link.js says of a package it can link -, take(kind, open) -
// it is alive, and open(link, key) opens a held link, key true when a key pressed it, and answers false when it leaves
// the link to the browser. A kind nobody expects or takes by DOMContentLoaded is let go then, and an expected one ten
// seconds after the press: the link is followed as a link - except to a raw file, its href no other address than its
// data-document-pdf, inside an app added to the Home Screen of an iPhone or iPad, which shows the file with no way back;
// there the press is dropped. A document's link with data-document-only="app" is held only inside an app - that one, or
// a WebView of an Android app (js/in-app.js) -: elsewhere its press is the browser's at once. Plain ES5 in a try of its
// own, and nothing below the floor.
(function () {
	try {
		// Run late - not from the head, the page already parsed - it would never learn which scripts are alive.
		if (document.documentElement.getAttribute('data-floor') === 'below' || document.readyState !== 'loading' || typeof Symbol !== 'function' || !Element.prototype.closest) {
			return;
		}
		var LIMIT = 10000;
		var held = {};
		var keyed = {};
		var open = {};
		var expected = {};
		var due = {};
		var parsed = false;
		/** Whether the link leads to the file itself: no data-document-pdf, or one of the same address. */
		var raw = function (link) {
			var pdf = (link.getAttribute('data-document-pdf') || '').trim();
			try {
				return pdf === '' || new URL(pdf, document.baseURI).href === link.href;
			} catch (error) {
				return true;
			}
		};
		var follow = function (link) {
			if (link.isConnected && !(navigator.standalone === true && raw(link))) {
				location.href = link.href;
			}
		};
		var inApp = function () {
			var brands = navigator.userAgentData && navigator.userAgentData.brands;
			return (navigator.standalone === true && navigator.maxTouchPoints > 0) || /; wv\)/.test(navigator.userAgent) || (brands ? brands.some(function (one) {
				return one.brand === 'Android WebView';
			}) : false);
		};
		/** Lets the kind's held link go, and gives it back. */
		var release = function (kind) {
			var link = held[kind];
			clearTimeout(due[kind]);
			delete held[kind];
			if (link) {
				link.removeAttribute('aria-busy');
			}
			return link;
		};
		/** Nobody came for the kind: its held link is followed, and its later presses are the browser's. */
		var drop = function (kind) {
			var link = release(kind);
			expected[kind] = false;
			if (link) {
				follow(link);
			}
		};
		addEventListener('click', function (event) {
			var link = event.target instanceof Element ? event.target.closest('a[data-document][href],a[data-zoom][href]') : null;
			if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
				return;
			}
			var kind = link.hasAttribute('data-document') ? 'document' : 'zoom';
			if (open[kind] || (parsed && !expected[kind]) || (kind === 'document' && (link.origin !== location.origin || (link.getAttribute('data-document-only') === 'app' && !inApp())))) {
				return;
			}
			event.preventDefault();
			release(kind);
			held[kind] = link;
			keyed[kind] = event.detail === 0;
			link.setAttribute('aria-busy', 'true');
			if (parsed) {
				due[kind] = setTimeout(function () {
					drop(kind);
				}, LIMIT);
			}
		}, true);
		document.addEventListener('DOMContentLoaded', function () {
			parsed = true;
			['document', 'zoom'].forEach(function (kind) {
				if (open[kind]) {
					return;
				}
				if (!expected[kind]) {
					drop(kind);
				} else if (held[kind]) {
					due[kind] = setTimeout(function () {
						drop(kind);
					}, LIMIT);
				}
			});
		});
		window[Symbol.for('redz-ui.hold')] = {
			expect: function (kind) {
				expected[kind] = true;
			},
			take: function (kind, opener) {
				var link = release(kind);
				open[kind] = opener;
				if (link && link.isConnected && opener(link, keyed[kind] === true) === false) {
					follow(link);
				}
			}
		};
	} catch (error) {
	}
})();
