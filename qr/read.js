// REDZ.UI, the reading of a QR code in a picture: the pixels go gray, then dark or light against the mean of their
// neighborhood, so a glare or a shadow across the code does not hide it; the three finders are found by their runs of
// 1:1:3:1:1 checked across, along and on the diagonal, the bottom right alignment pattern near where they place it, and
// the modules are sampled through the perspective of the four. The format and the version are taken as the nearest of
// the valid ones, every block is corrected by Reed-Solomon, and the segments - numbers, letters, bytes, kanji, with
// ECI - give the text. A code seen in a mirror and a light code on a dark ground are read too. Nothing leaves the call.
import {EXP, LOG, MASKS, centers, format, frame, layout, order, times, versionBits} from './code.js';

const ALPHANUMERIC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
// ECI designators to the names TextDecoder knows.
const CHARSETS = {1: 'iso-8859-1', 3: 'iso-8859-1', 4: 'iso-8859-2', 5: 'iso-8859-3', 6: 'iso-8859-4', 7: 'iso-8859-5', 8: 'iso-8859-6', 9: 'iso-8859-7', 10: 'iso-8859-8', 11: 'windows-874', 13: 'iso-8859-10', 15: 'iso-8859-13', 16: 'iso-8859-14', 17: 'iso-8859-15', 18: 'iso-8859-16', 20: 'shift_jis', 21: 'windows-1250', 22: 'windows-1251', 23: 'windows-1252', 24: 'windows-1256', 25: 'utf-16be', 26: 'utf-8', 28: 'big5', 29: 'gb18030', 30: 'euc-kr'};
// The side of a block of the threshold, in pixels, and the least spread of gray within a block that tells dark from light.
const BLOCK = 8;
const SPREAD = 32;

/** The number of set bits. */
const ones = (x) => {
	let count = 0;
	for (; x; x &= x - 1) {
		count++;
	}
	return count;
};

/** The gray of a picture softened by the mean of each pixel's 3 by 3, against the grain of a dim camera. */
const soften = (gray, width, height) => {
	const result = new Uint8Array(gray.length);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let sum = 0;
			let count = 0;
			for (let yy = Math.max(0, y - 1); yy <= Math.min(height - 1, y + 1); yy++) {
				for (let xx = Math.max(0, x - 1); xx <= Math.min(width - 1, x + 1); xx++) {
					sum += gray[yy * width + xx];
					count++;
				}
			}
			result[y * width + x] = sum / count;
		}
	}
	return result;
};

/** The pixels, 1 for dark, by a threshold per block of 8: the mean of the 5 by 5 blocks around it. */
const threshold = (gray, width, height) => {
	const across = Math.ceil(width / BLOCK);
	const down = Math.ceil(height / BLOCK);
	const means = new Float32Array(across * down);
	for (let by = 0; by < down; by++) {
		const top = Math.min(by * BLOCK, height - BLOCK);
		for (let bx = 0; bx < across; bx++) {
			const left = Math.min(bx * BLOCK, width - BLOCK);
			let sum = 0;
			let min = 255;
			let max = 0;
			for (let y = top; y < top + BLOCK; y++) {
				for (let x = left, p = y * width + left; x < left + BLOCK; x++, p++) {
					const value = gray[p];
					sum += value;
					min = Math.min(min, value);
					max = Math.max(max, value);
				}
			}
			let mean = sum / (BLOCK * BLOCK);
			if (max - min <= SPREAD) {
				mean = min / 2;
				if (by && bx) {
					const around = (means[(by - 1) * across + bx] + 2 * means[by * across + bx - 1] + means[(by - 1) * across + bx - 1]) / 4;
					if (min < around) {
						mean = around;
					}
				}
			}
			means[by * across + bx] = mean;
		}
	}
	const bits = new Uint8Array(width * height);
	for (let by = 0; by < down; by++) {
		const top = Math.min(by * BLOCK, height - BLOCK);
		for (let bx = 0; bx < across; bx++) {
			const left = Math.min(bx * BLOCK, width - BLOCK);
			let sum = 0;
			for (let y = Math.max(0, by - 2); y <= Math.min(down - 1, by + 2); y++) {
				for (let x = Math.max(0, bx - 2); x <= Math.min(across - 1, bx + 2); x++) {
					sum += means[y * across + x];
				}
			}
			const limit = sum / 25;
			for (let y = top; y < top + BLOCK; y++) {
				for (let x = left, p = y * width + left; x < left + BLOCK; x++, p++) {
					bits[p] = gray[p] <= limit;
				}
			}
		}
	}
	return bits;
};

