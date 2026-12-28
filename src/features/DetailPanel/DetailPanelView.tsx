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
            <section>
                <h2>{name}</h2>
                {norad !== undefined && <p className={styles.id}>norad id: {norad}</p>}
                {cospar && <p className={styles.id}>cospar id: {cospar}</p>}
            </section>
            <section>
                <span className={styles.sectionLabel}>position</span>
                <dl className={styles.metricPair}>
                    <Row vertical label="altitude" value={formatNumber(altKm, 1, ' km')} />
                    <Row vertical label="inertial speed" value={formatNumber(speedKmS, 2, ' km/s')} />
                </dl>
                <dl>
                    <Row label="lat / lon" value={formatLatLon(position?.lat, position?.lon)} />
                </dl>
            </section>

            {details ? (
                <dl>
                    <Row label="inclination" value={formatNumber(details.inclination, 2, '°')} />
                    <Row label="mean period" value={formatNumber(1440 / details.meanMotion, 1, ' min')} />
                    <Row label="element epoch" value={formatEpoch(details.epoch)} />
                    {cursorEpochMs !== undefined && <Row label="age at cursor" value={formatAge(cursorEpochMs - details.epoch)} />}
                </dl>
            ) : <span>Loading…</span>}
        </Panel>
    );
}