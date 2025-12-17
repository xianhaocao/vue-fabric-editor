/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * @Author: 秦少卫
 * @Date: 2023-06-20 13:06:31
 * @LastEditors: 秦少卫
 * @LastEditTime: 2025-01-06 17:22:47
 * @Description: 历史记录插件 - 增强版
 */
import { fabric } from 'fabric';
import Editor from '../Editor';

type IEditor = Editor;
type callback = () => void;

// 历史记录项接口
interface HistoryItem {
  id: string;
  timestamp: number;
  action: string;
  description: string;
  data: any; // Canvas状态数据
  isAutoSave: boolean; // 是否为自动保存点
}

class HistoryPlugin implements IPluginTempl {
  static pluginName = 'HistoryPlugin';
  static apis = [
    'undo',
    'redo',
    'historyUpdate',
    'clearAndSaveState',
    'saveState',
    'batchUndo',
    'batchRedo',
    'getHistoryStack',
    'getHistoryStatistics',
    'getAutoSavePoints',
    'recordCustomAction',
  ];
  static events = [
    'history:updated',
    'history:restored',
    'history:record',
    'history:undo',
    'history:redo',
    'history:autoSave',
  ];

  // 历史记录相关属性
  private stack: HistoryItem[] = [];
  private currentIndex = -1;
  private maxLength = 100;
  private autoSaveInterval = 10;
  private autoSaveCount = 0;
  private isProcessing = false;
  private isLoading = false;

  hotkeys: string[] = [
    'ctrl+z',
    'ctrl+shift+z',
    '⌘+z',
    '⌘+shift+z',
    'ctrl+y',
    '⌘+y', // 添加Ctrl+Y和Cmd+Y作为重做快捷键
  ];

  constructor(public canvas: fabric.Canvas, public editor: IEditor, options?: any) {
    this.maxLength = options?.maxLength || 100;
    this.autoSaveInterval = options?.autoSaveInterval || 10;
    this._init();
  }

