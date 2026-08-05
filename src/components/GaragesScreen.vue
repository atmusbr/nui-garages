<script setup>
/**
 * Tela "Garagens" do painel admin: lista + formulário com sub-abas
 * Configuração/Usuários/Grupos/Origem — mesmo padrão de crafting/
 * StationsScreen.vue e ModesScreen.vue (casca fina em AdminPanel.vue,
 * telas cheias lendo/escrevendo o singleton @stores/admin).
 */
import { computed, reactive, ref, watch } from "vue";
import Empty from "@components/Empty.vue";
import Input from "@components/Input.vue";
import ComboSelect from "@components/ComboSelect.vue";
import Dialog from "@components/Dialog.vue";
import SearchInput from "@components/SearchInput.vue";
import ActionButton from "@components/ActionButton.vue";
import IconButton from "@components/IconButton.vue";
import SettingsDialog from "@components/SettingsDialog.vue";
import SettingsIcon from "@icons/Settings.vue";
import CheckSmall from "@icons/CheckSmall.vue";
import Location from "@icons/Location.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import GarageIcon from "@icons/Garage.vue";
import Car from "@icons/Car.vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme } from "@stores/theme";
import {
  admin,
  upsertGarage,
  removeGarageLocal,
  pushDialog,
  popDialog,
} from "@stores/admin";

const TABS = [
  { key: "garages", label: "Garagens", icon: GarageIcon },
  { key: "frotas", label: "Frotas", icon: Car },
];

const emit = defineEmits(["open-works"]);

const newForm = () => ({
  Id: null,
  Name: "",
  Category: "",
  Coords: null,
  Marker: null,
  InteractionDistance: 1.25,
  Spawns: [],
  Origin: "World",
  PropertyName: null,
  Groups: [],
  Passports: [],
});

const editing = ref(false);
const selectedId = ref();
const garageSearch = ref("");
const groupSearch = ref("");
const passportSearch = ref("");
const passport = ref("");
const activeTab = ref("config");
const form = reactive(newForm());
const saving = ref(false);
const showAddUser = ref(false);
const addingUser = ref(false);
const showDelete = ref(false);
const showSettings = ref(false);
const formKey = ref(0);

const markerText = computed({
  get: () =>
    form.Marker === null || form.Marker === undefined ? "" : String(form.Marker),
  set: (value) => {
    const num = Number(value);
    form.Marker = value === "" || Number.isNaN(num) ? null : num;
  },
});

const filteredGarages = computed(() => {
  const search = garageSearch.value.toLowerCase().trim();
  return admin.garages.filter(
    (garage) =>
      !search ||
      garage.Name.toLowerCase().includes(search) ||
      String(garage.Id).includes(search) ||
      (garage.Category || "").toLowerCase().includes(search),
  );
});

const groupName = (group) => theme.value.groups?.[group]?.Name || group;
const allGroups = computed(() =>
  Object.keys(theme.value.groups || {}).sort((a, b) =>
    groupName(a).toLowerCase().localeCompare(groupName(b).toLowerCase()),
  ),
);
const filteredGroups = computed(() => {
  const search = groupSearch.value.toLowerCase().trim();
  return allGroups.value.filter(
    (group) =>
      !search ||
      group.toLowerCase().includes(search) ||
      groupName(group).toLowerCase().includes(search),
  );
});
const filteredPassports = computed(() => {
  const search = passportSearch.value.toLowerCase().trim();
  return form.Passports.filter(
    (user) =>
      !search ||
      String(user.Passport).includes(search) ||
      user.Name.toLowerCase().includes(search),
  );
});
const tabs = computed(() => [
  { key: "config", label: "Configuração" },
  { key: "passports", label: "Usuários", count: form.Passports.length },
  { key: "groups", label: "Grupos", count: form.Groups.length },
  { key: "origin", label: "Origem" },
]);

const workNames = computed(() =>
  [...admin.works].map((w) => w.Name).sort((a, b) => a.localeCompare(b)),
);
const categoryMissing = computed(
  () => !!form.Category && !admin.works.some((w) => w.Name === form.Category),
);

function setForm(value) {
  Object.assign(form, newForm(), value || {}, {
    Coords: value?.Coords ? { ...value.Coords } : null,
    Spawns: [...(value?.Spawns || [])].map((spawn) => ({ ...spawn })),
    Groups: [...(value?.Groups || [])],
    Passports: [...(value?.Passports || [])],
  });
  selectedId.value = value?.Id ?? undefined;
  editing.value = true;
  activeTab.value = "config";
  formKey.value++;
}

