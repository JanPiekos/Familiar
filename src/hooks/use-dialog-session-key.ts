import { useState } from "react";

// Keep the same content through the closing animation. A new opening gets a
// fresh draft before its first render, even when the previous item is reopened.
export function useDialogSessionKey(open: boolean) {
	const [session, setSession] = useState({ open, id: 0 });
	if (open !== session.open) {
		setSession({ open, id: session.id + (open ? 1 : 0) });
	}
	return session.id;
}
