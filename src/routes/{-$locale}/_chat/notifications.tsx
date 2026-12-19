import { IconBell2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBell2";
import { IconEnter } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEnter";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChatListSkeleton } from "@/components/layout/chat/chat-skeletons";
import { NotificationPanel } from "@/components/layout/community-inbox";
import { EmptyPage } from "@/components/layout/empty-page";
import { Button } from "@/components/ui/button";
import { localizePath } from "@/lib/i18n";
import { useAuth } from "@/providers/auth";

export const Route = createFileRoute("/{-$locale}/_chat/notifications")({
	component: NotificationsPage,
});

function NotificationsPage() {
	const { user, isPending } = useAuth();
	const { t, i18n } = useTranslation();
	return (
		<div className="chat-surface mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col overflow-hidden bg-popover text-popover-foreground md:my-2 md:rounded-(--chat-radius) md:border lg:my-0">
			{isPending ? (
				<ChatListSkeleton />
			) : user ? (
				<NotificationPanel key={user.userId} viewer={user} />
			) : (
				<EmptyPage
					icon={IconBell2}
					title={t("community.inbox")}
					description={t("community.signInNotifications")}
					className="my-auto"
				>
					<Button asChild size="xl">
						<Link to={localizePath("/auth/login", i18n.language)}>
							<IconEnter aria-hidden="true" />
							{t("auth.login.cta")}
						</Link>
					</Button>
				</EmptyPage>
			)}
		</div>
	);
}
