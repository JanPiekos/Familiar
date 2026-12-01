import type {
	PackStrategy,
	PixelLayout,
	PixelNode,
	PlacedGeneric,
	PlacedTile,
	Tile,
	TileHeightUnit,
	TileWidthUnit,
} from "@/types/feed/bento";

export type {
	PackStrategy,
	PixelLayout,
	PixelNode,
	PlacedGeneric,
	PlacedTile,
	Tile,
	TileHeightUnit,
	TileWidthUnit,
};

export interface TileBucket {
	widthUnit: TileWidthUnit;
	heightUnit: TileHeightUnit;
}

interface GridPosition {
	column: number;
	row: number;
}

interface EffectiveSize {
	width: TileWidthUnit;
	height: TileHeightUnit;
}

interface IndexedTile {
	tile: Tile;
	inputIndex: number;
	createdAt: number;
}

interface PlacementCandidate extends IndexedTile, GridPosition {
	width: TileWidthUnit;
	height: TileHeightUnit;
}

type HorizontalPreference = "left" | "right";

const MAX_COLUMN_COUNT = 4;
const BALANCED_LOOKAHEAD = 6;
const MAX_SQUARE_REFLOW_CANDIDATES = 6;

const BALANCED_DATE_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * Converts the original image ratio into a grid span.
 */
export function bucketFromDimensions(
	imageWidth: number,
	imageHeight: number,
): TileBucket {
	if (
		!Number.isFinite(imageWidth) ||
		!Number.isFinite(imageHeight) ||
		imageWidth <= 0 ||
		imageHeight <= 0
	) {
		return {
			widthUnit: 1,
			heightUnit: 1,
		};
	}

	const aspectRatio = imageWidth / imageHeight;

	// Extremely narrow portrait.
	if (aspectRatio <= 0.58) {
		return {
			widthUnit: 1,
			heightUnit: 2,
		};
	}

	// Ordinary portrait, including 2:3, 3:4 and 4:5.
	if (aspectRatio < 0.9) {
		return {
			widthUnit: 2,
			heightUnit: 3,
		};
	}

	// Landscape.
	if (aspectRatio >= 1.35) {
		return {
			widthUnit: 2,
			heightUnit: 1,
		};
	}

	// Square or near-square.
	return {
		widthUnit: 1,
		heightUnit: 1,
	};
}

class OccupancyGrid {
	private readonly cells: boolean[][] = [];

	constructor(private readonly columnCount: number) {}

	private ensureRow(rowIndex: number): boolean[] {
		if (!this.cells[rowIndex]) {
			this.cells[rowIndex] = new Array<boolean>(this.columnCount).fill(false);
		}

		return this.cells[rowIndex];
	}

	isEmpty(): boolean {
		return !this.cells.some((row) => row.some(Boolean));
	}

	markOccupied(
		startColumn: number,
		startRow: number,
		width: number,
		height: number,
	): void {
		for (let y = 0; y < height; y += 1) {
			const row = this.ensureRow(startRow + y);

			for (let x = 0; x < width; x += 1) {
				row[startColumn + x] = true;
			}
		}
	}

	isRegionFree(
		startColumn: number,
		startRow: number,
		width: number,
		height: number,
	): boolean {
		if (
			startColumn < 0 ||
			startRow < 0 ||
			startColumn + width > this.columnCount
		) {
			return false;
		}

		for (let y = 0; y < height; y += 1) {
			const row = this.ensureRow(startRow + y);

			for (let x = 0; x < width; x += 1) {
				if (row[startColumn + x]) {
					return false;
				}
			}
		}

		return true;
	}

	findFirstAvailablePosition(
		width: number,
		height: number,
		preference: HorizontalPreference = "left",
	): GridPosition {
		for (let row = 0; ; row += 1) {
			const maximumColumn = this.columnCount - width;

			if (preference === "right") {
				for (let column = maximumColumn; column >= 0; column -= 1) {
					if (this.isRegionFree(column, row, width, height)) {
						return {
							column,
							row,
						};
					}
				}

				continue;
			}

			for (let column = 0; column <= maximumColumn; column += 1) {
				if (this.isRegionFree(column, row, width, height)) {
					return {
						column,
						row,
					};
				}
			}
		}
	}
}

