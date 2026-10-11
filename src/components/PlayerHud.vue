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
import Creative from "@icons/Creative";
import imageError from "@utils/imageError";
import Empty from "./Empty.vue";

const display = ref(false);
const search = ref("");
const activeCategory = ref("Todos");
const selected = ref(null);
const vehicles = ref([]);
const garageSlots = ref({ used: 4, total: 6, max: 150 });
const availableSlots = computed(() =>
  Math.max(garageSlots.value.total - garageSlots.value.used, 0),
);
const slotsInput = ref("");
const amountRef = ref(null);
const paymentMode = ref("Bank");
const slotPurchaseOpen = ref(false);
const slotPurchaseLoading = ref(false);
const slotPricing = ref({
  bank: [5000, 7500, 10000, 12500, 15000],
  gemstone: [10, 15, 20, 25, 30],
});
const priceFor = (prices, count) => {
  const purchasedSlots = Math.max(garageSlots.value.total - 6, 0);
  let total = 0;
  for (let index = 0; index < count; index++) {
    total += prices[Math.min(purchasedSlots + index, prices.length - 1)] || 0;
  }
  return total;
};
const bankPrice = computed(() => {
  const count = parseInt(slotsInput.value);
  return count > 0 ? priceFor(slotPricing.value.bank, count) : 0;
});
const gemstonePrice = computed(() => {
  const count = parseInt(slotsInput.value);
  return count > 0 ? priceFor(slotPricing.value.gemstone, count) : 0;
});

const categoryName = (vehicle) => vehicle.Class || vehicle.Mode || "Outros";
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
  vehicles.value = Array.isArray(payload) ? payload : [];
  search.value = "";
  activeCategory.value = "Todos";
  selected.value = vehicles.value[0]
    ? { Model: vehicles.value[0].Model, Plate: vehicles.value[0].Plate }
    : null;
  display.value = true;
});

useNuiEvent("GarageSlots", (payload) => {
  if (!payload) return;
  garageSlots.value = {
    used: Number(payload.Used) || 0,
    total: Number(payload.Total) || 0,
    max: Number(payload.Max) || garageSlots.value.max,
  };
  if (payload.Pricing) {
    slotPricing.value = {
      bank: payload.Pricing.Bank || slotPricing.value.bank,
      gemstone: payload.Pricing.Gemstone || slotPricing.value.gemstone,
    };
  }
});

const toggleSlotPurchase = (value) => {
  if (value) {
    slotsInput.value = "";
    paymentMode.value = "Bank";
    slotPurchaseLoading.value = false;
    setTimeout(() => amountRef.value?.focus(), 100);
  }
  slotPurchaseOpen.value = value;
};

