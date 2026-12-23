<template>
  <div class="group-filter-pro-type-switch">
    <label :class="{ disabled }">
      <span class="name" :class="{ disabled }">{{ name }}</span>
      <input type="checkbox" :checked="!disabled" @change="emit('toggle')" />
      <VIcon v-if="disabled" :size="16" class="disabled" icon="mdi-cancel"></VIcon>
      <VIcon v-else :size="16" icon="mdi-check"></VIcon>
    </label>
  </div>
</template>

<script setup lang="ts">
import { VIcon } from '@/ui'

defineProps<{
  name: string
  disabled: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle'): void
}>()
</script>

<style lang="scss">
.group-filter-pro-type-switch {
  flex: 0 0 49%;

  &:not(:last-child) {
    margin-bottom: 4px;
  }

  label {
    cursor: pointer;
    margin: 0;
    padding: 4px 6px;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border: 1px solid var(--be-color-card-border, #8884);

    .name {
      font-size: 12px;
    }
    .disabled {
      color: var(--theme-color) !important;
    }
    &:hover {
      background-color: var(--be-color-highlight-bg-hover, #8882);
    }
    input {
      display: none;
    }
    .be-icon.disabled {
      display: none;
    }
    &.disabled {
      .be-icon {
        display: none;
        &.disabled {
          display: block;
        }
      }
    }
  }
}
</style>
