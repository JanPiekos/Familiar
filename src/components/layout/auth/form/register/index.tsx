import { RegistrationError } from "@/lib/registration-error";
import { IconUserAdd } from "@central-icons-react/round-filled-radius-3-stroke-2/IconUserAdd";
import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowLeft";
import { IconArrowRight } from "@central-icons-react/round-filled-radius-3-stroke-2/IconArrowRight";
import {
	type FormEvent,
	type KeyboardEvent,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import type { FieldErrors, FieldPath } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import {
	Stepper,
	StepperIndicator,
	StepperItem,
	StepperNav,
	StepperTitle,
	StepperTrigger,
} from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import useFormValidation from "@/hooks/form/use-form-validation";
import { normalizeInviteKey } from "@/lib/invite-key";
import { checkRegistrationVerification } from "@/lib/registration-verification";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth";
import { register } from "@/schemas/auth/register";
import type {
	RegisterFormProps,
	RegisterStage,
} from "@/types/auth/form/register";
import type { AccountType } from "@/types/auth/schema/accounts";
import type { RegisterData } from "@/types/auth/schema/register";

import { RegisterStepAccount } from "./step/account";
import { RegisterStepProfile } from "./step/profile";
import { RegisterStepSocials } from "./step/socials";
import { RegisterStepVerifyEmail } from "./step/verify-email";

type FormStep = 0 | 1 | 2;

const LAST_FORM_STEP: FormStep = 2;
const REGISTER_STAGE_BY_STEP: Record<FormStep, RegisterStage> = {
	0: "account",
	1: "profile",
	2: "socials",
};

const STEP_FIELDS = {
	0: ["account_type", "email", "password", "confirm_password", "invite_key"],
	1: ["display_name", "username", "bio", "avatar", "cover"],
	2: ["links"],
} as const satisfies Record<FormStep, ReadonlyArray<keyof RegisterData>>;

function stepHasErrors(errors: FieldErrors<RegisterData>, step: FormStep) {
	return STEP_FIELDS[step].some((field) => Boolean(errors[field]));
}

function getStepForField(field: keyof RegisterData): FormStep {
	if (STEP_FIELDS[0].includes(field as (typeof STEP_FIELDS)[0][number])) {
		return 0;
	}

	if (STEP_FIELDS[1].includes(field as (typeof STEP_FIELDS)[1][number])) {
		return 1;
	}

	return 2;
}

function getFirstErrorStep(errors: FieldErrors<RegisterData>): FormStep {
	if (stepHasErrors(errors, 0)) return 0;
	if (stepHasErrors(errors, 1)) return 1;
	return 2;
}

function getFirstFocusableError(
	errors: FieldErrors<RegisterData>,
	step: FormStep,
): FieldPath<RegisterData> | undefined {
	for (const field of STEP_FIELDS[step]) {
		if (!errors[field]) continue;

		if (field !== "links" && field !== "avatar" && field !== "cover") {
			return field as FieldPath<RegisterData>;
		}

		if (field === "links") return undefined;
	}

	return undefined;
}

function RegisterForm({
	onSuccess,
	onStageChange,
	onModeChange,
}: RegisterFormProps) {
	const { t } = useTranslation();
	const [isAwaitingVerification, setIsAwaitingVerification] = useState(false);
	const [verificationError, setVerificationError] = useState("");
	const [registeredEmail, setRegisteredEmail] = useState("");
	const [responseEmailVerified, setResponseEmailVerified] = useState(false);

	const { isPending: isAuthPending, register: authRegister } = useAuth();

	const emailRef = useRef<HTMLInputElement | null>(null);

	const form = useFormValidation({
		schema: register,
		initialData: {
			email: "",
			password: "",
			confirm_password: "",
			account_type: "client" as AccountType,
			invite_key: "",
			display_name: "",
			username: "",
			bio: "",
			links: [],
			avatar: null,
			cover: null,
		},
	});

	const {
		isPending,
		handleSubmit,
		control,
		getValues,
		setValue,
		trigger,
		setError,
		setFocus,
		formState: { errors },
	} = form;

	const showInviteKey = true;

	const normalizedRegisteredEmail = registeredEmail.trim().toLowerCase();
	const registeredEmailVerified = useRegistrationVerified(
		normalizedRegisteredEmail,
		responseEmailVerified,
	);

	const handleAccountTypeChange = useCallback(
		(accountType: AccountType) => {
			setValue("account_type", accountType, {
				shouldDirty: true,
				shouldValidate: true,
			});
		},
		[setValue],
	);

	const {
		step,
		furthestFormStep,
		isChangingStep,
		changeStep,
		setFurthestFormStep,
		goNext,
		handleStepChange,
		goBack,
	} = useRegistrationSteps({ trigger, isPending, onStageChange });

	const onFinalSubmit = useCallback(
		async (data: RegisterData) => {
			try {
				const response = await authRegister({
					...data,
					invite_key: normalizeInviteKey(data.invite_key) ?? "",
				});

				setRegisteredEmail(data.email.trim().toLowerCase());
				setResponseEmailVerified(Boolean(response.user.email_confirmed_at));
				setVerificationError("");
				if (response.user.email_confirmed_at) {
					setValue("password", "");
					setValue("confirm_password", "");
				}
				setIsAwaitingVerification(true);
				onStageChange?.("verify");
			} catch (error) {
				if (error instanceof RegistrationError && error.field) {
					const errorField = error.field;

					setError(errorField, {
						type: "server",
						message: error.message,
					});

					const errorStep = getStepForField(errorField);
					changeStep(errorStep);
					setFurthestFormStep(LAST_FORM_STEP);

					if (
						errorField !== "links" &&
						errorField !== "avatar" &&
						errorField !== "cover"
					) {
						window.setTimeout(() => setFocus(errorField), 0);
					}
				}
			}
		},
		[
			authRegister,
			changeStep,
			onStageChange,
			setError,
			setFurthestFormStep,
			setFocus,
			setValue,
		],
	);

	const handleInvalidSubmit = useCallback(
		(submitErrors: FieldErrors<RegisterData>) => {
			const errorStep = getFirstErrorStep(submitErrors);
			const errorField = getFirstFocusableError(submitErrors, errorStep);

			changeStep(errorStep);
			setFurthestFormStep(LAST_FORM_STEP);
			toast.error(
				t(
					"auth.register.validation_error_title",
					"Check the highlighted fields",
				),
				{
					description: t(
						"auth.register.validation_error_description",
						"Some details need your attention before the account can be created.",
					),
				},
			);

			if (errorField) {
				window.setTimeout(() => setFocus(errorField), 0);
			}
		},
		[changeStep, setFocus, setFurthestFormStep, t],
	);

	const submitRegistration = useCallback(() => {
		if (step !== LAST_FORM_STEP || isPending || isChangingStep) {
			return;
		}

		void handleSubmit(onFinalSubmit, handleInvalidSubmit)();
	}, [
		handleInvalidSubmit,
		handleSubmit,
		isChangingStep,
		isPending,
		onFinalSubmit,
		step,
	]);

	const { checkVerification, isCheckingVerification } =
		useRegistrationVerification({
			normalizedRegisteredEmail,
			registeredEmailVerified,
			isAwaitingVerification,
			getValues,
			setValue,
			setVerificationError,
			setResponseEmailVerified,
		});

	const { handleKeyDown, blockNativeSubmit } = useRegistrationKeys({
		goNext,
		isChangingStep,
		isPending,
		step,
		submitRegistration,
	});

	if (isAwaitingVerification) {
		return (
			<div className="flex min-w-0 flex-1 flex-col gap-4 px-1 py-1">
				<RegisterStepVerifyEmail
					email={registeredEmail}
					isChecking={isAuthPending || isCheckingVerification}
					isVerified={registeredEmailVerified}
					onCheck={() => void checkVerification(true)}
					onSignIn={() => onModeChange("login")}
					error={verificationError}
				/>

				<Button
					type="button"
					onClick={onSuccess}
					className="mt-auto w-full"
					size="2xl"
				>
					<IconArrowRight aria-hidden="true" />
					{registeredEmailVerified
						? t("auth.register.verify.continue", "Continue")
						: t("auth.register.verify.close_for_now", "Close for now")}
				</Button>
			</div>
		);
	}

	return (
		<Form {...form.formContext}>
			<form
				onSubmit={blockNativeSubmit}
				onKeyDown={handleKeyDown}
				className="flex min-w-0 flex-1 flex-col gap-4"
				noValidate
			>
				<RegistrationProgress
					step={step}
					furthestFormStep={furthestFormStep}
					errors={errors}
					handleStepChange={handleStepChange}
				/>

				<div
					className={cn("min-w-0 flex-1 p-1", step === 2 && "flex flex-col")}
				>
					{step === 0 && (
						<RegisterStepAccount
							control={control}
							onAccountTypeChange={handleAccountTypeChange}
							emailRef={emailRef}
							showInviteKey={showInviteKey}
						/>
					)}

					{step === 1 && <RegisterStepProfile />}

					{step === 2 && <RegisterStepSocials control={control} />}
				</div>

				<div className="shrink-0 px-1">
					<div className="flex w-full items-center justify-between gap-2">
						{step > 0 && (
							<Button
								type="button"
								variant="ghost"
								onClick={goBack}
								disabled={isPending || isChangingStep}
								className="w-1/3"
								size="2xl"
							>
								<IconArrowLeft aria-hidden="true" />
								{t("auth.back", "Back")}
							</Button>
						)}

						{step === LAST_FORM_STEP ? (
							<Button
								key="register-submit"
								type="button"
								onClick={submitRegistration}
								disabled={isPending || isChangingStep}
								className="w-full flex-1"
								size="2xl"
							>
								<IconUserAdd aria-hidden="true" />
								{t("auth.register.submit", "Submit")}
							</Button>
						) : (
							<Button
								key="register-continue"
								type="button"
								onClick={() => void goNext()}
								disabled={isPending || isChangingStep}
								className="w-full flex-1"
								size="2xl"
							>
								<IconArrowRight aria-hidden="true" />
								{t("auth.continue", "Continue")}
							</Button>
						)}
					</div>
				</div>
			</form>
		</Form>
	);
}

export default RegisterForm;

function useRegistrationSteps({
	trigger,
	isPending,
	onStageChange,
}: {
	trigger: import("react-hook-form").UseFormTrigger<RegisterData>;
	isPending: boolean;
	onStageChange: RegisterFormProps["onStageChange"];
}) {
	const [step, setStep] = useState<FormStep>(0);
	const [furthestFormStep, setFurthestFormStep] = useState<FormStep>(0);
	const [isChangingStep, setIsChangingStep] = useState(false);
	const changeStep = useCallback(
		(next: FormStep) => {
			setStep(next);
			onStageChange?.(REGISTER_STAGE_BY_STEP[next]);
		},
		[onStageChange],
	);
	const validateStep = useCallback(
		async (currentStep: FormStep) => {
			switch (currentStep) {
				case 0:
					return trigger(
						[
							"account_type",
							"email",
							"password",
							"confirm_password",
							"invite_key",
						],
						{ shouldFocus: true },
					);

				case 1:
					return trigger(
						["display_name", "username", "bio", "avatar", "cover"],
						{ shouldFocus: true },
					);

				case 2:
					return trigger(["links"], {
						shouldFocus: true,
					});

				default:
					return true;
			}
		},
		[trigger],
	);

	const goNext = useCallback(async () => {
		if (isChangingStep || step >= LAST_FORM_STEP) {
			return;
		}

		setIsChangingStep(true);

		try {
			const valid = await validateStep(step);

			if (!valid) {
				return;
			}

			const nextStep = Math.min(step + 1, LAST_FORM_STEP) as FormStep;
			changeStep(nextStep);
			setFurthestFormStep(
				(furthest) => Math.max(furthest, nextStep) as FormStep,
			);
		} finally {
			setIsChangingStep(false);
		}
	}, [changeStep, isChangingStep, step, validateStep]);

	const handleStepChange = useCallback(
		async (nextStep: number) => {
			if (
				isChangingStep ||
				isPending ||
				nextStep < 0 ||
				nextStep > furthestFormStep ||
				nextStep === step
			) {
				return;
			}

			const targetStep = nextStep as FormStep;

			if (targetStep < step) {
				changeStep(targetStep);
				return;
			}

			setIsChangingStep(true);

			try {
				const valid = await validateStep(step as FormStep);

				if (valid) {
					changeStep(targetStep);
				}
			} finally {
				setIsChangingStep(false);
			}
		},
		[
			changeStep,
			furthestFormStep,
			isChangingStep,
			isPending,
			step,
			validateStep,
		],
	);

	const goBack = useCallback(() => {
		if (isChangingStep || isPending) {
			return;
		}

		changeStep(Math.max(step - 1, 0) as FormStep);
	}, [changeStep, isChangingStep, isPending, step]);
	return {
		step,
		furthestFormStep,
		isChangingStep,
		changeStep,
		setFurthestFormStep,
		goNext,
		handleStepChange,
		goBack,
	};
}

function useRegistrationKeys({
	goNext,
	isChangingStep,
	isPending,
	step,
	submitRegistration,
}: Pick<
	ReturnType<typeof useRegistrationSteps>,
	"goNext" | "isChangingStep" | "step"
> & {
	isPending: boolean;
	submitRegistration: () => void;
}) {
	const blockNativeSubmit = useCallback((event: FormEvent<HTMLFormElement>) => {
		/*
		 * Native form submission is always disabled.
		 * Registration is started only by submitRegistration().
		 */
		event.preventDefault();
		event.stopPropagation();
	}, []);

	const handleKeyDown = useCallback(
		(event: KeyboardEvent<HTMLFormElement>) => {
			if (event.key !== "Enter") {
				return;
			}

			const target = event.target as HTMLElement;

			// Preserve native activation for controls and new lines inside bio.
			if (
				target.tagName === "TEXTAREA" ||
				target.closest("button, a, [role='combobox']")
			) {
				return;
			}

			event.preventDefault();
			event.stopPropagation();

			if (isChangingStep || isPending) {
				return;
			}

			if (step === LAST_FORM_STEP) {
				submitRegistration();
				return;
			}

			void goNext();
		},
		[goNext, isChangingStep, isPending, step, submitRegistration],
	);
	return { handleKeyDown, blockNativeSubmit };
}

function RegistrationProgress({
	step,
	furthestFormStep,
	errors,
	handleStepChange,
}: Pick<
	ReturnType<typeof useRegistrationSteps>,
	"step" | "furthestFormStep" | "handleStepChange"
> & {
	errors: FieldErrors<RegisterData>;
}) {
	const { t } = useTranslation();
	const steps = [
		{
			title: t("auth.register.steps.account", "Account"),
		},
		{
			title: t("auth.register.steps.profile", "Profile"),
		},
		{
			title: t("auth.register.steps.socials", "Socials"),
		},
	] as const;
	return (
		<Stepper
			value={step}
			onValueChange={(nextStep) => void handleStepChange(nextStep)}
			className="w-full shrink-0 px-1"
		>
			<StepperNav className="grid w-full grid-cols-3 gap-3">
				{steps.map((item, stepIndex) => {
					const formStep = stepIndex as FormStep;
					const hasError = stepHasErrors(errors, formStep);
					const isDisabled = formStep > furthestFormStep;

					return (
						<StepperItem
							key={item.title}
							step={stepIndex}
							completed={step > stepIndex}
							disabled={isDisabled}
							data-error={hasError || undefined}
							className="min-w-0"
						>
							<StepperTrigger
								type="button"
								aria-label={item.title}
								className="flex w-full flex-col items-center justify-start gap-2 text-center"
							>
								<StepperIndicator
									className={cn(
										"h-1 w-full rounded-full bg-border data-[state=active]:bg-primary data-[state=completed]:bg-primary",
										hasError &&
											"bg-destructive data-[state=active]:bg-destructive data-[state=completed]:bg-destructive",
									)}
								/>

								<StepperTitle
									className={cn(
										"block w-full text-center text-xs leading-tight text-muted-foreground data-[state=active]:text-primary data-[state=completed]:text-primary md:text-sm",
										hasError &&
											"text-destructive data-[state=active]:text-destructive data-[state=completed]:text-destructive",
									)}
								>
									{item.title}
								</StepperTitle>
							</StepperTrigger>
						</StepperItem>
					);
				})}
			</StepperNav>
		</Stepper>
	);
}

function useRegistrationVerified(
	normalizedRegisteredEmail: string,
	responseEmailVerified: boolean,
) {
	const { authEmail, isEmailVerified } = useAuth();
	return (
		responseEmailVerified ||
		Boolean(
			normalizedRegisteredEmail &&
				authEmail === normalizedRegisteredEmail &&
				isEmailVerified,
		)
	);
}

function useVerificationPolling(
	enabled: boolean,
	checkVerification: () => Promise<void>,
) {
	useEffect(() => {
		if (!enabled) return;

		const checkWhenVisible = () => {
			if (document.visibilityState === "visible") {
				void checkVerification();
			}
		};

		const checkSession = () => void checkVerification();
		const intervalId = window.setInterval(checkSession, 5_000);
		window.addEventListener("focus", checkSession);
		window.addEventListener("storage", checkSession);
		document.addEventListener("visibilitychange", checkWhenVisible);

		return () => {
			window.clearInterval(intervalId);
			window.removeEventListener("focus", checkSession);
			window.removeEventListener("storage", checkSession);
			document.removeEventListener("visibilitychange", checkWhenVisible);
		};
	}, [enabled, checkVerification]);
}

function useRegistrationVerification({
	normalizedRegisteredEmail,
	registeredEmailVerified,
	isAwaitingVerification,
	getValues,
	setValue,
	setVerificationError,
	setResponseEmailVerified,
}: {
	normalizedRegisteredEmail: string;
	registeredEmailVerified: boolean;
	isAwaitingVerification: boolean;
	getValues: import("react-hook-form").UseFormGetValues<RegisterData>;
	setValue: import("react-hook-form").UseFormSetValue<RegisterData>;
	setVerificationError: (message: string) => void;
	setResponseEmailVerified: (value: boolean) => void;
}) {
	const { t } = useTranslation();
	const [isCheckingVerification, setIsCheckingVerification] = useState(false);
	const verificationPending = useRef(false);
	const checkVerification = useCallback(
		async (completeSignIn = false) => {
			if (
				!normalizedRegisteredEmail ||
				registeredEmailVerified ||
				verificationPending.current
			)
				return;
			verificationPending.current = true;
			setIsCheckingVerification(true);
			if (completeSignIn) setVerificationError("");
			try {
				const status = await checkRegistrationVerification({
					email: normalizedRegisteredEmail,
					password: completeSignIn ? getValues("password") : undefined,
				});
				if (status === "verified" || status === "sign_in_required") {
					setValue("password", "");
					setValue("confirm_password", "");
				}
				if (status === "verified") {
					setResponseEmailVerified(true);
					setVerificationError("");
				} else if (status === "sign_in_required" && completeSignIn) {
					setVerificationError(t("auth.register.verify.sign_in_required"));
				}
			} catch (error) {
				if (completeSignIn)
					setVerificationError(
						t(
							(error as { status?: number })?.status === 429
								? "auth.errors.rate_limit"
								: "auth.register.verify.check_failed",
						),
					);
			} finally {
				verificationPending.current = false;
				setIsCheckingVerification(false);
			}
		},
		[
			getValues,
			normalizedRegisteredEmail,
			registeredEmailVerified,
			setValue,
			setResponseEmailVerified,
			setVerificationError,
			t,
		],
	);

	useVerificationPolling(
		isAwaitingVerification && !registeredEmailVerified,
		checkVerification,
	);
	return { checkVerification, isCheckingVerification };
}
