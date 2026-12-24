// REDZ.UI, sharing: a button with command="--share" shares data-share-url - the page's own address when it has none - and
// data-share-title through the device's share sheet where it has one; elsewhere it opens its menu, aria-controls, as
// its popover. The library writes the addresses of the menu's links by their class - share-telegram, share-facebook,
// share-messenger, share-linkedin, share-vk, share-line, share-whatsapp, share-x, share-viber - and the URL into a
// --copy item without data-copy. Any other element with data-share-url gets the same for the links and copies inside
// it: a row of share buttons on the page, without a menu. Like --toggle, the button has no commandfor.
// A ready text - data-share-text, or what the element data-share-from names holds at the press - goes alone, with an
// address or a title only where the button gives one; an empty one is not shared. Without the sheet a button with a text and
// no address, or with no menu, copies what it shares. The root's data-share-sheet says there is a sheet, for share-only.
import {copy, wordsIn} from './copy.js';

const NETWORKS = {
	telegram: 'https://t.me/share/url?url={url}&text={title}',
	facebook: 'https://www.facebook.com/sharer/sharer.php?u={url}',
	messenger: 'fb-messenger://share/?link={url}',
	linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url={url}',
	vk: 'https://vk.com/share.php?url={url}&title={title}',
	line: 'https://social-plugins.line.me/lineit/share?url={url}',
	whatsapp: 'https://wa.me/?text={title}%20{url}',
	x: 'https://x.com/intent/tweet?url={url}&text={title}',
	viber: 'viber://forward?text={title}%20{url}',
};
const failed = new WeakSet();

/** What the button shares; an empty text where the one it names is empty. */
const sharedBy = ({dataset: {shareUrl, shareTitle, shareText, shareFrom}}) => {
	const from = shareFrom === undefined ? null : document.getElementById(shareFrom.trim());
	const text = shareText ?? (from === null ? shareFrom && '' : wordsIn(from));
	return {
		...(text === undefined ? {} : {text}),
		...(shareUrl || text === undefined ? {url: new URL(shareUrl || location.href, location.href).href} : {}),
		...(shareTitle || text === undefined ? {title: shareTitle || document.title} : {}),
	};
};

/** Whether the button shares by the device's own sheet: there is one, and it has not failed it. */
const sheet = (button) => !failed.has(button) && typeof navigator.share === 'function' && navigator.canShare?.(sharedBy(button)) !== false;

/** Writes the addresses of the box's share links and the URL of its copies. */
const write = (box, {url, title, text}) => {
	for (const [network, address] of Object.entries(NETWORKS)) {
		for (const link of box.querySelectorAll('a.share-' + network)) {
			link.href = address.replace('{url}', encodeURIComponent(url)).replace('{title}', encodeURIComponent(text ?? title));
			link.target ||= '_blank';
			link.rel ||= 'noopener';
		}
	}
	for (const copy of box.querySelectorAll('[command="--copy"]:not([data-copy])')) {
		copy.dataset.copy = url;
	}
};

/** The button's menu with its links written, and the button made its popover's invoker unless the sheet shares; null
 *  when it has no menu, or no address for one. */
const ready = (button) => {
	const menu = document.getElementById((button.getAttribute('aria-controls') || '').trim());
	const shared = sharedBy(button);
	if (menu === null || !shared.url) {
		return null;
	}
	write(menu, shared);
	if (sheet(button)) {
		button.removeAttribute('popovertarget');
	} else {
		button.setAttribute('popovertarget', menu.id);
	}
	return menu;
};

document.addEventListener('click', (event) => {
	const button = event.target instanceof Element ? event.target.closest('button[command="--share"]') : null;
	if (button === null || button.disabled || button.getAttribute('aria-disabled') === 'true') {
		return;
	}
	const menu = ready(button);
	const shared = sharedBy(button);
	if (shared.text?.trim() === '') {
		return;
	}
	if (sheet(button)) {
		navigator.share(shared).catch((error) => {
			if (error?.name !== 'AbortError') {
				failed.add(button);
				ready(button);
				button.click();
			}
		});
	} else if (menu === null) {
		copy([shared.text, shared.url].filter(Boolean).join('\n'), button);
	}
});

document.addEventListener('beforetoggle', (event) => {
	for (const button of event.target.id ? document.querySelectorAll('button[command="--share"][aria-controls="' + CSS.escape(event.target.id) + '"]') : []) {
		button.setAttribute('aria-expanded', String(event.newState === 'open'));
	}
}, true);

document.documentElement.toggleAttribute('data-share-sheet', typeof navigator.share === 'function' && navigator.canShare?.({text: '-'}) !== false);

for (const button of document.querySelectorAll('button[command="--share"]')) {
	ready(button);
}

for (const box of document.querySelectorAll('[data-share-url]:not([command="--share"])')) {
	write(box, sharedBy(box));
}
