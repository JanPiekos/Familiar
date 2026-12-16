import type { ManagedFilterValue } from "@/components/layout/filter-bar";
import { toast } from "sonner";

export function invitationUsedFilter(filter?: ManagedFilterValue) {
	if (typeof filter?.value === "boolean") return filter.value;
	const selected = Array.isArray(filter?.value) ? filter.value.map(String) : [];
	const negated =
		filter?.operator === "is not" || filter?.operator === "is none of";
	if (selected.includes("true") && selected.includes("false"))
		return negated ? null : undefined;
	if (selected.length !== 1 || !["true", "false"].includes(String(selected[0])))
		return undefined;
	const used = selected[0] === "true";
	return negated ? !used : used;
}

export async function copyInvitationKeys(
	codes: string[],
	copied: string,
	failed: string,
) {
	try {
		await navigator.clipboard.writeText(codes.join("\n"));
		toast.success(copied);
	} catch {
		toast.error(failed);
	}
}
