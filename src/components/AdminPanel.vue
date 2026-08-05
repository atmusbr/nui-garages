<script setup>
/**
 * Casca do painel administrativo (Garagens/Frotas) — mesmo padrão do
 * doors/App.vue: sem faixa de topo compartilhada, cada tela cheia
 * (GaragesScreen/FrotasScreen) desenha seu próprio ícone+"GARAGENS" na
 * sidebar e seu próprio título+abas na coluna de conteúdo. Estado
 * compartilhado no singleton @stores/admin.
 */
import { onMounted } from "vue";
import Toasts from "@components/Toasts.vue";
import GaragesScreen from "@components/GaragesScreen.vue";
import FrotasScreen from "@components/FrotasScreen.vue";
import Creative from "@icons/Creative.vue";
import fetchNui from "@utils/fetchNui";
import registerTheme from "@utils/registerTheme";
import { theme } from "@stores/theme";
import {
  admin,
  upsertGarage,
  removeGarageLocal,
  upsertWork,
  removeWorkLocal,
} from "@stores/admin";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyHandler } from "@composables/useKeyHandler";

function onOpenWorks(initialName) {
  admin.screen = "frotas";
  if (initialName) admin.pendingWorkForm = initialName;
}

useNuiEvent("AdminOpen", (payload) => {
  admin.garages = payload?.Garages || [];
  admin.works = payload?.Works || [];
  admin.settings = payload?.Settings || admin.settings;
  admin.pendingGarageForm = null;
  admin.pendingWorkForm = null;

  if (payload?.Form) {
    admin.screen = "garages";
    admin.pendingGarageForm = payload.Form;
  } else if (admin.screen === "frotas" && admin.works.length) {
    admin.pendingWorkForm = admin.works[0].Name;
  } else if (admin.screen === "garages" && admin.garages.length) {
    admin.pendingGarageForm = admin.garages[0];
  }

  admin.isOpen = true;
});
useNuiEvent("AdminClose", () => {
  admin.isOpen = false;
});
useNuiEvent("GarageUpdated", (garage) => {
  upsertGarage(garage, true);
});
useNuiEvent("GarageRemoved", (id) => {
  removeGarageLocal(Number(id));
});
useNuiEvent("WorksUpdated", (data) => {
  if (data.Models == null) removeWorkLocal(data.Name);
  else upsertWork(data);
});
useNuiEvent("SettingsUpdated", (settings) => {
  admin.settings = settings || admin.settings;
});

useKeyHandler("Escape", () => {
  if (admin.isOpen && admin.openDialogs === 0) {
    admin.isOpen = false;
    fetchNui("AdminClose", {});
  }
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
    groups: { variable: "groups", default: {} },
  }),
);
</script>

<template>
  <!-- absolute + pointer-events condicional: convive no DOM com o PlayerHud
  (ambos sempre montados em App.vue), cada um cuida da própria visibilidade. -->
  <div
    :class="[
      'absolute inset-0 size-full flex items-center justify-center',
      admin.isOpen ? 'pointer-events-auto' : 'pointer-events-none',
    ]"
  >
    <Transition name="fade">
      <div
        v-if="admin.isOpen"
        class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none"
      >
        <div class="opacity-50">
          <Creative
            :class="[
              'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -bottom-[12.5rem] -right-[5.75rem] w-[36rem] h-[35rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
        </div>
      </div>
    </Transition>

    <Transition name="zoom">
      <div
        v-if="admin.isOpen"
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex items-stretch gap-10 bg-from/90 ring-1 ring-white/10"
      >
        <GaragesScreen
          v-if="admin.screen === 'garages'"
          @open-works="onOpenWorks"
        />
        <FrotasScreen v-else />
      </div>
    </Transition>

    <Toasts />
  </div>
</template>
