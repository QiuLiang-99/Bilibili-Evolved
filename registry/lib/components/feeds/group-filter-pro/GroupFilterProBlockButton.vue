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
    // 母 div（.bili-dyn-item__header, 含 UP 名/时间/更多等）不到动态列表宽度的一半时缩成「不看」
    const headerWidth = el.closest('.bili-dyn-item__header')?.clientWidth ?? 0
    const dynamicArea = el.closest('.bili-dyn-list') ?? document.querySelector('main')
    const dynamicWidth = dynamicArea?.clientWidth ?? document.documentElement.clientWidth
    if (dynamicWidth > 0 && headerWidth > 0 && headerWidth < dynamicWidth / 2) {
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
