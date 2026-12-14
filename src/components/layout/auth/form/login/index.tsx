import { IconKey1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconKey1";
import { IconEnter } from "@central-icons-react/round-filled-radius-3-stroke-2/IconEnter";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconEmail1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEmail1";
import { IconEyeOpen } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEyeOpen";
import { IconEyeSlash } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEyeSlash";
import { IconLock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLock";
import { Button } from "@/components/ui/button";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group";
import useFormValidation from "@/hooks/form/use-form-validation";
import { useAuth } from "@/providers/auth";
import { login } from "@/schemas/auth/login";
import type { LoginFormProps } from "@/types/auth/form/login";
import type { LoginData } from "@/types/auth/schema/login";

function LoginForm({ onSuccess, onForgot }: LoginFormProps) {
	const [showPassword, setShowPassword] = useState(false);
	const { login: authLogin, isPending } = useAuth();
	const { t } = useTranslation();
	const fieldId = useId();

	const form = useFormValidation({
		schema: login,
		initialData: {
			email: "",
			password: "",
		},
	});

	const { handleSubmit, control } = form;

	const onSubmit = async (data: LoginData) => {
		try {
			await authLogin(data);
			onSuccess();
		} catch {
			// handled in auth provider toast
		}
	};

	const passwordToggleLabel = showPassword
		? t("auth.password.hide", "Hide password")
		: t("auth.password.show", "Show password");

	return (
		<Form {...form.formContext}>
			<form
				onSubmit={handleSubmit(onSubmit)}
				className="flex min-h-75 w-full flex-1 flex-col gap-6"
				aria-label={t("auth.login.cta")}
			>
				<fieldset
					disabled={isPending}
					className="flex flex-1 flex-col gap-4 px-1"
				>
					<legend className="sr-only">{t("auth.login.title")}</legend>

					<FormField
						control={control}
						name="email"
						render={({ field, fieldState }) => {
							const invalid = fieldState.invalid;

							return (
								<FormItem data-invalid={invalid}>
									<FormLabel htmlFor={`${fieldId}-email`}>
										{t("auth.email.label")}
									</FormLabel>

									<FormControl>
										<InputGroup>
											<InputGroupAddon aria-hidden="true">
												<IconEmail1 />
											</InputGroupAddon>

											<InputGroupInput
												placeholder={t("auth.email.placeholder")}
												id={`${fieldId}-email`}
												type="email"
												inputMode="email"
												autoComplete="email"
												{...field}
												aria-invalid={fieldState.invalid}
											/>
										</InputGroup>
									</FormControl>

									<FormMessage />
								</FormItem>
							);
						}}
					/>

					<FormField
						control={control}
						name="password"
						render={({ field, fieldState }) => {
							const invalid = fieldState.invalid;

							return (
								<FormItem data-invalid={invalid}>
									<FormLabel htmlFor={`${fieldId}-password`}>
										{t("auth.password.label")}
									</FormLabel>

									<FormControl>
										<InputGroup>
											<InputGroupAddon aria-hidden="true">
												<IconLock />
											</InputGroupAddon>

											<InputGroupInput
												placeholder={t("auth.password.placeholder")}
												id={`${fieldId}-password`}
												type={showPassword ? "text" : "password"}
												autoComplete="current-password"
												{...field}
												aria-invalid={fieldState.invalid}
											/>

											<InputGroupAddon align="inline-end">
												<InputGroupButton
													type="button"
													variant="ghost"
													size="icon-xs"
													aria-label={passwordToggleLabel}
													aria-pressed={showPassword}
													onClick={() =>
														setShowPassword((previous) => !previous)
													}
												>
													{showPassword ? (
														<IconEyeSlash aria-hidden="true" />
													) : (
														<IconEyeOpen aria-hidden="true" />
													)}
												</InputGroupButton>
											</InputGroupAddon>
										</InputGroup>
									</FormControl>

									<FormMessage />
								</FormItem>
							);
						}}
					/>
				</fieldset>

				<footer className="mt-auto flex shrink-0 flex-col gap-2 px-1">
					<Button
						type="submit"
						disabled={isPending}
						className="w-full"
						size="2xl"
					>
						<IconEnter aria-hidden="true" />
						{t("auth.login.cta")}
					</Button>

					<Button
						type="button"
						onClick={() => onForgot?.()}
						variant="link"
						className="w-full justify-center"
					>
						<IconKey1 aria-hidden="true" />
						{t("auth.forgot.cta")}
					</Button>
				</footer>
			</form>
		</Form>
	);
}

export default LoginForm;
