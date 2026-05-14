const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const emptyCamera = document.getElementById("emptyCamera");

const startCameraBtn = document.getElementById("startCameraBtn");
const captureBtn = document.getElementById("captureBtn");
const retakeBtn = document.getElementById("retakeBtn");

const visitorForm = document.getElementById("visitorForm");
const visitorName = document.getElementById("visitorName");
const visitorMessage = document.getElementById("visitorMessage");
const permission = document.getElementById("permission");
const statusText = document.getElementById("statusText");

const galleryGrid = document.getElementById("galleryGrid");
const emptyGallery = document.getElementById("emptyGallery");
const clearGalleryBtn = document.getElementById("clearGalleryBtn");

const welcomePopup = document.getElementById("welcomePopup");
const closePopupBtn = document.getElementById("closePopupBtn");
const popupStartBtn = document.getElementById("popupStartBtn");
const popupLaterBtn = document.getElementById("popupLaterBtn");
const popupOverlay = document.getElementById("popupOverlay");

const floatingGalleryWidget = document.getElementById("floatingGalleryWidget");
const floatingPhotos = document.getElementById("floatingPhotos");
const floatingCloseBtn = document.getElementById("floatingCloseBtn");

let cameraStream = null;
let capturedImage = null;
let supabaseClient = null;

function isSupabaseConfigured() {
  return (
    typeof SUPABASE_URL !== "undefined" &&
    typeof SUPABASE_ANON_KEY !== "undefined" &&
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes("ISI_PROJECT_URL") &&
    !SUPABASE_ANON_KEY.includes("ISI_ANON_PUBLIC_KEY")
  );
}

function initSupabase() {
  if (!isSupabaseConfigured()) {
    console.warn("Supabase belum dikonfigurasi. Isi js/supabase-config.js terlebih dahulu.");
    return;
  }

  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

function openWelcomePopup() {
  welcomePopup.classList.add("active");
  document.body.classList.add("popup-open");
}

function closeWelcomePopup() {
  welcomePopup.classList.remove("active");
  document.body.classList.remove("popup-open");
}

function showStatus(message, type = "info") {
  statusText.textContent = message;

  if (type === "error") {
    statusText.style.color = "#fecaca";
  } else if (type === "success") {
    statusText.style.color = "#bbf7d0";
  } else {
    statusText.style.color = "#a5e8ff";
  }
}

async function startCamera() {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });

    video.srcObject = cameraStream;
    video.classList.add("active");
    canvas.classList.remove("active");
    emptyCamera.style.display = "none";

    captureBtn.disabled = false;
    retakeBtn.disabled = true;
    capturedImage = null;

    showStatus("Kamera aktif. Silakan ambil foto.", "info");
  } catch (error) {
    console.error(error);
    showStatus(
      "Kamera gagal dibuka. Pastikan izin kamera aktif dan gunakan Live Server/HTTPS.",
      "error"
    );
  }
}

function capturePhoto() {
  if (!video.videoWidth || !video.videoHeight) {
    showStatus("Kamera belum siap. Coba tunggu sebentar.", "error");
    return;
  }

  const context = canvas.getContext("2d");

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  context.translate(canvas.width, 0);
  context.scale(-1, 1);
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  context.setTransform(1, 0, 0, 1, 0, 0);

  capturedImage = canvas.toDataURL("image/jpeg", 0.78);

  video.classList.remove("active");
  canvas.classList.add("active");

  captureBtn.disabled = true;
  retakeBtn.disabled = false;

  showStatus("Foto sudah diambil. Isi data lalu kirim ke galeri.", "success");
}

function retakePhoto() {
  capturedImage = null;
  canvas.classList.remove("active");
  video.classList.add("active");

  captureBtn.disabled = false;
  retakeBtn.disabled = true;

  showStatus("Silakan ambil ulang foto.", "info");
}

