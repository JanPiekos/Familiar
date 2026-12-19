import type * as React from "react";
import {
	Children,
	cloneElement,
	createContext,
	type CSSProperties,
	isValidElement,
	type ReactElement,
	type ReactNode,
	useCallback,
	use,
	useMemo,
	useRef,
	useState,
} from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import {
	defaultDropAnimationSideEffects,
	DndContext,
	type DndContextProps,
	type DragEndEvent,
	type DragMoveEvent,
	DragOverlay,
	type DragStartEvent,
	type DropAnimation,
	KeyboardSensor,
	type KeyboardSensorOptions,
	MeasuringStrategy,
	type Modifiers,
	MouseSensor,
	TouchSensor,
	type TouchSensorOptions,
	type UniqueIdentifier,
	useSensor,
	useSensors,
	type DraggableSyntheticListeners,
} from "@dnd-kit/core";
import {
	arrayMove,
	defaultAnimateLayoutChanges,
	horizontalListSortingStrategy,
	rectSortingStrategy,
	SortableContext,
	sortableKeyboardCoordinates,
	useSortable,
	verticalListSortingStrategy,
	type AnimateLayoutChanges,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

const SortableItemContext = createContext<{
	listeners: DraggableSyntheticListeners | undefined;
	activator?: Pick<ReturnType<typeof useSortable>, "attributes" | "setActivatorNodeRef">;
	isDragging?: boolean;
	disabled?: boolean;
}>({
	listeners: undefined,
	isDragging: false,
	disabled: false,
});

const IsOverlayContext = createContext(false);

const SortableInternalContext = createContext<{
	activeId: UniqueIdentifier | null;
	modifiers?: Modifiers;
}>({
	activeId: null,
	modifiers: undefined,
});

const animateLayoutChanges: AnimateLayoutChanges = (args) =>
	defaultAnimateLayoutChanges({ ...args, wasDragging: true });

const dropAnimationConfig: DropAnimation = {
	sideEffects: defaultDropAnimationSideEffects({
		styles: {
			active: {
				opacity: "0.4",
			},
		},
	}),
};

export interface SortableRootProps<T>
	extends Omit<
		useRender.ComponentProps<"div">,
		"onDragStart" | "onDragEnd" | "children"
	> {
	value: T[];
	onValueChange: (value: T[]) => void;
	getItemValue: (item: T) => string;
	children: ReactNode;
	onMove?: (event: {
		event: DragEndEvent;
		activeIndex: number;
		overIndex: number;
	}) => void;
	strategy?: "horizontal" | "vertical" | "grid";
	tiltOnDrag?: boolean;
	/** Pass false to move the original item in place, preserving its layout and controls. */
	renderOverlay?: false | ((item: T) => ReactNode);
	keyboardCodes?: KeyboardSensorOptions["keyboardCodes"];
	touchActivationConstraint?: TouchSensorOptions["activationConstraint"];
	autoScroll?: DndContextProps["autoScroll"];
	onDragStart?: (event: DragStartEvent) => void;
	onDragEnd?: (event: DragEndEvent) => void;
	modifiers?: Modifiers;
}

function Sortable<T>({
	value,
	onValueChange,
	getItemValue,
	className,
	render,
	onMove,
	strategy = "vertical",
	tiltOnDrag = false,
	renderOverlay,
	keyboardCodes,
	touchActivationConstraint,
	autoScroll,
	onDragStart,
	onDragEnd,
	modifiers,
	children,
	...props
}: SortableRootProps<T>) {
	const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
	const lastDragX = useRef(0);
	const [dragTilt, setDragTilt] = useState(0);

	const sensors = useSensors(
		useSensor(MouseSensor, {
			activationConstraint: {
				distance: 10,
			},
		}),
		useSensor(TouchSensor, {
			activationConstraint: touchActivationConstraint ?? {
				delay: 250,
				tolerance: 5,
			},
		}),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
			keyboardCodes,
		}),
	);

	const handleDragStart = useCallback(
		(event: DragStartEvent) => {
			lastDragX.current = 0;
			setDragTilt(0);
			setActiveId(event.active.id);
			onDragStart?.(event);
		},
		[onDragStart],
	);

	const handleDragMove = (event: DragMoveEvent) => {
		const movement = event.delta.x - lastDragX.current;
		lastDragX.current = event.delta.x;
		setDragTilt(Math.max(-7, Math.min(7, movement * 0.6)));
	};

	const handleDragEnd = useCallback(
		(event: DragEndEvent) => {
			const { active, over } = event;

			setActiveId(null);
			onDragEnd?.(event);

			if (!over) return;

			const activeIndex = value.findIndex(
				(item: T) => getItemValue(item) === active.id,
			);
			const overIndex = value.findIndex(
				(item: T) => getItemValue(item) === over.id,
			);

			if (activeIndex >= 0 && overIndex >= 0 && activeIndex !== overIndex) {
				if (onMove) {
					onMove({ event, activeIndex, overIndex });
				} else {
					const newValue = arrayMove(value, activeIndex, overIndex);
					onValueChange(newValue);
				}
			}
		},
		[value, getItemValue, onValueChange, onMove, onDragEnd],
	);

	const handleDragCancel = useCallback(() => {
		setActiveId(null);
	}, []);

	const strategyHandler = useMemo(() => {
		switch (strategy) {
			case "horizontal":
				return horizontalListSortingStrategy;
			case "grid":
				return rectSortingStrategy;
			case "vertical":
			default:
				return verticalListSortingStrategy;
		}
	}, [strategy]);

	const itemIds = useMemo(() => value.map(getItemValue), [value, getItemValue]);

	const contextValue = useMemo(
		() => ({ activeId, modifiers }),
		[activeId, modifiers],
	);

	const defaultProps = {
		"data-slot": "sortable",
		"data-dragging": activeId !== null,
		className: cn(activeId !== null && "cursor-grabbing!", className),
		children,
	};

	const overlayContent = useMemo(() => {
		if (activeId === null || renderOverlay === false) return null;
		if (renderOverlay) {
			const item = value.find((entry) => getItemValue(entry) === activeId);
			return item === undefined ? null : renderOverlay(item);
		}

		let result: ReactNode = null;

		Children.forEach(children, (child) => {
			if (isValidElement(child) && (child.props as any).value === activeId) {
				result = cloneElement(child as ReactElement<any>, {
					...(child.props as any),
					className: cn((child.props as any).className, "z-50"),
				});
			}
		});

		return result;
	}, [activeId, children, getItemValue, renderOverlay, value]);

	return (
		<SortableInternalContext.Provider value={contextValue}>
			<DndContext
				sensors={sensors}
				autoScroll={autoScroll}
				modifiers={modifiers}
				measuring={{
					droppable: {
						strategy: MeasuringStrategy.Always,
					},
				}}
				onDragStart={handleDragStart}
				onDragMove={tiltOnDrag ? handleDragMove : undefined}
				onDragEnd={handleDragEnd}
				onDragCancel={handleDragCancel}
			>
				<SortableContext items={itemIds} strategy={strategyHandler}>
					{useRender({
						defaultTagName: "div",
						render,
						props: mergeProps<"div">(defaultProps, props),
					})}
				</SortableContext>

				{renderOverlay !== false && typeof document !== "undefined" &&
					createPortal(
						<DragOverlay
							dropAnimation={dropAnimationConfig}
							modifiers={modifiers}
							className="pointer-events-none z-[60]"
						>
							<IsOverlayContext.Provider value={true}>
								{tiltOnDrag && overlayContent ? (
									<div
										aria-hidden="true"
										inert
										data-sortable-lift
										style={{ "--sortable-tilt": `${dragTilt}deg` } as CSSProperties}
										className="rotate-(--sortable-tilt) drop-shadow-lg transition-[rotate] duration-150 ease-out motion-reduce:rotate-none motion-reduce:transition-none"
									>
										{overlayContent}
									</div>
								) : overlayContent}
							</IsOverlayContext.Provider>
						</DragOverlay>,
						document.body,
					)}
			</DndContext>
		</SortableInternalContext.Provider>
	);
}

