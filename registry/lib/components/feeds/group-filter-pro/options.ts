import { OptionsOfMetadata, defineOptionsMetadata } from '@/components/define'

export const options = defineOptionsMetadata({
  disabledTypesByGroup: {
    defaultValue: {} as Record<string, number[]>,
    displayName: '按分组的动态类型过滤',
    hidden: true,
  },
})

export type FeedsGroupFilterProOptions = OptionsOfMetadata<typeof options>
