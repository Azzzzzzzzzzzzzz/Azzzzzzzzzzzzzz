(() => {
  "use strict";
  const MB = window.MemeBoy;

  let selectedFormat = MB.getSelectedFormat();
  let currentMeme = {
    id: MB.SAMPLE_MEMES[0].id,
    title: MB.SAMPLE_MEMES[0].title,
    url: MB.SAMPLE_MEMES[0].url,
    imageObj: null,
  };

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

  function showFeedback(message, type = "info") {
    urlFeedback.textContent = message;
    urlFeedback.className = `feedback-banner ${type}`;
    urlFeedback.classList.remove("hidden");
  }

  function clearFeedback() {
    urlFeedback.classList.add("hidden");
    urlFeedback.textContent = "";
  }

  function syncFormatUI() {
    formatButtons.forEach((b) => {
      b.classList.toggle("active", b.dataset.format === selectedFormat);
    });
    selectedFormatLabel.textContent = selectedFormat.toUpperCase();
  }

  async function setActiveMeme({ id, title, url, isRemote = false, recordHistory = true }) {
    previewLoader.classList.remove("hidden");
    try {
      const img = await MB.loadImageForCanvas(url, isRemote);
      currentMeme = { id, title, url, imageObj: img };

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
      activeMemeMeta.textContent = isRemote
        ? "Loaded from public URL"
        : "Ready to customize & download";

      renderCanvas();

      if (recordHistory) {
        MB.addToHistory({ id, title, url });
      }
      clearFeedback();
    } catch (err) {
      showFeedback(`⚠️ ${err.message}`, "error");
      MB.showToast("Could not load meme link");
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
      lines.forEach((line, idx) => {
        const y = h - Math.round(h * 0.035) - (lines.length - 1 - idx) * lineHeight;
        ctx.strokeText(line, w / 2, y);
        ctx.fillText(line, w / 2, y);
      });
    }
  }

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
    const cleanTitle =
      decodeURIComponent(namePart).replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ") ||
      "Public Meme";
    setActiveMeme({
      id: `url-${Date.now()}`,
      title: cleanTitle.slice(0, 40),
      url: parsed.href,
      isRemote: true,
    });
    document.getElementById("studio").scrollIntoView({ behavior: "smooth" });
  });

  pasteBtn.addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        urlInput.value = text.trim();
        MB.showToast("URL pasted from clipboard 📋");
      } else {
        MB.showToast("Clipboard is empty");
      }
    } catch {
      showFeedback(
        "ℹ️ Clipboard access was blocked by the browser. Please press Ctrl+V / Cmd+V in the box.",
        "info"
      );
    }
  });

  document.querySelectorAll("[data-sample-url]").forEach((btn) => {
    btn.addEventListener("click", () => {
      urlInput.value = btn.dataset.sampleUrl;
      urlForm.dispatchEvent(new Event("submit", { cancelable: true }));
    });
  });

  function handleUploadedFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showFeedback("⚠️ Please select a valid image file (PNG, JPG, WebP, or GIF).", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result;
      const cleanTitle =
        file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") || "Uploaded Meme";
      const newMeme = {
        id: `upload-${Date.now()}`,
        title: cleanTitle.slice(0, 40),
        category: "uploaded",
        tags: ["uploaded", "custom"],
        url: dataUrl,
        source: "Uploaded from Device",
      };
      MB.saveCustomMeme(newMeme);
      await setActiveMeme({ id: newMeme.id, title: newMeme.title, url: dataUrl, isRemote: false });
      MB.showToast("Meme uploaded & saved to Gallery! 🎉");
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
    MB.showToast("Caption text cleared");
  });

  formatButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedFormat = btn.dataset.format;
      MB.setSelectedFormat(selectedFormat);
      syncFormatUI();
    });
  });

  studioDownloadBtn.addEventListener("click", () => {
    if (!currentMeme.imageObj) {
      MB.showToast("Please load a meme first!");
      return;
    }
    MB.exportCanvasAndDownload(canvas, currentMeme.title, selectedFormat);
    MB.addToHistory({ id: currentMeme.id, title: currentMeme.title, url: currentMeme.url });
  });

  addToGalleryBtn.addEventListener("click", () => {
    if (!currentMeme.imageObj) return;
    const snapshotUrl = canvas.toDataURL("image/png");
    const captionTitle =
      topTextInput.value.trim() || bottomTextInput.value.trim() || currentMeme.title;
    const newItem = {
      id: `saved-${Date.now()}`,
      title: captionTitle.slice(0, 36),
      category: "uploaded",
      tags: ["custom", "edited"],
      url: snapshotUrl,
      source: "Created in MemeSave Studio",
    };
    MB.saveCustomMeme(newItem);
    MB.showToast("Saved to Meme Gallery! 🔥");
  });

  // Initialize Studio
  syncFormatUI();
  const pending = MB.consumePendingMeme();
  const params = new URLSearchParams(window.location.search);
  const memeIdParam = params.get("meme");
  const matchedById = memeIdParam
    ? MB.getAllMemes().find((m) => m.id === memeIdParam)
    : null;

  const initial = pending || matchedById || MB.SAMPLE_MEMES[0];
  const isRemote = /^https?:\/\//i.test(initial.url);
  setActiveMeme({
    id: initial.id,
    title: initial.title,
    url: initial.url,
    isRemote,
    recordHistory: Boolean(pending || matchedById),
  });
})();
