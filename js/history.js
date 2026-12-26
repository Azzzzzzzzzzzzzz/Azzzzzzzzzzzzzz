(() => {
  "use strict";
  const MB = window.MemeBoy;

  const historyList = document.getElementById("history-list");
  const historyEmpty = document.getElementById("history-empty");
  const clearHistoryBtn = document.getElementById("clear-history-btn");

  function renderHistory() {
    const historyItems = MB.getHistory();
    historyList.innerHTML = "";
    if (historyItems.length === 0) {
      historyEmpty.classList.remove("hidden");
      clearHistoryBtn.disabled = true;
      clearHistoryBtn.style.opacity = "0.55";
      return;
    }

    historyEmpty.classList.add("hidden");
    clearHistoryBtn.disabled = false;
    clearHistoryBtn.style.opacity = "1";

    historyItems.forEach((item) => {
      const row = document.createElement("div");
      row.className = "history-item";
      row.title = "Click to open in Meme Studio";
      row.innerHTML = `
        <img class="history-thumb" src="${item.url}" alt="${item.title}" />
        <div class="history-meta">
          <strong>${item.title}</strong>
          <span>Loaded at ${item.time}</span>
        </div>
      `;
      row.addEventListener("click", () => {
        MB.setPendingMeme({ id: item.id, title: item.title, url: item.url });
        window.location.href = `index.html#studio`;
      });
      historyList.appendChild(row);
    });
  }

  clearHistoryBtn.addEventListener("click", () => {
    MB.clearHistory();
    renderHistory();
    MB.showToast("History cleared 🗑️");
  });

  renderHistory();
})();
