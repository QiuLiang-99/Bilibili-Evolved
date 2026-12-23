<template>
  <div class="group-filter-pro-panel" :class="{ collapse }">
    <div class="group-filter-pro-header" @click="collapse = !collapse">
      <h1>动态分组过滤器</h1>
      <VIcon icon="mdi-chevron-up" />
    </div>
    <div v-for="group in groups" :key="group.id" class="group-filter-pro-group">
      <div class="group-filter-pro-group-header" @click="group.expanded = !group.expanded">
        <span class="group-filter-pro-group-name">{{ group.name }}</span>
        <span class="group-filter-pro-group-summary">{{ groupSummary(group) }}</span>
        <VIcon :size="16" :icon="group.expanded ? 'mdi-chevron-up' : 'mdi-chevron-down'" />
      </div>
      <div v-if="group.expanded" class="group-filter-pro-types">
        <div class="group-filter-pro-types-actions">
          <a href="#" @click.prevent="setAllTypesDisabled(group, true)">全部过滤</a>
          <a href="#" @click.prevent="setAllTypesDisabled(group, false)">全部显示</a>
        </div>
        <label
          v-for="type in allTypes"
          :key="type.id"
          class="group-filter-pro-type-switch"
          :class="{ disabled: group.disabledTypes.includes(type.id) }"
          @click="setTypeDisabled(group, type.id, !group.disabledTypes.includes(type.id))"
        >
          <span class="name" :class="{ disabled: group.disabledTypes.includes(type.id) }">
            {{ type.name }}
          </span>
          <VIcon
            v-if="group.disabledTypes.includes(type.id)"
            :size="16"
            class="disabled"
            icon="mdi-cancel"
          />
          <VIcon v-else :size="16" icon="mdi-check" />
        </label>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { VIcon } from '@/ui'
import { bilibiliApi, getJsonWithCredentials, getPages } from '@/core/ajax'
import {
  FeedsCard,
  FeedsCardsManager,
  feedsCardTypes,
  forEachFeedsCard,
} from '@/components/feeds/api'
import { getComponentSettings } from '@/core/settings'
import { getUID } from '@/core/utils'
import { FeedsGroupFilterProOptions } from './options'

interface GroupFilterState {
  id: number
  name: string
  expanded: boolean
  disabledTypes: number[]
}

const { options } = getComponentSettings<FeedsGroupFilterProOptions>('feedsGroupFilterPro')

const groups = ref<GroupFilterState[]>([])
const collapse = ref(true)
const followingMap = new Map<string, number[] | null>()
let cardsManager: FeedsCardsManager | null = null

const allTypes = [
  ...Object.values(feedsCardTypes).filter(type => type.id <= 2048 && type.id !== 0),
  { id: -1, name: '自转发' },
].map(type => ({ id: type.id, name: type.name }))

const validGroupIds = computed(() => new Set(groups.value.map(group => group.id)))

const groupSummary = (group: GroupFilterState) => {
  if (group.disabledTypes.length === 0) {
    return '不筛选'
  }
  return `已过滤 ${group.disabledTypes.length} 个类型`
}

const getDisabledTypes = (groupId: number) =>
  groups.value.find(group => group.id === groupId)?.disabledTypes ?? []

const updateCard = (card: FeedsCard) => {
  if (groups.value.length === 0) {
    return
  }
  // 关注接口中已删除分组的 tag 不会重置, 过滤后全部无效时归入默认分组
  const validTagIds = (followingMap.get(card.username) ?? []).filter(id =>
    validGroupIds.value.has(id),
  )
  const userGroupIds = validTagIds.length > 0 ? validTagIds : [0]
  const typeIds = [card.type.id]
  if (card.element.hasAttribute('data-self-repost')) {
    typeIds.push(-1)
  }
  // 一个用户可能同时在多个分组: 任一分组过滤了该类型, 这张卡片就隐藏
  const shouldHide = userGroupIds.some(groupId =>
    getDisabledTypes(groupId).some(typeId => typeIds.includes(typeId)),
  )
  card.element.classList.toggle('group-filter-pro-hide-feed', shouldHide)
}

