import { useQuery } from "@tanstack/react-query";
import { getChatSettings } from "@/api/chat/chat";
import { useAuth } from "@/providers/auth";
export function useChatSettings() {
	const { user } = useAuth();
	return useQuery({
		queryKey: ["chat", "settings", user?.userId],
		queryFn: getChatSettings,
		enabled: !!user,
		staleTime: 60000,
	});
}
