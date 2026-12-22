(function (root, factory) {
  root.KBStore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const STORAGE_KEY = "uas_ai_owasp_kb_custom_v1";
  const DEFAULT_KB_URL = "./data/knowledge_base.json";

  function deepClone(data) {
    return JSON.parse(JSON.stringify(data));
  }

  async function fetchDefaultKB() {
    const response = await fetch(DEFAULT_KB_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Gagal memuat file knowledge_base.json (HTTP " + response.status + ").");
    }
    return response.json();
  }

  function loadCustomKB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }

  function saveCustomKB(kb) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(kb));
  }

  function clearCustomKB() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function hasCustomKB() {
    return Boolean(localStorage.getItem(STORAGE_KEY));
  }

  function exportKBFile(kb) {
    const content = JSON.stringify(kb, null, 2);
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "knowledge_base.json";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }

  return {
    DEFAULT_KB_URL: DEFAULT_KB_URL,
    deepClone: deepClone,
    fetchDefaultKB: fetchDefaultKB,
    loadCustomKB: loadCustomKB,
    saveCustomKB: saveCustomKB,
    clearCustomKB: clearCustomKB,
    hasCustomKB: hasCustomKB,
    exportKBFile: exportKBFile
  };
});
