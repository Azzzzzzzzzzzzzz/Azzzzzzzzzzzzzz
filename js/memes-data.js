window.MemeBoy = (() => {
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
  const CUSTOM_MEMES_KEY = "memesave_custom_memes_v1";
  const FORMAT_KEY = "memesave_format_v1";
  const PENDING_MEME_KEY = "memesave_pending_meme_v1";

  let toastTimer = null;

  function showToast(message) {
    const toastEl = document.getElementById("toast");
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 3200);
  }

  function slugify(str) {
    return (
      str
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "meme"
    );
  }

  function getSelectedFormat() {
    const saved = localStorage.getItem(FORMAT_KEY);
    return ["png", "jpg", "webp"].includes(saved) ? saved : "png";
  }

  function setSelectedFormat(fmt) {
    if (["png", "jpg", "webp"].includes(fmt)) {
      localStorage.setItem(FORMAT_KEY, fmt);
    }
  }

  function getCustomMemes() {
    try {
      const raw = localStorage.getItem(CUSTOM_MEMES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCustomMeme(meme) {
    const existing = getCustomMemes().filter((m) => m.id !== meme.id);
    const updated = [meme, ...existing].slice(0, 20);
    try {
      localStorage.setItem(CUSTOM_MEMES_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors for very large data URLs
    }
  }

  function getAllMemes() {
    return [...getCustomMemes(), ...SAMPLE_MEMES];
  }

  function getHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function addToHistory(entry) {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    const current = getHistory();
    const updated = [
      { ...entry, time: timestamp },
      ...current.filter((item) => item.url !== entry.url),
    ].slice(0, 12);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
    return updated;
  }

  function clearHistory() {
    localStorage.removeItem(HISTORY_KEY);
  }

  function setPendingMeme(meme) {
    try {
      localStorage.setItem(PENDING_MEME_KEY, JSON.stringify(meme));
    } catch {
      // Ignore
    }
  }

  function consumePendingMeme() {
    try {
      const raw = localStorage.getItem(PENDING_MEME_KEY);
      if (!raw) return null;
      localStorage.removeItem(PENDING_MEME_KEY);
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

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

  function exportCanvasAndDownload(targetCanvas, title, format) {
    const mimeMap = {
      png: "image/png",
      jpg: "image/jpeg",
      webp: "image/webp",
    };
    const mime = mimeMap[format] || "image/png";
    const filename = `memeboy-${slugify(title)}.${format}`;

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

  return {
    SAMPLE_MEMES,
    showToast,
    getSelectedFormat,
    setSelectedFormat,
    getAllMemes,
    saveCustomMeme,
    getHistory,
    addToHistory,
    clearHistory,
    setPendingMeme,
    consumePendingMeme,
    loadImageForCanvas,
    exportCanvasAndDownload,
  };
})();
