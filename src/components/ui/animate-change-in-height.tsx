import { domMax, LazyMotion, m, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

function AnimateChangeInHeight({
	className,
	children,
	...props
}: React.ComponentPropsWithRef<typeof m.div>) {
	const reduceMotion = useReducedMotion();
	return (
		<LazyMotion features={domMax}>
			<m.div
				layout={reduceMotion ? false : "size"}
				transition={{ layout: { duration: 0.3 } }}
				{...props}
				className={cn(className, "overflow-hidden")}
			>
				<m.div layout={reduceMotion ? false : "position"}>{children}</m.div>
			</m.div>
		</LazyMotion>
	);
}

export { AnimateChangeInHeight };
