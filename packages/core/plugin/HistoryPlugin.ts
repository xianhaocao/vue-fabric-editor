/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * @Author: 秦少卫
 * @Date: 2023-06-20 13:06:31
 * @LastEditors: 秦少卫
 * @LastEditTime: 2025-01-06 17:22:47
 * @Description: 历史记录插件
 */
import { fabric } from 'fabric';
import type { IEditor, IPluginTempl } from '@kuaitu/core';
import Editor from '../Editor';

type callback = () => void;

// 历史记录项接口
interface HistoryItem {
  id: string;
  timestamp: number;
  state: string;
  isAutoSave: boolean;
  actionType: string;
}

class HistoryPlugin implements IPluginTempl {
  static pluginName = 'HistoryPlugin';
  static apis = [
    'undo',
    'redo',
    'historyUpdate',
    'clearAndSaveState',
    'saveState',
    'undoMultiple',
    'redoMultiple',
    'getHistoryTimeline',
    'jumpToHistory',
    'clearHistory',
    'getHistoryStats',
  ];
  static events = [];

  // 历史记录相关属性
  private stack: HistoryItem[] = [];
  private currentIndex = 0;
  private maxLength = 100;
  private isProcessing = false;
  private isLoading = false;
  private saveCounter = 0;
  private autoSaveInterval = 10; // 每10步自动保存

  hotkeys: string[] = ['ctrl+z', 'ctrl+shift+z', '⌘+z', '⌘+shift+z', 'ctrl+y', '⌘+y'];

  constructor(public canvas: fabric.Canvas, public editor: IEditor) {
    this._init();
  }

  private _init() {
    // 监听对象变更事件
    const events = {
      'object:removed': () => this.saveState('delete'),
      'object:modified': () => this.saveState('modify'),
      'object:skewing': () => this.saveState('transform'),
      'object:added': () => this.saveState('add'),
      'object:scaling': () => this.saveState('transform'),
      'object:rotating': () => this.saveState('transform'),
      'object:moving': () => this.saveState('transform'),
    };

    // 绑定事件
    Object.entries(events).forEach(([event, handler]) => {
      this.canvas.on(event, handler);
    });

    // 初始化状态
    this.saveState('init', true);

    // 更新历史记录状态
    this.canvas.on('history:append', () => {
      this.historyUpdate();
    });

    // 页面离开提示
    window.addEventListener('beforeunload', (e) => {
      const { undoCount } = this.getState();
      if (undoCount > 0) {
        (e || window.event).returnValue = '确认离开';
      }
    });
  }

  // 获取当前状态
  private getCurrentState() {
    return this.editor.getJson();
  }

  // 生成唯一ID
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // 保存状态
  private saveState(actionType = 'unknown', isAutoSave = false) {
    if (this.isProcessing) return;

    // 清除当前索引后的记录
    this.stack.splice(this.currentIndex);

    // 创建历史记录项
    const historyItem: HistoryItem = {
      id: this.generateId(),
      timestamp: Date.now(),
      state: this.getCurrentState(),
      isAutoSave: isAutoSave,
      actionType: actionType,
    };

    this.stack.push(historyItem);
    this.saveCounter++;

    // 检查是否需要自动保存
    if (!isAutoSave && this.saveCounter >= this.autoSaveInterval) {
      historyItem.isAutoSave = true;
      this.saveCounter = 0;
    }

    // 内存优化：维护最大长度，超出限制时自动清理最早记录
    if (this.stack.length > this.maxLength) {
      // 优先保留自动保存点
      const autoSaveIndices: number[] = [];
      this.stack.forEach((item, index) => {
        if (item.isAutoSave) {
          autoSaveIndices.push(index);
        }
      });

      // 如果有自动保存点，删除最前面的非自动保存点
      if (autoSaveIndices.length > 0 && this.stack.length > this.maxLength) {
        let itemsToRemove = this.stack.length - this.maxLength;
        let removeIndex = 0;

        while (itemsToRemove > 0 && removeIndex < this.stack.length) {
          if (!this.stack[removeIndex].isAutoSave) {
            this.stack.splice(removeIndex, 1);
            itemsToRemove--;
            // 更新当前索引
            if (this.currentIndex > removeIndex) {
              this.currentIndex--;
            }
          } else {
            removeIndex++;
          }
        }
      } else {
        // 如果没有自动保存点，直接删除最前面的记录
        this.stack.shift();
      }
    } else {
      this.currentIndex++;
    }

    this.historyUpdate();
  }

  // 加载状态
  private _loadState(historyItem: HistoryItem, eventName: string, callback?: callback) {
    this.isLoading = true;
    this.isProcessing = true;

    // 处理 workspace 的特殊情况
    const parsedState = JSON.parse(historyItem.state);
    const workspace = parsedState.objects?.find((item: any) => item.id === 'workspace');
    if (workspace) {
      workspace.evented = false;
    }

    this.canvas.loadFromJSON(historyItem.state, () => {
      this.canvas.renderAll();
      this.canvas.fire(eventName, { historyItem });
      this.isProcessing = false;
      this.isLoading = false;
      callback?.();
    });
  }

