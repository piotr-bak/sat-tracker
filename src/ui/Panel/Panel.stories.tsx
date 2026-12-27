import preview from '../../../.storybook/preview';
import { Panel } from './Panel';

const meta = preview.meta({
    component: Panel,
    parameters: {
        layout: 'fullscreen',
    },
});

export const Default = meta.story({
    args: {}
})