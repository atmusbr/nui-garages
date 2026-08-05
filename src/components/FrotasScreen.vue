<script setup>
/**
 * Tela "Frotas" do painel admin: editor de categorias fixas de veículos
 * (ex.: Polícia, Hospital) usadas pelo campo "Categoria" de GaragesScreen.
 * Mesmo padrão de casca fina em AdminPanel.vue + tela cheia lendo/escrevendo
 * o singleton @stores/admin (antes era WorksEditor.vue, um painel Teleported
 * próprio — unificado aqui pra virar uma aba igual Garagens, no espírito de
 * Estações/Modos do crafting).
 */
import { computed, ref, watch } from "vue";
import Empty from "@components/Empty.vue";
import Input from "@components/Input.vue";
import SearchInput from "@components/SearchInput.vue";
import Dialog from "@components/Dialog.vue";
import IconButton from "@components/IconButton.vue";
import SettingsDialog from "@components/SettingsDialog.vue";
import SettingsIcon from "@icons/Settings.vue";
import CheckSmall from "@icons/CheckSmall.vue";
import Car from "@icons/Car.vue";
import GarageIcon from "@icons/Garage.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import Spinner from "@icons/Spinner.vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme } from "@stores/theme";
import { admin, upsertWork, removeWorkLocal, pushDialog, popDialog } from "@stores/admin";

const TABS = [
  { key: "garages", label: "Garagens", icon: GarageIcon },
  { key: "frotas", label: "Frotas", icon: Car },
];

const selected = ref(null);
const isNew = ref(false);
const originalName = ref("");
const formName = ref("");
const formModels = ref([]);
const catalog = ref([]);
const catalogLoading = ref(false);
const catalogSearch = ref("");
const workSearch = ref("");
const saving = ref(false);
const deleting = ref(false);
const showDeleteConfirm = ref(false);
const showSettings = ref(false);

const sortedWorks = computed(() => {
  const search = workSearch.value.toLowerCase().trim();
  return [...admin.works]
    .filter((work) => !search || work.Name.toLowerCase().includes(search))
    .sort((a, b) => a.Name.localeCompare(b.Name));
});
const usageCount = (name) =>
  admin.garages.filter((garage) => garage.Category === name).length;

function selectWork(work) {
  selected.value = work;
  isNew.value = false;
  originalName.value = work.Name;
  formName.value = work.Name;
  formModels.value = [...(work.Models || [])];
  showDeleteConfirm.value = false;
}

function startNew(prefill = "") {
  selected.value = { Name: prefill, Models: [] };
  isNew.value = true;
  originalName.value = "";
  formName.value = prefill;
  formModels.value = [];
  showDeleteConfirm.value = false;
}

function backToList() {
  selected.value = null;
}

async function loadCatalog() {
  if (catalogLoading.value || catalog.value.length) return;
  catalogLoading.value = true;
  try {
    const response = await fetchNui("VehicleCatalog", {});
    catalog.value = Array.isArray(response) ? response : [];
  } finally {
    catalogLoading.value = false;
  }
}
loadCatalog();

const filteredCatalog = computed(() => {
  const search = catalogSearch.value.toLowerCase().trim();
  const list = catalog.value.filter(
    (vehicle) =>
      !search ||
      vehicle.Name?.toLowerCase().includes(search) ||
      vehicle.Brand?.toLowerCase().includes(search) ||
      vehicle.Class?.toLowerCase().includes(search) ||
      String(vehicle.Model).toLowerCase().includes(search),
  );
  // Sem busca, corta a lista para não renderizar centenas de linhas de uma vez
  // (não há dependência de virtualização neste painel).
  return search ? list : list.slice(0, 150);
});

function toggleModel(model) {
  const index = formModels.value.indexOf(model);
  if (index >= 0) formModels.value.splice(index, 1);
  else formModels.value.push(model);
}

async function save() {
  const name = formName.value.trim();
  if (!name)
    return notify({
      type: "vermelho",
      title: "Atenção",
      text: "Informe um nome para a categoria.",
    });

  saving.value = true;
  try {
    const payload = { Name: name, Models: [...formModels.value] };
    if (originalName.value && originalName.value !== name)
      payload.OriginalName = originalName.value;

    const response = await fetchNui("SaveWorks", payload);
    if (!response?.Success)
      return notify({
        type: "vermelho",
        title: "Atenção",
        text: response?.Message || "Não foi possível salvar.",
      });

    upsertWork({ Name: name, Models: [...formModels.value] });
    notify({
      type: "verde",
      title: "Tudo certo",
      text: response.Message || "Frota salva.",
    });
    isNew.value = false;
    originalName.value = name;
    selected.value = { Name: name, Models: [...formModels.value] };
  } finally {
    saving.value = false;
  }
}

