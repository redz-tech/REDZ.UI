// REDZ.UI, a part's first field: fieldIn(part) finds where a script's focus goes in a part of the page that takes none
// itself - a repeater's row, a refused group: the first field a person can reach there, else the first control.
const FIELD = 'input:not([type="hidden"]), select, textarea, [role="combobox"], [role="textbox"]';
const CONTROL = FIELD + ', button, a[href], [tabindex]';

/** The first field a person can reach in the part, else its first control, or undefined. */
export const fieldIn = (part) => {
	const free = (one) => !one.matches(':disabled') && one.checkVisibility({visibilityProperty: true}) && one.closest('[inert]') === null;
	return [...part.querySelectorAll(FIELD)].find(free) ?? [...part.querySelectorAll(CONTROL)].find(free);
};
