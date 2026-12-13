import { db, auth } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  doc,
  setDoc,
  deleteDoc,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const DEFAULT_PROFILE = {
  name: "Thaissap_Nails",
  location: "Morada da Serra, Ibirité - MG",
  bio: "Especialista em alongamento, blindagem e esmaltação em gel. Cuidado, acabamento natural e pontualidade em cada atendimento.",
  address: "Morada da Serra, Ibirité - MG",
  whatsappNumber: "5531997227572",
  instagramUrl: "https://instagram.com/thaissap_nails",
  avatar: "https://placehold.co/130x130/2c1820/ffffff?text=TN",
  workHours: {
    start: "09:00",
    end: "18:00",
    stepMinutes: 30
  },
  depositPercent: 30
};

const DEFAULT_SERVICES = [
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

let servicesCache = [];
let bookedByDateCache = {};

const els = {
  loginScreen: document.getElementById("login-screen"),
  loginForm: document.getElementById("login-form"),
  loginEmail: document.getElementById("login-email"),
  loginPassword: document.getElementById("login-password"),
  adminContent: document.getElementById("admin-content"),
  btnLogout: document.getElementById("btn-logout"),
  btnSeedDefaults: document.getElementById("btn-seed-defaults"),
  servicesCount: document.getElementById("services-count"),
  serviceForm: document.getElementById("service-form"),
  serviceFormTitle: document.getElementById("service-form-title"),
  serviceEditId: document.getElementById("service-edit-id"),
  srvTitle: document.getElementById("srv-title"),
  srvPrice: document.getElementById("srv-price"),
  srvDuration: document.getElementById("srv-duration"),
  srvIsFrom: document.getElementById("srv-is-from"),
  srvPhoto: document.getElementById("srv-photo"),
  srvDescription: document.getElementById("srv-description"),
  srvRules: document.getElementById("srv-rules"),
  btnSaveService: document.getElementById("btn-save-service"),
  btnCancelEdit: document.getElementById("btn-cancel-edit"),
  servicesList: document.getElementById("services-list"),
  blockForm: document.getElementById("block-form"),
  blkDate: document.getElementById("blk-date"),
  blkStart: document.getElementById("blk-start"),
  blkEnd: document.getElementById("blk-end"),
  blkReason: document.getElementById("blk-reason"),
  filterBlockDate: document.getElementById("filter-block-date"),
  btnClearFilter: document.getElementById("btn-clear-filter"),
  blocksList: document.getElementById("blocks-list")
};

function formatCurrency(value) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDateBR(isoDate) {
  const parts = String(isoDate || "").split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function createServiceId(title) {
  const base = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `${base || "servico"}-${Date.now().toString().slice(-4)}`;
}

async function fetchAllAdminData() {
  const servicesSnap = await getDocs(collection(db, "servicos"));
  servicesCache = servicesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  const blocksSnap = await getDocs(collection(db, "bloqueios"));
  const mapByDate = {};
  blocksSnap.forEach((d) => {
    const data = d.data();
    mapByDate[d.id] = Array.isArray(data.items) ? data.items : [];
  });
  bookedByDateCache = mapByDate;

  renderServicesList();
  renderBlocksList();
}

function renderServicesList() {
  els.servicesCount.textContent = String(servicesCache.length);
  els.servicesList.innerHTML = "";

  if (servicesCache.length === 0) {
    els.servicesList.innerHTML = '<p class="empty-msg">Nenhum serviço cadastrado no Firestore ainda.</p>';
    return;
  }

  servicesCache.forEach((srv) => {
    const row = document.createElement("div");
    row.className = "list-item";

    const priceLabel = srv.isFrom
      ? `A partir de ${formatCurrency(srv.price)}`
      : formatCurrency(srv.price);

    const thumbSrc =
      srv.photos && srv.photos.length > 0
        ? srv.photos[0]
        : "https://placehold.co/100x100/2c1820/ffffff?text=Nail";

    row.innerHTML = `
      <img src="${thumbSrc}" alt="${srv.title}" class="item-thumb" />
      <div class="item-info">
        <div class="item-title">${srv.title}</div>
        <div class="item-sub">${priceLabel} · ${srv.durationMinutes} min</div>
      </div>
      <div class="item-actions">
        <button type="button" class="btn btn-outline btn-sm btn-edit" data-id="${srv.id}">Editar</button>
        <button type="button" class="btn btn-danger-outline btn-sm btn-delete" data-id="${srv.id}">Excluir</button>
      </div>
    `;

    row.querySelector(".btn-edit").addEventListener("click", () => startEditService(srv.id));
    row.querySelector(".btn-delete").addEventListener("click", () => deleteService(srv.id));

    els.servicesList.appendChild(row);
  });
}

function resetServiceForm() {
  els.serviceForm.reset();
  els.serviceEditId.value = "";
  els.serviceFormTitle.textContent = "Novo serviço";
  els.btnSaveService.textContent = "Salvar serviço";
  els.btnCancelEdit.classList.add("hidden");
}

function startEditService(id) {
  const srv = servicesCache.find((item) => item.id === id);
  if (!srv) return;

  els.serviceEditId.value = srv.id;
  els.srvTitle.value = srv.title;
  els.srvPrice.value = srv.price;
  els.srvDuration.value = srv.durationMinutes;
  els.srvIsFrom.checked = Boolean(srv.isFrom);
  els.srvPhoto.value = (srv.photos && srv.photos[0]) || "";
  els.srvDescription.value = srv.description || "";
  els.srvRules.value = srv.rules || "";

  els.serviceFormTitle.textContent = "Editar serviço";
  els.btnSaveService.textContent = "Atualizar serviço";
  els.btnCancelEdit.classList.remove("hidden");
  els.srvTitle.focus();
}

async function deleteService(id) {
  const srv = servicesCache.find((item) => item.id === id);
  if (!srv) return;
  if (!confirm(`Deseja realmente excluir o serviço "${srv.title}"?`)) return;

  await deleteDoc(doc(db, "servicos", id));
  await fetchAllAdminData();

  if (els.serviceEditId.value === id) {
    resetServiceForm();
  }
}

els.serviceForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = els.srvTitle.value.trim();
  const price = parseFloat(els.srvPrice.value);
  const durationMinutes = parseInt(els.srvDuration.value, 10);
  const isFrom = els.srvIsFrom.checked;
  const photo = els.srvPhoto.value.trim();
  const description = els.srvDescription.value.trim();
  const rules = els.srvRules.value.trim();
  const editId = els.serviceEditId.value;

  if (!title || Number.isNaN(price) || price < 0 || Number.isNaN(durationMinutes) || durationMinutes < 15) {
    alert("Preencha o título, um preço válido e duração mínima de 15 minutos.");
    return;
  }

  try {
    if (editId) {
      const existing = servicesCache.find((item) => item.id === editId);
      const currentPhotos = (existing && existing.photos) || [];
      const updatedPhotos = [photo, ...currentPhotos.slice(1)].filter(Boolean);

      await setDoc(doc(db, "servicos", editId), {
        title,
        price,
        durationMinutes,
        isFrom,
        photos: updatedPhotos.length > 0 ? updatedPhotos : [photo],
        description,
        rules,
        addons: (existing && existing.addons) || []
      });
    } else {
      const newId = createServiceId(title);
      await setDoc(doc(db, "servicos", newId), {
        title,
        price,
        durationMinutes,
        isFrom,
        photos: [photo],
        description,
        rules,
        addons: []
      });
    }

    await fetchAllAdminData();
    resetServiceForm();
  } catch (error) {
    console.error("Erro ao salvar serviço no Firestore:", error);
    alert("Erro ao salvar serviço.");
  }
});