function getCreatedAt(tile: Tile): number {
	const datedTile = tile as Tile & {
		createdAt?: string | null;
		post?: {
			createdAt?: string | null;
		};
	};

	const value = datedTile.createdAt ?? datedTile.post?.createdAt;

	if (!value) {
		return Number.NEGATIVE_INFINITY;
	}

	const timestamp = Date.parse(value);

	return Number.isFinite(timestamp) ? timestamp : Number.NEGATIVE_INFINITY;
}

function getEffectiveSize(tile: Tile, columnCount: number): EffectiveSize {
	if (columnCount === 1) {
		return {
			width: 1,
			height: 1,
		};
	}

	return {
		width: Math.min(tile.widthUnit, columnCount) as TileWidthUnit,
		height: tile.heightUnit,
	};
}

function sortNewestFirst(tiles: IndexedTile[]): IndexedTile[] {
	return [...tiles].sort((a, b) => {
		if (a.createdAt !== b.createdAt) {
			return b.createdAt - a.createdAt;
		}

		return a.inputIndex - b.inputIndex;
	});
}

function getHorizontalPreference(
	strategy: PackStrategy,
	width: TileWidthUnit,
	height: TileHeightUnit,
	grid: OccupancyGrid,
): HorizontalPreference {
	/*
	 * The first or only portrait starts on the left.
	 * A later 2x3 portrait prefers the right side.
	 */
	if (
		strategy === "balanced" &&
		width === 2 &&
		height === 3 &&
		!grid.isEmpty()
	) {
		return "right";
	}

	return "left";
}

function getBalancedCandidatePool(
	remainingTiles: IndexedTile[],
): IndexedTile[] {
	const candidates = remainingTiles.slice(0, BALANCED_LOOKAHEAD);

	const newestTimestamp = remainingTiles[0]?.createdAt;

	if (newestTimestamp === undefined || !Number.isFinite(newestTimestamp)) {
		return candidates.slice(0, 1);
	}

	const nearbyCandidates = candidates.filter((candidate, index) => {
		if (index === 0) {
			return true;
		}

		if (!Number.isFinite(candidate.createdAt)) {
			return false;
		}

		return newestTimestamp - candidate.createdAt <= BALANCED_DATE_WINDOW_MS;
	});

	return nearbyCandidates.length > 0
		? nearbyCandidates
		: candidates.slice(0, 1);
}

function createCandidate(
	indexedTile: IndexedTile,
	columnCount: number,
	grid: OccupancyGrid,
	strategy: PackStrategy,
): PlacementCandidate {
	const { width, height } = getEffectiveSize(indexedTile.tile, columnCount);

	const preference = getHorizontalPreference(strategy, width, height, grid);

	return {
		...indexedTile,
		...grid.findFirstAvailablePosition(width, height, preference),
		width,
		height,
	};
}

function isEarlierPosition(
	candidate: PlacementCandidate,
	current: PlacementCandidate,
): boolean {
	if (candidate.row !== current.row) {
		return candidate.row < current.row;
	}

	return candidate.column < current.column;
}

function isSamePosition(
	candidate: PlacementCandidate,
	current: PlacementCandidate,
): boolean {
	return candidate.row === current.row && candidate.column === current.column;
}

function isTallCandidate(candidate: PlacementCandidate): boolean {
	return candidate.height > 1;
}

/**
 * Chooses between two shapes that start at the same position.
 *
 * Wider short tiles are chosen before 1x1 tiles. This avoids placing a 1x1
 * where a 2x1 could complete a row and prevents isolated one-cell holes.
 */
