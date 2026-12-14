import { type Control, Controller } from "react-hook-form";
import { ProfileLinksEditor } from "@/components/layout/profile/profile-links-editor";
import type { RegisterData } from "@/types/auth/schema/register";

export function RegisterStepSocials({
	control,
}: {
	control: Control<RegisterData>;
}) {
	return (
		<Controller
			control={control}
			name="links"
			render={({ field, fieldState }) => (
				<ProfileLinksEditor
					scrollable
					links={field.value ?? []}
					onChange={field.onChange}
					invalid={fieldState.invalid}
				/>
			)}
		/>
	);
}
