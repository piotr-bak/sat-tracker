import { type ReactNode } from "react";
import styles from './Panel.module.scss';

type PanelProps = {
    readonly as?: 'div' | 'aside';
    readonly className?: string | undefined;
    readonly ariaLabel?: string | undefined;
    readonly children?: ReactNode
}

export function Panel({
    as: Component = "div",
    className,
    ariaLabel,
    children,
}: PanelProps) {
    const classes = [styles.panel, className].filter(Boolean).join(" ");
    const role = Component === "div" && ariaLabel ? "region" : undefined;

    return (
        <Component className={classes} role={role} aria-label={ariaLabel}>
            {children}
        </Component>
    );
}

