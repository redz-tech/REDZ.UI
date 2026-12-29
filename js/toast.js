// REDZ.UI, notices: REDZ.ui.toast() shows a toast in the stack .toast-container, in one of its two live regions that
// are on the page from the start - role="status", role="alert" for danger - above the save bar while it shows, or,
// while a modal dialog is open, in the topmost one's own stack, since everything outside a modal is inert: at the
// screen's corner as the page's, while it meets no part of the dialog and the dialog does not hold it, else docked
// inside it above its footer, in a strip of its own that the dialog's body gives it, as a drawer that is a popover and a page's end give the page's; as the dialog closes, its toasts
// go on in the stack below it, out of the live regions, which said them once. None comes or leaves while a
// press is down: the part pressed would move. A drawer that is a popover, and a phone's sidebar, hide none: the page's
// stack goes over them. Success and info leave after 8 seconds unless the pointer or the focus rests on them; danger
// and a toast with an action stay until closed. A stack shows three: the newest, errors before the rest and the one
// holding the focus always; in a dialog of a low window one; the others fold behind a bar at its top, outside the live
// regions - a button that opens the whole stack, named by the page's text "toast.more" with their count, and one that
// closes every toast of the stack, "toast.close_all". A toast of a group takes the place of the group's toast before
// it. While a phone's keyboard is up, the stack stands in the room over it, at the top, or at the end where the top
// would cover the field in use, and shows one toast; the others, and all where the keyboard leaves too little room,
// wait with their time until it goes. The words come from the caller; the buttons' names from the page's texts.
import {text, textCount} from './text.js';
import {focus} from './focus.js';
import {roomNow, watchKeyboard} from './keyboard.js';
import {afterPress} from './press.js';

const LIFE = 8000;
const SHOWN = 3;
// A window this low has room for one toast over a dialog's footer.
const LOW = matchMedia('(height < 30rem)');
const DRAWER = ':is(.drawer, .app-sidebar)';
const FOOT = '--redz-dialog-footer-height';
const STRIP = '--redz-dialog-toast-room';
const ROOM = '--redz-toast-room';
const END = '--redz-toast-end';
const GAP = 12;
const ICONS = {primary: 'bi-bell-fill', success: 'bi-check-circle-fill', danger: 'bi-x-octagon-fill', warning: 'bi-exclamation-triangle-fill', info: 'bi-info-circle-fill'};
const returns = new WeakMap();
const born = new WeakMap();
const groups = new Map();
const closed = new WeakSet();
// For each toast that leaves by itself: runs its time while it can be seen, holds it while it cannot.
const lives = new WeakMap();
let made = 0;
// The on-screen keyboard: '' while it is down, 'open', or 'tight' where it leaves too little room.
let keyboard = '';

/** The toasts of the stack, the oldest first: in its live regions, and those a closed dialog left beside them. */
const toastsOf = (stack) => [...stack.querySelectorAll(':scope > .toast, :scope > [role] > .toast')].sort((a, b) => (born.get(a) ?? 0) - (born.get(b) ?? 0));

/** The stack's bar: its two buttons, made once, before the live regions. */
const barOf = (stack) => {
	let bar = stack.querySelector(':scope > .toast-bar');
	if (bar === null) {
		bar = Object.assign(document.createElement('div'), {className: 'toast-bar', hidden: true});
		const more = Object.assign(document.createElement('button'), {className: 'btn btn-sm', type: 'button'});
		more.setAttribute('aria-expanded', 'false');
		more.addEventListener('click', () => {
			stack.toggleAttribute('data-open');
			settle(stack);
		});
		const all = Object.assign(document.createElement('button'), {className: 'btn btn-sm', type: 'button'});
		all.addEventListener('click', () => {
			for (const one of toastsOf(stack)) {
				one.remove();
			}
			settle(stack);
		});
		bar.addEventListener('focusin', (event) => {
			if (!bar.contains(event.relatedTarget)) {
				returns.set(bar, event.relatedTarget);
			}
		});
		bar.append(more, all);
		stack.prepend(bar);
	}
	return bar;
};

