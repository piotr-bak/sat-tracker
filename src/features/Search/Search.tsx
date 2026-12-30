'use client'

import { useState } from "react";
import { Panel } from "@/ui/Panel/Panel";
import { useSatelliteClientContext } from "../satellites/satellite-context";
import { searchCatalog } from "./catalog";
import { useSatelliteCatalog } from "./use-satellite-catalog";
import styles from './Search.module.scss';


export function Search() {
    const client = useSatelliteClientContext();
    const data = useSatelliteCatalog(client);
    const [query, setQuery] = useState('');

    const result = data && searchCatalog(data.index, query);

    return (
        <Panel className={styles.panel}>
            <input
                name="Search"
                className={styles.input}
                type="search"
                aria-label="Search satellites"
                placeholder="Search by name, NORAD ID or COSPAR ID"
                value={query}
                disabled={!data}
                onChange={(e) => setQuery(e.target.value)}
            />
            <ul className={styles.list}>
                {result?.slots.map((slot) => (
                    <li key={slot}>
                        <button type="button" onClick={() => { client?.select(slot); setQuery(''); }}>
                            {data?.names[slot]} ({data?.noradIds[slot]});
                        </button>
                    </li>
                ))}
            </ul>
            {result?.truncated && <p>More matches exist, keep typing</p>}
        </Panel>
    )
}