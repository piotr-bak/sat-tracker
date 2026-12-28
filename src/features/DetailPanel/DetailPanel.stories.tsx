import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { DetailPanelView } from './DetailPanelView';

const EPOCH = Date.parse('2026-11-28T06:20:00Z');
const HOUR = 3_600_000;

const issDetails = { epoch: EPOCH, inclination: 51.64, meanMotion: 15.5, eccentricity: 0.0006, revAtEpoch: 1 };

const meta = {
    title: 'Satellites/DetailPanel',
    component: DetailPanelView,
    parameters: { layout: 'fullscreen' },
    args: {
        name: 'ISS (ZARYA)',
        cospar: '1998-067A',
        norad: 25544,
        position: { lat: 16.24, lon: 34.16, altM: 419_200 },
        details: issDetails,
        cursorEpochMs: EPOCH + 6 * HOUR + 4 * 60_000,
        onClose: fn(),
    },
} satisfies Meta<typeof DetailPanelView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LoadingDetails: Story = { args: { details: undefined } };

/** SGP4 failed for this frame (visibility mask 0). */
export const PositionUnavailable: Story = { args: { position: undefined } };

export const BlankCosparAndLongName: Story = {
    args: { name: 'FENGYUN 1C DEB WITH AN UNUSUALLY LONG CATALOGUE NAME', cospar: '' },
};

export const Geostationary: Story = {
    args: {
        name: 'GEO EXAMPLE',
        position: { lat: 0.03, lon: -75.2, altM: 35_786_000 },
        details: { ...issDetails, inclination: 0.05, meanMotion: 1.0027 },
    },
};

/** Highly elliptical orbit near apogee, in the southern and western hemispheres. */
export const EllipticalSouthWest: Story = {
    args: {
        name: 'HEO EXAMPLE',
        position: { lat: -33.9, lon: -151.2, altM: 39_000_000 },
        details: { ...issDetails, inclination: 63.4, meanMotion: 2.006, eccentricity: 0.72 },
    },
};

export const StaleElements: Story = { args: { cursorEpochMs: EPOCH + 14 * 24 * HOUR } };

export const CloseButton: Story = {
    play: async ({ args, canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
        await expect(args.onClose).toHaveBeenCalledOnce();
    },
};