/** How much of the field in use the stack covers, in px of its height: of its caret, where the browser tells its place. */
const covered = (stack) => {
	const at = document.activeElement;
	const editable = at?.isContentEditable === true;
	if (!editable && !at?.matches('input, select, textarea')) {
		return 0;
	}
	const caret = editable && getSelection().rangeCount > 0 ? getSelection().getRangeAt(0).getBoundingClientRect() : null;
	const field = caret?.height > 0 ? caret : at.getBoundingClientRect();
	const own = stack.getBoundingClientRect();
	return Math.max(0, Math.min(own.bottom, field.bottom + 4) - Math.max(own.top, field.top - 4));
};

/** Puts the stack in the room over the on-screen keyboard, or back. It leaves its side only for one that covers less of the
 *  field in use, and stands at the end only where the page there, or a dialog's body, keeps as much free: in a small
 *  dialog it would leave the finger nothing to scroll, while the top is the dialog's head. */
const lift = (stack) => {
	const room = keyboard === 'open' && toastsOf(stack).length > 0 ? roomNow() : null;
	if (room === null) {
		if (stack.hasAttribute('data-lifted')) {
			stack.removeAttribute('data-lifted');
			stack.style.removeProperty('--redz-toast-lift');
			dock(stack);
		}
		return;
	}
	const at = (side) => {
		stack.dataset.lifted = side;
		stack.style.setProperty('--redz-toast-lift', Math.round(room[side]) + 'px');
		return covered(stack);
	};
	const dialog = stack.closest('dialog');
	const free = dialog === null ? room.height : dialog.querySelector('.dialog-body, .drawer-body')?.clientHeight ?? 0;
	const small = free < 2 * stack.offsetHeight;
	const side = small ? 'top' : stack.dataset.lifted ?? 'top';
	const here = at(side);
	if (here > 0 && !small && at(side === 'top' ? 'end' : 'top') >= here) {
		at(side);
	}
};

/** Folds what the stack cannot show: the oldest first, an error after every other toast, never the one holding the
 *  focus; the bar shows while anything is folded, and the open stack closes once nothing is. */
const fold = (stack) => {
	const most = keyboard === 'open' || (LOW.matches && stack.parentElement instanceof HTMLDialogElement) ? 1 : SHOWN;
	const toasts = toastsOf(stack);
	const kept = new Set(toasts.filter((one) => one.contains(document.activeElement)));
	for (const one of [...toasts].reverse().sort((a, b) => Number(b.matches('.toast-danger')) - Number(a.matches('.toast-danger')))) {
		if (kept.size >= most) {
			break;
		}
		kept.add(one);
	}
	const folded = toasts.filter((one) => !kept.has(one));
	for (const one of toasts) {
		one.toggleAttribute('data-folded', folded.includes(one));
	}
	if (folded.length === 0 || keyboard === 'open') {
		stack.removeAttribute('data-open');
	}
	if (folded.length === 0 && stack.querySelector(':scope > .toast-bar') === null) {
		return;
	}
	const bar = barOf(stack);
	const [more, all] = bar.children;
	const open = stack.hasAttribute('data-open');
	if (folded.length === 0 && bar.contains(document.activeElement)) {
		focus(returns.get(bar));
	}
	bar.hidden = folded.length === 0;
	more.textContent = open ? text('toast.fewer') : textCount('toast.more', folded.length);
	more.setAttribute('aria-expanded', String(open));
	all.textContent = text('toast.close_all');
};

/** Settles the stack after any change: what it shows, where it stands, whose time runs. */
const settle = (stack) => {
	fold(stack);
	lift(stack);
	dock(stack);
	strip(stack);
	spare();
	toastsOf(stack).forEach((one) => lives.get(one)?.());
};

/** The strip a docked or a lifted stack takes, on its dialog, as --redz-dialog-toast-room: the dialog's body ends over it,
 *  or goes on as much further, so the stack covers no button for good. An open stack lies over the dialog, and one in a dialog still opening may not stay docked. */
const strip = (stack) => {
	const dialog = stack.parentElement;
	if (!(dialog instanceof HTMLDialogElement)) {
		return;
	}
	if (!stack.matches('[data-docked], [data-lifted]') || toastsOf(stack).length === 0) {
		dialog.style.removeProperty(STRIP);
	} else if (!stack.hasAttribute('data-open') && dialog.getAnimations().length === 0) {
		dialog.style.setProperty(STRIP, stack.offsetHeight + 2 * GAP + 'px');
	}
};