els.btnCancelEdit.addEventListener("click", resetServiceForm);

function renderBlocksList() {
  els.blocksList.innerHTML = "";
  const filterDate = els.filterBlockDate.value;

  const entries = [];
  Object.entries(bookedByDateCache).forEach(([dateStr, items]) => {
    if (filterDate && dateStr !== filterDate) return;
    (items || []).forEach((block) => {
      entries.push({ dateStr, ...block });
    });
  });

  entries.sort((a, b) => {
    if (a.dateStr !== b.dateStr) return a.dateStr.localeCompare(b.dateStr);
    return a.start.localeCompare(b.start);
  });

  if (entries.length === 0) {
    els.blocksList.innerHTML = '<p class="empty-msg">Nenhum horário bloqueado para o filtro selecionado.</p>';
    return;
  }

  entries.forEach((item) => {
    const row = document.createElement("div");
    row.className = "list-item";
    const reasonText = item.reason ? ` — ${item.reason}` : "";

    row.innerHTML = `
      <div class="item-info">
        <div class="item-title">${formatDateBR(item.dateStr)} · ${item.start} às ${item.end}</div>
        <div class="item-sub">Horário ocupado${reasonText}</div>
      </div>
      <div class="item-actions">
        <button type="button" class="btn btn-danger-outline btn-sm">Liberar</button>
      </div>
    `;

    row.querySelector("button").addEventListener("click", async () => {
      const dayBlocks = bookedByDateCache[item.dateStr] || [];
      const remaining = dayBlocks.filter((b) => b.id !== item.id);

      if (remaining.length > 0) {
        await setDoc(doc(db, "bloqueios", item.dateStr), { items: remaining });
      } else {
        await deleteDoc(doc(db, "bloqueios", item.dateStr));
      }

      await fetchAllAdminData();
    });

    els.blocksList.appendChild(row);
  });
}

