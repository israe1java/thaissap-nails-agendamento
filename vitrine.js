import { db } from "./firebase-config.js";
import {
  doc,
  getDoc,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// Dados padrão usados como fallback se o Firestore ainda não tiver documentos populados
const STUDIO_PROFILE = {
  name: "Thaissap_Nails",
  location: "Morada da Serra, Ibirité - MG",
  bio: "Especialista em alongamento, blindagem e esmaltação em gel. Cuidado, acabamento natural e pontualidade em cada atendimento.",
  address: "Morada da Serra, Ibirité - MG",
  whatsappNumber: "5531996905759",
  instagramUrl: "https://instagram.com/thaissap_nails",
  avatar: "https://placehold.co/130x130/2c1820/ffffff?text=TN",
  workHours: {
    start: "09:00",
    end: "18:00",
    stepMinutes: 30
  },
  depositPercent: 30,
  bookedByDate: {}
};

let SERVICES = [
  {
    id: "alongamento-fibra",
    title: "Alongamento em fibra de vidro",
    price: 140,
    isFrom: true,
    durationMinutes: 150,
    description: "Alongamento estruturado com aspecto natural, resistência e curvatura equilibrada.",
    rules: "Compareça com as unhas sem esmalte antigo ou informe a necessidade de remoção prévia. Tolerância de atraso de 15 minutos.",
    photos: [
      "https://placehold.co/600x400/3b1d2a/ffffff?text=Fibra+1",
      "https://placehold.co/600x400/5a2b40/ffffff?text=Fibra+2"
    ],
    addons: [
      { id: "remocao", name: "Remoção de alongamento anterior", price: 25, durationMinutes: 30 },
      { id: "decoracao", name: "Decoração / Nail art simples", price: 20, durationMinutes: 20 }
    ]
  },
  {
    id: "manutencao-gel",
    title: "Manutenção de alongamento",
    price: 105,
    isFrom: false,
    durationMinutes: 120,
    description: "Nivelamento do crescimento, troca de gel e acabamento completo das unhas.",
    rules: "Manutenção indicada até 21 dias. Atrasos acima de 15 minutos podem exigir remarcação.",
    photos: [
      "https://placehold.co/600x400/422130/ffffff?text=Manutencao+1",
      "https://placehold.co/600x400/69354c/ffffff?text=Manutencao+2"
    ],
    addons: [
      { id: "unha-quebrada", name: "Reposição de unha quebrada", price: 12, durationMinutes: 15 },
      { id: "decoracao", name: "Decoração / Nail art simples", price: 20, durationMinutes: 20 }
    ]
  },
  {
    id: "blindagem-diamante",
    title: "Blindagem com esmaltação em gel",
    price: 85,
    isFrom: false,
    durationMinutes: 90,
    description: "Camada protetora para unhas naturais com brilho intenso e maior durabilidade da cor.",
    rules: "Unhas naturais limpas e sem resíduos de óleo no dia do atendimento.",
    photos: [
      "https://placehold.co/600x400/4e2638/ffffff?text=Blindagem+1"
    ],
    addons: [
      { id: "francesinha", name: "Francesinha ou detalhe delicado", price: 15, durationMinutes: 15 }
    ]
  },
  {
    id: "esmaltacao-gel",
    title: "Esmaltação em gel tradicional",
    price: 65,
    isFrom: false,
    durationMinutes: 60,
    description: "Cutilagem cuidadosa e esmaltação em gel com secagem imediata em cabine.",
    rules: "Chegue com até 15 minutos de tolerância. Caso precise cancelar, avise com antecedência.",
    photos: [
      "https://placehold.co/600x400/592c40/ffffff?text=Esmaltacao+Gel"
    ],
    addons: []
  }
];

let selectedService = null;
let selectedAddonIds = new Set();

const els = {
  avatar: document.getElementById("nail-avatar"),
  name: document.getElementById("nail-name"),
  location: document.getElementById("nail-location"),
  bio: document.getElementById("nail-bio"),
  address: document.getElementById("nail-address"),
  whatsapp: document.getElementById("link-whatsapp"),
  instagram: document.getElementById("link-instagram"),
  servicesGrid: document.getElementById("services-grid"),
  modal: document.getElementById("service-modal"),
  backdrop: document.getElementById("modal-backdrop"),
  closeBtn: document.getElementById("modal-close"),
  stepDetails: document.getElementById("modal-step-details"),
  stepBooking: document.getElementById("modal-step-booking"),
  mainPhoto: document.getElementById("modal-main-photo"),
  thumbnails: document.getElementById("modal-thumbnails"),
  modalTitle: document.getElementById("modal-title"),
  modalPrice: document.getElementById("modal-price"),
  modalDuration: document.getElementById("modal-duration"),
  modalDescription: document.getElementById("modal-description"),
  modalRules: document.getElementById("modal-rules"),
  addonsSection: document.getElementById("addons-section"),
  addonsList: document.getElementById("addons-list"),
  summaryPrice: document.getElementById("summary-price"),
  summaryDuration: document.getElementById("summary-duration"),
  btnNextStep: document.getElementById("btn-next-step"),
  btnBackStep: document.getElementById("btn-back-step"),
  bookingForm: document.getElementById("booking-form"),
  bookingDate: document.getElementById("booking-date"),
  bookingSlot: document.getElementById("booking-slot"),
  slotsContainer: document.getElementById("slots-container"),
  clientName: document.getElementById("client-name"),
  clientWhatsapp: document.getElementById("client-whatsapp"),
  depositBox: document.getElementById("deposit-box")
};

function formatCurrency(value) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h${String(m).padStart(2, "0")}`;
}

function formatDateBR(isoDate) {
  const parts = String(isoDate || "").split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function timeToMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// Busca perfil, serviços e bloqueios no Cloud Firestore
async function loadDataFromFirestore() {
  try {
    const profileSnap = await getDoc(doc(db, "estudio", "perfil"));
    if (profileSnap.exists()) {
      Object.assign(STUDIO_PROFILE, profileSnap.data());
    }

    const servicesSnap = await getDocs(collection(db, "servicos"));
    if (!servicesSnap.empty) {
      SERVICES = servicesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }

    const blocksSnap = await getDocs(collection(db, "bloqueios"));
    const mapByDate = {};
    blocksSnap.forEach((d) => {
      const data = d.data();
      mapByDate[d.id] = Array.isArray(data.items) ? data.items : [];
    });
    STUDIO_PROFILE.bookedByDate = mapByDate;
  } catch (error) {
    console.error("Erro ao carregar dados do Firestore:", error);
  }
}

function renderProfile() {
  els.avatar.src = STUDIO_PROFILE.avatar;
  els.name.textContent = STUDIO_PROFILE.name;
  els.location.textContent = STUDIO_PROFILE.location;
  els.bio.textContent = STUDIO_PROFILE.bio;
  els.address.textContent = STUDIO_PROFILE.address;
  els.instagram.href = STUDIO_PROFILE.instagramUrl;

  const defaultMsg = encodeURIComponent(
    `Olá ${STUDIO_PROFILE.name}, gostaria de tirar uma dúvida sobre atendimento.`
  );
  els.whatsapp.href = `https://wa.me/${STUDIO_PROFILE.whatsappNumber}?text=${defaultMsg}`;
}

