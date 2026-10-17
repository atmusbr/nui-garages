<script setup>
import { computed, onMounted, ref } from "vue";
import registerTheme from "@utils/registerTheme";
import fetchNui from "@utils/fetchNui";
import { formatNumber as format } from "@utils/formatNumber";
import { theme } from "@stores/theme";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyHandler } from "@composables/useKeyHandler";
import Container from "@components/Container";
import IconButton from "@components/IconButton";
import Dialog from "@components/Dialog";
import Input from "@components/Input";
import Select from "@components/Select";
import Search from "@icons/Search";
import Coins from "@icons/Coins";
import Tag from "@icons/Tag";
import Banknote from "@icons/Banknote";
import Transfer from "@icons/Transfer";
import Garage from "@icons/Garage";
import Scribble from "@icons/Scribble";
import imageError from "@utils/imageError";
import { vTooltip } from "@/directives/tooltip";
import Empty from "./Empty.vue";

const display = ref(false);
const search = ref("");
const activeCategory = ref("Todos");
const selected = ref(null);
const vehicles = ref([]);
const garageSlots = ref({ used: 4, total: 6 });
const garageSlotsTheme = computed(() => theme.value.garages?.slots || {
  max: 150,
  default: 6,
  bank: [],
  gemstone: [],
});
const availableSlots = computed(() =>
  Math.max(garageSlots.value.total - garageSlots.value.used, 0),
);
const slotsInput = ref("");
const amountRef = ref(null);
const paymentMode = ref("Bank");
const slotPurchaseOpen = ref(false);
const slotPurchaseLoading = ref(false);
const priceFor = (prices, count) => {
  const purchasedSlots = Math.max(
    garageSlots.value.total - garageSlotsTheme.value.default,
    0,
  );
  let total = 0;
  for (let index = 0; index < count; index++) {
    total += prices[purchasedSlots + index] || 0;
  }
  return total;
};
const bankPrice = computed(() => {
  const count = parseInt(slotsInput.value);
  return count > 0 ? priceFor(garageSlotsTheme.value.bank, count) : 0;
});
const gemstonePrice = computed(() => {
  const count = parseInt(slotsInput.value);
  return count > 0 ? priceFor(garageSlotsTheme.value.gemstone, count) : 0;
});

const categoryName = (vehicle) => vehicle.Class || vehicle.Mode || "Outros";
const rentalStatus = (vehicle) =>
  vehicle.RentalTime === "Vencido"
    ? "Vencido"
    : vehicle.RentalTime
      ? `Alugado · ${vehicle.RentalTime}`
      : "Próprio";
const vehicleStatus = (vehicle) => (vehicle.Arrest ? "Apreendido" : "Liberado");
const locationStatus = (vehicle) => (vehicle.Outside ? "Fora da garagem" : "Na garagem");
const storageValue = (vehicle, type, key) =>
  Number(vehicle?.Storage?.[type]?.[key] ?? (type === "Trunk" ? vehicle?.Weight : vehicle?.Glove) ?? 0);
const storagePercentage = (vehicle, type) => {
  const total = storageValue(vehicle, type, "Total");
  return total > 0
    ? Math.max(0, Math.min(100, (storageValue(vehicle, type, "Used") / total) * 100))
    : 0;
};
const vehicleAlerts = (vehicle) => {
  const alerts = [];

  if (vehicle.Arrest) {
    alerts.push({ class: "bg-red-300", text: "Veículo apreendido · liberação necessária" });
  } else {
    const financial = [];
    if (!vehicle.TaxTime) financial.push("IPVA atrasado · pagar para retirar");
    if (vehicle.RentalTime === "Vencido") financial.push("aluguel vencido · renovar ao retirar");
    if (financial.length) {
      alerts.push({ class: "bg-amber-300", text: financial.join(" · ") });
    }
  }

  if (vehicle.Outside) {
    alerts.push({ class: "bg-sky-300", text: "Fora da garagem · rastrear veículo" });
  }

  return alerts;
};
const vehicleImage = (vehicle) =>
  `https://docs.fivem.net/vehicles/${vehicle.Model}.webp`;