function isBetterBalancedShape(
	candidate: PlacementCandidate,
	current: PlacementCandidate,
): boolean {
	const candidateIsTall = isTallCandidate(candidate);

	const currentIsTall = isTallCandidate(current);

	// Short items go before tall items.
	if (candidateIsTall !== currentIsTall) {
		return !candidateIsTall;
	}

	// Prefer 2x1 over 1x1.
	if (!candidateIsTall && !currentIsTall && candidate.width !== current.width) {
		return candidate.width > current.width;
	}

	const candidateArea = candidate.width * candidate.height;

	const currentArea = current.width * current.height;

	// For two tall items, prefer the smaller footprint.
	if (candidateIsTall && currentIsTall && candidateArea !== currentArea) {
		return candidateArea < currentArea;
	}

	if (candidate.createdAt !== current.createdAt) {
		return candidate.createdAt > current.createdAt;
	}

	return candidate.inputIndex < current.inputIndex;
}

function chooseBalancedCandidate(
	candidates: IndexedTile[],
	columnCount: number,
	grid: OccupancyGrid,
): PlacementCandidate {
	let best: PlacementCandidate | undefined;

	for (const indexedTile of candidates) {
		const candidate = createCandidate(
			indexedTile,
			columnCount,
			grid,
			"balanced",
		);

		if (!best) {
			best = candidate;
			continue;
		}

		if (isEarlierPosition(candidate, best)) {
			best = candidate;
			continue;
		}

		if (
			isSamePosition(candidate, best) &&
			isBetterBalancedShape(candidate, best)
		) {
			best = candidate;
		}
	}

	if (!best) {
		throw new Error("Cannot select a tile from an empty collection.");
	}

	return best;
}

function chooseFitCandidate(
	remainingTiles: IndexedTile[],
	columnCount: number,
	grid: OccupancyGrid,
): PlacementCandidate {
	let best: PlacementCandidate | undefined;

	for (const indexedTile of remainingTiles) {
		const candidate = createCandidate(indexedTile, columnCount, grid, "fit");

		if (!best) {
			best = candidate;
			continue;
		}

		const candidateArea = candidate.width * candidate.height;

		const bestArea = best.width * best.height;

		if (
			isEarlierPosition(candidate, best) ||
			(isSamePosition(candidate, best) && candidateArea > bestArea) ||
			(isSamePosition(candidate, best) &&
				candidateArea === bestArea &&
				candidate.createdAt > best.createdAt)
		) {
			best = candidate;
		}
	}

	if (!best) {
		throw new Error("Cannot select a tile from an empty collection.");
	}

	return best;
}

function chooseNextTile(
	remainingTiles: IndexedTile[],
	columnCount: number,
	grid: OccupancyGrid,
	strategy: PackStrategy,
): PlacementCandidate {
	if (remainingTiles.length === 0) {
		throw new Error("Cannot select a tile from an empty collection.");
	}

	if (strategy === "recency") {
		return createCandidate(remainingTiles[0], columnCount, grid, "recency");
	}

	if (strategy === "balanced") {
		return chooseBalancedCandidate(
			getBalancedCandidatePool(remainingTiles),
			columnCount,
			grid,
		);
	}

	return chooseFitCandidate(remainingTiles, columnCount, grid);
}

