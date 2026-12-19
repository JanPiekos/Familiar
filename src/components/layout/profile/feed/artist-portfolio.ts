import type { TUserProfile } from "@/types/user";
import { TRoles } from "@/types/user/roles";

export function hasArtistPortfolio(user: Pick<TUserProfile, "roles">) {
	return user.roles.includes(TRoles.Artist);
}
