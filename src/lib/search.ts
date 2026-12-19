export function matchesSearchText(text: string, query: string) {
	return !query || text.includes(query);
}