  // 获取历史记录状态
  private getState() {
    return {
      undoCount: this.currentIndex - 1,
      redoCount: this.stack.length - this.currentIndex,
      totalCount: this.stack.length,
      currentIndex: this.currentIndex,
    };
  }

  // 获取历史记录统计信息
  getHistoryStats() {
    const autoSaveCount = this.stack.filter((item) => item.isAutoSave).length;
    const actionTypeCounts: { [key: string]: number } = {};

    this.stack.forEach((item) => {
      actionTypeCounts[item.actionType] = (actionTypeCounts[item.actionType] || 0) + 1;
    });

    return {
      ...this.getState(),
      autoSaveCount,
      actionTypeCounts,
      memoryUsage: this.calculateMemoryUsage(),
    };
  }

  // 计算内存使用情况
  private calculateMemoryUsage(): number {
    let totalSize = 0;
    this.stack.forEach((item) => {
      totalSize += new Blob([item.state]).size;
    });
    return totalSize; // 返回字节数
  }

  // 获取历史记录时间轴
  getHistoryTimeline() {
    return this.stack.map((item, index) => ({
      id: item.id,
      timestamp: item.timestamp,
      isAutoSave: item.isAutoSave,
      actionType: item.actionType,
      isCurrent: index === this.currentIndex - 1,
      index: index,
    }));
  }

  // 清空历史记录
  private clear() {
    this.stack = [];
    this.currentIndex = 0;
    this.saveCounter = 0;
    this.saveState('init', true);
  }

  // 清空历史记录（公开方法）
  clearHistory() {
    this.clear();
    this.historyUpdate();
  }

  // 公开方法
  historyUpdate() {
    const { undoCount, redoCount, totalCount, currentIndex } = this.getState();
    this.editor.emit('historyUpdate', undoCount, redoCount, totalCount, currentIndex);
  }

  hookImportAfter() {
    this.clear();
    this.historyUpdate();
    return Promise.resolve();
  }

  undo() {
    if (this.isLoading || this.currentIndex <= 1) return;

    this.currentIndex--;
    const historyItem = this.stack[this.currentIndex - 1];
    if (historyItem) {
      this._loadState(historyItem, 'history:undo');
      this.historyUpdate();
    }
  }

  redo() {
    if (this.isLoading || this.currentIndex >= this.stack.length) return;

    const historyItem = this.stack[this.currentIndex];
    if (historyItem) {
      this._loadState(historyItem, 'history:redo');
      this.currentIndex++;
      this.historyUpdate();
    }
  }

  // 批量撤销
  undoMultiple(steps = 1) {
    if (this.isLoading || steps <= 0) return;

    const targetIndex = Math.max(1, this.currentIndex - steps);
    while (this.currentIndex > targetIndex && this.currentIndex > 1) {
      this.currentIndex--;
    }

    const historyItem = this.stack[this.currentIndex - 1];
    if (historyItem) {
      this._loadState(historyItem, 'history:undoMultiple');
      this.historyUpdate();
    }
  }

  // 批量重做
  redoMultiple(steps = 1) {
    if (this.isLoading || steps <= 0) return;

    const targetIndex = Math.min(this.stack.length, this.currentIndex + steps);
    while (this.currentIndex < targetIndex && this.currentIndex < this.stack.length) {
      this.currentIndex++;
    }

    const historyItem = this.stack[this.currentIndex - 1];
    if (historyItem) {
      this._loadState(historyItem, 'history:redoMultiple');
      this.historyUpdate();
    }
  }

  // 跳转到指定历史记录
  jumpToHistory(index: number) {
    if (this.isLoading || index < 0 || index >= this.stack.length) return;

    this.currentIndex = index + 1;
    const historyItem = this.stack[index];
    if (historyItem) {
      this._loadState(historyItem, 'history:jump');
      this.historyUpdate();
    }
  }

  hotkeyEvent(eventName: string, e: KeyboardEvent) {
    if (e.type === 'keydown') {
      switch (eventName) {
        case 'ctrl+z':
        case '⌘+z':
          this.undo();
          break;
        case 'ctrl+shift+z':
        case '⌘+shift+z':
        case 'ctrl+y':
        case '⌘+y':
          this.redo();
          break;
      }
    }
  }

  clearAndSaveState() {
    const currentState = this.getCurrentState();
    this.stack = [
      {
        id: this.generateId(),
        timestamp: Date.now(),
        state: currentState,
        isAutoSave: true,
        actionType: 'reset',
      },
    ];
    this.currentIndex = 1;
    this.saveCounter = 0;
    this.historyUpdate();
  }
}

export default HistoryPlugin;
