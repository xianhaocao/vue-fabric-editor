<!--
 * @Author: 秦少卫
 * @Date: 2025-01-06 17:22:47
 * @LastEditors: 秦少卫
 * @LastEditTime: 2025-01-06 17:22:47
 * @Description: 历史记录面板组件
 -->
<template>
  <div class="history-panel">
    <!-- 面板头部 -->
    <div class="history-panel-header">
      <div class="panel-title">
        <svg-icon name="history" />
        <span>{{ $t('history.title') }}</span>
      </div>
      <div class="panel-controls">
        <Button
          size="small"
          type="primary"
          :disabled="!canUndo"
          @click="handleUndo"
          class="control-btn"
        >
          <svg-icon name="undo" />
          {{ $t('history.revocation') }}
        </Button>
        <Button
          size="small"
          type="primary"
          :disabled="!canRedo"
          @click="handleRedo"
          class="control-btn"
        >
          <svg-icon name="redo" />
          {{ $t('history.redo') }}
        </Button>
        <Button size="small" @click="handleClearHistory" class="control-btn">
          <svg-icon name="delete" />
          {{ $t('history.clear') }}
        </Button>
      </div>
    </div>

    <!-- 统计信息 -->
    <div class="history-statistics">
      <Row :gutter="10">
        <Col :span="8">
          <div class="stat-item">
            <span class="stat-label">{{ $t('history.total') }}:</span>
            <span class="stat-value">{{ statistics.total }}</span>
          </div>
        </Col>
        <Col :span="8">
          <div class="stat-item">
            <span class="stat-label">{{ $t('history.canUndo') }}:</span>
            <span class="stat-value">{{ statistics.undoCount }}</span>
          </div>
        </Col>
        <Col :span="8">
          <div class="stat-item">
            <span class="stat-label">{{ $t('history.canRedo') }}:</span>
            <span class="stat-value">{{ statistics.redoCount }}</span>
          </div>
        </Col>
      </Row>
      <Row :gutter="10" style="margin-top: 8px">
        <Col :span="12">
          <div class="stat-item">
            <span class="stat-label">{{ $t('history.autoSavePoints') }}:</span>
            <span class="stat-value">{{ statistics.autoSavePoints }}</span>
          </div>
        </Col>
        <Col :span="12">
          <div class="stat-item">
            <span class="stat-label">{{ $t('history.currentPosition') }}:</span>
            <span class="stat-value">{{ statistics.current }}/{{ statistics.total }}</span>
          </div>
        </Col>
      </Row>
    </div>

    <!-- 筛选和搜索 -->
    <div class="history-filters">
      <Input
        v-model="searchKeyword"
        :placeholder="$t('history.searchPlaceholder')"
        size="small"
        prefix-icon="ios-search"
        clearable
        @on-change="handleSearch"
      />
      <Select
        v-model="filterType"
        :placeholder="$t('history.filterPlaceholder')"
        size="small"
        clearable
        @on-change="handleFilter"
      >
        <Option :label="$t('history.filterAll')" value="" />
        <Option :label="$t('history.filterAdd')" value="object:added" />
        <Option :label="$t('history.filterRemove')" value="object:removed" />
        <Option :label="$t('history.filterModify')" value="object:modified" />
        <Option :label="$t('history.filterScale')" value="object:scaling" />
        <Option :label="$t('history.filterRotate')" value="object:rotating" />
        <Option :label="$t('history.filterMove')" value="object:moving" />
        <Option :label="$t('history.filterSkew')" value="object:skewing" />
        <Option :label="$t('history.filterPath')" value="path:created" />
        <Option :label="$t('history.filterClear')" value="canvas:cleared" />
        <Option :label="$t('history.filterAutoSave')" value="autoSave" />
      </Select>
    </div>

    <!-- 历史记录列表 -->
    <div class="history-list-container">
      <div class="history-list">
        <div
          v-for="(item, index) in filteredHistoryStack"
          :key="item.id"
          class="history-item"
          :class="{
            current: index === currentIndex,
            'auto-save': item.isAutoSave,
            'in-future': index > currentIndex,
          }"
          @click="handleHistoryClick(index)"
        >
          <div class="history-item-content">
            <div class="history-item-icon">
              <svg-icon
                :name="getHistoryIcon(item.action, item.isAutoSave)"
                :class="{
                  'current-icon': index === currentIndex,
                  'auto-save-icon': item.isAutoSave,
                }"
              />
            </div>
            <div class="history-item-info">
              <div class="history-item-description">{{ item.description }}</div>
              <div class="history-item-meta">
                <span class="history-item-time">{{ formatTime(item.timestamp) }}</span>
                <span v-if="item.isAutoSave" class="history-item-tag auto-save-tag">
                  {{ $t('history.autoSave') }}
                </span>
                <span v-if="index === currentIndex" class="history-item-tag current-tag">
                  {{ $t('history.current') }}
                </span>
                <span v-if="index > currentIndex" class="history-item-tag future-tag">
                  {{ $t('history.future') }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div v-if="filteredHistoryStack.length === 0" class="history-empty">
        <svg-icon name="empty" />
        <p>{{ $t('history.empty') }}</p>
      </div>
    </div>

    <!-- 批量操作工具栏 -->
    <div class="batch-operations">
      <Button size="small" :disabled="!canUndo" @click="handleBatchUndo(5)" class="batch-btn">
        {{ $t('history.batchUndo5') }}
      </Button>
      <Button size="small" :disabled="!canUndo" @click="handleBatchUndo(10)" class="batch-btn">
        {{ $t('history.batchUndo10') }}
      </Button>
      <Button size="small" :disabled="!canRedo" @click="handleBatchRedo(5)" class="batch-btn">
        {{ $t('history.batchRedo5') }}
      </Button>
      <Button size="small" :disabled="!canRedo" @click="handleBatchRedo(10)" class="batch-btn">
        {{ $t('history.batchRedo10') }}
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, inject } from 'vue';
import { Message } from 'view-ui-plus';
import { useI18n } from 'vue-i18n';
import Editor from '@kuaitu/core';