function renderServices() {
  els.servicesGrid.innerHTML = "";

  if (!SERVICES || SERVICES.length === 0) {
    els.servicesGrid.innerHTML = "<p>Nenhum serviço disponível no momento.</p>";
    return;
  }

  SERVICES.forEach((service) => {
    const card = document.createElement("article");
    card.className = "service-card";

    const priceLabel = service.isFrom
      ? `A partir de ${formatCurrency(service.price)}`
      : formatCurrency(service.price);

    const coverPhoto =
      service.photos && service.photos.length > 0
        ? service.photos[0]
        : "https://placehold.co/600x400/3b1d2a/ffffff?text=Thaissap+Nails";

    card.innerHTML = `
      <img src="${coverPhoto}" alt="${service.title}" />
      <div class="service-card-body">
        <h3>${service.title}</h3>
        <div class="service-meta">
          <span class="service-price">${priceLabel}</span>
          <span>Duração aprox.: ${formatDuration(service.durationMinutes)}</span>
        </div>
        <button type="button" class="btn btn-primary" data-service-id="${service.id}">
          Ver serviço
        </button>
      </div>
    `;

    card.querySelector("button").addEventListener("click", () => openServiceModal(service.id));
    els.servicesGrid.appendChild(card);
  });
}

function getTotals() {
  if (!selectedService) return { price: 0, duration: 0 };

  let price = Number(selectedService.price);
  let duration = Number(selectedService.durationMinutes);

  (selectedService.addons || []).forEach((addon) => {
    if (selectedAddonIds.has(addon.id)) {
      price += Number(addon.price);
      duration += Number(addon.durationMinutes);
    }
  });

  return { price, duration };
}

