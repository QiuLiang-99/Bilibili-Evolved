import { FeedsCard } from '@/components/feeds/api'
import { getVue2Data, mountVueComponent } from '@/core/utils'
import GroupFilterProBlockButton from './GroupFilterProBlockButton.vue'
import { allTypes } from './types'

export const getTypeId = (card: FeedsCard) =>
  card.element.hasAttribute('data-self-repost') ? -1 : card.type.id

export const getTypeName = (card: FeedsCard) => {
  if (card.element.hasAttribute('data-self-repost')) {
    return '自转发'
  }
  return allTypes.find(type => type.id === card.type.id)?.name ?? card.type.name
}

export const getCardMid = (card: FeedsCard) => {
  try {
    const vueData = getVue2Data(card.element)
    const modules = vueData?.data?.modules
    if (modules) {
      const moduleList = Array.isArray(modules) ? modules : [modules]
      const authorModule = moduleList.find(module => module?.module_author)
      if (authorModule) {
        return authorModule.module_author.mid
      }
    }
  } catch (error) {
    console.error('获取动态卡片 mid 失败', error)
  }
  const href = card.element
    .querySelector('.bili-dyn-title__text')
    ?.closest('a')
    ?.getAttribute('href')
  return href?.match(/space\.bilibili\.com\/(\d+)/)?.[1]
}

// 占位按钮: 后续接“不看该UP的该类型”的过滤逻辑
export const addBlockButton = (card: FeedsCard, onClick: () => void) => {
  if (card.element.querySelector('.group-filter-pro-block-button')) {
    return
  }
  const nameEl = card.element.querySelector('.bili-dyn-title__text, .main-content .user-name')
  if (!nameEl) {
    return
  }
  const button = mountVueComponent({
    ...GroupFilterProBlockButton,
    propsData: { typeName: getTypeName(card), onClick },
  })
  nameEl.insertAdjacentElement('afterend', button.$el)
}