/** The room the page's stack takes: at the page's end, as --redz-toast-room on the root, so what stands last scrolls out
 *  from under it - a page-center that fits the window keeps its place -, and in the drawer that is a popover under it, or
 *  a phone's sidebar, a strip as in a dialog, over its footer. An open stack lies over them. */
const spare = () => {
	const stack = document.body.querySelector(':scope > .toast-container');
	if (stack === null || stack.hasAttribute('data-open')) {
		return;
	}
	const root = document.documentElement;
	const high = toastsOf(stack).length > 0 ? stack.offsetHeight : 0;
	const fits = high > 0 && root.style.getPropertyValue(ROOM) === '' && root.scrollHeight <= root.clientHeight && document.body.querySelector(':scope > .page-center') !== null;
	high > 0 && !fits ? root.style.setProperty(ROOM, high + GAP + 'px') : root.style.removeProperty(ROOM);
	const layer = high > 0 && !stack.hasAttribute('data-lifted') ? [...document.querySelectorAll(DRAWER + ':popover-open')].at(-1) : undefined;
	const {left, right} = layer === undefined ? {} : stack.getBoundingClientRect();
	const meets = layer !== undefined && left < layer.offsetLeft + layer.offsetWidth && right > layer.offsetLeft;
	for (const one of document.querySelectorAll('[data-toasts]')) {
		if (one !== layer || !meets) {
			one.removeAttribute('data-toasts');
			one.style.removeProperty(STRIP);
		}
	}
	stack.style.removeProperty(END);
	if (!meets) {
		return;
	}
	// The stack goes up over a footer and never down: it stays where it stands on the page otherwise.
	const foot = layer.querySelector(':scope > .dialog-footer, :scope > form > .dialog-footer');
	const below = root.clientHeight - (foot === null ? layer.getBoundingClientRect().bottom : foot.getBoundingClientRect().top);
	const end = Math.max(parseFloat(getComputedStyle(stack).insetBlockEnd), below + (foot === null ? 0 : GAP));
	stack.style.setProperty(END, end + 'px');
	layer.setAttribute('data-toasts', '');
	layer.style.setProperty(STRIP, high + end - below + GAP + 'px');
};

/** The dialog's footer height on the dialog, as --redz-dialog-footer-height, while it holds a stack. */
const feet = new ResizeObserver((entries) => {
	for (const {target, borderBoxSize} of entries) {
		target.closest('dialog')?.style.setProperty(FOOT, (target.isConnected ? borderBoxSize[0].blockSize : 0) + 'px');
	}
});

/** The modals that hold their fixed stack as their own, where it cannot stand at the screen's corner: Firefox before 133
 *  and Safari before 18.4 make a size container - every dialog is one, for the width prefixes - the containing block of
 *  its fixed descendants, as a transform or a filter a page gives a dialog does in every engine. */
const held = new WeakSet();

/** Docks a modal's stack inside it, above its footer, where it would meet the dialog at the screen's corner or where
 *  the dialog holds it: each time the stack, the dialog or the window changes size, and as the dialog's opening ends.
 *  The corner is where the page's stack stands, the dialog as it is laid out; while the dialog opens, its scale or its
 *  slide holds the stack inside it whatever its place, so it stands docked meanwhile. */
const dock = (stack) => {
	const dialog = stack.parentElement;
	const page = document.body.querySelector(':scope > .toast-container');
	if (!(dialog instanceof HTMLDialogElement) || !dialog.open || page === null || stack.hasAttribute('data-lifted')) {
		return;
	}
	const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
	const {left, right} = page.getBoundingClientRect();
	const bottom = document.documentElement.clientHeight - rem;
	const top = bottom - stack.offsetHeight;
	const moving = dialog.getAnimations().length > 0;
	if (!moving && !stack.hasAttribute('data-docked') && stack.offsetHeight > 0 && Math.abs(stack.getBoundingClientRect().bottom + parseFloat(getComputedStyle(stack).insetBlockEnd) - document.documentElement.clientHeight) > 1) {
		held.add(dialog);
	}
	const meets = moving || held.has(dialog) || left < dialog.offsetLeft + dialog.offsetWidth && right > dialog.offsetLeft && top < dialog.offsetTop + dialog.offsetHeight && bottom > dialog.offsetTop;
	if (meets !== stack.hasAttribute('data-docked')) {
		stack.toggleAttribute('data-docked', meets);
		// Docked or not, the stack has another width: it is watched again a frame later, so that raises no loop error.
		room.unobserve(stack);
		requestAnimationFrame(() => room.observe(stack));
	}
	// A frame later too: the strip gives the dialog another height.
	requestAnimationFrame(() => strip(stack));
};

