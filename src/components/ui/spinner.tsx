import { IconLoadingCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLoadingCircle";
import { cn } from "src/lib/utils";
import { useTranslation } from "react-i18next";

function Spinner({ className, ...props }: React.ComponentProps<typeof IconLoadingCircle>) {
	const { t } = useTranslation();
	return (
		<IconLoadingCircle
			role="status"
			aria-hidden={false}
			aria-label={t("ui.loading", "Loading")}
			className={cn("size-4 animate-spin", className)}
			{...props}
		/>
	);
}

export { Spinner };
