import { IconEnter } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEnter";
import { useTranslation } from "react-i18next";

import { IconArrowRotateClockwise } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowRotateClockwise";
import { IconCheckCircle2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCheckCircle2";
import { IconEmail1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEmail1";
import { EmptyPage } from "@/components/layout/empty-page";
import { Button } from "@/components/ui/button";

interface RegisterStepVerifyEmailProps {
	email: string;
	isChecking: boolean;
	isVerified: boolean;
	onCheck: () => void;
	onSignIn: () => void;
	error?: string;
}

export function RegisterStepVerifyEmail({
	email,
	isChecking,
	isVerified,
	onCheck,
	onSignIn,
	error,
}: RegisterStepVerifyEmailProps) {
	const { t } = useTranslation();

	return (
		<EmptyPage
			icon={isVerified ? IconCheckCircle2 : IconEmail1}
			title={
				isVerified
					? t("auth.register.verify.verified_title", "Email confirmed")
					: t("auth.register.verify.title", "Please verify your email")
			}
			description={
				isVerified
					? t(
							"auth.register.verify.verified_description",
							"Your account is ready. You can safely close this page.",
						)
					: t(
							"auth.register.verify.description",
							"We sent a confirmation link to the email address below.",
						)
			}
			className="min-h-75 p-0"
			iconContainerClassName={isVerified ? "bg-success/12" : undefined}
			iconClassName={isVerified ? "text-success-foreground" : undefined}
			contentClassName="gap-3"
			aria-live="polite"
		>
			{!isVerified ? (
				<>
					<p className="break-all text-sm font-medium">{email}</p>

					<p className="text-center text-xs text-muted-foreground">
						{t(
							"auth.register.verify.waiting",
							"Open the email link, then return here. If it opened on another site or device, select Check again.",
						)}
					</p>

					<Button
						type="button"
						variant="outline"
						size="xl"
						aria-label={t("auth.register.verify.check_again")}
						onClick={onCheck}
						disabled={isChecking}
					>
						<IconArrowRotateClockwise
							className={isChecking ? "animate-spin" : undefined}
						/>
						{t("auth.register.verify.check_again", "Check again")}
					</Button>
					{error && (
						<p role="alert" className="text-sm text-destructive">
							{error}
						</p>
					)}
					<Button type="button" variant="link" onClick={onSignIn}>
						<IconEnter aria-hidden="true" />
						{t("auth.register.verify.sign_in")}
					</Button>
				</>
			) : null}
		</EmptyPage>
	);
}
