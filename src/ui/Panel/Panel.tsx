import { type ReactNode } from "react";
import styles from './Panel.module.scss';

type PanelProps = {
    readonly as?: 'div' | 'aside';
    readonly children?: ReactNode
}

export function Panel({as: Component = 'div', children }: PanelProps) {
    return (
        <Component className={styles.panel}>           
            {children}
        </Component>
    )
}