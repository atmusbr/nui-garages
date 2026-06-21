import { nextTick } from "vue";

async function showTooltip(el) {
  if (!el._tooltipInstance) return;
  const { tooltip } = el._tooltipInstance;
  tooltip.style.opacity = "1";
  await nextTick();

  const elRect = el.getBoundingClientRect();
  const tipRect = tooltip.getBoundingClientRect();
  let left = elRect.left + elRect.width / 2 - tipRect.width / 2;
  let top = elRect.top - tipRect.height - 8;

  if (left < 8) left = 8;
  if (left + tipRect.width > window.innerWidth - 8) {
    left = window.innerWidth - tipRect.width - 8;
  }
  if (top < 8) top = elRect.bottom + 8;

  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
}

function hideTooltip(el) {
  if (!el._tooltipInstance) return;
  const { tooltip, timeoutId } = el._tooltipInstance;
  if (timeoutId) {
    clearTimeout(timeoutId);
    el._tooltipInstance.timeoutId = null;
  }
  tooltip.style.opacity = "0";
}

function createTooltipEl(text) {
  const tooltip = document.createElement("div");
  tooltip.className =
    "fixed z-[9999] px-3 py-1 text-sm text-white bg-from/90 ring-1 ring-white/10 rounded-md whitespace-nowrap pointer-events-none opacity-0 transition-opacity duration-200";
  tooltip.textContent = text;
  document.body.appendChild(tooltip);
  return tooltip;
}

/**
 * Diretiva de tooltip leve, sem dependências externas.
 * Uso: `v-tooltip="'Texto'"` ou `v-tooltip="{ text: 'Texto', delay: 50 }"`.
 */
export const vTooltip = {
  mounted(el, binding) {
    const options =
      typeof binding.value === "string"
        ? { text: binding.value, delay: 50 }
        : { delay: 50, ...binding.value };
    if (!options.text) return;

    const tooltip = createTooltipEl(options.text);

    const onEnter = () => {
      if (el._tooltipInstance?.timeoutId) {
        clearTimeout(el._tooltipInstance.timeoutId);
      }
      el._tooltipInstance.timeoutId = window.setTimeout(
        () => showTooltip(el),
        options.delay,
      );
    };
    const onLeave = () => hideTooltip(el);

    el.addEventListener("mouseenter", onEnter);
    el.addEventListener("mouseleave", onLeave);

    el._tooltipInstance = {
      tooltip,
      timeoutId: null,
      cleanup: () => {
        el.removeEventListener("mouseenter", onEnter);
        el.removeEventListener("mouseleave", onLeave);
        if (tooltip.parentNode) document.body.removeChild(tooltip);
        if (el._tooltipInstance?.timeoutId) {
          clearTimeout(el._tooltipInstance.timeoutId);
        }
      },
    };
  },
  updated(el, binding) {
    if (!el._tooltipInstance) return;
    const options =
      typeof binding.value === "string"
        ? { text: binding.value }
        : { ...binding.value };
    el._tooltipInstance.tooltip.textContent = options.text;
  },
  unmounted(el) {
    if (el._tooltipInstance) {
      el._tooltipInstance.cleanup();
      delete el._tooltipInstance;
    }
  },
};
