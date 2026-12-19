import { useState } from "react";

// Editable profile rows have no server IDs and can have duplicate values.
// Keep inputs mounted while typing, and move focus with the row on reorder.
export function useDraftRowKeys(limit: number) {
	const [keys, setKeys] = useState(() =>
		Array.from({ length: limit }, (_, i) => i),
	);
	return {
		keys,
		reorderKeys: (ordered: number[]) =>
			setKeys((current) => [...ordered, ...current.slice(ordered.length)]),
		removeKey: (index: number) =>
			setKeys((current) => [
				...current.slice(0, index),
				...current.slice(index + 1),
				current[index],
			]),
	};
}
