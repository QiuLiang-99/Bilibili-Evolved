import { computed, onMounted, ref } from 'vue'
import { bilibiliApi, getJsonWithCredentials, getPages } from '@/core/ajax'
import { FeedsCard, FeedsCardsManager, forEachFeedsCard } from '@/components/feeds/api'
import { getComponentSettings } from '@/core/settings'
import { getUID } from '@/core/utils'
import { FeedsGroupFilterProOptions } from './options'
import { allTypes, GroupFilterState } from './types'

const createGroupFilterProState = () => {
  const { options } = getComponentSettings<FeedsGroupFilterProOptions>('feedsGroupFilterPro')

  const groups = ref<GroupFilterState[]>([])
  const collapse = ref(true)
  const followingMap = new Map<string, number[] | null>()
  let cardsManager: FeedsCardsManager | null = null

  const validGroupIds = computed(() => new Set(groups.value.map(group => group.id)))

  const groupSummary = (group: GroupFilterState) => {
    if (group.disabledTypes.length === 0) {
      return '不筛选'
    }
    return `已过滤 ${group.disabledTypes.length} 个类型`
  }

  const getDisabledTypes = (groupId: number) =>
    groups.value.find(group => group.id === groupId)?.disabledTypes ?? []

  const getTypeName = (card: FeedsCard) => {
    if (card.element.hasAttribute('data-self-repost')) {
      return '自转发'
    }
    return allTypes.find(type => type.id === card.type.id)?.name ?? card.type.name
  }

  // 占位按钮: 后续接“不看该UP的该类型”的过滤逻辑
  const addBlockButton = (card: FeedsCard) => {
    if (card.element.querySelector('.group-filter-pro-block-button')) {
      return
    }
    const nameEl = card.element.querySelector('.bili-dyn-title__text, .main-content .user-name')
    if (!nameEl) {
      return
    }
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'group-filter-pro-block-button'
    button.textContent = `不看该UP的${getTypeName(card)}`
    button.addEventListener('click', e => e.stopPropagation())
    nameEl.insertAdjacentElement('afterend', button)
  }

  const updateCard = (card: FeedsCard) => {
    addBlockButton(card)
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
      getJsonWithCredentials(`https://api.bilibili.com/x/relation/tags?ts=${Date.now()}`),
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

  return {
    groups,
    collapse,
    groupSummary,
    setTypeDisabled,
    setAllTypesDisabled,
  }
}

let groupFilterProState: ReturnType<typeof createGroupFilterProState> | undefined

export const useGroupFilterProState = () => {
  if (!groupFilterProState) {
    groupFilterProState = createGroupFilterProState()
  }
  return groupFilterProState
}
