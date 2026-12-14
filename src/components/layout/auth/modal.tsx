import { Link } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { SolidLogo } from "@/components/icons/assets/logo/logo";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconUser } from "@central-icons-react/round-filled-radius-3-stroke-2/IconUser";
import {
	AuthArtworkImage,
	DEFAULT_AUTH_ARTWORK,
	REGISTER_ARTWORK_BY_STAGE,
} from "@/components/layout/auth/artwork";
import { AnimateChangeInHeight } from "@/components/ui/animate-change-in-height";
import { Button, buttonVariants } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/ui/drawer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsMobile } from "@/hooks/ui/use-mobile";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth";
import type { RegisterStage } from "@/types/auth/form/register";
import type {
	AuthContentProps,
	AuthModalProps,
	AuthTab,
} from "@/types/auth/modal";
import ForgotForm from "./form/forgot";
import LoginForm from "./form/login";
import RegisterForm from "./form/register";

function AuthModal({ defaultTab = "login" }: AuthModalProps) {
	const { t } = useTranslation();
	const [open, setOpen] = React.useState(false);
	const [selectedTab, setSelectedTab] = React.useState<AuthTab | null>(null);
	const [forgotOpen, setForgotOpen] = React.useState(false);
	const [registerStage, setRegisterStage] =
		React.useState<RegisterStage>("account");
	const isMobile = useIsMobile();
	const { user } = useAuth();

	const tab = selectedTab ?? defaultTab;
	const triggerLabel = t(
		tab === "register" ? "auth.register.cta" : "auth.login.cta",
	);

	const setTab = React.useCallback((nextTab: AuthTab) => {
		setSelectedTab(nextTab);
	}, []);

	React.useEffect(() => {
		// Keep the registration confirmation screen visible after Supabase signs in.
		if (user && open && tab !== "register") setOpen(false);
	}, [user, open, tab]);

	React.useEffect(() => {
		if (!open) setRegisterStage("account");
	}, [open]);

	if (isMobile) {
		return (
			<>
				<Drawer open={open} onOpenChange={setOpen}>
					<DrawerTrigger asChild>
						<Button><IconUser aria-hidden="true" /> {triggerLabel}</Button>
					</DrawerTrigger>
					<DrawerContent className="max-h-[85vh]">
						<DrawerHeader className="text-center">
							<DrawerTitle className="sr-only">
								{t(
									tab === "register"
										? "auth.register.title"
										: "auth.login.title",
								)}
							</DrawerTitle>
							<DrawerClose asChild className="absolute top-2 right-2">
								<Button
									variant="ghost"
									size="icon"
									aria-label={t("ui.close", "Close")}
								>
									<IconCrossMedium />
								</Button>
							</DrawerClose>
						</DrawerHeader>
						<div className="auth-form min-h-0 overflow-y-auto px-4 pb-4">
							<AuthContent
								tab={tab}
								setTab={setTab}
								setOpen={setOpen}
								setForgotOpen={(value) => {
									setForgotOpen(value);
									if (value) setOpen(false);
								}}
								registerStage={registerStage}
								setRegisterStage={setRegisterStage}
							/>
						</div>
					</DrawerContent>
				</Drawer>

				<Drawer open={forgotOpen} onOpenChange={setForgotOpen}>
					<DrawerContent className="max-h-[85vh]">
						<DrawerHeader className="text-center">
							<DrawerTitle>
								{t("ui.reset_your_password", "Reset your password")}
							</DrawerTitle>
						</DrawerHeader>
						<div className="auth-form min-h-0 overflow-y-auto px-4 pb-4">
							<ForgotForm
								onModeChange={() => {
									setForgotOpen(false);
									setTab("login");
									setOpen(true);
								}}
							/>
						</div>
					</DrawerContent>
				</Drawer>
			</>
		);
	}

	return (
		<Dialog
			open={open}
			onOpenChange={(value) => {
				setOpen(value);
				if (!value) setForgotOpen(false);
			}}
		>
			<DialogTrigger asChild>
				<Button>
					<IconUser aria-hidden="true" />
					{triggerLabel}
				</Button>
			</DialogTrigger>
			<DialogContent
				className="gap-0 p-0 md:max-w-4xl"
				showCloseButton={forgotOpen}
				aria-describedby={undefined}
			>
				{!forgotOpen && (
					<DialogTitle className="sr-only">
						{t(tab === "register" ? "auth.register.title" : "auth.login.title")}
					</DialogTitle>
				)}
				{forgotOpen ? (
					<div className="auth-form mx-auto w-full max-w-md p-6">
						<DialogTitle className="mb-6 text-2xl">
							{t("auth.forgot.title")}
						</DialogTitle>
						<ForgotForm
							onModeChange={() => {
								setForgotOpen(false);
								setTab("login");
							}}
						/>
					</div>
				) : (
					<AuthContent
						tab={tab}
						setTab={setTab}
						setOpen={setOpen}
						setForgotOpen={setForgotOpen}
						registerStage={registerStage}
						setRegisterStage={setRegisterStage}
					/>
				)}
			</DialogContent>
		</Dialog>
	);
}

