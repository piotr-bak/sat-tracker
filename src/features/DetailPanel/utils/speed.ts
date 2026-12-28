const MU_EARTH = 3.986004418e14; // m^3 / s^2
const R_EARTH_MEAN = 6371000;     // m
const SECONDS_PER_DAY = 86400;

/**
 * Estimates inertial orbital speed (m/s) from TLE meanMotion (rev/day)
 * and current altitude above Earth (meters).
 */
export function orbitalSpeedFromMeanMotion(
    meanMotionRevPerDay: number,
    altitudeMeters: number
): number {
    if (meanMotionRevPerDay <= 0) return NaN;

    const nRadPerSec = (2 * Math.PI * meanMotionRevPerDay) / SECONDS_PER_DAY;
    const semiMajorAxisM = Math.cbrt(MU_EARTH / (nRadPerSec * nRadPerSec));
    const radiusM = R_EARTH_MEAN + altitudeMeters;

    const insideSqrt = MU_EARTH * (2 / radiusM - 1 / semiMajorAxisM);
    return insideSqrt > 0 ? Math.sqrt(insideSqrt) : 0;
}