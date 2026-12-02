import { type RefObject, useId, useState } from "react";
import type { Control } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { IconEmail1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEmail1";
import { IconEyeOpen } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEyeOpen";
import { IconEyeSlash } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEyeSlash";
import { IconLock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLock";
import { AccountTypeSelector } from "@/components/layout/auth/account-type-select";
import {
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
import {
	getInviteKeyInputValue,
	INVITE_KEY_PREFIX,
	normalizeInviteKey,
} from "@/lib/invite-key";
import type { AccountType } from "@/types/auth/schema/accounts";
import type { RegisterData } from "@/types/auth/schema/register";

interface RegisterStepAccountProps {
	control: Control<RegisterData>;
	onAccountTypeChange: (accountType: AccountType) => void;
	emailRef: RefObject<HTMLInputElement | null>;
	showInviteKey: boolean;
}

export function RegisterStepAccount({
	control,
	onAccountTypeChange,
	emailRef,
	showInviteKey,
}: RegisterStepAccountProps) {
	const { t } = useTranslation();
	const fieldId = useId();
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);

	return (
		<div className="space-y-3">
			<FormField
				control={control}
				name="account_type"
				render={({ field }) => (
					<FormItem>
						<FormLabel>
							{t("auth.account_type.label", "Account Type")}
						</FormLabel>
						<FormControl>
							<AccountTypeSelector
								value={field.value}
								onChange={onAccountTypeChange}
							/>
						</FormControl>
						<FormMessage />
					</FormItem>
				)}
			/>

			<FormField
				control={control}
				name="email"
				render={({ field }) => (
					<FormItem>
						<FormLabel htmlFor={`${fieldId}-email`}>
							{t("auth.email.label", "Email")}
						</FormLabel>
						<FormControl>
							<InputGroup>
								<InputGroupAddon>
									<IconEmail1 />
								</InputGroupAddon>
								<InputGroupInput
									id={`${fieldId}-email`}
									type="email"
									autoComplete="email"
									placeholder={t("auth.email.placeholder", "Email address")}
									{...field}
									ref={(element) => {
										field.ref(element);
										emailRef.current = element;
									}}
								/>
							</InputGroup>
						</FormControl>
						<FormMessage />
					</FormItem>
				)}
			/>

			<div className="grid gap-3 sm:grid-cols-2">
				<FormField
					control={control}
					name="password"
					render={({ field }) => (
						<FormItem>
							<FormLabel htmlFor={`${fieldId}-password`}>
								{t("auth.password.label", "Password")}
							</FormLabel>
							<FormControl>
								<InputGroup>
									<InputGroupAddon>
										<IconLock />
									</InputGroupAddon>
									<InputGroupInput
										id={`${fieldId}-password`}
										type={showPassword ? "text" : "password"}
										autoComplete="new-password"
										placeholder={t("auth.password.placeholder", "Password")}
										{...field}
									/>
									<InputGroupAddon align="inline-end" className="pr-3">
										<InputGroupButton
											type="button"
											variant="ghost"
											size="icon-xs"
											aria-label={
												showPassword
													? t("auth.password.hide", "Hide password")
													: t("auth.password.show", "Show password")
											}
											onClick={() => setShowPassword((current) => !current)}
										>
											{showPassword ? (
												<IconEyeSlash className="text-muted-foreground" />
											) : (
												<IconEyeOpen className="text-muted-foreground" />
											)}
										</InputGroupButton>
									</InputGroupAddon>
								</InputGroup>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={control}
					name="confirm_password"
					render={({ field }) => (
						<FormItem>
							<FormLabel htmlFor={`${fieldId}-confirm`}>
								{t("auth.confirm_password.label", "Confirm password")}
							</FormLabel>
							<FormControl>
								<InputGroup>
									<InputGroupAddon>
										<IconLock />
									</InputGroupAddon>
									<InputGroupInput
										id={`${fieldId}-confirm`}
										type={showConfirmPassword ? "text" : "password"}
										autoComplete="new-password"
										placeholder={t(
											"auth.confirm_password.placeholder",
											"Repeat your password",
										)}
										{...field}
									/>
									<InputGroupAddon align="inline-end" className="pr-3">
										<InputGroupButton
											type="button"
											variant="ghost"
											size="icon-xs"
											aria-label={
												showConfirmPassword
													? t("auth.password.hide", "Hide password")
													: t("auth.password.show", "Show password")
											}
											onClick={() =>
												setShowConfirmPassword((current) => !current)
											}
										>
											{showConfirmPassword ? (
												<IconEyeSlash className="text-muted-foreground" />
											) : (
												<IconEyeOpen className="text-muted-foreground" />
											)}
										</InputGroupButton>
									</InputGroupAddon>
								</InputGroup>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
			</div>
			{showInviteKey && (
				<FormField
					control={control}
					name="invite_key"
					render={({ field }) => (
						<FormItem>
							<FormLabel htmlFor={`${fieldId}-invite`}>
								{t("auth.invite_key.label", "Invite key")}
							</FormLabel>
							<FormControl>
								<InputGroup>
									<InputGroupAddon>{INVITE_KEY_PREFIX}</InputGroupAddon>
									<InputGroupInput
										id={`${fieldId}-invite`}
										className="-ml-2"
										autoComplete="off"
										inputMode="text"
										placeholder="XXXX-XXXX-XXX"
										name={field.name}
										ref={field.ref}
										onBlur={field.onBlur}
										value={getInviteKeyInputValue(field.value)}
										onChange={(event) => {
											field.onChange(
												normalizeInviteKey(event.target.value) ?? "",
											);
										}}
									/>
								</InputGroup>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>
			)}
		</div>
	);
}
