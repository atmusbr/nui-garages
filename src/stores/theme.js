import { ref } from "vue";

/**
 * Estado reativo de tema, compartilhado por toda a aplicação.
 * Preenchido por `registerTheme` (cores dinâmicas, moeda, escala de cinza e o
 * toggle `shadow` do fundo decorativo).
 */
export const theme = ref({
  currency: "$",
  shadow: true,
  grayscale: false,
  groups: {},
});
