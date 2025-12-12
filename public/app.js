// Branded Social Image Generator - Frontend Application

(function () {
  "use strict";

  // DOM Elements
  const form = document.getElementById("imageForm");
  const clientSelect = document.getElementById("clientSelect");
  const imageUpload = document.getElementById("imageUpload");
  const uploadZone = document.getElementById("uploadZone");
  const uploadPreview = document.getElementById("uploadPreview");
  const previewImage = document.getElementById("previewImage");
  const removeImageBtn = document.getElementById("removeImage");
  // Optional second image upload elements
  const imageUpload2 = document.getElementById("imageUpload2");
  const uploadZone2 = document.getElementById("uploadZone2");
  const previewImage2 = document.getElementById("previewImage2");
  const removeImageBtn2 = document.getElementById("removeImage2");
  const headline = document.getElementById("headline");
  const subheadline = document.getElementById("subheadline");
  const designNotes = document.getElementById("designNotes");
  const ratioCheckboxes = document.querySelectorAll('input[name="ratios"]');
  const generateBtn = document.getElementById("generateBtn");
  const resultsSection = document.getElementById("resultsSection");
  const resultsGrid = document.getElementById("resultsGrid");
  const resultsCount = document.getElementById("resultsCount");
  const emptyState = document.getElementById("emptyState");
  const loadingOverlay = document.getElementById("loadingOverlay");
  const loadingProgress = document.getElementById("loadingProgress");
  const brandPreview = document.getElementById("brandPreview");

  // Error elements
  const clientError = document.getElementById("clientError");
  const imageError = document.getElementById("imageError");
  const headlineError = document.getElementById("headlineError");
  const ratioError = document.getElementById("ratioError");

  // Character count elements
  const headlineCount = document.getElementById("headlineCount");
  const subheadlineCount = document.getElementById("subheadlineCount");
  const notesCount = document.getElementById("notesCount");

  // State
  let clients = [];
  let selectedFile = null;
  let selectedFile2 = null; // Optional second image

  // Initialize
  document.addEventListener("DOMContentLoaded", init);

  function init() {
    loadClients();
    setupEventListeners();
    updateButtonState();
  }

  // Load clients from API
  async function loadClients() {
    try {
      const response = await fetch("/api/clients");
      if (!response.ok) throw new Error("Failed to load clients");
      clients = await response.json();
      populateClientDropdown();
    } catch (error) {
      console.error("Error loading clients:", error);
      showError(
        clientError,
        "Failed to load clients. Please refresh the page.",
      );
    }
  }

  function populateClientDropdown() {
    clientSelect.innerHTML = '<option value="">Choose a client...</option>';
    clients.forEach((client) => {
      const option = document.createElement("option");
      option.value = client.id;
      option.textContent = client.name;
      clientSelect.appendChild(option);
    });
  }

  // Event Listeners
  function setupEventListeners() {
    // Client selection
    clientSelect.addEventListener("change", handleClientChange);

    // File upload - primary image
    uploadZone.addEventListener("dragover", handleDragOver);
    uploadZone.addEventListener("dragleave", handleDragLeave);
    uploadZone.addEventListener("drop", handleDrop);
    uploadZone.addEventListener("click", handleUploadZoneClick);
    uploadZone.addEventListener("keydown", handleUploadZoneKeydown);
    imageUpload.addEventListener("change", handleFileSelect);
    removeImageBtn.addEventListener("click", handleRemoveImage);

    // File upload - optional second image
    uploadZone2.addEventListener("dragover", (e) => handleDragOver2(e));
    uploadZone2.addEventListener("dragleave", (e) => handleDragLeave2(e));
    uploadZone2.addEventListener("drop", (e) => handleDrop2(e));
    uploadZone2.addEventListener("click", handleUploadZoneClick2);
    uploadZone2.addEventListener("keydown", handleUploadZoneKeydown2);
    imageUpload2.addEventListener("change", handleFileSelect2);
    removeImageBtn2.addEventListener("click", handleRemoveImage2);

    // Text inputs with character counting
    headline.addEventListener("input", () => {
      updateCharCount(headline, headlineCount);
      validateField("headline");
      updateButtonState();
    });
    headline.addEventListener("blur", () => validateField("headline"));

    subheadline.addEventListener("input", () =>
      updateCharCount(subheadline, subheadlineCount),
    );
    designNotes.addEventListener("input", () =>
      updateCharCount(designNotes, notesCount),
    );

    // Ratio checkboxes
    ratioCheckboxes.forEach((checkbox) => {
      checkbox.addEventListener("change", () => {
        validateField("ratios");
        updateButtonState();
      });
    });

    // Form submission
    form.addEventListener("submit", handleSubmit);
  }

  // Client Change Handler
  function handleClientChange() {
    const selectedId = clientSelect.value;
    validateField("client");
    updateButtonState();

    if (selectedId) {
      const client = clients.find((c) => c.id === selectedId);
      if (client) {
        showBrandPreview(client);
      }
    } else {
      hideBrandPreview();
    }
  }

  function showBrandPreview(client) {
    const guide = client.brandGuide;
    const colorSwatches = (colors) =>
      colors
        .map(
          (color) =>
            `<span class="color-swatch" style="background-color: ${color};" title="${color}"></span>`,
        )
        .join("");
    brandPreview.innerHTML = `
        <p><img style="width: 160px;" src="${guide.logoUrl}" alt="${guide.logoFileName}"/><img style="width: 160px; max-height: 50px; margin-left: 40px;" src="${guide.secondLogoUrl}" alt="${guide.secondLogoFileName}"/></p>
        <p><strong>Primary Colors:</strong> ${colorSwatches(guide.primaryColors)} ${guide.primaryColors.join(", ")}</p>
        <p><strong>Secondary Colors:</strong> ${colorSwatches(guide.secondaryColors)} ${guide.secondaryColors.join(", ")}</p>
        <p><strong>Fonts:</strong> ${guide.fonts.join(", ")}</p>
      `;
    brandPreview.classList.add("visible");
  }

  function hideBrandPreview() {
    brandPreview.classList.remove("visible");
    brandPreview.innerHTML = "";
  }

  // Upload Zone Click/Keyboard Handlers for Accessibility
  function handleUploadZoneClick(e) {
    // Prevent double trigger if clicking on file input or remove button
    if (e.target === removeImageBtn || removeImageBtn.contains(e.target)) {
      return;
    }
    if (e.target === imageUpload) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    imageUpload.click();
  }

  function handleUploadZoneKeydown(e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      imageUpload.click();
    }
  }

  // Drag and Drop Handlers
  function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadZone.classList.add("dragover");
  }

  function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadZone.classList.remove("dragover");
  }

  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadZone.classList.remove("dragover");

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  }

  function handleFileSelect(e) {
    const files = e.target.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  }

  function handleFile(file) {
    // Validate file type
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!validTypes.includes(file.type)) {
      showError(imageError, "Please upload a PNG, JPG, or WEBP image.");
      return;
    }

    // Validate file size (10MB max)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      showError(imageError, "Image must be less than 10MB.");
      return;
    }

    selectedFile = file;
    hideError(imageError);
    uploadZone.classList.remove("error");
    uploadZone.classList.add("has-file");

    // Show preview
    const reader = new FileReader();
    reader.onload = (e) => {
      previewImage.src = e.target.result;
    };
    reader.readAsDataURL(file);

    updateButtonState();
  }

  function handleRemoveImage(e) {
    e.preventDefault();
    e.stopPropagation();
    selectedFile = null;
    imageUpload.value = "";
    previewImage.src = "";
    uploadZone.classList.remove("has-file");
    updateButtonState();
  }

  // Optional Second Image Handlers
  function handleDragOver2(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadZone2.classList.add("dragover");
  }

  function handleDragLeave2(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadZone2.classList.remove("dragover");
  }

  function handleDrop2(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadZone2.classList.remove("dragover");

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile2(files[0]);
    }
  }

  function handleUploadZoneClick2(e) {
    // Prevent double trigger if clicking on file input or remove button
    if (e.target === removeImageBtn2 || removeImageBtn2.contains(e.target)) {
      return;
    }
    if (e.target === imageUpload2) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    imageUpload2.click();
  }

  function handleUploadZoneKeydown2(e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      imageUpload2.click();
    }
  }

  function handleFileSelect2(e) {
    const files = e.target.files;
    if (files.length > 0) {
      handleFile2(files[0]);
    }
  }

  function handleFile2(file) {
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!validTypes.includes(file.type)) {
      alert("Please upload a PNG, JPG, or WEBP image.");
      return;
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      alert("Image must be less than 10MB.");
      return;
    }

    selectedFile2 = file;
    uploadZone2.classList.add("has-file");

    const reader = new FileReader();
    reader.onload = (e) => {
      previewImage2.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function handleRemoveImage2(e) {
    e.preventDefault();
    e.stopPropagation();
    selectedFile2 = null;
    imageUpload2.value = "";
    previewImage2.src = "";
    uploadZone2.classList.remove("has-file");
  }

  // Character Count
  function updateCharCount(input, countElement) {
    countElement.textContent = input.value.length;
  }

  // Validation
  function validateField(fieldName) {
    let isValid = true;

    switch (fieldName) {
      case "client":
        if (!clientSelect.value) {
          showError(clientError, "Please select a client.");
          clientSelect.classList.add("error");
          isValid = false;
        } else {
          hideError(clientError);
          clientSelect.classList.remove("error");
        }
        break;

      case "image":
        if (!selectedFile) {
          showError(imageError, "Please upload an image.");
          uploadZone.classList.add("error");
          isValid = false;
        } else {
          hideError(imageError);
          uploadZone.classList.remove("error");
        }
        break;

      case "headline":
        if (!headline.value.trim()) {
          showError(headlineError, "Headline is required.");
          headline.classList.add("error");
          isValid = false;
        } else {
          hideError(headlineError);
          headline.classList.remove("error");
        }
        break;

      case "ratios":
        const selectedRatios = getSelectedRatios();
        if (selectedRatios.length === 0) {
          showError(ratioError, "Please select at least one aspect ratio.");
          isValid = false;
        } else {
          hideError(ratioError);
        }
        break;
    }

    return isValid;
  }

  function validateForm() {
    const clientValid = validateField("client");
    const imageValid = validateField("image");
    const headlineValid = validateField("headline");
    const ratiosValid = validateField("ratios");

    return clientValid && imageValid && headlineValid && ratiosValid;
  }

  function showError(element, message) {
    element.textContent = message;
    element.classList.add("visible");
  }

  function hideError(element) {
    element.textContent = "";
    element.classList.remove("visible");
  }

  // Get selected ratios
  function getSelectedRatios() {
    return Array.from(ratioCheckboxes)
      .filter((cb) => cb.checked)
      .map((cb) => cb.value);
  }

  // Update button state
  function updateButtonState() {
    const hasClient = !!clientSelect.value;
    const hasImage = !!selectedFile;
    const hasHeadline = !!headline.value.trim();
    const hasRatios = getSelectedRatios().length > 0;

    generateBtn.disabled = !(hasClient && hasImage && hasHeadline && hasRatios);
  }

  function displayGeneratedImages(images) {
    // Filter out images with empty trackId
    emptyState.style.display = "none";
    resultsCount.textContent = `${images.length} generated image(s)`;
    const existingCards = resultsGrid.querySelectorAll(".result-card");
    existingCards.forEach((card) => card.remove());
    images.forEach((img) => {
      const card = createGeneratedResultCard(img);
      resultsGrid.appendChild(card);
    });
  }
  function createGeneratedResultCard(imageData) {
    const card = document.createElement("div");
    card.className = "result-card";
    card.setAttribute(
      "data-testid",
      `result-card-${imageData.ratio.replace(":", "x")}`,
    );

    const imageSrc = `${imageData.resultImageUrl}`;

    card.innerHTML = `
      <div class="result-image-container">
        <img src="${imageSrc}" alt="Generatedimage" class="result-image">
        <span class="result-badge">${imageData.ratio}</span>
      </div>
      <div class="result-actions">
        <button class="btn-download" data-testid="button-download-${imageData.ratio.replace(":", "x")}">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 2V11M8 11L4 7M8 11L12 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M2 14H14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          Download PNG
        </button>
      </div>
    `;

    const downloadBtn = card.querySelector(".btn-download");
    downloadBtn.addEventListener("click", () =>
      downloadImage(imageSrc, imageData.ratio),
    );

    return card;
  }

  function showToast(message) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add("visible"), 10);
    setTimeout(() => {
      toast.classList.remove("visible");
      setTimeout(() => document.body.removeChild(toast), 300);
    }, 3000);
  }
  // Form Submission
  async function handleSubmit(e) {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const selectedRatios = getSelectedRatios();

    // Prepare form data
    const formData = new FormData();
    formData.append("clientId", clientSelect.value);
    formData.append("image", selectedFile);
    if (selectedFile2) {
      formData.append("image2", selectedFile2);
    }
    formData.append("headline", headline.value.trim());
    formData.append("subheadline", subheadline.value.trim());
    formData.append("designNotes", designNotes.value.trim());
    formData.append("ratios", JSON.stringify(selectedRatios));

    // Show loading state
    showLoading();
    generateBtn.classList.add("loading");
    generateBtn.disabled = true;

    try {
      updateLoadingProgress(`Generating ${selectedRatios.length} image(s)...`);

      const response = await fetch("/api/generate", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate images");
      }

      const result = await response.json();

      // Show trackIds if available
      if (result.genImgUrls && result.genImgUrls.length > 0) {
        displayGeneratedImages(result.genImgUrls);
      } else {
        showToast("Something error;");
      }
    } catch (error) {
      console.error("Error generating images:", error);
      alert(error.message);
    } finally {
      hideLoading();
      generateBtn.classList.remove("loading");
      updateButtonState();
    }
  }

  // Loading State
  function showLoading() {
    loadingOverlay.classList.add("visible");
  }

  function hideLoading() {
    loadingOverlay.classList.remove("visible");
  }

  function updateLoadingProgress(message) {
    loadingProgress.textContent = message;
  }

  function downloadImage(imageSrc, ratio) {
    const link = document.createElement("a");
    link.href = imageSrc;
    link.download = `branded-image-${ratio.replace(":", "x")}-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
})();
