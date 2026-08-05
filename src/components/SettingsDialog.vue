<script setup>
/**
 * Dialog de "Configurações" globais do resource. Aberto pelo botão de
 * engrenagem no cabeçalho de Garagens/Frotas — mesmo padrão dos painéis de
 * crafting/airdrop/helicrash. Reúne os valores que antes eram constantes em
 * server/config.lua: as porcentagens cobradas/pagas e o intervalo do guardinha.
 *
 * As porcentagens são editadas como inteiro (50 = 50%); o server converte pra
 * fração (0.50) ao aplicar, e o intervalo do guardinha vai em minutos, virando
 * milissegundos do outro lado.
 */
import { reactive, ref, watch } from "vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import SettingsIcon from "@icons/Settings.vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { admin } from "@stores/admin";

const props = defineProps({
  show: { type: Boolean },
});
const emit = defineEmits(["close"]);

const form = reactive({
  SellingPercentage: 50,
  ArrestPercentage: 10,
  TaxPercentage: 15,
  TowServiceMinutes: 120,
});
const saving = ref(false);

watch(
  () => props.show,
  (value) => {
    if (!value) return;
    Object.assign(form, admin.settings);
  },
);

function invalidPercentage(value) {
  const number = Number(value);
  return Number.isNaN(number) || number < 0 || number > 100;
}

async function save() {
  const selling = Number(form.SellingPercentage);
  const arrest = Number(form.ArrestPercentage);
  const tax = Number(form.TaxPercentage);
  const towMinutes = Number(form.TowServiceMinutes);

  if (invalidPercentage(selling)) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe uma porcentagem de venda entre 0 e 100." });
    return;
  }
  if (invalidPercentage(arrest)) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe uma porcentagem de apreensão entre 0 e 100." });
    return;
  }
  if (invalidPercentage(tax)) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe uma porcentagem de IPVA entre 0 e 100." });
    return;
  }
  // O guardinha avisa 3 minutos antes de recolher, então intervalos menores que isso fariam a
  // espera do servidor virar um valor negativo.
  if (Number.isNaN(towMinutes) || towMinutes < 4) {
    notify({
      type: "vermelho",
      title: "Atenção",
      text: "O intervalo do guardinha precisa ser de pelo menos 4 minutos.",
    });
    return;
  }

  saving.value = true;
  try {
    const response = await fetchNui("SaveSettings", {
      SellingPercentage: selling,
      ArrestPercentage: arrest,
      TaxPercentage: tax,
      TowServiceMinutes: towMinutes,
    });
    if (!response?.Success) {
      notify({
        type: "vermelho",
        title: "Atenção",
        text: response?.Message || "Não foi possível salvar as configurações.",
      });
      return;
    }
    admin.settings = response.Settings || admin.settings;
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
    emit("close");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Dialog
    :show="show"
    title="Configurações"
    :icon="SettingsIcon"
    confirm-text="Salvar"
    :loading="saving"
    @close="emit('close')"
    @confirm="save"
  >
    <div class="space-y-5 text-left">
      <div class="grid grid-cols-2 gap-3">
        <Input
          v-model="form.SellingPercentage"
          label="Venda do veículo (%)"
          number
          step="1"
        />
        <Input
          v-model="form.ArrestPercentage"
          label="Liberar apreendido (%)"
          number
          step="1"
        />
      </div>

      <div class="space-y-2">
        <Input v-model="form.TaxPercentage" label="IPVA atrasado (%)" number step="1" />
        <small class="block text-white/40 text-xs px-1">
          Porcentagens sobre o valor de tabela do veículo.
        </small>
      </div>

      <div class="space-y-2">
        <Input
          v-model="form.TowServiceMinutes"
          label="Intervalo do guardinha (min)"
          number
          step="1"
        />
        <small class="block text-white/40 text-xs px-1">
          De quanto em quanto tempo os veículos abandonados são recolhidos. O aviso aos jogadores
          acontece nos 3 minutos finais.
        </small>
      </div>
    </div>
  </Dialog>
</template>
