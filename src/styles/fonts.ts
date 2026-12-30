import { B612, Space_Grotesk } from 'next/font/google';

export const exo = Space_Grotesk({
    subsets: ['latin'],
    variable: '--font-primary',
    display: 'swap',
});

export const openSans = B612({
    subsets: ['latin'],
    weight: ['400', '700'],
    variable: '--font-secondary',
    display: 'swap',
})
