import { IconArrowBoxLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowBoxLeft";
import { IconSettingsGear5 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSettingsGear5";
import { IconShieldCheck } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconShieldCheck";
import { IconUser } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUser";
import { Link, useNavigate } from "@tanstack/react-router";
import { type ReactNode, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
	Drawer,
	DrawerContent,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/ui/drawer";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { useIsMobile, useIsTablet } from "@/hooks/ui/use-mobile";
import { getLocaleParam, localizePath } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth";
import type { UserIdentity } from "@/types/user";
import { TRoles } from "@/types/user/roles";
import {
	AccountPreferenceControls,
	AccountPreferenceMenuItems,
} from "../account-preferences";
import UserAvatar from "./avatar";

type UserButtonContentProps = {
	nameAdornment?: ReactNode;
	user: UserIdentity;
	showInfo?: boolean;
	showAvatar?: boolean;
	showUsername?: boolean;
	description?: ReactNode;
	avatarSize?: "sm" | "md" | "default" | "lg" | "xl";
	status?: string;
	isOnline?: boolean;
	avatarBadgeClassName?: string;
};

function UserButtonContent({
	user,
	nameAdornment,
	showInfo = true,
	showAvatar = true,
	showUsername = true,
	description,
	avatarSize,
	status,
	isOnline,
	avatarBadgeClassName,
}: UserButtonContentProps) {
	const { t } = useTranslation();
	return (
		<>
			{showAvatar ? (
				<UserAvatar
					user={user}
					size={avatarSize}
					isOnline={isOnline}
					badgeClassName={avatarBadgeClassName}
				/>
			) : null}

			{showInfo ? (
				<div className="flex min-w-0 max-w-full flex-col items-start text-left">
					<span className="flex max-w-full items-center gap-1.5">
						<span
							className={cn(
								"min-w-0 truncate text-sm font-medium group-hover/author:underline",
								status === "active"
									? "text-accent-foreground"
									: "text-foreground",
							)}
						>
							{user.displayName || t("ui.unknown", "Unknown")}
						</span>
						{nameAdornment}
					</span>

					{description ? (
						<span
							className={cn(
								"mt-0.5 w-full truncate text-xs",
								status === "active"
									? "text-accent-foreground/80"
									: "text-muted-foreground",
							)}
						>
							{description}
						</span>
					) : status ? (
						<span
							className={cn(
								"mt-0.5 w-full truncate text-xs",
								isOnline && status === "Online"
									? "font-medium text-green-500"
									: "text-muted-foreground",
							)}
						>
							{status}
						</span>
					) : showUsername ? (
						<span
							className={cn(
								"mt-0.5 w-full truncate text-xs",
								status === "active"
									? "text-accent-foreground/80"
									: "text-muted-foreground",
							)}
						>
							@{user.username || t("ui.unknown", "Unknown")}
						</span>
					) : null}
				</div>
			) : null}
		</>
	);
}

export { UserButtonContent as UserIdentityContent };

type UserProps = {
	user?: UserIdentity | null;
	showInfo?: boolean;
	showAvatar?: boolean;
	showUsername?: boolean;
	description?: ReactNode;
	avatarSize?: "sm" | "md" | "default" | "lg" | "xl";
	isDropdown?: boolean;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	buttonClassName?: string;
	nonDropdownButtonClassName?: string;
	dropdownContentClassName?: string;
	drawerTitle?: string;
	mobileNavigation?: (close: () => void) => ReactNode;
	status?: string;
	isOnline?: boolean;
	avatarBadgeClassName?: string;
};

export default function User({
	user,
	showInfo = true,
	showAvatar = true,
	showUsername = true,
	description,
	avatarSize,
	isDropdown = false,
	open: openProp,
	onOpenChange,
	buttonClassName,
	nonDropdownButtonClassName,
	dropdownContentClassName,
	drawerTitle,
	mobileNavigation,
	status,
	isOnline,
	avatarBadgeClassName,
}: UserProps) {
	const { t } = useTranslation();
	const menuTitle = drawerTitle ?? t("ui.user_menu", "User Menu");
	const resolvedUser = user ?? {
		displayName: "Unknown",
		username: "unknown",
	};
	const { logout, user: currentUser } = useAuth();
	const navigate = useNavigate();
	const isMobile = useIsMobile();
	const isTablet = useIsTablet();
	const [internalOpen, setInternalOpen] = useState(false);
	const locale = getLocaleParam(document.documentElement.lang);
	const open = openProp ?? internalOpen;
	const setOpen = onOpenChange ?? setInternalOpen;
	const menuTrigger = useRef<HTMLButtonElement>(null);
	const [confirmLogout, setConfirmLogout] = useState(false);
	const [loggingOut, setLoggingOut] = useState(false);
	const requestLogout = () => {
		setOpen(false);
		setConfirmLogout(true);
	};

	const handleOpenSettings = () => {
		setOpen(false);

		if (isMobile) {
			void navigate({
				to: "/{-$locale}/settings/profile",
				params: { locale },
			});
			return;
		}

		void navigate({
			to: ".",
			search: (previous) => ({
				...previous,
				settings: "profile",
			}),
			mask: {
				to: "/{-$locale}/settings/profile",
				params: { locale },
				unmaskOnReload: true,
			},
		});
	};

	const triggerClassName = cn(
		"flex items-center gap-2 p-0 hover:text-foreground",
		showInfo
			? "h-auto justify-start rounded-xl"
			: "size-10 justify-center rounded-full",
		isDropdown ? "hover:bg-secondary/80" : "hover:bg-transparent",
		!isDropdown && nonDropdownButtonClassName,
		buttonClassName,
	);

	const triggerContent = (
		<UserButtonContent
			user={resolvedUser}
			showInfo={showInfo}
			showAvatar={showAvatar}
			showUsername={showUsername}
			description={description}
			avatarSize={avatarSize}
			status={status}
			isOnline={isOnline}
			avatarBadgeClassName={avatarBadgeClassName}
		/>
	);

	const menuItems = [
		{
			label: t("ui.profile", "Profile"),
			icon: <IconUser />,
			to: localizePath(`/user/${resolvedUser.username || ""}`, locale),
		},
	];
	if (currentUser?.roles?.includes(TRoles.Admin)) {
		menuItems.push({
			label: t("admin_keys.title"),
			icon: <IconShieldCheck aria-hidden="true" />,
			to: localizePath("/admin", locale),
		});
	}

	const menuItemsContent = (
		<nav
			aria-label={menuTitle}
			className="flex flex-col gap-1 px-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
		>
			{mobileNavigation?.(() => setOpen(false))}
			{menuItems.map((item) => (
				<Button
					key={item.label}
					variant="ghost"
					size="xl"
					className="w-full justify-start gap-3 rounded-xl px-3"
					asChild
				>
					<Link to={item.to} preload={false} onClick={() => setOpen(false)}>
						{item.icon}
						<span>{item.label}</span>
					</Link>
				</Button>
			))}
			<Button
				type="button"
				variant="ghost"
				size="xl"
				className="w-full justify-start gap-3 rounded-xl px-3"
				onClick={handleOpenSettings}
			>
				<IconSettingsGear5 aria-hidden="true" />
				<span>{t("ui.settings", "Settings")}</span>
			</Button>
			<Separator className="my-2" />
			<AccountPreferenceControls onLanguageChange={() => setOpen(false)} />
			<Separator className="my-2" />
			<Button
				type="button"
				variant="ghost"
				size="xl"
				className="w-full justify-start gap-3 rounded-xl px-3 text-destructive hover:bg-destructive/10 hover:text-destructive"
				aria-haspopup="dialog"
				onClick={requestLogout}
			>
				<IconArrowBoxLeft />
				<span>{t("ui.logout", "Logout")}</span>
			</Button>
		</nav>
	);

	if (!isDropdown) {
		return (
			<Button
				type="button"
				variant="ghost"
				aria-haspopup="true"
				className={triggerClassName}
			>
				{triggerContent}
			</Button>
		);
	}

	const logoutDialog = (
		<ConfirmDialog
			open={confirmLogout}
			restoreFocus={() => menuTrigger.current?.focus({ preventScroll: true })}
			onOpenChange={setConfirmLogout}
			title={t("community.logoutTitle")}
			description={t("community.logoutDetail")}
			confirmText={t("ui.logout", "Logout")}
			confirmIcon={<IconArrowBoxLeft aria-hidden="true" />}
			isPending={loggingOut}
			onConfirm={async () => {
				setLoggingOut(true);
				try {
					await logout();
					setConfirmLogout(false);
				} finally {
					setLoggingOut(false);
				}
			}}
		/>
	);

	if (!isTablet) {
		return (
			<>
				<DropdownMenu open={open} onOpenChange={setOpen}>
					<DropdownMenuTrigger asChild>
						<Button
							ref={menuTrigger}
							type="button"
							variant="ghost"
							className={triggerClassName}
						>
							{triggerContent}
						</Button>
					</DropdownMenuTrigger>

					<DropdownMenuContent
						className={cn("w-64", dropdownContentClassName)}
						align="end"
						sideOffset={12}
						collisionPadding={16}
					>
						<DropdownMenuLabel className="px-3 py-3 font-normal">
							<div className="flex min-w-0 items-center gap-3 [&>div]:min-w-0">
								<UserButtonContent user={resolvedUser} avatarSize="md" />
							</div>
						</DropdownMenuLabel>
						<DropdownMenuSeparator />
						<DropdownMenuGroup>
							{menuItems.map((item) => (
								<DropdownMenuItem key={item.label} asChild>
									<Link
										to={item.to}
										preload={false}
										className="w-full cursor-pointer"
										onClick={() => setOpen(false)}
									>
										{item.icon}
										{item.label}
									</Link>
								</DropdownMenuItem>
							))}
						</DropdownMenuGroup>

						<DropdownMenuItem onSelect={handleOpenSettings}>
							<IconSettingsGear5 aria-hidden="true" />
							{t("ui.settings", "Settings")}
						</DropdownMenuItem>

						<DropdownMenuSeparator />
						<AccountPreferenceMenuItems
							onLanguageChange={() => setOpen(false)}
						/>
						<DropdownMenuSeparator />

						<DropdownMenuItem
							variant="destructive"
							aria-haspopup="dialog"
							onSelect={requestLogout}
						>
							<IconArrowBoxLeft />
							{t("ui.logout", "Logout")}
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
				{logoutDialog}
			</>
		);
	}

	return (
		<>
			<Drawer open={open} onOpenChange={setOpen}>
				<DrawerTrigger asChild>
					<Button
						ref={menuTrigger}
						type="button"
						variant="ghost"
						className={triggerClassName}
					>
						{triggerContent}
					</Button>
				</DrawerTrigger>

				<DrawerContent
					className="max-h-[calc(100dvh-2rem)]! overflow-hidden bg-popover text-popover-foreground"
					aria-describedby={undefined}
				>
					<DrawerHeader className="px-6 pt-4 pb-3 text-left!">
						<DrawerTitle className="sr-only">{menuTitle}</DrawerTitle>
						<div className="flex min-w-0 items-center gap-3 [&>div]:min-w-0">
							<UserButtonContent user={resolvedUser} avatarSize="md" />
						</div>
					</DrawerHeader>
					<div className="min-h-0 overflow-y-auto overscroll-contain">
						{menuItemsContent}
					</div>
				</DrawerContent>
			</Drawer>
			{logoutDialog}
		</>
	);
}
