import { useEffect, useState } from "react";

// One clock per feed so all relative timestamps advance together.
export function useMinuteClock() {
	const [now, setNow] = useState(() => new Date());
	useEffect(() => {
		const timer = setInterval(() => setNow(new Date()), 60_000);
		return () => clearInterval(timer);
	}, []);
	return now;
}
