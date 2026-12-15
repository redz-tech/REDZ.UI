// REDZ.UI, the QR code itself, shared by the drawing and the reading: the tables of the standard, arithmetic in GF(256),
// the function patterns of a version, the order of the data modules, and the encoder of bytes. No page is touched here.
export const LEVELS = ['L', 'M', 'Q', 'H'];
// Per version 1 to 40 and level L, M, Q, H, as a char code less 40: the error correction codewords of a block, the blocks.
const CORRECTION = '/25928>D7B:><:B8B@:>:8@D<::B@>>BF><@:B@D<FD@@>BDB>@>F@<@>@F@@D@FDDDDFBDDDBBBDBFDDBDFDDF@FDFFFDFFBDFFDDDFFDFFFDFFFDFFFDFFFDFFFDFFFDFFFDFFFDFFFDFFFDFFFDFFFDFFFDFF';
const BLOCKS = '))))))))))**)**,)*,,*,,,*,.-*,..*-00,-00,-03,023,148,188.24:.298.38;.5:=/6=A08<A09?A19?J1:AF2<CH4=EK4?JM4AJP5BKR6DNU7EPX8GS[9IU^:KXa;M[d;N]g<P`j=Scn>Ufr@WiuAYly';
// The data masks of the standard: a module of the data is inverted where its mask gives 0.
export const MASKS = [
	(y, x) => (y + x) % 2,
	(y) => y % 2,
	(y, x) => x % 3,
	(y, x) => (y + x) % 3,
	(y, x) => ((y >> 1) + (x / 3 | 0)) % 2,
	(y, x) => y * x % 2 + y * x % 3,
	(y, x) => (y * x % 2 + y * x % 3) % 2,
	(y, x) => ((y + x) % 2 + y * x % 3) % 2,
];
// The powers of 2 in GF(256) under the polynomial 0x11D, and their logarithms.
export const EXP = [];
export const LOG = [];

for (let i = 0, x = 1; i < 255; i++, x = x << 1 ^ (x > 127 ? 0x11D : 0)) {
	EXP[i] = x;
	LOG[x] = i;
}

/** The product of two elements of GF(256). */
export const times = (a, b) => a && b && EXP[(LOG[a] + LOG[b]) % 255];

/** The Reed-Solomon error correction codewords of a block. */
const correct = (block, length) => {
	let divisor = [1];
	let rest = Array(length).fill(0);
	for (let i = 0; i < length; i++) {
		divisor = [...divisor, 0].map((c, j) => c ^ times(divisor[j - 1], EXP[i]));
	}
	for (const word of block) {
		const factor = word ^ rest[0];
		rest = [...rest.slice(1), 0].map((c, j) => c ^ times(divisor[j + 1], factor));
	}
	return rest;
};

/** A value followed by the bits of its BCH code. */
export const bch = (value, poly, degree) => {
	let rest = value << degree;
	for (let bit = 17; bit >= degree; bit--) {
		if (rest >> bit & 1) {
			rest ^= poly << bit - degree;
		}
	}
	return value << degree | rest;
};

/** The 15 bits of the format information of a level, 0 to 3 for L, M, Q, H, and a mask. */
export const format = (level, mask) => bch((level ^ 1) << 3 | mask, 0x537, 10) ^ 0x5412;

/** The 18 bits of the version information, from version 7. */
export const versionBits = (version) => bch(version, 0x1F25, 12);

/** The codewords of a version at a level: all of them, those of the data, those of a block's correction, the blocks. */
export const layout = (version, level) => {
	const side = (version / 7 | 0) + 2;
	const all = (16 * version + 128) * version + 64 - (version > 6) * 36 - (version > 1) * (25 * side * side - 10 * side - 55) >> 3;
	const length = CORRECTION.charCodeAt(4 * version - 4 + level) - 40;
	const blocks = BLOCKS.charCodeAt(4 * version - 4 + level) - 40;
	return [all, all - length * blocks, length, blocks];
};

/** The rows and columns of the centers of a version's alignment patterns, the first at 6. */
export const centers = (version) => {
	const n = 4 * version + 17;
	const side = (version / 7 | 0) + 2;
	const step = version == 32 ? 26 : Math.ceil((n - 13) / (side - 1) / 2) * 2;
	const list = [6];
	for (let i = side - 2; i >= 0 && version > 1; i--) {
		list.push(n - 7 - i * step);
	}
	return list;
};

/** The function patterns of a version - finders and their separators, alignments, timing - with the modules kept for
 *  the format and version information: the side, the grid row by row, which modules are fixed, and a writer of the
 *  information into a grid, where 0 keeps the modules light. */
