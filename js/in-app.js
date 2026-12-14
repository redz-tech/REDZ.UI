// REDZ.UI, where the page runs: inside an app - added to the Home Screen of an iPhone or iPad, or in a WebView of an
// Android app -, where a link to a file has no way back or shows nothing, or in a browser, where a link opens as written.

/** Whether the page runs as an app added to the Home Screen of an iPhone or iPad: a link to a file, with download or
 *  without, shows the file there with no way back (WebKit bug 290847). A Mac's app, added to the Dock, has no touch. */
export const homeScreen = () => navigator.standalone === true && navigator.maxTouchPoints > 0;

/** Whether the page runs in a WebView of an Android app, named by its brand or its user agent's wv: it shows no PDF, has
 *  no share sheet unless its app gives the page one, and a download is whatever its app makes of it. An app that
 *  renames both is taken for a browser. */
export const webView = () => navigator.userAgentData?.brands?.some((one) => one.brand === 'Android WebView') === true || /; wv\)/.test(navigator.userAgent);

/** Whether the page runs inside an app, one of the two. */
export const inApp = () => homeScreen() || webView();