  private _init() {
    // 监听对象变更事件
    const events = {
      'object:added': () => this.saveState('object:added', '添加对象'),
      'object:removed': () => this.saveState('object:removed', '删除对象'),
      'object:modified': () => this.saveState('object:modified', '修改对象'),
      'object:scaling': () => this.saveState('object:scaling', '缩放对象'),
      'object:rotating': () => this.saveState('object:rotating', '旋转对象'),
      'object:moving': () => this.saveState('object:moving', '移动对象'),
      'object:skewing': () => this.saveState('object:skewing', '倾斜对象'),
      'path:created': () => this.saveState('path:created', '创建路径'),
      'canvas:cleared': () => this.saveState('canvas:cleared', '清空画布'),
    };

    // 绑定事件
    Object.entries(events).forEach(([event, handler]) => {
      this.canvas.on(event, handler);
    });

    // 监听自定义历史记录事件
    this.editor.on('history:record', (data: any) => {
      this.recordCustomAction(data.action, data.description);
    });

    // 初始化状态
    this.saveState('init', '初始化');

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

  // 保存状态
  private saveState(action: string = 'unknown', description: string = '未知操作') {
    if (this.isProcessing) return;

    // 移除当前位置之后的所有历史记录
    if (this.currentIndex < this.stack.length - 1) {
      this.stack = this.stack.slice(0, this.currentIndex + 1);
    }

    // 检查是否超出最大历史记录数
    if (this.stack.length >= this.maxLength) {
      this.stack.shift(); // 移除最早的记录
    } else {
      this.currentIndex++;
    }

    // 创建历史记录项
    const historyItem: HistoryItem = {
      id: this.generateId(),
      timestamp: Date.now(),
      action,
      description,
      data: this.getCurrentState(),
      isAutoSave: false,
    };

    // 检查是否需要创建自动保存点
    this.autoSaveCount++;
    if (this.autoSaveCount >= this.autoSaveInterval) {
      historyItem.isAutoSave = true;
      this.autoSaveCount = 0;
      this.editor.emit('history:autoSave', historyItem);
    }

    this.stack.push(historyItem);
    this.historyUpdate();
  }

  // 生成唯一ID
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // 加载状态
  private _loadState(historyItem: HistoryItem, eventName: string, callback?: callback) {
    this.isLoading = true;
    this.isProcessing = true;

    // 处理 workspace 的特殊情况
    const stateData = { ...historyItem.data };
    const workspace = stateData.objects?.find((item: any) => item.id === 'workspace');
    if (workspace) {
      workspace.evented = false;
    }

    this.canvas.loadFromJSON(JSON.stringify(stateData), () => {
      this.canvas.renderAll();
      this.canvas.fire(eventName);
      this.editor.emit('history:restored', historyItem);
      this.isProcessing = false;
      this.isLoading = false;
      callback?.();
    });
  }

  // 获取历史记录状态
  private getState() {
    return {
      undoCount: this.currentIndex >= 0 ? this.currentIndex + 1 : 0,
      redoCount:
        this.currentIndex < this.stack.length - 1 ? this.stack.length - this.currentIndex - 1 : 0,
    };
  }

  // 获取历史记录统计信息
  getHistoryStatistics() {
    const autoSavePoints = this.stack.filter((item) => item.isAutoSave).length;
    return {
      total: this.stack.length,
      current: this.currentIndex + 1,
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      autoSavePoints,
      maxLength: this.maxLength,
      undoCount: this.getState().undoCount,
      redoCount: this.getState().redoCount,
    };
  }

  // 获取自动保存点
  getAutoSavePoints(): HistoryItem[] {
    return this.stack.filter((item) => item.isAutoSave);
  }

  // 获取历史记录栈
  getHistoryStack(): HistoryItem[] {
    return [...this.stack];
  }

  // 检查是否可以撤销
  canUndo(): boolean {
    return this.currentIndex >= 0;
  }

  // 检查是否可以重做
  canRedo(): boolean {
    return this.currentIndex < this.stack.length - 1;
  }

  // 清空历史记录
  private clear() {
    this.stack = [];
    this.currentIndex = -1;
    this.autoSaveCount = 0;
    this.saveState('init', '初始化');
  }

  // 记录自定义操作
  recordCustomAction(action: string, description: string) {
    this.saveState(action, description);
    this.editor.emit('history:record', { action, description });
  }

  // 公开方法
  historyUpdate() {
    const { undoCount, redoCount } = this.getState();
    this.editor.emit('historyUpdate', undoCount, redoCount);
    this.editor.emit('history:updated', {
      historyStack: this.stack,
      currentIndex: this.currentIndex,
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      statistics: this.getHistoryStatistics(),
    });
  }

  hookImportAfter() {
    this.clear();
    this.historyUpdate();
    return Promise.resolve();
  }

  undo() {
    if (this.isLoading || !this.canUndo()) return false;

    const historyItem = this.stack[this.currentIndex];
    this.currentIndex--;
    this._loadState(historyItem, 'history:undo');
    this.historyUpdate();
    this.editor.emit('history:undo', { item: historyItem });
    return true;
  }

  redo() {
    if (this.isLoading || !this.canRedo()) return false;

    this.currentIndex++;
    const historyItem = this.stack[this.currentIndex];
    this._loadState(historyItem, 'history:redo');
    this.historyUpdate();
    this.editor.emit('history:redo', { item: historyItem });
    return true;
  }

  // 批量撤销多步操作
  batchUndo(steps: number = 1): boolean {
    if (this.isLoading || steps <= 0 || !this.canUndo()) return false;

    const targetIndex = Math.max(-1, this.currentIndex - steps);
    const undoneItems: HistoryItem[] = [];

    while (this.currentIndex > targetIndex && this.canUndo()) {
      undoneItems.push(this.stack[this.currentIndex]);
      this.currentIndex--;
    }

    if (targetIndex >= 0) {
      const historyItem = this.stack[targetIndex];
      this._loadState(historyItem, 'history:undo');
    } else {
      // 恢复到初始状态（清空画布）
      this.canvas.clear();
      this.canvas.renderAll();
    }

    this.historyUpdate();
    this.editor.emit('history:undo', { steps, items: undoneItems });
    return true;
  }

  // 批量重做多步操作
  batchRedo(steps: number = 1): boolean {
    if (this.isLoading || steps <= 0 || !this.canRedo()) return false;

    const targetIndex = Math.min(this.stack.length - 1, this.currentIndex + steps);
    const redoneItems: HistoryItem[] = [];

    while (this.currentIndex < targetIndex && this.canRedo()) {
      this.currentIndex++;
      redoneItems.push(this.stack[this.currentIndex]);
    }

    const historyItem = this.stack[this.currentIndex];
    this._loadState(historyItem, 'history:redo');
    this.historyUpdate();
    this.editor.emit('history:redo', { steps, items: redoneItems });
    return true;
  }

  hotkeyEvent(eventName: string, e: KeyboardEvent) {
    if (e.type === 'keydown') {
      switch (eventName) {
        case 'ctrl+z':
        case '⌘+z':
          e.preventDefault();
          this.undo();
          break;
        case 'ctrl+shift+z':
        case '⌘+shift+z':
        case 'ctrl+y':
        case '⌘+y':
          e.preventDefault();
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
        action: 'clearAndSave',
        description: '清空并保存状态',
        data: currentState,
        isAutoSave: false,
      },
    ];
    this.currentIndex = 0;
    this.autoSaveCount = 0;
    this.historyUpdate();
  }

  // 上下文菜单配置
  contextMenu(): any[] {
    return [
      {
        text: '撤销 (Ctrl+Z)',
        command: () => this.undo(),
        disabled: !this.canUndo(),
        child: [
          {
            text: '撤销一步',
            command: () => this.undo(),
            disabled: !this.canUndo(),
          },
          {
            text: '撤销5步',
            command: () => this.batchUndo(5),
            disabled: !this.canUndo() || this.currentIndex < 4,
          },
          {
            text: '撤销10步',
            command: () => this.batchUndo(10),
            disabled: !this.canUndo() || this.currentIndex < 9,
          },
        ],
      },
      {
        text: '重做 (Ctrl+Y)',
        command: () => this.redo(),
        disabled: !this.canRedo(),
        child: [
          {
            text: '重做一步',
            command: () => this.redo(),
            disabled: !this.canRedo(),
          },
          {
            text: '重做5步',
            command: () => this.batchRedo(5),
            disabled: !this.canRedo() || this.stack.length - this.currentIndex - 1 < 5,
          },
          {
            text: '重做10步',
            command: () => this.batchRedo(10),
            disabled: !this.canRedo() || this.stack.length - this.currentIndex - 1 < 10,
          },
        ],
      },
    ];
  }
}

export default HistoryPlugin;
