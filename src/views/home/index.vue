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
        <div id="workspace" @drop="onDrop" @dragover="onDragOver">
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

// 拖拽放置事件
const onDrop = async (event: DragEvent) => {
  event.preventDefault();

  try {
    if (!event.dataTransfer) return;
    const shapeData = JSON.parse(
      event.dataTransfer.getData('application/vue-fabric-editor-shape') || 'null'
    ) as any;
    if (!shapeData) return;

    // 创建形状
    if (shapeData.type === 'custom') {
      // 自定义素材
      const img = new Image();
      img.onload = async () => {
        const imgItem = await canvasEditor.createImgByElement(img);
        canvasEditor.addBaseType(imgItem, {
          scale: true,
          event: event,
          center: false,
        });
      };
      img.src = shapeData.url;
    } else {
      // 基础形状
      let item: any;

      switch (shapeData.type) {
        case 'rectangle':
          item = new fabric.Rect({
            width: shapeData.width,
            height: shapeData.height,
            fill: shapeData.color,
            stroke: '#333',
            strokeWidth: 2,
          });
          break;
        case 'circle':
          item = new fabric.Circle({
            radius: shapeData.radius,
            fill: shapeData.color,
            stroke: '#333',
            strokeWidth: 2,
          });
          break;
        case 'triangle':
          item = new fabric.Triangle({
            width: shapeData.size,
            height: shapeData.size,
            fill: shapeData.color,
            stroke: '#333',
            strokeWidth: 2,
          });
          break;
        case 'star': {
          // 使用自定义路径创建星形
          const starPath = `M 0,-${shapeData.radius} L ${shapeData.radius * 0.38},-${
            shapeData.radius * 0.38
          } L ${shapeData.radius},-${shapeData.radius * 0.38} L ${shapeData.radius * 0.55},${
            shapeData.radius * 0.19
          } L ${shapeData.radius * 0.76},${shapeData.radius} L 0,${shapeData.radius * 0.4} L -${
            shapeData.radius * 0.76
          },${shapeData.radius} L -${shapeData.radius * 0.55},${shapeData.radius * 0.19} L -${
            shapeData.radius
          },-${shapeData.radius * 0.38} L -${shapeData.radius * 0.38},-${
            shapeData.radius * 0.38
          } Z`;
          item = new fabric.Path(starPath, {
            fill: shapeData.color,
            stroke: '#333',
            strokeWidth: 2,
          });
          break;
        }
        case 'arrow': {
          const path = `M 0 0 L ${shapeData.width} 0 L ${shapeData.width - 20} ${
            shapeData.height / 2
          } L ${shapeData.width} ${shapeData.height} L 0 ${shapeData.height} Z`;
          item = new fabric.Path(path, {
            fill: shapeData.color,
            stroke: '#333',
            strokeWidth: 2,
          });
          break;
        }
        case 'diamond': {
          const diamondPath = `M 0 ${shapeData.size / 2} L ${shapeData.size / 2} 0 L ${
            shapeData.size
          } ${shapeData.size / 2} L ${shapeData.size / 2} ${shapeData.size} Z`;
          item = new fabric.Path(diamondPath, {
            fill: shapeData.color,
            stroke: '#333',
            strokeWidth: 2,
          });
          break;
        }
        case 'pentagon':
          item = new fabric.Polygon(
            [
              { x: shapeData.size / 2, y: 0 },
              { x: shapeData.size, y: shapeData.size * 0.38 },
              { x: shapeData.size * 0.82, y: shapeData.size },
              { x: shapeData.size * 0.18, y: shapeData.size },
              { x: 0, y: shapeData.size * 0.38 },
            ],
            {
              fill: shapeData.color,
              stroke: '#333',
              strokeWidth: 2,
            }
          );
          break;
        case 'hexagon':
          item = new fabric.Polygon(
            [
              { x: shapeData.size / 2, y: 0 },
              { x: shapeData.size, y: shapeData.size * 0.25 },
              { x: shapeData.size, y: shapeData.size * 0.75 },
              { x: shapeData.size / 2, y: shapeData.size },
              { x: 0, y: shapeData.size * 0.75 },
              { x: 0, y: shapeData.size * 0.25 },
            ],
            {
              fill: shapeData.color,
              stroke: '#333',
              strokeWidth: 2,
            }
          );
          break;
        case 'border': {
          item = new fabric.Rect({
            width: 200,
            height: 150,
            fill: 'transparent',
            stroke: shapeData.style?.border?.split(' ')[2] || '#4A90E2',
            strokeWidth: parseInt(shapeData.style?.border?.split(' ')[0] || '3'),
            strokeDashArray: shapeData.style?.border?.includes('dashed') ? [5, 5] : undefined,
          });
          break;
        }
        case 'divider': {
          const height = shapeData.style?.height === '2px' ? 2 : 10;
          const width = 200;
          item = new fabric.Rect({
            width: width,
            height: height,
            fill: shapeData.style?.background || '#4A90E2',
          });
          break;
        }
        case 'pattern': {
          const patternCanvas = document.createElement('canvas');
          patternCanvas.width = 20;
          patternCanvas.height = 20;
          const patternCtx = patternCanvas.getContext('2d');
          if (patternCtx) {
            if (shapeData.style?.background?.includes('radial-gradient')) {
              const gradient = patternCtx.createRadialGradient(10, 10, 2, 10, 10, 10);
              gradient.addColorStop(0, '#F8E71C');
              gradient.addColorStop(1, 'transparent');
              patternCtx.fillStyle = gradient;
              patternCtx.fillRect(0, 0, 20, 20);
            } else if (shapeData.style?.background?.includes('linear-gradient')) {
              const gradient = patternCtx.createLinearGradient(0, 0, 20, 20);
              gradient.addColorStop(0, '#D0021B');
              gradient.addColorStop(0.5, 'transparent');
              gradient.addColorStop(1, '#D0021B');
              patternCtx.fillStyle = gradient;
              patternCtx.fillRect(0, 0, 20, 20);
            }
          }
          item = new fabric.Rect({
            width: 200,
            height: 150,
            fill: new fabric.Pattern({
              source: patternCanvas as any,
            }),
          });
          break;
        }
        case 'texture': {
          // 材质纹理需要异步加载
          const img = new Image();
          img.onload = () => {
            const pattern = new fabric.Pattern({
              source: img,
              repeat: 'repeat',
            });
            const textureItem = new fabric.Rect({
              width: 200,
              height: 150,
              fill: pattern,
            });
            canvasEditor.addBaseType(textureItem, {
              scale: true,
              event: event,
              center: false,
            });
          };
          img.src = shapeData.url;
          return;
        }
        default:
          return;
      }

      if (item) {
        canvasEditor.addBaseType(item, {
          scale: true,
          event: event,
          center: false,
        });
      }
    }
  } catch (error) {
    // console.error('Failed to process dropped shape:', error);
  }
};

// 拖拽经过事件
const onDragOver = (event: DragEvent) => {
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'copy';
  }
};

onUnmounted(() => canvasEditor.destory());
const rulerSwitch = (val: boolean) => {
  if (val) {
    canvasEditor.rulerEnable();
  } else {
    canvasEditor.rulerDisable();
  }
  // 使标尺开关组件失焦，避免响应键盘的空格事件
  const activeElement = document.activeElement as HTMLElement;
  if (activeElement?.blur) {
    activeElement.blur();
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
