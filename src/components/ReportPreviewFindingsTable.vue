<script setup lang="ts">
import SeverityTag from '@/components/SeverityTag.vue';
import type { PreviewFinding } from '@/api/reports';

defineProps<{ findings: PreviewFinding[] }>();
defineEmits<{ (e: 'open', id: number): void }>();
</script>

<template>
  <div class="ares-card" style="padding:0; overflow:hidden;">
    <table v-if="findings.length" class="ares-table">
      <thead>
        <tr>
          <th style="width:80px;">Code</th>
          <th>Title</th>
          <th style="width:60px;">Priority</th>
          <th style="width:80px;">Score</th>
          <th style="width:100px;">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="f in findings" :key="f.id" style="cursor:pointer;" @click="$emit('open', f.id)">
          <td style="font-size:0.8rem; font-family:var(--ares-font-mono); color:var(--ares-text-muted);">{{ f.code }}</td>
          <td style="font-weight:500;"><button type="button" class="row-link" @click.stop="$emit('open', f.id)">{{ f.title }}</button></td>
          <td><SeverityTag :level="f.severity" scale="priority" /></td>
          <td style="font-size:0.82rem; color:var(--ares-text-muted);">
            <template v-if="f.defaultScore">{{ f.defaultScore.score.toFixed(1) }}</template>
            <span v-else>—</span>
          </td>
          <td style="font-size:0.82rem;">{{ f.statusName }}</td>
        </tr>
      </tbody>
    </table>
    <div v-else style="padding:1.5rem; text-align:center; color:var(--ares-text-muted); font-size:0.85rem;">
      No findings in this section.
    </div>
  </div>
</template>