function updateModalSummary() {
  const { price, duration } = getTotals();
  els.summaryPrice.textContent = formatCurrency(price);
  els.summaryDuration.textContent = `(${formatDuration(duration)})`;
}

function openServiceModal(serviceId) {
  selectedService = SERVICES.find((s) => s.id === serviceId);
  if (!selectedService) return;

  selectedAddonIds.clear();
  els.stepDetails.classList.remove("hidden");
  els.stepBooking.classList.add("hidden");

  const photos =
    selectedService.photos && selectedService.photos.length > 0
      ? selectedService.photos
      : ["https://placehold.co/600x400/3b1d2a/ffffff?text=Thaissap+Nails"];

  els.mainPhoto.src = photos[0];
  els.thumbnails.innerHTML = "";

  photos.forEach((photoUrl, index) => {
    const thumb = document.createElement("img");
    thumb.src = photoUrl;
    thumb.alt = `${selectedService.title} - foto ${index + 1}`;
    thumb.className = `thumb-img ${index === 0 ? "active" : ""}`;
    thumb.addEventListener("click", () => {
      els.mainPhoto.src = photoUrl;
      els.thumbnails.querySelectorAll("img").forEach((img) => img.classList.remove("active"));
      thumb.classList.add("active");
    });
    els.thumbnails.appendChild(thumb);
  });

  els.modalTitle.textContent = selectedService.title;
  els.modalPrice.textContent = selectedService.isFrom
    ? `A partir de ${formatCurrency(selectedService.price)}`
    : formatCurrency(selectedService.price);
  els.modalDuration.textContent = `Duração: ${formatDuration(selectedService.durationMinutes)}`;
  els.modalDescription.textContent = selectedService.description || "";
  els.modalRules.textContent = selectedService.rules || "";

  if (selectedService.addons && selectedService.addons.length > 0) {
    els.addonsSection.classList.remove("hidden");
    els.addonsList.innerHTML = "";

    selectedService.addons.forEach((addon) => {
      const label = document.createElement("label");
      label.className = "addon-option";
      label.innerHTML = `
        <span class="addon-left">
          <input type="checkbox" value="${addon.id}" />
          <span>${addon.name}</span>
        </span>
        <span class="addon-meta">+ ${formatCurrency(addon.price)} · +${addon.durationMinutes}min</span>
      `;

      const checkbox = label.querySelector("input");
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
          selectedAddonIds.add(addon.id);
        } else {
          selectedAddonIds.delete(addon.id);
        }
        updateModalSummary();
      });

      els.addonsList.appendChild(label);
    });
  } else {
    els.addonsSection.classList.add("hidden");
    els.addonsList.innerHTML = "";
  }

  updateModalSummary();
  els.modal.classList.remove("hidden");
  els.modal.setAttribute("aria-hidden", "false");
}

function closeServiceModal() {
  els.modal.classList.add("hidden");
  els.modal.setAttribute("aria-hidden", "true");
  selectedService = null;
}

