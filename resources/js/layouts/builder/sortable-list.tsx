import { GripVertical } from 'lucide-react';
import { useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';

type Props<Item> = {
    items: Item[];
    keyOf: (item: Item) => string;
    /** Names an item to people who cannot see it. */
    nameOf: (item: Item) => string;
    onReorder: (items: Item[]) => void;
    children: (item: Item, handle: ReactNode) => ReactNode;
    className?: string;
};

/**
 * A list whose items can be dragged by a handle with a mouse, finger or pen,
 * or moved with the arrow keys while the handle has focus.
 */
export default function SortableList<Item>({
    items,
    keyOf,
    nameOf,
    onReorder,
    children,
    className = '',
}: Props<Item>) {
    const list = useRef<HTMLUListElement>(null);
    const [dragged, setDragged] = useState<string | null>(null);
    const [announcement, setAnnouncement] = useState('');

    const move = (from: number, to: number) => {
        if (to < 0 || to >= items.length) {
            return;
        }

        const next = [...items];
        next.splice(to, 0, ...next.splice(from, 1));
        onReorder(next);
        setAnnouncement(
            `${nameOf(items[from])} is now ${to + 1} of ${items.length}.`,
        );
    };

    const drag = (event: PointerEvent, index: number) => {
        if (dragged !== keyOf(items[index])) {
            return;
        }

        const middleOf = (position: number): number | null => {
            const box =
                list.current?.children[position]?.getBoundingClientRect();

            return box ? box.top + box.height / 2 : null;
        };
        const above = middleOf(index - 1);
        const below = middleOf(index + 1);

        if (above !== null && event.clientY < above) {
            move(index, index - 1);
        } else if (below !== null && event.clientY > below) {
            move(index, index + 1);
        }
    };

    const pressKey = (event: KeyboardEvent, index: number) => {
        const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];

        if (step !== undefined) {
            event.preventDefault();
            move(index, index + step);
        }
    };

    return (
        <>
            <ul ref={list} className={className}>
                {items.map((item, index) => {
                    const key = keyOf(item);

                    return (
                        <li
                            key={key}
                            className={
                                dragged === key
                                    ? 'relative z-10 rounded-xl bg-scholarly-surface shadow-lg'
                                    : ''
                            }
                        >
                            {children(
                                item,
                                <button
                                    type="button"
                                    aria-label={`Move ${nameOf(item)}`}
                                    title="Drag, or press the up and down arrow keys"
                                    onPointerDown={(event) => {
                                        event.currentTarget.setPointerCapture(
                                            event.pointerId,
                                        );
                                        setDragged(key);
                                    }}
                                    onPointerMove={(event) =>
                                        drag(event, index)
                                    }
                                    onPointerUp={() => setDragged(null)}
                                    onPointerCancel={() => setDragged(null)}
                                    onKeyDown={(event) =>
                                        pressKey(event, index)
                                    }
                                    className="flex h-9 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-scholarly-slate-light hover:text-scholarly-blue active:cursor-grabbing"
                                >
                                    <GripVertical className="size-4" />
                                </button>,
                            )}
                        </li>
                    );
                })}
            </ul>
            <p role="status" className="sr-only">
                {announcement}
            </p>
        </>
    );
}
