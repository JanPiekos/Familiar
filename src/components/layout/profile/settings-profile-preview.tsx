import { IconEyeOpen } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEyeOpen";
import { createContext, lazy, Suspense, useContext } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { displayPaymentMethods } from "@/lib/payment-methods";
import { profileLinksSchema } from "@/schemas/user/profile";
import type { TUserProfile } from "@/types/user";
import { ProfileCardDialog } from "./profile-card-dialog";
import type { ProfileEditorValues } from "./profile-editor";

const ProfileCardBody = lazy(() =>
	import("./profile-details").then(({ ProfileCardBody }) => ({
		default: ProfileCardBody,
	})),
);

export const ProfileThoughtDraftContext = createContext<string | undefined>(
	undefined,
);

type PreviewProps = {
	user: TUserProfile;
	values: ProfileEditorValues;
};

function DraftProfilePreview({ user, values }: PreviewProps) {
	const thoughtDraft = useContext(ProfileThoughtDraftContext);
	// Build only the public fields, and only while the dialog is mounted.
	// An empty draft must not bring back saved links, images or pronouns.
	const profile: TUserProfile = {
		userId: user.userId,
		isVerified: user.isVerified,
		isPremium: user.isPremium,
		createdAt: user.createdAt,
		dateOfBirth: user.dateOfBirth,
		roles: user.roles,
		displayName: values.display_name.trim(),
		username: values.username.trim(),
		avatarPath: values.avatar_url || null,
		coverPath: values.cover_url || null,
		accentColor: values.accent_color || null,
		bio: values.bio?.trim() || null,
		pronouns: values.pronouns?.trim() || null,
		timeZone: values.timeZone?.trim() || null,
		spokenLanguages: values.spokenLanguages ?? [],
		links: (values.links ?? []).flatMap((link) => {
			const parsed = profileLinksSchema.safeParse([link]);
			return parsed.success ? parsed.data : [];
		}),
		paymentLinks: displayPaymentMethods(values.paymentLinks ?? []),
	};
	return (
		<ProfileCardBody
			user={profile}
			selected={values.featured_badges ?? []}
			preview={{ thought: (thoughtDraft ?? user.thought?.text ?? "").trim() }}
		/>
	);
}

export function SettingsProfilePreview({ user, values }: PreviewProps) {
	const { t } = useTranslation();
	const title = t("settings.profile.preview");
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button
					type="button"
					variant="outline"
					size="responsive-xl"
					className="min-h-12"
				>
					<IconEyeOpen aria-hidden="true" />
					{title}
				</Button>
			</DialogTrigger>
			<ProfileCardDialog
				title={title}
				name={values.display_name || values.username}
			>
				<Suspense
					fallback={
						<p role="status" className="p-6">
							{t("ui.loading")}
						</p>
					}
				>
					<DraftProfilePreview user={user} values={values} />
				</Suspense>
			</ProfileCardDialog>
		</Dialog>
	);
}
