<template>
  <button class="group-filter-pro-block-button" type="button" @click.stop="onClick">
    不看该UP的{{ typeName }}
  </button>
</template>

<script setup lang="ts">
defineProps<{
  typeName: string
  onClick: () => void
}>()
</script>

<style lang="scss">
.group-filter-pro-block-button {
  display: inline-block;
  margin-left: 6px;
  padding: 0 4px;
  font-size: 12px;
  line-height: 18px;
  color: var(--theme-color);
  background: transparent;
  border: 1px solid currentColor;
  border-radius: 4px;
  cursor: pointer;
  vertical-align: middle;
}
</style>
