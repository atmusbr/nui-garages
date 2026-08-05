<script setup>
import PlayerHud from "@components/PlayerHud.vue";
import AdminPanel from "@components/AdminPanel.vue";
</script>

<template>
  <div class="size-full relative">
    <!-- HUD do jogador (lista de veículos da garagem que ele já possui) e o
    painel de administração (CRUD de garagens) são independentes: cada um
    controla sua própria visibilidade e pointer-events internamente e escuta
    suas próprias Actions NUI (HUD: Open/Close · Admin: AdminOpen/AdminClose
    e prefixo Admin*). Ambos se posicionam como overlay absoluto por conta
    própria — este shell só os empilha. -->
    <PlayerHud />
    <AdminPanel />
  </div>
</template>