const buyGarageSlot = async () => {
  if (slotPurchaseLoading.value) return;

  const amount = parseInt(slotsInput.value);
  if (!amount || amount <= 0) return;

  slotPurchaseLoading.value = true;
  const response = await fetchNui("BuyGarageSlot", {
    Amount: amount,
    Mode: paymentMode.value,
  });

  if (response?.Success) {
    if (response.Slots) {
      garageSlots.value = {
        used: Number(response.Slots.Used) || garageSlots.value.used,
        total: Number(response.Slots.Total) || garageSlots.value.total + amount,
        max: Number(response.Slots.Max) || garageSlots.value.max,
      };
    } else {
      garageSlots.value.total += amount;
    }
    toggleSlotPurchase(false);
  }

  slotPurchaseLoading.value = false;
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
          <Creative :class="[
            'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
            theme.grayscale ? 'text-white' : 'text-main',
          ]" />
          <div :class="[
            'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
            theme.grayscale
              ? 'bg-shadow-circle-grayscale'
              : 'bg-shadow-circle',
          ]" />
          <Creative :class="[
            'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
            theme.grayscale ? 'text-white opacity-50' : 'text-main',
          ]" />
          <div :class="[
            'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
            theme.grayscale
              ? 'bg-shadow-circle-grayscale'
              : 'bg-shadow-circle',
          ]" />
          <Creative :class="[
            'absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5',
            theme.grayscale ? 'text-white' : 'text-main',
          ]" />
          <div :class="[
            'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
            theme.grayscale
              ? 'bg-shadow-circle-grayscale'
              : 'bg-shadow-circle',
          ]" />
          <Creative :class="[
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
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex items-stretch gap-4 bg-from/90 ring-1 ring-white/10">
        <Container class="w-80 min-w-80 h-full flex flex-col items-center text-center py-7 px-6 overflow-hidden">
          <div class="size-full flex flex-col">
            <div v-if="selectedVehicle" :key="selectedVehicle.Model + selectedVehicle.Plate"
              class="flex-1 w-full flex flex-col items-center">
              <Container class="size-32 min-h-32 p-2 flex items-center justify-center">
                <img :src="vehicleImage(selectedVehicle)" :alt="selectedVehicle.Name" class="size-full object-contain"
                  @error="imageError" />
              </Container>
              <span
                class="mt-3 rounded bg-main/10 px-3 py-1 text-[0.6rem] font-bold uppercase tracking-wider text-main ring-1 ring-main/20">
                {{ categoryName(selectedVehicle) }}
              </span>
              <p class="mt-3 text-xl font-semibold">{{ selectedVehicle.Name }}</p>
              <p class="mt-1 text-xs text-white/35">
                {{ selectedVehicle.Plate || "Sem placa" }} · {{ format(selectedVehicle.Weight) }}kg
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

              <div class="mt-auto w-full">
                <div class="mb-4 flex items-center justify-center gap-2">
                  <IconButton :tooltip="selectedVehicle.TaxTime || 'Pagar Taxa'" :disabled="!!selectedVehicle.TaxTime"
                    :icon="Coins"
                    @click="!selectedVehicle.TaxTime && fetchNui('Tax', { Model: selectedVehicle.Model, Plate: selectedVehicle.Plate })" />
                  <IconButton v-if="selectedVehicle.RentalTime" :tooltip="selectedVehicle.RentalTime" default
                    :disabled="selectedVehicle.RentalTime !== 'Vencido'" :icon="Tag" @click="() => { }" />
                  <IconButton tooltip="Vender" :icon="Banknote"
                    @click="fetchNui('Sell', { Model: selectedVehicle.Model, Plate: selectedVehicle.Plate })" />
                  <IconButton tooltip="Transferir" :icon="Transfer"
                    @click="fetchNui('Transfer', { Model: selectedVehicle.Model, Plate: selectedVehicle.Plate })" />
                </div>
                <div class="flex gap-2">
                  <button type="button"
                    class="flex-1 rounded-md bg-reject-background p-3 text-xs font-bold text-reject-letter hover:bg-reject-backgroundHover"
                    @click="fetchNui('Delete', selected)">Guardar</button>
                  <button type="button"
                    class="flex-1 rounded-md bg-accept-background p-3 text-xs font-bold text-accept-letter hover:bg-accept-backgroundHover"
                    @click="fetchNui('Spawn', { Model: selected.Model, Plate: selected.Plate })">Retirar</button>
                </div>
              </div>
            </div>
            <div v-else key="empty" class="size-full flex items-center justify-center text-white/40">Selecione um
              veículo ao lado</div>
          </div>
        </Container>

        <div class="flex-1 flex flex-col items-stretch gap-2 overflow-hidden">
          <div class="flex w-full items-center justify-end gap-3 shrink-0">
            <div class="w-52 shrink-0">
              <Select v-model="activeCategory" :options="categoryOptions" compact placeholder="Categoria"
                class="w-full" />
            </div>
            <Container class="relative w-52 shrink-0 transition focus-within:ring-main">
              <Search class="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/35" />
              <input v-model="search" type="text" placeholder="Buscar veículo" aria-label="Buscar veículo"
                class="h-[42px] w-full bg-transparent px-4 pr-9 text-sm outline-none placeholder:text-white/50" />
            </Container>
          </div>

          <Empty v-if="filtered.length === 0" text="Nenhum veículo encontrado." />
          <div v-else class="flex-1 overflow-hidden overflow-y-auto grid gap-2.5 scrollbar-hide"
            style="grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: 10.5rem">
            <Container v-for="vehicle in filtered" :key="vehicle.Plate ?? vehicle.Model" :class="[
              'h-[10.5rem] min-h-[10.5rem] flex items-center justify-center relative cursor-pointer',
              theme.grayscale ? 'hover:bg-white/20 hover:ring-white/50' : 'hover:bg-main/20 hover:ring-main/50',
            ]" :style="isSelected(vehicle) ? {
              backgroundColor: theme.grayscale ? 'rgb(255 255 255 / 0.18)' : 'rgb(var(--main) / 0.24)',
              border: theme.grayscale ? '1px solid rgb(255 255 255 / 0.5)' : '1px solid rgb(var(--main) / 0.5)',
            } : undefined" @click="selectVehicle(vehicle)">
              <img :src="vehicleImage(vehicle)" :alt="vehicle.Name" class="size-28 object-contain"
                @error="imageError" />
              <div class="absolute bottom-2.5 left-3 right-3 text-center">
                <p class="truncate text-xs font-semibold">{{ vehicle.Name }}</p>
                <p class="mt-1 truncate text-[0.6rem] text-white/35">{{ vehicle.Plate || "Sem placa" }}</p>
              </div>
            </Container>
          </div>

          <div
            class="mt-3 flex shrink-0 items-center justify-between gap-4 rounded-md bg-white/[0.025] px-4 py-3 ring-1 ring-white/5">
            <div class="min-w-0">
              <p class="text-xs font-semibold text-white/70">Vagas da garagem</p>
              <p class="mt-1 text-[0.65rem] text-white/35">
                {{ garageSlots.used }} de {{ garageSlots.total }} utilizadas
                <span class="text-main">· {{ availableSlots }} disponíveis</span>
              </p>
            </div>
            <button type="button"
              class="shrink-0 rounded-md bg-main px-4 py-2 text-xs font-bold text-mainText transition-colors hover:bg-mainHover"
              @click="toggleSlotPurchase(true)">
              Comprar vaga
            </button>
          </div>
        </div>
      </main>
    </Transition>

    <Dialog :show="slotPurchaseOpen" :icon="Garage" title="Comprar vagas" confirm-text="Confirmar compra"
      :loading="slotPurchaseLoading" @close="toggleSlotPurchase(false)" @confirm="buyGarageSlot">
      <div class="space-y-3">
        <p class="text-center text-sm text-white/50">
          Escolha quantas vagas deseja adicionar à garagem.
        </p>

        <Input ref="amountRef" v-model="slotsInput" label="Quantidade de vagas" placeholder="Digite a quantidade" number
          :max="Math.max(garageSlots.max - garageSlots.total, 0)" :disabled="slotPurchaseLoading" />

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
