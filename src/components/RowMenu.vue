<script setup lang="ts">
import { ref } from 'vue';
import Button from 'primevue/button';
import Menu from 'primevue/menu';
import type { MenuItem } from 'primevue/menuitem';

/** The less-used actions of a table row, by name, behind one button. */
defineProps<{ items: MenuItem[]; label?: string }>();
const menu = ref<InstanceType<typeof Menu> | null>(null);
</script>

<template>
  <Button icon="pi pi-ellipsis-v" text size="small" severity="secondary" style="padding:0.25rem;"
    :aria-label="label ?? 'More actions'" aria-haspopup="true" v-tooltip.top="label ?? 'More actions'"
    @click.stop="menu?.toggle($event)" />
  <Menu ref="menu" :model="items" popup />
</template>
