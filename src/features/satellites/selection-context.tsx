'use client'
import { type ReactNode, createContext, use, useState } from "react";
import { assert } from "@/core/shared/assert";
import { useSatelliteClientContext } from "./satellite-context";

type SelectionContextValue = {
    selection: number | undefined;
    select: (slot: number | undefined) => void;
}

const SelectionContext = createContext<SelectionContextValue | undefined>(undefined);

export function SelectionContextProvider({
    children
}: {
    readonly children: ReactNode
}) {
    const client = useSatelliteClientContext();
    const [selection, setSelection] = useState<number | undefined>(undefined);

    function select(slot: number | undefined) {
        if (!client) return;
        client.select(slot);
        setSelection(slot);
        console.info(`[INSIDE CONTEXT] Current selection: ${selection}`)
    }

    const selectionContextValue = {
        selection,
        select
    }

    return (
        <SelectionContext value={selectionContextValue}>
            {children}
        </SelectionContext>
    );
}

export function useSelection() {
    const value = use(SelectionContext);
    assert(value, 'useSelection must be used inside <SelectionContextProvider>');
    return value;
}