function renderAvailableSlots(dateStr) {
  els.bookingSlot.value = "";
  els.slotsContainer.innerHTML = "";

  if (!dateStr || !selectedService) return;

  const { duration } = getTotals();
  const startDay = timeToMinutes(STUDIO_PROFILE.workHours.start);
  const endDay = timeToMinutes(STUDIO_PROFILE.workHours.end);
  const step = STUDIO_PROFILE.workHours.stepMinutes;

  const occupied = (STUDIO_PROFILE.bookedByDate[dateStr] || []).map((item) => ({
    start: timeToMinutes(item.start),
    end: timeToMinutes(item.end)
  }));

  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const currentMinutesNow = dateStr === todayStr ? now.getHours() * 60 + now.getMinutes() : null;

  const slots = [];
  for (let current = startDay; current + duration <= endDay; current += step) {
    if (currentMinutesNow !== null && current <= currentMinutesNow) {
      continue;
    }

    const proposedEnd = current + duration;
    const overlaps = occupied.some((b) => current < b.end && proposedEnd > b.start);

    if (!overlaps) {
      slots.push(minutesToTime(current));
    }
  }

  if (slots.length === 0) {
    els.slotsContainer.innerHTML =
      '<p class="muted-note">Sem horários disponíveis nessa data para a duração selecionada.</p>';
    return;
  }

  slots.forEach((slot) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slot-btn";
    btn.textContent = slot;

    btn.addEventListener("click", () => {
      els.slotsContainer.querySelectorAll(".slot-btn").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      els.bookingSlot.value = slot;
    });

    els.slotsContainer.appendChild(btn);
  });
}

els.btnNextStep.addEventListener("click", () => {
  const { price, duration } = getTotals();
  const depositValue = price * (STUDIO_PROFILE.depositPercent / 100);

  els.stepDetails.classList.add("hidden");
  els.stepBooking.classList.remove("hidden");

  const todayStr = new Date().toISOString().split("T")[0];
  els.bookingDate.min = todayStr;
  els.bookingDate.value = todayStr;

  els.depositBox.innerHTML = `
    <strong>Resumo da reserva:</strong> ${selectedService.title} (${formatDuration(duration)}) — Total estimado: <strong>${formatCurrency(price)}</strong>.
    Sinal de reserva (${STUDIO_PROFILE.depositPercent}%): <strong>${formatCurrency(depositValue)}</strong>.
  `;

  renderAvailableSlots(todayStr);
});

els.btnBackStep.addEventListener("click", () => {
  els.stepBooking.classList.add("hidden");
  els.stepDetails.classList.remove("hidden");
});

els.bookingDate.addEventListener("change", (e) => {
  renderAvailableSlots(e.target.value);
});

els.bookingForm.addEventListener("submit", (e) => {
  e.preventDefault();

  if (!els.bookingSlot.value) {
    alert("Selecione um horário livre antes de continuar.");
    return;
  }

  const chosenAddons = (selectedService.addons || [])
    .filter((a) => selectedAddonIds.has(a.id))
    .map((a) => a.name);

  const { price, duration } = getTotals();
  const addonsText = chosenAddons.length > 0 ? chosenAddons.join(", ") : "Nenhum";

  const message = [
    `Olá *${STUDIO_PROFILE.name}*, gostaria de agendar um horário:`,
    `• *Cliente:* ${els.clientName.value.trim()}`,
    `• *WhatsApp:* ${els.clientWhatsapp.value.trim()}`,
    `• *Serviço:* ${selectedService.title}`,
    `• *Adicionais:* ${addonsText}`,
    `• *Data:* ${formatDateBR(els.bookingDate.value)}`,
    `• *Horário:* ${els.bookingSlot.value}`,
    `• *Duração estimada:* ${formatDuration(duration)}`,
    `• *Total estimado:* ${formatCurrency(price)}`
  ].join("\n");

  const waUrl = `https://wa.me/${STUDIO_PROFILE.whatsappNumber}?text=${encodeURIComponent(message)}`;
  window.open(waUrl, "_blank", "noopener,noreferrer");
});

els.closeBtn.addEventListener("click", closeServiceModal);
els.backdrop.addEventListener("click", closeServiceModal);

// Inicialização assíncrona com Firestore
await loadDataFromFirestore();
renderProfile();
renderServices();
