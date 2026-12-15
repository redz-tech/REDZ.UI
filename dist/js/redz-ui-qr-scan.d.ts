/*! REDZ.UI - https://github.com/redz-tech/REDZ.UI */
// REDZ.UI, the QR scanner package's types for an editor: REDZ.ui.qrRead, added to interface RedzUi of js/redz-ui.d.ts,
// and its event redz:scan. A browser never loads this file.

/** A QR code read by a scanner: its text, and whether the camera or a photo gave it. */
interface RedzScanDetail {
	text: string;
	from: 'camera' | 'photo';
}

interface RedzUi {
	/** Reads the QR code in a picture - a file, a bitmap, a canvas, an image or a video's frame - by the browser's reader
	 *  where it has one, else by the library's: its text, or null where none reads. Nothing leaves the device. */
	qrRead(image: Blob | ImageBitmap | HTMLCanvasElement | HTMLImageElement | HTMLVideoElement): Promise<string | null>;
}

interface RedzEventMap {
	/** A qr-scan read a code; cancel it for a code the page does not take, and the scanner says scan.wrong and reads on. */
	'redz:scan': CustomEvent<RedzScanDetail>;
}
