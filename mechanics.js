/* =====================================================================
   OTEK — Hareketli Makina Elemanları Kinematik Simülasyon Motoru
   Fırat Üniversitesi Otomotiv ve Teknoloji Topluluğu
   ===================================================================== */

(function () {
  "use strict";

  function readTheme() {
    const cs = getComputedStyle(document.documentElement);
    return {
      accent: cs.getPropertyValue("--accent").trim() || "#38bdf8",
      accentBright: cs.getPropertyValue("--accent-bright").trim() || "#7dd3fc",
      bordo: cs.getPropertyValue("--bordo").trim() || "#8b1e3f",
      bordoBright: cs.getPropertyValue("--bordo-bright").trim() || "#c42b57",
      textMain: cs.getPropertyValue("--text-main").trim() || "#edf6ff",
      textMuted: cs.getPropertyValue("--text-muted").trim() || "#98aec6",
      bgDeep: cs.getPropertyValue("--bg-deep").trim() || "#05080f",
    };
  }

  let palette = readTheme();
  window.otekRefreshPalette = function () {
    palette = readTheme();
  };

  /* ---------------- YARDIMCI ÇİZİM FONKSİYONLARI ---------------- */

  function drawGear(ctx, cx, cy, teeth, pitchR, angle, opts = {}) {
    const moduleVal = (pitchR * 2) / teeth;
    const addendum = moduleVal * 0.92;
    const dedendum = moduleVal * 1.15;
    const outerR = pitchR + addendum;
    const rootR = Math.max(pitchR - dedendum, 10);
    const step = (Math.PI * 2) / teeth;
    const xray = !!opts.xray;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      const a0 = a - step * 0.34;
      const a1 = a - step * 0.2;
      const a2 = a + step * 0.2;
      const a3 = a + step * 0.34;

      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      } else {
        ctx.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      }
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * rootR, Math.sin(a3) * rootR);
    }
    ctx.closePath();

    if (xray) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.06)";
      ctx.strokeStyle = opts.stroke || palette.accentBright;
      ctx.lineWidth = 1.6;
      ctx.fill();
      ctx.stroke();
    } else {
      const grad = ctx.createRadialGradient(-pitchR * 0.2, -pitchR * 0.2, rootR * 0.15, 0, 0, outerR);
      grad.addColorStop(0, opts.fillInner || "rgba(255,255,255,0.14)");
      grad.addColorStop(0.65, opts.fillMid || "rgba(18,28,44,0.92)");
      grad.addColorStop(1, opts.fillOuter || "rgba(8,12,20,0.98)");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = opts.stroke || palette.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Taksimat dairesi (kesik çizgi)
    ctx.beginPath();
    ctx.arc(0, 0, pitchR, 0, Math.PI * 2);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = xray ? palette.bordoBright : "rgba(255,255,255,0.2)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    // Hafifletme delikleri (kollar)
    const spokeCount = opts.spokes || 5;
    const holeDist = rootR * 0.56;
    const holeR = Math.max(rootR * 0.19, 4);
    if (rootR > 26) {
      for (let i = 0; i < spokeCount; i++) {
        const ha = (i * Math.PI * 2) / spokeCount;
        ctx.beginPath();
        ctx.arc(Math.cos(ha) * holeDist, Math.sin(ha) * holeDist, holeR, 0, Math.PI * 2);
        ctx.fillStyle = xray ? "transparent" : palette.bgDeep;
        ctx.fill();
        ctx.strokeStyle = opts.hubColor || palette.bordoBright;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    // Göbek ve kama kanalı
    const boreR = Math.max(rootR * 0.22, 6);
    ctx.beginPath();
    ctx.arc(0, 0, boreR, 0, Math.PI * 2);
    ctx.fillStyle = xray ? "transparent" : palette.bgDeep;
    ctx.fill();
    ctx.strokeStyle = opts.hubColor || palette.bordoBright;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Kama yuvası
    ctx.fillStyle = opts.hubColor || palette.bordoBright;
    ctx.fillRect(-3, -boreR - 4, 6, 5);

    ctx.restore();
  }

  function drawCallout(ctx, x1, y1, x2, y2, text, align = "left") {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    const tail = align === "left" ? x2 - 14 : x2 + 14;
    ctx.lineTo(tail, y2);
    ctx.strokeStyle = palette.accentBright;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x1, y1, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = palette.bordoBright;
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = "600 11.5px 'JetBrains Mono', monospace";
    const tw = ctx.measureText(text).width;
    const padX = 7;
    const boxW = tw + padX * 2;
    const boxH = 22;
    const bx = align === "left" ? tail - boxW - 2 : tail + 2;
    const by = y2 - boxH / 2;

    ctx.fillStyle = "rgba(5, 8, 15, 0.9)";
    ctx.strokeStyle = "rgba(125, 211, 252, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.textMain;
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + padX, y2 + 0.5);
    ctx.restore();
  }

  function drawHelicalSpring(ctx, x, yTop, yBottom, width, coils, color, lineW = 4) {
    const h = yBottom - yTop;
    const step = h / (coils * 2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, yTop);
    for (let i = 0; i < coils * 2; i++) {
      const yy = yTop + (i + 0.5) * step;
      const xx = x + (i % 2 === 0 ? -width / 2 : width / 2);
      ctx.lineTo(xx, yy);
    }
    ctx.lineTo(x, yBottom);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    ctx.stroke();
    ctx.restore();
  }

  /* ---------------- 1. ARKA PLAN AMBİYANS CANVAS ---------------- */
  const bgCanvas = document.getElementById("bgCanvas");
  const bgCtx = bgCanvas ? bgCanvas.getContext("2d") : null;
  let particles = [];
  let bgAngle = 0;

  function resizeBg() {
    if (!bgCanvas) return;
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
    particles = Array.from({ length: 42 }, () => ({
      x: Math.random() * bgCanvas.width,
      y: Math.random() * bgCanvas.height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.9 + 0.6,
      bordo: Math.random() > 0.72,
    }));
  }

  function renderBg() {
    if (!bgCtx || !bgCanvas) return;
    const w = bgCanvas.width;
    const h = bgCanvas.height;
    bgCtx.clearRect(0, 0, w, h);

    // Kenar hayalet dişliler
    bgAngle += 0.0022;
    bgCtx.save();
    bgCtx.globalAlpha = 0.1;
    drawGear(bgCtx, w - 70, 140, 20, 118, bgAngle, { xray: true, stroke: palette.accent, hubColor: palette.bordoBright });
    drawGear(bgCtx, 50, h - 120, 16, 95, -bgAngle * 1.25, { xray: true, stroke: palette.bordoBright, hubColor: palette.accent });
    bgCtx.restore();

    // Telemetri parçacıkları ve ince bağlantılar
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = w;
      if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h;
      if (p.y > h) p.y = 0;

      bgCtx.beginPath();
      bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      bgCtx.fillStyle = p.bordo ? palette.bordoBright : palette.accentBright;
      bgCtx.globalAlpha = 0.45;
      bgCtx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 130) {
          bgCtx.beginPath();
          bgCtx.moveTo(p.x, p.y);
          bgCtx.lineTo(q.x, q.y);
          bgCtx.strokeStyle = palette.accent;
          bgCtx.globalAlpha = (1 - dist / 130) * 0.11;
          bgCtx.lineWidth = 1;
          bgCtx.stroke();
        }
      }
    }
    bgCtx.globalAlpha = 1;
  }

  /* ---------------- 2. HERO CANLI GÜÇ AKTARMA CANVAS ---------------- */
  const heroCanvas = document.getElementById("heroMechCanvas");
  const heroCtx = heroCanvas ? heroCanvas.getContext("2d") : null;
  let heroRunning = true;
  let heroTheta = 0;

  const heroRpmEl = document.getElementById("heroRpm");
  const heroStrokeEl = document.getElementById("heroStroke");
  const heroPauseBtn = document.getElementById("heroPauseBtn");
  const heroPauseIcon = document.getElementById("heroPauseIcon");

  if (heroPauseBtn) {
    heroPauseBtn.addEventListener("click", () => {
      heroRunning = !heroRunning;
      if (heroPauseIcon) {
        heroPauseIcon.innerHTML = heroRunning
          ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'
          : '<polygon points="6 4 20 12 6 20 6 4"/>';
      }
    });
  }

  function renderHero() {
    if (!heroCtx || !heroCanvas) return;
    const w = heroCanvas.width;
    const h = heroCanvas.height;
    heroCtx.clearRect(0, 0, w, h);

    if (heroRunning) {
      heroTheta += 0.032;
    }

    // İnce CAD referans halkaları
    heroCtx.save();
    heroCtx.strokeStyle = "rgba(125,211,252,0.08)";
    heroCtx.lineWidth = 1;
    heroCtx.beginPath();
    heroCtx.arc(170, 225, 130, 0, Math.PI * 2);
    heroCtx.stroke();
    heroCtx.beginPath();
    heroCtx.moveTo(0, 225);
    heroCtx.lineTo(w, 225);
    heroCtx.stroke();
    heroCtx.restore();

    // Sol: Eşleşmiş dişli çark çifti (z1=14, z2=21 => r1=56, r2=84)
    const r1 = 56;
    const r2 = 84;
    const g1x = 122;
    const g1y = 186;
    const g2x = g1x + (r1 + r2) * Math.cos(0.42);
    const g2y = g1y + (r1 + r2) * Math.sin(0.42);

    drawGear(heroCtx, g1x, g1y, 14, r1, heroTheta, {
      stroke: palette.accentBright,
      hubColor: palette.bordoBright,
      spokes: 4,
    });

    const phaseOffset = Math.PI / 21;
    drawGear(heroCtx, g2x, g2y, 21, r2, -heroTheta * (14 / 21) + phaseOffset, {
      stroke: palette.bordoBright,
      hubColor: palette.accentBright,
      spokes: 6,
      fillMid: "rgba(42, 14, 24, 0.9)",
    });

    // Sağ: Mini Krank-Biyel & Piston Animasyonu
    const cx = 428;
    const cy = 304;
    const crankR = 46;
    const rodL = 126;
    const angle4 = (heroTheta * 1.1) % (Math.PI * 4);
    const crankA = angle4 - Math.PI / 2;

    const pinX = cx + Math.cos(crankA) * crankR;
    const pinY = cy + Math.sin(crankA) * crankR;
    const dx = pinX - cx;
    const pistonY = pinY - Math.sqrt(Math.max(rodL * rodL - dx * dx, 1));

    // Silindir duvarı
    const cylW = 92;
    const cylTop = 86;
    const cylBottom = 260;

    // Yanma odası ışıması (4 zamanlı)
    let strokeLabel = "EMME";
    let chamberColor = "rgba(56, 189, 248, 0.16)";
    if (angle4 >= Math.PI && angle4 < Math.PI * 2) {
      strokeLabel = "SIKIŞTIRMA";
      chamberColor = "rgba(125, 211, 252, 0.28)";
    } else if (angle4 >= Math.PI * 2 && angle4 < Math.PI * 3) {
      strokeLabel = "İŞ (ATEŞLEME)";
      const flash = Math.max(0, 1 - (angle4 - Math.PI * 2) / 1.4);
      chamberColor = `rgba(196, 43, 87, ${0.22 + flash * 0.62})`;
    } else if (angle4 >= Math.PI * 3) {
      strokeLabel = "EGZOZ";
      chamberColor = "rgba(148, 163, 184, 0.18)";
    }

    heroCtx.fillStyle = chamberColor;
    heroCtx.fillRect(cx - cylW / 2 + 4, cylTop + 4, cylW - 8, Math.max(pistonY - 22 - cylTop, 8));

    heroCtx.strokeStyle = palette.accent;
    heroCtx.lineWidth = 3;
    heroCtx.beginPath();
    heroCtx.moveTo(cx - cylW / 2, cylBottom);
    heroCtx.lineTo(cx - cylW / 2, cylTop);
    heroCtx.lineTo(cx + cylW / 2, cylTop);
    heroCtx.lineTo(cx + cylW / 2, cylBottom);
    heroCtx.stroke();

    // Buji
    heroCtx.fillStyle = "#fff";
    heroCtx.fillRect(cx - 5, cylTop - 16, 10, 20);
    if (angle4 >= Math.PI * 2 && angle4 < Math.PI * 2 + 0.45) {
      heroCtx.beginPath();
      heroCtx.arc(cx, cylTop + 9, 13, 0, Math.PI * 2);
      heroCtx.fillStyle = "rgba(255, 240, 190, 0.9)";
      heroCtx.fill();
    }

    // Piston
    heroCtx.fillStyle = "#121b2b";
    heroCtx.strokeStyle = palette.accentBright;
    heroCtx.lineWidth = 2.2;
    heroCtx.beginPath();
    heroCtx.roundRect(cx - cylW / 2 + 6, pistonY - 24, cylW - 12, 46, 5);
    heroCtx.fill();
    heroCtx.stroke();
    // Segmanlar
    heroCtx.strokeStyle = palette.bordoBright;
    heroCtx.lineWidth = 2;
    heroCtx.beginPath();
    heroCtx.moveTo(cx - cylW / 2 + 9, pistonY - 14);
    heroCtx.lineTo(cx + cylW / 2 - 9, pistonY - 14);
    heroCtx.moveTo(cx - cylW / 2 + 9, pistonY - 7);
    heroCtx.lineTo(cx + cylW / 2 - 9, pistonY - 7);
    heroCtx.stroke();

    // Biyel kolu
    heroCtx.beginPath();
    heroCtx.moveTo(cx, pistonY + 6);
    heroCtx.lineTo(pinX, pinY);
    heroCtx.lineCap = "round";
    heroCtx.strokeStyle = palette.accent;
    heroCtx.lineWidth = 10;
    heroCtx.stroke();
    heroCtx.strokeStyle = "#08101c";
    heroCtx.lineWidth = 4;
    heroCtx.stroke();

    // Krank karşı ağırlık diski
    heroCtx.save();
    heroCtx.translate(cx, cy);
    heroCtx.rotate(crankA);
    heroCtx.beginPath();
    heroCtx.arc(0, 0, 56, 0.7, Math.PI * 2 - 0.7);
    heroCtx.lineTo(0, 0);
    heroCtx.closePath();
    heroCtx.fillStyle = "rgba(139, 30, 63, 0.34)";
    heroCtx.strokeStyle = palette.bordoBright;
    heroCtx.lineWidth = 2;
    heroCtx.fill();
    heroCtx.stroke();
    heroCtx.restore();

    // Krank kolu
    heroCtx.beginPath();
    heroCtx.moveTo(cx, cy);
    heroCtx.lineTo(pinX, pinY);
    heroCtx.strokeStyle = palette.bordoBright;
    heroCtx.lineWidth = 9;
    heroCtx.lineCap = "round";
    heroCtx.stroke();

    // Pim noktaları
    [
      [cx, cy, palette.accentBright],
      [pinX, pinY, "#fff"],
      [cx, pistonY + 6, "#fff"],
    ].forEach(([px, py, c]) => {
      heroCtx.beginPath();
      heroCtx.arc(px, py, 6, 0, Math.PI * 2);
      heroCtx.fillStyle = c;
      heroCtx.fill();
    });

    // Canlı bağlantı çizgisi (şanzıman ekseni simgesi)
    heroCtx.save();
    heroCtx.setLineDash([5, 5]);
    heroCtx.beginPath();
    heroCtx.moveTo(g2x, g2y);
    heroCtx.lineTo(cx, cy);
    heroCtx.strokeStyle = palette.accentBright;
    heroCtx.globalAlpha = 0.55;
    heroCtx.lineWidth = 1.6;
    heroCtx.stroke();
    heroCtx.restore();

    if (heroStrokeEl) heroStrokeEl.textContent = strokeLabel;
    if (heroRpmEl && heroRunning) {
      const fakeRpm = 3580 + Math.round(Math.sin(heroTheta * 0.7) * 45);
      heroRpmEl.textContent = fakeRpm;
    }
  }

  /* ---------------- 3. İNTERAKTİF MAKİNA ELEMANLARI SİMÜLATÖRÜ ---------------- */
  const MECH_DATA = {
    gears: {
      code: "ME-01",
      stageTitle: "Üçlü Düz & Helisel Dişli Çark Treni",
      category: "GÜÇ AKTARMA ELEMANI",
      title: "Dişli Çarklar",
      desc: "Dönme hareketini, devir sayısını ve torku kaymasız olarak belirli bir çevrim oranı ile bir milden diğerine aktaran temel makina elemanlarıdır.",
      formula: "i = z₂ / z₁ = n₁ / n₂ = M₂ / M₁",
      sliderLabel: "Giriş Tahrik Hızı",
      specs: [
        ["Giriş / Ara / Çıkış Diş", "z₁=14 • z₂=22 • z₃=18"],
        ["Toplam Çevrim Oranı", "i = 1.29 (Tork Çarpanı)"],
        ["Tipik Malzeme", "20MnCr5 / 42CrMo4 Çelik"],
        ["Otomotiv Kullanımı", "Şanzıman, Diferansiyel, Direksiyon"],
      ],
      parts: ["Pinyon Dişli (z₁)", "Ara / Avara Dişli (z₂)", "Çıkış Dişlisi (z₃)", "Kama Yuvası", "Taksimat Dairesi"],
    },
    piston: {
      code: "ME-02",
      stageTitle: "4 Zamanlı Krank-Biyel & Piston Mekanizması",
      category: "MOTOR & KİNEMATİK",
      title: "Krank-Biyel & Piston",
      desc: "Yanma sonucu oluşan doğrusal gaz basıncı kuvvetini biyel kolu aracılığıyla krank milinde dairesel torka dönüştüren ana güç mekanizmasıdır.",
      formula: "x(θ) = r·cosθ + √(l² − r²·sin²θ)",
      sliderLabel: "Krank Devir Hızı",
      specs: [
        ["Çevrim Tipi", "4 Zamanlı (720° Krank Açısı)"],
        ["Piston Malzemesi", "AlSi12 Alaşım / Dövme Çelik"],
        ["Biyel Oranı (λ = r/l)", "λ = 0.31 (Düşük Titreşim)"],
        ["Otomotiv Kullanımı", "İçten Yanmalı Motorlar, Kompresör"],
      ],
      parts: ["Piston Kafası", "Kompresyon Segmanları", "Piston Pimi", "Biyel Kolu", "Krank Karşı Ağırlığı", "Buji"],
    },
    bearing: {
      code: "ME-03",
      stageTitle: "Tek Sıralı Sabit Bilyalı Rulman Kesiti",
      category: "YATAKLAMA ELEMANI",
      title: "Bilyalı Rulman",
      desc: "Dönen milleri radyal ve eksenel yükler altında destekleyerek kayma sürtünmesini yuvarlanma sürtünmesine dönüştüren yüksek verimli makina elemanıdır.",
      formula: "ωₖ = (ωᵢ / 2) · (1 − d / Dₘ)",
      sliderLabel: "İç Bilezik Devri",
      specs: [
        ["Yuvarlanma Elemanı", "9 Adet 100Cr6 Çelik Bilya"],
        ["Sürtünme Katsayısı", "μ ≈ 0.0010 – 0.0015"],
        ["Yük Karakteri", "Radyal + Orta Eksenel Yük"],
        ["Otomotiv Kullanımı", "Tekerlek Göbeği, Şanzıman, Alternatör"],
      ],
      parts: ["Dış Bilezik", "İç Bilezik", "Çelik Bilyalar", "Kafes (Ayırıcı)", "Radyal Yük Vektörü"],
    },
    cam: {
      code: "ME-04",
      stageTitle: "Eksantrik Kam Mili & Supap Mekanizması",
      category: "ZAMANLAMA ELEMANI",
      title: "Kam Mili & Supap",
      desc: "Krank milinin yarı hızında dönen eksantrik kam profili sayesinde emme ve egzoz supaplarının açılma miktarını ve süresini hassas şekilde kontrol eder.",
      formula: "nₖₐₘ = nₖᵣₐₙₖ / 2   |   h = Rₘₐₓ − Rₜₑₘₑₗ",
      sliderLabel: "Kam Mili Devri",
      specs: [
        ["Tahrik Oranı", "Krank / Kam = 2 : 1"],
        ["Supap Kaldırma (Lift)", "9.8 mm – 11.5 mm"],
        ["Yay Malzemesi", "SiCr Yay Çeliği (Yorulma Dayanımlı)"],
        ["Otomotiv Kullanımı", "SOHC / DOHC Supap Zamanlama"],
      ],
      parts: ["Kam Lobu", "İtici / Fincan", "Supap Yayı", "Supap Sapı", "Emme Portu"],
    },
    brake: {
      code: "ME-05",
      stageTitle: "Hava Soğutmalı Disk Fren & Kaliper",
      category: "GÜVENLİK & FRENLEME",
      title: "Disk Fren & Kaliper",
      desc: "Hidrolik basınçla balataları dönen diske bastırarak aracın kinetik enerjisini sürtünme yoluyla ısı enerjisine çevirip yavaşlamayı sağlar.",
      formula: "M_f = 2 · μ · Fₙ · rₑ   |   Q = ½ · m · v²",
      sliderLabel: "Disk Hızı / Fren Yükü",
      specs: [
        ["Rotor Tipi", "Ø 320 mm Havalandırmalı & Delikli"],
        ["Kaliper Tipi", "Fırat Bordo 4 Pistonlu Sabit"],
        ["Balata Sürtünme (μ)", "μ = 0.42 – 0.55"],
        ["Otomotiv Kullanımı", "Ön/Arka Tekerlek Fren Sistemleri"],
      ],
      parts: ["Havalandırmalı Rotor", "Soğutma Kanatları", "Fren Kaliperi", "Hidrolik Pistonlar", "Fren Balatası"],
    },
    suspension: {
      code: "ME-06",
      stageTitle: "Helezon Yay & Hidrolik Amortisör Sistemi",
      category: "SÜSPANSİYON & DİNAMİK",
      title: "Yay & Amortisör",
      desc: "Yol pürüzlerinden gelen darbeleri helezon yay ile yutarken, hidrolik amortisör sayesinde serbest titreşimleri hızla sönümleyerek lastiğin yola tutunmasını sağlar.",
      formula: "m·ẍ + c·ẋ + k·x = F(t)",
      sliderLabel: "Yol Uyartım Frekansı",
      specs: [
        ["Yay Sabiti (k)", "48 N/mm (Helisel Yay Çeliği)"],
        ["Sönümleme (c)", "Çift Yönlü Hidrolik Akış"],
        ["Tipik Çalışma Stroğu", "±55 mm – ±85 mm"],
        ["Otomotiv Kullanımı", "MacPherson / Çift Salıncaklı Şasi"],
      ],
      parts: ["Helezon Yay", "Amortisör Silindiri", "Piston Mili", "Hidrolik Akışkan", "Üst Takoz & Teker"],
    },
  };

  const mechCanvas = document.getElementById("mechCanvas");
  const mechCtx = mechCanvas ? mechCanvas.getContext("2d") : null;
  let activeMech = "gears";
  let mechRunning = true;
  let mechXray = false;
  let mechLabels = true;
  let mechSpeed = 60;
  let mechTheta = 0;

  const mechAngleReadout = document.getElementById("mechAngleReadout");
  const mechLiveMetric = document.getElementById("mechLiveMetric");
  const coordX = document.getElementById("coordX");
  const coordY = document.getElementById("coordY");

  if (mechCanvas) {
    mechCanvas.addEventListener("mousemove", (e) => {
      const rect = mechCanvas.getBoundingClientRect();
      const mx = Math.round(((e.clientX - rect.left) / rect.width) * mechCanvas.width);
      const my = Math.round(((e.clientY - rect.top) / rect.height) * mechCanvas.height);
      if (coordX) coordX.textContent = String(mx).padStart(3, "0");
      if (coordY) coordY.textContent = String(my).padStart(3, "0");
    });
  }

  function updateMechPanel(key) {
    const info = MECH_DATA[key];
    if (!info) return;
    document.getElementById("mechCode").textContent = info.code;
    document.getElementById("mechStageTitle").textContent = info.stageTitle;
    document.getElementById("mechCategory").textContent = info.category;
    document.getElementById("mechTitle").textContent = info.title;
    document.getElementById("mechDesc").textContent = info.desc;
    document.getElementById("mechFormula").textContent = info.formula;
    document.getElementById("sliderLabel").textContent = info.sliderLabel;

    const specsEl = document.getElementById("mechSpecs");
    specsEl.innerHTML = info.specs
      .map(([k, v]) => `<div class="spec-row"><span>${k}</span><strong>${v}</strong></div>`)
      .join("");

    const partsEl = document.getElementById("mechParts");
    partsEl.innerHTML = info.parts.map((p) => `<span class="part-chip">${p}</span>`).join("");

    document.querySelectorAll(".mech-tab").forEach((b) => {
      const isActive = b.dataset.mech === key;
      b.classList.toggle("active", isActive);
      b.setAttribute("aria-selected", String(isActive));
    });

    document.querySelectorAll(".element-mini-card").forEach((c) => {
      c.classList.toggle("active", c.dataset.mechJump === key);
    });
  }

  window.otekSelectMech = function (key) {
    activeMech = key;
    mechTheta = 0;
    updateMechPanel(key);
  };

  /* ---- 6 Makina Elemanı Çizim Rutinleri ---- */

  function renderGearsSim(ctx, w, h) {
    const cx = w / 2;
    const cy = h / 2 + 6;
    const z1 = 14, z2 = 22, z3 = 18;
    const m = 6.6;
    const r1 = (z1 * m) / 2;
    const r2 = (z2 * m) / 2;
    const r3 = (z3 * m) / 2;

    const x2 = cx - 6;
    const y2 = cy;
    const x1 = x2 - (r1 + r2);
    const y1 = y2;
    const x3 = x2 + (r2 + r3) * Math.cos(-0.28);
    const y3 = y2 + (r2 + r3) * Math.sin(-0.28);

    const a1 = mechTheta;
    const a2 = -a1 * (z1 / z2) + Math.PI / z2;
    const a3 = -a2 * (z2 / z3) + Math.PI / z3 + 0.14;

    // Eksen çizgisi
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.moveTo(x1 - 70, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3 + 80, y3 - 22);
    ctx.stroke();
    ctx.restore();

    drawGear(ctx, x1, y1, z1, r1, a1, { xray: mechXray, stroke: palette.accentBright, hubColor: palette.bordoBright, spokes: 4 });
    drawGear(ctx, x2, y2, z2, r2, a2, {
      xray: mechXray,
      stroke: palette.bordoBright,
      hubColor: palette.accentBright,
      spokes: 6,
      fillMid: "rgba(42, 14, 24, 0.92)",
    });
    drawGear(ctx, x3, y3, z3, r3, a3, { xray: mechXray, stroke: palette.accent, hubColor: palette.bordoBright, spokes: 5 });

    if (mechLabels) {
      drawCallout(ctx, x1, y1 - r1, x1 - 45, 76, "Pinyon (z₁=14)", "left");
      drawCallout(ctx, x2, y2 + r2, x2, h - 54, "Ara Dişli (z₂=22)", "right");
      drawCallout(ctx, x3, y3 - r3, x3 - 30, 68, "Çıkış Dişlisi (z₃=18)", "right");
    }

    if (mechLiveMetric) mechLiveMetric.textContent = `i = ${(z3 / z1).toFixed(2)}`;
  }

  function renderPistonSim(ctx, w, h) {
    const cx = w / 2;
    const crankY = 338;
    const crankR = 54;
    const rodL = 148;
    const cycle = mechTheta % (Math.PI * 4);
    const a = cycle - Math.PI / 2;

    const pinX = cx + Math.cos(a) * crankR;
    const pinY = crankY + Math.sin(a) * crankR;
    const pistonY = pinY - Math.sqrt(Math.max(rodL * rodL - (pinX - cx) ** 2, 1));

    const cylW = 134;
    const cylTop = 76;
    const cylBottom = 276;

    // 4 Zamanlı renk ve etiket
    let phase = "EMME";
    let chamberFill = "rgba(56, 189, 248, 0.16)";
    if (cycle >= Math.PI && cycle < Math.PI * 2) {
      phase = "SIKIŞTIRMA";
      chamberFill = "rgba(125, 211, 252, 0.34)";
    } else if (cycle >= Math.PI * 2 && cycle < Math.PI * 3) {
      phase = "İŞ / YANMA";
      const glow = Math.max(0, 1 - (cycle - Math.PI * 2) / 1.4);
      chamberFill = `rgba(196, 43, 87, ${0.22 + glow * 0.65})`;
    } else if (cycle >= Math.PI * 3) {
      phase = "EGZOZ";
      chamberFill = "rgba(148, 163, 184, 0.22)";
    }

    // Yanma odası dolumu
    ctx.fillStyle = chamberFill;
    ctx.fillRect(cx - cylW / 2 + 5, cylTop + 4, cylW - 10, Math.max(pistonY - 26 - cylTop, 8));

    // Supap simgeleri
    const intakeOpen = cycle < Math.PI ? Math.sin(cycle) * 14 : 0;
    const exhaustOpen = cycle > Math.PI * 3 ? Math.sin(cycle - Math.PI * 3) * 14 : 0;

    ctx.strokeStyle = palette.accentBright;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cylTop - 22 + intakeOpen);
    ctx.lineTo(cx - 34, cylTop + 4 + intakeOpen);
    ctx.moveTo(cx - 48, cylTop + 4 + intakeOpen);
    ctx.lineTo(cx - 20, cylTop + 4 + intakeOpen);
    ctx.stroke();

    ctx.strokeStyle = palette.bordoBright;
    ctx.beginPath();
    ctx.moveTo(cx + 34, cylTop - 22 + exhaustOpen);
    ctx.lineTo(cx + 34, cylTop + 4 + exhaustOpen);
    ctx.moveTo(cx + 20, cylTop + 4 + exhaustOpen);
    ctx.lineTo(cx + 48, cylTop + 4 + exhaustOpen);
    ctx.stroke();

    // Buji & Kıvılcım
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(cx - 5, cylTop - 28, 10, 32);
    if (cycle >= Math.PI * 2 && cycle < Math.PI * 2 + 0.48) {
      const grad = ctx.createRadialGradient(cx, cylTop + 10, 2, cx, cylTop + 10, 28);
      grad.addColorStop(0, "#fff");
      grad.addColorStop(0.5, palette.bordoBright);
      grad.addColorStop(1, "transparent");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cylTop + 10, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Silindir bloğu duvarları
    ctx.strokeStyle = mechXray ? palette.accentBright : palette.accent;
    ctx.lineWidth = mechXray ? 2.5 : 5;
    ctx.beginPath();
    ctx.moveTo(cx - cylW / 2, cylBottom);
    ctx.lineTo(cx - cylW / 2, cylTop);
    ctx.lineTo(cx + cylW / 2, cylTop);
    ctx.lineTo(cx + cylW / 2, cylBottom);
    ctx.stroke();

    // Piston
    ctx.fillStyle = mechXray ? "rgba(56,189,248,0.12)" : "#131c2e";
    ctx.strokeStyle = palette.accentBright;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cx - cylW / 2 + 8, pistonY - 26, cylW - 16, 54, 6);
    ctx.fill();
    ctx.stroke();

    // 3 Segman
    ctx.strokeStyle = palette.bordoBright;
    ctx.lineWidth = 2.5;
    [-16, -9, -2].forEach((off) => {
      ctx.beginPath();
      ctx.moveTo(cx - cylW / 2 + 12, pistonY + off);
      ctx.lineTo(cx + cylW / 2 - 12, pistonY + off);
      ctx.stroke();
    });

    // Biyel kolu
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, pistonY + 12);
    ctx.lineTo(pinX, pinY);
    ctx.strokeStyle = mechXray ? palette.accentBright : palette.accent;
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = mechXray ? "transparent" : "#070c15";
    ctx.lineWidth = 6;
    ctx.stroke();

    // Krank karşı ağırlığı
    ctx.save();
    ctx.translate(cx, crankY);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.arc(0, 0, 72, 0.72, Math.PI * 2 - 0.72);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = mechXray ? "transparent" : "rgba(139, 30, 63, 0.35)";
    ctx.strokeStyle = palette.bordoBright;
    ctx.lineWidth = 2.5;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Krank kolu
    ctx.beginPath();
    ctx.moveTo(cx, crankY);
    ctx.lineTo(pinX, pinY);
    ctx.strokeStyle = palette.bordoBright;
    ctx.lineWidth = 12;
    ctx.stroke();

    // Pimler
    [
      [cx, pistonY + 12, "#fff"],
      [pinX, pinY, "#fff"],
      [cx, crankY, palette.accentBright],
    ].forEach(([px, py, c]) => {
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    });

    if (mechLabels) {
      drawCallout(ctx, cx, cylTop - 10, cx - 120, 62, "Buji & Yanma Odası", "left");
      drawCallout(ctx, cx + cylW / 2 - 12, pistonY - 12, cx + 140, pistonY - 30, "Piston & Segmanlar", "right");
      drawCallout(ctx, (cx + pinX) / 2, (pistonY + 12 + pinY) / 2, cx - 135, 250, "Biyel Kolu", "left");
      drawCallout(ctx, cx + 48, crankY + 25, cx + 145, 360, "Krank Karşı Ağırlığı", "right");
    }

    if (mechLiveMetric) mechLiveMetric.textContent = phase;
  }

  function renderBearingSim(ctx, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    const outerR = 160;
    const outerInnerR = 132;
    const innerOuterR = 80;
    const innerR = 54;
    const pitchR = (outerInnerR + innerOuterR) / 2;
    const ballR = (outerInnerR - innerOuterR) / 2 - 1;
    const ballCount = 9;

    const omegaInner = mechTheta;
    const omegaCage = omegaInner * (innerOuterR / (innerOuterR + outerInnerR));

    // Dış bilezik
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.arc(cx, cy, outerInnerR, 0, Math.PI * 2, true);
    ctx.fillStyle = mechXray ? "rgba(56,189,248,0.08)" : "rgba(18, 28, 44, 0.96)";
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Kafes halkası
    ctx.beginPath();
    ctx.arc(cx, cy, pitchR, 0, Math.PI * 2);
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = palette.bordoBright;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.setLineDash([]);

    // Çelik Bilyalar
    for (let i = 0; i < ballCount; i++) {
      const a = omegaCage + (i * Math.PI * 2) / ballCount;
      const bx = cx + Math.cos(a) * pitchR;
      const by = cy + Math.sin(a) * pitchR;

      const grad = ctx.createRadialGradient(bx - ballR * 0.3, by - ballR * 0.3, 2, bx, by, ballR);
      if (mechXray) {
        grad.addColorStop(0, "rgba(125,211,252,0.28)");
        grad.addColorStop(1, "rgba(125,211,252,0.05)");
      } else {
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.55, palette.accent);
        grad.addColorStop(1, "#0f172a");
      }

      ctx.beginPath();
      ctx.arc(bx, by, ballR, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = palette.accentBright;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Kendi ekseni etrafında dönüş çizgisi
      const spin = -omegaInner * 1.9 + i;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(spin) * ballR * 0.48, by + Math.sin(spin) * ballR * 0.48);
      ctx.lineTo(bx - Math.cos(spin) * ballR * 0.48, by - Math.sin(spin) * ballR * 0.48);
      ctx.strokeStyle = palette.bordoBright;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // İç bilezik (döner)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(omegaInner);
    ctx.beginPath();
    ctx.arc(0, 0, innerOuterR, 0, Math.PI * 2);
    ctx.arc(0, 0, innerR, 0, Math.PI * 2, true);
    ctx.fillStyle = mechXray ? "rgba(196,43,87,0.12)" : "rgba(48, 16, 28, 0.94)";
    ctx.fill();
    ctx.strokeStyle = palette.bordoBright;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // Dönüş referans işareti
    ctx.fillStyle = palette.accentBright;
    ctx.fillRect(-4, -innerOuterR + 4, 8, innerOuterR - innerR - 8);
    ctx.restore();

    // Radyal yük oku (üstten)
    ctx.save();
    ctx.strokeStyle = palette.bordoBright;
    ctx.fillStyle = palette.bordoBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, 24);
    ctx.lineTo(cx, 58);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 8, 50);
    ctx.lineTo(cx + 8, 50);
    ctx.lineTo(cx, 66);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (mechLabels) {
      drawCallout(ctx, cx - outerR + 10, cy - 68, cx - 220, 96, "Dış Bilezik (Sabit)", "left");
      drawCallout(ctx, cx + pitchR * 0.85, cy - 58, cx + 205, 118, "100Cr6 Bilyalar", "right");
      drawCallout(ctx, cx - innerOuterR + 10, cy + 44, cx - 215, 340, "İç Bilezik (Döner)", "left");
      drawCallout(ctx, cx + pitchR * 0.7, cy + pitchR * 0.7, cx + 200, 355, "Kafes (ωₖ ≈ 0.38·ωᵢ)", "right");
    }

    if (mechLiveMetric) mechLiveMetric.textContent = `ωₖ = ${(omegaCage % (Math.PI * 2)).toFixed(1)} rad`;
  }

  function renderCamSim(ctx, w, h) {
    const cx = w / 2 - 40;
    const camY = 148;
    const baseR = 48;
    const lobeAmp = 34;

    // Kam profili fonksiyonu (yumuşak yumurta lobu)
    const camAngle = mechTheta;
    const lobDir = Math.cos(camAngle);
    const lift = Math.max(0, Math.pow(Math.max(lobDir, 0), 2.2)) * lobeAmp;

    // Emme hava akış parçacıkları
    if (lift > 3) {
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const px = cx + 90 - ((mechTheta * 85 + i * 32) % 140);
        const py = 345 + Math.sin(mechTheta * 4 + i) * 7;
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = palette.accentBright;
        ctx.globalAlpha = 0.75;
        ctx.fill();
      }
      ctx.restore();
    }

    // Kam mili çizimi
    ctx.save();
    ctx.translate(cx, camY);
    ctx.rotate(camAngle - Math.PI / 2);
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const r = baseR + Math.max(0, Math.pow(Math.max(Math.cos(a), 0), 2.2)) * lobeAmp;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = mechXray ? "rgba(56,189,248,0.1)" : "rgba(20, 30, 46, 0.96)";
    ctx.strokeStyle = palette.accentBright;
    ctx.lineWidth = 2.6;
    ctx.fill();
    ctx.stroke();

    // Kam merkezi
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fillStyle = palette.bordo;
    ctx.strokeStyle = palette.bordoBright;
    ctx.lineWidth = 2.2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // İtici / Fincan (Tappet)
    const tappetY = camY + baseR + lift;
    ctx.fillStyle = mechXray ? "rgba(196,43,87,0.12)" : "#1b1420";
    ctx.strokeStyle = palette.bordoBright;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(cx - 34, tappetY, 68, 22, 4);
    ctx.fill();
    ctx.stroke();

    // Supap Yayı
    const springBottom = 312;
    drawHelicalSpring(ctx, cx, tappetY + 22, springBottom, 46, 5, palette.accentBright, 4.2);

    // Sabit yay tablası
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(cx - 46, springBottom, 92, 10);

    // Emme portu kanalı
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + 180, 326);
    ctx.lineTo(cx + 28, 326);
    ctx.moveTo(cx + 180, 372);
    ctx.lineTo(cx + 28, 372);
    ctx.stroke();

    // Supap sapı ve başlığı
    const valveHeadY = 368 + lift;
    ctx.fillStyle = palette.bordoBright;
    ctx.fillRect(cx - 6, tappetY + 18, 12, valveHeadY - (tappetY + 18));
    ctx.beginPath();
    ctx.moveTo(cx - 40, valveHeadY);
    ctx.lineTo(cx + 40, valveHeadY);
    ctx.lineTo(cx + 16, valveHeadY - 14);
    ctx.lineTo(cx - 16, valveHeadY - 14);
    ctx.closePath();
    ctx.fillStyle = palette.bordo;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.6;
    ctx.fill();
    ctx.stroke();

    if (mechLabels) {
      drawCallout(ctx, cx - 42, camY - 26, cx - 155, 76, "Eksantrik Kam Lobu", "left");
      drawCallout(ctx, cx + 34, tappetY + 11, cx + 150, 212, "İtici / Fincan", "right");
      drawCallout(ctx, cx - 24, (tappetY + springBottom) / 2, cx - 145, 272, "Supap Yayı", "left");
      drawCallout(ctx, cx + 32, valveHeadY - 4, cx + 150, 392, "Supap Başlığı", "right");
    }

    if (mechLiveMetric) mechLiveMetric.textContent = `Lift: ${(lift * 0.32).toFixed(1)} mm`;
  }

  function renderBrakeSim(ctx, w, h) {
    const cx = w / 2 - 20;
    const cy = h / 2;
    const discR = 160;
    const heat = Math.min(1, mechSpeed / 140);

    // Dönen fren diski
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(mechTheta * 1.15);

    const discGrad = ctx.createRadialGradient(0, 0, 58, 0, 0, discR);
    discGrad.addColorStop(0, "#101622");
    discGrad.addColorStop(0.55, mechXray ? "rgba(56,189,248,0.08)" : `rgba(${Math.round(45 + heat * 150)}, ${Math.round(52 - heat * 10)}, ${Math.round(70 - heat * 15)}, 0.92)`);
    discGrad.addColorStop(1, "#0d131d");

    ctx.beginPath();
    ctx.arc(0, 0, discR, 0, Math.PI * 2);
    ctx.fillStyle = discGrad;
    ctx.fill();
    ctx.strokeStyle = heat > 0.65 ? palette.bordoBright : palette.accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Termal ışıma halkası
    ctx.beginPath();
    ctx.arc(0, 0, 122, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(196, 43, 87, ${0.15 + heat * 0.55})`;
    ctx.lineWidth = 42;
    ctx.stroke();

    // Havalandırma kanalları & çapraz delikler
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      for (let k = 0; k < 3; k++) {
        const rr = 96 + k * 21;
        const aa = a + k * 0.08;
        ctx.beginPath();
        ctx.arc(Math.cos(aa) * rr, Math.sin(aa) * rr, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = palette.bgDeep;
        ctx.fill();
        ctx.strokeStyle = palette.accentBright;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Bijon göbeği
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fillStyle = "#090f1a";
    ctx.fill();
    ctx.strokeStyle = palette.accentBright;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 38, Math.sin(a) * 38, 7, 0, Math.PI * 2);
      ctx.fillStyle = palette.accent;
      ctx.fill();
    }
    ctx.restore();

    // Bordo Sabit Kaliper (sağ üstte)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, discR + 18, -0.78, 0.55);
    ctx.arc(cx, cy, discR - 54, 0.55, -0.78, true);
    ctx.closePath();
    ctx.fillStyle = mechXray ? "rgba(196,43,87,0.22)" : palette.bordo;
    ctx.fill();
    ctx.strokeStyle = palette.bordoBright;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Kaliper hidrolik pistonları
    [-0.42, 0.14].forEach((pa) => {
      const px = cx + Math.cos(pa) * (discR - 14);
      const py = cy + Math.sin(pa) * (discR - 14);
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(5,8,15,0.65)";
      ctx.strokeStyle = "#ffdce7";
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();

    if (mechLabels) {
      drawCallout(ctx, cx - 105, cy - 95, cx - 220, 88, "Delikli Fren Rotörü", "left");
      drawCallout(ctx, cx + 145, cy - 58, cx + 220, 82, "4 Pistonlu Bordo Kaliper", "right");
      drawCallout(ctx, cx - 40, cy, cx - 210, 352, "5x Bijon Göbeği", "left");
    }

    const tempC = Math.round(85 + heat * 540);
    if (mechLiveMetric) mechLiveMetric.textContent = `${tempC} °C`;
  }

  function renderSuspensionSim(ctx, w, h) {
    const cx = w / 2;
    const roadY = 398;

    // Yol yüzeyi profili (tümsekli)
    const bump = Math.sin(mechTheta * 1.45) * 28 + Math.sin(mechTheta * 2.9) * 8;
    const topAnchor = 68;
    const wheelY = 326 - bump;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(40, roadY);
    for (let x = 40; x <= w - 40; x += 12) {
      const dist = (x - cx) * 0.025;
      const wave = Math.sin(dist - mechTheta * 1.45) * 16 + Math.sin(dist * 2 - mechTheta * 2.9) * 5;
      ctx.lineTo(x, roadY - wave);
    }
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Üst şasi bağlantı takozu
    ctx.fillStyle = palette.bordo;
    ctx.strokeStyle = palette.bordoBright;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 78, topAnchor - 18, 156, 22, 6);
    ctx.fill();
    ctx.stroke();

    // Amortisör silindiri (alt tüp - Bordo)
    const cylTop = wheelY - 126;
    const cylBottom = wheelY - 24;
    ctx.fillStyle = mechXray ? "rgba(196,43,87,0.16)" : "rgba(139, 30, 63, 0.52)";
    ctx.strokeStyle = palette.bordoBright;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(cx - 20, cylTop, 40, cylBottom - cylTop, 6);
    ctx.fill();
    ctx.stroke();

    // Amortisör krom piston mili (üst)
    ctx.fillStyle = palette.accentBright;
    ctx.fillRect(cx - 6, topAnchor + 4, 12, cylTop + 44 - topAnchor);

    // Helezon yay (yayılma/sıkışma)
    drawHelicalSpring(ctx, cx, topAnchor + 14, cylBottom - 16, 86, 7, palette.accentBright, 6.2);

    // Alt tekerlek taşıyıcı / salıncak simgesi
    ctx.fillStyle = "#101828";
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cx - 70, wheelY - 24, 140, 20, 6);
    ctx.fill();
    ctx.stroke();

    // Tekerlek kesiti (yanak)
    ctx.beginPath();
    ctx.arc(cx, wheelY + 26, 46, Math.PI * 0.9, Math.PI * 2.1);
    ctx.strokeStyle = palette.textMuted;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, wheelY + 26, 16, 0, Math.PI * 2);
    ctx.fillStyle = palette.bordoBright;
    ctx.fill();

    if (mechLabels) {
      drawCallout(ctx, cx - 50, topAnchor, cx - 190, 68, "Üst Şasi Takozu", "left");
      drawCallout(ctx, cx + 44, (topAnchor + cylBottom) / 2, cx + 170, 175, "Helezon Yay (k=48 N/mm)", "right");
      drawCallout(ctx, cx - 20, (cylTop + cylBottom) / 2, cx - 180, 265, "Hidrolik Amortisör", "left");
      drawCallout(ctx, cx + 68, wheelY - 12, cx + 170, 326, "Salıncak & Taşıyıcı", "right");
    }

    if (mechLiveMetric) mechLiveMetric.textContent = `Strok: ${bump >= 0 ? "+" : ""}${Math.round(bump * 1.4)} mm`;
  }

  function renderMechLab() {
    if (!mechCtx || !mechCanvas) return;
    const w = mechCanvas.width;
    const h = mechCanvas.height;
    mechCtx.clearRect(0, 0, w, h);

    if (mechRunning) {
      mechTheta += (mechSpeed / 100) * 0.042;
    }

    switch (activeMech) {
      case "gears":
        renderGearsSim(mechCtx, w, h);
        break;
      case "piston":
        renderPistonSim(mechCtx, w, h);
        break;
      case "bearing":
        renderBearingSim(mechCtx, w, h);
        break;
      case "cam":
        renderCamSim(mechCtx, w, h);
        break;
      case "brake":
        renderBrakeSim(mechCtx, w, h);
        break;
      case "suspension":
        renderSuspensionSim(mechCtx, w, h);
        break;
    }

    if (mechAngleReadout) {
      const deg = Math.round(((mechTheta * 180) / Math.PI) % 360);
      mechAngleReadout.textContent = `${deg}°`;
    }
  }

  // Kontroller
  const rpmSlider = document.getElementById("rpmSlider");
  const rpmSliderValue = document.getElementById("rpmSliderValue");
  const heroRpmBar = document.getElementById("heroRpmBar");
  const heroSpeedPct = document.getElementById("heroSpeedPct");

  if (rpmSlider) {
    rpmSlider.addEventListener("input", () => {
      mechSpeed = Number(rpmSlider.value);
      if (rpmSliderValue) rpmSliderValue.textContent = `${mechSpeed}%`;
      if (heroSpeedPct) heroSpeedPct.textContent = `${Math.min(100, Math.round((mechSpeed / 150) * 100))}%`;
      if (heroRpmBar) heroRpmBar.style.width = `${Math.min(100, Math.round((mechSpeed / 150) * 100))}%`;
    });
  }

  const playPauseBtn = document.getElementById("playPauseBtn");
  const playPauseText = document.getElementById("playPauseText");
  const playPauseSvg = document.getElementById("playPauseSvg");

  if (playPauseBtn) {
    playPauseBtn.addEventListener("click", () => {
      mechRunning = !mechRunning;
      playPauseBtn.classList.toggle("active", mechRunning);
      if (playPauseText) playPauseText.textContent = mechRunning ? "Duraklat" : "Oynat";
      if (playPauseSvg) {
        playPauseSvg.innerHTML = mechRunning
          ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'
          : '<polygon points="6 4 20 12 6 20 6 4"/>';
      }
    });
  }

  const xrayBtn = document.getElementById("xrayBtn");
  if (xrayBtn) {
    xrayBtn.addEventListener("click", () => {
      mechXray = !mechXray;
      xrayBtn.classList.toggle("active", mechXray);
    });
  }

  const labelsBtn = document.getElementById("labelsBtn");
  if (labelsBtn) {
    labelsBtn.addEventListener("click", () => {
      mechLabels = !mechLabels;
      labelsBtn.classList.toggle("active", mechLabels);
    });
  }

  document.querySelectorAll(".mech-tab").forEach((btn) => {
    btn.addEventListener("click", () => window.otekSelectMech(btn.dataset.mech));
  });

  document.querySelectorAll("[data-mech-jump]").forEach((card) => {
    card.addEventListener("click", () => {
      window.otekSelectMech(card.dataset.mechJump);
      document.getElementById("makina-elemanlari")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  /* ---------------- ANA ANİMASYON DÖNGÜSÜ ---------------- */
  resizeBg();
  window.addEventListener("resize", resizeBg);
  updateMechPanel("gears");

  function loop() {
    renderBg();
    renderHero();
    renderMechLab();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