const updateCards = () => {
  cardsManager?.cards.forEach(card => updateCard(card))
}

const saveOptions = () => {
  const saved: Record<string, number[]> = {}
  groups.value.forEach(group => {
    if (group.disabledTypes.length > 0) {
      saved[String(group.id)] = [...group.disabledTypes]
    }
  })
  options.disabledTypesByGroup = saved
}

const setTypeDisabled = (group: GroupFilterState, typeId: number, disabled: boolean) => {
  const disabledTypes = new Set(group.disabledTypes)
  if (disabled) {
    disabledTypes.add(typeId)
  } else {
    disabledTypes.delete(typeId)
  }
  group.disabledTypes = [...disabledTypes]
  saveOptions()
  updateCards()
}

const setAllTypesDisabled = (group: GroupFilterState, disabled: boolean) => {
  group.disabledTypes = disabled ? allTypes.map(type => type.id) : []
  saveOptions()
  updateCards()
}

onMounted(async () => {
  cardsManager = await forEachFeedsCard({
    added: card => updateCard(card),
  })

  const saved = options.disabledTypesByGroup ?? {}
  groups.value = await bilibiliApi<Array<{ tagid: number; name: string }>>(
    getJsonWithCredentials('https://api.bilibili.com/x/relation/tags'),
    '分组信息获取失败',
  ).then(res =>
    res.map(value => ({
      id: value.tagid,
      name: value.name,
      expanded: false,
      disabledTypes: [...(saved[value.tagid] ?? [])],
    })),
  )

  const uid = getUID()
  const allPages = await getPages<{ uname: string; tag: number[] | null }>({
    api: page =>
      getJsonWithCredentials(
        `https://api.bilibili.com/x/relation/followings?vmid=${uid}&pn=${page}&ps=50`,
      ),
    getList: json => json.data.list,
    getTotal: json => json.data.total,
  })
  allPages.forEach(user => {
    followingMap.set(user.uname, user.tag)
  })
  updateCards()
})
</script>

<style lang="scss">
.group-filter-pro-hide-feed {
  display: none !important;
}

.group-filter-pro-panel {
  background-color: white;
  font-size: 12px;
  width: 100%;
  border-radius: 4px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: 12px 16px;

  .group-filter-pro-header {
    cursor: pointer;
    padding-bottom: 8px;
    position: sticky;
    top: 0;
    background-color: inherit;
    display: flex;
    align-items: center;
    justify-content: space-between;

    h1 {
      font-weight: normal;
      font-size: 14px;
      margin: 0;
    }
  }

  &.collapse {
    .group-filter-pro-header {
      padding-bottom: 0;

      .be-icon {
        transform: rotate(180deg);
      }
    }

    > :not(.group-filter-pro-header) {
      display: none;
    }
  }

  .group-filter-pro-group {
    font-size: 13px;
  }

  .group-filter-pro-group-header {
    cursor: pointer;
    display: flex;
    align-items: center;
    padding: 4px 0;

    .group-filter-pro-group-name {
      flex: 1;
    }

    .group-filter-pro-group-summary {
      margin-right: 4px;
      opacity: 0.6;
    }
  }

  .group-filter-pro-types {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    padding: 0 0 6px 12px;

    .group-filter-pro-type-switch {
      flex: 0 0 49%;
      cursor: pointer;
      margin: 0;
      margin-bottom: 4px;
      padding: 4px 6px;
      border-radius: 4px;
      box-sizing: border-box;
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

  .group-filter-pro-types-actions {
    flex: 0 0 100%;
    display: flex;
    gap: 8px;
    padding: 2px 0;

    a {
      color: var(--theme-color);
    }
  }

  body.dark & {
    color: var(--be-color-text-title, #eee);
    background-color: var(--be-color-panel-bg, #444);
  }
}
</style>