const room = new ResizeObserver((entries) => {
	for (const {target} of entries) {
		const stack = target.matches('.toast-container') ? target : target.querySelector(':scope > .toast-container');
		if (stack !== null) {
			dock(stack);
		}
	}
});

addEventListener('resize', () => document.querySelectorAll(':is(body, dialog[open]) > .toast-container').forEach(settle), {passive: true});

/** The topmost open modal dialog, else the body: where a toast can be seen and reached. */
const scopeOf = () => [...document.querySelectorAll('dialog:modal')].at(-1) ?? document.body;

/** The live region for the role in the scope's stack, made now with the stack when the scope has none. */
const regionIn = (scope, role) => {
	const own = scope === document.body ? null : scope;
	let stack = [...scope.querySelectorAll('.toast-container')].find((s) => s.closest('dialog') === own);
	let fresh = false;
	if (stack === undefined) {
		stack = Object.assign(document.createElement('div'), {className: 'toast-container'});
		scope.append(stack);
		const foot = own === null ? null : own.querySelector(':scope > .dialog-footer, :scope > form > .dialog-footer');
		if (foot !== null) {
			own.style.setProperty(FOOT, foot.getBoundingClientRect().height + 'px');
			feet.observe(foot);
		}
		if (own !== null) {
			room.observe(stack);
			room.observe(own);
			for (const type of ['transitionend', 'transitioncancel']) {
				own.addEventListener(type, (event) => event.target === own && dock(stack));
			}
		}
	}
	for (const each of ['status', 'alert']) {
		if (stack.querySelector(':scope > [role="' + each + '"]') === null) {
			const region = document.createElement('div');
			region.setAttribute('role', each);
			stack.append(region);
			fresh = true;
		}
	}
	return {region: stack.querySelector(':scope > [role="' + role + '"]'), fresh};
};

regionIn(document.body, 'status');

const stacks = () => document.querySelectorAll('.toast-container');
watchKeyboard(() => {
	const room = roomNow();
	const was = keyboard;
	keyboard = room === null ? '' : room.tight ? 'tight' : 'open';
	stacks().forEach(keyboard === was ? lift : settle);
});
addEventListener('scroll', () => keyboard === 'open' && stacks().forEach(lift), {capture: true, passive: true});

const drawn = () => document.querySelector(DRAWER + ':popover-open') !== null;
// A press on a toast closes the drawer under it before the click comes: the stack waits for it where it stands.
const again = () => drawn() ? spare() : raise();
// An open drawer the page takes out tells nobody, and one redrawn may have another footer.
const gone = new MutationObserver(() => afterPress(again));

/** Puts the page's stack over the drawers that are popovers, in the top layer too, while one is open: before a toast
 *  comes, so its live region stands still as it lands. A modal's own stack serves meanwhile. */
const raise = () => {
	if (scopeOf() !== document.body) {
		return;
	}
	const stack = regionIn(document.body, 'status').region.parentElement;
	if (stack.matches(':popover-open')) {
		stack.hidePopover();
	}
	gone.disconnect();
	if (drawn()) {
		stack.popover = 'manual';
		stack.showPopover();
		gone.observe(document.body, {childList: true, subtree: true});
	} else {
		stack.removeAttribute('popover');
	}
	spare();
};
document.addEventListener('toggle', (event) => {
	if (event.target instanceof Element && event.target.matches(DRAWER + '[popover]')) {
		afterPress(raise);
	}
}, true);
document.addEventListener('close', (event) => {
	if (event.target instanceof HTMLDialogElement) {
		raise();
	}
	const kept = event.target instanceof HTMLDialogElement ? event.target.querySelectorAll('.toast-container .toast') : [];
	if (kept.length > 0) {
		const stack = regionIn(scopeOf(), 'status').region.parentElement;
		const bar = stack.querySelector(':scope > .toast-bar');
		if (bar === null) {
			stack.prepend(...kept);
		} else {
			bar.after(...kept);
		}
		settle(stack);
		event.target.querySelectorAll('.toast-container').forEach(settle);
	}
}, true);

