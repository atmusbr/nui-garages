import { reactive } from "vue";

/**
 * Estado reativo do painel de administração (Garagens/Frotas). Singleton
 * simples (mesmo padrão de theme.js/notifications.js e do crafting/web-src)
 * — sem Pinia. AdminPanel.vue escreve aqui a partir dos eventos NUI; as
 * telas (GaragesScreen/FrotasScreen) leem e mutam diretamente, evitando
 * prop-drilling de listas grandes.
 */
export const admin = reactive({
  isOpen: false,
  screen: "garages", // 'garages' | 'frotas'
  garages: [],
  works: [],
  settings: {
    SellingPercentage: 50,
    ArrestPercentage: 10,
    TaxPercentage: 15,
    TowServiceMinutes: 120,
  },
  pendingGarageForm: null,
  pendingWorkForm: null,
  // Contador (não booleano) para suportar dialogs aninhados: só permite o
  // Escape do AdminPanel fechar o painel quando nenhum dialog filho está aberto.
  openDialogs: 0,
});

export function pushDialog() {
  admin.openDialogs++;
}

export function popDialog() {
  admin.openDialogs = Math.max(0, admin.openDialogs - 1);
}

export function upsertGarage(garage, merge = false) {
  const index = admin.garages.findIndex((item) => item.Id === garage.Id);
  if (index >= 0) {
    admin.garages.splice(
      index,
      1,
      merge ? { ...admin.garages[index], ...garage } : garage,
    );
  } else {
    admin.garages.push(
      merge ? { Groups: [], Passports: [], ...garage } : garage,
    );
  }
  admin.garages.sort((a, b) => a.Id - b.Id);
}

export function removeGarageLocal(id) {
  admin.garages = admin.garages.filter((garage) => garage.Id !== id);
}

export function upsertWork(work) {
  const index = admin.works.findIndex((item) => item.Name === work.Name);
  if (index >= 0) admin.works.splice(index, 1, work);
  else admin.works.push(work);
  admin.works.sort((a, b) => a.Name.localeCompare(b.Name));
}

export function removeWorkLocal(name) {
  admin.works = admin.works.filter((work) => work.Name !== name);
}
