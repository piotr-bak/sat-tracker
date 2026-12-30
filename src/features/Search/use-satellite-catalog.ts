'use client';

import type { SatelliteClient } from "@/core/client/satellite-client";
import { useEffect, useState } from "react";
import { type SatCatalog, createCatalog } from "./catalog";

type CatalogData = { index: SatCatalog; noradIds: Int32Array; names: string[] };

export function useSatelliteCatalog(client: SatelliteClient | undefined) {
    const [data, setData] = useState<CatalogData>();

    useEffect(() => {
        if (!client) return;
        let noradIds: Int32Array | undefined;

        const offReady = client.onReady((msg) => {
            noradIds = msg.validSatIds;
        })

        const offCatalog = client.onCatalog(({ satCommercialNames: names, satCosparIds }) => {
            if (!noradIds) return;
            const index = createCatalog(noradIds.length, noradIds, names, satCosparIds);
            setData({ index, noradIds, names });
        });

        return () => {
            offReady();
            offCatalog();
        };
    }, [client]);

    return data;
}