/** Removes the toast, after a press that is down; when it holds the focus, the focus goes back where it came from. */
const close = (toast) => {
	closed.add(toast);
	afterPress(() => {
		if (toast.contains(document.activeElement)) {
			focus(returns.get(toast));
		}
		const stack = toast.closest('.toast-container');
		toast.remove();
		if (stack !== null) {
			settle(stack);
		}
	});
};

/** Shows a toast: {title, text, tone, action: {label, run}, persistent, group}; answers a function that closes it. */
export const toast = ({title = '', text: detail = '', tone = 'info', action = null, persistent = false, group = ''} = {}) => {
	if (groups.has(group)) {
		close(groups.get(group));
	}
	const node = document.createElement('div');
	born.set(node, ++made);
	if (group !== '') {
		groups.set(group, node);
	}
	node.className = 'toast toast-' + tone;
	const icon = document.createElement('i');
	icon.className = 'bi ' + (ICONS[tone] ?? ICONS.info);
	icon.setAttribute('aria-hidden', 'true');
	const body = document.createElement('div');
	body.className = 'toast-body';
	if (title !== '') {
		body.append(Object.assign(document.createElement('strong'), {textContent: title}));
	}
	if (detail !== '') {
		body.append(Object.assign(document.createElement('div'), {className: title === '' ? '' : 'text-muted fs-12', textContent: detail}));
	}
	node.append(icon, body);
	if (action !== null) {
		const button = Object.assign(document.createElement('button'), {className: 'btn btn-sm', type: 'button', textContent: action.label});
		button.addEventListener('click', () => {
			action.run();
			close(node);
		});
		node.append(button);
	}
	const dismiss = Object.assign(document.createElement('button'), {className: 'btn-close', type: 'button'});
	dismiss.setAttribute('aria-label', text('close'));
	dismiss.addEventListener('click', () => close(node));
	node.append(dismiss);
	node.addEventListener('focusin', (event) => {
		if (!node.contains(event.relatedTarget)) {
			returns.set(node, event.relatedTarget);
		}
	});

	if (tone !== 'danger' && action === null && !persistent) {
		let left = LIFE;
		let started = 0;
		let timer = 0;
		const run = () => {
			started = Date.now();
			timer = setTimeout(() => close(node), left);
		};
		const hold = () => {
			if (timer !== 0) {
				clearTimeout(timer);
				timer = 0;
				left -= Date.now() - started;
			}
		};
		const unseen = () => keyboard === 'tight' || (keyboard === 'open' && node.hasAttribute('data-folded'));
		const resume = () => {
			if (timer === 0 && !unseen() && !node.matches(':hover') && !node.contains(document.activeElement)) {
				run();
			}
		};
		lives.set(node, () => (unseen() ? hold() : resume()));
		node.addEventListener('pointerenter', hold);
		node.addEventListener('focusin', hold);
		node.addEventListener('pointerleave', resume);
		node.addEventListener('focusout', () => setTimeout(resume));
		run();
	}

	// A live region made now is heard a moment later; the dialog may close meanwhile, and the toast looks for its stack again.
	const land = () => {
		const {region, fresh} = regionIn(scopeOf(), tone === 'danger' ? 'alert' : 'status');
		const add = () => {
			if (closed.has(node)) {
				return;
			}
			if (!region.isConnected || region.closest('dialog')?.open === false) {
				land();
				return;
			}
			region.append(node);
			settle(region.parentElement);
		};
		if (fresh) {
			setTimeout(() => afterPress(add), 100);
		} else {
			afterPress(add);
		}
	};
	land();
	return () => close(node);
};
