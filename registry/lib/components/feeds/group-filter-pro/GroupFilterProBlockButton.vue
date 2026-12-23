<template>
  <button ref="buttonRef" class="group-filter-pro-block-button" type="button" @click.stop="onClick">
    {{ displayText }}
  </button>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'

const props = defineProps<{
  typeName: string
  onClick: () => void
}>()

const compact = ref(false)
const buttonRef = ref<HTMLElement | null>(null)
const displayText = computed(() => (compact.value ? '不看' : `不看该UP的${props.typeName}`))

onMounted(() => {
  nextTick(() => {
    const el = buttonRef.value
    if (!el) {
      return
    }
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 18
    if (el.scrollHeight > lineHeight + 2) {
      compact.value = true
    }
  })
})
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