// 国际化
const { t } = useI18n();
// 获取编辑器实例
const canvasEditor = inject('canvasEditor') as Editor;

// 定义历史记录项接口
interface HistoryItem {
  id: string;
  timestamp: number;
  action: string;
  description: string;
  data: any;
  isAutoSave: boolean;
}

// 定义统计信息接口
interface HistoryStatistics {
  total: number;
  current: number;
  canUndo: boolean;
  canRedo: boolean;
  autoSavePoints: number;
  maxLength: number;
  undoCount: number;
  redoCount: number;
}

// Props
const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
});

// 响应式数据
const historyStack = ref<HistoryItem[]>([]);
const currentIndex = ref(-1);
const statistics = ref<HistoryStatistics>({
  total: 0,
  current: 0,
  canUndo: false,
  canRedo: false,
  autoSavePoints: 0,
  maxLength: 100,
  undoCount: 0,
  redoCount: 0,
});
const searchKeyword = ref('');
const filterType = ref('');

// 计算属性
const canUndo = computed(() => statistics.value.canUndo);
const canRedo = computed(() => statistics.value.canRedo);

const filteredHistoryStack = computed(() => {
  let filtered = [...historyStack.value];

  // 搜索过滤
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase();
    filtered = filtered.filter(
      (item) =>
        item.description.toLowerCase().includes(keyword) ||
        item.action.toLowerCase().includes(keyword)
    );
  }

  // 类型过滤
  if (filterType.value) {
    if (filterType.value === 'autoSave') {
      filtered = filtered.filter((item) => item.isAutoSave);
    } else {
      filtered = filtered.filter((item) => item.action === filterType.value);
    }
  }

  return filtered;
});

// 方法
const handleUndo = () => {
  if (canvasEditor?.undo) {
    canvasEditor.undo();
  }
};

const handleRedo = () => {
  if (canvasEditor?.redo) {
    canvasEditor.redo();
  }
};

const handleBatchUndo = (steps: number) => {
  if (canvasEditor?.batchUndo) {
    canvasEditor.batchUndo(steps);
  }
};

const handleBatchRedo = (steps: number) => {
  if (canvasEditor?.batchRedo) {
    canvasEditor.batchRedo(steps);
  }
};

const handleClearHistory = () => {
  if (canvasEditor?.clearAndSaveState) {
    canvasEditor.clearAndSaveState();
    Message.success(t('history.clearSuccess'));
  }
};

const handleHistoryClick = (index: number) => {
  if (index === currentIndex.value) return;

  if (index < currentIndex.value) {
    // 撤销到指定位置
    const steps = currentIndex.value - index;
    handleBatchUndo(steps);
  } else {
    // 重做到指定位置
    const steps = index - currentIndex.value;
    handleBatchRedo(steps);
  }
};

const handleSearch = () => {
  // 搜索逻辑已在计算属性中处理
};

const handleFilter = () => {
  // 过滤逻辑已在计算属性中处理
};