/** Whether five runs keep the 1:1:3:1:1 of a finder, within a share of a module. */
const finderLike = (runs, slack = 2) => {
	const total = runs[0] + runs[1] + runs[2] + runs[3] + runs[4];
	if (total < 7 || runs.some((run) => !run)) {
		return false;
	}
	const unit = total / 7;
	const most = unit / slack;
	return Math.abs(unit - runs[0]) < most && Math.abs(unit - runs[1]) < most && Math.abs(3 * unit - runs[2]) < 3 * most && Math.abs(unit - runs[3]) < most && Math.abs(unit - runs[4]) < most;
};

/** The runs of a pattern - 1 dark, 0 light - out from a pixel of its middle run along a direction, and the center of
 *  the middle run from the pixel's start; null where a run is missing or longer than at most. */
const across = (bits, width, height, x0, y0, dx, dy, most, pattern) => {
	const middle = pattern.length >> 1;
	const runs = pattern.map(() => 0);
	/** Whether the pixel a number of steps from the point is dark, nothing outside the picture. */
	const at = (step) => {
		const x = x0 + dx * step;
		const y = y0 + dy * step;
		return x >= 0 && y >= 0 && x < width && y < height ? bits[y * width + x] : undefined;
	};
	let back = 0;
	for (let i = middle; i >= 0; i--) {
		while (at(-back) === pattern[i] && runs[i] <= most) {
			runs[i]++;
			back++;
		}
		if (!runs[i] || runs[i] > most) {
			return null;
		}
	}
	const before = runs[middle];
	let ahead = 1;
	for (let i = middle; i < pattern.length; i++) {
		while (at(ahead) === pattern[i] && runs[i] <= most) {
			runs[i]++;
			ahead++;
		}
		if (!runs[i] || runs[i] > most) {
			return null;
		}
	}
	return [runs, (runs[middle] - 2 * before + 2) / 2];
};

/** The finders of a picture: their centers, module sizes and how many rows saw them, the most seen first. */
const finders = (bits, width, height) => {
	const found = [];
	/** Checks a candidate across a row's runs, then down, along and on a diagonal, each through the middle of the finder
	 *  or a module to a side of it, past a speck; and keeps or merges it. */
	const check = (runs, x, y) => {
		const total = runs.reduce((a, b) => a + b, 0);
		const unit = total / 7;
		const sum = (list) => list.reduce((a, b) => a + b, 0);
		let cx = x - runs[4] - runs[3] - runs[2] / 2;
		let down = null;
		for (const shift of [0, -unit, unit]) {
			down = across(bits, width, height, Math.floor(cx + shift), y, 0, 1, runs[2] * 2, [1, 0, 1, 0, 1]);
			if (down && finderLike(down[0]) && 5 * Math.abs(sum(down[0]) - total) < 2 * total) {
				break;
			}
			down = null;
		}
		if (!down) {
			return;
		}
		const cy = y + down[1];
		let side = null;
		for (const shift of [0, -unit, unit]) {
			side = across(bits, width, height, Math.floor(cx), Math.floor(cy + shift), 1, 0, runs[2] * 2, [1, 0, 1, 0, 1]);
			if (side && finderLike(side[0]) && 5 * Math.abs(sum(side[0]) - total) < total) {
				break;
			}
			side = null;
		}
		if (!side) {
			return;
		}
		cx = Math.floor(cx) + side[1];
		if (![1, -1].some((dy) => {
			const slant = across(bits, width, height, Math.floor(cx), Math.floor(cy), 1, dy, runs[2] * 2, [1, 0, 1, 0, 1]);
			return slant && finderLike(slant[0], 1.333);
		})) {
			return;
		}
		const size = (side[0].reduce((a, b) => a + b, 0) + down[0].reduce((a, b) => a + b, 0)) / 14;
		const same = found.find((one) => Math.abs(one.x - cx) <= size && Math.abs(one.y - cy) <= size && Math.abs(size - one.size) <= Math.max(1, one.size));
		if (same) {
			const n = same.count;
			same.x = (same.x * n + cx) / (n + 1);
			same.y = (same.y * n + cy) / (n + 1);
			same.size = (same.size * n + size) / (n + 1);
			same.count++;
		} else {
			found.push({x: cx, y: cy, size, count: 1});
		}
	};
	for (let y = 0; y < height; y++) {
		const runs = [0, 0, 0, 0, 0];
		let state = 0;
		for (let x = 0, p = y * width; x <= width; x++, p++) {
			const dark = x < width && bits[p];
			if (dark) {
				if (state & 1) {
					state++;
				}
				runs[state]++;
				continue;
			}
			if (!(state & 1)) {
				if (state == 4) {
					if (finderLike(runs)) {
						check(runs, x, y);
					}
					runs.splice(0, 2);
					runs.push(0, 0);
					state = 3;
				} else if (runs[state]) {
					state++;
				} else {
					continue;
				}
			}
			runs[state]++;
		}
	}
	return found.sort((a, b) => b.count - a.count);
};