export const frame = (version) => {
	const n = 4 * version + 17;
	const fixed = [];
	const grid = Array(n * n).fill(0);
	/** Sets a module of a function pattern. */
	const put = (into, y, x, dark) => {
		into[y * n + x] = dark;
		fixed[y * n + x] = 1;
	};
	/** Draws a square of rings, one bit of the pattern each from the center out: a finder and its separator, an alignment. */
	const square = (cy, cx, rings) => {
		for (let y = cy - rings.length + 1; y < cy + rings.length; y++) {
			for (let x = cx - rings.length + 1; x < cx + rings.length; x++) {
				if (y >= 0 && x >= 0 && y < n && x < n) {
					put(grid, y, x, +rings[Math.max(Math.abs(y - cy), Math.abs(x - cx))]);
				}
			}
		}
	};
	/** Writes the format information with the dark module and, from version 7, the version information. */
	const info = (into, bits) => {
		for (let i = 0; i < 15; i++) {
			put(into, i < 6 ? i : i < 8 ? i + 1 : 8, i < 8 ? 8 : i < 9 ? 7 : 14 - i, bits >> i & 1);
			put(into, i < 8 ? 8 : n - 15 + i, i < 8 ? n - 1 - i : 8, bits >> i & 1);
		}
		put(into, n - 8, 8, bits && 1);
		for (let i = 0; i < 18 * (version > 6); i++) {
			const bit = bits && versionBits(version) >> i & 1;
			put(into, i / 3 | 0, n - 11 + i % 3, bit);
			put(into, n - 11 + i % 3, i / 3 | 0, bit);
		}
	};
	for (const [y, x] of [[3, 3], [3, n - 4], [n - 4, 3]]) {
		square(y, x, '11010');
	}
	const list = centers(version);
	for (const y of list) {
		for (const x of list) {
			if (!fixed[y * n + x]) {
				square(y, x, '101');
			}
		}
	}
	for (let i = 8; i < n - 8; i++) {
		put(grid, 6, i, ~i & 1);
		put(grid, i, 6, ~i & 1);
	}
	info(grid, 0);
	return {n, grid, fixed, info};
};

/** The data modules of a frame in the order their bits are placed, as indexes into the grid. */
export const order = ({n, fixed}) => {
	const list = [];
	for (let x = n - 1, up = 1; x > 0; x -= 2, up = !up) {
		if (x == 6) {
			x = 5;
		}
		for (let i = 0; i < n; i++) {
			const y = up ? n - 1 - i : i;
			for (const c of [x, x - 1]) {
				if (!fixed[y * n + c]) {
					list.push(y * n + c);
				}
			}
		}
	}
	return list;
};

/** The penalty of a masked symbol by the four rules of the standard: runs, 2 by 2 blocks, finder-like lines, dark share. */
const penalty = (grid, n) => {
	let score = 0;
	let dark = 0;
	for (let i = 0; i < n; i++) {
		let row = '';
		let column = '';
		for (let j = 0; j < n; j++) {
			const p = i * n + j;
			row += grid[p];
			column += grid[j * n + i];
			dark += grid[p];
			if (i && j && grid[p] == grid[p - 1] && grid[p] == grid[p - n] && grid[p] == grid[p - n - 1]) {
				score += 3;
			}
		}
		for (const line of [row, column]) {
			for (const run of line.match(/0{5,}|1{5,}/g) ?? []) {
				score += run.length - 2;
			}
			score += 40 * (('0000' + line + '0000').match(/(?=(?<=0000)1011101|10111010000)/g) ?? []).length;
		}
	}
	return score + 10 * (Math.abs(dark * 20 - n * n * 10) / (n * n) | 0);
};

/** The modules of the QR code of the bytes, row by row, 1 for dark; null when version 40 cannot hold them at the level. */
export const encode = (bytes, level) => {
	/** Whether a version at a level holds the bytes with the mode and the count before them. */
	const fits = (v, l) => bytes.length + (v < 10 ? 2 : 3) <= layout(v, l)[1];
	let version = 1;
	while (version < 41 && !fits(version, level)) {
		version++;
	}
	if (version > 40) {
		return null;
	}
	while (level < 3 && fits(version, level + 1)) {
		level++;
	}
	const [all, data, length, count] = layout(version, level);
	let bits = '0100' + bytes.length.toString(2).padStart(version < 10 ? 8 : 16, '0');
	for (const byte of bytes) {
		bits += byte.toString(2).padStart(8, '0');
	}
	bits = (bits + '0000').slice(0, 8 * data);
	const words = bits.padEnd(bits.length + 7 & -8, '0').padEnd(8 * data, '1110110000010001').match(/.{8}/g).map((word) => parseInt(word, 2));
	const short = (all / count | 0) - length;
	const blocks = [];
	for (let b = 0, at = 0; b < count; b++) {
		const block = words.slice(at, at += short + (b >= count - all % count));
		blocks.push([block, correct(block, length)]);
	}
	const sequence = [];
	for (const part of [0, 1]) {
		for (let i = 0; i < short + length; i++) {
			blocks.forEach((block) => i < block[part].length && sequence.push(block[part][i]));
		}
	}
	const pattern = frame(version);
	const {n, fixed, info} = pattern;
	const unmasked = [...pattern.grid];
	order(pattern).forEach((p, k) => {
		unmasked[p] = sequence[k >> 3] >> (~k & 7) & 1;
	});
	let grid = unmasked;
	let lowest = Infinity;
	let chosen = 0;
	MASKS.forEach((mask, id) => {
		const masked = unmasked.map((dark, p) => fixed[p] ? dark : dark ^ !mask(p / n | 0, p % n));
		const score = penalty(masked, n);
		if (score < lowest) {
			lowest = score;
			chosen = id;
			grid = masked;
		}
	});
	info(grid, format(level, chosen));
	return grid;
};