function packTiles(
	existingTiles: PlacedTile[],
	incomingTiles: Tile[],
	columnCount: number,
	strategy: PackStrategy = "balanced",
): PlacedTile[] {
	const safeColumnCount = Math.max(1, Math.min(columnCount, MAX_COLUMN_COUNT));

	const grid = new OccupancyGrid(safeColumnCount);

	const outputTiles = existingTiles.map((placedTile) => ({
		...placedTile,
		tile: {
			...placedTile.tile,
		},
	}));

	for (const placedTile of outputTiles) {
		grid.markOccupied(
			placedTile.x,
			placedTile.y,
			placedTile.widthUnit,
			placedTile.heightUnit,
		);
	}

	const remainingTiles = sortNewestFirst(
		incomingTiles.map((tile, inputIndex) => ({
			tile,
			inputIndex,
			createdAt: getCreatedAt(tile),
		})),
	);

	while (remainingTiles.length > 0) {
		const next = chooseNextTile(
			remainingTiles,
			safeColumnCount,
			grid,
			strategy,
		);

		grid.markOccupied(next.column, next.row, next.width, next.height);

		outputTiles.push({
			x: next.column,
			y: next.row,
			widthUnit: next.width,
			heightUnit: next.height,
			tile: {
				...next.tile,
			},
		});

		const selectedIndex = remainingTiles.findIndex(
			(item) => item.inputIndex === next.inputIndex,
		);

		if (selectedIndex >= 0) {
			remainingTiles.splice(selectedIndex, 1);
		}
	}

	// Grow small squares into existing gaps without moving other posts or
	// adding rows. Keep their original image bucket so later repacks can shrink
	// them again when more posts arrive and need the space.
	const rowCount = outputTiles.reduce(
		(maximum, tile) => Math.max(maximum, tile.y + tile.heightUnit),
		0,
	);

	for (
		let index = existingTiles.length;
		index < outputTiles.length;
		index += 1
	) {
		const placed = outputTiles[index];
		if (
			placed.widthUnit !== 1 ||
			placed.heightUnit !== 1 ||
			placed.y + 2 > rowCount ||
			!grid.isRegionFree(placed.x + 1, placed.y, 1, 2) ||
			!grid.isRegionFree(placed.x, placed.y + 1, 1, 1)
		) {
			continue;
		}

		placed.widthUnit = 2;
		placed.heightUnit = 2;
		grid.markOccupied(placed.x, placed.y, 2, 2);
	}

	return outputTiles;
}

function getLayoutFill(tiles: PlacedTile[]): { area: number; rows: number } {
	return tiles.reduce(
		(fill, tile) => ({
			area: fill.area + tile.widthUnit * tile.heightUnit,
			rows: Math.max(fill.rows, tile.y + tile.heightUnit),
		}),
		{ area: 0, rows: 0 },
	);
}

export function packAppend(
	existingTiles: PlacedTile[],
	incomingTiles: Tile[],
	columnCount: number,
	strategy: PackStrategy = "balanced",
): PlacedTile[] {
	let tiles = incomingTiles;
	let placed = packTiles(existingTiles, tiles, columnCount, strategy);
	let fill = getLayoutFill(placed);
	const safeColumnCount = Math.max(1, Math.min(columnCount, MAX_COLUMN_COUNT));
	if (safeColumnCount < 2 || fill.area === fill.rows * safeColumnCount) {
		return placed;
	}
	const promoted = new Set<string>();
	let reflowAttempts = 0;

	// Reflow a few squares near the tail to fill partial rows on narrow screens.
	// Bound the work for long feeds and only accept a better occupied fraction,
	// so complete rows stay compact.
	for (
		let index = tiles.length - 1;
		index >= 0 &&
		reflowAttempts < MAX_SQUARE_REFLOW_CANDIDATES &&
		fill.area < fill.rows * safeColumnCount;
		index -= 1
	) {
		const tile = tiles[index];
		if (tile.widthUnit !== 1 || tile.heightUnit !== 1) {
			continue;
		}
		const current = placed.find((item) => item.tile.id === tile.id);
		if (current?.widthUnit === 2 && current.heightUnit === 2) {
			continue;
		}

		reflowAttempts += 1;
		const candidateTiles = tiles.map((item, candidateIndex) =>
			candidateIndex === index
				? { ...item, widthUnit: 2 as const, heightUnit: 2 as const }
				: item,
		);
		const candidate = packTiles(
			existingTiles,
			candidateTiles,
			columnCount,
			strategy,
		);
		const candidateFill = getLayoutFill(candidate);
		if (candidateFill.area * fill.rows > fill.area * candidateFill.rows) {
			tiles = candidateTiles;
			placed = candidate;
			fill = candidateFill;
			promoted.add(tile.id);
		}
	}

	const originals = new Map(incomingTiles.map((tile) => [tile.id, tile]));
	return placed.map((item, index) => {
		const original = originals.get(item.tile.id);
		if (
			index < existingTiles.length ||
			!promoted.has(item.tile.id) ||
			!original
		) {
			return item;
		}
		return { ...item, tile: { ...original } };
	});
}