/** The width of a finder along the line toward a point, out both ways from its center to the outer edge of its dark
 *  ring: 7 modules; NaN where the ring does not end. */
const breadth = (bits, width, height, from, to, most) => {
	const length = Math.hypot(to.x - from.x, to.y - from.y);
	const ux = (to.x - from.x) / length;
	const uy = (to.y - from.y) / length;
	let total = 0;
	for (const sign of [1, -1]) {
		let state = 0;
		let t = 0;
		for (; t < most; t += 0.5) {
			const x = Math.floor(from.x + sign * ux * t);
			const y = Math.floor(from.y + sign * uy * t);
			if (x < 0 || y < 0 || x >= width || y >= height) {
				return NaN;
			}
			const dark = bits[y * width + x];
			if (state == 0 && !dark) {
				state = 1;
			} else if (state == 1 && dark) {
				state = 2;
			} else if (state == 2 && !dark) {
				break;
			}
		}
		if (state != 2 || t >= most) {
			return NaN;
		}
		total += t;
	}
	return total;
};

/** The likely trios of finders - top left, top right, bottom left - the best first: legs alike, a right angle; with the
 *  module size measured along their legs and the modules across the code it gives. */
const trios = (list, bits, width, height) => {
	const pool = list.filter((one) => one.count > 1).slice(0, 12);
	const d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
	/** The modules from one finder's center to another's plus 7, by the module size measured along the line. */
	const span = (p, q) => {
		const size = (breadth(bits, width, height, p, q, 12 * p.size) + breadth(bits, width, height, q, p, 12 * q.size)) / 14;
		return [d(p, q) / size + 7, size];
	};
	const result = [];
	for (let i = 0; i < pool.length; i++) {
		for (let j = i + 1; j < pool.length; j++) {
			for (let k = j + 1; k < pool.length; k++) {
				let [a, b, c] = [pool[i], pool[j], pool[k]];
				const sizes = [a.size, b.size, c.size];
				if (Math.max(...sizes) > 2.5 * Math.min(...sizes)) {
					continue;
				}
				const sides = [d(b, c), d(a, c), d(a, b)];
				const longest = sides.indexOf(Math.max(...sides));
				[a, b, c] = [[a, b, c], [b, a, c], [c, a, b]][longest];
				if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) < 0) {
					[b, c] = [c, b];
				}
				const ab = d(a, b);
				const ac = d(a, c);
				const legs = Math.abs(ab - ac) / Math.max(ab, ac);
				const corner = Math.abs(((b.x - a.x) * (c.x - a.x) + (b.y - a.y) * (c.y - a.y)) / ab / ac);
				if (legs > 0.5 || corner > 0.5) {
					continue;
				}
				result.push({a, b, c, score: legs + corner});
			}
		}
	}
	return result.sort((p, q) => p.score - q.score).slice(0, 4).flatMap((trio) => {
		const [across1, size1] = span(trio.a, trio.b);
		const [across2, size2] = span(trio.a, trio.c);
		const modules = (across1 + across2) / 2;
		const size = (size1 + size2) / 2;
		return modules >= 17 && modules <= 185 ? [{...trio, size, modules}] : [];
	});
};

