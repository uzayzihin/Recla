'use client';
// P6-06 demo · A267 Motion skill + A356 (görsel en ucuz yol: elle SVG) + A359 (3D ürün kartı, imleçle döner; three/Meshy yok)
// Kurallar: prefers-reduced-motion → hareket 0 (useReducedMotion) · sahte canlılık 0: sonsuz döngü, sahte sayaç, "canlı" rozeti YOK.
import { MotionConfig, motion, useScroll, useTransform, useReducedMotion, useMotionValue, useSpring } from 'motion/react';
import { useRef } from 'react';

const BOS = '████';
const kap: React.CSSProperties = { maxWidth: 1080, margin: '0 auto', padding: '0 16px' };

function UrunGorseli() {
  // A356: üretim aracı yok (Grok/ComfyUI/GIMP yerelde değil, ücretli 0) → tek ürün, arka plansız, kare SVG elle.
  return (<svg viewBox="0 0 240 240" width="100%" height="100%" role="img" aria-label="Örnek ürün (çizim)">
    <rect x="60" y="40" width="120" height="160" rx="24" fill="#d97757" />
    <rect x="76" y="58" width="88" height="104" rx="10" fill="#fcfcfb" />
    <circle cx="120" cy="182" r="9" fill="#fcfcfb" />
  </svg>);
}

function Kart3B() {
  const az = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [12, -12]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-12, 12]), { stiffness: 200, damping: 20 });
  function hareket(e: React.PointerEvent<HTMLDivElement>) {
    if (az) return; const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5); y.set((e.clientY - r.top) / r.height - 0.5);
  }
  return (<div onPointerMove={hareket} onPointerLeave={() => { x.set(0); y.set(0); }} style={{ perspective: 800, width: 'min(320px,80vw)', aspectRatio: '1', margin: '0 auto' }} data-kart="3b">
    <motion.div style={{ rotateX: az ? 0 : rx, rotateY: az ? 0 : ry, width: '100%', height: '100%', borderRadius: 24, background: '#fff',
      boxShadow: '0 0 0 .5px rgba(11,11,11,.12),0 4px 20px rgba(11,11,11,.08)', transformStyle: 'preserve-3d' }}>
      <UrunGorseli />
    </motion.div>
  </div>);
}

export default function Sayfa() {
  const az = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const cizgi = useTransform(scrollYProgress, [0.1, 0.6], [0, 1]);       // scroll'a bağlı çizgi (A267 "draw lines")
  const ilerleme = useScroll().scrollYProgress;
  const giris = { 'data-giris': '', initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.4 }, transition: { duration: 0.5 } };
  return (<MotionConfig reducedMotion="user"><main>
    <motion.div aria-hidden style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 3, background: '#d97757', transformOrigin: '0 50%', scaleX: ilerleme, zIndex: 9 }} data-ilerleme />
    <section style={{ ...kap, paddingTop: 72, paddingBottom: 48 }}>
      <p style={{ fontSize: 13, color: '#898781', margin: 0 }}>Yerel demo · yayın yok · metin {BOS} = SM yazım süreci</p>
      <motion.h1 {...giris} style={{ font: '600 clamp(32px,7vw,56px)/1.1 inherit', margin: '16px 0 12px' }}>{BOS} başlık</motion.h1>
      <motion.p {...giris} style={{ color: '#52514e', fontSize: 18, maxWidth: '56ch', margin: 0 }}>{BOS} alt başlık</motion.p>
      <motion.a {...giris} href="#urun" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 48, padding: '0 22px', marginTop: 24, borderRadius: 12, background: '#0b0b0b', color: '#fff', textDecoration: 'none', fontWeight: 600 }}>{BOS} çağrı</motion.a>
    </section>
    <section ref={ref} style={{ ...kap, paddingBottom: 64 }} aria-label="Süreç çizgisi">
      <svg viewBox="0 0 600 120" width="100%" role="img" aria-label="Üç adımlı süreç çizgisi">
        <motion.path d="M20 90 C 150 10, 250 10, 300 60 S 450 110, 580 30" fill="none" stroke="#d97757" strokeWidth="4" strokeLinecap="round" style={{ pathLength: cizgi }} data-cizgi />
        {[20, 300, 580].map((cx, i) => <circle key={i} cx={cx} cy={[90, 60, 30][i]} r="8" fill="#0b0b0b" />)}
      </svg>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12, marginTop: 16 }}>
        {[1, 2, 3].map(n => <motion.div key={n} {...giris} style={{ background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 0 0 .5px rgba(11,11,11,.12)' }}><b>Adım {n}</b><p style={{ margin: '4px 0 0', color: '#52514e' }}>{BOS}</p></motion.div>)}
      </div>
    </section>
    <section id="urun" style={{ ...kap, paddingBottom: 96 }} aria-label="Ürün">
      <h2 style={{ fontSize: 22, margin: '0 0 16px' }}>{BOS} ürün</h2>
      <Kart3B />
      <p style={{ textAlign: 'center', color: '#898781', fontSize: 13 }}>İmleçle eğilir · azaltılmış harekette sabit</p>
    </section>
  </main></MotionConfig>);
}
