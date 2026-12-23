import type { Metadata } from 'next';
import { exo } from '@/styles/fonts';
import '@/styles/reset.scss';

export const metadata: Metadata = {
    title: 'DRADIS - Satellite Tracker',
    description: 'Live positions of 16,000+ satellites on a 3D globe. Built with TypeScript and Next.js.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
    return (
        <html lang="en" className={`${exo.variable}`}>
            <body>{children}</body>
        </html>
    );
}
