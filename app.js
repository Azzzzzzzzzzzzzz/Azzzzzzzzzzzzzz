(() => {
  "use strict";

  const SAMPLE_MEMES = [
    {
      id: "coffee-frog",
      title: "Chill Coffee Frog",
      category: "reactions",
      tags: ["frog", "coffee", "chaos", "calm", "mood"],
      url: "assets/memes/coffee-frog.jpg",
      source: "MemeSave Original (Free to Reuse)",
    },
    {
      id: "galaxy-brain",
      title: "Cosmic Galaxy Brain",
      category: "classic",
      tags: ["brain", "genius", "smart", "neon", "cosmic"],
      url: "assets/memes/galaxy-brain.jpg",
      source: "MemeSave Original (Free to Reuse)",
    },
    {
      id: "two-buttons",
      title: "Two Buttons Dilemma",
      category: "classic",
      tags: ["buttons", "choice", "sweating", "decision", "panic"],
      url: "assets/memes/two-buttons.png",
      source: "MemeSave Original (Free to Reuse)",
    },
    {
      id: "stonks-up",
      title: "Neon Stonks Up",
      category: "coding",
      tags: ["stonks", "chart", "success", "deploy", "profit"],
      url: "assets/memes/stonks-up.png",
      source: "MemeSave Original (Free to Reuse)",
    },
    {
      id: "sleep-vs-code",
      title: "3 AM Brain Awake",
      category: "coding",
      tags: ["sleep", "night", "brain", "bug", "developer"],
      url: "assets/memes/sleep-vs-code.png",
      source: "MemeSave Original (Free to Reuse)",
    },
    {
      id: "approval-cat",
      title: "No / Yes Approval Cat",
      category: "reactions",
      tags: ["cat", "approve", "reject", "drake", "sunglasses"],
      url: "assets/memes/approval-cat.png",
      source: "MemeSave Original (Free to Reuse)",
    },
  ];

  const HISTORY_KEY = "memesave_history_v1";

  // State
  let galleryMemes = [...SAMPLE_MEMES];
  let activeCategory = "all";
  let searchQuery = "";
  let selectedFormat = "png";
  let currentMeme = {
    id: SAMPLE_MEMES[0].id,
    title: SAMPLE_MEMES[0].title,
    url: SAMPLE_MEMES[0].url,
    imageObj: null,
  };
  let historyItems = loadHistoryFromStorage();

  // DOM Elements
  const urlForm = document.getElementById("url-form");
  const urlInput = document.getElementById("meme-url-input");
  const pasteBtn = document.getElementById("paste-btn");
  const urlFeedback = document.getElementById("url-feedback");
  const uploadZone = document.getElementById("upload-zone");
  const fileUploadInput = document.getElementById("file-upload-input");

  const canvas = document.getElementById("meme-canvas");
  const ctx = canvas.getContext("2d");
  const previewLoader = document.getElementById("preview-loader");
  const previewTitle = document.getElementById("preview-title");
  const previewDimensions = document.getElementById("preview-dimensions");
  const activeMemeMeta = document.getElementById("active-meme-meta");
  const addToGalleryBtn = document.getElementById("add-to-gallery-btn");

  const topTextInput = document.getElementById("top-text-input");
  const bottomTextInput = document.getElementById("bottom-text-input");
  const fontSizeRange = document.getElementById("font-size-range");
  const fontSizeValue = document.getElementById("font-size-value");
  const textColorInput = document.getElementById("text-color-input");
  const uppercaseToggle = document.getElementById("uppercase-toggle");
  const resetTextBtn = document.getElementById("reset-text-btn");

  const formatButtons = document.querySelectorAll(".format-btn");
  const selectedFormatLabel = document.getElementById("selected-format-label");
  const studioDownloadBtn = document.getElementById("studio-download-btn");

  const galleryGrid = document.getElementById("gallery-grid");
  const galleryEmpty = document.getElementById("gallery-empty");
  const gallerySearch = document.getElementById("gallery-search");
  const filterPills = document.querySelectorAll(".filter-pill");

  const historyList = document.getElementById("history-list");
  const historyEmpty = document.getElementById("history-empty");
  const clearHistoryBtn = document.getElementById("clear-history-btn");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 3200);
  }

  function showFeedback(message, type = "info") {
    urlFeedback.textContent = message;
    urlFeedback.className = `feedback-banner ${type}`;
    urlFeedback.classList.remove("hidden");
  }

  function clearFeedback() {
    urlFeedback.classList.add("hidden");
    urlFeedback.textContent = "";
  }

  function slugify(str) {
    return (
      str
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "meme"
    );
  }

  // Load an image cleanly, distinguishing CORS blocks from broken/non-image URLs
  function loadImageForCanvas(src, isRemote = false) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (isRemote) {
        img.crossOrigin = "anonymous";
      }
      img.onload = () => resolve(img);
      img.onerror = () => {
        if (!isRemote) {
          reject(new Error("Could not load this image file."));
          return;
        }
        // Check whether the URL is a valid image that simply blocks CORS
        const probe = new Image();
        probe.onload = () => {
          reject(
            new Error(
              "This website blocks cross-origin (CORS) image downloads. Try a public link that allows sharing (like Wikimedia or Imgur), or save it to your device and upload it below."
            )
          );
        };
        probe.onerror = () => {
          reject(
            new Error(
              "Cannot download this link — the URL is unreachable or does not point to a valid image (.png, .jpg, .webp, .gif)."
            )
          );
        };
        probe.src = src;
      };
      img.src = src;
    });
  }

  async function setActiveMeme({ id, title, url, isRemote = false, recordHistory = true }) {
    previewLoader.classList.remove("hidden");
    try {
      const img = await loadImageForCanvas(url, isRemote);
      currentMeme = { id, title, url, imageObj: img };

      // Fit canvas to image natural dimensions (cap max side at 1200px for crisp & fast export)
      const maxDim = 1200;
      let w = img.naturalWidth || 800;
      let h = img.naturalHeight || 800;
      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      canvas.width = w;
      canvas.height = h;

      previewTitle.textContent = title;
      previewDimensions.textContent = `${w} × ${h} px`;
      activeMemeMeta.textContent = isRemote ? "Loaded from public URL" : "Ready to customize & download";

      renderCanvas();

      if (recordHistory) {
        addToHistory({ id, title, url });
      }
      clearFeedback();
    } catch (err) {
      showFeedback(`⚠️ ${err.message}`, "error");
      showToast("Could not load meme link");
    } finally {
      previewLoader.classList.add("hidden");
    }
  }

  function wrapLines(text, maxWidth) {
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    const lines = [];
    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
      const testLine = `${currentLine} ${words[i]}`;
      if (ctx.measureText(testLine).width <= maxWidth) {
        currentLine = testLine;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    lines.push(currentLine);
    return lines;
  }

  function renderCanvas() {
    if (!currentMeme.imageObj) return;
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(currentMeme.imageObj, 0, 0, w, h);

    const useCaps = uppercaseToggle.checked;
    const topRaw = topTextInput.value.trim();
    const bottomRaw = bottomTextInput.value.trim();
    const topText = useCaps ? topRaw.toUpperCase() : topRaw;
    const bottomText = useCaps ? bottomRaw.toUpperCase() : bottomRaw;

    if (!topText && !bottomText) return;

    const baseFontSize = Number(fontSizeRange.value);
    const scaledFontSize = Math.max(18, Math.round((baseFontSize / 800) * Math.min(w, h)));
    const lineHeight = scaledFontSize * 1.16;
    const maxTextWidth = w * 0.9;

    ctx.font = `900 ${scaledFontSize}px Impact, "Arial Black", "Inter", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = textColorInput.value || "#ffffff";
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = Math.max(3, Math.round(scaledFontSize * 0.14));
    ctx.lineJoin = "round";

    if (topText) {
      ctx.textBaseline = "top";
      const lines = wrapLines(topText, maxTextWidth);
      lines.forEach((line, idx) => {
        const y = Math.round(h * 0.035) + idx * lineHeight;
        ctx.strokeText(line, w / 2, y);
        ctx.fillText(line, w / 2, y);
      });
    }

    if (bottomText) {
      ctx.textBaseline = "bottom";
      const lines = wrapLines(bottomText, maxTextWidth);
      const totalHeight = lines.length * lineHeight;
      lines.forEach((line, idx) => {
        const y = h - Math.round(h * 0.035) - (lines.length - 1 - idx) * lineHeight;
        ctx.strokeText(line, w / 2, y);
        ctx.fillText(line, w / 2, y);
      });
    }
  }

  function exportCanvasAndDownload(targetCanvas, title, format) {
    const mimeMap = {
      png: "image/png",
      jpg: "image/jpeg",
      webp: "image/webp",
    };
    const mime = mimeMap[format] || "image/png";
    const filename = `memesave-${slugify(title)}.${format}`;

    // For JPG, ensure opaque background if source had alpha
    let exportSource = targetCanvas;
    if (format === "jpg") {
      const off = document.createElement("canvas");
      off.width = targetCanvas.width;
      off.height = targetCanvas.height;
      const offCtx = off.getContext("2d");
      offCtx.fillStyle = "#0b0b19";
      offCtx.fillRect(0, 0, off.width, off.height);
      offCtx.drawImage(targetCanvas, 0, 0);
      exportSource = off;
    }

    exportSource.toBlob(
      (blob) => {
        if (!blob) {
          showToast("Export failed for this format.");
          return;
        }
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
        showToast(`Downloaded ${filename} 🎉`);
      },
      mime,
      0.92
    );
  }

  async function quickDownloadCardMeme(meme) {
    try {
      const isRemote = /^https?:\/\//i.test(meme.url);
      const img = await loadImageForCanvas(meme.url, isRemote);
      const off = document.createElement("canvas");
      off.width = img.naturalWidth || 800;
      off.height = img.naturalHeight || 800;
      const offCtx = off.getContext("2d");
      offCtx.drawImage(img, 0, 0, off.width, off.height);
      exportCanvasAndDownload(off, meme.title, selectedFormat);
      addToHistory({ id: meme.id, title: meme.title, url: meme.url });
    } catch (err) {
      showToast(`⚠️ ${err.message}`);
    }
  }

  // Gallery Rendering
  function renderGallery() {
    const q = searchQuery.trim().toLowerCase();
    const filtered = galleryMemes.filter((meme) => {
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
        const isRemote = /^https?:\/\//i.test(meme.url);
        setActiveMeme({ id: meme.id, title: meme.title, url: meme.url, isRemote });
        document.getElementById("studio").scrollIntoView({ behavior: "smooth" });
      });

      galleryGrid.appendChild(card);
    });
  }

  // History Management
  function loadHistoryFromStorage() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveHistoryToStorage() {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(historyItems));
    } catch {
      // Ignore storage quota errors for large data URLs
    }
  }

  function addToHistory(entry) {
    const timestamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    historyItems = [
      { ...entry, time: timestamp },
      ...historyItems.filter((item) => item.url !== entry.url),
    ].slice(0, 12);
    saveHistoryToStorage();
    renderHistory();
  }

  function renderHistory() {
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
      row.title = "Click to reload in Meme Studio";
      row.innerHTML = `
        <img class="history-thumb" src="${item.url}" alt="${item.title}" />
        <div class="history-meta">
          <strong>${item.title}</strong>
          <span>Loaded at ${item.time}</span>
        </div>
      `;
      row.addEventListener("click", () => {
        const isRemote = /^https?:\/\//i.test(item.url);
        setActiveMeme({ id: item.id, title: item.title, url: item.url, isRemote, recordHistory: false });
        document.getElementById("studio").scrollIntoView({ behavior: "smooth" });
      });
      historyList.appendChild(row);
    });
  }

  // URL Form Submit
  urlForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = urlInput.value.trim();
    if (!raw) {
      showFeedback("⚠️ Please paste a public meme image URL first.", "error");
      return;
    }
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      showFeedback("⚠️ That doesn't look like a valid URL. Make sure it starts with https:// or http://.", "error");
      return;
    }
    if (!["http:", "https:"].includes(parsed.protocol)) {
      showFeedback("⚠️ Only http:// and https:// image links are supported.", "error");
      return;
    }

    const namePart = parsed.pathname.split("/").filter(Boolean).pop() || "Public Meme";
    const cleanTitle = decodeURIComponent(namePart).replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ") || "Public Meme";
    setActiveMeme({
      id: `url-${Date.now()}`,
      title: cleanTitle.slice(0, 40),
      url: parsed.href,
      isRemote: true,
    });
    document.getElementById("studio").scrollIntoView({ behavior: "smooth" });
  });

  // Clipboard Paste Button
  pasteBtn.addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        urlInput.value = text.trim();
        showToast("URL pasted from clipboard 📋");
      } else {
        showToast("Clipboard is empty");
      }
    } catch {
      showFeedback("ℹ️ Clipboard access was blocked by the browser. Please press Ctrl+V / Cmd+V in the box.", "info");
    }
  });

  // Sample Public URL Chips
  document.querySelectorAll("[data-sample-url]").forEach((btn) => {
    btn.addEventListener("click", () => {
      urlInput.value = btn.dataset.sampleUrl;
      urlForm.dispatchEvent(new Event("submit", { cancelable: true }));
    });
  });

  // Device Upload (Click + Drag & Drop)
  function handleUploadedFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showFeedback("⚠️ Please select a valid image file (PNG, JPG, WebP, or GIF).", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result;
      const cleanTitle = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") || "Uploaded Meme";
      const newMeme = {
        id: `upload-${Date.now()}`,
        title: cleanTitle.slice(0, 40),
        category: "uploaded",
        tags: ["uploaded", "custom"],
        url: dataUrl,
        source: "Uploaded from Device",
      };
      galleryMemes = [newMeme, ...galleryMemes];
      renderGallery();
      await setActiveMeme({ id: newMeme.id, title: newMeme.title, url: dataUrl, isRemote: false });
      showToast("Meme uploaded & ready to edit! 🎉");
      document.getElementById("studio").scrollIntoView({ behavior: "smooth" });
    };
    reader.readAsDataURL(file);
  }

  uploadZone.addEventListener("click", () => fileUploadInput.click());
  uploadZone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileUploadInput.click();
    }
  });
  fileUploadInput.addEventListener("change", (e) => {
    handleUploadedFile(e.target.files[0]);
    e.target.value = "";
  });

  uploadZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadZone.classList.add("drag-over");
  });
  uploadZone.addEventListener("dragleave", () => {
    uploadZone.classList.remove("drag-over");
  });
  uploadZone.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadZone.classList.remove("drag-over");
    handleUploadedFile(e.dataTransfer.files[0]);
  });

  // Editor Live Listeners
  [topTextInput, bottomTextInput, textColorInput, uppercaseToggle].forEach((el) => {
    el.addEventListener("input", renderCanvas);
  });

  fontSizeRange.addEventListener("input", () => {
    fontSizeValue.textContent = fontSizeRange.value;
    renderCanvas();
  });

  document.querySelectorAll(".color-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      textColorInput.value = dot.dataset.color;
      renderCanvas();
    });
  });

  resetTextBtn.addEventListener("click", () => {
    topTextInput.value = "";
    bottomTextInput.value = "";
    fontSizeRange.value = "46";
    fontSizeValue.textContent = "46";
    textColorInput.value = "#ffffff";
    uppercaseToggle.checked = true;
    renderCanvas();
    showToast("Caption text cleared");
  });

  // Format Selector
  formatButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      formatButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedFormat = btn.dataset.format;
      selectedFormatLabel.textContent = selectedFormat.toUpperCase();
    });
  });

  // Studio Download
  studioDownloadBtn.addEventListener("click", () => {
    if (!currentMeme.imageObj) {
      showToast("Please load a meme first!");
      return;
    }
    exportCanvasAndDownload(canvas, currentMeme.title, selectedFormat);
    addToHistory({ id: currentMeme.id, title: currentMeme.title, url: currentMeme.url });
  });

  // Save Studio Creation to Gallery
  addToGalleryBtn.addEventListener("click", () => {
    if (!currentMeme.imageObj) return;
    const snapshotUrl = canvas.toDataURL("image/png");
    const captionTitle = topTextInput.value.trim() || bottomTextInput.value.trim() || currentMeme.title;
    const newItem = {
      id: `saved-${Date.now()}`,
      title: captionTitle.slice(0, 36),
      category: "uploaded",
      tags: ["custom", "edited"],
      url: snapshotUrl,
      source: "Created in MemeSave Studio",
    };
    galleryMemes = [newItem, ...galleryMemes];
    renderGallery();
    showToast("Saved to Meme Gallery! 🔥");
  });

  // Gallery Search & Category Filters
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

  // Clear History
  clearHistoryBtn.addEventListener("click", () => {
    historyItems = [];
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
    showToast("History cleared 🗑️");
  });

  // Initialize
  renderGallery();
  renderHistory();
  setActiveMeme({
    id: SAMPLE_MEMES[0].id,
    title: SAMPLE_MEMES[0].title,
    url: SAMPLE_MEMES[0].url,
    isRemote: false,
    recordHistory: false,
  });
})();
