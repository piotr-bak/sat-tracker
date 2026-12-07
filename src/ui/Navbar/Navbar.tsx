import { type ReactNode } from 'react';
import styles from './Navbar.module.scss';

type NavbarProps = Readonly<{
    logo: ReactNode;
    search: ReactNode;
    actions: ReactNode;
}>;

export default function Navbar({ logo, search, actions }: NavbarProps) {
    return (
        <nav className={styles.navbar}>
            <div className={styles.logo}>{logo}</div>
            <div className={styles.search}>{search}</div>
            <div className={styles.actions}>{actions}</div>
        </nav>
    );
}
