// REDZ.UI, texts: the library has no words of its own - every word it shows comes from the page's island
// <script type="application/json" id="redz-ui-text">; a missing one is named in the console and shown as its key. A text
// fills its {names} from the arguments; a count picks the form its language's plural rules name - KEY.one, KEY.few,
// KEY.other - and falls back to KEY.other.
let texts = null;

/** The island's texts, read once. */
const island = () => {
	if (texts === null) {
		try {
			texts = JSON.parse(document.getElementById('redz-ui-text')?.textContent || '{}');
		} catch {
			texts = {};
		}
	}
	return texts;
};

/** The page's text for the key, its {names} filled from the arguments; a quiet one the island lacks is ''. */
export const text = (key, args = {}, quiet = false) => {
	const found = island()[key];
	if (typeof found === 'string') {
		return found.replace(/\{(\w+)\}/g, (whole, name) => name in args ? String(args[name]) : whole);
	}
	if (quiet) {
		return '';
	}
	console.error('REDZ.UI: no text "' + key + '" in #redz-ui-text');
	return key;
};

/** The languages a formatter of the browser's Intl takes: the page's, then English, which every browser has - for a
 *  language the browser has no data of (Burmese, Lao and Khmer in Chrome), it would take the browser's own. */
export const locales = (lang = document.documentElement.lang) => [lang || 'en', 'en'];

/** The language an element is written in: its nearest lang, the page's when that is empty, else English - for words
 *  the browser's Intl writes whole; a number inside an island text keeps the page's, the language of its sentence. */
export const langAt = (element) => element.closest('[lang]')?.lang || document.documentElement.lang || 'en';

/** The page's text for a count: the form of the key its language's plural rules pick, {count} in its digits, its other
 *  {names} from the arguments; a quiet one the island lacks is ''. */
export const textCount = (key, count, args = {}, quiet = false) => {
	const form = key + '.' + new Intl.PluralRules(locales()).select(count);
	return text(typeof island()[form] === 'string' ? form : key + '.other', {...args, count: new Intl.NumberFormat(locales()).format(count)}, quiet);
};
