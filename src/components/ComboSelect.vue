<script setup>
/**
 * Combobox leve: texto livre (permite "criar" um valor novo) + sugestões
 * filtradas de `options`. Usado pelo campo "Categoria" do formulário de
 * garagem — sem dependência de bibliotecas externas (sem @vueuse/core).
 *
 * O dropdown é teleportado para <body> e posicionado via getBoundingClientRect
 * (mesmo padrão do Select.vue/Dropdown.vue do doors) em vez de renderizado
 * `absolute` dentro do próprio formulário. Isso evita dois problemas reais:
 *  1. A aba "Configuração" tem `overflow-y-auto`, que corta qualquer filho
 *     absolutamente posicionado que ultrapasse a área visível.
 *  2. Cada campo do formulário é filho direto de `.stagger`, que anima
 *     `transform` com `animation-fill-mode: both` — isso cria uma stacking
 *     context isolada por campo (transform != none sempre cria uma, mesmo
 *     "parado" em translateY(0)). Como resultado, o `z-index` do dropdown só
 *     valia dentro do próprio wrapper do campo "Categoria": os campos
 *     seguintes ("Interação", "Marker", "Zona"...), sendo stacking contexts
 *     irmãs mais adiante no DOM, eram pintados por cima — e como os
 *     containers desses campos usam fundo quase transparente
 *     (`bg-white/[0.025]`), o texto do dropdown "vazava" por trás deles,
 *     dando a impressão de sobreposição/transparência fantasma.
 * Teleportar para <body> com z-index alto escapa de qualquer stacking
 * context de ancestral, igual ao doors.
 */
import {
  ref,
  computed,
  inject,
  nextTick,
  onMounted,
  onBeforeUnmount,
  watch,
} from "vue";
import { theme } from "@stores/theme";
import Container from "./Container.vue";
import ChevronDown from "@icons/ChevronDown.vue";

const props = defineProps({
  label: {},
  modelValue: { default: "" },
  options: { default: () => [] },
  placeholder: { default: "Selecione ou digite..." },
  createLabel: {
    type: Function,
    default: (value) => `Criar nova categoria "${value}"`,
  },
  disabled: { type: Boolean, default: false },
  compact: { type: Boolean, default: false },
  allowCreate: { type: Boolean, default: true },
  selectOnly: { type: Boolean, default: false },
});
const emit = defineEmits(["update:modelValue"]);

const isOpen = ref(false);
const query = ref("");
const rootRef = ref(null);
const dropdownRef = ref(null);
const styles = ref({});
const dropUp = ref(false);
// Elementos a ignorar no "clique fora" do Dialog pai, caso este combobox
// seja usado dentro de um <Dialog> (o Dialog já expõe essa lista via provide).
const dialogIgnore = inject("dialogIgnore", []);

const filtered = computed(() => {
  const search = query.value.toLowerCase().trim();
  return props.options.filter(
    (option) => !search || option.toLowerCase().includes(search),
  );
});
const canCreate = computed(() => {
  if (!props.allowCreate || props.selectOnly) return false;
  const value = query.value.trim();
  return value && !props.options.some((option) => option === value);
});

const MARGIN = 16;
const PREFERRED_HEIGHT = 224; // = max-h-56

function updatePosition() {
  if (!rootRef.value) return;
  const rect = rootRef.value.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom - MARGIN;
  const spaceAbove = rect.top - MARGIN;
  // Perto do fim da lista/painel: se não há espaço suficiente embaixo mas há
  // mais espaço em cima, abre para cima em vez de ficar cortado.
  dropUp.value = spaceBelow < 180 && spaceAbove > spaceBelow;
  const available = dropUp.value ? spaceAbove : spaceBelow;
  const maxHeight = Math.max(120, Math.min(PREFERRED_HEIGHT, available));
  styles.value = dropUp.value
    ? {
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        bottom: `${window.innerHeight - rect.top + 8}px`,
        maxHeight: `${maxHeight}px`,
      }
    : {
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        top: `${rect.bottom + 8}px`,
        maxHeight: `${maxHeight}px`,
      };
}