els.blockForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const dateStr = els.blkDate.value;
  const start = els.blkStart.value;
  const end = els.blkEnd.value;
  const reason = els.blkReason.value.trim();

  if (!dateStr || !start || !end) return;

  if (end <= start) {
    alert("O horário de fim deve ser posterior ao horário de início.");
    return;
  }

  try {
    const currentItems = Array.isArray(bookedByDateCache[dateStr]) ? [...bookedByDateCache[dateStr]] : [];
    currentItems.push({
      id: `blk-${Date.now()}`,
      start,
      end,
      reason
    });

    await setDoc(doc(db, "bloqueios", dateStr), { items: currentItems });
    await fetchAllAdminData();
    els.blkReason.value = "";
  } catch (error) {
    console.error("Erro ao salvar bloqueio no Firestore:", error);
    alert("Erro ao salvar bloqueio.");
  }
});

els.filterBlockDate.addEventListener("change", renderBlocksList);

els.btnClearFilter.addEventListener("click", () => {
  els.filterBlockDate.value = "";
  renderBlocksList();
});

// Popula perfil e serviços iniciais no Firestore caso o banco ainda esteja vazio
els.btnSeedDefaults.addEventListener("click", async () => {
  if (!confirm("Enviar perfil e serviços iniciais para o Firestore?")) return;

  try {
    await setDoc(doc(db, "estudio", "perfil"), DEFAULT_PROFILE, { merge: true });
    for (const srv of DEFAULT_SERVICES) {
      const { id, ...data } = srv;
      await setDoc(doc(db, "servicos", id), data, { merge: true });
    }
    await fetchAllAdminData();
    alert("Dados iniciais enviados ao Firestore.");
  } catch (error) {
    console.error("Erro ao popular dados iniciais:", error);
    alert("Erro ao enviar dados iniciais.");
  }
});

// Login e controle de sessão
els.loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await signInWithEmailAndPassword(auth, els.loginEmail.value.trim(), els.loginPassword.value);
  } catch (error) {
    console.error("Falha no login:", error);
    alert("E-mail ou senha inválidos.");
  }
});

els.btnLogout.addEventListener("click", async () => {
  await signOut(auth);
});

const todayISO = new Date().toISOString().split("T")[0];
els.blkDate.min = todayISO;
els.blkDate.value = todayISO;

onAuthStateChanged(auth, async (user) => {
  if (user) {
    els.loginScreen.classList.add("hidden");
    els.adminContent.classList.remove("hidden");
    await fetchAllAdminData();
  } else {
    els.adminContent.classList.add("hidden");
    els.loginScreen.classList.remove("hidden");
  }
});
