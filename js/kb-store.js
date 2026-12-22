(function (root, factory) {
  root.KBStore = factory(root);
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  const DEFAULT_KB_URL = "./data/knowledge_base.json";

  function cloneData(data) {
    return JSON.parse(JSON.stringify(data));
  }

  async function fetchDefaultKB() {
    try {
      const targetUrl = new URL("data/knowledge_base.json", window.location.href).toString();
      const response = await fetch(targetUrl, { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Gagal memuat file knowledge_base.json (HTTP " + response.status + ").");
      }
      return await response.json();
    } catch (error) {
      if (root && root.__KB_FALLBACK__) {
        return cloneData(root.__KB_FALLBACK__);
      }
      throw error;
    }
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
