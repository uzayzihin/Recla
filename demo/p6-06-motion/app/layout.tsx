import type { ReactNode } from 'react';
export const metadata = { title: 'P6-06 · Motion demo (yerel)', robots: { index: false, follow: false } };
export default function Kok({ children }: { children: ReactNode }) {
  return (<html lang="tr"><head><style>{`@media (prefers-reduced-motion: reduce){[data-giris]{opacity:1!important;transform:none!important}[data-cizgi]{stroke-dasharray:none!important;stroke-dashoffset:0!important}[data-ilerleme]{display:none!important}}`}</style></head><body style={{ margin: 0, background: '#fcfcfb', color: '#0b0b0b', font: '400 16px/1.5 -apple-system,BlinkMacSystemFont,system-ui,sans-serif' }}>{children}</body></html>);
}