async function open() {
  if (props.disabled) return;
  query.value = props.modelValue || "";
  isOpen.value = true;
  await nextTick();
  updatePosition();
}
function close() {
  isOpen.value = false;
}
function selectOption(option) {
  emit("update:modelValue", option);
  close();
}
function applyTyped() {
  emit("update:modelValue", query.value.trim());
  close();
}
function onInput(event) {
  query.value = event.target.value;
  if (!isOpen.value) open();
}
function closeOnEscape(event) {
  close();
  event.target.blur();
}
function onMouseDown(event) {
  if (!isOpen.value || !(event.target instanceof Node)) return;
  if (rootRef.value?.contains(event.target)) return;
  if (dropdownRef.value?.contains(event.target)) return;
  applyTyped();
}
function onReposition(event) {
  if (!isOpen.value) return;
  if (event?.target instanceof Node && dropdownRef.value?.contains(event.target))
    return;
  updatePosition();
}

onMounted(() => {
  document.addEventListener("mousedown", onMouseDown);
  window.addEventListener("resize", onReposition);
  document.addEventListener("scroll", onReposition, true);
});
onBeforeUnmount(() => {
  document.removeEventListener("mousedown", onMouseDown);
  window.removeEventListener("resize", onReposition);
  document.removeEventListener("scroll", onReposition, true);
  const el = dropdownRef.value;
  if (el) {
    const i = dialogIgnore.indexOf(el);
    if (i !== -1) dialogIgnore.splice(i, 1);
  }
});

watch(isOpen, async (value) => {
  await nextTick();
  const el = dropdownRef.value;
  if (!el) return;
  if (value) {
    dialogIgnore.push(el);
    updatePosition();
  } else {
    const i = dialogIgnore.indexOf(el);
    if (i !== -1) dialogIgnore.splice(i, 1);
  }
});
</script>

<template>
  <div ref="rootRef" class="w-full relative">
    <Container
      :class="[
        'relative z-0 w-full transition',
        compact ? 'px-4 py-2.5' : 'pl-5 pt-7 pb-3',
        isOpen ? (theme.grayscale ? '!ring-white' : '!ring-main') : '',
        disabled ? 'opacity-50' : '',
      ]"
      @click="open"
    >
      <label
        v-if="!compact"
        class="absolute top-3 left-5 text-white/50 text-xs pointer-events-none"
      >
        {{ label }}
      </label>
      <div
        v-if="selectOnly"
        class="w-full pr-8 truncate text-sm"
      >
        {{ modelValue || placeholder }}
      </div>
      <input
        v-else
        :value="isOpen ? query : modelValue || ''"
        :placeholder="placeholder"
        :disabled="disabled"
        :class="['w-full pr-8 bg-transparent placeholder:text-white/50', compact ? 'text-sm' : '']"
        @focus="open"
        @input="onInput"
        @keydown.enter.prevent="applyTyped"
        @keydown.escape.prevent="closeOnEscape"
      />
      <div
        class="absolute inset-y-0 right-0 flex items-center pr-5 pointer-events-none"
      >
        <ChevronDown class="size-4 text-white/50" />
      </div>
    </Container>
    <Transition name="fade-down">
      <Teleport v-if="isOpen" to="body">
        <div
          ref="dropdownRef"
          :style="styles"
          class="fixed z-[9999] bg-from ring-1 ring-white/10 shadow-lg rounded-lg p-2 space-y-0.5 overflow-hidden overflow-y-auto scrollbar-hide"
        >
          <div
            v-for="option in filtered"
            :key="option"
            class="rounded py-1.5 px-3 cursor-pointer ring-1 transition truncate text-sm"
            :class="
              option === modelValue
                ? theme.grayscale
                  ? 'bg-white text-from ring-white'
                  : 'bg-main ring-main text-mainText'
                : 'text-white/60 ring-transparent hover:bg-white/10 hover:text-white'
            "
            @mousedown.prevent="selectOption(option)"
          >
            {{ option }}
          </div>
          <div
            v-if="filtered.length === 0 && !canCreate"
            class="py-3 px-3 text-sm text-white/40 text-center"
          >
            Nenhuma categoria encontrada.
          </div>
          <div
            v-if="canCreate"
            class="rounded py-1.5 px-3 cursor-pointer ring-1 ring-white/10 text-sm text-white/50 hover:text-white hover:bg-white/5 transition"
            @mousedown.prevent="applyTyped"
          >
            {{ createLabel(query.trim()) }}
          </div>
        </div>
      </Teleport>
    </Transition>
  </div>
</template>
