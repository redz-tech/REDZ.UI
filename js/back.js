// REDZ.UI, Android's Back for a layer the browser does not close itself, popover="manual" - the times above a field, a
// panel beside the page: while it is open under a finger Back closes it, as it closes a menu or a dialog, and only the
// next one leaves the page with what was typed in it. A mouse and a keyboard have the layer's own ways. Back asks the
// window with the focus alone: a layer that leaves the focus in a frame names the frame's.

/** Gives the layer Back: close() closes it, by default as a popover; at() is the window that has the focus meanwhile. */
export const backCloses = (layer, close = () => layer.hidePopover(), at = () => globalThis) => {
	let watcher = null;
	layer.addEventListener('toggle', (event) => {
		watcher?.destroy();
		watcher = null;
		const CloseWatcher = at()?.CloseWatcher;
		if (event.newState === 'open' && CloseWatcher !== undefined && matchMedia('(pointer: coarse)').matches) {
			watcher = new CloseWatcher();
			watcher.addEventListener('close', close);
		}
	});
};
