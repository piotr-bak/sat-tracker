'use client'

import { useState } from "react";
import { Panel } from "@/ui/Panel/Panel";
import { useSatelliteClientContext } from "../satellites/satellite-context";
import { useSelection } from "../satellites/selection-context";
import { searchCatalog } from "./catalog";
import { useSatelliteCatalog } from "./use-satellite-catalog";
import styles from './Search.module.scss';


export function Search() {
    const client = useSatelliteClientContext();
    const data = useSatelliteCatalog(client);
    const [query, setQuery] = useState('');

    const result = data && searchCatalog(data.index, query);
    const { select } = useSelection();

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
            <Panel className={styles.resultContainer}>
                <ul className={styles.list}>
                    {result?.slots.map((slot) => (
                        <li key={slot}>
                            <div role="button" className={styles.searchEntry} onClick={() => { select(slot); setQuery(''); }}>
                                <span className={styles.entryName}>{data?.names[slot]}</span>
                                <span className={styles.entryNorad}>NORAD ID: {data?.noradIds[slot]}</span>
                                <span className={styles.entryCospar}>COSPAR ID: {data?.index.cosparKey[slot]}</span>
                            </div>
                        </li>
                    ))}
                </ul>
                {result?.truncated && <p>More matches exist, keep typing</p>}
            </Panel>
        </Panel>
    )
}