/** The mapping of the unit square onto a quadrilateral, as the nine terms of a projective transform. */
const fromSquare = ([x0, y0, x1, y1, x2, y2, x3, y3]) => {
	const dx3 = x0 - x1 + x2 - x3;
	const dy3 = y0 - y1 + y2 - y3;
	if (!dx3 && !dy3) {
		return [x1 - x0, x2 - x1, x0, y1 - y0, y2 - y1, y0, 0, 0, 1];
	}
	const dx1 = x1 - x2;
	const dx2 = x3 - x2;
	const dy1 = y1 - y2;
	const dy2 = y3 - y2;
	const den = dx1 * dy2 - dx2 * dy1;
	const g = (dx3 * dy2 - dx2 * dy3) / den;
	const h = (dx1 * dy3 - dx3 * dy1) / den;
	return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
};

/** The transform from one quadrilateral to another, each as four corners in order. */
const transform = (from, to) => {
	const [a, b, c, d, e, f, g, h, i] = fromSquare(from);
	const inverse = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
	const s = fromSquare(to);
	const m = [];
	for (let r = 0; r < 3; r++) {
		for (let k = 0; k < 3; k++) {
			m[r * 3 + k] = s[r * 3] * inverse[k] + s[r * 3 + 1] * inverse[3 + k] + s[r * 3 + 2] * inverse[6 + k];
		}
	}
	return (x, y) => {
		const w = m[6] * x + m[7] * y + m[8];
		return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w];
	};
};

/** The alignment patterns within a number of modules of a point, nearest first: a dark module in a light ring of a
 *  module, across and down, inside a dark ring. */
const alignments = (bits, width, height, x0, y0, size, reach) => {
	const r = Math.ceil(reach * size);
	const most = Math.ceil(size * 2);
	/** Whether three runs are near the module size, or alike and near it, as a perspective makes them. */
	const alike = (runs) => {
		const mean = (runs[0] + runs[1] + runs[2]) / 3;
		return runs.every((run) => Math.abs(run - size) < size / 1.5) || (mean > size / 2 && mean < size * 2 && runs.every((run) => Math.abs(run - mean) < mean / 1.5));
	};
	/** Whether the pixel at a point is dark. */
	const dark = (x, y) => x >= 0 && y >= 0 && x < width && y < height && bits[Math.floor(y) * width + Math.floor(x)];
	const found = [];
	const step = Math.max(1, Math.floor(size / 3));
	for (let y = Math.max(0, Math.round(y0 - r)); y <= Math.min(height - 1, Math.round(y0 + r)); y += step) {
		for (let x = Math.max(0, Math.round(x0 - r)); x <= Math.min(width - 1, Math.round(x0 + r)); x++) {
			if (!bits[y * width + x] || (x > 0 && bits[y * width + x - 1])) {
				continue;
			}
			const side = across(bits, width, height, x, y, 1, 0, most, [0, 1, 0]);
			if (!side || !alike(side[0])) {
				continue;
			}
			const cx = x + side[1];
			const down = across(bits, width, height, Math.floor(cx), y, 0, 1, most, [0, 1, 0]);
			if (!down || !alike(down[0])) {
				continue;
			}
			const cy = y + down[1];
			const [left, wide, right] = side[0];
			const [up, high, below] = down[0];
			const half = size / 2;
			if (!(dark(cx - wide / 2 - left - half, cy) && dark(cx + wide / 2 + right + half, cy) && dark(cx, cy - high / 2 - up - half) && dark(cx, cy + high / 2 + below + half))) {
				continue;
			}
			if (!found.some((one) => Math.abs(one.x - cx) < size && Math.abs(one.y - cy) < size)) {
				found.push({x: cx, y: cy, far: Math.hypot(cx - x0, cy - y0)});
			}
		}
	}
	return found.sort((p, q) => p.far - q.far);
};

/** The modules of a symbol of a side, sampled from the dark pixels through a transform, or null when it leaves the picture. */
const sample = (bits, width, height, n, map) => {
	const grid = new Uint8Array(n * n);
	for (let i = 0; i < n; i++) {
		for (let j = 0; j < n; j++) {
			const [x, y] = map(j + 0.5, i + 0.5);
			const px = Math.floor(x);
			const py = Math.floor(y);
			if (px < -1 || py < -1 || px > width || py > height || Number.isNaN(x + y)) {
				return null;
			}
			grid[i * n + j] = bits[Math.min(height - 1, Math.max(0, py)) * width + Math.min(width - 1, Math.max(0, px))];
		}
	}
	return grid;
};

