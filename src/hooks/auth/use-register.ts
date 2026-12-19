import { useMutation, useQueryClient } from "@tanstack/react-query";

import { registerAccount } from "@/api/auth/auth";
import type { AuthResponse, RegisterAccountInput } from "@/api/auth/auth-types";

export function useRegisterAccount() {
	const queryClient = useQueryClient();
	return useMutation<AuthResponse, Error, RegisterAccountInput>({
		mutationFn: registerAccount,
		onSuccess: () => {
			// A new registration may claim a username that was available during signup.
			void queryClient.invalidateQueries({ queryKey: ["username-check"] });
			void queryClient.invalidateQueries({
				queryKey: ["users"],
				refetchType: "none",
			});
		},
	});
}
