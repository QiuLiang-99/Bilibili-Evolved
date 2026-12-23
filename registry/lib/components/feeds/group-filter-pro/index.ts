import { defineComponentMetadata } from '@/components/define'
import { feedsCardsManager } from '@/components/feeds/api'
import { options } from './options'

const entry = async () => {
  const { select } = await import('@/core/spin-query')
  let leftPanel: HTMLElement
  if (feedsCardsManager.managerType === 'v2') {
    const leftAside = await select('.bili-dyn-home--member aside.left')
    const section = document.createElement('section')
    section.classList.add('group-filter-pro-section')
    leftAside.insertAdjacentElement('afterbegin', section)
    leftPanel = section
  } else {
    leftPanel = await select('.home-container .left-panel')
  }
  if (leftPanel === null) {
    return
  }
  const GroupFilterProPanel = await import('./GroupFilterProPanel.vue')
  const { mountVueComponent } = await import('@/core/utils')
  leftPanel.insertAdjacentElement('afterbegin', mountVueComponent(GroupFilterProPanel).$el)
}

export const component = defineComponentMetadata({
  name: 'feedsGroupFilterPro',
  displayName: '动态分组过滤器',
  author: {
    name: 'QiuLiang-99 (with DeepSeek Harness)',
    link: 'https://github.com/QiuLiang-99',
  },
  options,
  urlInclude: [
    // 仅动态首页
    /^https:\/\/t\.bilibili\.com\/$/,
  ],
  tags: [componentsTags.feeds],
  entry,
})
