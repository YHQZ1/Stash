if (!window.__stashRan) {
  window.__stashRan = true;

  function showToast(type, message) {
    const existing = document.getElementById("stash-toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.id = "stash-toast";
    toast.style.cssText = `
      position: fixed;
      bottom: 28px;
      right: 28px;
      z-index: 99999;
      background: #1e1e1e;
      border: 1px solid ${type === "success" ? "#3a7a4a" : "#7a3a3a"};
      border-left: 3px solid ${type === "success" ? "#4caf72" : "#cf6679"};
      color: #d4d4d4;
      font-family: "SFMono-Regular", "Consolas", "Menlo", monospace;
      font-size: 12px;
      padding: 10px 14px;
      border-radius: 4px;
      box-shadow: 0 4px 16px rgba(0,0,0,0.5);
      display: flex;
      flex-direction: column;
      gap: 2px;
      opacity: 0;
      transform: translateY(6px);
      transition: opacity 0.15s ease, transform 0.15s ease;
      min-width: 220px;
      max-width: 300px;
    `;

    const label = document.createElement("span");
    label.style.cssText = `
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: ${type === "success" ? "#4caf72" : "#cf6679"};
      font-weight: 600;
    `;
    label.textContent = type === "success" ? "stash" : "stash error";

    const msg = document.createElement("span");
    msg.style.color = "#c8c8c8";
    msg.textContent = message;

    toast.appendChild(label);
    toast.appendChild(msg);
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = "1";
      toast.style.transform = "translateY(0)";
    });

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(6px)";
      setTimeout(() => toast.remove(), 150);
    }, 4000);
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "STASH_TOAST") {
      showToast(message.toastType, message.message);
    }
  });

  function getVerdict() {
    const rows = document.querySelectorAll("table.summary-table tr");
    for (const row of rows) {
      const cells = row.querySelectorAll("td");
      if (cells.length < 2) continue;
      if (cells[0].textContent.trim() === "Result:") {
        return cells[1].textContent.trim();
      }
    }
    return null;
  }

  function parseSubmission() {
    const rows = document.querySelectorAll("table.summary-table tr");
    let problemName = "";
    let language = "";

    for (const row of rows) {
      const cells = row.querySelectorAll("td");
      if (cells.length < 2) continue;
      const label = cells[0].textContent.trim();
      if (label === "Task:") problemName = cells[1].textContent.trim();
      if (label === "Language:") language = cells[1].textContent.trim();
    }

    const codeEl = document.querySelector("pre.prettyprint");
    return { problemName, language, code: codeEl ? codeEl.innerText : null };
  }

  let _pushed = false;

  function tryProcess() {
    const verdict = getVerdict();
    if (!verdict || verdict === "PENDING" || verdict === "RUNNING")
      return false;
    if (_pushed) return true;

    if (verdict !== "ACCEPTED") return true;

    const { problemName, language, code } = parseSubmission();
    if (!problemName || !language || !code) return true;

    _pushed = true;
    chrome.runtime.sendMessage({
      type: "STASH_SUBMISSION",
      payload: { problemName, language, code },
    });
    return true;
  }

  if (!tryProcess()) {
    const observer = new MutationObserver(() => {
      if (tryProcess()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
}
