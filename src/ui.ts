function sendMessage(type: string, payload?: Record<string, unknown>) {
  parent.postMessage({ pluginMessage: { type, ...payload } }, "*");
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("close-btn")?.addEventListener("click", () => {
    sendMessage("close");
  });
});
