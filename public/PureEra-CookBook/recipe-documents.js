/**
 * PureEra — recipe-documents.js
 * Interactive document viewer with top UI bar, dynamic recipe info,
 * full recipe package download, and bottom floating dock with page controls.
 */

(function () {
  "use strict";

  const params = new URLSearchParams(window.location.search);
  const recipeId = params.get("recipe") || "";
  const recipe = Array.isArray(RECIPES)
    ? RECIPES.find((item) => item.id === recipeId)
    : null;
  const category = recipe && Array.isArray(CATEGORIES)
    ? CATEGORIES.find((item) => item.slug === recipe.category)
    : null;

  // DOM Elements
  const gallery = document.getElementById("imageGallery");
  const image = document.getElementById("galleryImage");
  const previous = document.getElementById("previousImage");
  const next = document.getElementById("nextImage");
  const dockPrevBtn = document.getElementById("dockPrevBtn");
  const dockNextBtn = document.getElementById("dockNextBtn");
  const dockDots = document.getElementById("dockDots");
  const viewerTitle = document.getElementById("viewerTitle");
  const viewerCategory = document.getElementById("viewerCategory");
  const viewerPagePill = document.getElementById("viewerPagePill");
  const viewerDownloadBtn = document.getElementById("viewerDownloadBtn");
  const viewerBackBtn = document.getElementById("viewerBackBtn");

  let activeIndex = 0;
  let touchStartX = null;
  let touchStartY = null;

  // Fallback if recipe not found
  if (!recipe || !Array.isArray(recipe.images) || recipe.images.length === 0) {
    if (viewerTitle) viewerTitle.textContent = "Recipe Not Found";
    if (gallery) gallery.hidden = true;
    try {
      window.dispatchEvent(new CustomEvent("pureera:document-image-loaded"));
    } catch (_) {}
    return;
  }

  // Populate Header UI
  if (viewerTitle) viewerTitle.textContent = recipe.name;
  if (viewerCategory) viewerCategory.textContent = category ? category.name : "Recipe";
  document.title = `${recipe.name} — PureEra Recipe Viewer`;

  // Construct Download Path
  function recipeZipPath() {
    if (!recipe.downloadZip) return "";
    return `recipes/${category ? category.folder + "/" : ""}${recipe.downloadZip}`;
  }

  const zipUrl = recipeZipPath();
  if (viewerDownloadBtn) {
    if (zipUrl) {
      viewerDownloadBtn.href = zipUrl;
      const cleanName = recipe.name.replace(/[^a-zA-Z0-9_-]/g, "_");
      viewerDownloadBtn.setAttribute("download", `${cleanName}-Recipe.zip`);
    } else {
      // Fallback: download the cover image
      viewerDownloadBtn.href = imagePath(recipe.images[0]);
      viewerDownloadBtn.setAttribute("download", `${recipe.name}.png`);
    }
  }

  // Handle Back Button
  if (viewerBackBtn) {
    viewerBackBtn.addEventListener("click", function(e) {
      e.preventDefault();
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "index.html#/library";
      }
    });
  }

  function imagePath(item) {
    const src = typeof item === "string" ? item : item && item.src;
    if (!src) return "";
    if (/^(https?:)?\/\//i.test(src) || /^data:/i.test(src)) return src;
    return `recipes/${category ? category.folder + "/" : ""}${src}`;
  }

  function imageAlt(item, index) {
    if (item && typeof item === "object" && item.alt) return item.alt;
    return `${recipe.name} — Page ${index + 1}`;
  }

  // Populate Page Navigation Dots
  function buildDockDots() {
    if (!dockDots) return;
    dockDots.innerHTML = "";
    recipe.images.forEach((_, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `dock-dot${idx === activeIndex ? " active" : ""}`;
      btn.textContent = String(idx + 1);
      btn.setAttribute("aria-label", `Go to page ${idx + 1}`);
      btn.addEventListener("click", () => showImage(idx));
      dockDots.appendChild(btn);
    });
  }

  function updateDockDots() {
    if (!dockDots) return;
    const dots = dockDots.querySelectorAll(".dock-dot");
    dots.forEach((dot, idx) => {
      dot.classList.toggle("active", idx === activeIndex);
    });
  }

  // Show Selected Image
  function showImage(index) {
    const lastIndex = recipe.images.length - 1;
    activeIndex = Math.max(0, Math.min(index, lastIndex));
    const item = recipe.images[activeIndex];

    // Subtle fade effect on switch
    if (image.src) {
      image.classList.add("is-switching");
    }

    const newSrc = imagePath(item);
    image.src = newSrc;
    image.alt = imageAlt(item, activeIndex);

    // When new image is loaded, remove switching class
    if (image.complete) {
      image.classList.remove("is-switching");
    } else {
      image.onload = () => image.classList.remove("is-switching");
    }

    // Update Page Indicators
    const pageText = `Page ${activeIndex + 1} of ${recipe.images.length}`;
    if (viewerPagePill) viewerPagePill.textContent = pageText;
    document.title = `${recipe.name} (${pageText}) — PureEra`;

    // Update Button Disabled States
    const isFirst = activeIndex === 0;
    const isLast = activeIndex === lastIndex;

    if (previous) previous.disabled = isFirst;
    if (next) next.disabled = isLast;
    if (dockPrevBtn) dockPrevBtn.disabled = isFirst;
    if (dockNextBtn) dockNextBtn.disabled = isLast;

    updateDockDots();

    // Preload adjacent images
    if (activeIndex + 1 <= lastIndex) {
      const nextImg = new Image();
      nextImg.src = imagePath(recipe.images[activeIndex + 1]);
    }
    if (activeIndex - 1 >= 0) {
      const prevImg = new Image();
      prevImg.src = imagePath(recipe.images[activeIndex - 1]);
    }
  }

  // Wire Prev / Next Buttons
  if (previous) previous.addEventListener("click", () => showImage(activeIndex - 1));
  if (next) next.addEventListener("click", () => showImage(activeIndex + 1));
  if (dockPrevBtn) dockPrevBtn.addEventListener("click", () => showImage(activeIndex - 1));
  if (dockNextBtn) dockNextBtn.addEventListener("click", () => showImage(activeIndex + 1));

  // Keyboard navigation
  document.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") showImage(activeIndex - 1);
    if (event.key === "ArrowRight") showImage(activeIndex + 1);
    if (event.key === "Escape") {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "index.html#/library";
      }
    }
  });

  // Touch Swipe Handling
  if (gallery) {
    gallery.addEventListener("touchstart", (event) => {
      touchStartX = event.changedTouches[0].clientX;
      touchStartY = event.changedTouches[0].clientY;
    }, { passive: true });

    gallery.addEventListener("touchend", (event) => {
      if (touchStartX === null || touchStartY === null) return;
      const distX = event.changedTouches[0].clientX - touchStartX;
      const distY = event.changedTouches[0].clientY - touchStartY;

      // Only trigger if horizontal swipe is greater than vertical movement
      if (Math.abs(distX) > 45 && Math.abs(distX) > Math.abs(distY)) {
        if (distX > 0) {
          showImage(activeIndex - 1); // Swiped right -> go prev
        } else {
          showImage(activeIndex + 1); // Swiped left -> go next
        }
      }
      touchStartX = null;
      touchStartY = null;
    }, { passive: true });
  }

  // Build dots and render initial image
  buildDockDots();
  showImage(0);

  // Preload initial set of images in background
  recipe.images.forEach((item) => {
    const preload = new Image();
    preload.src = imagePath(item);
  });

  // Notify circular preloader when the main document image is loaded
  function notifyImageLoaded() {
    try {
      window.dispatchEvent(new CustomEvent("pureera:document-image-loaded"));
    } catch (_) {}
  }

  if (image.complete) {
    notifyImageLoaded();
  } else {
    image.addEventListener("load", notifyImageLoaded, { once: true });
    image.addEventListener("error", notifyImageLoaded, { once: true });
  }
})();
