// The opening, drawn from the logo's own shapes. Every frame depends only on the time t (seconds), so a slow moment never makes it lag behind.
const INTRO_S = 3.2;
const LOGO = 'M578.41 122.05C772.21 162.25 904.19 342.53 883.98 539.41C863.77 736.3 697.92 886 500 886C302.08 886 136.23 736.3 116.02 539.41C95.81 342.53 227.79 162.25 421.59 122.05L428.5 155.34C268.65 188.5 154.92 326.15 148.29 485H346.72C346.24 489.94 346 494.94 346 500C346 505.06 346.24 510.06 346.72 515H325.04V528C323.04 538 307.22 538 307.22 554L309.87 796.26C327.49 807.58 346.18 817.37 365.73 825.45L368.14 579.59C380.24 599.6 396.76 616.62 416.35 629.32L418.44 842.48C436.32 846.73 454.71 849.61 473.48 851.01L475.43 652.05C483.43 653.33 491.64 654 500 654C508.36 654 516.57 653.33 524.57 652.05L526.52 851.01C545.29 849.61 563.68 846.73 581.56 842.48L583.65 629.32C603.24 616.62 619.76 599.6 631.86 579.59L634.27 825.45C653.82 817.37 672.51 807.58 690.13 796.26L692.78 554C692.78 538 676.96 538 674.96 528V515H653.28C653.76 510.06 654 505.06 654 500C654 494.94 653.76 489.94 653.28 485H851.71C845.08 326.15 731.35 188.5 571.5 155.34ZM372 500C372 429.31 429.31 372 500 372C570.69 372 628 429.31 628 500C628 570.69 570.69 628 500 628C429.31 628 372 570.69 372 500ZM741.43 756.16C801.04 699.99 841.22 623.02 850.16 535.94C850.88 528.93 851.39 521.95 851.69 515H757.04V528C755.04 538 739.22 538 739.22 554ZM148.31 515C148.61 521.95 149.12 528.93 149.84 535.94C158.78 623.02 198.96 699.99 258.57 756.16L260.78 554C260.78 538 244.96 538 242.96 528V515ZM473 348.39Q483.26 185 500 24Q516.74 185 527 348.39C509.14 345.21 490.86 345.21 473 348.39ZM629.74 417.03Q707.01 396.13 784.55 382.13Q719.82 427.07 650.41 466.92C646.51 449.2 639.51 432.31 629.74 417.03ZM417.03 370.26Q396.13 292.99 382.13 215.45Q427.07 280.18 466.92 349.59C449.2 353.49 432.31 360.49 417.03 370.26ZM533.08 349.59Q572.93 280.18 617.87 215.45Q603.87 292.99 582.97 370.26C567.69 360.49 550.8 353.49 533.08 349.59ZM349.59 466.92Q280.18 427.07 215.45 382.13Q292.99 396.13 370.26 417.03C360.49 432.31 353.49 449.2 349.59 466.92ZM373.7 411.88Q324.82 348.5 282.21 282.21Q348.5 324.82 411.88 373.7C397 384.08 384.08 397 373.7 411.88ZM588.12 373.7Q651.5 324.82 717.79 282.21Q675.18 348.5 626.3 411.88C615.92 397 603 384.08 588.12 373.7Z'; // the primary logo, with five columns
function siapkanIntro(word) {
  const p = LOGO.split(/(?=M)/), P = s => new Path2D(s), dots = Array.from({ length: 44 }, () => [Math.random() * 2 - 1, .35 + Math.random() * .65, Math.random(), .6 + Math.random()]);
  const badan = P(p[0] + p[2] + p[3]), surya = P(p[1]), jarum = P(p[4]), sinar = p.slice(5).map(P), kata = P(word);
  const k = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), out = x => 1 - (1 - x) ** 3, io = x => x * x * (3 - 2 * x);
  const mix = (a, b, x) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * x)).join()})`;
  const BUMI = '#0c1011', EMAS = [185, 154, 98], TUA = [134, 104, 60], TERANG = [246, 230, 172], TAU = Math.PI * 2, BWH = Math.PI / 2;
  return (c, W, H, t) => {
    c.globalAlpha = 1; c.fillStyle = BUMI; c.fillRect(0, 0, W, H);
    const s = Math.min(W * .183, H * .135) / 388, z = 1 + 1.1 * (1 - k(t, 0, 1.7)) ** 2, cy = H / 2 - 125 * s; // fixed: logo and name together sit in the middle
    const buka = Math.PI * (1 - io(k(t, .3, 1.12))), warna = io(k(t, 2.05, 2.5)); // half angle still open at the top; bronze turning to flat gold
    c.save(); c.translate(W / 2, cy); c.scale(s * z, s * z);
    // light: free where the ring is still open, always inside it
    const cahaya = io(k(t, .15, .55)) * (1 - .55 * k(t, .9, 1.5)) * (1 - warna);
    if (cahaya > 0) {
      const g = c.createRadialGradient(0, -40, 60, 0, -60, 1250); g.addColorStop(0, 'rgba(214,178,110,.42)'); g.addColorStop(.25, 'rgba(150,118,70,.17)'); g.addColorStop(1, 'rgba(90,70,45,0)');
      c.globalAlpha = cahaya; c.fillStyle = g; c.beginPath(); c.arc(0, 0, 345, 0, TAU); if (buka > .01) { c.moveTo(0, 0); c.arc(0, 0, 1300, -BWH - buka, -BWH + buka); } c.fill(); c.globalAlpha = 1;
    }
    // beam and sparks above the ring
    const sorot = io(k(t, 1.62, 1.95)) * (1 - io(k(t, 2.2, 2.85)));
    if (sorot > 0) {
      const b = 14 + 60 * out(k(t, 1.62, 2.3)), g = c.createLinearGradient(0, -380, 0, -1900); g.addColorStop(0, 'rgba(255,240,190,.75)'); g.addColorStop(.12, 'rgba(214,178,110,.4)'); g.addColorStop(1, 'rgba(120,92,56,0)');
      c.globalAlpha = sorot; c.fillStyle = g; c.beginPath(); c.moveTo(-b, -380); c.lineTo(-b * 3.4, -1900); c.lineTo(b * 3.4, -1900); c.lineTo(b, -380); c.fill();
    }
    const u = k(t, 1.65, 2.9);
    if (u > 0 && u < 1) { c.fillStyle = mix(TERANG, EMAS, u); for (const [x, y, d, r] of dots) { const v = k(u, d * .3, 1); if (v > 0) { c.globalAlpha = (1 - v) * .9; c.beginPath(); c.arc(x * (20 + 130 * v), -385 - y * 260 * out(v), 4 * r, 0, TAU); c.fill(); } } }
    c.globalAlpha = 1; c.translate(-500, -500);
    const logam = mix(TUA, EMAS, Math.max(warna, .75 * k(t, 1.45, 1.65) * (1 - k(t, 1.7, 2)))); c.fillStyle = logam;
    // ring: closes from the bottom up on both sides
    if (buka < Math.PI) { c.save(); c.beginPath(); c.moveTo(500, 500); c.arc(500, 500, 420, -BWH + buka, -BWH - buka + TAU); c.closePath(); c.clip(); c.beginPath(); c.arc(500, 500, 420, 0, TAU); c.arc(500, 500, 344, 0, TAU, true); c.clip(); c.fill(badan, 'evenodd');
      const tutup = 1 - io(k(t, 1.85, 2.15)); if (tutup > 0) { c.globalAlpha = tutup; c.lineWidth = 36; c.strokeStyle = logam; c.beginPath(); c.arc(500, 500, 370, -BWH - .3, -BWH + .3); c.stroke(); c.globalAlpha = 1; } c.restore(); }
    // bright ends of the ring, then a flash where they meet
    const ujung = k(t, .3, .4) * (1 - k(t, 1.12, 1.3)) + io(k(t, 1.42, 1.62)) * (1 - k(t, 1.8, 2.05));
    if (ujung > 0) { c.globalAlpha = Math.min(1, ujung); c.lineWidth = 36; c.strokeStyle = mix(EMAS, TERANG, .8); for (const e of [-1, 1]) { const a = -BWH + e * buka; c.beginPath(); c.arc(500, 500, 370, Math.min(a, a + e * .09), Math.max(a, a + e * .09)); c.stroke(); } c.globalAlpha = 1; }
    // columns rise one after another, from the middle outwards
    c.save(); c.beginPath(); c.arc(500, 500, 346, 0, TAU); c.clip(); c.beginPath(); let ada = false;
    for (const [a, b, d] of [[455, 545, 0], [350, 455, .1], [545, 650, .1], [150, 350, .22], [650, 850, .22]]) { const h = out(k(t, .5 + d, .98 + d)); if (h > 0) { ada = true; const top = 850 - (850 - 440) * h; c.rect(a, top, b - a, 860 - top); } }
    if (ada) { c.clip(); c.fill(badan, 'evenodd'); } c.restore();
    // rays grow out of the sun
    const putar = (x, path) => { if (x <= 0) return; c.save(); c.translate(500, 500); c.scale(x, x); c.translate(-500, -500); c.fill(path); c.restore(); };
    sinar.forEach((r, i) => putar(k(t, .8, .82) * (.45 + .55 * out(k(t, .8 + (i > 1 ? .1 : 0), 1.25 + (i > 1 ? .1 : 0)))), r));
    if (t > 1) { c.save(); c.beginPath(); c.arc(500, 500, 344 + 200 * io(k(t, 1.85, 2.2)), 0, TAU); c.clip(); c.fillStyle = mix(TUA, EMAS, Math.max(warna, k(t, 1.4, 1.6))); putar(.45 + .55 * out(k(t, 1, 1.45)), jarum); c.restore(); }
    // sun: a thin circle that lights up. The dark rim keeps the rays behind it
    c.fillStyle = BUMI; c.beginPath(); c.arc(500, 500, 146, 0, TAU); if (t < 1.4) c.fill();
    c.lineWidth = 5; c.strokeStyle = mix(EMAS, TERANG, .4); c.globalAlpha = 1 - k(t, .5, .7); c.beginPath(); c.arc(500, 500, 127, -BWH - Math.PI * out(k(t, .02, .25)), -BWH + Math.PI * out(k(t, .02, .25))); c.stroke();
    c.globalAlpha = io(k(t, .22, .55)); c.fillStyle = t < 1.9 ? mix(EMAS, TERANG, io(k(t, .35, .75))) : mix(TERANG, EMAS, warna); c.fill(surya); c.globalAlpha = 1;
    c.restore();
    // name, from left to right
    const n = k(t, 1.9, 2.55); if (n > 0) { const q = s * 386 * 3.766 / 941; c.save(); c.translate(W / 2 - 471 * q, cy + 386 * s * 1.42); c.scale(q, q); const x = 1500 * n - 300, g = c.createLinearGradient(x, 0, x + 300, 0); g.addColorStop(0, 'rgba(232,224,209,1)'); g.addColorStop(1, 'rgba(232,224,209,0)'); c.fillStyle = g; c.fill(kata); c.restore(); }
  };
}
