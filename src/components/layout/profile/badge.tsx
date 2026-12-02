import { memo, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useProfileBadges } from "@/hooks/user/use-profile-badges";
import type { TUserProfile } from "@/types/user";
import { BadgeNameMarks } from "./badge-showcase";
import { ProfileDetailsContent } from "./profile-details";

const ProfileBadge = memo(function ProfileBadge({
	user,
}: {
	user: TUserProfile;
}) {
	const { selected } = useProfileBadges(user);
	const [open, setOpen] = useState(false);
	if (!selected.length) return null;
	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<BadgeNameMarks ids={selected} onClick={() => setOpen(true)} />
			<ProfileDetailsContent user={user} />
		</Dialog>
	);
});
export { ProfileBadge };
