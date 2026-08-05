<script setup>
import { ref, computed, onMounted } from "vue";
import registerTheme from "@utils/registerTheme";
import fetchNui from "@utils/fetchNui";
import { formatNumber as format } from "@utils/formatNumber";
import { theme } from "@stores/theme";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyHandler } from "@composables/useKeyHandler";
import Status from "@components/Status";
import IconButton from "@components/IconButton";
import Creative from "@icons/Creative";
import Search from "@icons/Search";
import Coins from "@icons/Coins";
import Tag from "@icons/Tag";
import Banknote from "@icons/Banknote";
import Transfer from "@icons/Transfer";

const display = ref(false);
const search = ref("");
const selected = ref(null);
const vehicles = ref([]);

const filtered = computed(() =>
  search.value
    ? vehicles.value.filter((v) =>
        v.Name.toLowerCase().includes(search.value.toLowerCase()),
      )
    : vehicles.value,
);

const selectVehicle = (data) => {
  selected.value = selected.value && selected.value.Plate === data.Plate && selected.value.Model === data.Model ? null : data;
};

useNuiEvent("Open", (payload) => {
  vehicles.value = payload;
  search.value = "";
  selected.value = null;
  display.value = true;
});

useNuiEvent("Close", () => {
  display.value = false;
  search.value = "";
  selected.value = null;
});

useKeyHandler("Escape", () => {
  if (display.value) {
    fetchNui("Close");
    display.value = false;
  }
});

onMounted(() => {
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
  });
});
</script>

<template>
  <!-- absolute + pointer-events condicional: necessário só porque este HUD
  agora convive no DOM com o AdminPanel (ambos sempre montados em App.vue) —
  não muda nada do visual/comportamento original quando `display` é true. -->
  <div
    :class="[
      'absolute inset-0 size-full flex items-center justify-center',
      display ? 'pointer-events-auto' : 'pointer-events-none',
    ]"
  >
    <Transition name="fade">
      <div
        v-if="display && theme.shadow"
        class="absolute z-0 top-0 left-0 size-full bg-hud-default pointer-events-none"
      >
        <div class="opacity-50">
          <Creative
            class="absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5"
            :class="theme.grayscale ? 'text-white' : 'text-main'"
          />
          <div
            class="absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40"
            :class="
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle'
            "
          ></div>
          <Creative
            class="absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]"
            :class="theme.grayscale ? 'text-white opacity-50' : 'text-main'"
          />
          <div
            class="absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20"
            :class="
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle'
            "
          ></div>
        </div>
      </div>
    </Transition>
    <Transition name="fade-left">
      <div
        v-if="display"
        class="absolute top-1/2 -translate-y-1/2 left-16 py-16 z-50 w-96 flex flex-col gap-2 h-full overflow-hidden"
      >
        <h1 class="font-extrabold text-4xl">GARAGEM</h1>
        <div class="flex-1 flex flex-col items-stretch gap-4 overflow-hidden">
          <div class="relative h-14">
            <Search
              class="size-6 absolute top-1/2 right-6 -translate-y-1/2 pointer-events-none text-white/50"
            />
            <input
              v-model="search"
              type="text"
              placeholder="Pesquisar veículo"
              class="rounded-md w-full h-full bg-from/50 pl-6 pr-16 placeholder:text-white/50 ring-1 ring-transparent transition"
              :class="theme.grayscale ? 'focus:ring-white' : 'focus:ring-main'"
            />
          </div>
          <div
            class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-4"
          >
            <div
              v-for="vehicle in filtered"
              :key="vehicle.Plate ?? vehicle.Model"
              class="rounded-md ring-1 flex items-center gap-4 cursor-pointer transition"
              :class="
                selected && selected.Plate === vehicle.Plate && selected.Model === vehicle.Model
                  ? 'bg-from/80 ' +
                    (theme.grayscale ? 'ring-white' : 'ring-main')
                  : 'bg-from/50 hover:bg-from/80 ring-transparent'
              "
              @click="selectVehicle({ Model: vehicle.Model, Plate: vehicle.Plate })"
            >
              <div class="flex-1 py-7 pl-7">
                <p class="text-xl font-semibold">{{ vehicle.Name }}</p>
                <p class="mt-4 text-xs">
                  <span class="text-white/50">Bau:</span>
                  {{ format(vehicle.Weight) }}kg
                  <span class="text-white/50">Taxa:</span>
                  {{ theme.currency }}
                  {{ format(vehicle.Tax) }}
                </p>
                <div class="mt-2 flex items-center gap-2">
                  <IconButton
                    :tooltip="vehicle.TaxTime || 'Pagar Taxa'"
                    :disabled="!!vehicle.TaxTime"
                    :icon="Coins"
                    @click.stop="
                      !vehicle.TaxTime &&
                      fetchNui('Tax', { Model: vehicle.Model, Plate: vehicle.Plate })
                    "
                  />
                  <IconButton
                    v-if="vehicle.RentalTime"
                    :tooltip="vehicle.RentalTime"
                    default
                    :disabled="vehicle.RentalTime !== 'Vencido'"
                    :icon="Tag"
                    @click.stop="() => {}"
                  />
                  <IconButton
                    tooltip="Vender"
                    :icon="Banknote"
                    @click.stop="fetchNui('Sell', { Model: vehicle.Model, Plate: vehicle.Plate })"
                  />
                  <IconButton
                    tooltip="Transferir"
                    :icon="Transfer"
                    @click.stop="fetchNui('Transfer', { Model: vehicle.Model, Plate: vehicle.Plate })"
                  />
                </div>
              </div>
              <div class="py-5 pr-5">
                <div
                  class="w-32 min-w-32 h-full border-l-2 border-white/10 py-2 pl-4 space-y-4 text-xs"
                >
                  <Status label="Motor" :percentage="vehicle.Engine" />
                  <Status label="Lataria" :percentage="vehicle.Body" />
                  <Status label="Gasolina" :percentage="vehicle.Fuel" />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-4">
          <button
            class="flex-1 rounded-md p-4 transition-colors tracking-widest font-medium text-reject-letter bg-reject-background hover:bg-reject-backgroundHover"
            @click="fetchNui('Delete', selected)"
          >
            Guardar
          </button>
          <button
            class="flex-1 rounded-md p-4 transition-all tracking-widest font-medium text-accept-letter bg-accept-background hover:bg-accept-backgroundHover disabled:hover:bg-accept-background disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="!selected"
            @click="selected && fetchNui('Spawn', { Model: selected.Model, Plate: selected.Plate })"
          >
            Pegar
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
