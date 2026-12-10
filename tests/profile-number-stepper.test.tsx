import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { InputGroup, InputGroupNumberInput } from "@/components/ui/input-group";

afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

it("accelerates while held, stops at the bounds and applies a tap only once", () => {
	vi.useFakeTimers();
	const change = vi.fn();
	render(<InputGroup><InputGroupNumberInput min={0} max={5} defaultValue={2} onValueChange={change} /></InputGroup>);
	const up = screen.getByRole("button", { name: "Increase value" });
	const down = screen.getByRole("button", { name: "Decrease value" });
	fireEvent.click(up);
	expect(change.mock.calls).toEqual([[3]]);
	fireEvent.pointerDown(up, { button: 0, pointerId: 1, isPrimary: true });
	act(() => vi.advanceTimersByTime(400));
	act(() => vi.advanceTimersByTime(110));
	expect((up as HTMLButtonElement).disabled).toBe(true);
	fireEvent.pointerUp(up, { pointerId: 1 });
	act(() => vi.advanceTimersByTime(1000));
	expect(change.mock.calls).toEqual([[3], [4], [5]]);
	fireEvent.pointerDown(down, { button: 0, pointerId: 2, isPrimary: true });
	act(() => vi.advanceTimersByTime(410));
	fireEvent.pointerUp(down, { pointerId: 2 });
	fireEvent.click(down, { detail: 1 });
	act(() => vi.advanceTimersByTime(1000));
	expect(change.mock.calls.at(-1)).toEqual([4]);
	expect(change).toHaveBeenCalledTimes(4);
	fireEvent.keyDown(screen.getByRole("textbox"), { key: "ArrowDown" });
	expect(change.mock.calls.at(-1)).toEqual([3]);
});

it("cancels a pending repeat on pointer cancellation or unmount", () => {
	vi.useFakeTimers();
	const change = vi.fn();
	const view = render(<InputGroup><InputGroupNumberInput onValueChange={change} /></InputGroup>);
	const up = screen.getByRole("button", { name: "Increase value" });
	fireEvent.pointerDown(up, { button: 0, pointerId: 1, isPrimary: true });
	fireEvent.pointerCancel(up, { pointerId: 1 });
	act(() => vi.advanceTimersByTime(1000));
	fireEvent.pointerDown(up, { button: 0, pointerId: 2, isPrimary: true });
	view.unmount();
	act(() => vi.advanceTimersByTime(1000));
	expect(change).not.toHaveBeenCalled();
});
