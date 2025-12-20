<!--
 * @Author: 秦少卫
 * @Date: 2024-05-17 15:30:21
 * @LastEditors: 秦少卫
 * @LastEditTime: 2024-11-18 10:30:30
 * @Description: file content
-->
<template>
  <div class="home">
    <Layout>
      <!-- 头部区域 -->
      <Top v-if="state.show" :ruler="state.ruler" @update:ruler="rulerSwitch"></Top>
      <Content style="display: flex; height: calc(100vh - 64px); position: relative">
        <!-- 左侧区域 -->
        <Left v-if="state.show"></Left>
        <!-- 画布区域 -->
        <div id="workspace" @drop="handleDrop" @dragover="handleDragOver">
          <div class="canvas-box">
            <div class="inside-shadow"></div>
            <canvas id="canvas" :class="state.ruler ? 'design-stage-grid' : ''"></canvas>
            <dragMode v-if="state.show"></dragMode>
            <zoom></zoom>
          </div>
        </div>
        <Right v-if="state.show"></Right>
      </Content>
    </Layout>
  </div>
</template>

<script name="Home" setup lang="ts">
import Top from './components/top/index.vue';
import Left from './components/left/index.vue';
import Right from './components/right/index.vue';

import zoom from '@/components/zoom.vue';
import dragMode from '@/components/dragMode.vue';
// 功能组件
import { fabric } from 'fabric';

import Editor, {
  IEditor,
  DringPlugin,
  AlignGuidLinePlugin,
  ControlsPlugin,
  // ControlsRotatePlugin,
  CenterAlignPlugin,
  LayerPlugin,
  CopyPlugin,
  MoveHotKeyPlugin,
  DeleteHotKeyPlugin,
  GroupPlugin,
  DrawLinePlugin,
  GroupTextEditorPlugin,
  GroupAlignPlugin,
  WorkspacePlugin,
  HistoryPlugin,
  FlipPlugin,
  RulerPlugin,
  MaterialPlugin,
  WaterMarkPlugin,
  FontPlugin,
  PolygonModifyPlugin,
  DrawPolygonPlugin,
  FreeDrawPlugin,
  PathTextPlugin,
  PsdPlugin,
  SimpleClipImagePlugin,
  BarCodePlugin,
  QrCodePlugin,
  ImageStroke,
  ResizePlugin,
  LockPlugin,
  AddBaseTypePlugin,
  MaskPlugin,
} from '@kuaitu/core';

const APIHOST = import.meta.env.APP_APIHOST;

// 创建编辑器
const canvasEditor = new Editor() as IEditor;

const state = reactive({
  show: false,
  select: null,
  ruler: true,
});

onMounted(() => {
  // 初始化fabric
  const canvas = new fabric.Canvas('canvas', {
    fireRightClick: true, // 启用右键，button的数字为3
    stopContextMenu: true, // 禁止默认右键菜单
    controlsAboveOverlay: true, // 超出clipPath后仍然展示控制条
    // imageSmoothingEnabled: false, // 解决文字导出后不清晰问题
    preserveObjectStacking: true, // 当选择画布中的对象时，让对象不在顶层。
  });

  // 初始化编辑器
  canvasEditor.init(canvas);
  canvasEditor
    .use(DringPlugin)
    .use(PolygonModifyPlugin)
    .use(AlignGuidLinePlugin)
    .use(ControlsPlugin)
    // .use(ControlsRotatePlugin)
    .use(CenterAlignPlugin)
    .use(LayerPlugin)
    .use(CopyPlugin)
    .use(MoveHotKeyPlugin)
    .use(DeleteHotKeyPlugin)
    .use(GroupPlugin)
    .use(DrawLinePlugin)
    .use(GroupTextEditorPlugin)
    .use(GroupAlignPlugin)
    .use(WorkspacePlugin)
    .use(HistoryPlugin)
    .use(FlipPlugin)
    .use(RulerPlugin)
    .use(DrawPolygonPlugin)
    .use(FreeDrawPlugin)
    .use(PathTextPlugin)
    .use(SimpleClipImagePlugin)
    .use(BarCodePlugin)
    .use(QrCodePlugin)
    .use(FontPlugin, {
      repoSrc: APIHOST,
    })
    .use(MaterialPlugin, {
      repoSrc: APIHOST,
    })
    .use(WaterMarkPlugin)
    .use(PsdPlugin)
    .use(ImageStroke)
    .use(ResizePlugin)
    .use(LockPlugin)
    .use(AddBaseTypePlugin)
    .use(MaskPlugin);

  state.show = true;
  // 默认打开标尺
  if (state.ruler) {
    canvasEditor.rulerEnable();
  }
});

