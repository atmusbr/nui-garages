/**
 * Mock de ambiente NUI (FiveM) para rodar a garagem no navegador durante o dev.
 *
 * Fora do jogo não existe `GetParentResourceName`, o `fetch` para
 * `https://<resource>/<callback>` não resolve, e o client nunca dispara os
 * `SendNUIMessage`. Este módulo simula tudo isso. Todo o corpo fica atrás de
 * `import.meta.env.DEV && isBrowser()`, então em produção (`vite build`) vira
 * código morto e some do bundle, e dentro do CEF do FiveM não ativa.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {

  const notifyResult = (success, message, result = success) => {
    if (message) {
      window.postMessage({
        Action: "Notify",
        Payload: { Title: success ? "Sucesso" : "Atenção", Message: message, Type: success ? "verde" : "amarelo" },
      }, "*");
    }

    return result;
  };

  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";

  // Grupos vRP disponíveis (mock) — usados pela aba "Grupos" do painel admin.
  const groups = {
    Admin: { Name: "Administração" },
    Police: { Name: "Polícia" },
    Paramedic: { Name: "Paramédicos" },
    Mechanic: { Name: "Mecânicos" },
    Taxi: { Name: "Táxi" },
  };

  // 1) Stub do resource name (usado por fetchNui/registerTheme).
  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => "garages";
  }

  // 2) Intercepta as chamadas NUI (https://<resource>/<callback>).
  const realFetch = window.fetch.bind(window);
  let themeCache = null;

  const getTheme = async () => {
    if (themeCache) return themeCache;
    try {
      const res = await realFetch(THEME_URL);
      themeCache = await res.json();
    } catch (err) {
      console.warn("[mock] falha ao buscar theme.json, usando defaults", err);
      themeCache = {};
    }
    return { ...themeCache, groups };
  };

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const send = (Action, Payload) =>
    window.postMessage({ Action, Payload }, "*");

  // 3) Seed: garagens do painel admin, cobrindo os 3 casos do contrato —
  // comum, frota de trabalho (Category aponta pra Works) e vinculada a imóvel
  // (Origin: "Property").
  let nextGarageId = 5;
  let garages = [
    {
      Id: 1,
      Name: "Garagem Central",
      Category: "",
      Coords: { x: 215.34, y: -810.22, z: 30.75 },
      Marker: null,
      InteractionDistance: 1.25,
      Spawns: [
        { x: 218.1, y: -812.4, z: 30.75, Heading: 70.0 },
        { x: 220.6, y: -814.0, z: 30.75, Heading: 70.0 },
      ],
      Origin: "World",
      PropertyName: null,
      Groups: [],
      Passports: [{ Passport: 1, Name: "João Silva" }],
    },
    {
      Id: 2,
      Name: "Garagem da Polícia",
      Category: "Policia",
      Coords: { x: 441.9, y: -981.6, z: 30.69 },
      Marker: 36,
      InteractionDistance: 1.5,
      Spawns: [
        { x: 445.0, y: -978.0, z: 30.69, Heading: 90.0 },
        { x: 447.5, y: -978.0, z: 30.69, Heading: 90.0 },
        { x: 450.0, y: -978.0, z: 30.69, Heading: 90.0 },
      ],
      Origin: "World",
      PropertyName: null,
      Groups: ["Police"],
      Passports: [],
    },
    {
      Id: 3,
      Name: "Garagem do Hospital",
      Category: "Hospital",
      Coords: { x: 300.1, y: -590.3, z: 43.2 },
      Marker: null,
      InteractionDistance: 1.25,
      Spawns: [{ x: 302.5, y: -592.0, z: 43.2, Heading: 160.0 }],
      Origin: "World",
      PropertyName: null,
      Groups: ["Paramedic"],
      Passports: [],
    },
    {
      Id: 4,
      Name: "Garagem — Rua dos Lírios, 42",
      Category: "",
      Coords: { x: -1120.5, y: -450.2, z: 36.6 },
      Marker: null,
      InteractionDistance: 1.0,
      Spawns: [{ x: -1123.0, y: -448.0, z: 36.6, Heading: 200.0 }],
      Origin: "Property",
      PropertyName: "Rua dos Lírios, 42",
      Groups: [],
      Passports: [{ Passport: 12, Name: "Marina Costa" }],
    },
  ];

  // Seed: categorias de frota de trabalho (garage_works).
  let works = [
    { Name: "Policia", Models: ["police", "police2", "police3"] },
    { Name: "Hospital", Models: ["ambulance"] },
    { Name: "Mecanica", Models: ["towtruck", "towtruck2"] },
  ];

  // Seed: catálogo de veículos (exports.vrp:VehicleList()).
  const vehicleCatalog = [
    { Model: "police", Name: "Police Cruiser", Brand: "Vapid", Class: "Emergência" },
    { Model: "police2", Name: "Police Buffalo", Brand: "Bravado", Class: "Emergência" },
    { Model: "police3", Name: "Police Interceptor", Brand: "Vapid", Class: "Emergência" },
    { Model: "ambulance", Name: "Ambulância", Brand: "Brute", Class: "Emergência" },
    { Model: "towtruck", Name: "Guincho", Brand: "MTL", Class: "Serviço" },
    { Model: "towtruck2", Name: "Guincho Compacto", Brand: "MTL", Class: "Serviço" },
    { Model: "sultanrs", Name: "Sultan RS", Brand: "Karin", Class: "Esportivo" },
    { Model: "kuruma2", Name: "Kuruma (Blindado)", Brand: "Karin", Class: "Esportivo" },
    { Model: "elegy", Name: "Elegy RH8", Brand: "Annis", Class: "Esportivo" },
    { Model: "adder", Name: "Adder", Brand: "Truffade", Class: "Super" },
    { Model: "zentorno", Name: "Zentorno", Brand: "Pegassi", Class: "Super" },
    { Model: "sanchez", Name: "Sanchez", Brand: "Maibatsu", Class: "Off-Road" },
  ];

  const knownUsers = {
    1: "João Silva",
    12: "Marina Costa",
    24: "Arthur Ribeiro",
    42: "Camila Santos",
    77: "Pedro Oliveira",
  };

  // Configurações globais (garages_settings) — porcentagens em inteiro e o intervalo do guardinha
  // em minutos, mesmo shape que SettingsAdminData devolve no server.
  const settings = {
    SellingPercentage: 50,
    ArrestPercentage: 10,
    TaxPercentage: 15,
    TowServiceMinutes: 120,
  };

  const adminPayload = (Form) => ({
    Garages: clone(garages),
    Works: clone(works),
    Settings: clone(settings),
    ...(Form ? { Form: clone(Form) } : {}),
  });

  const callbacks = {
    Theme: () => getTheme(),
    SaveSettings: (body) => {
      const invalidPercentage = (value) =>
        Number.isNaN(Number(value)) || Number(value) < 0 || Number(value) > 100;

      if (invalidPercentage(body.SellingPercentage))
        return notifyResult(false, "Informe uma porcentagem de venda entre 0 e 100.");
      if (invalidPercentage(body.ArrestPercentage))
        return notifyResult(false, "Informe uma porcentagem de apreensão entre 0 e 100.");
      if (invalidPercentage(body.TaxPercentage))
        return notifyResult(false, "Informe uma porcentagem de IPVA entre 0 e 100.");
      if (Number.isNaN(Number(body.TowServiceMinutes)) || Number(body.TowServiceMinutes) < 4)
        return notifyResult(false, "O intervalo do guardinha precisa ser de pelo menos 4 minutos.");

      Object.assign(settings, {
        SellingPercentage: Number(body.SellingPercentage),
        ArrestPercentage: Number(body.ArrestPercentage),
        TaxPercentage: Number(body.TaxPercentage),
        TowServiceMinutes: Number(body.TowServiceMinutes),
      });

      return notifyResult(true, "Configurações salvas.", clone(settings));
    },
    Close: (body) => {
      console.log("[mock] Close", body);
      return {};
    },
    Tax: (body) => {
      console.log("[mock] Tax", body);
      return {};
    },
    Sell: (body) => {
      console.log("[mock] Sell", body);
      return {};
    },
    Transfer: (body) => {
      console.log("[mock] Transfer", body);
      return {};
    },
    Delete: (body) => {
      console.log("[mock] Delete (guardar)", body);
      return {};
    },
    Spawn: (body) => {
      console.log("[mock] Spawn (pegar)", body);
      return {};
    },
    PurchaseSlot: () => {
      console.log("[mock] Compra simulada de uma vaga de garagem.");
      return true;
    },

    // --- Painel admin (AdminPanel/WorksEditor) ---
    AdminClose: (body) => {
      console.log("[mock] AdminClose", body);
      return true;
    },
    SaveGarage: (body) => {
      const current = body.Id
        ? garages.find((garage) => garage.Id === body.Id)
        : null;
      const saved = {
        ...clone(body),
        Id: body.Id || nextGarageId++,
        InteractionDistance: Number(body.InteractionDistance) || 1.25,
        Marker:
          body.Marker === null || body.Marker === undefined || body.Marker === ""
            ? null
            : Number(body.Marker),
        Spawns: (body.Spawns || []).map((spawn) => ({
          x: Number(spawn.x),
          y: Number(spawn.y),
          z: Number(spawn.z),
          Heading: Number(spawn.Heading) || 0,
        })),
        Groups: body.Groups || [],
        Passports: body.Passports || [],
        Origin: current?.Origin || "World",
        PropertyName: current?.PropertyName ?? null,
      };
      const index = garages.findIndex((garage) => garage.Id === saved.Id);
      if (index >= 0) garages.splice(index, 1, saved);
      else garages.push(saved);
      garages.sort((a, b) => a.Id - b.Id);
      return notifyResult(true, index >= 0 ? "Garagem atualizada." : "Garagem criada.", clone(saved));
    },
    DeleteGarage: ({ Id }) => {
      garages = garages.filter((garage) => garage.Id !== Id);
      return true;
    },
    PlayerName: ({ Passport }) => {
      const id = Number(Passport);
      if (!id || id > 99999) return false;
      return { Passport: id, Name: knownUsers[id] || `Usuário ${id}` };
    },
    GoToGarage: ({ Id }) => {
      console.log(`[mock] Teleporte simulado para a garagem #${Id}.`);
      return garages.some((garage) => garage.Id === Id);
    },
    SelectGarageZone: (body) => {
      const form = clone(body);
      const base = form.Coords || { x: 0, y: 0, z: 30 };
      form.Coords = {
        x: base.x + (Math.random() * 10 - 5),
        y: base.y + (Math.random() * 10 - 5),
        z: base.z,
      };
      setTimeout(() => send("AdminClose"), 10);
      setTimeout(() => send("AdminOpen", adminPayload(form)), 80);
      return true;
    },
    // No jogo isto abre uma sessão contínua no mundo (mostra as vagas já
    // existentes, deixa adicionar quantas quiser com E, finaliza com F); o
    // mock só simula o resultado final adicionando uma vaga aleatória antes
    // de reabrir o painel.
    SelectGarageSpawns: (body) => {
      const form = clone(body);
      form.Spawns = form.Spawns || [];
      const base = form.Coords || { x: 0, y: 0, z: 30 };
      form.Spawns.push({
        x: base.x + (Math.random() * 6 - 3),
        y: base.y + (Math.random() * 6 - 3),
        z: base.z,
        Heading: Math.round(Math.random() * 359),
      });
      setTimeout(() => send("AdminClose"), 10);
      setTimeout(() => send("AdminOpen", adminPayload(form)), 80);
      return true;
    },
    SaveWorks: (body) => {
      const name = (body.Name || "").trim();
      if (!name)
        return notifyResult(false, "Informe um nome para a categoria.");

      const models = (body.Models || []).map((model) => String(model).toLowerCase());
      const originalName = body.OriginalName;

      if (
        originalName &&
        originalName !== name &&
        works.some((work) => work.Name === name)
      )
        return notifyResult(false, "Já existe uma categoria com esse nome.");

      if (originalName && originalName !== name) {
        works = works.filter((work) => work.Name !== originalName);
        garages.forEach((garage) => {
          if (garage.Category === originalName) garage.Category = name;
        });
      }

      const index = works.findIndex((work) => work.Name === name);
      if (index >= 0) works.splice(index, 1, { Name: name, Models: models });
      else works.push({ Name: name, Models: models });

      send("WorksUpdated", { Name: name, Models: models });
      return notifyResult(true, "Frota salva no ambiente mock.");
    },
    DeleteWorks: ({ Name }) => {
      if (!works.some((work) => work.Name === Name))
        return notifyResult(false, "Categoria não encontrada.");
      if (garages.some((garage) => garage.Category === Name))
        return notifyResult(false, "Existem garagens usando essa categoria. Reatribua-as antes de excluir.");

      works = works.filter((work) => work.Name !== Name);
      send("WorksUpdated", { Name, Models: null });
      return true;
    },
    VehicleCatalog: () => clone(vehicleCatalog),
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:garages|vrp|nui-fallback)\/(.+)$/.exec(url);
    if (!match) return realFetch(input, init);

    const method = match[1];
    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      /* corpo não-JSON, ignora */
    }
    const handler = callbacks[method];
    const data = handler ? await handler(body) : {};
    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // 3) Favicon + fundo (simula a cena do jogo atrás da NUI transparente).
  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;

    const s = document.body.style;
    s.backgroundImage = `url("${BACKGROUND_URL}")`;
    s.backgroundSize = "cover";
    s.backgroundPosition = "center";
    s.backgroundRepeat = "no-repeat";
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  // 4) Seed: veículos de exemplo enviados como o client mandaria (Open Payload).
  const vehicles = [
    {
      Model: "sultanrs",
      Plate: "ABCD1234",
      Name: "Karin Sultan RS",
      Class: "Esportivos",
      Weight: 12500,
      Tax: 1500,
      TaxTime: null,
      RentalTime: null,
      Engine: 100,
      Body: 100,
      Fuel: 80,
    },
    {
      Model: "sultanrs",
      Plate: "EFGH0001",
      Name: "Karin Sultan RS",
      Class: "Esportivos",
      Weight: 12500,
      Tax: 1500,
      TaxTime: null,
      RentalTime: null,
      Engine: 100,
      Body: 100,
      Fuel: 80,
    },
    {
      Model: "kuruma2",
      Plate: "ABCD5678",
      Name: "Karin Kuruma",
      Class: "Sedans",
      Weight: 8000,
      Tax: 3200,
      TaxTime: "2h 14m",
      RentalTime: "Vencido",
      Outside: true,
      Engine: 64,
      Body: 47,
      Fuel: 32,
    },
    {
      Model: "elegy",
      Plate: false,
      Name: "Annis Elegy RH8",
      Class: "Esportivos",
      Weight: 5400,
      Tax: 850,
      TaxTime: null,
      RentalTime: "1d 6h",
      Engine: 92,
      Body: 88,
      Fuel: 15,
    },
    {
      Model: "blista",
      Plate: "BLST2048",
      Name: "Dinka Blista",
      Class: "Compactos",
      Weight: 3200,
      Tax: 420,
      TaxTime: "12d 4h",
      RentalTime: null,
      Engine: 86,
      Body: 74,
      Fuel: 61,
      Arrest: false,
    },
    {
      Model: "buffalo",
      Plate: "BFLO7712",
      Name: "Bravado Buffalo",
      Class: "Muscle",
      Weight: 4600,
      Tax: 1100,
      TaxTime: "5d 18h",
      RentalTime: null,
      Engine: 98,
      Body: 91,
      Fuel: 73,
      Arrest: false,
    },
    {
      Model: "dominator",
      Plate: "DOMN9031",
      Name: "Vapid Dominator",
      Class: "Muscle",
      Weight: 4800,
      Tax: 1450,
      TaxTime: null,
      RentalTime: null,
      Engine: 68,
      Body: 82,
      Fuel: 44,
      Arrest: false,
    },
    {
      Model: "comet2",
      Plate: "CMET4410",
      Name: "Pfister Comet",
      Class: "Esportivos",
      Weight: 3900,
      Tax: 1800,
      TaxTime: "21d 2h",
      RentalTime: "8d 12h",
      Engine: 94,
      Body: 96,
      Fuel: 88,
      Arrest: false,
    },
    {
      Model: "adder",
      Plate: "ADDR0099",
      Name: "Truffade Adder",
      Class: "Super",
      Weight: 4100,
      Tax: 4800,
      TaxTime: "2d 6h",
      RentalTime: null,
      Engine: 100,
      Body: 100,
      Fuel: 52,
      Arrest: false,
    },
    {
      Model: "sanchez",
      Plate: "SNCH1188",
      Name: "Maibatsu Sanchez",
      Class: "Motos",
      Weight: 900,
      Tax: 300,
      TaxTime: "18d 9h",
      RentalTime: null,
      Engine: 77,
      Body: 63,
      Fuel: 35,
      Arrest: false,
    },
    {
      Model: "bati",
      Plate: "BATI5566",
      Name: "Pegassi Bati 801",
      Class: "Motos",
      Weight: 850,
      Tax: 360,
      TaxTime: null,
      RentalTime: "Vencido",
      Engine: 58,
      Body: 42,
      Fuel: 29,
      Arrest: false,
    },
    {
      Model: "sandking",
      Plate: "SNDK7720",
      Name: "Vapid Sandking XL",
      Class: "Off-Road",
      Weight: 7200,
      Tax: 1300,
      TaxTime: "9d 1h",
      RentalTime: null,
      Engine: 89,
      Body: 78,
      Fuel: 66,
      Arrest: false,
    },
    {
      Model: "insurgent",
      Plate: "INSG3007",
      Name: "HVY Insurgent",
      Class: "Utilitários",
      Weight: 9800,
      Tax: 2600,
      TaxTime: "14d 20h",
      RentalTime: null,
      Engine: 81,
      Body: 55,
      Fuel: 47,
      Arrest: true,
    },
    {
      Model: "ambulance",
      Plate: "EMRG1920",
      Name: "Brute Ambulance",
      Class: "Emergência",
      Weight: 8600,
      Tax: 900,
      TaxTime: "30d",
      RentalTime: null,
      Engine: 100,
      Body: 100,
      Fuel: 100,
      Arrest: false,
    },
  ];

  const mockPrices = {
    sultanrs: 850000,
    kuruma2: 1150000,
    elegy: 640000,
    blista: 210000,
    buffalo: 520000,
    dominator: 780000,
    comet2: 1250000,
    adder: 4200000,
    sanchez: 180000,
    bati: 260000,
    sandking: 680000,
    insurgent: 2100000,
    ambulance: 950000,
  };

  vehicles.forEach((vehicle, index) => {
    vehicle.Price = mockPrices[vehicle.Model] || 500000;
    vehicle.ArrestFee = vehicle.Price * 0.1;

    const total = vehicle.Weight > 100 ? Math.max(1, Math.round(vehicle.Weight / 1000)) : vehicle.Weight;
    const used = Math.min(total, [7, 0, 18, 3, 12, 1, 22, 5, 9, 0, 2, 16, 4, 11][index] || 0);
    vehicle.Weight = total;
    vehicle.Glove = 5;
    vehicle.Storage = {
      Trunk: { Used: used, Total: total },
      Glovebox: { Used: used > 0 ? 1 : 0, Total: vehicle.Glove },
    };
  });

  window.nui = {
    send,
    open: (list) => send("Open", { Vehicles: list ?? vehicles, Slots: 6 }),
    close: () => send("Close"),

    // --- Helpers do painel admin ---
    openAdmin: (id) => {
      const form = id ? garages.find((garage) => garage.Id === Number(id)) : undefined;
      send("AdminOpen", adminPayload(form));
    },
    closeAdmin: () => send("AdminClose"),
    createGarage: () => send("AdminOpen", adminPayload()),
    updateGarage: (id, patch = {}) => {
      const garage = garages.find((item) => item.Id === Number(id));
      if (!garage) return false;
      Object.assign(garage, patch);
      send("GarageUpdated", clone(garage));
      return true;
    },
    removeGarage: (id) => {
      const garageId = Number(id);
      garages = garages.filter((garage) => garage.Id !== garageId);
      send("GarageRemoved", garageId);
    },
    reset: () => window.location.reload(),
  };

  const seed = () => {
    send("Open", { Vehicles: vehicles, Slots: 6 });

    console.log(
      [
        "%c[mock] Helpers de teste (window.nui):",
        "  nui.open()                          // abre a garagem (HUD do jogador) com veículos de exemplo",
        "  nui.open([...])                     // abre com sua própria lista",
        "  nui.close()                         // fecha o HUD do jogador",
        "  nui.openAdmin()                     // abre o painel admin (lista)",
        "  nui.openAdmin(2)                    // abre o painel admin editando a garagem #2",
        "  nui.closeAdmin()                    // fecha o painel admin",
        "  nui.createGarage()                  // abre o painel admin em modo 'criar garagem'",
        "  nui.updateGarage(1, {Name:'Nova'})  // simula GarageUpdated (outro admin editou)",
        "  nui.removeGarage(3)                 // simula GarageRemoved",
        "  nui.send('AdminOpen', payload)      // evento customizado",
      ].join("\n"),
      "font-weight:bold",
    );
  };

  // Espera o mount/listeners (useNuiEvent registra no onMounted).
  setTimeout(seed, 50);
}
