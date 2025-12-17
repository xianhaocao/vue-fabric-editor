<!--
 * @Author: 秦少卫
 * @Date: 2022-09-03 19:16:55
 * @LastEditors: 秦少卫
 * @LastEditTime: 2024-02-06 17:00:13
 * @Description: 回退重做
-->

<template>
  <div class="history-container">
    <!-- 工具栏 -->
    <div class="history-toolbar">
      <!-- 后退 -->
      <Tooltip :content="t('history.revocation') + `(${canUndo})`">
        <Button @click="undo" type="text" size="small" :disabled="!canUndo">
          <Icon type="ios-undo" size="20" />
        </Button>
      </Tooltip>

      <!-- 重做 -->
      <Tooltip :content="t('history.redo') + `(${canRedo})`">
        <Button @click="redo" type="text" size="small" :disabled="!canRedo">
          <Icon type="ios-redo" size="20" />
        </Button>
      </Tooltip>

      <!-- 批量操作 -->
      <Dropdown trigger="click" :transfer="true">
        <Button type="text" size="small">
          <Icon type="ios-more" size="20" />
        </Button>
        <template v-slot:list>
          <DropdownMenu>
            <DropdownItem @click="undoMultiple(5)">
              {{ t('history.undo5Steps') }}
            </DropdownItem>
            <DropdownItem @click="undoMultiple(10)">
              {{ t('history.undo10Steps') }}
            </DropdownItem>
            <DropdownItem @click="redoMultiple(5)">
              {{ t('history.redo5Steps') }}
            </DropdownItem>
            <DropdownItem @click="redoMultiple(10)">
              {{ t('history.redo10Steps') }}
            </DropdownItem>
            <DropdownItem divided @click="clearHistory">
              {{ t('history.clearAll') }}
            </DropdownItem>
          </DropdownMenu>
        </template>
      </Dropdown>

      <!-- 历史记录面板开关 -->
      <Tooltip :content="t('history.historyPanel')">
        <Button
          @click="showHistoryPanel = !showHistoryPanel"
          type="text"
          size="small"
          :class="{ active: showHistoryPanel }"
        >
          <Icon type="ios-time" size="20" />
        </Button>
      </Tooltip>
    </div>

    <!-- 历史记录面板 -->
    <div class="history-panel" v-if="showHistoryPanel">
      <div class="panel-header">
        <span class="panel-title">{{ t('history.historyTimeline') }}</span>
        <Button @click="showHistoryPanel = false" type="text" size="small" class="close-btn">
          <Icon type="ios-close" size="16" />
        </Button>
      </div>

      <div class="panel-stats">
        <span class="stat-item">{{ t('history.totalSteps') }}: {{ totalCount }}</span>
        <span class="stat-item">{{ t('history.autoSavePoints') }}: {{ autoSaveCount }}</span>
        <span class="stat-item">
          {{ t('history.memoryUsage') }}: {{ formatMemoryUsage(memoryUsage) }}
        </span>
      </div>

      <div class="history-list">
        <div
          v-for="item in historyTimeline"
          :key="item.id"
          class="history-item"
          :class="{
            current: item.isCurrent,
            'auto-save': item.isAutoSave,
          }"
          @click="jumpToHistory(item.index)"
        >
          <div class="item-icon">
            <Icon
              :type="getActionIcon(item.actionType)"
              size="16"
              :class="{ 'current-icon': item.isCurrent }"
            />
          </div>
          <div class="item-content">
            <div class="item-action">{{ getActionText(item.actionType) }}</div>
            <div class="item-time">{{ formatTime(item.timestamp) }}</div>
          </div>
          <div class="item-indicator" v-if="item.isAutoSave">
            <Icon type="ios-star" size="14" />
          </div>
        </div>
        <div v-if="historyTimeline.length === 0" class="empty-state">
          {{ t('history.noHistory') }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import useSelect from '@/hooks/select';
import { t } from '@/language/index';
const { canvasEditor } = useSelect() as { canvasEditor: any };

// 响应式数据
const canUndo = ref(0);
const canRedo = ref(0);
const totalCount = ref(0);
const currentIndex = ref(0);
const showHistoryPanel = ref(false);
const historyTimeline = ref<any[]>([]);
const autoSaveCount = ref(0);
const memoryUsage = ref(0);

// 后退
const undo = () => {
  canvasEditor.undo();
  updateHistoryTimeline();
};

// 重做
const redo = () => {
  canvasEditor.redo();
  updateHistoryTimeline();
};

// 批量撤销
const undoMultiple = (steps: number) => {
  canvasEditor.undoMultiple(steps);
  updateHistoryTimeline();
};

// 批量重做
const redoMultiple = (steps: number) => {
  canvasEditor.redoMultiple(steps);
  updateHistoryTimeline();
};

// 跳转到指定历史记录
const jumpToHistory = (index: number) => {
  canvasEditor.jumpToHistory(index);
  updateHistoryTimeline();
};

// 清空历史记录
const clearHistory = () => {
  canvasEditor.clearHistory();
  updateHistoryTimeline();
};

// 更新历史记录时间轴
const updateHistoryTimeline = () => {
  if (canvasEditor.getHistoryTimeline) {
    historyTimeline.value = canvasEditor.getHistoryTimeline();
  }

  if (canvasEditor.getHistoryStats) {
    const stats = canvasEditor.getHistoryStats();
    autoSaveCount.value = stats.autoSaveCount;
    memoryUsage.value = stats.memoryUsage;
  }
};

// 获取操作类型对应的图标
const getActionIcon = (actionType: string) => {
  const iconMap: { [key: string]: string } = {
    init: 'ios-home',
    add: 'ios-add-circle',
    delete: 'ios-trash',
    modify: 'ios-create',
    transform: 'ios-resize',
    reset: 'ios-refresh',
    unknown: 'ios-help-circle',
  };
  return iconMap[actionType] || 'ios-help-circle';
};

// 获取操作类型对应的文本
const getActionText = (actionType: string) => {
  const textMap: { [key: string]: string } = {
    init: t('history.init'),
    add: t('history.add'),
    delete: t('history.delete'),
    modify: t('history.modify'),
    transform: t('history.transform'),
    reset: t('history.reset'),
    unknown: t('history.unknown'),
  };
  return textMap[actionType] || t('history.unknown');
};

// 格式化时间
const formatTime = (timestamp: number) => {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
};

// 格式化内存使用量
const formatMemoryUsage = (bytes: number) => {
  if (bytes < 1024) {
    return `${bytes} B`;
  } else if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  } else {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
};

// 监听历史记录更新
onMounted(() => {
  // 初始化历史记录
  updateHistoryTimeline();

  // 监听历史记录更新事件
  canvasEditor.on(
    'historyUpdate',
    (
      undoCountParam: number,
      redoCountParam: number,
      totalCountParam: number,
      currentIndexParam: number
    ) => {
      canUndo.value = undoCountParam;
      canRedo.value = redoCountParam;
      totalCount.value = totalCountParam;
      currentIndex.value = currentIndexParam;
      updateHistoryTimeline();
    }
  );
});
</script>

<style scoped lang="less">
.history-container {
  display: inline-block;
  position: relative;
}

.history-toolbar {
  display: flex;
  align-items: center;
  gap: 4px;
}

.history-panel {
  position: absolute;
  top: 40px;
  right: 0;
  width: 300px;
  max-height: 400px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  overflow: hidden;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #e8e8e8;
  background: #fafafa;
}

.panel-title {
  font-weight: 500;
  color: #333;
  font-size: 14px;
}

.close-btn {
  color: #999;
  &:hover {
    color: #666;
  }
}

.panel-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 8px 16px;
  background: #f8f9fa;
  border-bottom: 1px solid #e8e8e8;
  font-size: 12px;
  color: #666;
}

.stat-item {
  display: flex;
  align-items: center;
}

.history-list {
  max-height: 280px;
  overflow-y: auto;
}

.history-item {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  cursor: pointer;
  transition: all 0.2s;
  border-left: 3px solid transparent;

  &:hover {
    background: #f5f5f5;
    border-left-color: #1890ff;
  }

  &.current {
    background: #e6f7ff;
    border-left-color: #1890ff;

    .item-icon .icon {
      color: #1890ff;
    }
  }

  &.auto-save {
    background: #fff7e6;

    .item-indicator .icon {
      color: #faad14;
    }
  }
}

.item-icon {
  margin-right: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;

  .icon {
    color: #999;
  }
}

.item-content {
  flex: 1;
  min-width: 0;
}

.item-action {
  font-size: 13px;
  color: #333;
  margin-bottom: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-time {
  font-size: 11px;
  color: #999;
}

.item-indicator {
  margin-left: 8px;

  .icon {
    color: #d4d4d4;
  }
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
  color: #999;
  font-size: 14px;
}

.active {
  svg.icon {
    fill: #1890ff;
  }
}
</style>

<script lang="ts">
export default {
  name: 'ToolBar',
};
</script>
