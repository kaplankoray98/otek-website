/* =====================================================================
   OTEK — Fırat Üniversitesi Otomotiv ve Teknoloji Topluluğu
   Etkileşim, Tema Yönetimi ve Tam Admin CMS (IndexedDB v2)
   ===================================================================== */

(function () {
  "use strict";

  const THEME_LABELS = {
    "ice-blue": "Buz Mavisi",
    "firat-bordo": "Fırat Bordo",
    "carbon-tech": "Karbon Teknik",
  };

  const CATEGORY_LABELS = {
    ev: "Elektrikli Araç",
    powertrain: "Güç Aktarma",
    chassis: "Şasi & Fren",
    autonomous: "Otonom & Yazılım",
  };

  // Yerel demo yönetici bilgileri (canlı yayında sunucu taraflı auth ile değiştirilmelidir)
  const ADMIN_USER = "otek_admin";
  const ADMIN_PASS = "otek2026";
  const SESSION_KEY = "otek-admin-logged-in";

  /* ---------------- YARDIMCILAR ---------------- */
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatBytes(bytes) {
    if (!bytes) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function getInitials(name) {
    return String(name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || "")
      .join("");
  }

  function uid(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  function triggerBlobDownload(fileObj) {
    const blob =
      fileObj.blob instanceof Blob
        ? fileObj.blob
        : new Blob([fileObj.blob], { type: fileObj.type || "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileObj.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /* ---------------- TEMA DEĞİŞTİRİCİ ---------------- */
  function applyTheme(themeKey) {
    if (!THEME_LABELS[themeKey]) themeKey = "ice-blue";
    document.documentElement.setAttribute("data-theme", themeKey);

    try {
      localStorage.setItem("otek-theme", themeKey);
    } catch (_) {}

    const heroThemeName = document.getElementById("heroThemeName");
    if (heroThemeName) heroThemeName.textContent = THEME_LABELS[themeKey];

    document.querySelectorAll(".theme-dot").forEach((dot) => {
      dot.classList.toggle("active", dot.dataset.setTheme === themeKey);
    });

    document.querySelectorAll(".theme-card").forEach((card) => {
      const isAct = card.dataset.setTheme === themeKey;
      card.classList.toggle("active", isAct);
      const lbl = card.querySelector(".theme-active-label");
      if (lbl) lbl.textContent = isAct ? "Aktif Tema" : "Uygula";
    });

    if (typeof window.otekRefreshPalette === "function") {
      requestAnimationFrame(() => window.otekRefreshPalette());
    }
  }

  document.querySelectorAll("[data-set-theme]").forEach((el) => {
    el.addEventListener("click", () => applyTheme(el.dataset.setTheme));
  });

  let savedTheme = "ice-blue";
  try {
    savedTheme = localStorage.getItem("otek-theme") || "ice-blue";
  } catch (_) {}
  applyTheme(savedTheme);

  /* ---------------- NAVİGASYON & KAYDIRMA ---------------- */
  const navbar = document.getElementById("navbar");
  const scrollProgress = document.getElementById("scrollProgress");
  const navLinks = document.getElementById("navLinks");
  const menuToggle = document.getElementById("menuToggle");

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const sections = Array.from(document.querySelectorAll("main section[id]"));
  const navAnchors = Array.from(document.querySelectorAll(".nav-link"));

  window.addEventListener(
    "scroll",
    () => {
      const sy = window.scrollY;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollProgress) {
        const pct = docH > 0 ? Math.min(100, (sy / docH) * 100) : 0;
        scrollProgress.style.width = `${pct}%`;
      }
      if (navbar) {
        navbar.classList.toggle("scrolled", sy > 36);
      }

      let currentId = "hero";
      sections.forEach((sec) => {
        if (sy >= sec.offsetTop - 160) currentId = sec.id;
      });
      navAnchors.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${currentId}`);
      });
    },
    { passive: true }
  );

  /* ---------------- SCROLL REVEAL & SAYAÇLAR ---------------- */
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.03, rootMargin: "0px 0px -20px 0px" }
  );

  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

  let countersAnimated = false;
  function applyStatsToDom(stats, animate = false) {
    stats.forEach((s, i) => {
      const numEl = document.getElementById(`statVal${i}`);
      const labelEl = document.getElementById(`statLabel${i}`);
      if (labelEl) labelEl.textContent = s.label;
      if (!numEl) return;
      numEl.dataset.target = String(s.value);
      numEl.dataset.suffix = s.suffix || "";

      if (animate) {
        const target = Number(s.value) || 0;
        const suffix = s.suffix || "";
        const duration = 1000;
        const start = performance.now();
        function tick(now) {
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          numEl.textContent = Math.round(eased * target) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      } else {
        numEl.textContent = `${s.value}${s.suffix || ""}`;
      }
    });
  }

  /* ---------------- INDEXEDDB V2 VERİ KATMANI ---------------- */
  const DB_NAME = "otek_projects_db";
  const DB_VERSION = 2;

  const DEFAULT_UNITS = [
    {
      id: "unit_seed_1",
      title: "Güç Aktarma & Motor Birimi",
      desc: "İçten yanmalı motorlar, dişli kutuları, kavramalar, şaftlar ve batarya/e-motor sistemleri.",
      createdAt: 1,
    },
    {
      id: "unit_seed_2",
      title: "Şasi, Süspansiyon & Fren Birimi",
      desc: "Mukavemet analizi, geometrik tasarım, yay-amortisör ayarı, rulman seçimi ve frenleme.",
      createdAt: 2,
    },
    {
      id: "unit_seed_3",
      title: "Elektronik, Telemetri & Otonom",
      desc: "ECU kalibrasyonu, BMS, CAN-Bus ağları, gömülü sistemler ve otonom sürüş algoritmaları.",
      createdAt: 3,
    },
    {
      id: "unit_seed_4",
      title: "Aerodinamik & Kompozit İmalat",
      desc: "CFD akış analizleri, karbon fiber kalıplama, difüzör ve kanat profili optimizasyonu.",
      createdAt: 4,
    },
  ];

  const DEFAULT_EVENTS = [
    {
      id: "evt_seed_1",
      day: "16",
      month: "OCA",
      tag: "UYGULAMALI ATÖLYE",
      title: "Motor Söküm-Takım & Krank-Biyel İncelemesi",
      location: "Teknoloji Fakültesi Otomotiv Laboratuvarı • 14:00",
      tone: "ice",
      posterDataUrl: "",
      attachment: null,
      createdAt: 1,
    },
    {
      id: "evt_seed_2",
      day: "24",
      month: "OCA",
      tag: "CAD / CAE",
      title: "SolidWorks & ANSYS ile Dişli Çark Gerilme Analizi",
      location: "Mühendislik Fakültesi Bilgisayar Lab 2 • 16:30",
      tone: "bordo",
      posterDataUrl: "",
      attachment: null,
      createdAt: 2,
    },
    {
      id: "evt_seed_3",
      day: "06",
      month: "ŞUB",
      tag: "ZİRVE",
      title: "Fırat Otomotiv & Elektrikli Araç Teknolojileri Günü",
      location: "Atatürk Kültür Merkezi Konferans Salonu • 10:00",
      tone: "ice",
      posterDataUrl: "",
      attachment: null,
      createdAt: 3,
    },
    {
      id: "evt_seed_4",
      day: "19",
      month: "ŞUB",
      tag: "SAHA & TEST",
      title: "EV-01 Şasi, Fren ve Süspansiyon Dinamik Testi",
      location: "Fırat Üniversitesi Kampüs Test Alanı • 13:00",
      tone: "bordo",
      posterDataUrl: "",
      attachment: null,
      createdAt: 4,
    },
  ];

  const DEFAULT_STATS = [
    { value: 420, suffix: "+", label: "Aktif Mühendis Adayı Üye" },
    { value: 18, suffix: "", label: "Ar-Ge ve Prototip Projesi" },
    { value: 6, suffix: "", label: "Aktif Yarışma Takımı" },
    { value: 35, suffix: "+", label: "Yıllık Atölye & Teknik Seminer" },
  ];

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("Tarayıcı IndexedDB desteklemiyor."));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        ["projects", "members", "units", "events", "applications"].forEach((name) => {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath: "id" });
          }
        });
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbGetAll(storeName) {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readonly");
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return [];
    }
  }

  async function dbGet(storeName, key) {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readonly");
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return undefined;
    }
  }

  async function dbPut(storeName, value) {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function dbDelete(storeName, key) {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function ensureSeeded() {
    try {
      const flag = await dbGet("settings", "seeded_v2");
      if (flag && flag.value) return;

      const existingUnits = await dbGetAll("units");
      if (existingUnits.length === 0) {
        for (const u of DEFAULT_UNITS) await dbPut("units", u);
      }

      const existingEvents = await dbGetAll("events");
      if (existingEvents.length === 0) {
        for (const e of DEFAULT_EVENTS) await dbPut("events", e);
      }

      const existingStats = await dbGet("settings", "stats");
      if (!existingStats) {
        await dbPut("settings", { key: "stats", value: DEFAULT_STATS });
      }

      await dbPut("settings", { key: "seeded_v2", value: true });
    } catch (_) {}
  }

  /* ---------------- DURUM (STATE) ---------------- */
  let state = {
    projects: [],
    members: [],
    units: DEFAULT_UNITS.slice(),
    events: DEFAULT_EVENTS.slice(),
    applications: [],
    stats: DEFAULT_STATS.slice(),
  };

  let activeFilter = "all";
  let pendingFiles = [];

  /* ---------------- DOM REFERANSLARI ---------------- */
  const adminTriggerBtn = document.getElementById("adminTriggerBtn");
  const adminTriggerText = document.getElementById("adminTriggerText");
  const emptyAdminBtn = document.getElementById("emptyAdminBtn");
  const emptyAdminBtnText = document.getElementById("emptyAdminBtnText");
  const membersAdminBtn = document.getElementById("membersAdminBtn");
  const footerAdminBtn = document.getElementById("footerAdminBtn");

  const detailModal = document.getElementById("projectModal");
  const detailModalClose = document.getElementById("modalClose");
  const adminLoginModal = document.getElementById("adminLoginModal");
  const adminLoginClose = document.getElementById("adminLoginClose");
  const adminPanelModal = document.getElementById("adminPanelModal");
  const adminPanelClose = document.getElementById("adminPanelClose");

  function isAdminLoggedIn() {
    try {
      return sessionStorage.getItem(SESSION_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function updateAdminUiState() {
    const logged = isAdminLoggedIn();
    if (adminTriggerBtn) adminTriggerBtn.classList.toggle("logged-in", logged);
    if (adminTriggerText) adminTriggerText.textContent = logged ? "Panel" : "Admin";
    if (emptyAdminBtnText) emptyAdminBtnText.textContent = logged ? "Yeni Proje & Dosya Ekle" : "Admin Girişi Yap";
  }

  function setModalLock() {
    const anyOpen =
      (detailModal && !detailModal.hidden) ||
      (adminLoginModal && !adminLoginModal.hidden) ||
      (adminPanelModal && !adminPanelModal.hidden);
    document.body.style.overflow = anyOpen ? "hidden" : "";
  }

  function switchAdminTab(tabKey) {
    document.querySelectorAll(".admin-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.adminTab === tabKey);
    });
    document.querySelectorAll(".admin-tab-pane").forEach((pane) => {
      pane.classList.toggle("active", pane.dataset.adminPane === tabKey);
    });
  }

  function openAdminFlow(initialTab = "projects") {
    switchAdminTab(initialTab);
    if (isAdminLoggedIn()) {
      renderAllAdminLists();
      populateStatsForm();
      if (adminPanelModal) adminPanelModal.hidden = false;
    } else {
      const fb = document.getElementById("adminLoginFeedback");
      if (fb) fb.textContent = "";
      adminLoginModal.dataset.targetTab = initialTab;
      if (adminLoginModal) adminLoginModal.hidden = false;
    }
    setModalLock();
  }

  function closeAllModals() {
    if (detailModal) detailModal.hidden = true;
    if (adminLoginModal) adminLoginModal.hidden = true;
    if (adminPanelModal) adminPanelModal.hidden = true;
    setModalLock();
  }

  /* ---------------- RENDER FONKSİYONLARI ---------------- */
  function renderBlueprintPlaceholder(cat) {
    const accent = cat === "powertrain" || cat === "autonomous" ? "var(--bordo-bright)" : "var(--accent-bright)";
    return `<svg viewBox="0 0 320 160" fill="none" class="proj-svg" aria-hidden="true">
      <circle cx="160" cy="80" r="42" stroke="${accent}" stroke-width="2" stroke-dasharray="8 5" opacity="0.7"/>
      <circle cx="160" cy="80" r="18" stroke="var(--accent)" stroke-width="2"/>
      <line x1="80" y1="80" x2="240" y2="80" stroke="var(--text-dim)" stroke-width="1" stroke-dasharray="4 4"/>
    </svg>`;
  }

  function renderProjectsGrid() {
    const grid = document.getElementById("projectsGrid");
    const empty = document.getElementById("projectsEmpty");
    if (!grid || !empty) return;

    const filtered = state.projects.filter((p) => activeFilter === "all" || p.cat === activeFilter);
    if (filtered.length === 0) {
      grid.innerHTML = "";
      empty.hidden = false;
      empty.classList.add("visible");
      return;
    }

    empty.hidden = true;
    grid.innerHTML = filtered
      .map((p) => {
        const catLabel = CATEGORY_LABELS[p.cat] || p.cat;
        const badgeCls = p.cat === "powertrain" || p.cat === "autonomous" ? "project-badge badge-bordo" : "project-badge";
        const fileCount = Array.isArray(p.files) ? p.files.length : 0;
        const coverMarkup = p.coverDataUrl
          ? `<img src="${p.coverDataUrl}" alt="${escapeHtml(p.title)}" class="project-cover-img" />`
          : renderBlueprintPlaceholder(p.cat);
        const specsMarkup =
          Array.isArray(p.specs) && p.specs.length > 0
            ? `<div class="project-meta">${p.specs
                .slice(0, 2)
                .map(([k, v]) => `<span><strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}</span>`)
                .join("")}</div>`
            : "";

        return `<article class="project-card" data-cat="${escapeHtml(p.cat)}">
          <div class="project-visual">
            ${coverMarkup}
            <span class="${badgeCls}">${escapeHtml(catLabel)}</span>
            ${fileCount > 0 ? `<span class="project-file-count">${fileCount} dosya</span>` : ""}
          </div>
          <div class="project-body">
            <h3>${escapeHtml(p.title)}</h3>
            <p>${escapeHtml(p.desc)}</p>
            ${specsMarkup}
            <button type="button" class="project-link" data-open-proj="${escapeHtml(p.id)}">Teknik Detay →</button>
          </div>
        </article>`;
      })
      .join("");

    grid.querySelectorAll("[data-open-proj]").forEach((btn) => {
      btn.addEventListener("click", () => openProjectDetail(btn.dataset.openProj));
    });
  }

  function renderUnits() {
    const list = document.getElementById("teamsList");
    if (!list) return;
    if (state.units.length === 0) {
      list.innerHTML = `<div class="team-item"><div><h4>Henüz birim eklenmedi</h4><p>Admin panelindeki Teknik Birimler sekmesinden ekleyebilirsiniz.</p></div></div>`;
      return;
    }
    list.innerHTML = state.units
      .map(
        (u, idx) => `<div class="team-item">
          <div class="team-num">${String(idx + 1).padStart(2, "0")}</div>
          <div>
            <h4>${escapeHtml(u.title)}</h4>
            <p>${escapeHtml(u.desc)}</p>
          </div>
        </div>`
      )
      .join("");
  }

  function renderEvents() {
    const list = document.getElementById("eventsList");
    if (!list) return;
    if (state.events.length === 0) {
      list.innerHTML = `<div class="event-card"><div class="event-body"><h4>Planlanmış etkinlik bulunmuyor</h4><p>Admin panelindeki Etkinlikler sekmesinden yeni etkinlik ve afiş yükleyebilirsiniz.</p></div></div>`;
      return;
    }
    list.innerHTML = state.events
      .map((ev) => {
        const dateCls = ev.tone === "bordo" ? "event-date event-date-bordo" : "event-date";
        const hasExtra = Boolean(ev.posterDataUrl || ev.attachment);
        return `<div class="event-card">
          <div class="${dateCls}">
            <strong>${escapeHtml(ev.day)}</strong>
            <span>${escapeHtml(ev.month).toUpperCase()}</span>
          </div>
          <div class="event-body">
            <span class="event-tag">${escapeHtml(ev.tag)}</span>
            <h4>${escapeHtml(ev.title)}</h4>
            <p>${escapeHtml(ev.location)}</p>
          </div>
          ${hasExtra ? `<button type="button" class="event-detail-btn" data-open-event="${escapeHtml(ev.id)}">Afiş / Ek</button>` : ""}
        </div>`;
      })
      .join("");

    list.querySelectorAll("[data-open-event]").forEach((btn) => {
      btn.addEventListener("click", () => openEventDetail(btn.dataset.openEvent));
    });
  }

  function renderMembers() {
    const grid = document.getElementById("membersGrid");
    const empty = document.getElementById("membersEmpty");
    if (!grid || !empty) return;

    const logged = isAdminLoggedIn();
    if (state.members.length === 0) {
      grid.innerHTML = "";
      empty.hidden = false;
      empty.classList.add("visible");
      return;
    }

    empty.hidden = true;
    grid.innerHTML = state.members
      .map((m) => {
        const avatar = m.photoDataUrl
          ? `<img src="${m.photoDataUrl}" alt="${escapeHtml(m.name)}" />`
          : `<span>${escapeHtml(getInitials(m.name))}</span>`;
        const editBadge = logged
          ? `<button type="button" class="member-card-edit-btn" data-quick-edit-member="${escapeHtml(m.id)}" title="Fotoğrafı / bilgileri düzenle" aria-label="Düzenle">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            </button>`
          : "";
        return `<article class="member-card">
          ${editBadge}
          <div class="member-avatar">${avatar}</div>
          <h4>${escapeHtml(m.name)}</h4>
          <span class="member-role">${escapeHtml(m.role)}</span>
          <span class="member-unit">${escapeHtml(m.unit)}</span>
          ${m.dept ? `<span class="member-meta">${escapeHtml(m.dept)}</span>` : ""}
          ${m.contact ? `<span class="member-meta">${escapeHtml(m.contact)}</span>` : ""}
        </article>`;
      })
      .join("");

    grid.querySelectorAll("[data-quick-edit-member]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openAdminFlow("members");
        startEditMember(btn.dataset.quickEditMember);
      });
    });
  }

  /* ---------------- DETAY MODALI (PROJE & ETKİNLİK) ---------------- */
  function openProjectDetail(id) {
    const data = state.projects.find((p) => p.id === id);
    if (!data || !detailModal) return;

    const coverWrap = document.getElementById("modalCoverWrap");
    const coverImg = document.getElementById("modalCoverImg");
    if (data.coverDataUrl) {
      coverImg.src = data.coverDataUrl;
      coverWrap.hidden = false;
    } else {
      coverWrap.hidden = true;
    }

    document.getElementById("modalCategory").textContent = CATEGORY_LABELS[data.cat] || data.cat;
    document.getElementById("modalTitle").textContent = data.title;
    document.getElementById("modalDesc").textContent = data.desc;

    document.getElementById("modalSpecs").innerHTML = (data.specs || [])
      .map(([k, v]) => `<div class="spec-row"><span>${escapeHtml(k)}</span><strong>${escapeHtml(v)}</strong></div>`)
      .join("");

    const elementsWrap = document.getElementById("modalElementsWrap");
    const partsEl = document.getElementById("modalParts");
    if (Array.isArray(data.elements) && data.elements.length > 0) {
      elementsWrap.hidden = false;
      partsEl.innerHTML = data.elements.map((p) => `<span class="part-chip">${escapeHtml(p)}</span>`).join("");
    } else {
      elementsWrap.hidden = true;
      partsEl.innerHTML = "";
    }

    renderModalFiles(data.files || []);
    detailModal.hidden = false;
    setModalLock();
  }

  function openEventDetail(id) {
    const ev = state.events.find((x) => x.id === id);
    if (!ev || !detailModal) return;

    const coverWrap = document.getElementById("modalCoverWrap");
    const coverImg = document.getElementById("modalCoverImg");
    if (ev.posterDataUrl) {
      coverImg.src = ev.posterDataUrl;
      coverWrap.hidden = false;
    } else {
      coverWrap.hidden = true;
    }

    document.getElementById("modalCategory").textContent = ev.tag;
    document.getElementById("modalTitle").textContent = ev.title;
    document.getElementById("modalDesc").textContent = `${ev.day} ${ev.month} • ${ev.location}`;
    document.getElementById("modalSpecs").innerHTML = "";
    document.getElementById("modalElementsWrap").hidden = true;

    renderModalFiles(ev.attachment ? [ev.attachment] : []);
    detailModal.hidden = false;
    setModalLock();
  }

  function renderModalFiles(files) {
    const filesWrap = document.getElementById("modalFilesWrap");
    const filesEl = document.getElementById("modalFiles");
    if (!files || files.length === 0) {
      filesWrap.hidden = true;
      filesEl.innerHTML = "";
      return;
    }
    filesWrap.hidden = false;
    filesEl.innerHTML = "";
    files.forEach((f) => {
      const row = document.createElement("div");
      row.className = "modal-file-item";
      row.innerHTML = `<div class="modal-file-meta">
        <span class="modal-file-name">${escapeHtml(f.name)}</span>
        <span class="modal-file-size">${formatBytes(f.size)}</span>
      </div>`;
      const dlBtn = document.createElement("button");
      dlBtn.type = "button";
      dlBtn.className = "modal-file-dl";
      dlBtn.textContent = "İndir";
      dlBtn.addEventListener("click", () => triggerBlobDownload(f));
      row.appendChild(dlBtn);
      filesEl.appendChild(row);
    });
  }

  /* ---------------- ADMIN LİSTELERİ ---------------- */
  function renderAllAdminLists() {
    // 1. Projeler
    document.getElementById("adminProjCount").textContent = String(state.projects.length);
    const pList = document.getElementById("adminProjectList");
    if (state.projects.length === 0) {
      pList.innerHTML = `<div class="admin-empty-list">Henüz ekli proje yok.</div>`;
    } else {
      pList.innerHTML = state.projects
        .map(
          (p) => `<div class="admin-project-item">
            <div class="admin-project-info">
              <strong>${escapeHtml(p.title)}</strong>
              <span>${escapeHtml(CATEGORY_LABELS[p.cat] || p.cat)} • ${(p.files || []).length} dosya</span>
            </div>
            <button type="button" class="admin-del-btn" data-del-store="projects" data-del-id="${escapeHtml(p.id)}">Sil</button>
          </div>`
        )
        .join("");
    }

    // 2. Ekip Üyeleri
    document.getElementById("adminMemberCount").textContent = String(state.members.length);
    const mList = document.getElementById("adminMemberList");
    if (state.members.length === 0) {
      mList.innerHTML = `<div class="admin-empty-list">Henüz ekip üyesi eklenmedi.</div>`;
    } else {
      mList.innerHTML = state.members
        .map((m) => {
          const thumb = m.photoDataUrl
            ? `<img src="${m.photoDataUrl}" alt="${escapeHtml(m.name)}" />`
            : `<span>${escapeHtml(getInitials(m.name))}</span>`;
          return `<div class="admin-project-item">
            <div class="admin-member-row-left">
              <div class="admin-member-thumb">${thumb}</div>
              <div class="admin-project-info">
                <strong>${escapeHtml(m.name)}</strong>
                <span>${escapeHtml(m.role)} • ${escapeHtml(m.unit)}</span>
              </div>
            </div>
            <div class="admin-row-actions">
              <button type="button" class="admin-edit-btn" data-edit-member="${escapeHtml(m.id)}">Düzenle</button>
              <button type="button" class="admin-del-btn" data-del-store="members" data-del-id="${escapeHtml(m.id)}">Çıkar</button>
            </div>
          </div>`;
        })
        .join("");

      mList.querySelectorAll("[data-edit-member]").forEach((btn) => {
        btn.addEventListener("click", () => startEditMember(btn.dataset.editMember));
      });
    }

    // 3. Teknik Birimler
    document.getElementById("adminUnitCount").textContent = String(state.units.length);
    const uList = document.getElementById("adminUnitList");
    if (state.units.length === 0) {
      uList.innerHTML = `<div class="admin-empty-list">Henüz teknik birim yok.</div>`;
    } else {
      uList.innerHTML = state.units
        .map(
          (u, idx) => `<div class="admin-project-item">
            <div class="admin-project-info">
              <strong>${String(idx + 1).padStart(2, "0")}. ${escapeHtml(u.title)}</strong>
              <span>${escapeHtml(u.desc)}</span>
            </div>
            <button type="button" class="admin-del-btn" data-del-store="units" data-del-id="${escapeHtml(u.id)}">Sil</button>
          </div>`
        )
        .join("");
    }

    // 4. Etkinlikler
    document.getElementById("adminEventCount").textContent = String(state.events.length);
    const eList = document.getElementById("adminEventList");
    if (state.events.length === 0) {
      eList.innerHTML = `<div class="admin-empty-list">Henüz etkinlik yok.</div>`;
    } else {
      eList.innerHTML = state.events
        .map(
          (ev) => `<div class="admin-project-item">
            <div class="admin-project-info">
              <strong>${escapeHtml(ev.day)} ${escapeHtml(ev.month)} — ${escapeHtml(ev.title)}</strong>
              <span>${escapeHtml(ev.tag)}${ev.attachment ? " • Ekli Dosya" : ""}</span>
            </div>
            <button type="button" class="admin-del-btn" data-del-store="events" data-del-id="${escapeHtml(ev.id)}">Sil</button>
          </div>`
        )
        .join("");
    }

    // 5. Üyelik Başvuruları
    document.getElementById("adminAppCount").textContent = String(state.applications.length);
    const aList = document.getElementById("adminAppList");
    if (state.applications.length === 0) {
      aList.innerHTML = `<div class="admin-empty-list">Henüz üyelik başvurusu gelmedi.</div>`;
    } else {
      aList.innerHTML = state.applications
        .map(
          (a) => `<div class="admin-project-item admin-app-item">
            <div class="admin-app-top">
              <div class="admin-project-info">
                <strong>${escapeHtml(a.name)}</strong>
                <span>${escapeHtml(a.dept)} • ${escapeHtml(a.unit)}</span>
                <span>${escapeHtml(a.email)}</span>
              </div>
              <button type="button" class="admin-del-btn" data-del-store="applications" data-del-id="${escapeHtml(a.id)}">Sil</button>
            </div>
            ${a.note ? `<div class="admin-app-note">${escapeHtml(a.note)}</div>` : ""}
          </div>`
        )
        .join("");
    }

    // Tek tip silme dinleyicisi
    document.querySelectorAll("[data-del-store]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const store = btn.dataset.delStore;
        const id = btn.dataset.delId;
        await dbDelete(store, id);
        if (store === "members" && memberEditIdInput && memberEditIdInput.value === id) {
          resetMemberFormMode();
        }
        await reloadAllData();
        renderAllAdminLists();
      });
    });
  }

  function populateStatsForm() {
    state.stats.forEach((s, i) => {
      const vEl = document.getElementById(`statInVal${i}`);
      const lEl = document.getElementById(`statInLabel${i}`);
      if (vEl) vEl.value = s.value;
      if (lEl) lEl.value = s.label;
    });
  }

  async function reloadAllData() {
    const [projects, members, units, events, applications, statsRow] = await Promise.all([
      dbGetAll("projects"),
      dbGetAll("members"),
      dbGetAll("units"),
      dbGetAll("events"),
      dbGetAll("applications"),
      dbGet("settings", "stats"),
    ]);

    state.projects = projects.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    state.members = members.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    state.units = units.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    state.events = events.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    state.applications = applications.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    state.stats = statsRow && Array.isArray(statsRow.value) ? statsRow.value : DEFAULT_STATS.slice();

    renderProjectsGrid();
    renderUnits();
    renderEvents();
    renderMembers();
    applyStatsToDom(state.stats, false);
  }

  /* ---------------- OLAY BAĞLAMALARI ---------------- */
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter || "all";
      renderProjectsGrid();
    });
  });

  document.querySelectorAll(".admin-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchAdminTab(btn.dataset.adminTab));
  });

  if (adminTriggerBtn) adminTriggerBtn.addEventListener("click", () => openAdminFlow("projects"));
  if (emptyAdminBtn) emptyAdminBtn.addEventListener("click", () => openAdminFlow("projects"));
  if (membersAdminBtn) membersAdminBtn.addEventListener("click", () => openAdminFlow("members"));
  if (footerAdminBtn) footerAdminBtn.addEventListener("click", () => openAdminFlow("projects"));

  [detailModalClose, adminLoginClose, adminPanelClose].forEach((btn) => {
    if (btn) btn.addEventListener("click", closeAllModals);
  });

  [detailModal, adminLoginModal, adminPanelModal].forEach((backdrop) => {
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeAllModals();
      });
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllModals();
  });

  // Admin Girişi
  const adminLoginForm = document.getElementById("adminLoginForm");
  const adminLoginFeedback = document.getElementById("adminLoginFeedback");
  if (adminLoginForm && adminLoginFeedback) {
    adminLoginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const user = document.getElementById("adminUser").value.trim();
      const pass = document.getElementById("adminPass").value;
      if (user === ADMIN_USER && pass === ADMIN_PASS) {
        try {
          sessionStorage.setItem(SESSION_KEY, "1");
        } catch (_) {}
        updateAdminUiState();
        renderMembers();
        adminLoginForm.reset();
        adminLoginFeedback.textContent = "";
        adminLoginModal.hidden = true;
        renderAllAdminLists();
        populateStatsForm();
        switchAdminTab(adminLoginModal.dataset.targetTab || "projects");
        adminPanelModal.hidden = false;
        setModalLock();
      } else {
        adminLoginFeedback.className = "form-feedback err";
        adminLoginFeedback.textContent = "Kullanıcı adı veya şifre hatalı.";
      }
    });
  }

  // Admin Çıkış
  const adminLogoutBtn = document.getElementById("adminLogoutBtn");
  if (adminLogoutBtn) {
    adminLogoutBtn.addEventListener("click", () => {
      try {
        sessionStorage.removeItem(SESSION_KEY);
      } catch (_) {}
      updateAdminUiState();
      renderMembers();
      closeAllModals();
    });
  }

  // Proje Dosya Sürükle-Bırak
  const fileDropZone = document.getElementById("fileDropZone");
  const projFilesInput = document.getElementById("projFilesInput");
  const selectedFilesList = document.getElementById("selectedFilesList");

  function renderSelectedFiles() {
    if (!selectedFilesList) return;
    selectedFilesList.innerHTML = pendingFiles
      .map(
        (file, idx) => `<div class="selected-file-pill">
          <span>${escapeHtml(file.name)} (${formatBytes(file.size)})</span>
          <button type="button" data-remove-file="${idx}" aria-label="Dosyayı kaldır">×</button>
        </div>`
      )
      .join("");
    selectedFilesList.querySelectorAll("[data-remove-file]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pendingFiles.splice(Number(btn.dataset.removeFile), 1);
        renderSelectedFiles();
      });
    });
  }

  if (projFilesInput) {
    projFilesInput.addEventListener("change", () => {
      Array.from(projFilesInput.files || []).forEach((f) => pendingFiles.push(f));
      renderSelectedFiles();
      projFilesInput.value = "";
    });
  }

  if (fileDropZone) {
    ["dragenter", "dragover"].forEach((ev) => {
      fileDropZone.addEventListener(ev, (e) => {
        e.preventDefault();
        fileDropZone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((ev) => {
      fileDropZone.addEventListener(ev, (e) => {
        e.preventDefault();
        fileDropZone.classList.remove("dragover");
      });
    });
    fileDropZone.addEventListener("drop", (e) => {
      if (e.dataTransfer && e.dataTransfer.files) {
        Array.from(e.dataTransfer.files).forEach((f) => pendingFiles.push(f));
        renderSelectedFiles();
      }
    });
  }

  // Form 1: Proje Ekle
  const adminProjectForm = document.getElementById("adminProjectForm");
  if (adminProjectForm) {
    adminProjectForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fb = document.getElementById("adminProjectFeedback");
      const title = document.getElementById("projTitleInput").value.trim();
      const cat = document.getElementById("projCatInput").value;
      const desc = document.getElementById("projDescInput").value.trim();
      if (!title || !desc) {
        fb.className = "form-feedback err";
        fb.textContent = "Lütfen proje başlığı ve açıklama alanlarını doldurun.";
        return;
      }

      const specs = [];
      const s1k = document.getElementById("projSpec1Key").value.trim();
      const s1v = document.getElementById("projSpec1Val").value.trim();
      const s2k = document.getElementById("projSpec2Key").value.trim();
      const s2v = document.getElementById("projSpec2Val").value.trim();
      if (s1k && s1v) specs.push([s1k, s1v]);
      if (s2k && s2v) specs.push([s2k, s2v]);

      const elements = document
        .getElementById("projPartsInput")
        .value.split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const coverInput = document.getElementById("projCoverInput");
      const coverDataUrl =
        coverInput && coverInput.files && coverInput.files[0] ? await readFileAsDataUrl(coverInput.files[0]) : "";

      const files = pendingFiles.map((file) => ({
        name: file.name,
        size: file.size,
        type: file.type || "application/octet-stream",
        blob: file,
      }));

      await dbPut("projects", {
        id: uid("proj"),
        title,
        cat,
        desc,
        specs,
        elements,
        coverDataUrl,
        files,
        createdAt: Date.now(),
      });

      pendingFiles = [];
      renderSelectedFiles();
      adminProjectForm.reset();
      await reloadAllData();
      renderAllAdminLists();
      fb.className = "form-feedback ok";
      fb.textContent = `"${title}" başarıyla yayınlandı.`;
    });
  }

  // Form 2: Ekip Üyesi Ekle / Düzenle & Canlı Fotoğraf Önizleme
  const CAMERA_ICON_SVG = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`;
  let pendingMemberPhoto = "";

  const memberPhotoPreview = document.getElementById("memberPhotoPreview");
  const memberPhotoInput = document.getElementById("memberPhotoInput");
  const memberPhotoDrop = document.getElementById("memberPhotoDrop");
  const memberClearPhotoBtn = document.getElementById("memberClearPhotoBtn");
  const memberEditIdInput = document.getElementById("memberEditId");
  const memberFormTitle = document.getElementById("memberFormTitle");
  const memberSubmitBtn = document.getElementById("memberSubmitBtn");
  const memberCancelEditBtn = document.getElementById("memberCancelEditBtn");
  const adminMemberForm = document.getElementById("adminMemberForm");

  function setMemberPhotoPreview(dataUrl) {
    pendingMemberPhoto = dataUrl || "";
    if (!memberPhotoPreview) return;
    if (pendingMemberPhoto) {
      memberPhotoPreview.innerHTML = `<img src="${pendingMemberPhoto}" alt="Önizleme" />`;
      if (memberClearPhotoBtn) memberClearPhotoBtn.hidden = false;
    } else {
      memberPhotoPreview.innerHTML = CAMERA_ICON_SVG;
      if (memberClearPhotoBtn) memberClearPhotoBtn.hidden = true;
    }
  }

  function resetMemberFormMode() {
    if (adminMemberForm) adminMemberForm.reset();
    if (memberEditIdInput) memberEditIdInput.value = "";
    if (memberFormTitle) memberFormTitle.textContent = "Yeni Ekip Üyesi Ekle";
    if (memberSubmitBtn) memberSubmitBtn.textContent = "Üyeyi Ekibe Ekle";
    if (memberCancelEditBtn) memberCancelEditBtn.hidden = true;
    setMemberPhotoPreview("");
  }

  function startEditMember(id) {
    const m = state.members.find((x) => x.id === id);
    if (!m) return;
    if (memberEditIdInput) memberEditIdInput.value = m.id;
    document.getElementById("memberNameInput").value = m.name || "";
    document.getElementById("memberRoleInput").value = m.role || "";
    document.getElementById("memberUnitInput").value = m.unit || "";
    document.getElementById("memberDeptInput").value = m.dept || "";
    document.getElementById("memberContactInput").value = m.contact || "";
    setMemberPhotoPreview(m.photoDataUrl || "");
    if (memberFormTitle) memberFormTitle.textContent = `Düzenle: ${m.name}`;
    if (memberSubmitBtn) memberSubmitBtn.textContent = "Değişiklikleri Kaydet";
    if (memberCancelEditBtn) memberCancelEditBtn.hidden = false;
    const fb = document.getElementById("adminMemberFeedback");
    if (fb) fb.textContent = "";
    document.getElementById("memberNameInput").focus();
  }

  async function handleSelectedMemberPhoto(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const dataUrl = await readFileAsDataUrl(file);
    setMemberPhotoPreview(dataUrl);
  }

  if (memberPhotoInput) {
    memberPhotoInput.addEventListener("change", async () => {
      if (memberPhotoInput.files && memberPhotoInput.files[0]) {
        await handleSelectedMemberPhoto(memberPhotoInput.files[0]);
        memberPhotoInput.value = "";
      }
    });
  }

  if (memberPhotoDrop) {
    ["dragenter", "dragover"].forEach((ev) => {
      memberPhotoDrop.addEventListener(ev, (e) => {
        e.preventDefault();
        memberPhotoDrop.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((ev) => {
      memberPhotoDrop.addEventListener(ev, (e) => {
        e.preventDefault();
        memberPhotoDrop.classList.remove("dragover");
      });
    });
    memberPhotoDrop.addEventListener("drop", async (e) => {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        await handleSelectedMemberPhoto(e.dataTransfer.files[0]);
      }
    });
  }

  if (memberClearPhotoBtn) {
    memberClearPhotoBtn.addEventListener("click", () => setMemberPhotoPreview(""));
  }

  if (memberCancelEditBtn) {
    memberCancelEditBtn.addEventListener("click", () => {
      resetMemberFormMode();
      const fb = document.getElementById("adminMemberFeedback");
      if (fb) fb.textContent = "";
    });
  }

  if (adminMemberForm) {
    adminMemberForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fb = document.getElementById("adminMemberFeedback");
      const editId = memberEditIdInput ? memberEditIdInput.value : "";
      const name = document.getElementById("memberNameInput").value.trim();
      const role = document.getElementById("memberRoleInput").value.trim();
      const unit = document.getElementById("memberUnitInput").value.trim();
      const dept = document.getElementById("memberDeptInput").value.trim();
      const contact = document.getElementById("memberContactInput").value.trim();
      if (!name || !role || !unit) {
        fb.className = "form-feedback err";
        fb.textContent = "Lütfen ad soyad, görev ve birim alanlarını doldurun.";
        return;
      }

      const existing = editId ? state.members.find((x) => x.id === editId) : null;
      await dbPut("members", {
        id: existing ? existing.id : uid("mem"),
        name,
        role,
        unit,
        dept,
        contact,
        photoDataUrl: pendingMemberPhoto,
        createdAt: existing ? existing.createdAt : Date.now(),
      });

      resetMemberFormMode();
      await reloadAllData();
      renderAllAdminLists();
      fb.className = "form-feedback ok";
      fb.textContent = existing ? `${name} bilgileri ve fotoğrafı güncellendi.` : `${name} ekibe eklendi.`;
    });
  }

  // Form 3: Teknik Birim Ekle
  const adminUnitForm = document.getElementById("adminUnitForm");
  if (adminUnitForm) {
    adminUnitForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fb = document.getElementById("adminUnitFeedback");
      const title = document.getElementById("unitTitleInput").value.trim();
      const desc = document.getElementById("unitDescInput").value.trim();
      if (!title || !desc) {
        fb.className = "form-feedback err";
        fb.textContent = "Lütfen birim adı ve açıklamasını doldurun.";
        return;
      }

      await dbPut("units", { id: uid("unit"), title, desc, createdAt: Date.now() });
      adminUnitForm.reset();
      await reloadAllData();
      renderAllAdminLists();
      fb.className = "form-feedback ok";
      fb.textContent = `"${title}" eklendi.`;
    });
  }

  // Form 4: Etkinlik Ekle
  const adminEventForm = document.getElementById("adminEventForm");
  if (adminEventForm) {
    adminEventForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fb = document.getElementById("adminEventFeedback");
      const day = document.getElementById("eventDayInput").value.trim();
      const month = document.getElementById("eventMonthInput").value.trim().toUpperCase();
      const tag = document.getElementById("eventTagInput").value.trim().toUpperCase();
      const title = document.getElementById("eventTitleInput").value.trim();
      const location = document.getElementById("eventLocInput").value.trim();
      const tone = document.getElementById("eventToneInput").value;
      if (!day || !month || !tag || !title || !location) {
        fb.className = "form-feedback err";
        fb.textContent = "Lütfen zorunlu etkinlik alanlarını doldurun.";
        return;
      }

      const posterInput = document.getElementById("eventPosterInput");
      const posterDataUrl =
        posterInput && posterInput.files && posterInput.files[0] ? await readFileAsDataUrl(posterInput.files[0]) : "";

      const fileInput = document.getElementById("eventFileInput");
      let attachment = null;
      if (fileInput && fileInput.files && fileInput.files[0]) {
        const f = fileInput.files[0];
        attachment = { name: f.name, size: f.size, type: f.type || "application/octet-stream", blob: f };
      }

      await dbPut("events", {
        id: uid("evt"),
        day,
        month,
        tag,
        title,
        location,
        tone,
        posterDataUrl,
        attachment,
        createdAt: Date.now(),
      });

      adminEventForm.reset();
      await reloadAllData();
      renderAllAdminLists();
      fb.className = "form-feedback ok";
      fb.textContent = `"${title}" takvime eklendi.`;
    });
  }

  // Form 5: İstatistik Sayılarını Güncelle
  const adminStatsForm = document.getElementById("adminStatsForm");
  if (adminStatsForm) {
    adminStatsForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fb = document.getElementById("adminStatsFeedback");
      const updated = state.stats.map((s, i) => ({
        value: Math.max(0, Number(document.getElementById(`statInVal${i}`).value) || 0),
        suffix: s.suffix || "",
        label: document.getElementById(`statInLabel${i}`).value.trim() || s.label,
      }));
      await dbPut("settings", { key: "stats", value: updated });
      await reloadAllData();
      fb.className = "form-feedback ok";
      fb.textContent = "Ana sayfa istatistikleri güncellendi.";
    });
  }

  /* ---------------- ÜYELİK FORMU (BAŞVURULARI KAYDEDER) ---------------- */
  const joinForm = document.getElementById("joinForm");
  const formFeedback = document.getElementById("formFeedback");

  if (joinForm && formFeedback) {
    joinForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("fullName").value.trim();
      const email = document.getElementById("email").value.trim();
      const dept = document.getElementById("department").value;
      const unit = document.getElementById("unit").value;
      const note = document.getElementById("note").value.trim();

      if (!name || !email || !email.includes("@") || !dept || !unit) {
        formFeedback.className = "form-feedback err";
        formFeedback.textContent = "Lütfen ad soyad, geçerli e-posta, bölüm ve birim alanlarını eksiksiz doldurun.";
        return;
      }

      try {
        await dbPut("applications", {
          id: uid("app"),
          name,
          email,
          dept,
          unit,
          note,
          createdAt: Date.now(),
        });
        await reloadAllData();
      } catch (_) {}

      formFeedback.className = "form-feedback ok";
      formFeedback.textContent = `Teşekkürler ${name}! ${unit} birimi için OTEK ön başvurunuz kaydedildi.`;
      joinForm.reset();
    });
  }

  /* ---------------- BAŞLANGIÇ ---------------- */
  const yearEl = document.getElementById("yearNow");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  updateAdminUiState();

  const statsGrid = document.getElementById("statsGrid");
  if (statsGrid) {
    const counterObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !countersAnimated) {
          countersAnimated = true;
          applyStatsToDom(state.stats, true);
          counterObserver.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    counterObserver.observe(statsGrid);
  }

  ensureSeeded().then(() => reloadAllData());
})();