const getHistoryIcon = (action: string, isAutoSave: boolean) => {
  if (isAutoSave) return 'save';

  const iconMap: Record<string, string> = {
    'object:added': 'add',
    'object:removed': 'delete',
    'object:modified': 'edit',
    'object:scaling': 'zoom',
    'object:rotating': 'rotate',
    'object:moving': 'move',
    'object:skewing': 'skew',
    'path:created': 'pen',
    'canvas:cleared': 'clear',
    init: 'home',
    clearAndSave: 'refresh',
  };

  return iconMap[action] || 'history';
};

const formatTime = (timestamp: number) => {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - timestamp;

  // 小于1分钟
  if (diff < 60000) {
    return t('history.justNow');
  }
  // 小于1小时
  if (diff < 3600000) {
    return `${Math.floor(diff / 60000)}${t('history.minutesAgo')}`;
  }
  // 小于24小时
  if (diff < 86400000) {
    return `${Math.floor(diff / 3600000)}${t('history.hoursAgo')}`;
  }
  // 格式化日期时间
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// 监听历史记录更新
const handleHistoryUpdated = (data: any) => {
  historyStack.value = data.historyStack || [];
  currentIndex.value = data.currentIndex;
  statistics.value = data.statistics || statistics.value;
};

// 初始化
const initHistoryPanel = () => {
  if (canvasEditor) {
    // 获取初始历史记录
    if (canvasEditor.getHistoryStack) {
      historyStack.value = canvasEditor.getHistoryStack();
    }
    if (canvasEditor.getHistoryStatistics) {
      statistics.value = canvasEditor.getHistoryStatistics();
    }

    // 监听历史记录更新事件
    canvasEditor.on('history:updated', handleHistoryUpdated);
  }
};

// 生命周期
onMounted(() => {
  if (props.visible) {
    initHistoryPanel();
  }
});

onUnmounted(() => {
  if (canvasEditor) {
    canvasEditor.off('history:updated', handleHistoryUpdated);
  }
});

// 监听面板显示状态
watch(
  () => props.visible,
  (newVal) => {
    if (newVal) {
      initHistoryPanel();
    }
  }
);
</script>

<style scoped>
.history-panel {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
}

.history-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
}

.panel-title {
  display: flex;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.panel-title svg {
  margin-right: 8px;
  color: #409eff;
}

.panel-controls {
  display: flex;
  gap: 8px;
}

.control-btn {
  display: flex;
  align-items: center;
  gap: 4px;
}

.history-statistics {
  padding: 12px 16px;
  background: #fafafa;
  border-bottom: 1px solid #e4e7ed;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
}

.stat-label {
  font-size: 12px;
  color: #606266;
}

.stat-value {
  font-size: 14px;
  font-weight: 600;
  color: #409eff;
}

.history-filters {
  padding: 12px 16px;
  display: flex;
  gap: 8px;
  border-bottom: 1px solid #e4e7ed;
}

.history-filters :deep(.el-input) {
  flex: 1;
}

.history-filters :deep(.el-select) {
  width: 120px;
}

.history-list-container {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.history-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.history-item {
  padding: 12px;
  margin-bottom: 4px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid transparent;
}

.history-item:hover {
  background: #f5f7fa;
  border-color: #e4e7ed;
}

.history-item.current {
  background: #ecf5ff;
  border-color: #b3d8ff;
}

.history-item.auto-save {
  background: #f0f9eb;
  border-color: #c2e7b0;
}

.history-item.in-future {
  opacity: 0.6;
  background: #fafafa;
}

.history-item-content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.history-item-icon {
  flex-shrink: 0;
  margin-top: 2px;
}

.history-item-icon svg {
  font-size: 16px;
  color: #909399;
}

.history-item-icon .current-icon {
  color: #409eff;
}

.history-item-icon .auto-save-icon {
  color: #67c23a;
}

.history-item-info {
  flex: 1;
  min-width: 0;
}

.history-item-description {
  font-size: 14px;
  color: #303133;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.history-item-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.history-item-time {
  font-size: 12px;
  color: #909399;
}

.history-item-tag {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.history-item-tag.auto-save-tag {
  background: #f0f9eb;
  color: #67c23a;
}

.history-item-tag.current-tag {
  background: #ecf5ff;
  color: #409eff;
}

.history-item-tag.future-tag {
  background: #fafafa;
  color: #909399;
}

.history-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #909399;
  padding: 40px 20px;
}

.history-empty svg {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.history-empty p {
  font-size: 14px;
  margin: 0;
}

.batch-operations {
  padding: 12px 16px;
  display: flex;
  gap: 8px;
  border-top: 1px solid #e4e7ed;
  background: #fafafa;
}

.batch-btn {
  flex: 1;
}

/* 滚动条样式 */
.history-list::-webkit-scrollbar {
  width: 6px;
}

.history-list::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.history-list::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.history-list::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>
