<script setup>
import { theme } from "@stores/theme";
import { vTooltip } from "@/directives/tooltip";

const props = defineProps({
  tooltip: { type: String, required: false },
  disabled: { type: Boolean, default: false },
  default: { type: Boolean, default: false },
  icon: { type: [Object, Function], required: true },
});
</script>

<template>
  <button
    v-tooltip="props.tooltip"
    class="rounded-md size-10 flex items-center justify-center transition-colors disabled:bg-from/80 disabled:text-white/50"
    :class="[
      theme.grayscale
        ? 'bg-white/10 hover:bg-white hover:text-black'
        : 'bg-main/10 text-main hover:bg-main hover:text-mainText',
      props.default || props.disabled ? 'cursor-default' : 'cursor-pointer',
    ]"
    :disabled="props.disabled"
  >
    <component :is="props.icon" class="size-4" />
  </button>
</template>
