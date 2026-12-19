import {
	createContext,
	type ReactNode,
	use,
	useCallback,
	useEffect,
	useMemo,
	useState,
} from "react";
import { type AuthArtwork, DEFAULT_AUTH_ARTWORK } from "./artwork-config";
import { SolidLogo } from "@/components/icons/assets/logo/logo";
import { cn } from "@/lib/utils";

interface AuthArtworkContextValue {
	artwork: AuthArtwork;
	setArtwork: (artwork: AuthArtwork) => void;
	resetArtwork: () => void;
}

const AuthArtworkContext = createContext<AuthArtworkContextValue | undefined>(
	undefined,
);

export function AuthArtworkProvider({ children }: { children: ReactNode }) {
	const [artwork, setArtwork] = useState<AuthArtwork>(DEFAULT_AUTH_ARTWORK);
	const resetArtwork = useCallback(() => {
		setArtwork(DEFAULT_AUTH_ARTWORK);
	}, []);
	const value = useMemo(
		() => ({ artwork, setArtwork, resetArtwork }),
		[artwork, resetArtwork],
	);

	return (
		<AuthArtworkContext.Provider value={value}>
			{children}
		</AuthArtworkContext.Provider>
	);
}

export function useAuthArtwork() {
	const context = use(AuthArtworkContext);

	if (!context) {
		throw new Error("useAuthArtwork must be used within AuthArtworkProvider");
	}

	return context;
}

export function useSetAuthArtwork(artwork: AuthArtwork) {
	const { setArtwork, resetArtwork } = useAuthArtwork();

	useEffect(() => {
		setArtwork(artwork);
	}, [artwork, setArtwork]);

	useEffect(
		() => () => {
			resetArtwork();
		},
		[resetArtwork],
	);
}

export function AuthArtworkImage({
	artwork,
	className,
}: {
	artwork: AuthArtwork;
	className?: string;
}) {
	return (
		<div className={cn("relative flex items-center justify-center", className)}>
			{artwork.src ? (
				<img
					key={artwork.src}
					src={artwork.src}
					alt={artwork.alt ?? ""}
					className="absolute inset-0 size-full object-cover"
					style={{ objectPosition: artwork.objectPosition }}
				/>
			) : (
				<SolidLogo
					className="h-auto max-h-full w-2/5 max-w-48 text-foreground"
					aria-hidden="true"
				/>
			)}
		</div>
	);
}
