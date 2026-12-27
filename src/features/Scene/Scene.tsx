'use client';
import './worker-setup';
import { type ReactNode } from 'react';
import { SatelliteClientProvider } from '../satellites/satellite-context';
import { SelectionContextProvider } from '../satellites/selection-context';
import styles from './Scene.module.scss';

export function Scene({ children }: { readonly children: ReactNode }) {
    return (
        <SatelliteClientProvider>
            <SelectionContextProvider>
                <div className={styles.scene}>{children}</div>
            </SelectionContextProvider>
        </SatelliteClientProvider>
    );
}
