/**
 * 历史记录管理器类
 * 提供完整的操作历史管理和错误恢复能力
 */
import type { Canvas } from 'fabric';

// 历史记录项接口
export interface HistoryItem {
  id: string;
  timestamp: number;
  action: string;
  description: string;
  data: string; // JSON.stringify后的canvas状态
  isAutoSave: boolean; // 是否为自动保存点
}

// 历史记录管理器配置接口
export interface HistoryManagerConfig {
  maxLength: number; // 最大历史记录数
  autoSaveInterval: number; // 自动保存间隔（步数）
}

class HistoryManager {
  private canvas: Canvas;
  private historyStack: HistoryItem[] = [];
  private currentIndex: number = -1;
  private config: HistoryManagerConfig;
  private autoSaveCount: number = 0;
  private isProcessing: boolean = false;

  constructor(canvas: Canvas, config?: Partial<HistoryManagerConfig>) {
    this.canvas = canvas;
    this.config = {
      maxLength: config?.maxLength || 100,
      autoSaveInterval: config?.autoSaveInterval || 10,
    };
  }

  /**
   * 记录操作历史
   */
  record(action: string, description: string): void {
    if (this.isProcessing) {
      return;
    }

    // 移除当前位置之后的所有历史记录
    if (this.currentIndex < this.historyStack.length - 1) {
      this.historyStack = this.historyStack.slice(0, this.currentIndex + 1);
    }

    // 检查是否超出最大历史记录数
    if (this.historyStack.length >= this.config.maxLength) {
      this.historyStack.shift(); // 移除最早的记录
    } else {
      this.currentIndex++;
    }

    // 创建历史记录项
    const historyItem: HistoryItem = {
      id: this.generateId(),
      timestamp: Date.now(),
      action,
      description,
      data: JSON.stringify(this.canvas.toJSON()),
      isAutoSave: false,
    };

    // 检查是否需要创建自动保存点
    this.autoSaveCount++;
    if (this.autoSaveCount >= this.config.autoSaveInterval) {
      historyItem.isAutoSave = true;
      this.autoSaveCount = 0;
    }

    this.historyStack.push(historyItem);

    // 触发历史记录更新事件
    this.canvas.fire('history:updated', {
      historyStack: this.historyStack,
      currentIndex: this.currentIndex,
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
    });
  }

  /**
   * 撤销操作
   */
  undo(steps: number = 1): boolean {
    if (!this.canUndo() || steps <= 0) {
      return false;
    }

    this.isProcessing = true;

    try {
      const targetIndex = Math.max(-1, this.currentIndex - steps);

      if (targetIndex >= 0) {
        const historyItem = this.historyStack[targetIndex];
        this.restoreFromHistory(historyItem);
        this.currentIndex = targetIndex;
      } else {
        // 恢复到初始状态（清空画布）
        this.canvas.clear();
        this.currentIndex = -1;
      }

      this.canvas.fire('history:updated', {
        historyStack: this.historyStack,
        currentIndex: this.currentIndex,
        canUndo: this.canUndo(),
        canRedo: this.canRedo(),
      });

      return true;
    } catch (error) {
      console.error('撤销操作失败:', error);
      this.isProcessing = false;
      return false;
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * 重做操作
   */
  redo(steps: number = 1): boolean {
    if (!this.canRedo() || steps <= 0) {
      return false;
    }

    this.isProcessing = true;

    try {
      const targetIndex = Math.min(this.historyStack.length - 1, this.currentIndex + steps);
      const historyItem = this.historyStack[targetIndex];

      this.restoreFromHistory(historyItem);
      this.currentIndex = targetIndex;

      this.canvas.fire('history:updated', {
        historyStack: this.historyStack,
        currentIndex: this.currentIndex,
        canUndo: this.canUndo(),
        canRedo: this.canRedo(),
      });

      return true;
    } catch (error) {
      console.error('重做操作失败:', error);
      this.isProcessing = false;
      return false;
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * 从历史记录恢复状态
   */
  private restoreFromHistory(historyItem: HistoryItem): void {
    const data = JSON.parse(historyItem.data);
    this.canvas.loadFromJSON(data, () => {
      this.canvas.renderAll();
      this.canvas.fire('history:restored', historyItem);
    });
  }

  /**
   * 检查是否可以撤销
   */
  canUndo(): boolean {
    return this.currentIndex >= 0;
  }

  /**
   * 检查是否可以重做
   */
  canRedo(): boolean {
    return this.currentIndex < this.historyStack.length - 1;
  }

  /**
   * 获取历史记录栈
   */
  getHistoryStack(): HistoryItem[] {
    return [...this.historyStack];
  }

  /**
   * 获取当前索引
   */
  getCurrentIndex(): number {
    return this.currentIndex;
  }

  /**
   * 获取配置
   */
  getConfig(): HistoryManagerConfig {
    return { ...this.config };
  }

  /**
   * 清空历史记录
   */
  clear(): void {
    this.historyStack = [];
    this.currentIndex = -1;
    this.autoSaveCount = 0;

    this.canvas.fire('history:updated', {
      historyStack: this.historyStack,
      currentIndex: this.currentIndex,
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
    });
  }

  /**
   * 获取自动保存点
   */
  getAutoSavePoints(): HistoryItem[] {
    return this.historyStack.filter((item) => item.isAutoSave);
  }

  /**
   * 生成唯一ID
   */
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * 获取历史记录统计信息
   */
  getStatistics() {
    return {
      total: this.historyStack.length,
      current: this.currentIndex + 1,
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      autoSavePoints: this.getAutoSavePoints().length,
      maxLength: this.config.maxLength,
    };
  }
}

export default HistoryManager;