const categories = computed(() => {
  const found = [...new Set(vehicles.value.map(categoryName))].sort((a, b) =>
    a.localeCompare(b),
  );
  return ["Todos", ...found];
});
const categoryOptions = computed(() =>
  categories.value.map((category) => ({ Label: category, Value: category })),
);

const filtered = computed(() => {
  const query = search.value.trim().toLowerCase();
  return vehicles.value.filter((vehicle) => {
    const matchesCategory =
      activeCategory.value === "Todos" || categoryName(vehicle) === activeCategory.value;
    const matchesSearch =
      !query ||
      vehicle.Name.toLowerCase().includes(query) ||
      String(vehicle.Plate || "").toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });
});

const freeSlotCards = computed(() => {
  const query = search.value.trim();
  if (activeCategory.value !== "Todos" || query) return [];

  return Array.from({ length: availableSlots.value }, (_, index) => index + 1);
});

const selectedVehicle = computed(
  () =>
    vehicles.value.find(
      (vehicle) =>
        vehicle.Plate === selected.value?.Plate &&
        vehicle.Model === selected.value?.Model,
    ) || null,
);

const isSelected = (vehicle) =>
  selected.value?.Plate === vehicle.Plate &&
  selected.value?.Model === vehicle.Model;

const selectVehicle = (vehicle) => {
  selected.value = { Model: vehicle.Model, Plate: vehicle.Plate };
};

const close = () => {
  fetchNui("Close");
  display.value = false;
};

useNuiEvent("Open", (payload) => {
  const data = Array.isArray(payload) ? { Vehicles: payload } : payload || {};
  vehicles.value = Array.isArray(data.Vehicles) ? data.Vehicles : [];
  garageSlots.value = {
    used: vehicles.value.filter((vehicle) => vehicle.Plate).length,
    total: Number(data.Slots) || garageSlotsTheme.value.default,
  };
  search.value = "";
  activeCategory.value = "Todos";
  selected.value = vehicles.value[0]
    ? { Model: vehicles.value[0].Model, Plate: vehicles.value[0].Plate }
    : null;
  display.value = true;
});

const toggleBuy = (value) => {
  if (value) {
    slotsInput.value = "";
    paymentMode.value = "Bank";
    slotPurchaseLoading.value = false;
    setTimeout(() => amountRef.value?.focus(), 100);
  }
  slotPurchaseOpen.value = value;
};

const purchase = async () => {
  if (slotPurchaseLoading.value || !slotsInput.value) return;
  if (!parseInt(slotsInput.value) || parseInt(slotsInput.value) <= 0) return;

  const amount = parseInt(slotsInput.value);
  slotPurchaseLoading.value = true;
  fetchNui(
    "PurchaseSlot",
    { Amount: amount, Mode: paymentMode.value },
    "garages",
  )
    .then((ok) => {
      if (ok) garageSlots.value.total += amount;
    })
    .finally(() => toggleBuy(false));
};

useNuiEvent("Close", () => {
  display.value = false;
  search.value = "";
  selected.value = null;
});

useKeyHandler("Escape", () => {
  if (display.value) close();
});

onMounted(() =>
  registerTheme({
    main: {
      rgb: true,
      fromTo: true,
      hover: true,
      grayscaleCheck: true,
      default: "#5865f2",
    },
    mainText: { rgb: true, default: "#ffffff" },
    currency: { variable: "currency", default: "$" },
    garages: {
      variable: "garages",
      default: {
        slots: { max: 150, default: 6, bank: [], gemstone: [] },
      },
    },
    shadow: { variable: "shadow", default: true },
    "accept-letter": { rgb: true, default: "#dcffe9" },
    "accept-background": { rgb: true, hover: true, default: "#3fa466" },
    "reject-letter": { rgb: true, default: "#ffe8e8" },
    "reject-background": { rgb: true, hover: true, default: "#ad4443" },
  }),
);
</script>

