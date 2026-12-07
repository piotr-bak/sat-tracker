import { definePreview } from '@storybook/nextjs-vite';
import '@/styles/globals.scss';

export default definePreview({
    addons: [],
    parameters: {
        controls: {
            matchers: {
                color: /(background|color)$/i,
                date: /Date$/i,
            },
        },
    },
});
