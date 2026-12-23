import { computed, onMounted, ref } from 'vue'
import { bilibiliApi, getJsonWithCredentials, getPages } from '@/core/ajax'
import { FeedsCard, FeedsCardsManager, forEachFeedsCard } from '@/components/feeds/api'
import { getComponentSettings } from '@/core/settings'
import { Toast } from '@/core/toast'
import { getCsrf, getUID } from '@/core/utils'
import { addBlockButton, getCardMid, getTypeId, getTypeName } from './block-button'
import { FeedsGroupFilterProOptions } from './options'
import { allTypes, GroupFilterState, GroupMember } from './types'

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

  const saveOptions = () => {
    const saved: Record<string, number[]> = {}
    groups.value.forEach(group => {
      if (group.disabledTypes.length > 0) {
        saved[String(group.id)] = [...group.disabledTypes]
      }
    })
    options.disabledTypesByGroup = saved
  }

  let updateCards: () => void

  const blockCard = async (card: FeedsCard) => {
    const typeId = getTypeId(card)
    const groupName = `不看${getTypeName(card)}`
    let group = groups.value.find(item => item.name === groupName)
    const mid = getCardMid(card)
    if (!mid) {
      Toast.error('获取UP主 mid 失败', '动态分组过滤器', 3000)
      return
    }
    try {
      if (!group) {
        const createBody = new URLSearchParams({ tag: groupName, csrf: getCsrf() })
        const createResponse = await fetch('https://api.bilibili.com/x/relation/tag/create', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: createBody.toString(),
        })
        const createResult = await createResponse.json()
        if (createResult.code !== 0) {
          Toast.error(
            `创建分组失败: ${createResult.message || createResult.code}`,
            '动态分组过滤器',
            3000,
          )
          return
        }
        group = {
          id: createResult.data.tagid,
          name: groupName,
          expanded: false,
          disabledTypes: [],
          count: 0,
        }
        groups.value = [...groups.value, group]
        // 新建分组后稍等一会儿, 立即 copyUsers 可能会失败
        await new Promise(resolve => setTimeout(resolve, 300))
      }
      if (!group.disabledTypes.includes(typeId)) {
        group.disabledTypes = [...group.disabledTypes, typeId]
        saveOptions()
      }
      const body = new URLSearchParams({
        fids: String(mid),
        tagids: String(group.id),
        csrf: getCsrf(),
      })
      const response = await fetch('https://api.bilibili.com/x/relation/tags/copyUsers', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      })
      const result = await response.json()
      if (result.code !== 0) {
        Toast.error(`加入分组失败: ${result.message || result.code}`, '动态分组过滤器', 3000)
        return
      }
      const tagIds = followingMap.get(card.username) ?? []
      if (!tagIds.includes(group.id)) {
        followingMap.set(card.username, [...tagIds, group.id])
        group.count = (group.count ?? 0) + 1
      }
      updateCards()
      Toast.success(
        `已将 ${card.username} 加入「${groupName}」并屏蔽该类型`,
        '动态分组过滤器',
        3000,
      )
    } catch (error) {
      Toast.error(`加入分组失败: ${(error as Error).message}`, '动态分组过滤器', 3000)
    }
  }

  const updateCard = (card: FeedsCard) => {
    addBlockButton(card, () => blockCard(card))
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

  updateCards = () => {
    cardsManager?.cards.forEach(card => updateCard(card))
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

  const toggleMembers = async (group: GroupFilterState) => {
    group.membersExpanded = !group.membersExpanded
    if (!group.membersExpanded || group.members) {
      return
    }
    group.membersLoading = true
    group.membersError = ''
    try {
      const members: GroupMember[] = []
      const pageSize = 50
      let page = 1
      while (page <= 1000) {
        const json = await getJsonWithCredentials(
          `https://api.bilibili.com/x/relation/tag?tagid=${group.id}&ps=${pageSize}&pn=${page}`,
        )
        if (json.code !== 0) {
          throw new Error(json.message || `code ${json.code}`)
        }
        const list = json.data ?? []
        members.push(
          ...list.map((item: any) => ({ mid: item.mid, uname: item.uname, face: item.face })),
        )
        if (list.length < pageSize || members.length >= group.count) {
          break
        }
        page += 1
      }
      group.members = members
    } catch (error) {
      group.membersError = (error as Error).message
    } finally {
      group.membersLoading = false
    }
  }

  const removeMemberFromGroup = async (group: GroupFilterState, member: GroupMember) => {
    try {
      const userGroups = await getJsonWithCredentials(
        `https://api.bilibili.com/x/relation/tag/user?fid=${member.mid}&ts=${Date.now()}`,
      )
      if (userGroups.code !== 0) {
        throw new Error(userGroups.message || `code ${userGroups.code}`)
      }
      const remainingTagIds = Object.keys(userGroups.data ?? {})
        .map(Number)
        .filter(id => id !== group.id)
      const body = new URLSearchParams({
        fids: String(member.mid),
        tagids: remainingTagIds.length > 0 ? remainingTagIds.join(',') : '0',
        csrf: getCsrf(),
      })
      const response = await fetch('https://api.bilibili.com/x/relation/tags/addUsers', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      })
      const result = await response.json()
      if (result.code !== 0) {
        Toast.error(`移出分组失败: ${result.message || result.code}`, '动态分组过滤器', 3000)
        return
      }
      if (group.members) {
        group.members = group.members.filter(item => item.mid !== member.mid)
      }
      group.count = Math.max(0, (group.count ?? 0) - 1)
      const tagIds = followingMap.get(member.uname) ?? []
      const nextTagIds = tagIds.filter(id => id !== group.id)
      followingMap.set(member.uname, nextTagIds.length > 0 ? nextTagIds : null)
      updateCards()
      Toast.success(`已将 ${member.uname} 移出「${group.name}」`, '动态分组过滤器', 3000)
    } catch (error) {
      Toast.error(`移出分组失败: ${(error as Error).message}`, '动态分组过滤器', 3000)
    }
  }

  onMounted(async () => {
    cardsManager = await forEachFeedsCard({
      added: card => updateCard(card),
    })

    const saved = options.disabledTypesByGroup ?? {}
    groups.value = await bilibiliApi<Array<{ tagid: number; name: string; count: number }>>(
      getJsonWithCredentials(`https://api.bilibili.com/x/relation/tags?ts=${Date.now()}`),
      '分组信息获取失败',
    ).then(res =>
      res.map(value => ({
        id: value.tagid,
        name: value.name,
        expanded: false,
        disabledTypes: [...(saved[value.tagid] ?? [])],
        count: value.count ?? 0,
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
    toggleMembers,
    removeMemberFromGroup,
  }
}

let groupFilterProState: ReturnType<typeof createGroupFilterProState> | undefined

export const useGroupFilterProState = () => {
  if (!groupFilterProState) {
    groupFilterProState = createGroupFilterProState()
  }
  return groupFilterProState
}