/** The valid value nearest some bits among a list, if no more than 3 bits apart, as its index. */
const nearest = (bits, list) => {
	let best = -1;
	let least = 4;
	list.forEach((value, index) => {
		const apart = Math.min(...bits.map((one) => ones(one ^ value)));
		if (apart < least) {
			least = apart;
			best = index;
		}
	});
	return best;
};

// The 32 formats as level * 8 + mask, and the version information of 7 to 40.
const FORMATS = Array.from({length: 32}, (_, i) => format(i >> 3, i & 7));
const VERSIONS = Array.from({length: 34}, (_, i) => versionBits(i + 7));

/** The version a symbol's version information gives, 0 when it is unreadable. */
const versionOf = (grid, n) => {
	let one = 0;
	let two = 0;
	for (let i = 0; i < 18; i++) {
		one |= grid[(i / 3 | 0) * n + n - 11 + i % 3] << i;
		two |= grid[(n - 11 + i % 3) * n + (i / 3 | 0)] << i;
	}
	const found = nearest([one, two], VERSIONS);
	return found < 0 ? 0 : found + 7;
};

/** A block corrected in place by Reed-Solomon over the codewords that follow its data; false when it cannot be. */
const repair = (block, length) => {
	const size = block.length;
	const syndromes = [];
	let clean = true;
	for (let i = 0; i < length; i++) {
		let value = 0;
		for (let j = 0; j < size; j++) {
			value = times(value, EXP[i]) ^ block[j];
		}
		syndromes.push(value);
		clean &&= !value;
	}
	if (clean) {
		return true;
	}
	let locator = [1];
	let last = [1];
	let errors = 0;
	let shift = 1;
	let scale = 1;
	for (let k = 0; k < length; k++) {
		let delta = syndromes[k];
		for (let i = 1; i <= errors; i++) {
			delta ^= times(locator[i] ?? 0, syndromes[k - i]);
		}
		if (!delta) {
			shift++;
			continue;
		}
		const factor = EXP[(LOG[delta] - LOG[scale] + 255) % 255];
		const next = Array(Math.max(locator.length, last.length + shift)).fill(0);
		locator.forEach((c, i) => {
			next[i] = c;
		});
		last.forEach((c, i) => {
			next[i + shift] ^= times(c, factor);
		});
		if (2 * errors <= k) {
			last = locator;
			errors = k + 1 - errors;
			scale = delta;
			shift = 1;
		} else {
			shift++;
		}
		locator = next;
	}
	if (2 * errors > length) {
		return false;
	}
	/** The value of a polynomial, lowest term first, at a point. */
	const value = (poly, x) => poly.reduceRight((sum, c) => times(sum, x) ^ c, 0);
	const omega = [];
	for (let i = 0; i < length; i++) {
		let sum = 0;
		for (let j = 0; j <= i; j++) {
			sum ^= times(locator[j] ?? 0, syndromes[i - j]);
		}
		omega.push(sum);
	}
	const slope = locator.map((c, i) => i & 1 ? c : 0).slice(1);
	let fixed = 0;
	for (let power = 0; power < size; power++) {
		const inverse = EXP[(255 - power) % 255];
		if (value(locator, inverse)) {
			continue;
		}
		const below = value(slope, inverse);
		if (!below) {
			return false;
		}
		const top = value(omega, inverse);
		if (top) {
			block[size - 1 - power] ^= times(EXP[power], EXP[(LOG[top] - LOG[below] + 255) % 255]);
		}
		fixed++;
	}
	return fixed == errors;
};

