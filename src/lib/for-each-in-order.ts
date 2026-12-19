// Each operation depends on the previous one. Stop on failure so callers can
// retry from the failed item without repeating successful writes.
export async function forEachInOrder<T>(
	items: readonly T[],
	visit: (item: T, index: number) => Promise<void>,
) {
	if (!items.length) return;
	let pending = visit(items[0], 0);
	for (let index = 1; index < items.length; index++) {
		pending = pending.then(() => visit(items[index], index));
	}
	return pending;
}
