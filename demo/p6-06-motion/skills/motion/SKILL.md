---
name: motion
description: Motion (motion/react 12.x) ile kaydırmaya tepki veren ve çizgi animasyonlu arayüz; azaltılmış hareket ve sahte canlılık kuralları. Recla demo/prototip işinde animasyon istendiğinde oku.
---
# Motion · ajan becerisi (P6-06 · A267, elle bir kez)
Ders (fabrika A267, U4UQZPxH 02-ALTYAZI-ASR-SES.txt): "Install motion, add the documentation as a reference, and the agent has everything it needs to start building animated interfaces on demand." Belge kaynağı: https://motion.dev/docs/react (sürüm 12.38.0, yerel `pcssoft-kurum/node_modules/motion`).

## Kurallar (Recla)
1. **Azaltılmış hareket iki katmanlı:** `<MotionConfig reducedMotion="user">` + `@media (prefers-reduced-motion: reduce)` CSS'i son duruma sabitler (`[data-giris]{opacity:1;transform:none}` · çizgi `stroke-dasharray:none`). Neden: statik çıktıda `useReducedMotion()` sunucuda `null` basılır, istemcide değişince başlangıç durumu (opacity 0) kalır → içerik görünmez (P6-06 tur 1: 6 öğe görünmezdi).
2. **Sahte canlılık 0:** sonsuz döngü, sahte sayaç, "canlı" rozeti yok. Ölçüt: boşta 2 sn arayla iki ekran md5 eşit + `document.getAnimations()` çalışan 0.
3. Animasyon yalnız kullanıcı eylemine bağlı: kaydırma (`useScroll` + `useTransform` → `pathLength`), görünüme giriş (`whileInView`, `once:true`), imleç (`useMotionValue` + `useSpring`).
4. Dokunma hedefi ≥44 px; 390/1280 taşma 0.

## Kalıplar
- Kaydırma çizgisi: `const {scrollYProgress}=useScroll({target:ref,offset:['start end','end start']}); const c=useTransform(scrollYProgress,[0.1,0.6],[0,1]); <motion.path style={{pathLength:c}}/>`
- Okuma ilerlemesi: `scaleX: useScroll().scrollYProgress`, `transformOrigin:'0 50%'`.
- 3B eğim (three.js'siz): `perspective` + `rotateX/rotateY` ← imleç konumu, `useSpring` ile.

## Derleme tuzağı
Bağlantılı (symlink) `node_modules` ile Next 16 Turbopack "points out of the filesystem root" verir → `next build --webpack`.
