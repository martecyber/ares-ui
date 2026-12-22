<script setup lang="ts">
/** The "?" beside the BASIC/AQL switch: how to write a query, examples for this list, and its fields. */
import { ref } from 'vue';
import Popover from 'primevue/popover';
import { aqlApi, type AqlFieldInfo } from '@/api/aql';
import { AQL_EXAMPLES } from '@/utils/aqlExamples';

const props = defineProps<{ entity: string }>();
const emit = defineEmits<{ use: [query: string] }>();

const popover = ref<InstanceType<typeof Popover> | null>(null);
const fields = ref<AqlFieldInfo[]>([]);
const failed = ref(false);

const OPERATORS: [string, string][] = [
  ['==  !=', 'equals, does not equal'],
  ['~=', 'contains'],
  ['>  >=  <  <=', 'compare numbers, dates and priorities'],
  ['IN [a, b]', 'any of the values'],
  ['HAS a', 'a list includes the value'],
  ['AND  OR  NOT  ( )', 'combine conditions'],
  ['now-7d  now+7d', 'dates relative to today'],
];

async function toggle(event: Event) {
  popover.value?.toggle(event);
  if (fields.value.length) return;
  try {
    fields.value = await aqlApi.fields(props.entity);
    failed.value = false;
  } catch {
    failed.value = true;
  }
}

function use(query: string) {
  popover.value?.hide();
  emit('use', query);
}
</script>

<template>
  <button type="button" class="aql-help-btn" aria-label="Query help" title="Query help" @click="toggle">
    <i class="pi pi-question-circle" aria-hidden="true" />
  </button>
  <Popover ref="popover">
    <div class="aql-help">
      <template v-if="AQL_EXAMPLES[entity]">
        <p class="aql-help__heading">Examples</p>
        <button v-for="q in AQL_EXAMPLES[entity]" :key="q" type="button" class="aql-help__example" @click="use(q)">{{ q }}</button>
      </template>

      <p class="aql-help__heading">Operators</p>
      <dl class="aql-help__list">
        <template v-for="[op, meaning] in OPERATORS" :key="op">
          <dt>{{ op }}</dt>
          <dd>{{ meaning }}</dd>
        </template>
      </dl>

      <p class="aql-help__heading">Fields</p>
      <p v-if="failed" class="aql-help__note">The field list couldn’t be loaded. Close this and open it again to retry.</p>
      <dl v-else class="aql-help__list">
        <template v-for="f in fields.filter((x) => !x.name.includes('.'))" :key="f.name">
          <dt>{{ f.name }}</dt>
          <dd>{{ f.allowedValues.length ? f.allowedValues.join(', ') : f.type.startsWith('list[') ? 'list' : f.type.toLowerCase() }}</dd>
        </template>
      </dl>
      <p class="aql-help__note">Type in the AQL box to get suggestions, including related fields such as cve.id.</p>
    </div>
  </Popover>
</template>

<style scoped>
.aql-help-btn {
  appearance: none;
  border: none;
  border-left: 1px solid var(--ares-border);
  background: var(--ares-surface-2);
  color: var(--ares-text-muted);
  padding: 0 0.6rem;
  min-width: 2.25rem;
  cursor: pointer;
}
.aql-help-btn:hover { color: var(--ares-text); }
.aql-help-btn:focus-visible { outline: 2px solid var(--ares-accent); outline-offset: -2px; }
.aql-help { width: min(26rem, calc(100vw - 3rem)); max-height: min(28rem, 65vh); overflow-y: auto; }
.aql-help__heading {
  margin: 0.75rem 0 0.35rem;
  font-size: max(var(--ares-min-text), 0.7rem);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ares-text-muted);
}
.aql-help__heading:first-child { margin-top: 0; }
.aql-help__example {
  display: block;
  width: 100%;
  margin-bottom: 0.25rem;
  padding: 0.4rem 0.5rem;
  border: 1px solid var(--ares-border);
  border-radius: var(--ares-radius);
  background: transparent;
  color: var(--ares-text);
  font-family: monospace;
  font-size: 0.78rem;
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.aql-help__example:hover { background: var(--ares-surface-2); border-color: var(--ares-accent); }
.aql-help__list { display: grid; grid-template-columns: minmax(6rem, max-content) 1fr; gap: 0.2rem 0.75rem; margin: 0; font-size: 0.78rem; }
.aql-help__list dt { font-family: monospace; color: var(--ares-text); white-space: pre; }
.aql-help__list dd { margin: 0; color: var(--ares-text-2); overflow-wrap: anywhere; }
.aql-help__note { margin: 0.6rem 0 0; font-size: 0.75rem; color: var(--ares-text-muted); }
</style>