// 处理拖拽放置
const handleDrop = async (event: DragEvent) => {
  event.preventDefault();
  const shapeData = event.dataTransfer?.getData('shape');
  if (shapeData) {
    const shape = JSON.parse(shapeData);
    // 重新创建函数，因为函数不能被 JSON 序列化
    let item: any;
    if (shape.key === 'rectangle') {
      item = new fabric.Rect({ width: 100, height: 100, fill: '#4A90E2' });
    } else if (shape.key === 'circle') {
      item = new fabric.Circle({ radius: 50, fill: '#E74C3C' });
    } else if (shape.key === 'triangle') {
      item = new fabric.Triangle({ width: 100, height: 100, fill: '#2ECC71' });
    } else if (shape.key === 'star') {
      // 手动创建星形，因为 fabric.Star 可能不存在或类型定义缺失
      const points = 5;
      const outerRadius = 50;
      const innerRadius = 25;
      const path = [];
      for (let i = 0; i <= 2 * points; i++) {
        const angle = (i * Math.PI) / points - Math.PI / 2;
        const radius = i % 2 === 0 ? outerRadius : innerRadius;
        const x = radius * Math.cos(angle);
        const y = radius * Math.sin(angle);
        path.push(i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`);
      }
      item = new fabric.Path(path.join(' '), { fill: '#F39C12' });
    } else if (shape.key === 'arrow') {
      const path = 'M 0 50 L 100 50 L 80 30 L 100 50 L 80 70 Z';
      item = new fabric.Path(path, { fill: '#9B59B6' });
    } else if (shape.key === 'border1') {
      item = new fabric.Rect({
        width: 200,
        height: 150,
        fill: 'transparent',
        stroke: '#34495E',
        strokeWidth: 3,
        strokeDashArray: [5, 5],
      });
    } else if (shape.key === 'divider') {
      item = new fabric.Line([0, 0, 200, 0], {
        stroke: '#7F8C8D',
        strokeWidth: 2,
        strokeDashArray: [3, 3],
      });
    } else if (shape.key === 'dot-pattern') {
      item = new fabric.Rect({ width: 150, height: 150, fill: 'rgba(189, 195, 199, 0.3)' });
    } else if (shape.key === 'wood') {
      item = new fabric.Rect({ width: 150, height: 100, fill: '#D2691E' });
    } else if (shape.key === 'metal') {
      item = new fabric.Rect({ width: 150, height: 100, fill: '#7F8C8D' });
    } else if (shape.key === 'paper') {
      item = new fabric.Rect({ width: 150, height: 100, fill: '#F4EEDB' });
    } else if (shape.key.startsWith('custom-')) {
      // 处理自定义素材
      if (shape.src?.endsWith('.svg')) {
        await new Promise((resolve) => {
          fabric.loadSVGFromURL(shape.src, (objects) => {
            item = fabric.util.groupSVGElements(objects, { name: shape.name });
            resolve(true);
          });
        });
      } else if (shape.src) {
        await new Promise((resolve) => {
          fabric.Image.fromURL(shape.src, (img) => {
            item = img;
            resolve(true);
          });
        });
      } else {
        console.log('自定义素材拖拽:', shape.key, shape);
      }
    }

    if (item) {
      canvasEditor.addBaseType(item, { scale: true, event: event.nativeEvent });
    }
  }
};

// 处理拖拽经过
const handleDragOver = (event: DragEvent) => {
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'copy';
  }
};

onUnmounted(() => canvasEditor.destory());
const rulerSwitch = (val) => {
  if (val) {
    canvasEditor.rulerEnable();
  } else {
    canvasEditor.rulerDisable();
  }
  // 使标尺开关组件失焦，避免响应键盘的空格事件
  const activeElement = document.activeElement;
  if (activeElement && 'blur' in activeElement) {
    (activeElement as HTMLElement).blur();
  }
};

provide('fabric', fabric);
provide('canvasEditor', canvasEditor);
// provide('mixinState', mixinState);
</script>

<style lang="less" scoped>
:deep(.ivu-layout-header) {
  --height: 45px;
  padding: 0 0px;
  border-bottom: 1px solid #eef2f8;
  background: #fff;
  height: var(--height);
  line-height: var(--height);
  display: flex;
  justify-content: space-between;
}

.home,
.ivu-layout {
  height: 100vh;
}

.icon {
  display: block;
}

.canvas-box {
  position: relative;
}

// 画布内阴影
.inside-shadow {
  position: absolute;
  width: 100%;
  height: 100%;
  box-shadow: inset 0 0 9px 2px #0000001f;
  z-index: 2;
  pointer-events: none;
}

#canvas {
  width: 300px;
  height: 300px;
  margin: 0 auto;
}

#workspace {
  flex: 1;
  width: 100%;
  position: relative;
  background: #f1f1f1;
  overflow: hidden;
}

// 标尺
.switch {
  margin-right: 10px;
}

// 网格背景
.design-stage-grid {
  --offsetX: 0px;
  --offsetY: 0px;
  --size: 16px;
  --color: #dedcdc;
  background-image: linear-gradient(
      45deg,
      var(--color) 25%,
      transparent 0,
      transparent 75%,
      var(--color) 0
    ),
    linear-gradient(45deg, var(--color) 25%, transparent 0, transparent 75%, var(--color) 0);
  background-position: var(--offsetX) var(--offsetY),
    calc(var(--size) + var(--offsetX)) calc(var(--size) + var(--offsetY));
  background-size: calc(var(--size) * 2) calc(var(--size) * 2);
}
</style>
