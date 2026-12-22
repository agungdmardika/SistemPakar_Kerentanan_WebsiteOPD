(function () {
  const TEST_SCENARIOS = [
    {
      kode: "TC-01",
      nama: "Web Shell & Defacement (Unggah Berkas)",
      inputs: { F01: 1.0, F02: 1.0, F03: 0.7, F04: 0.7 }
    },
    {
      kode: "TC-02",
      nama: "Pengambilalihan Panel Admin (Autentikasi Lemah)",
      inputs: { F05: 1.0, F06: 1.0, F07: 1.0, F16: 1.0 }
    },
    {
      kode: "TC-03",
      nama: "Injeksi & Sisipan Judi Online (R20)",
      inputs: { F08: 1.0, F09: 0.7, F10: 1.0, F11: 0.7, F12: 0.7, F13: 1.0 }
    },
    {
      kode: "TC-04",
      nama: "Kebocoran Data & IDOR (Termasuk 0.4)",
      inputs: { F05: 0.4, F06: 0.7, F14: 1.0, F15: 1.0, F16: 0.7 }
    },
    {
      kode: "TC-05",
      nama: "Multi-Kerentanan Eskalasi Kritis (R19)",
      inputs: { F01: 1.0, F02: 0.7, F03: 0.7, F05: 1.0, F06: 1.0, F07: 0.7, F11: 1.0, F13: 0.7 }
    },
    {
      kode: "TC-06",
      nama: "Portal Relatif Aman (Kasus Negatif)",
      inputs: { F01: 1.0, F08: 1.0, F14: 1.0 }
    }
  ];

  const SHORT_DISCLAIMER =
    "Prototipe skrining awal (self-assessment) untuk portal web OPD. Bukan sistem resmi instansi dan bukan pengganti audit keamanan atau penanganan CSIRT/Diskominfo.";

  const state = {
    kb: null,
    loadError: null,
    nav: "screening",
    screenStep: "intro",
    lastRouteKey: "",
    role: "developer",
    portalName: "",
    portalUrl: "",
    activeCategory: 0,
    answers: {},
    openWhy: {},
    result: null,
    resultTimestamp: "",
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
  const fallbackKbInput = document.getElementById("fallbackKbInput");
  const headerVersion = document.getElementById("headerVersion");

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

  function formatTimestamp(date) {
    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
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
      state.answers[fact.id_fakta] = null;
    });
  }

  function getAnsweredCount() {
    return Object.values(state.answers).filter(function (v) {
      return v !== null && v !== undefined;
    }).length;
  }

  function getActiveSymptomCount() {
    return Object.values(state.answers).filter(function (v) {
      return v !== null && Number(v) > 0;
    }).length;
  }

  function getNumericFacts() {
    const out = {};
    Object.keys(state.answers).forEach(function (fid) {
      const v = state.answers[fid];
      out[fid] = v === null || v === undefined ? 0 : Number(v);
    });
    return out;
  }

  function showToast(message, tone) {
    state.toast = { message: message, tone: tone || "info" };
    renderToastOnly();
    setTimeout(function () {
      if (state.toast && state.toast.message === message) {
        state.toast = null;
        renderToastOnly();
      }
    }, 2800);
  }

  function renderToastOnly() {
    const existing = document.getElementById("appToast");
    if (existing) {
      existing.remove();
    }
    if (!state.toast) {
      return;
    }
    const styles = state.toast.tone === "error"
      ? "bg-m3-error text-white"
      : state.toast.tone === "success"
        ? "bg-m3-primary text-white"
        : "bg-[#2e3532] text-white";
    const el = document.createElement("div");
    el.id = "appToast";
    el.className = "no-print fixed bottom-4 right-4 z-40 px-4 py-2.5 rounded-xl text-xs font-medium m3-elev-3 fade-in " + styles;
    el.textContent = state.toast.message;
    document.body.appendChild(el);
  }

  function getSymbolName(id) {
    if (!state.kb) {
      return id;
    }
    const fact = (state.kb.fakta || []).find(function (f) { return f.id_fakta === id; });
    if (fact) {
      return fact.nama;
    }
    const antara = (state.kb.kesimpulan_antara || []).find(function (a) { return a.id === id; });
    if (antara) {
      return antara.nama;
    }
    const akhir = (state.kb.kesimpulan_akhir || []).find(function (k) { return k.id === id; });
    if (akhir) {
      return akhir.nama;
    }
    return id;
  }

  function getScaleOptions() {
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

  function updateHeaderNav() {
    document.querySelectorAll(".nav-btn").forEach(function (btn) {
      const target = btn.getAttribute("data-nav");
      const active = state.nav === target;
      btn.className = active
        ? "nav-btn px-4 py-2 text-xs font-bold rounded-full bg-m3-primaryContainer text-m3-onPrimaryContainer transition-colors"
        : "nav-btn px-4 py-2 text-xs font-medium rounded-full text-m3-onSurfaceVar hover:bg-m3-surfaceContainer hover:text-m3-onSurface transition-colors";
    });
    if (state.kb && state.kb.metadata) {
      headerVersion.textContent = "Self-Assessment Portal OPD · OWASP v" + state.kb.metadata.versi;
    }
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

  function renderIntroView(animateClass) {
    const isDev = state.role === "developer";

    return (
      '<section class="space-y-4 ' + animateClass + '">' +
        '<div class="relative rounded-3xl bg-gradient-to-br from-[#e2f5ec] via-[#f1faf6] to-white border border-m3-outline m3-elev-1 overflow-hidden">' +
          '<img src="assets/vector%20banjarbaru.png" alt="" aria-hidden="true" class="pointer-events-none select-none absolute right-0 bottom-0 h-[108%] w-auto max-w-[65%] sm:max-w-[52%] object-contain object-right-bottom opacity-20 sm:opacity-25">' +
          '<div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#e5f6ee] via-[#f1faf6]/85 to-transparent"></div>' +
          '<div class="relative z-10 m3-grid p-6 sm:p-8">' +
            '<div class="space-y-3.5 max-w-2xl">' +
              '<div class="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-m3-primary select-none">' +
                '<span class="w-2 h-2 rounded-sm bg-amber-500"></span>' +
                "Self-Assessment OWASP" +
              "</div>" +
              '<h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-m3-onPrimaryContainer leading-tight">' +
                "Triage Kerentanan Portal Web OPD" +
              "</h1>" +
              '<p class="text-xs sm:text-sm text-m3-onSurfaceVar leading-relaxed max-w-xl">' +
                "Skrining mandiri risiko defacement, web shell, dan penyisipan konten ilegal pada portal layanan publik OPD beserta prioritas mitigasinya." +
              "</p>" +
              '<div class="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-m3-outline/70 select-none">' +
                '<div class="flex items-baseline gap-1.5"><span class="font-mono text-base font-extrabold text-m3-primary">' + state.kb.fakta.length + '</span><span class="text-xs text-m3-onSurfaceVar">Fakta</span></div>' +
                '<span class="h-3.5 w-px bg-m3-outline"></span>' +
                '<div class="flex items-baseline gap-1.5"><span class="font-mono text-base font-extrabold text-m3-primary">' + state.kb.kesimpulan_antara.length + '</span><span class="text-xs text-m3-onSurfaceVar">Antara</span></div>' +
                '<span class="h-3.5 w-px bg-m3-outline"></span>' +
                '<div class="flex items-baseline gap-1.5"><span class="font-mono text-base font-extrabold text-m3-primary">' + state.kb.kesimpulan_akhir.length + '</span><span class="text-xs text-m3-onSurfaceVar">Risiko Akhir</span></div>' +
                '<span class="h-3.5 w-px bg-m3-outline"></span>' +
                '<div class="flex items-baseline gap-1.5"><span class="font-mono text-base font-extrabold text-m3-onPrimaryContainer">' + state.kb.aturan.length + '</span><span class="text-xs font-medium text-m3-onSurfaceVar">Aturan OWASP</span></div>' +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +

        '<div class="grid lg:grid-cols-12 gap-4">' +
          '<div class="lg:col-span-7 bg-white border border-m3-outline rounded-2xl p-4 sm:p-5 m3-elev-1 space-y-4">' +
            '<div class="space-y-2.5">' +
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

            '<div class="pt-3 border-t border-m3-outline/60 space-y-2.5">' +
              '<div class="flex items-center justify-between">' +
                '<h2 class="text-xs font-bold uppercase tracking-wider text-m3-primary">2. Identitas Portal (Opsional)</h2>' +
                '<span class="text-[11px] text-m3-onSurfaceVar">Tercantum di laporan cetak</span>' +
              "</div>" +
              '<div class="grid sm:grid-cols-2 gap-2.5">' +
                '<input id="portalNameInput" type="text" value="' + escapeHtml(state.portalName) + '" placeholder="Nama OPD (mis. Dinas Kesehatan)" class="w-full px-3.5 py-2 text-xs rounded-xl border border-m3-outline bg-m3-surface/60 focus:bg-white focus:outline-none focus:border-m3-primary">' +
                '<input id="portalUrlInput" type="text" value="' + escapeHtml(state.portalUrl) + '" placeholder="URL Portal (mis. layanan.opd.go.id)" class="w-full px-3.5 py-2 text-xs font-mono rounded-xl border border-m3-outline bg-m3-surface/60 focus:bg-white focus:outline-none focus:border-m3-primary">' +
              "</div>" +
            "</div>" +
          "</div>" +

          '<div class="lg:col-span-5 bg-white border border-m3-outline rounded-2xl p-4 sm:p-5 m3-elev-1 flex flex-col justify-between gap-4">' +
            '<div class="space-y-3">' +
              '<h2 class="text-xs font-bold uppercase tracking-wider text-m3-primary">3. Cara Menjawab</h2>' +
              '<p class="text-xs text-m3-onSurfaceVar leading-relaxed">' +
                "Jawab setiap kondisi portal sesuai tingkat keyakinan pengamatan Anda:" +
              "</p>" +
              '<div class="grid grid-cols-2 gap-1.5 select-none text-[11px]">' +
                '<div class="rounded-lg bg-m3-surface border border-m3-outline/70 px-2.5 py-1.5 flex items-center justify-between">' +
                  '<span class="font-semibold text-m3-onSurface">Tidak</span>' +
                  '<span class="font-mono text-[10px] text-m3-onSurfaceVar">0%</span>' +
                "</div>" +
                '<div class="rounded-lg bg-m3-surface border border-m3-outline/70 px-2.5 py-1.5 flex items-center justify-between">' +
                  '<span class="font-semibold text-m3-onSurface">Kurang Yakin</span>' +
                  '<span class="font-mono text-[10px] text-m3-primary">40%</span>' +
                "</div>" +
                '<div class="rounded-lg bg-m3-surface border border-m3-outline/70 px-2.5 py-1.5 flex items-center justify-between">' +
                  '<span class="font-semibold text-m3-onSurface">Yakin</span>' +
                  '<span class="font-mono text-[10px] text-m3-primary">70%</span>' +
                "</div>" +
                '<div class="rounded-lg bg-m3-primaryContainer/55 border border-[#9fdac4] px-2.5 py-1.5 flex items-center justify-between">' +
                  '<span class="font-bold text-m3-onPrimaryContainer">Sangat Yakin</span>' +
                  '<span class="font-mono text-[10px] font-bold text-m3-primary">100%</span>' +
                "</div>" +
              "</div>" +
            "</div>" +

            '<button id="startAssessmentBtn" type="button" class="w-full py-3 px-5 rounded-full bg-m3-primary hover:bg-m3-primaryHover text-white text-sm font-semibold m3-elev-1 transition-all inline-flex items-center justify-center gap-2">' +
              "<span>Mulai Skrining Portal</span>" +
              '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">' +
                '<path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"></path>' +
              "</svg>" +
            "</button>" +
          "</div>" +
        "</div>" +

        '<div class="rounded-xl bg-m3-warnContainer/80 border border-[#f2d09b] px-4 py-2.5 text-[11px] text-m3-onWarnContainer leading-relaxed">' +
          '<span class="font-bold">Disclaimer:</span> ' + escapeHtml(SHORT_DISCLAIMER) +
        "</div>" +
      "</section>"
    );
  }

  function renderAssessmentView(animateClass) {
    const categories = getCategories();
    const isAllView = state.activeCategory === -1;
    const currentCat = isAllView ? null : categories[state.activeCategory] || categories[0];
    const visibleFacts = isAllView ? state.kb.fakta : currentCat.items;
    const totalFacts = state.kb.fakta.length;
    const answeredCount = getAnsweredCount();
    const activeCount = getActiveSymptomCount();
    const progressPct = totalFacts > 0 ? Math.round((answeredCount / totalFacts) * 100) : 0;
    const scaleOptions = getScaleOptions();
    const livePreview = ExpertEngine.runForwardChaining(state.kb, getNumericFacts());

    const unansweredInVisible = visibleFacts.filter(function (f) {
      return state.answers[f.id_fakta] === null || state.answers[f.id_fakta] === undefined;
    }).length;

    const scenarioOptions = TEST_SCENARIOS.map(function (sc) {
      const selected = state.activeScenario === sc.kode ? " selected" : "";
      return '<option value="' + sc.kode + '"' + selected + ">" + sc.kode + " · " + escapeHtml(sc.nama) + "</option>";
    }).join("");

    const mobileCategoryTabs = categories.map(function (cat, idx) {
      const isCurrent = state.activeCategory === idx;
      const doneInCat = cat.items.filter(function (f) { return state.answers[f.id_fakta] !== null; }).length;
      return (
        '<button type="button" data-cat-index="' + idx + '" class="px-3 py-1.5 rounded-full text-[11px] whitespace-nowrap border transition-colors ' +
          (isCurrent ? "bg-m3-primaryContainer border-m3-primary text-m3-onPrimaryContainer font-bold" : "bg-white border-m3-outline text-m3-onSurfaceVar font-medium") + '">' +
          (idx + 1) + ". " + escapeHtml(cat.name) + " (" + doneInCat + "/" + cat.items.length + ")" +
        "</button>"
      );
    }).join("");

    const sidebarCategories = categories.map(function (cat, idx) {
      const doneInCat = cat.items.filter(function (f) {
        return state.answers[f.id_fakta] !== null && state.answers[f.id_fakta] !== undefined;
      }).length;
      const activeInCat = cat.items.filter(function (f) {
        return state.answers[f.id_fakta] !== null && Number(state.answers[f.id_fakta]) > 0;
      }).length;
      const isCurrent = state.activeCategory === idx;
      const allDone = doneInCat === cat.items.length;
      return (
        '<button type="button" data-cat-index="' + idx + '" class="w-full text-left px-3.5 py-2 rounded-full text-xs flex items-center justify-between gap-2 transition-colors ' +
          (isCurrent ? "bg-m3-primaryContainer text-m3-onPrimaryContainer font-bold" : "text-m3-onSurfaceVar hover:bg-m3-surfaceContainer hover:text-m3-onSurface font-medium") + '">' +
          '<span class="truncate flex items-center gap-1.5">' +
            (activeInCat > 0
              ? '<span class="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0"></span>'
              : allDone
                ? '<span class="w-1.5 h-1.5 rounded-full bg-m3-primary shrink-0"></span>'
                : '<span class="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0"></span>') +
            '<span class="truncate">' + (idx + 1) + ". " + escapeHtml(cat.name) + "</span>" +
          "</span>" +
          '<span class="font-mono text-[10px] px-1.5 py-0.5 rounded ' +
            (allDone
              ? "bg-m3-primary/15 text-m3-primary font-semibold"
              : "text-m3-onSurfaceVar") + '">' +
            doneInCat + "/" + cat.items.length +
          "</span>" +
        "</button>"
      );
    }).join("");

    const liveRisksHtml = answeredCount === 0
      ? '<div class="text-[11px] text-m3-onSurfaceVar py-1">Mulai periksa gejala untuk melihat pratinjau risiko.</div>'
      : livePreview.kesimpulan_akhir.length === 0
        ? '<div class="text-[11px] text-m3-onSurfaceVar py-1">Belum ada risiko terpicu dari ' + answeredCount + " gejala diperiksa.</div>"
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
      const rawVal = state.answers[fid];
      const isAnswered = rawVal !== null && rawVal !== undefined;
      const currentVal = isAnswered ? Number(rawVal) : null;
      const questionText = state.role === "developer" ? fact.pertanyaan_dev : fact.pertanyaan_non_dev;
      const isWhyOpen = Boolean(state.openWhy[fid]);
      const whyData = isWhyOpen ? ExpertEngine.getWhyExplanation(state.kb, fid) : null;

      const optionButtons = scaleOptions.map(function (opt) {
        const selected = isAnswered && Math.abs(currentVal - opt.nilai) < 0.0001;
        let btnClass = "bg-white text-m3-onSurfaceVar hover:bg-m3-surfaceContainer hover:text-m3-onSurface";
        if (selected && opt.nilai === 0) {
          btnClass = "bg-m3-surfaceHigh text-m3-onSurface font-bold";
        } else if (selected && opt.nilai > 0) {
          btnClass = "bg-m3-primary text-white font-semibold";
        }
        return (
          '<button type="button" data-answer-fact="' + fid + '" data-answer-val="' + opt.nilai + '" class="px-3 py-2 sm:py-1.5 text-[11px] sm:text-xs transition-colors text-center ' + btnClass + '">' +
            escapeHtml(opt.label) +
          "</button>"
        );
      }).join("");

      const statusBadge = !isAnswered
        ? '<span class="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-m3-warnContainer/80 text-m3-onWarnContainer">Belum diperiksa</span>'
        : currentVal === 0
          ? '<span class="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-m3-surfaceContainer text-m3-onSurfaceVar">Terkonfirmasi Tidak</span>'
          : '<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-m3-primaryContainer text-m3-onPrimaryContainer">Terdeteksi</span>';

      const whyBox = isWhyOpen && whyData
        ? '<div class="mt-3 rounded-xl bg-m3-surface border border-m3-outline p-3 space-y-2 fade-in">' +
            '<p class="text-xs text-m3-onSurface leading-relaxed"><span class="font-bold text-m3-primary">Alasan (WHY):</span> ' + escapeHtml(whyData.why) + "</p>" +
            '<div class="space-y-1">' +
              '<div class="text-[10px] font-bold uppercase tracking-wider text-m3-onSurfaceVar">Berpengaruh pada aturan (' + whyData.rules.length + "):</div>" +
              whyData.rules.map(function (r) {
                const premisReadable = r.premis_if.map(function (pid) {
                  return pid + " (" + getSymbolName(pid) + ")";
                }).join(" DAN ");
                return (
                  '<div class="text-[11px] bg-white border border-m3-outline/80 rounded-lg px-2.5 py-1.5 text-m3-onSurface leading-snug select-none">' +
                    '<strong class="font-mono text-m3-primary mr-1">' + escapeHtml(r.id_rule) + ":</strong> " +
                    '<span class="text-m3-onSurfaceVar">Jika</span> ' + escapeHtml(premisReadable) +
                    ' <span class="text-m3-onSurfaceVar">→</span> <strong class="text-m3-onSurface">' + escapeHtml(r.hasil_then) + " · " + escapeHtml(r.hasil_nama) + "</strong>" +
                  "</div>"
                );
              }).join("") +
            "</div>" +
          "</div>"
        : "";

      const optionGridClass = scaleOptions.length === 2
        ? "grid grid-cols-2 sm:inline-flex rounded-full border border-m3-outline overflow-hidden divide-x divide-m3-outline max-w-xs sm:max-w-none"
        : "grid grid-cols-2 sm:inline-flex rounded-xl sm:rounded-full border border-m3-outline overflow-hidden gap-px bg-m3-outline";

      return (
        '<div class="p-4 transition-colors ' + (isAnswered && currentVal > 0 ? "bg-m3-primaryContainer/20" : "bg-white") + '">' +
          '<div class="flex items-start justify-between gap-3">' +
            '<div class="min-w-0 space-y-1">' +
              '<div class="flex items-center gap-2 flex-wrap select-none">' +
                '<span class="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded ' + (isAnswered && currentVal > 0 ? "bg-m3-primary text-white" : "bg-m3-surfaceContainer text-m3-onSurfaceVar") + '">' + escapeHtml(fid) + "</span>" +
                '<span class="text-[11px] font-semibold text-m3-onSurfaceVar">' + escapeHtml(fact.nama) + "</span>" +
                statusBadge +
                (isAllView ? '<span class="text-[10px] text-slate-400">· ' + escapeHtml(fact.kategori) + "</span>" : "") +
              "</div>" +
              '<p class="text-[13px] sm:text-sm font-medium text-m3-onSurface leading-snug">' + escapeHtml(questionText) + "</p>" +
            "</div>" +
            '<button type="button" data-toggle-why="' + fid + '" class="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold px-3 py-1 rounded-full border transition-all cursor-pointer ' +
              (isWhyOpen ? "border-m3-primary bg-m3-primary text-white m3-elev-1" : "border-m3-primary/40 bg-white text-m3-primary hover:bg-m3-primaryContainer/60 m3-elev-1") + '">' +
              '<svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><path stroke-linecap="round" stroke-linejoin="round" d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3m.08 4h.01"></path></svg>' +
              "<span>WHY</span>" +
            "</button>" +
          "</div>" +
          '<div class="mt-3">' +
            '<div class="' + optionGridClass + '">' +
              optionButtons +
            "</div>" +
          "</div>" +
          whyBox +
        "</div>"
      );
    }).join("");

    const isReadyToAnalyze = totalFacts > 0 && answeredCount === totalFacts;
    const remainingCount = Math.max(0, totalFacts - answeredCount);
    const firstIncompleteCatIdx = categories.findIndex(function (cat) {
      return cat.items.some(function (f) {
        return state.answers[f.id_fakta] === null || state.answers[f.id_fakta] === undefined;
      });
    });

    const hasPrev = !isAllView && state.activeCategory > 0;
    const hasNext = !isAllView && state.activeCategory < categories.length - 1;

    let primaryBottomAction = "";
    if (isReadyToAnalyze) {
      primaryBottomAction =
        '<button id="runAnalysisBtn" type="button" class="px-6 py-2.5 rounded-full bg-m3-primary hover:bg-m3-primaryHover text-white text-xs sm:text-sm font-semibold m3-elev-2 transition-all inline-flex items-center gap-2">' +
          "<span>Analisis &amp; Lihat Hasil</span>" +
          '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"></path></svg>' +
        "</button>";
    } else if (hasNext) {
      primaryBottomAction =
        '<button id="nextCatBtn" type="button" class="px-6 py-2.5 rounded-full bg-m3-primary hover:bg-m3-primaryHover text-white text-xs sm:text-sm font-semibold m3-elev-2 transition-all inline-flex items-center gap-2">' +
          "<span>Kategori Berikutnya</span>" +
          '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"></path></svg>' +
        "</button>";
    } else {
      primaryBottomAction =
        '<button id="jumpIncompleteBtn" type="button" data-jump-cat="' + (firstIncompleteCatIdx >= 0 ? firstIncompleteCatIdx : 0) + '" class="px-5 py-2.5 rounded-full bg-m3-warnContainer hover:bg-[#fbdca8] text-m3-onWarnContainer text-xs sm:text-sm font-bold border border-[#f2cfa0] transition-colors inline-flex items-center gap-2">' +
          "<span>Lengkapi " + remainingCount + " Gejala Tersisa →</span>" +
        "</button>";
    }

    return (
      '<section class="grid lg:grid-cols-[260px_1fr] gap-4 items-start ' + animateClass + '">' +
        '<aside class="order-2 lg:order-1 space-y-3 lg:sticky lg:top-[80px]">' +
          '<div class="hidden lg:block bg-white border border-m3-outline rounded-2xl p-3 m3-elev-1 space-y-2">' +
            '<div class="px-2 space-y-1.5">' +
              '<div class="flex items-center justify-between text-[11px]">' +
                '<span class="font-bold uppercase tracking-wider text-m3-onSurfaceVar">Progres</span>' +
                '<span class="font-mono font-bold text-m3-primary">' + answeredCount + "/" + totalFacts + "</span>" +
              "</div>" +
              '<div class="h-1.5 w-full rounded-full bg-m3-surfaceContainer overflow-hidden">' +
                '<div class="h-full rounded-full bg-m3-primary transition-all" style="width:' + progressPct + '%"></div>' +
              "</div>" +
            "</div>" +
            '<div class="space-y-1">' + sidebarCategories + "</div>" +
            '<div class="pt-1.5 border-t border-m3-outline/70">' +
              '<button type="button" data-cat-index="-1" class="w-full text-left px-3.5 py-2 rounded-full text-xs flex items-center justify-between transition-colors ' +
                (isAllView ? "bg-m3-primaryContainer text-m3-onPrimaryContainer font-bold" : "text-m3-onSurfaceVar hover:bg-m3-surfaceContainer font-medium") + '">' +
                "<span>Semua Gejala</span>" +
                '<span class="font-mono text-[10px]">' + totalFacts + "</span>" +
              "</button>" +
            "</div>" +
          "</div>" +

          '<div class="rounded-2xl bg-m3-surfaceContainer border border-m3-outline p-3.5 space-y-2.5 m3-elev-1">' +
            '<div class="flex items-center justify-between select-none">' +
              '<span class="text-[11px] font-bold uppercase tracking-wider text-m3-primary">Pratinjau Live</span>' +
              '<span class="font-mono text-[10px] font-semibold text-m3-onSurfaceVar">' + activeCount + " aktif · " + livePreview.how_trace.length + " rule</span>" +
            "</div>" +
            liveRisksHtml +
            (isReadyToAnalyze
              ? '<button id="sidebarAnalyzeBtn" type="button" class="w-full py-2 px-4 rounded-full bg-m3-primary hover:bg-m3-primaryHover text-white text-xs font-semibold m3-elev-1 transition-colors">Lihat Laporan Hasil →</button>'
              : '<div class="pt-1 border-t border-m3-outline/70 text-[11px] text-m3-onSurfaceVar leading-snug select-none">Tersisa <strong class="text-m3-onSurface">' + remainingCount + " gejala</strong> belum diperiksa.</div>") +
          "</div>" +
        "</aside>" +

        '<div class="order-1 lg:order-2 space-y-3 min-w-0">' +
          '<div class="bg-white border border-m3-outline rounded-2xl px-4 py-2.5 m3-elev-1 flex flex-wrap items-center justify-between gap-2">' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<button id="backToIntroBtn" type="button" class="text-xs font-semibold text-m3-primary hover:underline pr-2 border-r border-m3-outline">← Beranda</button>' +
              '<div class="inline-flex rounded-full border border-m3-outline overflow-hidden divide-x divide-m3-outline text-[11px]">' +
                '<button type="button" data-select-role="developer" class="px-2.5 py-1 font-semibold ' + (state.role === "developer" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-white text-m3-onSurfaceVar") + '">Developer</button>' +
                '<button type="button" data-select-role="non_developer" class="px-2.5 py-1 font-semibold ' + (state.role === "non_developer" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-white text-m3-onSurfaceVar") + '">Non-Dev</button>' +
              "</div>" +
            "</div>" +
            '<div class="flex flex-wrap items-center gap-1.5">' +
              '<select id="scenarioSelect" class="text-[11px] bg-m3-surface border border-m3-outline rounded-full px-3 py-1 text-m3-onSurface focus:outline-none focus:border-m3-primary">' +
                '<option value="">Simulasi Kasus...</option>' +
                scenarioOptions +
              "</select>" +
              '<button id="resetAnswersBtn" type="button" class="text-[11px] font-semibold px-3 py-1 rounded-full border border-m3-outline text-m3-onSurfaceVar hover:bg-m3-surfaceContainer">Reset</button>' +
            "</div>" +
          "</div>" +

          '<div class="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-1">' +
            mobileCategoryTabs +
            '<button type="button" data-cat-index="-1" class="px-3 py-1.5 rounded-full text-[11px] whitespace-nowrap border ' +
              (isAllView ? "bg-m3-primaryContainer border-m3-primary text-m3-onPrimaryContainer font-bold" : "bg-white border-m3-outline text-m3-onSurfaceVar font-medium") + '">' +
              "Semua (" + answeredCount + "/" + totalFacts + ")" +
            "</button>" +
          "</div>" +

          '<div class="bg-white border border-m3-outline rounded-2xl overflow-hidden divide-y divide-m3-outline/70 m3-elev-1">' +
            '<div class="px-4 py-2.5 bg-m3-surfaceContainer/70 flex flex-wrap items-center justify-between gap-2">' +
              '<h2 class="text-xs font-bold uppercase tracking-wider text-m3-onPrimaryContainer">' + (isAllView ? "Seluruh Gejala (F01–F16)" : escapeHtml(currentCat.name)) + "</h2>" +
              (unansweredInVisible > 0
                ? '<button id="markRemainingNoBtn" type="button" class="text-[11px] font-semibold px-3 py-1 rounded-full bg-white border border-m3-outline text-m3-primary hover:bg-m3-primaryContainer/50 transition-colors">Tandai ' + unansweredInVisible + " sisanya Tidak</button>"
                : '<span class="text-[11px] font-semibold text-m3-primary select-none">Semua gejala di bagian ini sudah diperiksa</span>') +
            "</div>" +
            factRows +
          "</div>" +

          '<div class="flex items-center justify-between gap-3 pt-1">' +
            '<div class="flex items-center gap-2">' +
              (hasPrev ? '<button id="prevCatBtn" type="button" class="px-4 py-2.5 rounded-full bg-white border border-m3-outline text-xs font-semibold text-m3-onSurface hover:bg-m3-surfaceContainer transition-colors">← Sebelumnya</button>' : "") +
              (isReadyToAnalyze && hasNext ? '<button id="nextCatBtn" type="button" class="px-4 py-2.5 rounded-full bg-white border border-m3-outline text-xs font-semibold text-m3-primary hover:bg-m3-surfaceContainer transition-colors">Kategori Berikutnya →</button>' : "") +
            "</div>" +
            '<div class="ml-auto">' + primaryBottomAction + "</div>" +
          "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function getConfidenceLabel(cf) {
    const val = Number(cf);
    if (val >= 0.95) {
      return "Sangat Yakin (100%)";
    }
    if (val >= 0.65) {
      return "Yakin (70%)";
    }
    if (val >= 0.35) {
      return "Kurang Yakin (40%)";
    }
    return "Tidak (0%)";
  }

  function buildTicketCode(res) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const topId = res.kesimpulan_akhir.length > 0 ? res.kesimpulan_akhir[0].id : "OK";
    return "TKT-" + y + m + d + "-" + topId;
  }

  function getTriggeringFactsForConclusion(conclusion, workingMemory) {
    const factIds = new Set();
    (conclusion.related_trace || []).forEach(function (entry) {
      (entry.premis_if || []).forEach(function (pid) {
        if (pid.startsWith("F") && (workingMemory[pid] || 0) > 0) {
          factIds.add(pid);
        }
      });
    });
    return Array.from(factIds).sort().map(function (fid) {
      return {
        id: fid,
        nama: getSymbolName(fid),
        cf: workingMemory[fid]
      };
    });
  }

  function renderPrintReport(res, answeredCount, totalFacts) {
    const isDev = state.role === "developer";
    const portalLabel = state.portalName.trim() || "Portal Web OPD";
    const urlLabel = state.portalUrl.trim() || "(Belum diisi)";
    const ticketCode = buildTicketCode(res);
    const hasRisks = res.kesimpulan_akhir.length > 0;
    const topRisk = hasRisks ? res.kesimpulan_akhir[0] : null;
    const urgencyLabel = !hasRisks
      ? "RENDAH · PEMANTAUAN RUTIN"
      : topRisk.tingkat_risiko === "KRITIS"
        ? "KRITIS · TANGANI SEGERA (< 24 JAM)"
        : "TINGGI · PRIORITAS PERBAIKAN";

    return (
      '<div class="hidden print-only space-y-4 text-slate-900 text-xs">' +
        '<div class="border-b-2 border-slate-900 pb-3 flex items-start justify-between gap-4">' +
          "<div>" +
            '<div class="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Tiket Eskalasi Keamanan Portal Web OPD · OWASP</div>' +
            '<h1 class="text-lg font-extrabold mt-0.5">Tiket Tindak Lanjut Kerentanan Portal</h1>' +
          "</div>" +
          '<div class="text-right text-[11px] space-y-0.5">' +
            '<div class="font-mono font-extrabold text-slate-900">' + escapeHtml(ticketCode) + "</div>" +
            '<div class="text-slate-600">' + escapeHtml(state.resultTimestamp) + "</div>" +
            '<div class="font-bold ' + (!hasRisks ? "text-emerald-800" : topRisk.tingkat_risiko === "KRITIS" ? "text-rose-700" : "text-amber-700") + '">' + urgencyLabel + "</div>" +
          "</div>" +
        "</div>" +

        '<div class="grid grid-cols-4 gap-3 text-[11px] border border-slate-300 rounded-lg p-3 bg-slate-50">' +
          '<div><div class="text-[9px] uppercase text-slate-500 font-bold">Instansi / OPD</div><div class="font-bold mt-0.5">' + escapeHtml(portalLabel) + "</div></div>" +
          '<div><div class="text-[9px] uppercase text-slate-500 font-bold">Alamat Portal</div><div class="font-mono mt-0.5 break-all">' + escapeHtml(urlLabel) + "</div></div>" +
          '<div><div class="text-[9px] uppercase text-slate-500 font-bold">Pelapor (Mode)</div><div class="font-bold mt-0.5">' + (isDev ? "Tim IT / Developer" : "Operator OPD") + "</div></div>" +
          '<div><div class="text-[9px] uppercase text-slate-500 font-bold">Ringkasan Temuan</div><div class="font-bold mt-0.5">' + res.active_facts.length + " gejala · " + res.kesimpulan_akhir.length + " risiko</div></div>" +
        "</div>" +

        '<div class="space-y-1.5 print-avoid-break">' +
          '<h2 class="text-[11px] font-bold uppercase tracking-wider text-slate-800">1. Kondisi Rentan yang Dilaporkan (Berdasarkan Inputan)</h2>' +
          (res.active_facts.length === 0
            ? '<div class="border border-slate-300 rounded-lg p-2.5 text-[11px] text-slate-600">Tidak ada kondisi rentan yang dilaporkan dari ' + answeredCount + "/" + totalFacts + " pemeriksaan.</div>"
            : '<table class="w-full text-left border-collapse text-[11px] border border-slate-300">' +
                '<thead class="bg-slate-100">' +
                  "<tr>" +
                    '<th class="border border-slate-300 px-2 py-1.5 w-14">Kode</th>' +
                    '<th class="border border-slate-300 px-2 py-1.5 w-36">Kategori</th>' +
                    '<th class="border border-slate-300 px-2 py-1.5">Kondisi Ditemukan di Portal</th>' +
                    '<th class="border border-slate-300 px-2 py-1.5 w-36">Keyakinan Pelapor</th>' +
                  "</tr>" +
                "</thead>" +
                "<tbody>" +
                  res.active_facts.map(function (f) {
                    return (
                      "<tr>" +
                        '<td class="border border-slate-300 px-2 py-1 font-mono font-bold">' + escapeHtml(f.id_fakta) + "</td>" +
                        '<td class="border border-slate-300 px-2 py-1 text-slate-600">' + escapeHtml(f.kategori) + "</td>" +
                        '<td class="border border-slate-300 px-2 py-1 font-medium">' + escapeHtml(f.nama) + "</td>" +
                        '<td class="border border-slate-300 px-2 py-1 font-mono">' + escapeHtml(getConfidenceLabel(f.cf)) + "</td>" +
                      "</tr>"
                    );
                  }).join("") +
                "</tbody>" +
              "</table>") +
        "</div>" +

        '<div class="space-y-2.5">' +
          '<h2 class="text-[11px] font-bold uppercase tracking-wider text-slate-800">2. Poin Tiket Perbaikan &amp; Tindakan yang Harus Dilakukan</h2>' +
          (!hasRisks
            ? '<div class="border border-emerald-400 rounded-lg p-3.5 text-xs">' +
                '<div class="font-bold">Tidak ditemukan indikasi kerentanan prioritas berdasarkan skrining mandiri awal.</div>' +
                '<div class="text-[11px] text-slate-600 mt-1">Tidak diperlukan tiket perbaikan darurat. Lanjutkan pembaruan berkala dan pemantauan integritas portal.</div>' +
              "</div>"
            : res.kesimpulan_akhir.map(function (item, idx) {
                const triggers = getTriggeringFactsForConclusion(item, res.working_memory);
                return (
                  '<div class="border border-slate-400 rounded-lg overflow-hidden print-avoid-break">' +
                    '<div class="bg-slate-100 border-b border-slate-300 px-3 py-2 flex items-start justify-between gap-2">' +
                      "<div>" +
                        '<div class="font-bold text-xs">TIKET #' + (idx + 1) + " · [" + escapeHtml(item.tingkat_risiko) + "] " + escapeHtml(item.id) + " — " + escapeHtml(item.nama) + "</div>" +
                        '<div class="text-[10px] text-slate-600">' + escapeHtml(item.referensi_owasp) + "</div>" +
                      "</div>" +
                      '<div class="text-right shrink-0">' +
                        '<div class="font-mono text-sm font-extrabold">' + formatPercent(item.cf) + "</div>" +
                        '<div class="text-[9px] uppercase text-slate-500">Keyakinan</div>' +
                      "</div>" +
                    "</div>" +

                    '<div class="p-3 space-y-2.5">' +
                      '<p class="text-[11px] text-slate-700 leading-snug">' + escapeHtml(item.deskripsi) + "</p>" +

                      (triggers.length > 0
                        ? '<div class="text-[11px] bg-slate-50 border border-slate-200 rounded p-2">' +
                            '<div class="text-[10px] font-bold uppercase text-slate-600 mb-1">Pemicu dari Inputan:</div>' +
                            '<div class="space-y-0.5">' +
                              triggers.map(function (t) {
                                return '<div>• <strong class="font-mono">' + escapeHtml(t.id) + "</strong> " + escapeHtml(t.nama) + ' <span class="font-mono text-slate-500">(' + formatPercent(t.cf) + ")</span></div>";
                              }).join("") +
                            "</div>" +
                          "</div>"
                        : "") +

                      '<div class="space-y-1">' +
                        '<div class="text-[10px] font-bold uppercase text-emerald-900">Action Item Teknis (Tim Developer / Diskominfo):</div>' +
                        '<div class="space-y-1 text-[11px]">' +
                          item.saran_dev.map(function (s, sIdx) {
                            return '<div class="flex items-start gap-2"><span class="font-mono shrink-0">[ ] ' + (sIdx + 1) + ".</span><span>" + escapeHtml(s) + "</span></div>";
                          }).join("") +
                        "</div>" +
                      "</div>" +

                      '<div class="space-y-1 pt-1.5 border-t border-slate-200">' +
                        '<div class="text-[10px] font-bold uppercase text-slate-600">Tindakan Awal (Operator OPD):</div>' +
                        '<div class="space-y-1 text-[11px] text-slate-700">' +
                          item.saran_non_dev.map(function (s, sIdx) {
                            return '<div class="flex items-start gap-2"><span class="font-mono shrink-0">[ ] ' + (sIdx + 1) + ".</span><span>" + escapeHtml(s) + "</span></div>";
                          }).join("") +
                        "</div>" +
                      "</div>" +
                    "</div>" +
                  "</div>"
                );
              }).join("")) +
        "</div>" +

        (res.how_trace.length > 0
          ? '<div class="space-y-1.5 print-avoid-break">' +
              '<h2 class="text-[11px] font-bold uppercase tracking-wider text-slate-800">3. Lampiran Dasar Penalaran Aturan OWASP (HOW)</h2>' +
              '<table class="w-full text-left border-collapse text-[10px] border border-slate-300">' +
                '<thead class="bg-slate-100">' +
                  "<tr>" +
                    '<th class="border border-slate-300 px-2 py-1">#</th>' +
                    '<th class="border border-slate-300 px-2 py-1">Rule</th>' +
                    '<th class="border border-slate-300 px-2 py-1">Kesimpulan Terbentuk</th>' +
                    '<th class="border border-slate-300 px-2 py-1">Premis &amp; Perhitungan CF</th>' +
                    '<th class="border border-slate-300 px-2 py-1">Hasil</th>' +
                  "</tr>" +
                "</thead>" +
                "<tbody>" +
                  res.how_trace.map(function (e) {
                    const pStr = e.premis_detail.map(function (p) { return p.id + "(" + formatPercent(p.cf) + ")"; }).join(" DAN ");
                    return (
                      "<tr>" +
                        '<td class="border border-slate-300 px-2 py-1 font-mono">' + e.step + "</td>" +
                        '<td class="border border-slate-300 px-2 py-1 font-mono font-bold">' + escapeHtml(e.id_rule) + "</td>" +
                        '<td class="border border-slate-300 px-2 py-1"><strong>' + escapeHtml(e.hasil_then) + "</strong> · " + escapeHtml(e.hasil_nama) + "</td>" +
                        '<td class="border border-slate-300 px-2 py-1 font-mono">' + escapeHtml(pStr) + " · min=" + formatCF(e.cf_premis) + "×" + e.cf_pakar.toFixed(2) + "=" + formatCF(e.cf_rule) + "</td>" +
                        '<td class="border border-slate-300 px-2 py-1 font-mono font-bold">' + formatPercent(e.cf_total_target) + "</td>" +
                      "</tr>"
                    );
                  }).join("") +
                "</tbody>" +
              "</table>" +
            "</div>"
          : "") +

        '<div class="grid grid-cols-3 gap-3 border border-slate-300 rounded-lg p-3 text-[10px] print-avoid-break">' +
          '<div><div class="font-bold uppercase text-slate-500">Status Tiket</div><div class="mt-1.5 font-mono">[ ] Terbuka  [ ] Proses  [ ] Selesai</div></div>' +
          '<div><div class="font-bold uppercase text-slate-500">PIC Penanganan (Developer/IT)</div><div class="mt-4 border-b border-slate-400"></div></div>' +
          '<div><div class="font-bold uppercase text-slate-500">Tanggal Selesai &amp; Verifikasi</div><div class="mt-4 border-b border-slate-400"></div></div>' +
        "</div>" +

        '<div class="border-t border-slate-300 pt-2 text-[10px] text-slate-600">' +
          "<strong>Disclaimer:</strong> " + escapeHtml(SHORT_DISCLAIMER) +
        "</div>" +
      "</div>"
    );
  }

  function renderResultView(animateClass) {
    const res = state.result;
    if (!res) {
      return renderAssessmentView(animateClass);
    }

    const isDev = state.role === "developer";
    const totalFacts = state.kb.fakta.length;
    const answeredCount = getAnsweredCount();
    const isPartial = answeredCount < totalFacts;
    const hasRisks = res.kesimpulan_akhir.length > 0;
    const topRisk = hasRisks ? res.kesimpulan_akhir[0] : null;

    const postureCard = !hasRisks
      ? isPartial
        ? {
            wrap: "bg-[#FFF6E6] border-[#F2CFA0]",
            badge: "bg-m3-warn text-white",
            label: "SKRINING PARSIAL (" + answeredCount + "/" + totalFacts + ")"
          }
        : {
            wrap: "bg-[#E6F6EF] border-[#9FDAC4]",
            badge: "bg-m3-primary text-white",
            label: "HASIL: RELATIF AMAN"
          }
      : topRisk.tingkat_risiko === "KRITIS"
        ? {
            wrap: "bg-[#FFF1F0] border-[#F3B8B4]",
            badge: "bg-m3-error text-white",
            label: "RISIKO KRITIS"
          }
        : {
            wrap: "bg-[#FFF6E6] border-[#F2CFA0]",
            badge: "bg-m3-warn text-white",
            label: "RISIKO TINGGI"
          };

    if (hasRisks && (!state.selectedConclusionId || !res.kesimpulan_akhir.some(function (k) { return k.id === state.selectedConclusionId; }))) {
      state.selectedConclusionId = res.kesimpulan_akhir[0].id;
    }

    const hasPortalInfo = Boolean(state.portalName.trim() || state.portalUrl.trim());
    const portalInfoStrip = hasPortalInfo
      ? '<div class="bg-white border border-m3-outline rounded-2xl px-4 py-2.5 m3-elev-1 flex flex-wrap items-center justify-between gap-2 text-xs">' +
          '<div class="flex flex-wrap items-center gap-x-4 gap-y-1">' +
            (state.portalName.trim() ? '<span><span class="text-m3-onSurfaceVar">OPD:</span> <strong class="text-m3-onSurface">' + escapeHtml(state.portalName.trim()) + "</strong></span>" : "") +
            (state.portalUrl.trim() ? '<span><span class="text-m3-onSurfaceVar">Portal:</span> <code class="font-mono text-m3-primary">' + escapeHtml(state.portalUrl.trim()) + "</code></span>" : "") +
          "</div>" +
          '<span class="text-[11px] text-m3-onSurfaceVar">' + escapeHtml(state.resultTimestamp) + "</span>" +
        "</div>"
      : "";

    const partialBanner = isPartial && hasRisks
      ? '<div class="rounded-xl bg-m3-surfaceContainer border border-m3-outline px-4 py-2 text-xs text-m3-onSurfaceVar flex flex-wrap items-center justify-between gap-2">' +
          "<span>Baru <strong class=\"text-m3-onSurface\">" + answeredCount + " dari " + totalFacts + "</strong> gejala yang diperiksa. Lengkapi kategori lain untuk cakupan menyeluruh.</span>" +
          '<button type="button" id="continuePartialBtn" class="text-xs font-bold text-m3-primary hover:underline">Lanjutkan Pemeriksaan →</button>' +
        "</div>"
      : "";

    let mainTabHtml = "";
    if (!hasRisks) {
      mainTabHtml =
        '<div class="bg-white border ' + (isPartial ? "border-[#f2cfa0]" : "border-[#9fdac4]") + ' rounded-2xl p-6 m3-elev-1 flex flex-col sm:flex-row items-start sm:items-center gap-4">' +
          '<div class="w-12 h-12 shrink-0 rounded-full ' + (isPartial ? "bg-m3-warnContainer text-m3-warn" : "bg-m3-primaryContainer text-m3-primary") + ' flex items-center justify-center">' +
            '<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">' +
              (isPartial
                ? '<path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.29 3.86l-7.5 13A2 2 0 004.5 20h15a2 2 0 001.71-3.14l-7.5-13a2 2 0 00-3.42 0z"></path>'
                : '<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>') +
            "</svg>" +
          "</div>" +
          '<div class="space-y-1.5">' +
            '<h2 class="text-base font-bold text-m3-onSurface">Tidak ditemukan indikasi kerentanan prioritas berdasarkan skrining mandiri awal</h2>' +
            '<p class="text-xs sm:text-sm text-m3-onSurfaceVar leading-relaxed">' +
              (isPartial
                ? "Dari " + answeredCount + " gejala yang baru diperiksa belum ada risiko terpicu, namun masih ada " + (totalFacts - answeredCount) + " gejala yang belum diperiksa. Lengkapi seluruh kategori agar hasil tidak bias."
                : "Seluruh " + totalFacts + " gejala telah diperiksa dan tidak ada aturan risiko kritis maupun tinggi yang terpicu. Pertahankan pembaruan rutin dan pemantauan integritas portal.") +
            "</p>" +
            (res.active_facts.length > 0
              ? '<div class="pt-1 flex flex-wrap items-center gap-1.5 select-none">' +
                  '<span class="text-[11px] text-m3-onSurfaceVar">Fitur portal yang terdeteksi aman:</span>' +
                  res.active_facts.map(function (f) {
                    return '<span class="font-mono text-[11px] px-1.5 py-0.5 rounded bg-m3-surfaceContainer text-m3-onSurface">' + escapeHtml(f.id_fakta) + "=" + f.cf.toFixed(1) + "</span>";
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
                '<span class="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-m3-surfaceContainer text-m3-onSurface">#' + (idx + 1) + " " + escapeHtml(item.id) + "</span>" +
                '<span class="text-[10px] font-bold px-1.5 py-0.5 rounded ' + meta.pill + '">' + escapeHtml(item.tingkat_risiko) + "</span>" +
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
            '<div class="text-[10px] font-bold uppercase tracking-wider text-m3-primary">Indikator Antara (Tahap 1)</div>' +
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
                '<div class="flex flex-wrap items-center gap-2 select-none">' +
                  '<span class="text-[10px] font-bold px-2 py-0.5 rounded ' + rm.pill + '">' + escapeHtml(selected.tingkat_risiko) + "</span>" +
                  '<span class="font-mono text-xs font-bold text-m3-primary">' + escapeHtml(selected.id) + "</span>" +
                  '<span class="text-[11px] text-m3-onSurfaceVar">' + escapeHtml(selected.referensi_owasp) + "</span>" +
                "</div>" +
                '<h2 class="text-lg font-extrabold text-m3-onSurface leading-snug">' + escapeHtml(selected.nama) + "</h2>" +
                '<p class="text-xs sm:text-sm text-m3-onSurfaceVar leading-relaxed">' + escapeHtml(selected.deskripsi) + "</p>" +
              "</div>" +
              '<div class="shrink-0 sm:text-right rounded-2xl px-4 py-2.5 border ' + rm.tonal + " " + rm.border + '">' +
                '<div class="text-[10px] font-bold uppercase tracking-wider opacity-75">Tingkat Keyakinan</div>' +
                '<div class="text-2xl font-extrabold font-mono leading-tight">' + formatPercent(selected.cf) + "</div>" +
                (isDev ? '<div class="text-[11px] font-mono opacity-80">CF ' + formatCF(selected.cf) + "</div>" : "") +
              "</div>" +
            "</div>" +

            '<div class="p-5 border-b border-m3-outline space-y-2.5">' +
              '<div class="flex items-center justify-between">' +
                '<h3 class="text-xs font-bold uppercase tracking-wider text-m3-primary">Langkah Mitigasi (' + (isDev ? "Developer / Tim IT" : "Operator OPD") + ")</h3>" +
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
                '<h3 class="text-xs font-bold uppercase tracking-wider text-m3-primary">Aturan Pembentuk ' + escapeHtml(selected.id) + " (" + selected.related_trace.length + ")</h3>" +
                '<button type="button" data-result-tab="how" class="text-xs font-semibold text-m3-primary hover:underline">Lihat Semua Langkah →</button>' +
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
            '<div class="text-[10px] font-bold uppercase tracking-wider text-m3-primary mb-2.5">Alur Penalaran Bertahap (Multi-Step)</div>' +
            '<div class="grid md:grid-cols-[1fr_auto_1fr_auto_1fr] gap-2.5 items-center">' +
              '<div class="rounded-xl bg-m3-surface border border-m3-outline p-3 select-none">' +
                '<div class="text-[10px] font-bold text-m3-onSurfaceVar uppercase mb-1.5">Gejala Terdeteksi (' + res.active_facts.length + ")</div>" +
                '<div class="flex flex-wrap gap-1">' +
                  res.active_facts.map(function (f) {
                    return '<span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-m3-outline/70 text-m3-onSurface">' + escapeHtml(f.id_fakta) + ":" + f.cf.toFixed(1) + "</span>";
                  }).join("") +
                "</div>" +
              "</div>" +
              '<div class="hidden md:block text-m3-primary font-bold text-center">→</div>' +
              '<div class="rounded-xl bg-m3-primaryContainer/50 border border-[#9fdac4] p-3 select-none">' +
                '<div class="text-[10px] font-bold text-m3-onPrimaryContainer uppercase mb-1.5">Tahap 1 · Antara (' + res.kesimpulan_antara.length + ")</div>" +
                '<div class="flex flex-wrap gap-1">' +
                  (res.kesimpulan_antara.length > 0
                    ? res.kesimpulan_antara.map(function (a) {
                        return '<span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#9fdac4] text-m3-onPrimaryContainer font-semibold">' + escapeHtml(a.id) + ":" + formatCF(a.cf) + "</span>";
                      }).join("")
                    : '<span class="text-[11px] text-m3-onSurfaceVar">-</span>') +
                "</div>" +
              "</div>" +
              '<div class="hidden md:block text-m3-primary font-bold text-center">→</div>' +
              '<div class="rounded-xl bg-m3-errorContainer/55 border border-[#f2b8b5] p-3 select-none">' +
                '<div class="text-[10px] font-bold text-m3-onErrorContainer uppercase mb-1.5">Tahap 2 · Akhir (' + res.kesimpulan_akhir.length + ")</div>" +
                '<div class="flex flex-wrap gap-1">' +
                  res.kesimpulan_akhir.map(function (k) {
                    return '<span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#f2b8b5] text-m3-onErrorContainer font-semibold">' + escapeHtml(k.id) + ":" + formatPercent(k.cf) + "</span>";
                  }).join("") +
                "</div>" +
              "</div>" +
            "</div>" +
          "</div>" +

          '<div class="bg-white border border-m3-outline rounded-2xl p-4 m3-elev-1 space-y-3">' +
            '<div class="flex flex-wrap items-center justify-between gap-2">' +
              "<div>" +
                '<h3 class="text-xs font-bold uppercase tracking-wider text-m3-onSurface">Rincian Langkah Penalaran (' + filteredTrace.length + " langkah)</h3>" +
                '<p class="text-[11px] text-m3-onSurfaceVar">Urutan Forward Chaining &amp; Resolusi Konflik (Layer → Specificity → CF Pakar → ID) · Klik baris untuk penjelasan OWASP.</p>' +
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
      renderPrintReport(res, answeredCount, totalFacts) +
      '<section class="no-print space-y-4 ' + animateClass + '">' +
        '<div class="rounded-2xl border p-4 m3-elev-1 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ' + postureCard.wrap + '">' +
          '<div class="flex flex-wrap items-center gap-3 select-none">' +
            '<span class="px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wide ' + postureCard.badge + '">' + postureCard.label + "</span>" +
            '<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-m3-onSurface">' +
              '<span><strong class="font-mono">' + answeredCount + "/" + totalFacts + '</strong> <span class="text-m3-onSurfaceVar">Diperiksa</span></span>' +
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
            '<button id="printReportBtn" type="button" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-m3-primary/40 hover:bg-m3-primaryContainer/50 text-xs font-semibold text-m3-primary m3-elev-1">' +
              '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6v-8z"></path></svg>' +
              "<span>Cetak Tiket PDF</span>" +
            "</button>" +
            '<button id="editAnswersBtn" type="button" class="px-3.5 py-1.5 rounded-full bg-white border border-m3-outline hover:bg-m3-surfaceContainer text-xs font-semibold text-m3-onSurface">Ubah Jawaban</button>' +
            '<button id="newScreeningBtn" type="button" class="px-4 py-1.5 rounded-full bg-m3-primary hover:bg-m3-primaryHover text-xs font-semibold text-white m3-elev-1">Skrining Baru</button>' +
          "</div>" +
        "</div>" +

        portalInfoStrip +
        partialBanner +

        (hasRisks
          ? '<div class="flex items-center gap-2 border-b border-m3-outline">' +
              '<button type="button" data-result-tab="risks" class="px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ' +
                (state.resultTab === "risks" ? "border-m3-primary text-m3-primary" : "border-transparent text-m3-onSurfaceVar hover:text-m3-onSurface") + '">' +
                "Prioritas Risiko &amp; Mitigasi (" + res.kesimpulan_akhir.length + ")" +
              "</button>" +
              '<button type="button" data-result-tab="how" class="px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ' +
                (state.resultTab === "how" ? "border-m3-primary text-m3-primary" : "border-transparent text-m3-onSurfaceVar hover:text-m3-onSurface") + '">' +
                "Alur Penalaran HOW (" + res.how_trace.length + ")" +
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
        return p.id + " (" + formatPercent(p.cf) + ")";
      }).join(" DAN ");
      const calcStr = entry.cf_prev_target > 0
        ? "min=" + formatCF(entry.cf_premis) + " × bobot " + entry.cf_pakar.toFixed(2) + " = " + formatCF(entry.cf_rule) + " · kombinasi(" + formatCF(entry.cf_prev_target) + ") = " + formatCF(entry.cf_total_target)
        : "min=" + formatCF(entry.cf_premis) + " × bobot " + entry.cf_pakar.toFixed(2) + " = " + formatCF(entry.cf_rule);

      return (
        '<div class="border-b border-m3-outline/60 last:border-0">' +
          '<button type="button" data-toggle-trace-step="' + entry.step + '" class="w-full text-left px-3.5 py-2.5 hover:bg-m3-surface transition-colors flex flex-col sm:grid sm:grid-cols-[auto_1fr_auto] sm:items-center gap-2 sm:gap-3">' +
            '<div class="flex items-center justify-between sm:justify-start gap-1.5">' +
              '<div class="flex items-center gap-1.5">' +
                '<span class="font-mono text-[10px] font-bold w-6 text-center py-0.5 rounded bg-m3-surfaceHigh text-m3-onSurface">#' + entry.step + "</span>" +
                '<span class="font-mono text-xs font-bold text-m3-primary">' + escapeHtml(entry.id_rule) + "</span>" +
                '<span class="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ' +
                  (entry.layer === "antara" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-m3-errorContainer text-m3-onErrorContainer") + '">' +
                  escapeHtml(entry.layer) +
                "</span>" +
              "</div>" +
              '<span class="sm:hidden font-mono text-xs font-bold text-m3-onSurface">' + formatPercent(entry.cf_total_target) + "</span>" +
            "</div>" +
            '<div class="min-w-0 space-y-0.5">' +
              '<div class="text-xs text-m3-onSurface break-words leading-snug">' +
                '<strong class="text-m3-primary">' + escapeHtml(entry.hasil_then) + " · " + escapeHtml(entry.hasil_nama) + "</strong>" +
                (entry.agenda_count > 1 ? ' <span class="text-[10px] text-m3-onSurfaceVar">(' + entry.agenda_count + " kandidat)</span>" : "") +
              "</div>" +
              '<div class="font-mono text-[10px] text-m3-onSurfaceVar break-words leading-snug">Jika ' + escapeHtml(premisStr) + " · " + escapeHtml(calcStr) + "</div>" +
            "</div>" +
            '<div class="hidden sm:flex items-center gap-2 shrink-0">' +
              '<span class="font-mono text-xs font-bold text-m3-onSurface">' + formatPercent(entry.cf_total_target) + "</span>" +
              '<svg class="w-4 h-4 text-m3-onSurfaceVar transition-transform ' + (expanded ? "rotate-180" : "") + '" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">' +
                '<path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path>' +
              "</svg>" +
            "</div>" +
          "</button>" +
          (expanded
            ? '<div class="px-3.5 pb-3 pt-2 bg-m3-surface text-xs space-y-1.5 fade-in">' +
                '<div class="space-y-0.5">' +
                  '<div class="text-[10px] font-bold uppercase tracking-wider text-m3-onSurfaceVar">Kondisi yang Terpenuhi:</div>' +
                  entry.premis_detail.map(function (p) {
                    return '<div class="text-[11px] text-m3-onSurface"><span class="font-mono font-bold text-m3-primary">' + escapeHtml(p.id) + "</span> · " + escapeHtml(p.nama) + ' <span class="font-mono text-m3-onSurfaceVar">(' + formatPercent(p.cf) + ")</span></div>";
                  }).join("") +
                "</div>" +
                '<p class="text-m3-onSurfaceVar leading-relaxed pt-1 border-t border-m3-outline/60">' + escapeHtml(entry.penjelasan) + "</p>" +
                '<div class="text-[11px] text-m3-onSurfaceVar"><span class="font-semibold text-m3-onSurface">Sumber:</span> ' + escapeHtml(entry.sumber) + "</div>" +
              "</div>"
            : "") +
        "</div>"
      );
    }).join("");

    return '<div class="rounded-xl border border-m3-outline overflow-hidden bg-white">' + rows + "</div>";
  }

  function buildFilteredRuleRowsHtml() {
    const query = state.kbSearch.trim().toLowerCase();
    const filteredRules = state.kb.aturan.filter(function (rule) {
      if (state.kbLayerFilter !== "all" && rule.tipe_hasil !== state.kbLayerFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      const premisNames = rule.premis_if.map(getSymbolName).join(" ");
      const hay = (rule.id_rule + " " + rule.premis_if.join(" ") + " " + premisNames + " " + rule.hasil_then + " " + getSymbolName(rule.hasil_then) + " " + rule.penjelasan + " " + rule.sumber).toLowerCase();
      return hay.includes(query);
    });

    if (filteredRules.length === 0) {
      return '<tr><td colspan="4" class="px-4 py-6 text-center text-xs text-m3-onSurfaceVar">Tidak ada aturan yang cocok dengan pencarian.</td></tr>';
    }

    return filteredRules.map(function (rule) {
      const kondisiHtml = rule.premis_if.map(function (pid, idx) {
        return (
          '<div class="flex items-start gap-1.5">' +
            '<span class="text-[10px] font-bold uppercase text-m3-onSurfaceVar w-7 shrink-0 pt-0.5">' + (idx === 0 ? "JIKA" : "DAN") + "</span>" +
            '<span class="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-m3-surfaceContainer text-m3-onSurface shrink-0">' + escapeHtml(pid) + "</span>" +
            '<span class="text-m3-onSurface leading-snug">' + escapeHtml(getSymbolName(pid)) + "</span>" +
          "</div>"
        );
      }).join("");

      const hasilHtml =
        '<div class="flex items-start gap-1.5 pt-1.5 mt-1.5 border-t border-m3-outline/60">' +
          '<span class="text-[10px] font-bold uppercase text-m3-primary w-7 shrink-0 pt-0.5">MAKA</span>' +
          '<span class="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ' +
            (rule.tipe_hasil === "antara" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-m3-errorContainer text-m3-onErrorContainer") + ' shrink-0">' + escapeHtml(rule.hasil_then) + "</span>" +
          '<span class="font-semibold text-m3-onSurface leading-snug">' + escapeHtml(getSymbolName(rule.hasil_then)) + "</span>" +
        "</div>";

      return (
        '<tr class="align-top hover:bg-m3-surface/70">' +
          '<td class="px-4 py-3 whitespace-nowrap select-none">' +
            '<div class="font-mono font-bold text-m3-onSurface">' + escapeHtml(rule.id_rule) + "</div>" +
            '<span class="inline-block mt-1 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ' +
              (rule.tipe_hasil === "antara" ? "bg-m3-primaryContainer text-m3-onPrimaryContainer" : "bg-m3-errorContainer text-m3-onErrorContainer") + '">' +
              escapeHtml(rule.tipe_hasil) +
            "</span>" +
          "</td>" +
          '<td class="px-4 py-3 min-w-[290px] space-y-1">' +
            kondisiHtml +
            hasilHtml +
          "</td>" +
          '<td class="px-4 py-3 font-mono font-semibold text-m3-onSurface whitespace-nowrap">' + Number(rule.cf_pakar).toFixed(2) + "</td>" +
          '<td class="px-4 py-3 space-y-1 min-w-[240px]">' +
            '<div class="text-m3-onSurface leading-snug">' + escapeHtml(rule.penjelasan) + "</div>" +
            '<div class="text-[11px] text-m3-onSurfaceVar">' + escapeHtml(rule.sumber) + "</div>" +
          "</td>" +
        "</tr>"
      );
    }).join("");
  }

  function renderKBView(animateClass) {
    let bodyHtml = "";
    if (state.kbTab === "aturan") {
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
                  '<th class="px-4 py-2.5 font-bold">Kondisi (JIKA) → Hasil (MAKA)</th>' +
                  '<th class="px-4 py-2.5 font-bold">Bobot CF</th>' +
                  '<th class="px-4 py-2.5 font-bold">Penjelasan &amp; Sumber OWASP</th>' +
                "</tr>" +
              "</thead>" +
              '<tbody id="kbRulesBody" class="divide-y divide-m3-outline/60 text-xs">' +
                buildFilteredRuleRowsHtml() +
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
                      '<span class="text-[10px] font-bold px-1.5 py-0.5 rounded ' + rm.pill + '">' + escapeHtml(k.tingkat_risiko) + "</span>" +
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
      '<section class="space-y-4 ' + animateClass + '">' +
        '<div class="bg-white border border-m3-outline rounded-2xl p-4 m3-elev-1 flex flex-col md:flex-row md:items-center justify-between gap-3">' +
          '<div class="space-y-0.5">' +
            '<h1 class="text-base font-extrabold text-m3-onSurface">Basis Pengetahuan OWASP</h1>' +
            '<p class="text-xs text-m3-onSurfaceVar">Mengacu pada standar resmi OWASP Top 10:2021 &amp; ASVS v4.0.3.</p>' +
          "</div>" +
          '<button id="exportKbBtn" type="button" class="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-m3-primary/40 bg-white text-xs font-semibold text-m3-primary hover:bg-m3-primaryContainer/50 m3-elev-1 transition-colors">' +
            '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3"></path></svg>' +
            "<span>Unduh JSON</span>" +
          "</button>" +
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

  function renderAboutView(animateClass) {
    return (
      '<section class="space-y-4 ' + animateClass + '">' +
        '<div class="rounded-3xl bg-gradient-to-br from-[#e2f5ec] via-[#f1faf6] to-white border border-m3-outline p-5 m3-elev-1 m3-grid space-y-3">' +
          '<div class="text-[11px] font-bold uppercase tracking-wider text-m3-primary select-none">Arsitektur Sistem Pakar</div>' +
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
            '<p class="text-xs text-m3-onSurfaceVar leading-relaxed">Prototipe skrining mandiri portal layanan publik OPD berbasis standar OWASP.</p>' +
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

  function runAndShowResult() {
    if (getAnsweredCount() === 0) {
      showToast("Periksa minimal 1 gejala portal sebelum menjalankan analisis.", "error");
      return;
    }
    state.result = ExpertEngine.runForwardChaining(state.kb, getNumericFacts());
    state.resultTimestamp = formatTimestamp(new Date());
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
        fallbackKbInput.click();
      });
    }

    const retryBtn = document.getElementById("retryFetchKbBtn");
    if (retryBtn) {
      retryBtn.addEventListener("click", bootstrap);
    }

    const portalNameInput = document.getElementById("portalNameInput");
    if (portalNameInput) {
      portalNameInput.addEventListener("input", function (e) {
        state.portalName = e.target.value;
      });
    }

    const portalUrlInput = document.getElementById("portalUrlInput");
    if (portalUrlInput) {
      portalUrlInput.addEventListener("input", function (e) {
        state.portalUrl = e.target.value;
      });
    }

    appRoot.querySelectorAll("[data-select-role]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.role = btn.getAttribute("data-select-role");
        render();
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
        state.kb.fakta.forEach(function (fact) {
          state.answers[fact.id_fakta] = 0.0;
        });
        Object.keys(scenario.inputs).forEach(function (fid) {
          state.answers[fid] = scenario.inputs[fid];
        });
        state.activeCategory = -1;
        render();
        showToast("Simulasi " + kode + " dimuat (16/16 terisi).", "info");
      });
    }

    const resetAnswersBtn = document.getElementById("resetAnswersBtn");
    if (resetAnswersBtn) {
      resetAnswersBtn.addEventListener("click", function () {
        initAnswers();
        state.activeScenario = "";
        state.openWhy = {};
        render();
        showToast("Seluruh jawaban dikosongkan.", "info");
      });
    }

    const markRemainingNoBtn = document.getElementById("markRemainingNoBtn");
    if (markRemainingNoBtn) {
      markRemainingNoBtn.addEventListener("click", function () {
        const categories = getCategories();
        const visibleFacts = state.activeCategory === -1
          ? state.kb.fakta
          : (categories[state.activeCategory] ? categories[state.activeCategory].items : []);
        visibleFacts.forEach(function (fact) {
          if (state.answers[fact.id_fakta] === null || state.answers[fact.id_fakta] === undefined) {
            state.answers[fact.id_fakta] = 0.0;
          }
        });
        render();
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

    const jumpIncompleteBtn = document.getElementById("jumpIncompleteBtn");
    if (jumpIncompleteBtn) {
      jumpIncompleteBtn.addEventListener("click", function () {
        state.activeCategory = Number(jumpIncompleteBtn.getAttribute("data-jump-cat"));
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

    const printReportBtn = document.getElementById("printReportBtn");
    if (printReportBtn) {
      printReportBtn.addEventListener("click", function () {
        window.print();
      });
    }

    const editAnswersBtn = document.getElementById("editAnswersBtn");
    if (editAnswersBtn) {
      editAnswersBtn.addEventListener("click", function () {
        state.screenStep = "assessment";
        render();
      });
    }

    const continuePartialBtn = document.getElementById("continuePartialBtn");
    if (continuePartialBtn) {
      continuePartialBtn.addEventListener("click", function () {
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
        state.kbSearch = e.target.value;
        const tbody = document.getElementById("kbRulesBody");
        if (tbody) {
          tbody.innerHTML = buildFilteredRuleRowsHtml();
        }
      });
    }

    const exportKbBtn = document.getElementById("exportKbBtn");
    if (exportKbBtn) {
      exportKbBtn.addEventListener("click", function () {
        KBStore.exportKBFile(state.kb);
        showToast("knowledge_base.json diunduh.", "success");
      });
    }
  }

  function render() {
    updateHeaderNav();
    if (!state.kb) {
      appRoot.innerHTML = renderLoadError();
      bindEvents();
      return;
    }

    const routeKey = state.nav + ":" + (state.nav === "screening" ? state.screenStep : state.kbTab);
    const animateClass = routeKey !== state.lastRouteKey ? "fade-in" : "";
    state.lastRouteKey = routeKey;

    let content = "";
    if (state.nav === "screening") {
      if (state.screenStep === "intro") {
        content = renderIntroView(animateClass);
      } else if (state.screenStep === "assessment") {
        content = renderAssessmentView(animateClass);
      } else {
        content = renderResultView(animateClass);
      }
    } else if (state.nav === "kb") {
      content = renderKBView(animateClass);
    } else {
      content = renderAboutView(animateClass);
    }

    appRoot.innerHTML = content;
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

  fallbackKbInput.addEventListener("change", function (e) {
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
        state.loadError = null;
        initAnswers();
        render();
        showToast("Basis pengetahuan dimuat.", "success");
      } catch (err) {
        showToast("Format JSON tidak valid.", "error");
      }
    };
    reader.readAsText(file);
    fallbackKbInput.value = "";
  });

  async function bootstrap() {
    try {
      state.kb = await KBStore.fetchDefaultKB();
      state.loadError = null;
      initAnswers();
      render();
    } catch (error) {
      state.kb = null;
      state.loadError = error.message || "Gagal memuat data/knowledge_base.json.";
      render();
    }
  }

  bootstrap();
})();
