import { feedsCardTypes } from '@/components/feeds/api'

export interface GroupFilterState {
  id: number
  name: string
  expanded: boolean
  disabledTypes: number[]
}

export const allTypes = [
  ...Object.values(feedsCardTypes).filter(type => type.id <= 2048 && type.id !== 0),
  { id: -1, name: '自转发' },
].map(type => ({ id: type.id, name: type.name }))