/** The text of a symbol's data codewords, segment by segment; null when they do not parse. */
const text = (words, version) => {
	let at = 0;
	/** The next bits as a number, -1 past the end. */
	const take = (count) => {
		if (at + count > words.length * 8) {
			return -1;
		}
		let value = 0;
		for (let i = 0; i < count; i++, at++) {
			value = value << 1 | words[at >> 3] >> (7 - (at & 7)) & 1;
		}
		return value;
	};
	const tier = version < 10 ? 0 : version < 27 ? 1 : 2;
	let result = '';
	let charset = '';
	let bytes = [];
	/** Adds the bytes gathered so far, in the charset an ECI gave, else UTF-8 when they are, else Latin-1. */
	const flush = () => {
		if (!bytes.length) {
			return;
		}
		const raw = new Uint8Array(bytes);
		let decoded = null;
		for (const name of charset ? [charset] : ['utf-8', 'iso-8859-1']) {
			try {
				decoded = new TextDecoder(name, {fatal: name == 'utf-8'}).decode(raw);
				break;
			} catch {
				decoded = null;
			}
		}
		result += decoded ?? new TextDecoder('iso-8859-1').decode(raw);
		bytes = [];
	};
	while (true) {
		const mode = take(4);
		if (mode <= 0) {
			break;
		}
		if (mode == 1) {
			let count = take([10, 12, 14][tier]);
			if (count < 0) {
				return null;
			}
			flush();
			for (; count >= 3; count -= 3) {
				const value = take(10);
				if (value < 0 || value > 999) {
					return null;
				}
				result += String(value).padStart(3, '0');
			}
			if (count) {
				const value = take(count == 2 ? 7 : 4);
				if (value < 0 || value >= 10 ** count) {
					return null;
				}
				result += String(value).padStart(count, '0');
			}
		} else if (mode == 2) {
			let count = take([9, 11, 13][tier]);
			if (count < 0) {
				return null;
			}
			flush();
			for (; count >= 2; count -= 2) {
				const value = take(11);
				if (value < 0 || value >= 45 * 45) {
					return null;
				}
				result += ALPHANUMERIC[value / 45 | 0] + ALPHANUMERIC[value % 45];
			}
			if (count) {
				const value = take(6);
				if (value < 0 || value >= 45) {
					return null;
				}
				result += ALPHANUMERIC[value];
			}
		} else if (mode == 4) {
			const count = take([8, 16, 16][tier]);
			for (let i = 0; i < count; i++) {
				const byte = take(8);
				if (byte < 0) {
					return null;
				}
				bytes.push(byte);
			}
		} else if (mode == 8) {
			const count = take([8, 10, 12][tier]);
			flush();
			const pairs = [];
			for (let i = 0; i < count; i++) {
				const value = take(13);
				if (value < 0) {
					return null;
				}
				const raw = value / 0xC0 << 8 | value % 0xC0;
				const code = raw + (raw < 0x1F00 ? 0x8140 : 0xC140);
				pairs.push(code >> 8, code & 255);
			}
			result += new TextDecoder('shift_jis').decode(new Uint8Array(pairs));
		} else if (mode == 7) {
			flush();
			const first = take(8);
			const value = first < 0x80 ? first : first < 0xC0 ? (first & 0x3F) << 8 | take(8) : (first & 0x1F) << 16 | take(16);
			charset = CHARSETS[value] ?? '';
		} else if (mode == 3) {
			take(16);
		} else if (mode == 9) {
			take(8);
		} else if (mode != 5) {
			break;
		}
	}
	flush();
	return result;
};

/** The format of a symbol, as level * 8 + mask, from the nearer of its two copies, read by a reader of a row and a
 *  column; -1 when neither is within 3 bits of a valid one. */
const formatOf = (at, n) => {
	let one = 0;
	let two = 0;
	for (let i = 0; i < 15; i++) {
		one |= at(i < 6 ? i : i < 8 ? i + 1 : 8, i < 8 ? 8 : i < 9 ? 7 : 14 - i) << i;
		two |= at(i < 8 ? 8 : n - 15 + i, i < 8 ? n - 1 - i : 8) << i;
	}
	return nearest([one, two], FORMATS);
};