function cancel() {
  Object.assign(form, newForm());
  selectedId.value = undefined;
  editing.value = false;
  activeTab.value = "config";
}

async function selectZone() {
  await fetchNui("SelectGarageZone", JSON.parse(JSON.stringify(form)));
}

async function addSpawn() {
  // Sessão contínua no mundo: fecha a NUI e deixa o admin posicionar quantas
  // vagas quiser (mostrando as já existentes) até finalizar/cancelar — só
  // então a NUI reabre com o form atualizado (via AdminOpen).
  await fetchNui("SelectGarageSpawns", JSON.parse(JSON.stringify(form)));
}

async function save() {
  if (!form.Name.trim())
    return notify({
      type: "vermelho",
      title: "Atenção",
      text: "Informe o nome da garagem.",
    });
  if (!form.Coords) {
    activeTab.value = "config";
    return notify({
      type: "vermelho",
      title: "Atenção",
      text: "Selecione a localização (zona) da garagem no mapa.",
    });
  }

  saving.value = true;
  try {
    const response = await fetchNui(
      "SaveGarage",
      JSON.parse(JSON.stringify(form)),
    );
    if (!response?.Success)
      return notify({
        type: "vermelho",
        title: "Atenção",
        text: response?.Message || "Não foi possível salvar.",
      });

    upsertGarage(response.Garage);
    setForm(response.Garage);
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
  } finally {
    saving.value = false;
  }
}

async function removeGarage() {
  if (
    form.Id &&
    (await fetchNui("DeleteGarage", {
      Id: form.Id,
    }))
  ) {
    removeGarageLocal(form.Id);
    showDelete.value = false;
    cancel();
    notify({
      type: "verde",
      title: "Tudo certo",
      text: "Garagem excluída.",
    });
  }
}

async function goToGarage() {
  if (
    form.Id &&
    !(await fetchNui("GoToGarage", {
      Id: form.Id,
    }))
  )
    notify({
      type: "vermelho",
      title: "Atenção",
      text: "Não foi possível localizar a garagem.",
    });
}

function openAddUser() {
  passport.value = "";
  showAddUser.value = true;
}

async function addUser() {
  if (addingUser.value) return;
  const id = Number.parseInt(passport.value);
  if (!id || id < 1)
    return notify({
      type: "vermelho",
      title: "Atenção",
      text: "Digite um passaporte válido.",
    });
  if (form.Passports.some((user) => user.Passport === id)) {
    showAddUser.value = false;
    return notify({
      type: "amarelo",
      title: "Atenção",
      text: "Este usuário já foi adicionado.",
    });
  }

  addingUser.value = true;
  try {
    const user = await fetchNui("PlayerName", { Passport: id });
    if (!user)
      return notify({
        type: "vermelho",
        title: "Atenção",
        text: "Nenhum usuário encontrado com esse passaporte.",
      });
    form.Passports.push(user);
    showAddUser.value = false;
  } finally {
    addingUser.value = false;
  }
}

function toggleGroup(group) {
  const index = form.Groups.indexOf(group);
  if (index >= 0) form.Groups.splice(index, 1);
  else form.Groups.push(group);
}

function openWorks(initialName = "") {
  emit("open-works", initialName);
}

watch(showDelete, (value) => (value ? pushDialog() : popDialog()));
watch(showAddUser, (value) => (value ? pushDialog() : popDialog()));
watch(showSettings, (value) => (value ? pushDialog() : popDialog()));

