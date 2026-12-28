import { Exo, Open_Sans } from 'next/font/google';

export const exo = Exo({
    subsets: ['latin'],
    variable: '--font-exo',
    display: 'swap',
});

export const openSans = Open_Sans({
    subsets: ['latin'],
    weight: ['300', '400', '600'],
    variable: '--font-open-sans',
    display: 'swap',
})
