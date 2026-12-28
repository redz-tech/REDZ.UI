// REDZ.UI, an element's box and a fixed layer: iOS counts getBoundingClientRect() from the top of what is seen over the
// on-screen keyboard, other browsers from the top of the window, by which a fixed layer stands in all of them.

/** What to add to the top of an element's box for a fixed layer to stand there: 0 but in iOS over the keyboard. Which way
	the browser counts is told by the nearer of the two, as pageTop is late by a script's scroll in iOS 26. */
export const boxShift = () => {
	const {offsetTop, pageTop} = visualViewport;
	const down = pageTop - scrollY;
	return Math.abs(down) < Math.abs(down - offsetTop) ? offsetTop : 0;
};
