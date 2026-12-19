import { useEffect, useEffectEvent } from "react";

export function useUnmount(func: () => void) {
	const onUnmount = useEffectEvent(func);
	useEffect(() => () => onUnmount(), []);
}