export function packAppendGeneric<
	TileData extends {
		widthUnit: TileWidthUnit;
		heightUnit: TileHeightUnit;
	},
>(
	existingTiles: PlacedGeneric<TileData>[],
	incomingTiles: TileData[],
	columnCount: number,
): PlacedGeneric<TileData>[] {
	const safeColumnCount = Math.max(1, Math.min(columnCount, MAX_COLUMN_COUNT));

	const grid = new OccupancyGrid(safeColumnCount);

	const outputTiles = [...existingTiles];

	for (const placedTile of existingTiles) {
		grid.markOccupied(
			placedTile.x,
			placedTile.y,
			placedTile.width,
			placedTile.height,
		);
	}

	for (const tile of incomingTiles) {
		const width =
			safeColumnCount === 1
				? 1
				: (Math.min(tile.widthUnit, safeColumnCount) as TileWidthUnit);

		const height = safeColumnCount === 1 ? 1 : tile.heightUnit;

		const { column, row } = grid.findFirstAvailablePosition(width, height);

		grid.markOccupied(column, row, width, height);

		outputTiles.push({
			x: column,
			y: row,
			width,
			height,
			tile,
		});
	}

	return outputTiles;
}

export function toPixels(
	placedTiles: readonly PlacedTile[],
	cellSize: number,
	gapSize: number,
	columnCount: number,
): PixelLayout {
	const gap = Math.max(0, gapSize);
	const pitch = Math.max(0, cellSize) + gap;
	const gridWidth = columnCount * pitch - gap;
	const ordered = placedTiles
		.map((item, index) => ({ ...item, index }))
		.sort((a, b) => a.y - b.y || a.x - b.x);
	const nodes = new Array<PixelNode>(ordered.length);
	let top = 0;

	function place(
		item: (typeof ordered)[number],
		left: number,
		y: number,
		width: number,
		height: number,
	) {
		nodes[item.index] = {
			key: item.tile.id,
			tile: item.tile,
			style: { position: "absolute", left, top: y, width, height },
		};
	}

	// A horizontal cut that crosses no tile separates independent parts of the
	// mosaic. A gap in one part should never change the shapes in a full one.
	let start = 0;
	while (start < ordered.length) {
		const firstRow = ordered[start].y;
		let bottom = firstRow;
		let area = 0;
		let end = start;
		do {
			const item = ordered[end++];
			bottom = Math.max(bottom, item.y + item.heightUnit);
			area += item.widthUnit * item.heightUnit;
		} while (end < ordered.length && ordered[end].y < bottom);

		const bandHeight = bottom - firstRow;
		if (area === bandHeight * columnCount) {
			for (const item of ordered.slice(start, end)) {
				place(
					item,
					item.x * pitch,
					top + (item.y - firstRow) * pitch,
					item.widthUnit * pitch - gap,
					item.heightUnit * pitch - gap,
				);
			}
			top += bandHeight * pitch;
		} else {
			// In a sparse band, share a row height and scale each tile by its
			// packed aspect ratio. Subtract the gutters before dividing the width.
			let rowStart = start;
			while (rowStart < end) {
				let rowEnd = rowStart;
				let preferredWidth = 0;
				let aspectSum = 0;
				do {
					const item = ordered[rowEnd++];
					preferredWidth += item.widthUnit;
					aspectSum += item.widthUnit / item.heightUnit;
				} while (rowEnd < end && preferredWidth < columnCount);

				const height = (gridWidth - (rowEnd - rowStart - 1) * gap) / aspectSum;
				let left = 0;
				for (const item of ordered.slice(rowStart, rowEnd)) {
					const width = height * (item.widthUnit / item.heightUnit);
					place(item, left, top, width, height);
					left += width + gap;
				}
				top += height + gap;
				rowStart = rowEnd;
			}
		}
		start = end;
	}

	return { nodes, containerHeight: nodes.length ? top - gap : 0 };
}