async function deleteCategory() {
  if (!selected.value || isNew.value) return;
  deleting.value = true;
  try {
    const response = await fetchNui("DeleteWorks", {
      Name: selected.value.Name,
    });
    if (!response?.Success) {
      notify({
        type: "vermelho",
        title: "Atenção",
        text: response?.Message || "Não foi possível excluir a categoria.",
      });
      return;
    }
    removeWorkLocal(selected.value.Name);
    notify({ type: "verde", title: "Tudo certo", text: "Categoria excluída." });
    showDeleteConfirm.value = false;
    selected.value = null;
  } finally {
    deleting.value = false;
  }
}

watch(showDeleteConfirm, (value) => (value ? pushDialog() : popDialog()));
watch(showSettings, (value) => (value ? pushDialog() : popDialog()));

watch(
  () => admin.pendingWorkForm,
  (name) => {
    if (!name) return;
    const existing = admin.works.find((w) => w.Name === name);
    if (existing) selectWork(existing);
    else startNew(name);
  },
  { immediate: true },
);
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <div class="w-80 min-w-80 flex flex-col gap-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div
            :class="[
              'size-11 min-w-11 rounded-lg flex items-center justify-center ring-1',
              theme.grayscale
                ? 'bg-white/10 text-white ring-white/20'
                : 'bg-main/10 text-main ring-main/20',
            ]"
          >
            <GarageIcon class="size-5" />
          </div>
          <div class="min-w-0">
            <h1 class="text-lg font-bold leading-4">GARAGENS</h1>
            <span class="text-xs text-white/40 font-bold leading-4">
              GERENCIAMENTO DE FROTA
            </span>
          </div>
        </div>
        <IconButton
          :icon="SettingsIcon"
          tooltip="Configurações"
          @click="showSettings = true"
        />
      </div>

      <SearchInput v-model="workSearch" placeholder="Buscar..." />
      <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
        <Empty
          v-if="sortedWorks.length === 0"
          :text="
            admin.works.length
              ? 'Tente outra busca ou crie uma nova.'
              : 'Nenhuma categoria criada ainda.'
          "
        />
        <div v-else class="space-y-2">
          <button
            v-for="work in sortedWorks"
            :key="work.Name"
            type="button"
            :class="[
              'w-full flex items-center gap-2 py-3 px-4 rounded-md text-left ring-1 transition',
              selected && !isNew && selected.Name === work.Name
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            @click="selectWork(work)"
          >
            <span class="min-w-0 flex flex-col gap-0.5">
              <p class="truncate">{{ work.Name }}</p>
              <p class="text-xs opacity-50">
                {{ (work.Models || []).length }} modelos
              </p>
            </span>
            <span
              class="ml-auto text-xs font-bold px-2 py-0.5 rounded-full bg-white/10 opacity-70"
            >
              {{ usageCount(work.Name) }}
            </span>
          </button>
        </div>
      </div>
      <button
        type="button"
        :class="[
          'w-full rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold p-3',
          theme.grayscale
            ? 'bg-white text-from hover:bg-neutral-300'
            : 'bg-main text-mainText hover:bg-mainHover',
        ]"
        @click="startNew()"
      >
        <Plus class="size-4 min-w-4" />
        <span>Adicionar</span>
      </button>
    </div>

    <section class="flex-1 flex flex-col gap-4 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="selected" class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            {{ isNew ? "NOVA CATEGORIA" : "CATEGORIA" }}
          </span>
          <h2 class="text-2xl font-semibold">
            {{ formName || "Editar categoria" }}
          </h2>
          <p class="text-white/40 text-sm">
            Defina o nome e os modelos desta frota de trabalho.
          </p>
        </div>
        <div v-else />

        <nav class="flex items-center gap-2 shrink-0">
          <button
            v-for="tab in TABS"
            :key="tab.key"
            type="button"
            :class="[
              'flex items-center gap-2 py-2.5 px-4 rounded-md text-sm font-bold transition-colors',
              admin.screen === tab.key
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'text-white/50 bg-white/5 hover:bg-white/10 hover:text-white',
            ]"
            @click="admin.screen = tab.key"
          >
            <component :is="tab.icon" class="size-4 min-w-4" />
            <span>{{ tab.label }}</span>
          </button>
        </nav>
      </div>

      <template v-if="selected">
        <div class="flex-none">
          <Input v-model="formName" label="Nome da categoria" :max="60" />
        </div>

        <div class="flex-none">
          <SearchInput
            v-model="catalogSearch"
            placeholder="Buscar por nome, marca, classe ou modelo..."
          />
        </div>

        <div
          class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-1"
        >
          <div
            v-if="catalogLoading"
            class="size-full flex items-center justify-center gap-3 text-white/40 text-sm"
          >
            <Spinner class="size-5 min-w-5" />
            <span>Carregando catálogo...</span>
          </div>
          <Empty
            v-else-if="filteredCatalog.length === 0"
            text="Nenhum veículo encontrado."
          />
          <template v-else>
            <div class="grid grid-cols-3 gap-2">
              <div
                v-for="vehicle in filteredCatalog"
                :key="vehicle.Model"
                :class="[
                  'flex items-center gap-2.5 py-3 px-4 rounded-md ring-1 cursor-pointer transition-colors',
                  formModels.includes(vehicle.Model)
                    ? theme.grayscale
                      ? 'ring-white/25 bg-white/10'
                      : 'ring-main/25 bg-main/5'
                    : 'ring-white/5 bg-white/5 hover:bg-white/10',
                ]"
                @click="toggleModel(vehicle.Model)"
              >
                <span
                  :class="[
                    'size-7 min-w-7 rounded flex items-center justify-center',
                    formModels.includes(vehicle.Model)
                      ? theme.grayscale
                        ? 'text-white bg-white/10'
                        : 'text-main bg-main/10'
                      : 'text-white/50 bg-white/5',
                  ]"
                >
                  <Car class="size-4" />
                </span>
                <span class="min-w-0 flex flex-col gap-0.5">
                  <strong class="text-sm truncate block">{{ vehicle.Name }}</strong>
                  <small class="text-xs text-white/40 truncate block">
                    {{ vehicle.Brand || vehicle.Model
                    }}{{ vehicle.Class ? ` — ${vehicle.Class}` : "" }}
                  </small>
                </span>
                <div
                  :class="[
                    'ml-auto size-5 min-w-5 flex items-center justify-center ring-1 rounded-md transition',
                    formModels.includes(vehicle.Model)
                      ? theme.grayscale
                        ? 'bg-white text-from'
                        : 'bg-main text-mainText'
                      : 'ring-white/10 bg-white/5',
                  ]"
                >
                  <CheckSmall
                    :class="[
                      'size-3.5 transition-opacity',
                      { 'opacity-0': !formModels.includes(vehicle.Model) },
                    ]"
                  />
                </div>
              </div>
            </div>
            <p
              v-if="!catalogSearch && catalog.length > filteredCatalog.length"
              class="text-xs text-white/30 text-center py-2"
            >
              Mostrando os primeiros {{ filteredCatalog.length }} de
              {{ catalog.length }} — refine a busca para ver mais.
            </p>
          </template>
        </div>

        <div class="flex-none flex items-center justify-between gap-2 mt-4">
          <button
            v-if="!isNew"
            type="button"
            class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold text-red-500 bg-red-500/10 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition-colors"
            @click="showDeleteConfirm = true"
          >
            <Trash class="size-4 min-w-4" />
            <span>Excluir</span>
          </button>
          <div v-else />
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
              @click="backToList"
            >
              Voltar
            </button>
            <button
              type="button"
              :class="[
                'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold transition disabled:opacity-50',
                theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-300'
                  : 'bg-main text-mainText hover:bg-mainHover',
              ]"
              :disabled="saving"
              @click="save"
            >
              {{ saving ? "Salvando" : "Salvar" }}
            </button>
          </div>
        </div>
      </template>

      <Empty
        v-else
        text="Selecione uma categoria na lista ou crie uma nova frota de trabalho."
      >
        <button
          :class="[
            'rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold py-2 px-4',
            theme.grayscale
              ? 'bg-white text-from hover:bg-neutral-300'
              : 'bg-main text-mainText hover:bg-mainHover',
          ]"
          @click="startNew()"
        >
          <Plus class="size-4 min-w-4" />
          <span>Adicionar</span>
        </button>
      </Empty>
    </section>

    <Dialog
      :show="showDeleteConfirm"
      title="Excluir categoria"
      :icon="Trash"
      confirm-text="Excluir"
      :loading="deleting"
      @close="showDeleteConfirm = false"
      @confirm="deleteCategory"
    >
      <p class="text-sm text-white/60 text-center">
        Excluir "{{ selected?.Name }}"? Garagens que ainda usam essa categoria
        impedem a exclusão — reatribua-as antes de tentar novamente.
      </p>
    </Dialog>

    <SettingsDialog :show="showSettings" @close="showSettings = false" />
  </div>
</template>