export interface SortableItemProps extends useRender.ComponentProps<"div"> {
	value: string;
	disabled?: boolean;
	focusHandle?: boolean;
}

function SortableItem({
	value,
	className,
	render,
	disabled,
	focusHandle = false,
	...props
}: SortableItemProps) {
	const isOverlay = use(IsOverlayContext);

	const {
		setNodeRef,
		setActivatorNodeRef,
		transform,
		transition,
		attributes,
		listeners,
		isDragging: isSortableDragging,
	} = useSortable({
		id: value,
		disabled: disabled || isOverlay,
		animateLayoutChanges,
	});

	const style = {
		transition,
		transform: CSS.Transform.toString(transform),
	} as CSSProperties;

	const defaultProps = isOverlay
		? {
				"data-slot": "sortable-item",
				"data-value": value,
				"data-dragging": true,
				className,
				children: props.children,
			}
		: {
				"data-slot": "sortable-item",
				"data-value": value,
				"data-dragging": isSortableDragging,
				"data-disabled": disabled,
				ref: setNodeRef,
				style,
				...(focusHandle ? {} : attributes),
				className: cn(
					isSortableDragging && "opacity-50 z-50",
					disabled && "opacity-50",
					className,
				),
				children: props.children,
			};

	const rendered = useRender({
		defaultTagName: "div",
		render,
		props: mergeProps<"div">(defaultProps, props),
	});

	const context = useMemo(() => ({
				listeners: isOverlay ? undefined : listeners,
				activator: focusHandle && !isOverlay ? { attributes, setActivatorNodeRef } : undefined,
				isDragging: isOverlay ? true : isSortableDragging,
				disabled: isOverlay ? false : disabled,
	}), [isOverlay, listeners, focusHandle, attributes, setActivatorNodeRef, isSortableDragging, disabled]);
	return (
		<SortableItemContext.Provider value={context}>
			{rendered}
		</SortableItemContext.Provider>
	);
}

