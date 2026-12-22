(function (root, factory) {
  root.KBStore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const DEFAULT_KB_URL = "./data/knowledge_base.json";

  async function fetchDefaultKB() {
    const response = await fetch(DEFAULT_KB_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Gagal memuat file knowledge_base.json (HTTP " + response.status + ").");
    }
    return response.json();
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
    fetchDefaultKB: fetchDefaultKB,
    exportKBFile: exportKBFile
  };
});