function AuthContent({
	tab,
	setTab,
	setOpen,
	setForgotOpen,
	registerStage,
	setRegisterStage,
}: AuthContentProps) {
	const { t } = useTranslation();
	const artwork =
		tab === "register"
			? REGISTER_ARTWORK_BY_STAGE[registerStage]
			: DEFAULT_AUTH_ARTWORK;

	return (
		<div className="grid min-h-[420px] min-w-0 md:grid-cols-[320px_minmax(0,1fr)]">
			<aside className="relative hidden h-full flex-col gap-4 bg-muted/40 p-6 md:flex">
				<AuthArtworkImage
					artwork={artwork}
					className="absolute inset-0 h-full w-full"
				/>
				<div className="z-10 flex flex-col gap-2 text-foreground">
					<div className="space-y-1">
						<h3 className="flex items-center gap-2 font-semibold text-sm">
							<SolidLogo size={28} aria-hidden="true" />
							Familiar
						</h3>
						<p className="text-xs opacity-80">
							{t(
								"ui.sign_in_to_share_your_work_and_follow_creators",
								"Sign in to share your work and follow creators.",
							)}
						</p>
					</div>
				</div>
			</aside>

			<section className="auth-form max-h-[80vh] min-w-0 overflow-x-hidden overflow-y-auto p-4">
				<div className="mb-3 flex justify-end">
					<DialogClose asChild>
						<Button
							variant="ghost"
							size="icon"
							aria-label={t("ui.close", "Close")}
						>
							<IconCrossMedium />
						</Button>
					</DialogClose>
				</div>

				<TabContent
					tab={tab}
					setTab={setTab}
					setOpen={setOpen}
					setForgotOpen={setForgotOpen}
					setRegisterStage={setRegisterStage}
				/>

				<AuthFooter />
			</section>
		</div>
	);
}

function TabContent({
	tab,
	setTab,
	setOpen,
	setForgotOpen,
	setRegisterStage,
}: {
	tab: AuthTab;
	setTab: (tab: AuthTab) => void;
	setOpen: (open: boolean) => void;
	setForgotOpen: (forgotOpen: boolean) => void;
	setRegisterStage: (stage: RegisterStage) => void;
}) {
	const { t } = useTranslation();
	return (
		<AnimateChangeInHeight>
			<Tabs
				value={tab}
				onValueChange={(value) => setTab(value as AuthTab)}
				className="w-full"
			>
				<TabsList
					className={cn(
						"grid h-auto w-full grid-cols-2 rounded-lg bg-muted p-1",
						"[&>button]:rounded-md [&>button]:py-2 [&>button]:text-muted-foreground [&>button]:text-sm [&>button]:transition-all [&>button]:data-[state=active]:bg-primary [&>button]:data-[state=active]:text-primary-foreground [&>button]:data-[state=active]:shadow-sm",
					)}
				>
					<TabsTrigger value="login">{t("ui.sign_in", "Sign In")}</TabsTrigger>
					<TabsTrigger value="register">
						{t("ui.sign_up", "Sign Up")}
					</TabsTrigger>
				</TabsList>

				<TabsContent value="login">
					<LoginForm
						onModeChange={() => setTab("register")}
						onSuccess={() => setOpen(false)}
						onForgot={() => setForgotOpen(true)}
					/>
				</TabsContent>

				<TabsContent value="register">
					<RegisterForm
						onModeChange={() => setTab("login")}
						onSuccess={() => setOpen(false)}
						onStageChange={setRegisterStage}
					/>
				</TabsContent>
			</Tabs>
		</AnimateChangeInHeight>
	);
}

function AuthFooter() {
	const { t } = useTranslation();

	return (
		<p className="mt-3 text-sm text-muted-foreground">
			{t("auth.terms_agree.label")}{" "}
			<Link
				to="/"
				target="_blank"
				className={buttonVariants({ variant: "link" })}
			>
				{t("auth.terms_agree.terms")}
			</Link>{" "}
			{t("auth.terms_agree.and")}{" "}
			<Link
				to="/"
				target="_blank"
				className={buttonVariants({ variant: "link" })}
			>
				{t("auth.terms_agree.privacy")}
			</Link>
			.
		</p>
	);
}

export default AuthModal;
