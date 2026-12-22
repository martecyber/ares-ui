<script setup lang="ts">
import InputText from 'primevue/inputtext';

defineProps<{ modelValue: string; label: string }>();
defineEmits<{ 'update:modelValue': [string] }>();
</script>

<template>
  <InputText type="search" :model-value="modelValue" :placeholder="label" :aria-label="label" size="small"
    style="width:min(280px, 100%);" @update:model-value="$emit('update:modelValue', $event ?? '')" />
</template>