watch(
  () => admin.pendingGarageForm,
  (value) => {
    if (value) setForm(value);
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

      <SearchInput v-model="garageSearch" placeholder="Buscar..." />
      <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
        <Empty
          v-if="filteredGarages.length === 0"
          text="Tente outra busca ou crie uma nova."
        />
        <div v-else class="space-y-2">
          <button
            v-for="garage in filteredGarages"
            :key="garage.Id"
            :class="[
              'w-full flex items-center gap-2 py-3 px-4 rounded-md text-left ring-1 transition',
              selectedId === garage.Id
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            :disabled="selectedId === garage.Id"
            @click="setForm(garage)"
          >
            <span class="min-w-0 flex flex-col gap-0.5">
              <p class="truncate">{{ garage.Name }}</p>
              <p class="text-xs opacity-50">
                #{{ String(garage.Id).padStart(3, "0") }} ·
                {{ garage.Spawns.length }}
                {{ garage.Spawns.length === 1 ? "vaga" : "vagas" }}
              </p>
            </span>
            <span
              v-if="garage.Category"
              class="ml-auto max-w-[6rem] truncate text-[0.65rem] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-white/10 opacity-70"
            >
              {{ garage.Category }}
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
        @click="setForm()"
      >
        <Plus class="size-4 min-w-4" />
        <span>Adicionar</span>
      </button>
    </div>

    <section class="flex-1 flex flex-col gap-4 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="editing" class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            {{
              form.Id
                ? `GARAGEM #${String(form.Id).padStart(3, "0")}`
                : "NOVA CONFIGURAÇÃO"
            }}
          </span>
          <h2 class="text-2xl font-semibold">
            {{ form.Id ? form.Name || "Editar garagem" : "Criar garagem" }}
          </h2>
          <p class="text-white/40 text-sm">
            {{
              form.Id
                ? "Atualize a zona, as vagas e os acessos desta garagem."
                : "Defina a garagem, a zona, as vagas e quem poderá acessá-la."
            }}
          </p>
        </div>
        <div v-else />

        <div class="flex items-center gap-3 shrink-0">
          <span
            v-if="editing && form.Origin === 'Property'"
            class="flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wide ring-1 text-indigo-400 bg-indigo-500/10 ring-indigo-500/20"
          >
            <i class="size-1.5 rounded-full bg-current" />
            Propriedade
          </span>

          <nav class="flex items-center gap-2">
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
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div
          v-if="editing"
          :key="formKey"
          class="stagger flex-1 flex flex-col gap-4 overflow-hidden"
        >
          <nav class="flex-none flex gap-6 border-b border-white/5">
            <button
              v-for="tab in tabs"
              :key="tab.key"
              :class="[
                'relative flex items-center gap-2 py-3 text-sm font-bold transition-colors',
                activeTab === tab.key
                  ? 'text-white'
                  : 'text-white/40 hover:text-white/70',
              ]"
              @click="activeTab = tab.key"
            >
              {{ tab.label }}
              <b
                v-if="tab.count !== undefined"
                class="min-w-5 px-1.5 py-0.5 rounded-full bg-white/5 text-xs text-white/50"
              >
                {{ tab.count }}
              </b>
              <span
                v-if="activeTab === tab.key"
                :class="[
                  'absolute left-0 right-0 -bottom-px h-0.5',
                  theme.grayscale ? 'bg-white' : 'bg-main',
                ]"
              />
            </button>
          </nav>

          <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
            <div v-if="activeTab === 'config'" class="stagger space-y-6">
              <Input
                v-model="form.Name"
                label="Nome da garagem"
                :max="80"
                placeholder="Ex.: Garagem da delegacia"
              />
              <div class="space-y-2">
                <ComboSelect
                  v-model="form.Category"
                  label="Categoria (vazio = garagem comum)"
                  placeholder="Ex.: Polícia, Hospital..."
                  :options="workNames"
                />
                <div
                  v-if="categoryMissing"
                  class="flex items-center justify-between gap-3 py-3 px-4 rounded-md ring-1 ring-amber-500/20 bg-amber-500/10 text-amber-400 text-xs"
                >
                  <span>
                    Esta categoria ainda não tem modelos configurados em
                    Frotas de trabalho.
                  </span>
                  <button
                    type="button"
                    class="font-bold underline underline-offset-2 hover:text-amber-300 shrink-0"
                    @click="openWorks(form.Category)"
                  >
                    Configurar agora
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <Input
                  v-model="form.InteractionDistance"
                  label="Interação (distância)"
                  number
                  step="0.05"
                />
                <Input
                  v-model="markerText"
                  label="Marker (opcional)"
                  number
                  step="1"
                />
              </div>

              <div
                class="flex items-center justify-between gap-4 border-b border-white/10 pb-2"
              >
                <p class="text-lg font-semibold text-white/50">Zona</p>
                <button
                  type="button"
                  :class="[
                    'py-2 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                    theme.grayscale
                      ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                      : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                  ]"
                  @click="selectZone"
                >
                  <Location class="size-4 min-w-4" />
                  <span>{{ form.Coords ? "Reposicionar no mapa" : "Selecionar no mapa" }}</span>
                </button>
              </div>
              <div
                class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
              >
                <span class="text-sm text-white/70">
                  <template v-if="form.Coords">
                    {{ Number(form.Coords.x).toFixed(2) }},
                    {{ Number(form.Coords.y).toFixed(2) }},
                    {{ Number(form.Coords.z).toFixed(2) }}
                  </template>
                  <template v-else>
                    <span class="text-white/40">Zona não definida.</span>
                  </template>
                </span>
              </div>

              <div
                class="flex items-center justify-between gap-4 border-b border-white/10 pb-2"
              >
                <p class="text-lg font-semibold text-white/50">
                  Vagas de veículo
                </p>
                <button
                  type="button"
                  :class="[
                    'py-2 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                    theme.grayscale
                      ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-mainText'
                      : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                  ]"
                  @click="addSpawn"
                >
                  <Plus class="size-4 min-w-4" />
                  <span>{{ form.Spawns.length ? "Reposicionar/adicionar vagas" : "Posicionar vagas" }}</span>
                </button>
              </div>

              <div v-if="form.Spawns.length" class="grid grid-cols-3 gap-2">
                <div
                  v-for="(spawn, index) in form.Spawns"
                  :key="`${spawn.x}-${spawn.y}-${index}`"
                  class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
                >
                  <span
                    :class="[
                      'size-6 min-w-6 rounded flex items-center justify-center text-xs font-extrabold',
                      theme.grayscale
                        ? 'text-white bg-white/10'
                        : 'text-main bg-main/10',
                    ]"
                  >
                    {{ index + 1 }}
                  </span>
                  <div class="min-w-0">
                    <p class="text-sm font-semibold">Vaga {{ index + 1 }}</p>
                    <p class="text-xs text-white/40 truncate">
                      {{ Number(spawn.x).toFixed(2) }},
                      {{ Number(spawn.y).toFixed(2) }},
                      {{ Number(spawn.z).toFixed(2) }},
                      {{ Number(spawn.Heading).toFixed(2) }}
                    </p>
                  </div>
                  <ActionButton
                    type="destroy"
                    class="ml-auto"
                    @click="form.Spawns.splice(index, 1)"
                  />
                </div>
              </div>
              <Empty
                v-else
                text="Nenhuma vaga cadastrada — o veículo será entregue na zona."
              />
            </div>

            <div
              v-else-if="activeTab === 'passports'"
              class="stagger flex flex-col gap-5 size-full"
            >
              <div class="w-full flex items-center gap-2">
                <div class="flex-1">
                  <SearchInput
                    v-model="passportSearch"
                    placeholder="Buscar por nome ou passaporte..."
                  />
                </div>
                <ActionButton
                  type="primary"
                  size="md"
                  :icon="Plus"
                  tooltip="Adicionar usuário"
                  @click="openAddUser"
                />
              </div>
              <div
                v-if="filteredPassports.length"
                class="flex-1 grid grid-cols-3 auto-rows-min gap-2"
              >
                <div
                  v-for="user in filteredPassports"
                  :key="user.Passport"
                  class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
                >
                  <span
                    :class="[
                      'size-6 min-w-6 rounded flex items-center justify-center text-xs font-extrabold',
                      theme.grayscale
                        ? 'text-white bg-white/10'
                        : 'text-main bg-main/10',
                    ]"
                  >
                    #
                  </span>
                  <div class="min-w-0">
                    <p class="text-sm font-semibold truncate">
                      {{ user.Name }}
                    </p>
                    <p class="text-xs text-white/40 truncate">
                      {{ user.Passport }}
                    </p>
                  </div>
                  <ActionButton
                    type="destroy"
                    class="ml-auto"
                    @click="
                      form.Passports = form.Passports.filter(
                        (item) => item.Passport !== user.Passport,
                      )
                    "
                  />
                </div>
              </div>
              <Empty
                v-else
                class="flex-1"
                :text="
                  form.Passports.length
                    ? 'Nenhum usuário encontrado na busca.'
                    : 'O acesso ainda pode ser concedido por grupo.'
                "
              />
            </div>

            <div v-else-if="activeTab === 'groups'" class="stagger space-y-5">
              <SearchInput
                v-model="groupSearch"
                placeholder="Buscar grupo..."
              />
              <div class="grid grid-cols-3 gap-2">
                <div
                  v-for="group in filteredGroups"
                  :key="group"
                  :class="[
                    'flex items-center gap-2.5 py-3 px-5 rounded-md ring-1 cursor-pointer transition-colors',
                    form.Groups.includes(group)
                      ? theme.grayscale
                        ? 'ring-white/25 bg-white/10'
                        : 'ring-main/25 bg-main/5'
                      : 'ring-white/5 bg-white/5 hover:bg-white/10',
                  ]"
                  @click="toggleGroup(group)"
                >
                  <span
                    :class="[
                      'size-7 min-w-7 rounded flex items-center justify-center text-xs font-extrabold',
                      form.Groups.includes(group)
                        ? theme.grayscale
                          ? 'text-white bg-white/10'
                          : 'text-main bg-main/10'
                        : 'text-white/50 bg-white/5',
                    ]"
                  >
                    {{
                      groupName(group)
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((word) => word[0])
                        .join("")
                        .toUpperCase()
                    }}
                  </span>
                  <span class="min-w-0 flex flex-col gap-0.5">
                    <strong class="text-sm truncate block">
                      {{ groupName(group) }}
                    </strong>
                    <small class="text-xs text-white/40 truncate block">
                      {{ group }}
                    </small>
                  </span>
                  <div
                    :class="[
                      'ml-auto size-5 min-w-5 flex items-center justify-center ring-1 rounded-md transition',
                      form.Groups.includes(group)
                        ? theme.grayscale
                          ? 'bg-white text-from'
                          : 'bg-main text-mainText'
                        : 'ring-white/10 bg-white/5',
                    ]"
                  >
                    <CheckSmall
                      :class="[
                        'size-3.5 transition-opacity',
                        { 'opacity-0': !form.Groups.includes(group) },
                      ]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="stagger space-y-4">
              <div class="flex items-center gap-3">
                <span
                  :class="[
                    'flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wide ring-1',
                    form.Origin === 'Property'
                      ? 'text-indigo-400 bg-indigo-500/10 ring-indigo-500/20'
                      : 'text-white/60 bg-white/5 ring-white/10',
                  ]"
                >
                  <i class="size-1.5 rounded-full bg-current" />
                  {{ form.Origin === "Property" ? "Propriedade" : "Mundo" }}
                </span>
              </div>
              <p v-if="form.Origin === 'Property'" class="text-sm text-white/60">
                Esta garagem foi criada automaticamente pelo fluxo de
                imóveis e está vinculada à propriedade
                <strong class="text-white/90">{{ form.PropertyName }}</strong
                >. O vínculo é somente leitura — zona, vagas, grupos e
                usuários continuam editáveis normalmente por aqui.
              </p>
              <p v-else class="text-sm text-white/60">
                Garagem criada e posicionada diretamente pelo painel de
                administração.
              </p>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <button
                v-if="form.Id"
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold text-red-500 bg-red-500/10 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition-colors"
                @click="showDelete = true"
              >
                <Trash class="size-4 min-w-4" />
                <span>Excluir</span>
              </button>
              <button
                v-if="form.Id"
                type="button"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                    : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                ]"
                @click="goToGarage"
              >
                <Location class="size-4 min-w-4" />
                <span>Ir até o local</span>
              </button>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                @click="cancel"
              >
                Cancelar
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
        </div>

        <div v-else class="flex-1">
          <Empty
            class="stagger"
            text="Selecione uma garagem na lista para editar ou crie uma nova configuração."
          >
            <button
              :class="[
                'rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold py-2 px-4',
                theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-300'
                  : 'bg-main text-mainText hover:bg-mainHover',
              ]"
              @click="setForm()"
            >
              <Plus class="size-4 min-w-4" />
              <span>Adicionar</span>
            </button>
          </Empty>
        </div>
      </Transition>
    </section>

    <Dialog
      :show="showDelete"
      title="Excluir garagem"
      :icon="Trash"
      confirm-text="Excluir"
      @close="showDelete = false"
      @confirm="removeGarage"
    >
      <p class="text-sm text-white/60 text-center">
        Excluir "{{ form.Name }}"? A garagem deixará de existir imediatamente
        para todos os jogadores. Essa ação não pode ser desfeita.
      </p>
    </Dialog>

    <Dialog
      :show="showAddUser"
      title="Adicionar usuário"
      :icon="Plus"
      confirm-text="Adicionar"
      :loading="addingUser"
      @close="showAddUser = false"
      @confirm="addUser"
    >
      <div class="space-y-3">
        <p class="text-sm text-white/60 text-center">
          Digite o passaporte do usuário que terá acesso individual a esta
          garagem.
        </p>
        <Input
          v-model="passport"
          label="Passaporte (ID)"
          number
          @keydown.enter.prevent="addUser"
        />
      </div>
    </Dialog>

    <SettingsDialog :show="showSettings" @close="showSettings = false" />
  </div>
</template>
