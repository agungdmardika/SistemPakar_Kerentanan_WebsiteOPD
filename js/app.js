(function () {
  const TEST_SCENARIOS = [
    {
      kode: "TC-01",
      nama: "Web Shell & Defacement (Upload)",
      mode: "cf4",
      inputs: { F01: 1.0, F02: 1.0, F03: 0.7, F04: 0.7 }
    },
    {
      kode: "TC-02",
      nama: "Pengambilalihan Admin (Biner)",
      mode: "binary",
      inputs: { F05: 1.0, F06: 1.0, F07: 1.0, F16: 1.0 }
    },
    {
      kode: "TC-03",
      nama: "Injeksi & Sisipan Judol (R20)",
      mode: "cf4",
      inputs: { F08: 1.0, F09: 0.7, F10: 1.0, F11: 0.7, F12: 0.7, F13: 1.0 }
    },
    {
      kode: "TC-04",
      nama: "Kebocoran Data & IDOR (0.4)",
      mode: "cf4",
      inputs: { F05: 0.4, F06: 0.7, F14: 1.0, F15: 1.0, F16: 0.7 }
    },
    {
      kode: "TC-05",
      nama: "Multi-Kerentanan Kritis (R19)",
      mode: "cf4",
      inputs: { F01: 1.0, F02: 0.7, F03: 0.7, F05: 1.0, F06: 1.0, F07: 0.7, F11: 1.0, F13: 0.7 }
    },
    {
      kode: "TC-06",
      nama: "Portal Relatif Aman (Negatif)",
      mode: "binary",
      inputs: { F01: 1.0, F08: 1.0, F14: 1.0 }
    }
  ];

  const SHORT_DISCLAIMER =
    "Prototipe skrining awal (self-assessment) untuk portal OPD Pemko Banjarbaru. Bukan sistem resmi instansi dan bukan pengganti audit keamanan atau penanganan CSIRT/Diskominfo.";

  const state = {
    kb: null,
    defaultKb: null,
    loadError: null,
    nav: "screening",
    screenStep: "intro",
    role: "developer",
    inputMode: "cf4",
    activeCategory: 0,
    answers: {},
    openWhy: {},
    result: null,
    resultTab: "risks",
    selectedConclusionId: null,
    checkedMitigations: {},
    howLayerFilter: "all",
    expandedTraceSteps: {},
    kbTab: "aturan",
    kbSearch: "",
    kbLayerFilter: "all",
    activeScenario: "",
    toast: null
  };

  const appRoot = document.getElementById("appRoot");
  const modalRoot = document.getElementById("modalRoot");
  const importKbInput = document.getElementById("importKbInput");
  const headerVersion = document.getElementById("headerVersion");
  const kbCustomDot = document.getElementById("kbCustomDot");

  function escapeHtml(text) {
    return String(text === null || text === undefined ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCF(value) {
    return ExpertEngine.roundNumber(Number(value), 4).toFixed(4);
  }

  function formatPercent(value) {
    return ExpertEngine.roundNumber(Number(value) * 100, 2).toFixed(2) + "%";
  }

  function getCategories() {
    if (!state.kb) {
      return [];
    }
    const order = [];
    const grouped = new Map();
    state.kb.fakta.forEach(function (fact) {
      if (!grouped.has(fact.kategori)) {
        grouped.set(fact.kategori, []);
        order.push(fact.kategori);
      }
      grouped.get(fact.kategori).push(fact);
    });
    return order.map(function (name) {
      return { name: name, items: grouped.get(name) };
    });
  }

  function initAnswers() {
    state.answers = {};
    if (!state.kb) {
      return;
    }
    state.kb.fakta.forEach(function (fact) {
      state.answers[fact.id_fakta] = 0;
    });
  }

  function showToast(message, tone) {
    state.toast = { message: message, tone: tone || "info" };
    render();
    setTimeout(function () {
      if (state.toast && state.toast.message === message) {
        state.toast = null;
        render();
      }
    }, 2800);
  }

  function getScaleOptions() {
    if (state.inputMode === "binary") {
      return [
        { kode: "B0", label: state.role === "developer" ? "Tidak (0.0)" : "Tidak", nilai: 0.0 },
        { kode: "B1", label: state.role === "developer" ? "Ya (1.0)" : "Ya", nilai: 1.0 }
      ];
    }
    return (state.kb.skala_keyakinan || []).map(function (item) {
      return {
        kode: item.kode,
        label: state.role === "developer" ? item.label_dev : item.label_non_dev,
        nilai: Number(item.nilai)
      };
    });
  }

  function getRiskMeta(risk) {
    if (risk === "KRITIS") {
      return {
        pill: "bg-m3-error text-white",
        tonal: "bg-m3-errorContainer text-m3-onErrorContainer",
        border: "border-[#f2b8b5]",
        bar: "bg-m3-error",
        dot: "bg-m3-error",
        text: "text-m3-error"
      };
    }
    if (risk === "TINGGI") {
      return {
        pill: "bg-m3-warn text-white",
        tonal: "bg-m3-warnContainer text-m3-onWarnContainer",
        border: "border-[#f3cfa0]",
        bar: "bg-amber-600",
        dot: "bg-amber-600",
        text: "text-m3-warn"
      };
    }
    return {
      pill: "bg-m3-primary text-white",
      tonal: "bg-m3-primaryContainer text-m3-onPrimaryContainer",
      border: "border-[#9fdac4]",
      bar: "bg-m3-primary",
      dot: "bg-m3-primary",
      text: "text-m3-primary"
    };
  }

  function renderBundaranArtwork() {
    return (
      '<div class="relative flex flex-col items-center justify-center p-4 rounded-2xl bg-white/90 border border-m3-outline m3-elev-1 select-none">' +
        '<svg class="w-40 h-32 sm:w-44 sm:h-36" viewBox="0 0 220 176" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Ilustrasi Tugu Bundaran Simpang Empat Banjarbaru">' +
          "<defs>" +
            '<linearGradient id="bjbRibM3" x1="110" y1="20" x2="110" y2="142" gradientUnits="userSpaceOnUse">' +
              '<stop offset="0%" stop-color="#006A4E"></stop>' +
              '<stop offset="100%" stop-color="#0D946F"></stop>' +
            "</linearGradient>" +
            '<radialGradient id="bjbHaloM3" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(110 80) rotate(90) scale(64 78)">' +
              '<stop offset="0%" stop-color="#C8F2E2" stop-opacity="0.9"></stop>' +
              '<stop offset="100%" stop-color="#C8F2E2" stop-opacity="0"></stop>' +
            "</radialGradient>" +
          "</defs>" +
          '<ellipse cx="110" cy="80" rx="76" ry="64" fill="url(#bjbHaloM3)"></ellipse>' +
          '<ellipse cx="110" cy="148" rx="84" ry="18" fill="#EBF2EE" stroke="#C5D5CD" stroke-width="1.4"></ellipse>' +
          '<ellipse cx="110" cy="145" rx="64" ry="12.5" fill="#FFFFFF" stroke="#9EB5AA" stroke-width="1.3"></ellipse>' +
          '<ellipse cx="110" cy="141" rx="44" ry="8" fill="#C8F2E2" stroke="#006A4E" stroke-width="1.4"></ellipse>' +
          '<path d="M56 140 C63 99 83 64 110 38 C137 64 157 99 164 140" stroke="url(#bjbRibM3)" stroke-width="4.2" stroke-linecap="round"></path>' +
          '<path d="M74 141 C79 107 92 76 110 50 C128 76 141 107 146 141" stroke="#1E8C6C" stroke-width="2.8" stroke-linecap="round"></path>' +
          '<path d="M92 141 C96 116 102 92 110 70 C118 92 124 116 128 141" stroke="#5CB499" stroke-width="2" stroke-linecap="round"></path>' +
          '<line x1="110" y1="34" x2="110" y2="140" stroke="#004D38" stroke-width="2" stroke-linecap="round"></line>' +
          '<path d="M73 114 Q110 100 147 114" stroke="#006A4E" stroke-width="1.3" stroke-dasharray="3 3"></path>' +
          '<path d="M85 90 Q110 80 135 90" stroke="#3D9C7E" stroke-width="1.2"></path>' +
          '<polygon points="110,12 121,25 110,38 99,25" fill="#D97706" stroke="#FFFFFF" stroke-width="1.6"></polygon>' +
          '<polygon points="110,17 115.5,25 110,33 104.5,25" fill="#FDE68A"></polygon>' +
          '<path d="M26 154 L44 149 M194 154 L176 149" stroke="#C5D5CD" stroke-width="2" stroke-linecap="round"></path>' +
        "</svg>" +
        '<div class="mt-1 text-center">' +
          '<div class="text-[11px] font-bold text-m3-onPrimaryContainer">Bundaran Simpang Empat</div>' +
          '<div class="text-[10px] text-m3-onSurfaceVar">Kota Banjarbaru</div>' +
        "</div>" +
      "</div>"
    );
  }

  function updateHeaderNav() {
    document.querySelectorAll(".nav-btn").forEach(function (btn) {
      const target = btn.getAttribute("data-nav");
      const active = state.nav === target;
      btn.className = active
        ? "nav-btn px-4 py-2 text-xs font-bold rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer transition-colors flex items-center gap-1.5"
        : "nav-btn px-4 py-2 text-xs font-medium rounded-full text-m3-onSurfaceVar hover:bg-m3-surfaceContainer hover:text-m3-onSurface transition-colors flex items-center gap-1.5";
    });
    if (state.kb && state.kb.metadata) {
      headerVersion.textContent = "Pemko Banjarbaru · OWASP v" + state.kb.metadata.versi;
    }
    if (KBStore.hasCustomKB()) {
      kbCustomDot.classList.remove("hidden");
    } else {
      kbCustomDot.classList.add("hidden");
    }
  }

  function renderToast() {
    if (!state.toast) {
      return "";
    }
    const styles = state.toast.tone === "error"
      ? "bg-m3-error text-white"
      : state.toast.tone === "success"
        ? "bg-m3-primary text-white"
        : "bg-[#2e3532] text-white";
    return (
      '<div class="fixed bottom-4 right-4 z-40 px-4 py-2.5 rounded-xl text-xs font-medium m3-elev-3 fade-in ' + styles + '">' +
      escapeHtml(state.toast.message) +
      "</div>"
    );
  }

  function renderLoadError() {
    return (
      '<div class="max-w-md mx-auto bg-white border border-m3-outline rounded-2xl p-6 text-center space-y-3 m3-elev-1 fade-in">' +
        '<h1 class="text-sm font-bold text-m3-onSurface">Basis Pengetahuan Belum Termuat</h1>' +
        '<p class="text-xs text-m3-onSurfaceVar leading-relaxed">' +
          escapeHtml(state.loadError) +
          ' Jalankan lewat server lokal atau pilih <code class="px-1 py-0.5 bg-m3-surfaceContainer rounded">data/knowledge_base.json</code>.' +
        "</p>" +
        '<div class="flex items-center justify-center gap-2 pt-1">' +
          '<button id="manualLoadKbBtn" type="button" class="px-4 py-2 rounded-full bg-m3-primary hover:bg-m3-primaryHover text-white text-xs font-semibold">Pilih JSON</button>' +
          '<button id="retryFetchKbBtn" type="button" class="px-4 py-2 rounded-full border border-m3-outline text-m3-primary text-xs font-semibold hover:bg-m3-surfaceContainer">Muat Ulang</button>' +
        "</div>" +
      "</div>"
    );
  }

  function renderIntroView() {
    const isDev = state.role === "developer";
    const isCf4 = state.inputMode === "cf4";

    return (
      '<section class="space-y-4 fade-in">' +
        '<div class="rounded-3xl bg-gradient-to-br from-[#e2f5ec] via-[#f1faf6] to-white border border-m3-outline m3-elev-1 overflow-hidden">' +
          '<div class="m3-grid p-6 sm:p-7 grid md:grid-cols-[1fr_214px] gap-6 items-center">' +
            '<div class="space-y-3.5">' +
              '<div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-m3-outline text-[11px] font-semibold text-m3-primary m3-elev-1">' +
                '<span class="w-2 h-2 rounded-full bg-amber-500"></span>' +
                "Pemko Banjarbaru · Self-Assessment OWASP" +
              "</div>" +
              '<h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-m3-onPrimaryContainer leading-tight">' +
                "Triage Kerentanan Portal Web OPD" +
              "</h1>" +
              '<p class="text-xs sm:text-sm text-m3-onSurfaceVar leading-relaxed max-w-xl">' +
                "Skrining mandiri risiko defacement, web shell, dan penyisipan konten ilegal pada portal layanan publik Pemerintah Kota Banjarbaru beserta prioritas mitigasinya." +
              "</p>" +
              '<div class="flex flex-wrap items-center gap-2 pt-1">' +
                '<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-m3-outline text-xs font-medium text-m3-onSurface"><strong class="font-mono text-m3-primary">' + state.kb.fakta.length + "</strong> Fakta</span>" +
                '<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-m3-outline text-xs font-medium text-m3-onSurface"><strong class="font-mono text-m3-primary">' + state.kb.kesimpulan_antara.length + "</strong> Antara</span>" +
                '<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-m3-outline text-xs font-medium text-m3-onSurface"><strong class="font-mono text-m3-primary">' + state.kb.kesimpulan_akhir.length + "</strong> Risiko Akhir</span>" +
                '<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-m3-primaryContainer text-xs font-semibold text-m3-onPrimaryContainer"><strong class="font-mono">' + state.kb.aturan.length + "</strong> Aturan OWASP</span>" +
              "</div>" +
            "</div>" +
            renderBundaranArtwork() +
          "</div>" +
        "</div>" +

        '<div class="grid lg:grid-cols-12 gap-4">' +
          '<div class="lg:col-span-7 bg-white border border-m3-outline rounded-2xl p-4 sm:p-5 m3-elev-1 space-y-3">' +
            '<div class="flex items-center justify-between">' +
              '<h2 class="text-xs font-bold uppercase tracking-wider text-m3-primary">1. Profil Pengguna</h2>' +
              '<span class="text-[11px] text-m3-onSurfaceVar">Adaptasi pertanyaan &amp; mitigasi</span>' +
            "</div>" +
            '<div class="grid sm:grid-cols-2 gap-2.5">' +
              '<button type="button" data-select-role="developer" class="text-left p-3.5 rounded-xl border transition-all ' +
                (isDev ? "border-m3-primary bg-m3-primaryContainer/55 ring-1 ring-m3-primary" : "border-m3-outline hover:bg-m3-surfaceContainer/60 bg-white") + '">' +
                '<div class="flex items-center justify-between">' +
                  '<span class="text-sm font-bold text-m3-onSurface">Developer / Tim IT</span>' +
                  '<span class="w-4 h-4 rounded-full border-2 flex items-center justify-center ' + (isDev ? "border-m3-primary" : "border-slate-400") + '">' +
                    (isDev ? '<span class="w-2 h-2 rounded-full bg-m3-primary"></span>' : "") +
                  "</span>" +
                "</div>" +
                '<p class="mt-1.5 text-xs text-m3-onSurfaceVar leading-relaxed">Terminologi teknis OWASP, MIME, RBAC, dan mitigasi level kode/server.</p>' +
              "</button>" +

              '<button type="button" data-select-role="non_developer" class="text-left p-3.5 rounded-xl border transition-all ' +
                (!isDev ? "border-m3-primary bg-m3-primaryContainer/55 ring-1 ring-m3-primary" : "border-m3-outline hover:bg-m3-surfaceContainer/60 bg-white") + '">' +
                '<div class="flex items-center justify-between">' +
                  '<span class="text-sm font-bold text-m3-onSurface">Non-Developer / OPD</span>' +
                  '<span class="w-4 h-4 rounded-full border-2 flex items-center justify-center ' + (!isDev ? "border-m3-primary" : "border-slate-400") + '">' +
                    (!isDev ? '<span class="w-2 h-2 rounded-full bg-m3-primary"></span>' : "") +
                  "</span>" +
                "</div>" +
                '<p class="mt-1.5 text-xs text-m3-onSurfaceVar leading-relaxed">Bahasa operasional harian tanpa kode &amp; langkah koordinasi Diskominfo.</p>' +
              "</button>" +
            "</div>" +
          "</div>" +

          '<div class="lg:col-span-5 bg-white border border-m3-outline rounded-2xl p-4 sm:p-5 m3-elev-1 flex flex-col justify-between gap-4">' +
            '<div class="space-y-2.5">' +
              '<h2 class="text-xs font-bold uppercase tracking-wider text-m3-primary">2. Skala Jawaban</h2>' +
              '<div class="grid grid-cols-2 rounded-full border border-m3-outline overflow-hidden divide-x divide-m3-outline bg-m3-surface">' +
                '<button type="button" data-select-input="cf4" class="px-3 py-2 text-center transition-colors ' +
                  (isCf4 ? "bg-m3-primaryContainer text-m3-onPrimaryContainer font-bold" : "bg-white text-m3-onSurfaceVar hover:bg-m3-surfaceContainer") + '">' +
                  '<div class="text-xs">CF 4-Level</div>' +
                  '<div class="text-[10px] opacity-80">0.0 · 0.4 · 0.7 · 1.0</div>' +
                "</button>" +
                '<button type="button" data-select-input="binary" class="px-3 py-2 text-center transition-colors ' +
                  (!isCf4 ? "bg-m3-primaryContainer text-m3-onPrimaryContainer font-bold" : "bg-white text-m3-onSurfaceVar hover:bg-m3-surfaceContainer") + '">' +
                  '<div class="text-xs">Biner Cepat</div>' +
                  '<div class="text-[10px] opacity-80">Tidak (0) · Ya (1)</div>' +
                "</button>" +
              "</div>" +
            "</div>" +

            '<button id="startAssessmentBtn" type="button" class="w-full py-2.5 px-5 rounded-full bg-m3-primary hover:bg-m3-primaryHover text-white text-sm font-semibold m3-elev-1 transition-all inline-flex items-center justify-center gap-2">' +
              "<span>Mulai Skrining Portal</span>" +
              '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">' +
                '<path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"></path>' +
              "</svg>" +
            "</button>" +
          "</div>" +
        "</div>" +

        '<div class="bg-white border border-m3-outline rounded-2xl px-4 py-3 m3-elev-1 flex flex-wrap items-center justify-between gap-2">' +
          '<div class="flex flex-wrap items-center gap-1.5">' +
            '<span class="text-[11px] font-semibold text-m3-onSurfaceVar mr-1">Uji Cepat Skenario:</span>' +
            TEST_SCENARIOS.map(function (sc) {
              return (
                '<button type="button" data-quick-scenario="' + sc.kode + '" title="' + escapeHtml(sc.nama) + '" class="font-mono text-[11px] font-semibold px-3 py-1 rounded-full border border-m3-outline bg-m3-surface text-m3-onSurface hover:bg-m3-primaryContainer hover:border-m3-primary hover:text-m3-onPrimaryContainer transition-colors">' +
                  sc.kode +
                "</button>"
              );
            }).join("") +
          "</div>" +
          '<span class="text-[11px] text-m3-onSurfaceVar">1-klik memuat input &amp; langsung tampilkan hasil</span>' +
        "</div>" +

        '<div class="rounded-xl bg-m3-warnContainer/80 border border-[#f2d09b] px-4 py-2.5 text-[11px] text-m3-onWarnContainer leading-relaxed">' +
          '<span class="font-bold">Disclaimer:</span> ' + escapeHtml(SHORT_DISCLAIMER) +
        "</div>" +
      "</section>"
    );
  }

  function renderAssessmentView() {
    const categories = getCategories();
    const isAllView = state.activeCategory === -1;
    const currentCat = isAllView ? null : categories[state.activeCategory] || categories[0];
    const visibleFacts = isAllView ? state.kb.fakta : currentCat.items;
    const activeCount = Object.values(state.answers).filter(function (v) {
      return Number(v) > 0;
    }).length;
    const scaleOptions = getScaleOptions();
    const livePreview = ExpertEngine.runForwardChaining(state.kb, state.answers);

    const scenarioOptions = TEST_SCENARIOS.map(function (sc) {
      const selected = state.activeScenario === sc.kode ? " selected" : "";
      return '<option value="' + sc.kode + '"' + selected + ">" + sc.kode + " · " + escapeHtml(sc.nama) + "</option>";
    }).join("");

    const sidebarCategories = categories.map(function (cat, idx) {
      const activeInCat = cat.items.filter(function (f) {
        return Number(state.answers[f.id_fakta] || 0) > 0;
      }).length;
      const isCurrent = state.activeCategory === idx;
      return (
        '<button type="button" data-cat-index="' + idx + '" class="w-full text-left px-3.5 py-2 rounded-full text-xs flex items-center justify-between gap-2 transition-colors ' +
          (isCurrent ? "bg-m3-primaryContainer text-m3-onPrimaryContainer font-bold" : "text-m3-onSurfaceVar hover:bg-m3-surfaceContainer hover:text-m3-onSurface font-medium") + '">' +
          '<span class="truncate">' + (idx + 1) + ". " + escapeHtml(cat.name) + "</span>" +
          '<span class="font-mono text-[10px] px-1.5 py-0.5 rounded-full ' +
            (activeInCat > 0
              ? (isCurrent ? "bg-m3-primary text-white font-semibold" : "bg-m3-primaryContainer text-m3-onPrimaryContainer font-semibold")
              : "bg-m3-surfaceContainer text-m3-onSurfaceVar") + '">' +
            activeInCat + "/" + cat.items.length +
          "</span>" +
        "</button>"
      );
    }).join("");

    const liveRisksHtml = livePreview.kesimpulan_akhir.length === 0
      ? '<div class="text-[11px] text-m3-onSurfaceVar py-1">Belum ada risiko terpicu</div>'
      : '<div class="space-y-1.5">' +
          livePreview.kesimpulan_akhir.map(function (k) {
            const rm = getRiskMeta(k.tingkat_risiko);
            return (
              '<div class="flex items-center justify-between text-[11px] bg-white/80 rounded-lg px-2.5 py-1.5 border border-m3-outline/70">' +
                '<span class="flex items-center gap-1.5 font-mono font-bold text-m3-onSurface">' +
                  '<span class="w-2 h-2 rounded-full ' + rm.dot + '"></span>' +
                  escapeHtml(k.id) +
                "</span>" +
                '<span class="font-mono font-bold ' + rm.text + '">' + formatPercent(k.cf) + "</span>" +
              "</div>"
            );
          }).join("") +
        "</div>";

    const factRows = visibleFacts.map(function (fact) {
      const fid = fact.id_fakta;
      const currentVal = Number(state.answers[fid] || 0);
      const questionText = state.role === "developer" ? fact.pertanyaan_dev : fact.pertanyaan_non_dev;
      const isWhyOpen = Boolean(state.openWhy[fid]);
      const whyData = isWhyOpen ? ExpertEngine.getWhyExplanation(state.kb, fid) : null;

      const optionButtons = scaleOptions.map(function (opt) {
        const selected = Math.abs(currentVal - opt.nilai) < 0.0001;
        let btnClass = "bg-white text-m3-onSurfaceVar hover:bg-m3-surfaceContainer hover:text-m3-onSurface";
        if (selected && opt.nilai === 0) {
          btnClass = "bg-m3-surfaceHigh text-m3-onSurface font-bold";
        } else if (selected && opt.nilai > 0) {
          btnClass = "bg-m3-primary text-white font-semibold";
        }
        return (
          '<button type="button" data-answer-fact="' + fid + '" data-answer-val="' + opt.nilai + '" class="px-3 py-1.5 text-[11px] sm:text-xs transition-colors whitespace-nowrap ' + btnClass + '">' +
            escapeHtml(opt.label) +
          "</button>"
        );
      }).join("");

      const whyBox = isWhyOpen && whyData
        ? '<div class="mt-3 rounded-xl bg-m3-surface border border-m3-outline p-3 space-y-2 fade-in">' +
            '<p class="text-xs text-m3-onSurface leading-relaxed"><span class="font-bold text-m3-primary">WHY:</span> ' + escapeHtml(whyData.why) + "</p>" +
            '<div class="flex flex-wrap gap-1.5">' +
              whyData.rules.map(function (r) {
                return (
                  '<span class="inline-flex items-center gap-1 text-[11px] font-mono bg-white border border-m3-outline rounded-full px-2.5 py-0.5 text-m3-onSurface">' +
                    '<strong class="text-m3-primary">' + escapeHtml(r.id_rule) + "</strong>" +
                    "<span>" + escapeHtml(r.premis_if.join("∧")) + "→" + escapeHtml(r.hasil_then) + "</span>" +
                  "</span>"
                );
              }).join("") +
            "</div>" +
          "</div>"
        : "";

      return (
        '<div class="p-4 transition-colors ' + (currentVal > 0 ? "bg-m3-primaryContainer/20" : "bg-white") + '">' +
          '<div class="flex items-start justify-between gap-3">' +
            '<div class="min-w-0 space-y-1">' +
              '<div class="flex items-center gap-2 flex-wrap">' +
                '<span class="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full ' + (currentVal > 0 ? "bg-m3-primary text-white" : "bg-m3-surfaceContainer text-m3-onSurfaceVar") + '">' + escapeHtml(fid) + "</span>" +
                '<span class="text-[11px] font-semibold text-m3-onSurfaceVar">' + escapeHtml(fact.nama) + "</span>" +
                (isAllView ? '<span class="text-[10px] text-slate-400">· ' + escapeHtml(fact.kategori) + "</span>" : "") +
              "</div>" +
              '<p class="text-[13px] sm:text-sm font-medium text-m3-onSurface leading-snug">' + escapeHtml(questionText) + "</p>" +
            "</div>" +
            '<button type="button" data-toggle-why="' + fid + '" class="shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-full border transition-colors ' +
              (isWhyOpen ? "border-m3-primary bg-m3-primaryContainer text-m3-onPrimaryContainer" : "border-m3-outline text-m3-onSurfaceVar hover:bg-m3-surfaceContainer") + '">' +
              "WHY?" +
            "</button>" +
          "</div>" +
          '<div class="mt-3 flex flex-wrap items-center justify-between gap-2">' +
            '<div class="inline-flex rounded-full border border-m3-outline overflow-hidden divide-x divide-m3-outline">' +
              optionButtons +
            "</div>" +
          "</div>" +
          whyBox +
        "</div>"
      );
    }).join("");

    const hasPrev = !isAllView && state.activeCategory > 0;
    const hasNext = !isAllView && state.activeCategory < categories.length - 1;

    return (
      '<section class="grid lg:grid-cols-[256px_1fr] gap-4 items-start fade-in">' +
        '<aside class="space-y-3 lg:sticky lg:top-[80px]">' +
          '<div class="bg-white border border-m3-outline rounded-2xl p-3 m3-elev-1 space-y-1">' +
            '<div class="px-2.5 pb-1.5 flex items-center justify-between">' +
              '<span class="text-[11px] font-bold uppercase tracking-wider text-m3-onSurfaceVar">Kategori</span>' +
              '<span class="font-mono text-[11px] font-bold text-m3-primary">' + activeCount + "/" + state.kb.fakta.length + "</span>" +
            "</div>" +
            sidebarCategories +
            '<div class="pt-1.5 mt-1.5 border-t border-m3-outline/70">' +
              '<button type="button" data-cat-index="-1" class="w-full text-left px-3.5 py-2 rounded-full text-xs flex items-center justify-between transition-colors ' +
                (isAllView ? "bg-m3-primaryContainer text-m3-onPrimaryContainer font-bold" : "text-m3-onSurfaceVar hover:bg-m3-surfaceContainer font-medium") + '">' +
                "<span>Semua Gejala</span>" +
                '<span class="font-mono text-[10px]">' + state.kb.fakta.length + "</span>" +
              "</button>" +
            "</div>" +
          "</div>" +

          '<div class="rounded-2xl bg-m3-surfaceContainer border border-m3-outline p-3.5 space-y-2.5 m3-elev-1">' +
            '<div class="flex items-center justify-between">' +
              '<span class="text-[11px] font-bold uppercase tracking-wider text-m3-primary">Pratinjau Live</span>' +
              '<span class="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white text-m3-onSurfaceVar border border-m3-outline">' + livePreview.how_trace.length + " rule</span>" +
            "</div>" +
            liveRisksHtml +
            '<button id="sidebarAnalyzeBtn" type="button" class="w-full py-2 px-4 rounded-full bg-m3-primary hover:bg-m3-primaryHover text-white text-xs font-semibold m3-elev-1 transition-colors">' +
              "Lihat Laporan Hasil →" +
            "</button>" +
          "</div>" +
        "</aside>" +

        '<div class="space-y-3 min-w-0">' +
          '<div class="bg-white border border-m3-outline rounded-2xl px-4 py-2.5 m3-elev-1 flex flex-wrap items-center justify-between gap-2">' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<button id="backToIntroBtn" type="button" class="text-xs font-semibold text-m3-primary hover:underline pr-2 border-r border-m3-outline">← Beranda</button>' +
              '<div class="inline-flex rounded-full border border-m3-outline overflow-hidden divide-x divide-m3-outline text-[11px]">' +
                '<button type="button" data-select-role="developer" class="px-2.5 py-1 font-semibold ' + (state.role === "developer" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-white text-m3-onSurfaceVar") + '">Developer</button>' +
                '<button type="button" data-select-role="non_developer" class="px-2.5 py-1 font-semibold ' + (state.role === "non_developer" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-white text-m3-onSurfaceVar") + '">Non-Dev</button>' +
              "</div>" +
              '<div class="inline-flex rounded-full border border-m3-outline overflow-hidden divide-x divide-m3-outline text-[11px]">' +
                '<button type="button" data-select-input="cf4" class="px-2.5 py-1 font-semibold ' + (state.inputMode === "cf4" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-white text-m3-onSurfaceVar") + '">4-Level</button>' +
                '<button type="button" data-select-input="binary" class="px-2.5 py-1 font-semibold ' + (state.inputMode === "binary" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-white text-m3-onSurfaceVar") + '">Ya/Tidak</button>' +
              "</div>" +
            "</div>" +
            '<div class="flex items-center gap-1.5">' +
              '<select id="scenarioSelect" class="text-[11px] bg-m3-surface border border-m3-outline rounded-full px-3 py-1 text-m3-onSurface focus:outline-none focus:border-m3-primary">' +
                '<option value="">Skenario Uji...</option>' +
                scenarioOptions +
              "</select>" +
              '<button id="resetAnswersBtn" type="button" class="text-[11px] font-semibold px-3 py-1 rounded-full border border-m3-outline text-m3-onSurfaceVar hover:bg-m3-surfaceContainer">Reset</button>' +
            "</div>" +
          "</div>" +

          '<div class="bg-white border border-m3-outline rounded-2xl overflow-hidden divide-y divide-m3-outline/70 m3-elev-1">' +
            '<div class="px-4 py-2.5 bg-m3-surfaceContainer/70 flex items-center justify-between">' +
              '<h2 class="text-xs font-bold uppercase tracking-wider text-m3-onPrimaryContainer">' + (isAllView ? "Seluruh Gejala (F01–F16)" : escapeHtml(currentCat.name)) + "</h2>" +
              '<span class="text-[11px] text-m3-onSurfaceVar">Default: Tidak (0.0)</span>' +
            "</div>" +
            factRows +
          "</div>" +

          '<div class="flex items-center justify-between gap-2">' +
            '<div class="flex items-center gap-2">' +
              (hasPrev ? '<button id="prevCatBtn" type="button" class="px-4 py-2 rounded-full bg-white border border-m3-outline text-xs font-semibold text-m3-onSurface hover:bg-m3-surfaceContainer">← Sebelumnya</button>' : "") +
              (hasNext ? '<button id="nextCatBtn" type="button" class="px-4 py-2 rounded-full bg-m3-primaryContainer hover:bg-[#b5ebd7] text-m3-onPrimaryContainer text-xs font-bold">Kategori Berikutnya →</button>' : "") +
            "</div>" +
            '<button id="runAnalysisBtn" type="button" class="px-5 py-2 rounded-full bg-m3-primary hover:bg-m3-primaryHover text-white text-xs font-semibold m3-elev-1 ml-auto">Analisis &amp; Lihat Hasil →</button>' +
          "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function renderResultView() {
    const res = state.result;
    if (!res) {
      return renderAssessmentView();
    }

    const isDev = state.role === "developer";
    const hasRisks = res.kesimpulan_akhir.length > 0;
    const topRisk = hasRisks ? res.kesimpulan_akhir[0] : null;

    const postureCard = !hasRisks
      ? {
          wrap: "bg-[#E6F6EF] border-[#9FDAC4]",
          badge: "bg-m3-primary text-white",
          label: "STATUS: AMAN"
        }
      : topRisk.tingkat_risiko === "KRITIS"
        ? {
            wrap: "bg-[#FFF1F0] border-[#F3B8B4]",
            badge: "bg-m3-error text-white",
            label: "POSTUR: KRITIS"
          }
        : {
            wrap: "bg-[#FFF6E6] border-[#F2CFA0]",
            badge: "bg-m3-warn text-white",
            label: "POSTUR: TINGGI"
          };

    if (hasRisks && (!state.selectedConclusionId || !res.kesimpulan_akhir.some(function (k) { return k.id === state.selectedConclusionId; }))) {
      state.selectedConclusionId = res.kesimpulan_akhir[0].id;
    }

    let mainTabHtml = "";
    if (!hasRisks) {
      mainTabHtml =
        '<div class="bg-white border border-[#9fdac4] rounded-2xl p-6 m3-elev-1 flex flex-col sm:flex-row items-start sm:items-center gap-4">' +
          '<div class="w-12 h-12 shrink-0 rounded-full bg-m3-primaryContainer text-m3-primary flex items-center justify-center">' +
            '<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">' +
              '<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>' +
            "</svg>" +
          "</div>" +
          '<div class="space-y-1">' +
            '<h2 class="text-base font-bold text-m3-onSurface">Tidak ditemukan indikasi kerentanan prioritas berdasarkan skrining mandiri awal</h2>' +
            '<p class="text-xs sm:text-sm text-m3-onSurfaceVar">Tidak ada aturan risiko kritis maupun tinggi yang terpicu dari fakta masukan. Pertahankan patching berkala dan pemantauan integritas portal.</p>' +
            (res.active_facts.length > 0
              ? '<div class="pt-1 flex flex-wrap items-center gap-1.5">' +
                  '<span class="text-[11px] text-m3-onSurfaceVar">Fakta netral aktif:</span>' +
                  res.active_facts.map(function (f) {
                    return '<span class="font-mono text-[11px] px-2 py-0.5 rounded-full bg-m3-surfaceContainer text-m3-onSurface">' + escapeHtml(f.id_fakta) + "=" + f.cf.toFixed(1) + "</span>";
                  }).join("") +
                "</div>"
              : "") +
          "</div>" +
        "</div>";
    } else if (state.resultTab === "risks") {
      const selected = res.kesimpulan_akhir.find(function (k) {
        return k.id === state.selectedConclusionId;
      }) || res.kesimpulan_akhir[0];
      const rm = getRiskMeta(selected.tingkat_risiko);
      const saranList = isDev ? selected.saran_dev : selected.saran_non_dev;

      const leftRiskItems = res.kesimpulan_akhir.map(function (item, idx) {
        const meta = getRiskMeta(item.tingkat_risiko);
        const active = item.id === selected.id;
        return (
          '<button type="button" data-select-conclusion="' + escapeHtml(item.id) + '" class="w-full text-left p-3.5 rounded-2xl border transition-all ' +
            (active ? "bg-m3-primaryContainer/50 border-m3-primary ring-1 ring-m3-primary m3-elev-1" : "bg-white border-m3-outline hover:bg-m3-surfaceContainer/50") + '">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<div class="flex items-center gap-1.5">' +
                '<span class="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-m3-outline text-m3-onSurface">#' + (idx + 1) + " " + escapeHtml(item.id) + "</span>" +
                '<span class="text-[10px] font-bold px-2 py-0.5 rounded-full ' + meta.pill + '">' + escapeHtml(item.tingkat_risiko) + "</span>" +
              "</div>" +
              '<span class="font-mono text-xs font-bold ' + meta.text + '">' + formatPercent(item.cf) + "</span>" +
            "</div>" +
            '<div class="mt-1.5 text-xs font-bold leading-snug text-m3-onSurface">' + escapeHtml(item.nama) + "</div>" +
            '<div class="mt-2 h-1.5 w-full rounded-full bg-white/90 border border-m3-outline/50 overflow-hidden">' +
              '<div class="h-full rounded-full ' + meta.bar + '" style="width:' + Math.min(100, item.persen) + '%"></div>' +
            "</div>" +
          "</button>"
        );
      }).join("");

      const antaraCompact = res.kesimpulan_antara.length > 0
        ? '<div class="bg-white border border-m3-outline rounded-2xl p-3.5 m3-elev-1 space-y-2">' +
            '<div class="text-[10px] font-bold uppercase tracking-wider text-m3-primary">Kesimpulan Antara (Tahap 1)</div>' +
            '<div class="space-y-1.5">' +
              res.kesimpulan_antara.map(function (a) {
                return (
                  '<div class="flex items-center justify-between gap-2 text-xs py-1 border-b border-m3-outline/50 last:border-0">' +
                    '<div class="min-w-0">' +
                      '<span class="font-mono text-[11px] font-bold text-m3-primary mr-1.5">' + escapeHtml(a.id) + "</span>" +
                      '<span class="text-m3-onSurface">' + escapeHtml(a.nama) + "</span>" +
                    "</div>" +
                    '<span class="font-mono text-[11px] font-bold text-m3-onSurface shrink-0">' + formatCF(a.cf) + "</span>" +
                  "</div>"
                );
              }).join("") +
            "</div>" +
          "</div>"
        : "";

      mainTabHtml =
        '<div class="grid lg:grid-cols-[296px_1fr] gap-4 items-start">' +
          '<div class="space-y-3">' +
            '<div class="space-y-2">' + leftRiskItems + "</div>" +
            antaraCompact +
          "</div>" +

          '<div class="bg-white border border-m3-outline rounded-2xl overflow-hidden m3-elev-1">' +
            '<div class="p-5 border-b border-m3-outline flex flex-col sm:flex-row sm:items-start justify-between gap-4">' +
              '<div class="space-y-1.5 min-w-0">' +
                '<div class="flex flex-wrap items-center gap-2">' +
                  '<span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full ' + rm.pill + '">' + escapeHtml(selected.tingkat_risiko) + "</span>" +
                  '<span class="font-mono text-xs font-bold text-m3-primary">' + escapeHtml(selected.id) + "</span>" +
                  '<span class="text-[11px] text-m3-onSurfaceVar">' + escapeHtml(selected.referensi_owasp) + "</span>" +
                "</div>" +
                '<h2 class="text-lg font-extrabold text-m3-onSurface leading-snug">' + escapeHtml(selected.nama) + "</h2>" +
                '<p class="text-xs sm:text-sm text-m3-onSurfaceVar leading-relaxed">' + escapeHtml(selected.deskripsi) + "</p>" +
              "</div>" +
              '<div class="shrink-0 sm:text-right rounded-2xl px-4 py-2.5 border ' + rm.tonal + " " + rm.border + '">' +
                '<div class="text-[10px] font-bold uppercase tracking-wider opacity-75">Keyakinan</div>' +
                '<div class="text-2xl font-extrabold font-mono leading-tight">' + formatPercent(selected.cf) + "</div>" +
                '<div class="text-[11px] font-mono opacity-80">CF ' + formatCF(selected.cf) + "</div>" +
              "</div>" +
            "</div>" +

            '<div class="p-5 border-b border-m3-outline space-y-2.5">' +
              '<div class="flex items-center justify-between">' +
                '<h3 class="text-xs font-bold uppercase tracking-wider text-m3-primary">Checklist Mitigasi (' + (isDev ? "Developer" : "Non-Developer") + ")</h3>" +
                '<span class="text-[11px] text-m3-onSurfaceVar">Tandai langkah yang selesai</span>' +
              "</div>" +
              '<div class="space-y-2">' +
                saranList.map(function (saran, sIdx) {
                  const mKey = selected.id + "_" + state.role + "_" + sIdx;
                  const done = Boolean(state.checkedMitigations[mKey]);
                  return (
                    '<label class="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ' +
                      (done ? "bg-m3-primaryContainer/45 border-m3-primary/50" : "bg-m3-surface border-m3-outline hover:bg-m3-surfaceContainer/70") + '">' +
                      '<input type="checkbox" data-toggle-mitigation="' + mKey + '" class="mt-0.5 rounded accent-[#006A4E]"' + (done ? " checked" : "") + ">" +
                      '<span class="text-xs sm:text-[13px] leading-relaxed ' + (done ? "line-through text-m3-onSurfaceVar" : "text-m3-onSurface") + '">' + escapeHtml(saran) + "</span>" +
                    "</label>"
                  );
                }).join("") +
              "</div>" +
            "</div>" +

            '<div class="p-5 space-y-2.5">' +
              '<div class="flex items-center justify-between">' +
                '<h3 class="text-xs font-bold uppercase tracking-wider text-m3-primary">Rantai Aturan HOW untuk ' + escapeHtml(selected.id) + " (" + selected.related_trace.length + ")</h3>" +
                '<button type="button" data-result-tab="how" class="text-xs font-semibold text-m3-primary hover:underline">Lihat Trace Lengkap →</button>' +
              "</div>" +
              renderCompactTraceTable(selected.related_trace) +
            "</div>" +
          "</div>" +
        "</div>";
    } else {
      const filteredTrace = res.how_trace.filter(function (entry) {
        if (state.howLayerFilter === "all") {
          return true;
        }
        return entry.layer === state.howLayerFilter;
      });

      mainTabHtml =
        '<div class="space-y-3">' +
          '<div class="bg-white border border-m3-outline rounded-2xl p-4 m3-elev-1">' +
            '<div class="text-[10px] font-bold uppercase tracking-wider text-m3-primary mb-2.5">Alur Inferensi Multi-Step</div>' +
            '<div class="grid md:grid-cols-[1fr_auto_1fr_auto_1fr] gap-2.5 items-center">' +
              '<div class="rounded-xl bg-m3-surface border border-m3-outline p-3">' +
                '<div class="text-[10px] font-bold text-m3-onSurfaceVar uppercase mb-1.5">Fakta Aktif (' + res.active_facts.length + ")</div>" +
                '<div class="flex flex-wrap gap-1">' +
                  res.active_facts.map(function (f) {
                    return '<span class="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white border border-m3-outline text-m3-onSurface">' + escapeHtml(f.id_fakta) + ":" + f.cf.toFixed(1) + "</span>";
                  }).join("") +
                "</div>" +
              "</div>" +
              '<div class="hidden md:block text-m3-primary font-bold text-center">→</div>' +
              '<div class="rounded-xl bg-m3-primaryContainer/50 border border-[#9fdac4] p-3">' +
                '<div class="text-[10px] font-bold text-m3-onPrimaryContainer uppercase mb-1.5">Tahap 1 · Antara (' + res.kesimpulan_antara.length + ")</div>" +
                '<div class="flex flex-wrap gap-1">' +
                  (res.kesimpulan_antara.length > 0
                    ? res.kesimpulan_antara.map(function (a) {
                        return '<span class="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white border border-[#9fdac4] text-m3-onPrimaryContainer font-semibold">' + escapeHtml(a.id) + ":" + formatCF(a.cf) + "</span>";
                      }).join("")
                    : '<span class="text-[11px] text-m3-onSurfaceVar">-</span>') +
                "</div>" +
              "</div>" +
              '<div class="hidden md:block text-m3-primary font-bold text-center">→</div>' +
              '<div class="rounded-xl bg-m3-errorContainer/55 border border-[#f2b8b5] p-3">' +
                '<div class="text-[10px] font-bold text-m3-onErrorContainer uppercase mb-1.5">Tahap 2 · Akhir (' + res.kesimpulan_akhir.length + ")</div>" +
                '<div class="flex flex-wrap gap-1">' +
                  res.kesimpulan_akhir.map(function (k) {
                    return '<span class="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white border border-[#f2b8b5] text-m3-onErrorContainer font-semibold">' + escapeHtml(k.id) + ":" + formatPercent(k.cf) + "</span>";
                  }).join("") +
                "</div>" +
              "</div>" +
            "</div>" +
          "</div>" +

          '<div class="bg-white border border-m3-outline rounded-2xl p-4 m3-elev-1 space-y-3">' +
            '<div class="flex flex-wrap items-center justify-between gap-2">' +
              "<div>" +
                '<h3 class="text-xs font-bold uppercase tracking-wider text-m3-onSurface">Ledger Eksekusi Forward Chaining (' + filteredTrace.length + " langkah)</h3>" +
                '<p class="text-[11px] text-m3-onSurfaceVar">Resolusi Konflik: Layer → Specificity → CF Pakar → ID · Klik baris untuk penjelasan &amp; sumber OWASP.</p>' +
              "</div>" +
              '<div class="inline-flex rounded-full border border-m3-outline overflow-hidden divide-x divide-m3-outline text-[11px]">' +
                '<button type="button" data-how-filter="all" class="px-3 py-1 font-semibold ' + (state.howLayerFilter === "all" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-white text-m3-onSurfaceVar") + '">Semua</button>' +
                '<button type="button" data-how-filter="antara" class="px-3 py-1 font-semibold ' + (state.howLayerFilter === "antara" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-white text-m3-onSurfaceVar") + '">Antara</button>' +
                '<button type="button" data-how-filter="akhir" class="px-3 py-1 font-semibold ' + (state.howLayerFilter === "akhir" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-white text-m3-onSurfaceVar") + '">Akhir</button>' +
              "</div>" +
            "</div>" +
            renderCompactTraceTable(filteredTrace) +
          "</div>" +
        "</div>";
    }

    return (
      '<section class="space-y-4 fade-in">' +
        '<div class="rounded-2xl border p-4 m3-elev-1 flex flex-col md:flex-row md:items-center justify-between gap-3 ' + postureCard.wrap + '">' +
          '<div class="flex flex-wrap items-center gap-3">' +
            '<span class="px-3 py-1 rounded-full text-[11px] font-bold ' + postureCard.badge + '">' + postureCard.label + "</span>" +
            '<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-m3-onSurface">' +
              '<span><strong class="font-mono">' + res.active_facts.length + '</strong> <span class="text-m3-onSurfaceVar">Fakta</span></span>' +
              '<span><strong class="font-mono">' + res.kesimpulan_antara.length + '</strong> <span class="text-m3-onSurfaceVar">Antara</span></span>' +
              '<span><strong class="font-mono">' + res.kesimpulan_akhir.length + '</strong> <span class="text-m3-onSurfaceVar">Risiko</span></span>' +
              '<span><strong class="font-mono text-m3-primary">' + res.how_trace.length + '</strong> <span class="text-m3-onSurfaceVar">Aturan HOW</span></span>' +
            "</div>" +
          "</div>" +

          '<div class="flex flex-wrap items-center gap-2">' +
            '<div class="inline-flex rounded-full border border-m3-outline bg-white overflow-hidden divide-x divide-m3-outline text-[11px]">' +
              '<button type="button" data-select-role="developer" class="px-3 py-1.5 font-semibold ' + (isDev ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "text-m3-onSurfaceVar") + '">Developer</button>' +
              '<button type="button" data-select-role="non_developer" class="px-3 py-1.5 font-semibold ' + (!isDev ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "text-m3-onSurfaceVar") + '">Non-Dev</button>' +
            "</div>" +
            '<button id="editAnswersBtn" type="button" class="px-3.5 py-1.5 rounded-full bg-white border border-m3-outline hover:bg-m3-surfaceContainer text-xs font-semibold text-m3-onSurface">Ubah Jawaban</button>' +
            '<button id="newScreeningBtn" type="button" class="px-4 py-1.5 rounded-full bg-m3-primary hover:bg-m3-primaryHover text-xs font-semibold text-white m3-elev-1">Skrining Baru</button>' +
          "</div>" +
        "</div>" +

        (hasRisks
          ? '<div class="flex items-center gap-2 border-b border-m3-outline">' +
              '<button type="button" data-result-tab="risks" class="px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ' +
                (state.resultTab === "risks" ? "border-m3-primary text-m3-primary" : "border-transparent text-m3-onSurfaceVar hover:text-m3-onSurface") + '">' +
                "Prioritas Risiko &amp; Mitigasi (" + res.kesimpulan_akhir.length + ")" +
              "</button>" +
              '<button type="button" data-result-tab="how" class="px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ' +
                (state.resultTab === "how" ? "border-m3-primary text-m3-primary" : "border-transparent text-m3-onSurfaceVar hover:text-m3-onSurface") + '">' +
                "Jejak Penalaran HOW (" + res.how_trace.length + ")" +
              "</button>" +
            "</div>"
          : "") +

        mainTabHtml +

        '<div class="rounded-xl bg-m3-warnContainer/80 border border-[#f2d09b] px-4 py-2.5 text-[11px] text-m3-onWarnContainer">' +
          '<span class="font-bold">Disclaimer:</span> ' + escapeHtml(SHORT_DISCLAIMER) +
        "</div>" +
      "</section>"
    );
  }

  function renderCompactTraceTable(entries) {
    if (!entries || entries.length === 0) {
      return '<div class="text-xs text-m3-onSurfaceVar py-3">Tidak ada aturan pada filter ini.</div>';
    }

    const rows = entries.map(function (entry) {
      const expanded = Boolean(state.expandedTraceSteps[entry.step]);
      const premisStr = entry.premis_detail.map(function (p) {
        return p.id + "(" + formatCF(p.cf) + ")";
      }).join(" ∧ ");
      const calcStr = entry.cf_prev_target > 0
        ? "min=" + formatCF(entry.cf_premis) + " × " + entry.cf_pakar.toFixed(2) + " = " + formatCF(entry.cf_rule) + " · combine(" + formatCF(entry.cf_prev_target) + ") = " + formatCF(entry.cf_total_target)
        : "min=" + formatCF(entry.cf_premis) + " × " + entry.cf_pakar.toFixed(2) + " = " + formatCF(entry.cf_rule);

      return (
        '<div class="border-b border-m3-outline/60 last:border-0">' +
          '<button type="button" data-toggle-trace-step="' + entry.step + '" class="w-full text-left px-3.5 py-2.5 hover:bg-m3-surface transition-colors grid grid-cols-[auto_1fr_auto] items-center gap-3">' +
            '<div class="flex items-center gap-1.5">' +
              '<span class="font-mono text-[10px] font-bold w-6 text-center py-0.5 rounded-full bg-m3-surfaceHigh text-m3-onSurface">#' + entry.step + "</span>" +
              '<span class="font-mono text-xs font-bold text-m3-primary">' + escapeHtml(entry.id_rule) + "</span>" +
              '<span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ' +
                (entry.layer === "antara" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-m3-errorContainer text-m3-onErrorContainer") + '">' +
                escapeHtml(entry.layer) +
              "</span>" +
            "</div>" +
            '<div class="min-w-0">' +
              '<div class="font-mono text-[11px] text-m3-onSurface truncate">' +
                escapeHtml(premisStr) + ' <span class="text-m3-onSurfaceVar">→</span> <strong class="text-m3-primary">' + escapeHtml(entry.hasil_then) + "</strong>" +
                (entry.agenda_count > 1 ? ' <span class="text-[10px] font-sans text-m3-onSurfaceVar">(' + entry.agenda_count + " kandidat)</span>" : "") +
              "</div>" +
              '<div class="font-mono text-[10px] text-m3-onSurfaceVar truncate mt-0.5">' + escapeHtml(calcStr) + "</div>" +
            "</div>" +
            '<div class="flex items-center gap-2 shrink-0">' +
              '<span class="font-mono text-xs font-bold text-m3-onSurface">' + formatPercent(entry.cf_total_target) + "</span>" +
              '<svg class="w-4 h-4 text-m3-onSurfaceVar transition-transform ' + (expanded ? "rotate-180" : "") + '" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">' +
                '<path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path>' +
              "</svg>" +
            "</div>" +
          "</button>" +
          (expanded
            ? '<div class="px-3.5 pb-3 pt-1.5 bg-m3-surface text-xs space-y-1 fade-in">' +
                '<div class="font-bold text-m3-onSurface">' + escapeHtml(entry.hasil_then) + " · " + escapeHtml(entry.hasil_nama) + "</div>" +
                '<p class="text-m3-onSurfaceVar leading-relaxed">' + escapeHtml(entry.penjelasan) + "</p>" +
                '<div class="text-[11px] text-m3-onSurfaceVar"><span class="font-semibold text-m3-onSurface">Sumber:</span> ' + escapeHtml(entry.sumber) + "</div>" +
              "</div>"
            : "") +
        "</div>"
      );
    }).join("");

    return '<div class="rounded-xl border border-m3-outline overflow-hidden bg-white">' + rows + "</div>";
  }

  function renderKBView() {
    const isCustom = KBStore.hasCustomKB();
    const query = state.kbSearch.trim().toLowerCase();

    let bodyHtml = "";
    if (state.kbTab === "aturan") {
      const filteredRules = state.kb.aturan.filter(function (rule) {
        if (state.kbLayerFilter !== "all" && rule.tipe_hasil !== state.kbLayerFilter) {
          return false;
        }
        if (!query) {
          return true;
        }
        const hay = (rule.id_rule + " " + rule.premis_if.join(" ") + " " + rule.hasil_then + " " + rule.penjelasan + " " + rule.sumber).toLowerCase();
        return hay.includes(query);
      });

      bodyHtml =
        '<div class="bg-white border border-m3-outline rounded-2xl overflow-hidden m3-elev-1">' +
          '<div class="p-3 bg-m3-surfaceContainer/60 border-b border-m3-outline flex flex-wrap items-center justify-between gap-2">' +
            '<input id="kbSearchInput" type="text" value="' + escapeHtml(state.kbSearch) + '" placeholder="Cari kode aturan, premis, atau OWASP..." class="w-full sm:w-72 px-3.5 py-1.5 text-xs rounded-full border border-m3-outline bg-white focus:outline-none focus:border-m3-primary">' +
            '<div class="inline-flex rounded-full border border-m3-outline bg-white overflow-hidden divide-x divide-m3-outline text-[11px]">' +
              '<button type="button" data-kb-layer="all" class="px-3 py-1 font-semibold ' + (state.kbLayerFilter === "all" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "text-m3-onSurfaceVar") + '">Semua</button>' +
              '<button type="button" data-kb-layer="antara" class="px-3 py-1 font-semibold ' + (state.kbLayerFilter === "antara" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "text-m3-onSurfaceVar") + '">Antara</button>' +
              '<button type="button" data-kb-layer="akhir" class="px-3 py-1 font-semibold ' + (state.kbLayerFilter === "akhir" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "text-m3-onSurfaceVar") + '">Akhir</button>' +
            "</div>" +
          "</div>" +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left border-collapse">' +
              '<thead class="bg-m3-surface border-b border-m3-outline text-[10px] uppercase tracking-wider text-m3-onSurfaceVar">' +
                "<tr>" +
                  '<th class="px-4 py-2.5 font-bold">Rule</th>' +
                  '<th class="px-4 py-2.5 font-bold">Ekspresi IF → THEN</th>' +
                  '<th class="px-4 py-2.5 font-bold">CF</th>' +
                  '<th class="px-4 py-2.5 font-bold">Penjelasan &amp; Sumber</th>' +
                  '<th class="px-4 py-2.5 font-bold text-right">Aksi</th>' +
                "</tr>" +
              "</thead>" +
              '<tbody class="divide-y divide-m3-outline/60 text-xs">' +
                filteredRules.map(function (rule) {
                  return (
                    '<tr class="align-top hover:bg-m3-surface/70">' +
                      '<td class="px-4 py-3 whitespace-nowrap">' +
                        '<div class="font-mono font-bold text-m3-onSurface">' + escapeHtml(rule.id_rule) + "</div>" +
                        '<span class="inline-block mt-1 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ' +
                          (rule.tipe_hasil === "antara" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-m3-errorContainer text-m3-onErrorContainer") + '">' +
                          escapeHtml(rule.tipe_hasil) +
                        "</span>" +
                      "</td>" +
                      '<td class="px-4 py-3 font-mono text-[11px] whitespace-nowrap text-m3-onSurface">' +
                        escapeHtml(rule.premis_if.join(" ∧ ")) + ' <span class="text-m3-onSurfaceVar">→</span> <strong class="text-m3-primary">' + escapeHtml(rule.hasil_then) + "</strong>" +
                      "</td>" +
                      '<td class="px-4 py-3 font-mono font-semibold text-m3-onSurface whitespace-nowrap">' + Number(rule.cf_pakar).toFixed(2) + "</td>" +
                      '<td class="px-4 py-3 space-y-1 min-w-[260px]">' +
                        '<div class="text-m3-onSurface leading-snug">' + escapeHtml(rule.penjelasan) + "</div>" +
                        '<div class="text-[11px] text-m3-onSurfaceVar">' + escapeHtml(rule.sumber) + "</div>" +
                      "</td>" +
                      '<td class="px-4 py-3 whitespace-nowrap text-right">' +
                        '<div class="inline-flex items-center gap-1">' +
                          '<button type="button" data-edit-rule="' + escapeHtml(rule.id_rule) + '" class="px-2.5 py-1 rounded-full border border-m3-outline text-[11px] font-semibold text-m3-primary hover:bg-m3-primaryContainer/50">Edit</button>' +
                          '<button type="button" data-delete-rule="' + escapeHtml(rule.id_rule) + '" class="px-2.5 py-1 rounded-full border border-[#f2b8b5] text-[11px] font-semibold text-m3-error hover:bg-m3-errorContainer/50">Hapus</button>' +
                        "</div>" +
                      "</td>" +
                    "</tr>"
                  );
                }).join("") +
              "</tbody>" +
            "</table>" +
          "</div>" +
        "</div>";
    } else if (state.kbTab === "fakta") {
      bodyHtml =
        '<div class="bg-white border border-m3-outline rounded-2xl overflow-hidden m3-elev-1">' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left border-collapse">' +
              '<thead class="bg-m3-surface border-b border-m3-outline text-[10px] uppercase tracking-wider text-m3-onSurfaceVar">' +
                "<tr>" +
                  '<th class="px-4 py-2.5 font-bold">Kode</th>' +
                  '<th class="px-4 py-2.5 font-bold">Kategori</th>' +
                  '<th class="px-4 py-2.5 font-bold">Gejala &amp; Pertanyaan 2-Role</th>' +
                "</tr>" +
              "</thead>" +
              '<tbody class="divide-y divide-m3-outline/60 text-xs">' +
                state.kb.fakta.map(function (f) {
                  return (
                    '<tr class="align-top hover:bg-m3-surface/70">' +
                      '<td class="px-4 py-2.5 font-mono font-bold text-m3-primary whitespace-nowrap">' + escapeHtml(f.id_fakta) + "</td>" +
                      '<td class="px-4 py-2.5 text-m3-onSurfaceVar whitespace-nowrap">' + escapeHtml(f.kategori) + "</td>" +
                      '<td class="px-4 py-2.5 space-y-1">' +
                        '<div class="font-bold text-m3-onSurface">' + escapeHtml(f.nama) + "</div>" +
                        '<div class="text-[11px] text-m3-onSurfaceVar"><strong class="text-m3-onSurface">Dev:</strong> ' + escapeHtml(f.pertanyaan_dev) + "</div>" +
                        '<div class="text-[11px] text-m3-onSurfaceVar"><strong class="text-m3-onSurface">Non-Dev:</strong> ' + escapeHtml(f.pertanyaan_non_dev) + "</div>" +
                      "</td>" +
                    "</tr>"
                  );
                }).join("") +
              "</tbody>" +
            "</table>" +
          "</div>" +
        "</div>";
    } else {
      bodyHtml =
        '<div class="grid lg:grid-cols-2 gap-4">' +
          '<div class="bg-white border border-m3-outline rounded-2xl p-4 m3-elev-1 space-y-2.5">' +
            '<h3 class="text-xs font-bold uppercase tracking-wider text-m3-primary">Kesimpulan Antara (' + state.kb.kesimpulan_antara.length + ")</h3>" +
            '<div class="divide-y divide-m3-outline/60">' +
              state.kb.kesimpulan_antara.map(function (a) {
                return (
                  '<div class="py-2.5 first:pt-0 last:pb-0 space-y-0.5">' +
                    '<div class="flex items-center gap-2">' +
                      '<span class="font-mono text-xs font-bold text-m3-primary">' + escapeHtml(a.id) + "</span>" +
                      '<span class="text-xs font-bold text-m3-onSurface">' + escapeHtml(a.nama) + "</span>" +
                    "</div>" +
                    '<p class="text-xs text-m3-onSurfaceVar leading-relaxed">' + escapeHtml(a.deskripsi) + "</p>" +
                  "</div>"
                );
              }).join("") +
            "</div>" +
          "</div>" +
          '<div class="bg-white border border-m3-outline rounded-2xl p-4 m3-elev-1 space-y-2.5">' +
            '<h3 class="text-xs font-bold uppercase tracking-wider text-m3-primary">Kesimpulan Akhir (' + state.kb.kesimpulan_akhir.length + ")</h3>" +
            '<div class="divide-y divide-m3-outline/60">' +
              state.kb.kesimpulan_akhir.map(function (k) {
                const rm = getRiskMeta(k.tingkat_risiko);
                return (
                  '<div class="py-2.5 first:pt-0 last:pb-0 space-y-1">' +
                    '<div class="flex flex-wrap items-center gap-1.5">' +
                      '<span class="font-mono text-xs font-bold text-m3-onSurface">' + escapeHtml(k.id) + "</span>" +
                      '<span class="text-[10px] font-bold px-2 py-0.5 rounded-full ' + rm.pill + '">' + escapeHtml(k.tingkat_risiko) + "</span>" +
                      '<span class="text-xs font-bold text-m3-onSurface">' + escapeHtml(k.nama) + "</span>" +
                    "</div>" +
                    '<p class="text-[11px] text-m3-onSurfaceVar leading-snug">' + escapeHtml(k.deskripsi) + "</p>" +
                    '<div class="text-[10px] font-mono text-slate-500">' + escapeHtml(k.referensi_owasp) + "</div>" +
                  "</div>"
                );
              }).join("") +
            "</div>" +
          "</div>" +
        "</div>";
    }

    return (
      '<section class="space-y-4 fade-in">' +
        '<div class="bg-white border border-m3-outline rounded-2xl p-4 m3-elev-1 flex flex-col md:flex-row md:items-center justify-between gap-3">' +
          "<div>" +
            '<h1 class="text-base font-extrabold text-m3-onSurface">Basis Pengetahuan OWASP</h1>' +
            '<p class="text-xs text-m3-onSurfaceVar">Sumber dinamis <code class="font-mono bg-m3-surfaceContainer px-1.5 py-0.5 rounded">data/knowledge_base.json</code>. Tambah/edit aturan tanpa menyentuh kode mesin.</p>' +
          "</div>" +
          '<div class="flex flex-wrap items-center gap-1.5">' +
            '<button id="addRuleBtn" type="button" class="px-4 py-1.5 rounded-full bg-m3-primary hover:bg-m3-primaryHover text-white text-xs font-semibold m3-elev-1">+ Tambah Aturan</button>' +
            '<button id="exportKbBtn" type="button" class="px-3 py-1.5 rounded-full border border-m3-outline text-xs font-semibold text-m3-onSurface hover:bg-m3-surfaceContainer">Export</button>' +
            '<button id="triggerImportKbBtn" type="button" class="px-3 py-1.5 rounded-full border border-m3-outline text-xs font-semibold text-m3-onSurface hover:bg-m3-surfaceContainer">Import</button>' +
            (isCustom
              ? '<button id="resetKbBtn" type="button" class="px-3 py-1.5 rounded-full bg-m3-warnContainer text-m3-onWarnContainer text-xs font-bold hover:opacity-90">Reset Default</button>'
              : "") +
          "</div>" +
        "</div>" +

        '<div class="flex items-center gap-2 border-b border-m3-outline">' +
          '<button type="button" data-kb-tab="aturan" class="px-4 py-2 text-xs font-bold border-b-2 ' + (state.kbTab === "aturan" ? "border-m3-primary text-m3-primary" : "border-transparent text-m3-onSurfaceVar hover:text-m3-onSurface") + '">Aturan (' + state.kb.aturan.length + ")</button>" +
          '<button type="button" data-kb-tab="fakta" class="px-4 py-2 text-xs font-bold border-b-2 ' + (state.kbTab === "fakta" ? "border-m3-primary text-m3-primary" : "border-transparent text-m3-onSurfaceVar hover:text-m3-onSurface") + '">Fakta (' + state.kb.fakta.length + ")</button>" +
          '<button type="button" data-kb-tab="kesimpulan" class="px-4 py-2 text-xs font-bold border-b-2 ' + (state.kbTab === "kesimpulan" ? "border-m3-primary text-m3-primary" : "border-transparent text-m3-onSurfaceVar hover:text-m3-onSurface") + '">Kesimpulan (' + (state.kb.kesimpulan_antara.length + state.kb.kesimpulan_akhir.length) + ")</button>" +
        "</div>" +

        bodyHtml +
      "</section>"
    );
  }

  function renderAboutView() {
    return (
      '<section class="space-y-4 fade-in">' +
        '<div class="rounded-3xl bg-gradient-to-br from-[#e2f5ec] via-[#f1faf6] to-white border border-m3-outline p-5 m3-elev-1 m3-grid space-y-3">' +
          '<div class="text-[11px] font-bold uppercase tracking-wider text-m3-primary">Arsitektur Sistem Pakar</div>' +
          '<h1 class="text-lg sm:text-xl font-extrabold text-m3-onPrimaryContainer">Layered Forward Chaining &amp; Certainty Factor</h1>' +
          '<div class="grid sm:grid-cols-4 gap-2.5 pt-1 text-xs">' +
            '<div class="rounded-2xl bg-white border border-m3-outline p-3.5 m3-elev-1">' +
              '<div class="font-mono text-[10px] font-bold text-m3-primary">01 · INPUT</div>' +
              '<div class="font-bold text-m3-onSurface mt-0.5">16 Fakta Gejala</div>' +
              '<div class="text-[11px] text-m3-onSurfaceVar">F01–F16 (CF 0.0–1.0)</div>' +
            "</div>" +
            '<div class="rounded-2xl bg-white border border-m3-outline p-3.5 m3-elev-1">' +
              '<div class="font-mono text-[10px] font-bold text-m3-primary">02 · LAYER 1</div>' +
              '<div class="font-bold text-m3-onSurface mt-0.5">Kesimpulan Antara</div>' +
              '<div class="text-[11px] text-m3-onSurfaceVar">R01–R08 → A01–A04</div>' +
            "</div>" +
            '<div class="rounded-2xl bg-white border border-m3-outline p-3.5 m3-elev-1">' +
              '<div class="font-mono text-[10px] font-bold text-m3-primary">03 · LAYER 2</div>' +
              '<div class="font-bold text-m3-onSurface mt-0.5">Risiko Akhir</div>' +
              '<div class="text-[11px] text-m3-onSurfaceVar">R09–R20 → K01–K05</div>' +
            "</div>" +
            '<div class="rounded-2xl bg-m3-primaryContainer border border-[#9fdac4] p-3.5 m3-elev-1">' +
              '<div class="font-mono text-[10px] font-bold text-m3-onPrimaryContainer">04 · OUTPUT</div>' +
              '<div class="font-bold text-m3-onPrimaryContainer mt-0.5">Mitigasi &amp; HOW</div>' +
              '<div class="text-[11px] text-m3-onPrimaryContainer/80">Adaptif 2-Role OWASP</div>' +
            "</div>" +
          "</div>" +
        "</div>" +

        '<div class="grid md:grid-cols-3 gap-4">' +
          '<div class="bg-white border border-m3-outline rounded-2xl p-4 m3-elev-1 space-y-2">' +
            '<h2 class="text-xs font-bold uppercase tracking-wider text-m3-primary">Resolusi Konflik</h2>' +
            '<ol class="text-xs text-m3-onSurfaceVar space-y-1 list-decimal pl-4">' +
              "<li>Layer (<code class=\"font-mono text-m3-onSurface\">antara</code> sebelum <code class=\"font-mono text-m3-onSurface\">akhir</code>)</li>" +
              "<li>Specificity (jumlah premis terbanyak)</li>" +
              "<li>Bobot <code class=\"font-mono text-m3-onSurface\">cf_pakar</code> tertinggi</li>" +
              "<li>Urutan kode <code class=\"font-mono text-m3-onSurface\">id_rule</code></li>" +
            "</ol>" +
          "</div>" +

          '<div class="bg-white border border-m3-outline rounded-2xl p-4 m3-elev-1 space-y-2">' +
            '<h2 class="text-xs font-bold uppercase tracking-wider text-m3-primary">Rumus Certainty Factor</h2>' +
            '<div class="space-y-1 font-mono text-[11px] bg-m3-surface border border-m3-outline rounded-xl p-3 text-m3-onSurface">' +
              "<div>CF_premis = min(CF premis)</div>" +
              "<div>CF_rule = CF_premis × cf_pakar</div>" +
              "<div>CF_comb = CF1 + CF2×(1−CF1)</div>" +
            "</div>" +
          "</div>" +

          '<div class="bg-white border border-m3-outline rounded-2xl p-4 m3-elev-1 space-y-2">' +
            '<h2 class="text-xs font-bold uppercase tracking-wider text-m3-primary">Fokus &amp; Tim</h2>' +
            '<p class="text-xs text-m3-onSurfaceVar leading-relaxed">Prototipe skrining mandiri portal layanan publik OPD <strong class="text-m3-onSurface">Pemko Banjarbaru</strong> dengan aturan terpisah dari kode program.</p>' +
            '<div class="pt-1.5 border-t border-m3-outline/60 text-[11px] text-m3-onSurfaceVar">' +
              'Basis Pengetahuan OWASP: <strong class="text-m3-onSurface">Elfandy</strong><br>' +
              'Mesin Inferensi &amp; UI: <strong class="text-m3-onSurface">Agung</strong>' +
            "</div>" +
          "</div>" +
        "</div>" +

        '<div class="rounded-xl bg-m3-warnContainer/80 border border-[#f2d09b] px-4 py-2.5 text-[11px] text-m3-onWarnContainer">' +
          '<span class="font-bold">Disclaimer:</span> ' + escapeHtml(SHORT_DISCLAIMER) +
        "</div>" +
      "</section>"
    );
  }

  function openRuleModal(existingRule) {
    const isEdit = Boolean(existingRule);
    const nextNum = state.kb.aturan.length + 1;
    const defaultId = isEdit ? existingRule.id_rule : "R" + String(nextNum).padStart(2, "0");
    const draft = {
      id_rule: defaultId,
      tipe_hasil: isEdit ? existingRule.tipe_hasil : "akhir",
      premis_if: isEdit ? existingRule.premis_if.slice() : [],
      hasil_then: isEdit ? existingRule.hasil_then : state.kb.kesimpulan_akhir[0].id,
      cf_pakar: isEdit ? existingRule.cf_pakar : 0.8,
      sumber: isEdit ? existingRule.sumber : "",
      penjelasan: isEdit ? existingRule.penjelasan : ""
    };

    function renderModalContent() {
      const targetOptions = (draft.tipe_hasil === "antara" ? state.kb.kesimpulan_antara : state.kb.kesimpulan_akhir)
        .map(function (item) {
          const sel = draft.hasil_then === item.id ? " selected" : "";
          return '<option value="' + escapeHtml(item.id) + '"' + sel + ">" + escapeHtml(item.id) + " — " + escapeHtml(item.nama) + "</option>";
        }).join("");

      const premisePool = draft.tipe_hasil === "antara"
        ? state.kb.fakta.map(function (f) {
            return { id: f.id_fakta, label: f.nama };
          })
        : state.kb.kesimpulan_antara.map(function (a) {
            return { id: a.id, label: a.nama };
          }).concat(state.kb.fakta.map(function (f) {
            return { id: f.id_fakta, label: f.nama };
          }));

      const premiseChecks = premisePool.map(function (item) {
        const checked = draft.premis_if.includes(item.id);
        return (
          '<label class="flex items-start gap-2 p-2 rounded-xl border text-xs cursor-pointer transition-colors ' +
            (checked ? "bg-m3-primaryContainer/50 border-m3-primary text-m3-onPrimaryContainer" : "bg-white border-m3-outline text-m3-onSurface hover:bg-m3-surface") + '">' +
            '<input type="checkbox" class="mt-0.5 premise-check accent-[#006A4E]" value="' + escapeHtml(item.id) + '"' + (checked ? " checked" : "") + ">" +
            '<span><strong class="font-mono">' + escapeHtml(item.id) + "</strong> · " + escapeHtml(item.label) + "</span>" +
          "</label>"
        );
      }).join("");

      modalRoot.innerHTML =
        '<div class="bg-white border border-m3-outline rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col m3-elev-3 fade-in">' +
          '<div class="px-6 py-4 border-b border-m3-outline flex items-center justify-between">' +
            '<h2 class="text-base font-bold text-m3-onSurface">' + (isEdit ? "Edit Aturan " + escapeHtml(existingRule.id_rule) : "Tambah Aturan Baru") + "</h2>" +
            '<button id="closeModalBtn" type="button" class="w-8 h-8 rounded-full hover:bg-m3-surfaceContainer text-m3-onSurfaceVar flex items-center justify-center text-lg leading-none">×</button>' +
          "</div>" +
          '<form id="ruleForm" class="p-6 space-y-3.5 overflow-y-auto">' +
            '<div id="ruleFormErrors" class="hidden rounded-xl bg-m3-errorContainer p-3 text-xs text-m3-onErrorContainer space-y-1"></div>' +
            '<div class="grid sm:grid-cols-3 gap-3">' +
              "<div>" +
                '<label class="block text-[11px] font-bold text-m3-onSurfaceVar mb-1">ID Aturan</label>' +
                '<input id="inputRuleId" type="text" value="' + escapeHtml(draft.id_rule) + '" class="w-full px-3 py-2 text-xs font-mono rounded-xl border border-m3-outline focus:outline-none focus:border-m3-primary" required>' +
              "</div>" +
              "<div>" +
                '<label class="block text-[11px] font-bold text-m3-onSurfaceVar mb-1">Tipe Hasil</label>' +
                '<select id="inputRuleType" class="w-full px-3 py-2 text-xs rounded-xl border border-m3-outline focus:outline-none focus:border-m3-primary">' +
                  '<option value="antara"' + (draft.tipe_hasil === "antara" ? " selected" : "") + ">antara (Tahap 1)</option>" +
                  '<option value="akhir"' + (draft.tipe_hasil === "akhir" ? " selected" : "") + ">akhir (Tahap 2)</option>" +
                "</select>" +
              "</div>" +
              "<div>" +
                '<label class="block text-[11px] font-bold text-m3-onSurfaceVar mb-1">CF Pakar (0.05–1.00)</label>' +
                '<input id="inputRuleCf" type="number" step="0.05" min="0.05" max="1" value="' + draft.cf_pakar + '" class="w-full px-3 py-2 text-xs font-mono rounded-xl border border-m3-outline focus:outline-none focus:border-m3-primary" required>' +
              "</div>" +
            "</div>" +

            "<div>" +
              '<label class="block text-[11px] font-bold text-m3-onSurfaceVar mb-1">Target (THEN)</label>' +
              '<select id="inputRuleTarget" class="w-full px-3 py-2 text-xs rounded-xl border border-m3-outline focus:outline-none focus:border-m3-primary">' +
                targetOptions +
              "</select>" +
            "</div>" +

            "<div>" +
              '<label class="block text-[11px] font-bold text-m3-onSurfaceVar mb-1">Premis AND (IF)</label>' +
              '<div class="grid sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto p-0.5">' +
                premiseChecks +
              "</div>" +
            "</div>" +

            "<div>" +
              '<label class="block text-[11px] font-bold text-m3-onSurfaceVar mb-1">Sumber Referensi (Wajib)</label>' +
              '<input id="inputRuleSource" type="text" value="' + escapeHtml(draft.sumber) + '" placeholder="OWASP Top 10:2021 (A03: Injection)" class="w-full px-3 py-2 text-xs rounded-xl border border-m3-outline focus:outline-none focus:border-m3-primary" required>' +
            "</div>" +

            "<div>" +
              '<label class="block text-[11px] font-bold text-m3-onSurfaceVar mb-1">Penjelasan</label>' +
              '<textarea id="inputRuleDesc" rows="2" placeholder="Alasan premis menghasilkan kesimpulan..." class="w-full px-3 py-2 text-xs rounded-xl border border-m3-outline focus:outline-none focus:border-m3-primary" required>' + escapeHtml(draft.penjelasan) + "</textarea>" +
            "</div>" +

            '<div class="flex items-center justify-end gap-2 pt-2 border-t border-m3-outline/60">' +
              '<button id="cancelModalBtn" type="button" class="px-4 py-2 rounded-full text-xs font-semibold text-m3-primary hover:bg-m3-surfaceContainer">Batal</button>' +
              '<button type="submit" class="px-5 py-2 rounded-full bg-m3-primary hover:bg-m3-primaryHover text-white text-xs font-semibold m3-elev-1">Simpan</button>' +
            "</div>" +
          "</form>" +
        "</div>";

      document.getElementById("closeModalBtn").addEventListener("click", closeModal);
      document.getElementById("cancelModalBtn").addEventListener("click", closeModal);

      document.getElementById("inputRuleType").addEventListener("change", function (e) {
        draft.id_rule = document.getElementById("inputRuleId").value.trim();
        draft.cf_pakar = Number(document.getElementById("inputRuleCf").value);
        draft.sumber = document.getElementById("inputRuleSource").value;
        draft.penjelasan = document.getElementById("inputRuleDesc").value;
        draft.tipe_hasil = e.target.value;
        draft.hasil_then = draft.tipe_hasil === "antara"
          ? state.kb.kesimpulan_antara[0].id
          : state.kb.kesimpulan_akhir[0].id;
        draft.premis_if = draft.premis_if.filter(function (p) {
          if (draft.tipe_hasil === "antara") {
            return state.kb.fakta.some(function (f) { return f.id_fakta === p; });
          }
          return true;
        });
        renderModalContent();
      });

      modalRoot.querySelectorAll(".premise-check").forEach(function (chk) {
        chk.addEventListener("change", function () {
          const val = chk.value;
          if (chk.checked && !draft.premis_if.includes(val)) {
            draft.premis_if.push(val);
          } else if (!chk.checked) {
            draft.premis_if = draft.premis_if.filter(function (item) { return item !== val; });
          }
          chk.parentElement.className = "flex items-start gap-2 p-2 rounded-xl border text-xs cursor-pointer transition-colors " +
            (chk.checked ? "bg-m3-primaryContainer/50 border-m3-primary text-m3-onPrimaryContainer" : "bg-white border-m3-outline text-m3-onSurface hover:bg-m3-surface");
        });
      });

      document.getElementById("ruleForm").addEventListener("submit", function (e) {
        e.preventDefault();
        const newRule = {
          id_rule: document.getElementById("inputRuleId").value.trim().toUpperCase(),
          premis_if: draft.premis_if.slice(),
          hasil_then: document.getElementById("inputRuleTarget").value,
          tipe_hasil: document.getElementById("inputRuleType").value,
          cf_pakar: Number(document.getElementById("inputRuleCf").value),
          sumber: document.getElementById("inputRuleSource").value.trim(),
          penjelasan: document.getElementById("inputRuleDesc").value.trim()
        };

        const candidateKb = KBStore.deepClone(state.kb);
        if (isEdit) {
          const idx = candidateKb.aturan.findIndex(function (r) {
            return r.id_rule === existingRule.id_rule;
          });
          candidateKb.aturan[idx] = newRule;
        } else {
          candidateKb.aturan.push(newRule);
        }

        const errors = ExpertEngine.validateKnowledgeBase(candidateKb);
        if (errors.length > 0) {
          const errBox = document.getElementById("ruleFormErrors");
          errBox.classList.remove("hidden");
          errBox.innerHTML = errors.map(function (err) {
            return "<div>• " + escapeHtml(err) + "</div>";
          }).join("");
          return;
        }

        state.kb = candidateKb;
        KBStore.saveCustomKB(state.kb);
        if (state.result) {
          state.result = ExpertEngine.runForwardChaining(state.kb, state.answers);
        }
        closeModal();
        showToast(isEdit ? "Aturan " + newRule.id_rule + " diperbarui." : "Aturan " + newRule.id_rule + " ditambahkan.", "success");
      });
    }

    modalRoot.classList.remove("hidden");
    renderModalContent();
  }

  function closeModal() {
    modalRoot.classList.add("hidden");
    modalRoot.innerHTML = "";
  }

  function runAndShowResult() {
    state.result = ExpertEngine.runForwardChaining(state.kb, state.answers);
    state.resultTab = "risks";
    state.selectedConclusionId = state.result.kesimpulan_akhir.length > 0 ? state.result.kesimpulan_akhir[0].id : null;
    state.expandedTraceSteps = {};
    state.howLayerFilter = "all";
    state.screenStep = "result";
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function bindEvents() {
    const manualBtn = document.getElementById("manualLoadKbBtn");
    if (manualBtn) {
      manualBtn.addEventListener("click", function () {
        importKbInput.click();
      });
    }

    const retryBtn = document.getElementById("retryFetchKbBtn");
    if (retryBtn) {
      retryBtn.addEventListener("click", bootstrap);
    }

    appRoot.querySelectorAll("[data-select-role]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.role = btn.getAttribute("data-select-role");
        render();
      });
    });

    appRoot.querySelectorAll("[data-select-input]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const nextMode = btn.getAttribute("data-select-input");
        state.inputMode = nextMode;
        if (nextMode === "binary") {
          Object.keys(state.answers).forEach(function (fid) {
            state.answers[fid] = Number(state.answers[fid]) > 0 ? 1.0 : 0.0;
          });
        }
        render();
      });
    });

    appRoot.querySelectorAll("[data-quick-scenario]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const kode = btn.getAttribute("data-quick-scenario");
        const scenario = TEST_SCENARIOS.find(function (s) { return s.kode === kode; });
        if (!scenario) {
          return;
        }
        initAnswers();
        state.inputMode = scenario.mode;
        state.activeScenario = kode;
        Object.keys(scenario.inputs).forEach(function (fid) {
          state.answers[fid] = scenario.inputs[fid];
        });
        runAndShowResult();
        showToast("Hasil skenario " + kode + " ditampilkan.", "info");
      });
    });

    const startBtn = document.getElementById("startAssessmentBtn");
    if (startBtn) {
      startBtn.addEventListener("click", function () {
        state.screenStep = "assessment";
        state.activeCategory = 0;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    const backToIntroBtn = document.getElementById("backToIntroBtn");
    if (backToIntroBtn) {
      backToIntroBtn.addEventListener("click", function () {
        state.screenStep = "intro";
        render();
      });
    }

    const scenarioSelect = document.getElementById("scenarioSelect");
    if (scenarioSelect) {
      scenarioSelect.addEventListener("change", function (e) {
        const kode = e.target.value;
        state.activeScenario = kode;
        if (!kode) {
          return;
        }
        const scenario = TEST_SCENARIOS.find(function (s) { return s.kode === kode; });
        if (!scenario) {
          return;
        }
        initAnswers();
        state.inputMode = scenario.mode;
        Object.keys(scenario.inputs).forEach(function (fid) {
          state.answers[fid] = scenario.inputs[fid];
        });
        state.activeCategory = -1;
        showToast("Skenario " + kode + " dimuat.", "info");
      });
    }

    const resetAnswersBtn = document.getElementById("resetAnswersBtn");
    if (resetAnswersBtn) {
      resetAnswersBtn.addEventListener("click", function () {
        initAnswers();
        state.activeScenario = "";
        state.openWhy = {};
        showToast("Jawaban direset ke 0.0.", "info");
      });
    }

    appRoot.querySelectorAll("[data-cat-index]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.activeCategory = Number(btn.getAttribute("data-cat-index"));
        render();
      });
    });

    appRoot.querySelectorAll("[data-answer-fact]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const fid = btn.getAttribute("data-answer-fact");
        const val = Number(btn.getAttribute("data-answer-val"));
        state.answers[fid] = val;
        state.activeScenario = "";
        render();
      });
    });

    appRoot.querySelectorAll("[data-toggle-why]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const fid = btn.getAttribute("data-toggle-why");
        state.openWhy[fid] = !state.openWhy[fid];
        render();
      });
    });

    const prevCatBtn = document.getElementById("prevCatBtn");
    if (prevCatBtn) {
      prevCatBtn.addEventListener("click", function () {
        state.activeCategory = Math.max(0, state.activeCategory - 1);
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    const nextCatBtn = document.getElementById("nextCatBtn");
    if (nextCatBtn) {
      nextCatBtn.addEventListener("click", function () {
        const total = getCategories().length;
        state.activeCategory = Math.min(total - 1, state.activeCategory + 1);
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    const runAnalysisBtn = document.getElementById("runAnalysisBtn");
    if (runAnalysisBtn) {
      runAnalysisBtn.addEventListener("click", runAndShowResult);
    }

    const sidebarAnalyzeBtn = document.getElementById("sidebarAnalyzeBtn");
    if (sidebarAnalyzeBtn) {
      sidebarAnalyzeBtn.addEventListener("click", runAndShowResult);
    }

    const editAnswersBtn = document.getElementById("editAnswersBtn");
    if (editAnswersBtn) {
      editAnswersBtn.addEventListener("click", function () {
        state.screenStep = "assessment";
        render();
      });
    }

    const newScreeningBtn = document.getElementById("newScreeningBtn");
    if (newScreeningBtn) {
      newScreeningBtn.addEventListener("click", function () {
        initAnswers();
        state.activeScenario = "";
        state.openWhy = {};
        state.checkedMitigations = {};
        state.result = null;
        state.screenStep = "intro";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    appRoot.querySelectorAll("[data-result-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.resultTab = btn.getAttribute("data-result-tab");
        render();
      });
    });

    appRoot.querySelectorAll("[data-select-conclusion]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selectedConclusionId = btn.getAttribute("data-select-conclusion");
        render();
      });
    });

    appRoot.querySelectorAll("[data-toggle-mitigation]").forEach(function (chk) {
      chk.addEventListener("change", function () {
        const key = chk.getAttribute("data-toggle-mitigation");
        state.checkedMitigations[key] = chk.checked;
        render();
      });
    });

    appRoot.querySelectorAll("[data-how-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.howLayerFilter = btn.getAttribute("data-how-filter");
        render();
      });
    });

    appRoot.querySelectorAll("[data-toggle-trace-step]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const step = Number(btn.getAttribute("data-toggle-trace-step"));
        state.expandedTraceSteps[step] = !state.expandedTraceSteps[step];
        render();
      });
    });

    appRoot.querySelectorAll("[data-kb-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.kbTab = btn.getAttribute("data-kb-tab");
        render();
      });
    });

    appRoot.querySelectorAll("[data-kb-layer]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.kbLayerFilter = btn.getAttribute("data-kb-layer");
        render();
      });
    });

    const kbSearchInput = document.getElementById("kbSearchInput");
    if (kbSearchInput) {
      kbSearchInput.addEventListener("input", function (e) {
        const pos = e.target.selectionStart;
        state.kbSearch = e.target.value;
        render();
        const nextInput = document.getElementById("kbSearchInput");
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    const addRuleBtn = document.getElementById("addRuleBtn");
    if (addRuleBtn) {
      addRuleBtn.addEventListener("click", function () {
        openRuleModal(null);
      });
    }

    appRoot.querySelectorAll("[data-edit-rule]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const rid = btn.getAttribute("data-edit-rule");
        const rule = state.kb.aturan.find(function (r) { return r.id_rule === rid; });
        if (rule) {
          openRuleModal(rule);
        }
      });
    });

    appRoot.querySelectorAll("[data-delete-rule]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const rid = btn.getAttribute("data-delete-rule");
        if (!window.confirm("Hapus aturan " + rid + "?")) {
          return;
        }
        const candidateKb = KBStore.deepClone(state.kb);
        candidateKb.aturan = candidateKb.aturan.filter(function (r) { return r.id_rule !== rid; });
        state.kb = candidateKb;
        KBStore.saveCustomKB(state.kb);
        if (state.result) {
          state.result = ExpertEngine.runForwardChaining(state.kb, state.answers);
        }
        showToast("Aturan " + rid + " dihapus.", "info");
      });
    });

    const exportKbBtn = document.getElementById("exportKbBtn");
    if (exportKbBtn) {
      exportKbBtn.addEventListener("click", function () {
        KBStore.exportKBFile(state.kb);
        showToast("knowledge_base.json diekspor.", "success");
      });
    }

    const triggerImportKbBtn = document.getElementById("triggerImportKbBtn");
    if (triggerImportKbBtn) {
      triggerImportKbBtn.addEventListener("click", function () {
        importKbInput.click();
      });
    }

    const resetKbBtn = document.getElementById("resetKbBtn");
    if (resetKbBtn) {
      resetKbBtn.addEventListener("click", function () {
        if (!window.confirm("Reset basis pengetahuan ke default?")) {
          return;
        }
        KBStore.clearCustomKB();
        state.kb = KBStore.deepClone(state.defaultKb);
        if (state.result) {
          state.result = ExpertEngine.runForwardChaining(state.kb, state.answers);
        }
        showToast("Basis pengetahuan dikembalikan ke default.", "success");
      });
    }
  }

  function render() {
    updateHeaderNav();
    if (!state.kb) {
      appRoot.innerHTML = renderLoadError() + renderToast();
      bindEvents();
      return;
    }

    let content = "";
    if (state.nav === "screening") {
      if (state.screenStep === "intro") {
        content = renderIntroView();
      } else if (state.screenStep === "assessment") {
        content = renderAssessmentView();
      } else {
        content = renderResultView();
      }
    } else if (state.nav === "kb") {
      content = renderKBView();
    } else {
      content = renderAboutView();
    }

    appRoot.innerHTML = content + renderToast();
    bindEvents();
  }

  document.querySelectorAll(".nav-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.nav = btn.getAttribute("data-nav");
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  document.getElementById("brandHomeBtn").addEventListener("click", function () {
    state.nav = "screening";
    state.screenStep = "intro";
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  modalRoot.addEventListener("click", function (e) {
    if (e.target === modalRoot) {
      closeModal();
    }
  });

  importKbInput.addEventListener("change", function (e) {
    const file = e.target.files && e.target.files[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(String(reader.result));
        const errors = ExpertEngine.validateKnowledgeBase(parsed);
        if (errors.length > 0) {
          showToast("JSON tidak valid: " + errors[0], "error");
          return;
        }
        state.kb = parsed;
        if (!state.defaultKb) {
          state.defaultKb = KBStore.deepClone(parsed);
        }
        KBStore.saveCustomKB(parsed);
        state.loadError = null;
        initAnswers();
        showToast("Basis pengetahuan dimuat.", "success");
      } catch (err) {
        showToast("Format JSON tidak valid.", "error");
      }
    };
    reader.readAsText(file);
    importKbInput.value = "";
  });

  async function bootstrap() {
    try {
      const fetched = await KBStore.fetchDefaultKB();
      state.defaultKb = fetched;
      const custom = KBStore.loadCustomKB();
      state.kb = custom ? custom : KBStore.deepClone(fetched);
      state.loadError = null;
      initAnswers();
      render();
    } catch (error) {
      const custom = KBStore.loadCustomKB();
      if (custom) {
        state.kb = custom;
        state.defaultKb = KBStore.deepClone(custom);
        state.loadError = null;
        initAnswers();
        render();
        return;
      }
      state.kb = null;
      state.loadError = error.message || "Gagal memuat data/knowledge_base.json.";
      render();
    }
  }

  bootstrap();
})();
