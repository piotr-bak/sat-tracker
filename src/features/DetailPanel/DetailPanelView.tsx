import type { SatMetadata } from '@/core/client/worker/protocol';
import { Panel } from '@/ui/Panel/Panel';
import { formatAge, formatEpoch, formatLatLon, formatNumber } from './helpers/format.helper';
import { orbitalSpeedFromMeanMotion } from './utils/speed';
import styles from './DetailPanel.module.scss';

export type DetailPanelViewProps = {
    readonly name: string | undefined;
    readonly cospar: string | undefined;
    readonly norad: number | undefined;
    readonly position: { readonly lat: number; readonly lon: number; readonly altM: number } | undefined;
    readonly details: SatMetadata | undefined;
    readonly cursorEpochMs: number | undefined;
    readonly onClose: () => void;
};

type DetailRowProps = {
    readonly label: string;
    readonly value: string;
    readonly vertical?: boolean;
}

function Row({ label, value, vertical }: DetailRowProps) {
    if (vertical) {
        return (
            <div className={styles.verticalRow}>
                <dt>{label}</dt>
                <dd>{value}</dd>
            </div>)
    }
    return (
        <><dt>{label}</dt><dd>{value}</dd></>
    );
}

export function DetailPanelView({ name, cospar, norad, position, details, cursorEpochMs, onClose }: DetailPanelViewProps) {
    const altKm = position && position.altM / 1000;
    const speedMps = details && position ? orbitalSpeedFromMeanMotion(details.meanMotion, position.altM) : undefined;
    const speedKmS = speedMps !== undefined && Number.isFinite(speedMps) ? speedMps / 1000 : undefined;

    return (
        <Panel className={styles.panel} aria-label="Selected satellite">
            <section className={styles.panelHeader}>
                <span className={styles.sectionLabel}>selected object</span>
                <button type="button" className={styles.button} aria-label="Close" onClick={onClose}>×</button>
            </section>
            <div className={styles.panelBody}>
                <section>
                    <h2>{name}</h2>
                    {norad !== undefined && <p><span className={styles.id}>norad id:</span> {norad}</p>}
                </section>
                <section>
                    <span className={styles.sectionLabel}>position & speed</span>
                    <dl className={styles.metricPair}>
                        <Row vertical label="Altitude" value={formatNumber(altKm, 1, ' km')} />
                        <Row vertical label="Inertial speed" value={formatNumber(speedKmS, 2, ' km/s')} />
                    </dl>
                    <dl>
                        <Row label="Lat / Lon" value={formatLatLon(position?.lat, position?.lon)} />
                    </dl>
                </section>
                <section>
                    <span className={styles.sectionLabel}>orbital data</span>
                    <dl>
                        <Row label="COSPAR ID" value={cospar ?? '—'} />
                        <Row label="Inclination" value={details ? formatNumber(details.inclination, 2, '°') : '—'} />
                        <Row label="Mean period" value={details ? formatNumber(1440 / details.meanMotion, 1, ' min') : '—'} />
                        <Row label="Element epoch" value={details ? formatEpoch(details.epoch) : '—'} />
                        <Row label="Data age" value={details && cursorEpochMs !== undefined ? formatAge(cursorEpochMs - details.epoch) : '—'} />
                    </dl>
                </section>
            </div>
        </Panel>
    );
}