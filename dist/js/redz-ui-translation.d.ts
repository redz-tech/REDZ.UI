/*! REDZ.UI - https://github.com/redz-tech/REDZ.UI */
// REDZ.UI, the translation mode package's types for an editor: REDZ.ui.translation, added to interface RedzUi of
// js/redz-ui.d.ts, and the events redz:translate and redz:translation-refresh. A browser never loads this file.

/** The values a string was shown with. */
type RedzTranslationArgs = Record<string, string | number>;

/** What the server read: of the page, or of a part of it loaded later. */
interface RedzTranslationList {
	/** The language of the screen, the one its texts are edited in. */
	language: string;
	/** Each string: its number in the marks, its key, whether scripts alone read it, and the texts it was shown as. */
	reads: {n: number; key: string; script: boolean; shown: {args: RedzTranslationArgs; text: string}[]}[];
	/** false keeps the panel from opening by itself on a wide screen. */
	panel?: boolean;
}

/** A text of a saved string as it stands on the screen: args as the list has them, null for a text the list has not. */
interface RedzTranslationPlace {
	text: string;
	args: RedzTranslationArgs | null;
}

/** The string a person opens; the page answers with its editor, an element or a promise of one. */
interface RedzTranslateDetail {
	key: string;
	language: string;
	/** The values of the text pressed, {} when the list has it not. */
	args: RedzTranslationArgs;
	/** The text pressed, as it stands on the screen. */
	text: string;
}

interface RedzUi {
	translation: {
		/** Takes the list of a part loaded later, before its markup lands; without the mode it does nothing. */
		read(list: RedzTranslationList): void;
		/** Puts a saved string's new texts in their places: renew answers one for each text standing, null for one that
		 *  waits until the screen loads again. Resolves with how many places took theirs and whether any waits. */
		saved(key: string, renew?: (places: RedzTranslationPlace[]) => (string | null)[] | Promise<(string | null)[]>): Promise<{places: number; later: boolean}>;
	};
}

interface RedzEventMap {
	/** The person opens a string in the translation mode: answer with its editor. */
	'redz:translate': CustomEvent<RedzAsk<RedzTranslateDetail, Node>>;
	/** The panel's button loads the screen again; cancel it to do it the page's way. */
	'redz:translation-refresh': CustomEvent<null>;
}
