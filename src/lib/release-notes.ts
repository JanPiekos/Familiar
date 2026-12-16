import type { TRelease, TReleaseInput } from "@/types/release-notes";

const modules = import.meta.glob<TReleaseInput>("/src/release-notes/*.ts", {
	eager: true,
	import: "default",
});

export function compareVersions(a: string, b: string) {
	const left = a.split(".").map(Number);
	const right = b.split(".").map(Number);
	return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
}

export const releases: TRelease[] = Object.values(modules)
	.sort((a, b) => compareVersions(b.version, a.version))
	.map((release, index) => ({ ...release, highlight: index === 0 }));

export function releaseId(version: string) {
	return `release-${version.replaceAll(".", "-")}`;
}
