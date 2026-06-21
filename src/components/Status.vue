<script setup>
import { theme } from "@stores/theme";

defineProps({
  label: { type: String, required: true },
  percentage: { type: Number, required: true },
});
</script>

<template>
  <div class="space-y-1">
    <p>{{ label }}</p>
    <div class="w-full h-1 rounded-full overflow-hidden bg-white/5">
      <div
        class="h-full rounded-full"
        :class="theme.grayscale ? 'bg-white' : 'bg-main'"
        :style="{ width: percentage + '%' }"
      ></div>
    </div>
  </div>
</template>
