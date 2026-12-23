import { FeedsCard } from '@/components/feeds/api'
import { mountVueComponent } from '@/core/utils'
import GroupFilterProBlockButton from './GroupFilterProBlockButton.vue'
import { allTypes } from './types'

const getTypeName = (card: FeedsCard) => {
  if (card.element.hasAttribute('data-self-repost')) {
    return '自转发'
  }
  return allTypes.find(type => type.id === card.type.id)?.name ?? card.type.name
}

// 占位按钮: 后续接“不看该UP的该类型”的过滤逻辑
export const addBlockButton = (card: FeedsCard) => {
  if (card.element.querySelector('.group-filter-pro-block-button')) {
    return
  }
  const nameEl = card.element.querySelector('.bili-dyn-title__text, .main-content .user-name')
  if (!nameEl) {
    return
  }
  const button = mountVueComponent({
    ...GroupFilterProBlockButton,
    propsData: { typeName: getTypeName(card) },
  })
  nameEl.insertAdjacentElement('afterend', button.$el)
}
