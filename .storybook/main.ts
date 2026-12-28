import { fileURLToPath } from 'node:url';
import { defineMain } from '@storybook/nextjs-vite/node';

export default defineMain({
    stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
    addons: [
        '@chromatic-com/storybook',
        '@storybook/addon-vitest',
        '@storybook/addon-a11y',
        '@storybook/addon-docs',
        '@storybook/addon-onboarding',
    ],
    framework: '@storybook/nextjs-vite',
    staticDirs: ['../public'], viteFinal: async (config) => {
        const { mergeConfig } = await import('vite');
        return mergeConfig(config, {
            resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
        });
    },
});