/** The text of a sampled symbol, read as it is or, failing that, as seen in a mirror; null when it is neither. */
const decode = (grid, n) => {
	for (const mirror of [false, true]) {
		const at = mirror ? (y, x) => grid[x * n + y] : (y, x) => grid[y * n + x];
		const version = (n - 17) / 4;
		const found = formatOf(at, n);
		if (found < 0) {
			continue;
		}
		const level = found >> 3;
		const mask = MASKS[found & 7];
		const pattern = frame(version);
		const [all, data, length, count] = layout(version, level);
		const words = new Uint8Array(all);
		order(pattern).forEach((p, k) => {
			if (k < all * 8) {
				const y = p / n | 0;
				const x = p % n;
				words[k >> 3] |= (at(y, x) ^ !mask(y, x)) << (7 - (k & 7));
			}
		});
		const short = (all / count | 0) - length;
		const longer = all % count;
		const blocks = Array.from({length: count}, (_, b) => ({data: [], check: [], size: short + (b >= count - longer)}));
		let k = 0;
		for (let i = 0; i <= short; i++) {
			blocks.forEach((block) => i < block.size && block.data.push(words[k++]));
		}
		for (let i = 0; i < length; i++) {
			blocks.forEach((block) => block.check.push(words[k++]));
		}
		const corrected = [];
		let good = true;
		for (const block of blocks) {
			const whole = [...block.data, ...block.check];
			if (!repair(whole, length)) {
				good = false;
				break;
			}
			corrected.push(...whole.slice(0, block.size));
		}
		if (good && corrected.length == data) {
			const result = text(corrected, version);
			if (result !== null) {
				return result;
			}
		}
	}
	return null;
};

/** The text of the code a trio of finders frames, trying the side they give and its neighbors; null when none reads. */
const decodeTrio = (bits, width, height, {a, b, c, size, modules}) => {
	const guess = Math.min(40, Math.max(1, Math.round((modules - 17) / 4)));
	const tried = new Set();
	for (const version of [guess, guess + 1, guess - 1]) {
		if (version < 1 || version > 40 || tried.has(version)) {
			continue;
		}
		tried.add(version);
		let n = 4 * version + 17;
		const corners = [b.x - a.x + c.x, b.y - a.y + c.y];
		const ways = [];
		if (version > 1) {
			const back = 1 - 3 / (n - 7);
			for (const found of alignments(bits, width, height, a.x + back * (corners[0] - a.x), a.y + back * (corners[1] - a.y), size, 8).slice(0, 5)) {
				ways.push([n - 6.5, found.x, found.y]);
			}
		}
		ways.push([n - 3.5, corners[0], corners[1]]);
		for (const [corner, x, y] of ways) {
			const map = transform([3.5, 3.5, n - 3.5, 3.5, corner, corner, 3.5, n - 3.5], [a.x, a.y, b.x, b.y, x, y, c.x, c.y]);
			let grid = sample(bits, width, height, n, map);
			if (!grid) {
				continue;
			}
			if (version >= 7) {
				const told = versionOf(grid, n);
				if (told && told != version) {
					n = 4 * told + 17;
					grid = sample(bits, width, height, n, transform([3.5, 3.5, n - 3.5, 3.5, n - 3.5, n - 3.5, 3.5, n - 3.5], [a.x, a.y, b.x, b.y, corners[0], corners[1], c.x, c.y]));
					if (!grid) {
						continue;
					}
				}
			}
			const result = decode(grid, n);
			if (result !== null) {
				return result;
			}
		}
	}
	return null;
};

/** The text of the QR code in a picture's pixels, RGBA row by row as ImageData holds them, or null where none reads.
 *  Four passes, each a cost: the gray as it is, its inverse for a light code on a dark ground, then both softened
 *  against the grain of a dim camera; a pass of 0 to 3 alone, as a video tries one a frame, or every one in turn. */
export const read = (data, width, height, pass = -1) => {
	if (width < BLOCK * 5 || height < BLOCK * 5) {
		return null;
	}
	const gray = new Uint8Array(width * height);
	for (let i = 0; i < gray.length; i++) {
		gray[i] = data[4 * i] * 77 + data[4 * i + 1] * 150 + data[4 * i + 2] * 29 >> 8;
	}
	let soft = null;
	for (let one = 0; one < 4; one++) {
		if (pass >= 0 && one != pass) {
			continue;
		}
		const bits = threshold(one > 1 ? soft ??= soften(gray, width, height) : gray, width, height);
		if (one & 1) {
			for (let i = 0; i < bits.length; i++) {
				bits[i] ^= 1;
			}
		}
		for (const trio of trios(finders(bits, width, height), bits, width, height)) {
			const result = decodeTrio(bits, width, height, trio);
			if (result !== null) {
				return result;
			}
		}
	}
	return null;
};
