// Chave compartilhada entre o painel administrativo e a vitrine
const STORAGE_KEY = "thaissap_nails_data_v1";

// Dados padrão da Thaissap_Nails caso o localStorage ainda esteja vazio
const DEFAULT_DATA = {
  profile: {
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
  },
  services: [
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
  ],
  // Estrutura por data ISO ("YYYY-MM-DD"): [{ id, start, end, reason }]
  bookedByDate: {}
};

// Carrega dados do localStorage ou inicializa com os dados padrão
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DATA));
      return JSON.parse(JSON.stringify(DEFAULT_DATA));
    }

    const parsed = JSON.parse(raw);
    return {
      profile: { ...DEFAULT_DATA.profile, ...(parsed.profile || {}) },
      services: Array.isArray(parsed.services)
        ? parsed.services
        : JSON.parse(JSON.stringify(DEFAULT_DATA.services)),
      bookedByDate:
        parsed.bookedByDate && typeof parsed.bookedByDate === "object"
          ? parsed.bookedByDate
          : {}
    };
  } catch (error) {
    console.error("Erro ao ler estado do painel admin:", error);
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }
}

let state = loadState();

// Persiste o estado atual no localStorage
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error("Erro ao salvar no localStorage:", error);
    alert("Não foi possível salvar os dados no navegador.");
    return false;
  }
}

// Formata valores numéricos em Real (BRL)
function formatCurrency(value) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Converte data ISO ("YYYY-MM-DD") para formato brasileiro ("DD/MM/YYYY")
function formatDateBR(isoDate) {
  const parts = String(isoDate || "").split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

// Gera identificador único amigável para novos serviços
function createServiceId(title) {
  const base = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `${base || "servico"}-${Date.now().toString().slice(-4)}`;
}

// Referências dos elementos do DOM no adm.html
const els = {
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
  blocksList: document.getElementById("blocks-list"),
  btnResetData: document.getElementById("btn-reset-data")
};

// Renderiza a lista de serviços cadastrados
function renderServicesList() {
  els.servicesCount.textContent = String(state.services.length);
  els.servicesList.innerHTML = "";

  if (state.services.length === 0) {
    els.servicesList.innerHTML = '<p class="empty-msg">Nenhum serviço cadastrado ainda.</p>';
    return;
  }

  state.services.forEach((srv) => {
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

// Limpa formulário e volta ao modo de criação de serviço
function resetServiceForm() {
  els.serviceForm.reset();
  els.serviceEditId.value = "";
  els.serviceFormTitle.textContent = "Novo serviço";
  els.btnSaveService.textContent = "Salvar serviço";
  els.btnCancelEdit.classList.add("hidden");
}

// Preenche formulário com dados de um serviço existente para edição
function startEditService(id) {
  const srv = state.services.find((item) => item.id === id);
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

// Remove serviço da lista e salva alteração
function deleteService(id) {
  const srv = state.services.find((item) => item.id === id);
  if (!srv) return;
  if (!confirm(`Deseja realmente excluir o serviço "${srv.title}"?`)) return;

  state.services = state.services.filter((item) => item.id !== id);
  saveState();
  renderServicesList();

  if (els.serviceEditId.value === id) {
    resetServiceForm();
  }
}

// Salva novo serviço ou atualiza serviço em edição
els.serviceForm.addEventListener("submit", (e) => {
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

  if (editId) {
    const idx = state.services.findIndex((item) => item.id === editId);
    if (idx !== -1) {
      const currentPhotos = state.services[idx].photos || [];
      const updatedPhotos = [photo, ...currentPhotos.slice(1)].filter(Boolean);

      state.services[idx] = {
        ...state.services[idx],
        title,
        price,
        durationMinutes,
        isFrom,
        photos: updatedPhotos.length > 0 ? updatedPhotos : [photo],
        description,
        rules
      };
    }
  } else {
    state.services.push({
      id: createServiceId(title),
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

  if (saveState()) {
    renderServicesList();
    resetServiceForm();
  }
});

els.btnCancelEdit.addEventListener("click", resetServiceForm);

// Renderiza a lista de horários ocupados / bloqueios
function renderBlocksList() {
  els.blocksList.innerHTML = "";
  const filterDate = els.filterBlockDate.value;

  const entries = [];
  Object.entries(state.bookedByDate).forEach(([dateStr, items]) => {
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
        <button type="button" class="btn btn-danger-outline btn-sm" data-date="${item.dateStr}" data-id="${item.id}">
          Liberar
        </button>
      </div>
    `;

    row.querySelector("button").addEventListener("click", () => {
      const dayBlocks = state.bookedByDate[item.dateStr] || [];
      const remaining = dayBlocks.filter((b) => b.id !== item.id);

      if (remaining.length > 0) {
        state.bookedByDate[item.dateStr] = remaining;
      } else {
        delete state.bookedByDate[item.dateStr];
      }

      saveState();
      renderBlocksList();
    });

    els.blocksList.appendChild(row);
  });
}

// Adiciona nova faixa de horário bloqueada/ocupada
els.blockForm.addEventListener("submit", (e) => {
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

  if (!Array.isArray(state.bookedByDate[dateStr])) {
    state.bookedByDate[dateStr] = [];
  }

  state.bookedByDate[dateStr].push({
    id: `blk-${Date.now()}`,
    start,
    end,
    reason
  });

  if (saveState()) {
    renderBlocksList();
    els.blkReason.value = "";
  }
});

// Filtro de bloqueios por data
els.filterBlockDate.addEventListener("change", renderBlocksList);

els.btnClearFilter.addEventListener("click", () => {
  els.filterBlockDate.value = "";
  renderBlocksList();
});

// Restaura dados iniciais padrão
els.btnResetData.addEventListener("click", () => {
  if (!confirm("Restaurar os serviços e horários bloqueados para o padrão inicial?")) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DATA));
  state = loadState();
  resetServiceForm();
  renderServicesList();
  renderBlocksList();
});

// Inicialização do painel administrativo
const todayISO = new Date().toISOString().split("T")[0];
els.blkDate.min = todayISO;
els.blkDate.value = todayISO;

renderServicesList();
renderBlocksList();