function dataURLtoBlob(dataURL) {
  const parts = dataURL.split(",");
  const mime = parts[0].match(/:(.*?);/)[1];
  const binaryString = atob(parts[1]);
  const length = binaryString.length;
  const bytes = new Uint8Array(length);

  for (let i = 0; i < length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  return new Blob([bytes], { type: mime });
}

async function uploadSelfie(imageDataURL) {
  if (!supabaseClient) {
    throw new Error("Supabase belum siap. Isi konfigurasi dulu.");
  }

  const blob = dataURLtoBlob(imageDataURL);
  const fileName = `${Date.now()}-${crypto.randomUUID()}.jpg`;
  const filePath = `public/${fileName}`;

  const { error: uploadError } = await supabaseClient.storage
    .from(SUPABASE_BUCKET)
    .upload(filePath, blob, {
      contentType: "image/jpeg",
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabaseClient.storage
    .from(SUPABASE_BUCKET)
    .getPublicUrl(filePath);

  return {
    imageUrl: data.publicUrl,
    imagePath: filePath,
  };
}

async function saveVisitorOnline(visitor) {
  const { error } = await supabaseClient
    .from(SUPABASE_TABLE)
    .insert({
      name: visitor.name,
      message: visitor.message,
      image_url: visitor.imageUrl,
      image_path: visitor.imagePath,
      status: "approved",
    });

  if (error) {
    throw error;
  }
}

async function loadVisitors() {
  galleryGrid.innerHTML = "";

  if (!supabaseClient) {
    emptyGallery.style.display = "block";
    emptyGallery.innerHTML = `
      <span>⚙️</span>
      <p>Supabase belum dikonfigurasi. Isi file js/supabase-config.js agar galeri online aktif.</p>
    `;
    return;
  }

  const { data, error } = await supabaseClient
    .from(SUPABASE_TABLE)
    .select("id, name, message, image_url, created_at, status")
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(60);

  if (error) {
    console.error(error);
    emptyGallery.style.display = "block";
    emptyGallery.innerHTML = `
      <span>⚠️</span>
      <p>Gagal mengambil galeri online. Cek table, policy, dan konfigurasi Supabase.</p>
    `;
    return;
  }

  renderGallery(data || []);
}

function formatTime(dateString) {
  const date = new Date(dateString);

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function escapeText(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function updateFloatingGallery(visitors) {
  if (!floatingPhotos) {
    return;
  }

  floatingPhotos.innerHTML = "";

  const latestVisitors = (visitors || [])
    .filter((visitor) => visitor.image_url)
    .slice(0, 3);

  if (latestVisitors.length === 0) {
    floatingPhotos.innerHTML = `
      <div class="floating-empty">
        Belum ada foto. Yuk jadi yang pertama!
      </div>
    `;
    return;
  }

  latestVisitors.forEach((visitor) => {
    const img = document.createElement("img");
    img.src = visitor.image_url;
    img.alt = `Selfie ${escapeText(visitor.name || "pengunjung")}`;
    floatingPhotos.appendChild(img);
  });
}


function renderGallery(visitors) {
  updateFloatingGallery(visitors);

  galleryGrid.innerHTML = "";

  if (visitors.length === 0) {
    emptyGallery.style.display = "block";
    emptyGallery.innerHTML = `
      <span>🖼️</span>
      <p>Belum ada selfie. Jadilah pengunjung pertama!</p>
    `;
    return;
  }

  emptyGallery.style.display = "none";

  visitors.forEach((visitor) => {
    const card = document.createElement("article");
    card.className = "visitor-card";

    card.innerHTML = `
      <img src="${visitor.image_url}" alt="Selfie ${escapeText(visitor.name)}" />
      <div class="visitor-body">
        <h3>${escapeText(visitor.name)}</h3>
        <p>${escapeText(visitor.message)}</p>
        <span class="visitor-time">${formatTime(visitor.created_at)}</span>
      </div>
    `;

    galleryGrid.appendChild(card);
  });
}

function stopCamera() {
  if (!cameraStream) {
    return;
  }

  cameraStream.getTracks().forEach((track) => track.stop());
  cameraStream = null;
}

visitorForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabaseClient) {
    showStatus("Supabase belum dikonfigurasi. Isi js/supabase-config.js dulu.", "error");
    return;
  }

  if (!capturedImage) {
    showStatus("Ambil foto terlebih dahulu sebelum mengirim.", "error");
    return;
  }

  if (!permission.checked) {
    showStatus("Centang persetujuan agar foto boleh ditampilkan.", "error");
    return;
  }

  const name = visitorName.value.trim();
  const message = visitorMessage.value.trim();

  if (!name || !message) {
    showStatus("Nama dan pesan wajib diisi.", "error");
    return;
  }

  try {
    showStatus("Mengupload foto ke penyimpanan online...", "info");

    const uploadResult = await uploadSelfie(capturedImage);

    showStatus("Menyimpan data pengunjung ke database...", "info");

    await saveVisitorOnline({
      name,
      message,
      imageUrl: uploadResult.imageUrl,
      imagePath: uploadResult.imagePath,
    });

    visitorForm.reset();
    capturedImage = null;
    canvas.classList.remove("active");

    if (cameraStream) {
      video.classList.add("active");
      captureBtn.disabled = false;
    } else {
      emptyCamera.style.display = "grid";
    }

    retakeBtn.disabled = true;

    await loadVisitors();

    showStatus("Berhasil! Foto sudah tersimpan online dan tampil di galeri.", "success");

    document.getElementById("gallery").scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  } catch (error) {
    console.error(error);
    showStatus(`Gagal upload online: ${error.message}`, "error");
  }
});

if (clearGalleryBtn) {
  clearGalleryBtn.addEventListener("click", () => {
    alert(
      "Pada versi online, penghapusan galeri sebaiknya lewat Supabase Dashboard atau halaman admin khusus agar aman."
    );
  });
}

closePopupBtn.addEventListener("click", closeWelcomePopup);
popupLaterBtn.addEventListener("click", closeWelcomePopup);
popupOverlay.addEventListener("click", closeWelcomePopup);

popupStartBtn.addEventListener("click", async () => {
  closeWelcomePopup();

  document.getElementById("selfie").scrollIntoView({
    behavior: "smooth",
    block: "start",
  });

  await startCamera();
});


if (floatingCloseBtn) {
  floatingCloseBtn.addEventListener("click", () => {
    floatingGalleryWidget.classList.add("hide");
  });
}

startCameraBtn.addEventListener("click", startCamera);
captureBtn.addEventListener("click", capturePhoto);
retakeBtn.addEventListener("click", retakePhoto);

window.addEventListener("beforeunload", stopCamera);

window.addEventListener("load", async () => {
  initSupabase();
  openWelcomePopup();
  await loadVisitors();
});
