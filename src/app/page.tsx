import { DetailPanel } from '@/features/DetailPanel/DetailPanel';
import { SatelliteMap } from '@/features/SatelliteMap';
import { Scene } from '@/features/Scene';
import { Search } from '@/features/Search/Search';
import styles from './page.module.scss';


export default function Home() {
    return (
        <main id="root" className={styles.container}>
            <Scene>
                <Search />
                <DetailPanel />
                <SatelliteMap />
            </Scene>
        </main>
    );
}
