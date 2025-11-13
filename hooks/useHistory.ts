import { useState, useCallback } from 'react';

// A hook to manage state with undo/redo functionality.
export const useHistory = <T>(initialState: T) => {
    const [history, setHistory] = useState<{
        past: T[];
        present: T;
        future: T[];
    }>({
        past: [],
        present: initialState,
        future: [],
    });

    const state = history.present;

    const setState = useCallback((value: T) => {
        const { past, present } = history;
        if (value === present) {
            return; // Don't update if state is the same
        }
        setHistory({
            past: [...past, present],
            present: value,
            future: [], // Clear future when a new state is set
        });
    }, [history]);

    const undo = useCallback(() => {
        const { past, present, future } = history;
        if (past.length === 0) return;

        const previous = past[past.length - 1];
        const newPast = past.slice(0, past.length - 1);
        setHistory({
            past: newPast,
            present: previous,
            future: [present, ...future],
        });
    }, [history]);

    const redo = useCallback(() => {
        const { past, present, future } = history;
        if (future.length === 0) return;

        const next = future[0];
        const newFuture = future.slice(1);
        setHistory({
            past: [...past, present],
            present: next,
            future: newFuture,
        });
    }, [history]);

    const canUndo = history.past.length > 0;
    const canRedo = history.future.length > 0;

    return { state, setState, undo, redo, canUndo, canRedo };
};