<template>
  <div :class="[
    'absolute inset-0 size-full flex items-center justify-center',
    display ? 'pointer-events-auto' : 'pointer-events-none',
  ]">
    <Transition name="fade">
      <div v-if="display && theme.shadow" class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none">
        <div class="opacity-50">
          <Scribble :class="[
            'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
            theme.grayscale ? 'text-white' : 'text-main',
          ]" />
          <div :class="[
            'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
            theme.grayscale
              ? 'bg-shadow-circle-grayscale'
              : 'bg-shadow-circle',
          ]" />
          <Scribble :class="[
            'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
            theme.grayscale ? 'text-white opacity-50' : 'text-main',
          ]" />
          <div :class="[
            'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
            theme.grayscale
              ? 'bg-shadow-circle-grayscale'
              : 'bg-shadow-circle',
          ]" />
          <Scribble :class="[
            'absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5',
            theme.grayscale ? 'text-white' : 'text-main',
          ]" />
          <div :class="[
            'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
            theme.grayscale
              ? 'bg-shadow-circle-grayscale'
              : 'bg-shadow-circle',
          ]" />
          <Scribble :class="[
            'absolute -bottom-[12.5rem] -right-[5.75rem] w-[36rem] h-[35rem]',
            theme.grayscale ? 'text-white opacity-50' : 'text-main',
          ]" />
          <div :class="[
            'absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20',
            theme.grayscale
              ? 'bg-shadow-circle-grayscale'
              : 'bg-shadow-circle',
          ]" />
        </div>
      </div>
    </Transition>

    <Transition name="zoom">
      <main v-if="display"
        class="relative w-[87rem] h-[51rem] rounded-[1.25rem] p-8 flex items-stretch gap-6 bg-from/90 ring-1 ring-white/10">
        <Container
          class="w-[18rem] min-w-[18rem] h-full rounded-xl flex flex-col items-center text-center py-6 px-6 overflow-hidden">
          <div class="size-full flex flex-col">
            <div v-if="selectedVehicle" :key="selectedVehicle.Model + selectedVehicle.Plate"
              class="flex-1 w-full flex flex-col items-center">
              <Container class="size-32 min-h-32 rounded-lg p-2 flex items-center justify-center">
                <img :src="vehicleImage(selectedVehicle)" :alt="selectedVehicle.Name" class="size-full object-contain"
                  @error="imageError" />
              </Container>
              <span
                class="mt-3 rounded bg-main/10 px-3 py-1 text-[0.6rem] font-bold uppercase tracking-wider text-main ring-1 ring-main/20">
                {{ categoryName(selectedVehicle) }}
              </span>
              <p class="mt-3 text-lg font-semibold">{{ selectedVehicle.Name }}</p>
              <p class="mt-1 text-xs text-white/35">
                {{ selectedVehicle.Plate || "Sem placa" }}
              </p>

              <div class="my-5 w-6 h-1 rounded bg-white/5" />

              <div class="w-full space-y-3 text-left">
                <div class="flex items-center justify-between text-xs">
                  <span class="text-white/40">Motor</span><strong>{{ selectedVehicle.Engine }}%</strong>
                </div>
                <div class="h-1 rounded-full bg-white/10">
                  <div class="h-full rounded-full bg-main" :style="{ width: `${selectedVehicle.Engine}%` }" />
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="text-white/40">Lataria</span><strong>{{ selectedVehicle.Body }}%</strong>
                </div>
                <div class="h-1 rounded-full bg-white/10">
                  <div class="h-full rounded-full bg-main" :style="{ width: `${selectedVehicle.Body}%` }" />
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="text-white/40">Combustível</span><strong>{{ selectedVehicle.Fuel }}%</strong>
                </div>
                <div class="h-1 rounded-full bg-white/10">
                  <div class="h-full rounded-full bg-main" :style="{ width: `${selectedVehicle.Fuel}%` }" />
                </div>
              </div>

              <div class="mt-5 grid w-full grid-cols-2 gap-2 text-left">
                <div class="min-w-0 rounded-lg bg-white/[0.025] px-2.5 py-2 ring-1 ring-white/5">
                  <div class="flex items-center justify-between gap-2">
                    <p class="truncate text-[0.6rem] text-white/40">Porta-malas</p>
                    <strong class="shrink-0 whitespace-nowrap text-[0.6rem] text-white/75">
                      {{ format(storageValue(selectedVehicle, "Trunk", "Used")) }} /
                      {{ format(storageValue(selectedVehicle, "Trunk", "Total")) }} kg
                    </strong>
                  </div>
                  <div class="mt-2 h-1 rounded-full bg-white/10">
                    <div class="h-full rounded-full bg-main"
                      :style="{ width: `${storagePercentage(selectedVehicle, 'Trunk')}%` }" />
                  </div>
                </div>
                <div class="min-w-0 rounded-lg bg-white/[0.025] px-2.5 py-2 ring-1 ring-white/5">
                  <div class="flex items-center justify-between gap-2">
                    <p class="truncate text-[0.6rem] text-white/40">Porta-luvas</p>
                    <strong class="shrink-0 whitespace-nowrap text-[0.6rem] text-white/75">
                      {{ format(storageValue(selectedVehicle, "Glovebox", "Used")) }} /
                      {{ format(storageValue(selectedVehicle, "Glovebox", "Total")) }} kg
                    </strong>
                  </div>
                  <div class="mt-2 h-1 rounded-full bg-white/10">
                    <div class="h-full rounded-full bg-main/70"
                      :style="{ width: `${storagePercentage(selectedVehicle, 'Glovebox')}%` }" />
                  </div>
                </div>
              </div>

              <div class="mt-5 grid w-full grid-cols-2 gap-2 text-left">
                <div v-if="!selectedVehicle.TaxTime"
                  class="min-h-[3.25rem] rounded-lg bg-white/[0.025] px-3 py-2 ring-1 ring-white/5">
                  <p class="text-[0.6rem] uppercase tracking-wider text-white/35">IPVA</p>
                  <p :class="selectedVehicle.TaxTime ? 'text-emerald-300' : 'text-amber-300'"
                    class="mt-1 truncate text-[0.65rem]">
                    {{ selectedVehicle.TaxTime ? `Em dia · ${selectedVehicle.TaxTime}` : `Atrasado ·
                    ${theme.currency}${format(selectedVehicle.Tax || 0)}` }}
                  </p>
                </div>
                <div v-if="selectedVehicle.RentalTime === 'Vencido'"
                  class="min-h-[3.25rem] rounded-lg bg-white/[0.025] px-3 py-2 ring-1 ring-white/5">
                  <p class="text-[0.6rem] uppercase tracking-wider text-white/35">Aluguel</p>
                  <p :class="selectedVehicle.RentalTime === 'Vencido' ? 'text-amber-300' : 'text-white/70'"
                    class="mt-1 truncate text-[0.65rem]">
                    {{ rentalStatus(selectedVehicle) }}
                  </p>
                </div>
                <div v-if="selectedVehicle.Arrest"
                  class="min-h-[3.25rem] rounded-lg bg-white/[0.025] px-3 py-2 ring-1 ring-white/5">
                  <p class="text-[0.6rem] uppercase tracking-wider text-white/35">Situação</p>
                  <p :class="selectedVehicle.Arrest ? 'text-red-300' : 'text-emerald-300'"
                    class="mt-1 truncate text-[0.65rem]">
                    {{ selectedVehicle.Arrest ? `Apreendido · ${theme.currency}${format(selectedVehicle.ArrestFee ||
                      0)}` : vehicleStatus(selectedVehicle) }}
                  </p>
                </div>
                <div v-if="selectedVehicle.Outside"
                  class="min-h-[3.25rem] rounded-lg bg-white/[0.025] px-3 py-2 ring-1 ring-white/5">
                  <p class="text-[0.6rem] uppercase tracking-wider text-white/35">Localização</p>
                  <p :class="selectedVehicle.Outside ? 'text-sky-300' : 'text-white/70'"
                    class="mt-1 truncate text-[0.65rem]">
                    {{ locationStatus(selectedVehicle) }}
                  </p>
                </div>
              </div>

              <div class="mt-auto w-full">
                <div class="mb-4 flex items-center justify-center gap-2">
                  <IconButton :tooltip="selectedVehicle.TaxTime || 'Pagar Taxa'" :disabled="!!selectedVehicle.TaxTime"
                    :icon="Coins"
                    @click="!selectedVehicle.TaxTime && fetchNui('Tax', { Model: selectedVehicle.Model, Plate: selectedVehicle.Plate })" />
                  <IconButton v-if="selectedVehicle.RentalTime === 'Vencido'" :tooltip="selectedVehicle.RentalTime"
                    default :disabled="selectedVehicle.RentalTime !== 'Vencido'" :icon="Tag" @click="() => { }" />
                  <IconButton tooltip="Vender" :icon="Banknote"
                    @click="fetchNui('Sell', { Model: selectedVehicle.Model, Plate: selectedVehicle.Plate })" />
                  <IconButton tooltip="Transferir" :icon="Transfer"
                    @click="fetchNui('Transfer', { Model: selectedVehicle.Model, Plate: selectedVehicle.Plate })" />
                </div>
                <div class="flex gap-2">
                  <button type="button"
                    class="flex-1 rounded-lg bg-reject-background p-3 text-xs font-bold text-reject-letter hover:bg-reject-backgroundHover"
                    @click="fetchNui('Delete', selected)">Guardar</button>
                  <button type="button"
                    class="flex-1 rounded-lg bg-accept-background p-3 text-xs font-bold text-accept-letter hover:bg-accept-backgroundHover"
                    @click="fetchNui('Spawn', { Model: selected.Model, Plate: selected.Plate })">
                    {{ selectedVehicle.Outside ? "Rastrear" : "Retirar" }}
                  </button>
                </div>
              </div>
            </div>
            <div v-else key="empty" class="size-full flex items-center justify-center text-white/40">Selecione um
              veículo ao lado</div>
          </div>
        </Container>

        <div class="min-w-0 flex-1 flex flex-col items-stretch gap-3 overflow-hidden">
          <div class="flex w-full items-end justify-between gap-4 shrink-0">
            <div class="min-w-0">
              <p class="text-xs font-semibold uppercase tracking-widest text-white/45">Garagem</p>
              <p class="mt-1 text-sm text-white/70">{{ filtered.length }} veículos disponíveis</p>
            </div>
            <div class="flex items-center justify-end gap-3">
              <div class="w-52 shrink-0">
                <Select v-model="activeCategory" :options="categoryOptions" compact placeholder="Categoria"
                  class="w-full" />
              </div>
              <Container class="relative w-56 shrink-0 transition focus-within:ring-main">
                <Search class="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/35" />
                <input v-model="search" type="text" placeholder="Buscar veículo" aria-label="Buscar veículo"
                  class="h-[42px] w-full bg-transparent px-4 pr-9 text-sm outline-none placeholder:text-white/50" />
              </Container>
            </div>
          </div>

          <Empty v-if="filtered.length === 0 && freeSlotCards.length === 0" text="Nenhum veículo encontrado." />
          <div v-else class="flex-1 overflow-hidden overflow-y-auto grid gap-2.5 scrollbar-hide"
            style="grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: 11rem">
            <Container v-for="vehicle in filtered" :key="vehicle.Plate ?? vehicle.Model" :class="[
              'group h-[11rem] min-h-[11rem] rounded-lg flex items-center justify-center relative cursor-pointer overflow-hidden transition-colors',
              isSelected(vehicle)
                ? theme.grayscale
                  ? 'bg-white/[0.18] ring-1 ring-white/50'
                  : 'bg-main/[0.24] ring-1 ring-main/50'
                : theme.grayscale
                  ? 'hover:bg-white/20 hover:ring-white/50'
                  : 'hover:bg-main/20 hover:ring-main/50',
            ]" @click="selectVehicle(vehicle)">
              <div v-if="vehicleAlerts(vehicle).length" role="status" aria-label="Alertas do veículo"
                class="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-from/80 px-1.5 py-1 ring-1 ring-white/10">
                <span v-for="alert in vehicleAlerts(vehicle)" :key="alert.text" v-tooltip="alert.text"
                  :class="alert.class" class="size-2.5 rounded-full ring-2 ring-black/30" />
              </div>
              <img :src="vehicleImage(vehicle)" :alt="vehicle.Name"
                class="size-24 object-contain transition-transform duration-200 group-hover:scale-105"
                @error="imageError" />
              <div class="absolute bottom-3 left-3 right-3 text-center">
                <p class="truncate text-xs font-semibold">{{ vehicle.Name }}</p>
                <p class="mt-1 truncate text-[0.6rem] text-white/35">{{ vehicle.Plate || "Sem placa" }}</p>
              </div>
            </Container>
            <Container v-for="slot in freeSlotCards" :key="`free-slot-${slot}`"
              class="h-[11rem] min-h-[11rem] rounded-lg flex flex-col items-center justify-center gap-3 bg-white/[0.012] opacity-50 ring-1 ring-dashed ring-white/10">
              <div
                class="flex size-12 items-center justify-center rounded-xl bg-white/[0.025] text-white/25 ring-1 ring-white/10">
                <Garage class="size-6" />
              </div>
              <div class="text-center">
                <p class="text-xs font-semibold text-white/45">Vaga disponível</p>
                <p class="mt-1 text-[0.6rem] text-white/25">Espaço livre</p>
              </div>
            </Container>
          </div>

          <div
            class="flex shrink-0 items-center justify-between gap-4 rounded-lg bg-white/[0.025] px-5 py-3.5 ring-1 ring-white/5">
            <div class="min-w-0">
              <p class="text-xs font-semibold text-white/75">Vagas da garagem</p>
              <p class="mt-1 text-[0.65rem] text-white/40">
                {{ garageSlots.used }} de {{ garageSlots.total }} utilizadas
                <span class="text-main">· {{ availableSlots }} disponíveis</span>
              </p>
            </div>
            <button type="button"
              class="shrink-0 rounded-md bg-main px-4 py-2.5 text-xs font-bold text-mainText transition-colors hover:bg-mainHover disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="garageSlots.total >= garageSlotsTheme.max" @click="toggleBuy(true)">
              {{ garageSlots.total >= garageSlotsTheme.max ? "Limite atingido" : "Comprar vaga" }}
            </button>
          </div>
        </div>
      </main>
    </Transition>

    <Dialog :show="slotPurchaseOpen" :icon="Garage" title="Comprar vagas" confirm-text="Confirmar compra"
      :loading="slotPurchaseLoading" @close="toggleBuy(false)" @confirm="purchase">
      <div class="space-y-3">
        <p class="text-center text-sm text-white/50">
          Escolha quantas vagas deseja adicionar à garagem.
        </p>

        <Input ref="amountRef" v-model="slotsInput" label="Quantidade de vagas" placeholder="Digite a quantidade" number
          :max="garageSlotsTheme.max - garageSlots.total" :disabled="slotPurchaseLoading" />

        <Container :class="[
          'relative cursor-pointer overflow-hidden p-4',
          paymentMode === 'Bank'
            ? theme.grayscale
              ? '!bg-white/10 !ring-white/50'
              : '!bg-main/10 !ring-main/50'
            : 'hover:bg-main/10 hover:ring-main/50',
        ]" @click="!slotPurchaseLoading && (paymentMode = 'Bank')">
          <div class="flex items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <Banknote class="size-5 text-main" />
              <div>
                <p class="text-xs text-white/50">Dinheiro</p>
                <p class="mt-1 font-semibold">{{ theme.currency }}{{ format(bankPrice) }}</p>
              </div>
            </div>
            <div class="size-4 rounded-full ring-1 ring-main p-1">
              <div v-if="paymentMode === 'Bank'" class="size-full rounded-full bg-main" />
            </div>
          </div>
        </Container>

        <Container :class="[
          'relative cursor-pointer overflow-hidden p-4',
          paymentMode === 'Gemstone'
            ? theme.grayscale
              ? '!bg-white/10 !ring-white/50'
              : '!bg-main/10 !ring-main/50'
            : 'hover:bg-main/10 hover:ring-main/50',
        ]" @click="!slotPurchaseLoading && (paymentMode = 'Gemstone')">
          <div class="flex items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <Coins class="size-5 text-main" />
              <div>
                <p class="text-xs text-white/50">Diamantes</p>
                <p class="mt-1 font-semibold">{{ format(gemstonePrice) }}</p>
              </div>
            </div>
            <div class="size-4 rounded-full ring-1 ring-main p-1">
              <div v-if="paymentMode === 'Gemstone'" class="size-full rounded-full bg-main" />
            </div>
          </div>
        </Container>
      </div>
    </Dialog>
  </div>
</template>