export interface SortableItemHandleProps
	extends useRender.ComponentProps<"div"> {
	cursor?: boolean;
}

function SortableItemHandle({
	className,
	render,
	cursor = true,
	...props
}: SortableItemHandleProps) {
	const { listeners, activator, isDragging, disabled } = use(SortableItemContext);

	const defaultProps = {
		"data-slot": "sortable-item-handle",
		"data-dragging": isDragging,
		"data-disabled": disabled,
		...activator?.attributes,
		ref: activator?.setActivatorNodeRef,
		...listeners,
		className: cn(
			cursor && (isDragging ? "cursor-grabbing!" : "cursor-grab!"),
			className,
		),
		children: props.children,
	};

	return useRender({
		defaultTagName: "div",
		render,
		props: mergeProps<"div">(defaultProps, props),
	});
}

export interface SortableOverlayProps
	extends Omit<React.ComponentProps<typeof DragOverlay>, "children"> {
	children?: ReactNode | ((params: { value: UniqueIdentifier }) => ReactNode);
}

function SortableOverlay({
	children,
	className,
	...props
}: SortableOverlayProps) {
	const { activeId, modifiers } = use(SortableInternalContext);

	if (typeof document === "undefined") {
		return null;
	}

	const content =
		activeId && children
			? typeof children === "function"
				? children({ value: activeId })
				: children
			: null;

	return createPortal(
		<DragOverlay
			dropAnimation={dropAnimationConfig}
			modifiers={modifiers}
			className={cn("z-50", activeId && "cursor-grabbing", className)}
			{...props}
		>
			<IsOverlayContext.Provider value={true}>
				{content}
			</IsOverlayContext.Provider>
		</DragOverlay>,
		document.body,
	);
}

export { Sortable, SortableItem, SortableItemHandle, SortableOverlay };
