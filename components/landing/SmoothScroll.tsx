"use client";

import { ReactLenis } from '@studio-freight/react-lenis';

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
    // Cast to any to bypass React 19 type compilation issues with children prop
    const Lenis = ReactLenis as any;

    return (
        <Lenis root options={{ lerp: 0.05, duration: 1.5, smoothWheel: true }}>
            {children}
        </Lenis>
    );
}
