/*! REDZ.UI - https://github.com/redz-tech/REDZ.UI */
// REDZ.UI, the message editor package's types for an editor: REDZ.ui.message, added to interface RedzUi of
// js/redz-ui.d.ts. A browser never loads this file.

interface RedzUi {
	/** Draws a .message-input box's editor again from its data-message-* attributes and its textarea now - after the
	 *  page changed data-message-source, say; a box whose source asks for no editor is left a plain textarea. */
	message(box: Element): void;
}
