import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowLeft";
import { type ReactNode, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export function CreationPageLayout({
	title,
	description,
	onBack,
	isBusy,
	children,
	footer,
}: {
	title: string;
	description?: string;
	onBack: () => void;
	isBusy: boolean;
	children: ReactNode;
	footer: ReactNode;
}) {
	const { t } = useTranslation();
	const heading = useRef<HTMLHeadingElement>(null);
	useEffect(() => {
		window.scrollTo(0, 0);
		heading.current?.focus({ preventScroll: true });
	}, []);
	return (
		<div className="min-h-dvh bg-background text-foreground">
			<header className="sticky top-0 z-40 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
				<div className="mx-auto flex min-h-16 w-full max-w-3xl items-center gap-3 px-4 py-3">
					<Button
						type="button"
						variant="secondary"
						size="icon-xl"
						disabled={isBusy}
						onClick={onBack}
						aria-label={t("ui.back", "Back")}
					>
						<IconArrowLeft aria-hidden="true" />
					</Button>
					<div className="min-w-0">
						<h1
							ref={heading}
							tabIndex={-1}
							className="text-xl leading-tight font-semibold tracking-tight outline-none"
						>
							{title}
						</h1>
						{description && <p className="text-sm leading-5 text-muted-foreground">{description}</p>}
					</div>
				</div>
			</header>
			<main className="mx-auto w-full max-w-3xl [&_input]:text-base [&_textarea]:text-base pt-4 pb-[calc(5rem+max(1rem,env(safe-area-inset-bottom)))]">
				{children}
			</main>
			<footer data-slot="dialog-footer" className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur-xl">
				<div className="mx-auto w-full max-w-3xl [&_button]:flex-1">
					{footer}
				</div>
			</footer>
		</div>
	);
}
