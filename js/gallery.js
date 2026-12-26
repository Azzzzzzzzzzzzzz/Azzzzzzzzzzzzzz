(() => {
  "use strict";
  const MB = window.MemeBoy;

  let activeCategory = "all";
  let searchQuery = "";
  let selectedFormat = MB.getSelectedFormat();

  const galleryGrid = document.getElementById("gallery-grid");
  const galleryEmpty = document.getElementById("gallery-empty");
  const gallerySearch = document.getElementById("gallery-search");
  const filterPills = document.querySelectorAll(".filter-pill");
  const formatButtons = document.querySelectorAll(".format-btn");

  function syncFormatUI() {
    formatButtons.forEach((b) => {
      b.classList.toggle("active", b.dataset.format === selectedFormat);
    });
  }

  async function quickDownloadCardMeme(meme) {
    try {
      const isRemote = /^https?:\/\//i.test(meme.url);
      const img = await MB.loadImageForCanvas(meme.url, isRemote);
      const off = document.createElement("canvas");
      off.width = img.naturalWidth || 800;
      off.height = img.naturalHeight || 800;
      const offCtx = off.getContext("2d");
      offCtx.drawImage(img, 0, 0, off.width, off.height);
      MB.exportCanvasAndDownload(off, meme.title, selectedFormat);
      MB.addToHistory({ id: meme.id, title: meme.title, url: meme.url });
    } catch (err) {
      MB.showToast(`⚠️ ${err.message}`);
    }
  }

  function renderGallery() {
    const q = searchQuery.trim().toLowerCase();
    const allMemes = MB.getAllMemes();
    const filtered = allMemes.filter((meme) => {
      const matchesCat = activeCategory === "all" || meme.category === activeCategory;
      const matchesQuery =
        !q ||
        meme.title.toLowerCase().includes(q) ||
        meme.tags.some((t) => t.toLowerCase().includes(q)) ||
        meme.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    galleryGrid.innerHTML = "";
    if (filtered.length === 0) {
      galleryEmpty.classList.remove("hidden");
      return;
    }
    galleryEmpty.classList.add("hidden");

    filtered.forEach((meme) => {
      const card = document.createElement("article");
      card.className = "meme-card";
      card.innerHTML = `
        <div class="card-thumb-wrap">
          <img class="card-thumb" src="${meme.url}" alt="${meme.title}" />
          <span class="card-badge">${meme.category}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${meme.title}</h3>
          <div class="card-tags">${meme.tags.map((t) => `#${t}`).join(" ")}</div>
          <div class="card-actions">
            <button type="button" class="btn btn-primary btn-sm card-download-btn">
              ⬇️ Download
            </button>
            <button type="button" class="btn btn-ghost btn-sm card-edit-btn">
              ✏️ Edit
            </button>
          </div>
        </div>
      `;

      card.querySelector(".card-download-btn").addEventListener("click", () => {
        quickDownloadCardMeme(meme);
      });

      card.querySelector(".card-edit-btn").addEventListener("click", () => {
        MB.setPendingMeme({ id: meme.id, title: meme.title, url: meme.url });
        window.location.href = `index.html?meme=${encodeURIComponent(meme.id)}#studio`;
      });

      galleryGrid.appendChild(card);
    });
  }

  gallerySearch.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderGallery();
  });

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      filterPills.forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      activeCategory = pill.dataset.category;
      renderGallery();
    });
  });

  formatButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedFormat = btn.dataset.format;
      MB.setSelectedFormat(selectedFormat);
      syncFormatUI();
      MB.showToast(`Download format set to ${selectedFormat.toUpperCase()}`);
    });
  });

  syncFormatUI();
  renderGallery();
})();
