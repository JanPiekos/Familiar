import type { Parents, PhrasingContent, Root } from "mdast";
import { localizePath } from "@/lib/i18n";

export function ageOnDate(dateOfBirth?: string | null, today = new Date()) {
	if (!dateOfBirth || !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) return null;
	const birth = new Date(dateOfBirth + "T00:00:00Z");
	if (
		!Number.isFinite(birth.getTime()) ||
		birth.toISOString().slice(0, 10) !== dateOfBirth ||
		birth > today
	)
		return null;
	const birthdayPending =
		today.toISOString().slice(5, 10) < dateOfBirth.slice(5);
	return (
		today.getUTCFullYear() - birth.getUTCFullYear() - Number(birthdayPending)
	);
}

export function remarkProfileBio({
	locale,
	age,
}: {
	locale: string;
	age: number | null;
}) {
	function visit(parent: Parents) {
		if (parent.type === "link" || parent.type === "linkReference") return;
		for (let index = parent.children.length - 1; index >= 0; index--) {
			const child = parent.children[index];
			if ("children" in child) visit(child);
			if (child.type !== "text") continue;
			const parts: PhrasingContent[] = [];
			let end = 0;
			for (const match of child.value.matchAll(
				/(?<![\p{L}\p{N}_@/])@([a-zA-Z0-9_]{1,32})(?![\p{L}\p{N}_])|\{age\}/gu,
			)) {
				if (match.index > end)
					parts.push({
						type: "text",
						value: child.value.slice(end, match.index),
					});
				parts.push(
					match[1]
						? {
								type: "link",
								data: { hProperties: { "data-profile-mention": match[1] } },
								url: localizePath(`/user/${match[1]}/portfolio`, locale),
								children: [{ type: "text", value: match[0] }],
							}
						: { type: "text", value: age === null ? "—" : String(age) },
				);
				end = match.index + match[0].length;
			}
			if (!parts.length) continue;
			if (end < child.value.length)
				parts.push({ type: "text", value: child.value.slice(end) });
			parent.children.splice(index, 1, ...parts);
		}
	}
	return (tree: Root) => visit(tree);
}
