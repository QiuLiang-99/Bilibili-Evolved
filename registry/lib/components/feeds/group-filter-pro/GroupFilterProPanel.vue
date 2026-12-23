<template>
  <div class="group-filter-pro-panel" :class="{ collapse }">
    <div class="group-filter-pro-header" @click="collapse = !collapse">
      <h1>动态分组过滤器</h1>
      <VIcon icon="mdi-chevron-up" />
    </div>
    <div v-for="group in groups" :key="group.id" class="group-filter-pro-group">
      <div class="group-filter-pro-group-header">
        <span
          class="group-filter-pro-group-name"
          title="点击查看当前分组的UP"
          @click="toggleMembers(group)"
        >
          {{ group.name }}
        </span>
        <span class="group-filter-pro-group-count">{{ group.count }} 个UP</span>
        <span
          class="group-filter-pro-group-summary"
          title="点击设置要过滤的类型"
          @click="group.expanded = !group.expanded"
        >
          {{ groupSummary(group) }}
          <VIcon :size="16" :icon="group.expanded ? 'mdi-chevron-up' : 'mdi-chevron-down'" />
        </span>
      </div>
      <div v-if="group.membersExpanded" class="group-filter-pro-members">
        <div v-if="group.membersLoading" class="group-filter-pro-members-tip">加载中…</div>
        <div v-else-if="group.membersError" class="group-filter-pro-members-tip">
          {{ group.membersError }}
        </div>
        <template v-else>
          <span
            v-for="member in group.members"
            :key="member.mid"
            class="group-filter-pro-member"
            title="点击移出该分组"
            @click="removeMemberFromGroup(group, member)"
          >
            {{ member.uname }}
          </span>
          <div
            v-if="!group.members || group.members.length === 0"
            class="group-filter-pro-members-tip"
          >
            暂无UP
          </div>
        </template>
      </div>
      <div v-if="group.expanded" class="group-filter-pro-types">
        <div class="group-filter-pro-types-actions">
          <a href="#" @click.prevent="setAllTypesDisabled(group, true)">全部过滤</a>
          <a href="#" @click.prevent="setAllTypesDisabled(group, false)">全部显示</a>
        </div>
        <GroupFilterProTypeSwitch
          v-for="type in allTypes"
          :key="type.id"
          :name="type.name"
          :disabled="group.disabledTypes.includes(type.id)"
          @toggle="setTypeDisabled(group, type.id, !group.disabledTypes.includes(type.id))"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { VIcon } from '@/ui'
import GroupFilterProTypeSwitch from './GroupFilterProTypeSwitch.vue'
import { useGroupFilterProState } from './state'
import { allTypes } from './types'

const {
  groups,
  collapse,
  groupSummary,
  setTypeDisabled,
  setAllTypesDisabled,
  toggleMembers,
  removeMemberFromGroup,
} = useGroupFilterProState()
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
    display: flex;
    align-items: center;
    padding: 4px 0;

    .group-filter-pro-group-name {
      flex: 1;
      cursor: pointer;
    }

    .group-filter-pro-group-count {
      margin-right: 4px;
      opacity: 0.6;
    }

    .group-filter-pro-group-summary {
      display: flex;
      align-items: center;
      cursor: pointer;
      margin-right: 4px;
      opacity: 0.6;
    }
  }

  .group-filter-pro-members {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 0 0 6px 12px;
  }

  .group-filter-pro-member {
    font-size: 12px;
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--be-color-highlight-bg-hover, #8882);
    cursor: pointer;
  }

  .group-filter-pro-members-tip {
    font-size: 12px;
    opacity: 0.6;
  }

  .group-filter-pro-types {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    padding: 0 0 6px;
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
