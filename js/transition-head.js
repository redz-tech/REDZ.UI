// REDZ.UI, the change of pages from the head: a plain script, not a module, that tools/build.php puts into
// js/floor.min.js after the floor's tests, so it runs before the stylesheets come. It opts the page into the
// cross-document view transition at once, the rule of css/components/app.css in a sheet of its own, so a page whose
// stylesheet comes late - a first visit - is opted in when the browser asks; it catches the promises of a transition and
// skips it under data-transition="none", as js/transition.js does once the module runs. The one the page comes by is
// caught at once: where the page left asked for it and this one does not, for a person who wants less motion, Chrome
// rejects it before pagereveal, which tells of none. Plain ES5 in a try of its own, and only where the browser changes
// pages so: an error or an old browser here never reaches the floor's verdict.
(function () {
	try {
		if (!('onpagereveal' in window) || typeof CSSStyleSheet !== 'function' || !('adoptedStyleSheets' in document)) {
			return;
		}
		var sheet = new CSSStyleSheet();
		sheet.replaceSync('@layer components { @media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } } }');
		document.adoptedStyleSheets.push(sheet);
		var hush = function (transition) {
			var promises = transition ? [transition.ready, transition.finished, transition.updateCallbackDone] : [];
			for (var i = 0; i < promises.length; i++) {
				if (promises[i]) {
					promises[i].then(null, function () {});
				}
			}
		};
		if ('activeViewTransition' in document) {
			hush(document.activeViewTransition);
		}
		var settle = function (event) {
			var transition = event.viewTransition;
			hush(transition);
			if (transition && document.documentElement.getAttribute('data-transition') === 'none') {
				transition.skipTransition();
			}
		};
		addEventListener('pageswap', settle);
		addEventListener('pagereveal', settle);
	} catch (error) {
	}
})();
