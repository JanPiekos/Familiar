import { Controller, type Control } from "react-hook-form";
import type { RegisterData } from "@/types/auth/schema/register";
import { ProfileLinksEditor } from "@/components/layout/profile/profile-links-editor";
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
					links={field.value ?? []}
					onChange={field.onChange}
					invalid={fieldState.invalid}
				/>
			)}
		/>
	);
}
