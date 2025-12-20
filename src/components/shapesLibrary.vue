<!--
 * @Author: 秦少卫
 * @Date: 2024-07-12 10:00:00
 * @LastEditors: 秦少卫
 * @LastEditTime: 2024-07-12 17:00:00
 * @Description: 形状库面板组件
-->

<template>
  <div class="shapes-library">
    <!-- 标签页切换 -->
    <div class="library-tabs">
      <div
        v-for="tab in tabs"
        :key="tab.id"
        :class="['tab-item', { active: activeTab === tab.id }]"
        @click="activeTab = tab.id"
      >
        <span class="tab-icon">{{ tab.icon }}</span>
        <span class="tab-label">{{ tab.label }}</span>
      </div>
    </div>

    <!-- 内容区域 -->
    <div class="library-content">
      <!-- 基础形状 -->
      <div v-if="activeTab === 'basic'" class="shape-category">
        <h3 class="category-title">基础形状</h3>
        <div class="shape-grid">
          <div
            v-for="shape in basicShapes"
            :key="shape.id"
            class="shape-item"
            draggable="true"
            @dragstart="onDragStart($event, shape)"
            @click="onAddShape(shape)"
            :title="shape.name"
          >
            <div class="shape-preview" :style="{ background: shape.color }">
              <component :is="shape.icon" v-if="shape.icon" />
              <div v-else class="shape-placeholder">{{ shape.name }}</div>
            </div>
            <span class="shape-name">{{ shape.name }}</span>
          </div>
        </div>
      </div>

      <!-- 装饰元素 -->
      <div v-if="activeTab === 'decorations'" class="shape-category">
        <h3 class="category-title">装饰元素</h3>
        <div class="shape-grid">
          <div
            v-for="decoration in decorations"
            :key="decoration.id"
            class="shape-item"
            draggable="true"
            @dragstart="onDragStart($event, decoration)"
            @click="onAddShape(decoration)"
            :title="decoration.name"
          >
            <div class="shape-preview">
              <div class="decoration-preview" :style="decoration.style"></div>
            </div>
            <span class="shape-name">{{ decoration.name }}</span>
          </div>
        </div>
      </div>

      <!-- 材质纹理 -->
      <div v-if="activeTab === 'textures'" class="shape-category">
        <h3 class="category-title">材质纹理</h3>
        <div class="shape-grid">
          <div
            v-for="texture in textures"
            :key="texture.id"
            class="shape-item"
            draggable="true"
            @dragstart="onDragStart($event, texture)"
            @click="onAddShape(texture)"
            :title="texture.name"
          >
            <div
              class="shape-preview texture-preview"
              :style="{ backgroundImage: `url(${texture.url})`, backgroundSize: 'cover' }"
            ></div>
            <span class="shape-name">{{ texture.name }}</span>
          </div>
        </div>
      </div>

      <!-- 自定义导入 -->
      <div v-if="activeTab === 'custom'" class="shape-category">
        <h3 class="category-title">自定义导入</h3>
        <div class="custom-import-section">
          <input
            ref="fileInput"
            type="file"
            accept=".svg,.png,.jpg,.jpeg"
            style="display: none"
            @change="onFileImport"
          />
          <button class="import-button" @click="triggerFileImport">
            <span class="import-icon">📁</span>
            选择文件 (SVG/PNG/JPG)
          </button>
          <div class="import-hint">支持 SVG、PNG、JPG 格式</div>

          <!-- 已导入素材列表 -->
          <div v-if="customAssets.length > 0" class="custom-assets">
            <h4>已导入素材</h4>
            <div class="shape-grid">
              <div
                v-for="asset in customAssets"
                :key="asset.id"
                class="shape-item"
                draggable="true"
                @dragstart="onDragStart($event, asset)"
                @click="onAddCustomAsset(asset)"
                @contextmenu.prevent="removeCustomAsset(asset.id)"
                :title="asset.name"
              >
                <div class="shape-preview">
                  <img
                    :src="asset.url"
                    alt="{{ asset.name }}"
                    style="width: 100%; height: 100%; object-fit: contain"
                  />
                </div>
                <span class="shape-name">{{ asset.name }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup name="ShapesLibrary">
import { ref } from 'vue';
import useSelect from '@/hooks/select';
import { v4 as uuid } from 'uuid';

const { canvasEditor } = useSelect();

// 标签页配置
const tabs = [
  { id: 'basic', label: '基础形状', icon: '🔷' },
  { id: 'decorations', label: '装饰元素', icon: '✨' },
  { id: 'textures', label: '材质纹理', icon: '🎨' },
  { id: 'custom', label: '自定义', icon: '📂' },
];

const activeTab = ref('basic');

// 基础形状数据
const basicShapes = [
  { id: 'rectangle', name: '矩形', type: 'rectangle', color: '#4A90E2', width: 200, height: 150 },
  { id: 'circle', name: '圆形', type: 'circle', color: '#50E3C2', radius: 80 },
  { id: 'triangle', name: '三角形', type: 'triangle', color: '#F5A623', size: 160 },
  { id: 'star', name: '星形', type: 'star', color: '#F8E71C', points: 5, radius: 80 },
  { id: 'arrow', name: '箭头', type: 'arrow', color: '#D0021B', width: 200, height: 100 },
  { id: 'diamond', name: '菱形', type: 'diamond', color: '#9013FE', size: 160 },
  { id: 'pentagon', name: '五边形', type: 'pentagon', color: '#00BFA5', size: 160 },
  { id: 'hexagon', name: '六边形', type: 'hexagon', color: '#FF6B6B', size: 160 },
];

// 装饰元素数据
const decorations = [
  {
    id: 'border-1',
    name: '边框1',
    type: 'border',
    style: { border: '3px solid #4A90E2', width: '100%', height: '100%' },
  },
  {
    id: 'border-2',
    name: '边框2',
    type: 'border',
    style: { border: '2px dashed #F5A623', width: '100%', height: '100%' },
  },
  {
    id: 'divider-1',
    name: '分割线1',
    type: 'divider',
    style: {
      height: '2px',
      background: 'linear-gradient(to right, #4A90E2, #50E3C2)',
      width: '100%',
      marginTop: '40%',
    },
  },
  {
    id: 'divider-2',
    name: '分割线2',
    type: 'divider',
    style: {
      height: '2px',
      background:
        'repeating-linear-gradient(90deg, #F5A623 0px, #F5A623 20px, transparent 20px, transparent 40px)',
      width: '100%',
      marginTop: '40%',
    },
  },
  {
    id: 'deco-1',
    name: '装饰图案1',
    type: 'pattern',
    style: {
      background: 'radial-gradient(circle, #F8E71C 2px, transparent 2px)',
      backgroundSize: '10px 10px',
      width: '100%',
      height: '100%',
    },
  },
  {
    id: 'deco-2',
    name: '装饰图案2',
    type: 'pattern',
    style: {
      background:
        'linear-gradient(45deg, #D0021B 25%, transparent 25%, transparent 75%, #D0021B 75%, #D0021B)',
      backgroundSize: '20px 20px',
      width: '100%',
      height: '100%',
    },
  },
];

// 材质纹理数据
const textures = [
  {
    id: 'wood',
    name: '木纹',
    type: 'texture',
    url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiPgogIDxmaWx0ZXIgaWQ9Im5vaXNlIj4KICAgIDxmZVR1cmJ1bGVuY2UgdHlwZT0iZnJhY3RhbE5vaXNlIiBiYXNlRnJlcXVlbmN5PSIwLjA1IiBudW1PY3RhdmVzPSIyIiBzdGl0Y2hUaWxlcz0ic3RpdGNoIj4KICAgICAgPGZlQ29sb3JNYXRyaXggdHlwZT0ic2F0dXJhdGUiIHZhbHVlcz0iMCIvPgogICAgPC9mZVR1cmJ1bGVuY2U+CiAgPC9maWx0ZXI+CiAgPHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsdGVyPSJ1cmwoI25vaXNlKSIgZmlsbD0iI0ZGRkZGRiIgLz4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWx0ZXI9InVybCgjbm9pc2UpIiBmaWxsPSIjRkZGRkZGIiBvcGFjaXR5PSIwLjA1IiAvPgogIDxwYXRoIGQ9Ik0wIDBoMTAwdjEwMEgweiIgZmlsdGVyPSJ1cmwoI25vaXNlKSIgZmlsbD0iIzAwMDAwMCIvPgogIDxwYXRoIGQ9Ik0wIDBoMTAwdjEwMEgweiIgZmlsdGVyPSJ1cmwoI25vaXNlKSIgZmlsbD0iI0ZGRkZGRiIgb3BhY2l0eT0iMC4wNSIvPgogPC9zdmc+',
  },
  {
    id: 'metal',
    name: '金属',
    type: 'texture',
    url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiPgogIDxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbHRlcj0idXJsKCNub2lzZSkpIiBmaWxsPSIjRkZGRkZGIiAvPgogIDxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbHRlcj0idXJsKCNub2lzZSkpIiBmaWxsPSIjRjNGM0YzIiBvcGFjaXR5PSIwLjEiIC8+CiAgPHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsdGVyPSJ1cmwoI25vaXNlKSIgZmlsbD0iI0YxRjFGMCIgb3BhY2l0eT0iMC4wNSIgLz4KICA8cGF0aCBkPSJNMCB0aCB1MDB2MTAwaC0xMDB6IiBmaWx0ZXI9InVybCgjbm9pc2UpIiBmaWxsPSIjRjNGM0YzIi8+CiAgPHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsdGVyPSJ1cmwoI25vaXNlKSIgZmlsbD0iIzAwMDAwMCIgb3BhY2l0eT0iMC4wNSIgLz4KPC9zdmc+',
  },
  {
    id: 'paper',
    name: '纸张',
    type: 'texture',
    url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiPgogIDxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbHRlcj0idXJsKCNub2lzZSkpIiBmaWxsPSIjRkZGRkZGIiAvPgogIDxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbHRlcj0idXJsKCNub2lzZSkpIiBmaWxsPSIjRjNGM0YzIiBvcGFjaXR5PSIwLjAxIiAvPgogIDxwYXRoIGQ9Ik0wIDBoMTAwdjEwMEgweiIgZmlsdGVyPSJ1cmwoI25vaXNlKSIgZmlsbD0iI0ZGRkZGRiIgLz4KPC9zdmc+',
  },
  {
    id: 'fabric',
    name: '布料',
    type: 'texture',
    url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiPgogIDxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbHRlcj0idXJsKCNub2lzZSkpIiBmaWxsPSIjRkZGRkZGIiAvPgogIDxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbHRlcj0idXJsKCNub2lzZSkpIiBmaWxsPSIjRjNGM0YzIiBvcGFjaXR5PSIwLjAzIiAvPgogIDxwYXRoIGQ9Ik0wIDBoMTAwdjEwMEgweiIgZmlsdGVyPSJ1cmwoI25vaXNlKSIgZmlsbD0iI0YxRjFGMCIgb3BhY2l0eT0iMC4wMiIgLz4KPC9zdmc+',
  },
];

// 自定义素材
const customAssets = ref([]);
const fileInput = ref(null);

// 创建基础形状
const createBasicShape = (shape) => {
  const { fabric } = window;
  let item;

  switch (shape.type) {
    case 'rectangle':
      item = new fabric.Rect({
        width: shape.width,
        height: shape.height,
        fill: shape.color,
        stroke: '#333',
        strokeWidth: 2,
      });
      break;
    case 'circle':
      item = new fabric.Circle({
        radius: shape.radius,
        fill: shape.color,
        stroke: '#333',
        strokeWidth: 2,
      });
      break;
    case 'triangle':
      item = new fabric.Triangle({
        width: shape.size,
        height: shape.size,
        fill: shape.color,
        stroke: '#333',
        strokeWidth: 2,
      });
      break;
    case 'star':
      item = new fabric.Star({
        radius: shape.radius,
        points: shape.points,
        fill: shape.color,
        stroke: '#333',
        strokeWidth: 2,
      });
      break;
    case 'arrow': {
      // 简单箭头形状
      const path = `M 0 0 L ${shape.width} 0 L ${shape.width - 20} ${shape.height / 2} L ${
        shape.width
      } ${shape.height} L 0 ${shape.height} Z`;
      item = new fabric.Path(path, {
        fill: shape.color,
        stroke: '#333',
        strokeWidth: 2,
      });
      break;
    }
    case 'diamond': {
      const diamondPath = `M 0 ${shape.size / 2} L ${shape.size / 2} 0 L ${shape.size} ${
        shape.size / 2
      } L ${shape.size / 2} ${shape.size} Z`;
      item = new fabric.Path(diamondPath, {
        fill: shape.color,
        stroke: '#333',
        strokeWidth: 2,
      });
      break;
    }
    case 'pentagon':
      item = new fabric.Polygon(
        [
          { x: shape.size / 2, y: 0 },
          { x: shape.size, y: shape.size * 0.38 },
          { x: shape.size * 0.82, y: shape.size },
          { x: shape.size * 0.18, y: shape.size },
          { x: 0, y: shape.size * 0.38 },
        ],
        {
          fill: shape.color,
          stroke: '#333',
          strokeWidth: 2,
        }
      );
      break;
    case 'hexagon':
      item = new fabric.Polygon(
        [
          { x: shape.size / 2, y: 0 },
          { x: shape.size, y: shape.size * 0.25 },
          { x: shape.size, y: shape.size * 0.75 },
          { x: shape.size / 2, y: shape.size },
          { x: 0, y: shape.size * 0.75 },
          { x: 0, y: shape.size * 0.25 },
        ],
        {
          fill: shape.color,
          stroke: '#333',
          strokeWidth: 2,
        }
      );
      break;
    default:
      return null;
  }

  return item;
};

// 创建装饰元素
const createDecoration = (decoration) => {
  const { fabric } = window;
  let item;

  switch (decoration.type) {
    case 'border': {
      item = new fabric.Rect({
        width: 200,
        height: 150,
        fill: 'transparent',
        stroke: decoration.style.border?.split(' ')[2] || '#4A90E2',
        strokeWidth: parseInt(decoration.style.border?.split(' ')[0] || '3'),
        strokeDashArray: decoration.style.border?.includes('dashed') ? [5, 5] : undefined,
      });
      break;
    }
    case 'divider': {
      const height = decoration.style.height === '2px' ? 2 : 10;
      const width = 200;
      item = new fabric.Rect({
        width: width,
        height: height,
        fill: decoration.style.background || '#4A90E2',
      });
      break;
    }
    case 'pattern': {
      item = new fabric.Rect({
        width: 200,
        height: 150,
        fill: new fabric.Pattern({
          source: () => {
            const patternCanvas = document.createElement('canvas');
            patternCanvas.width = 20;
            patternCanvas.height = 20;
            const patternCtx = patternCanvas.getContext('2d');
            if (patternCtx) {
              if (decoration.style.background.includes('radial-gradient')) {
                const gradient = patternCtx.createRadialGradient(10, 10, 2, 10, 10, 10);
                gradient.addColorStop(0, '#F8E71C');
                gradient.addColorStop(1, 'transparent');
                patternCtx.fillStyle = gradient;
                patternCtx.fillRect(0, 0, 20, 20);
              } else if (decoration.style.background.includes('linear-gradient')) {
                const gradient = patternCtx.createLinearGradient(0, 0, 20, 20);
                gradient.addColorStop(0, '#D0021B');
                gradient.addColorStop(0.5, 'transparent');
                gradient.addColorStop(1, '#D0021B');
                patternCtx.fillStyle = gradient;
                patternCtx.fillRect(0, 0, 20, 20);
              }
            }
            return patternCanvas;
          },
        }),
      });
      break;
    }
    default:
      return null;
  }

  return item;
};

// 创建材质纹理
const createTexture = (texture) => {
  const { fabric } = window;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const pattern = new fabric.Pattern({
        source: img,
        repeat: 'repeat',
      });
      const item = new fabric.Rect({
        width: 200,
        height: 150,
        fill: pattern,
      });
      resolve(item);
    };
    img.src = texture.url;
  });
};

// 添加形状到画布
const onAddShape = async (shape) => {
  let item;

  if (shape.type === 'border' || shape.type === 'divider' || shape.type === 'pattern') {
    item = createDecoration(shape);
  } else if (shape.type === 'texture') {
    item = await createTexture(shape);
  } else {
    item = createBasicShape(shape);
  }

  if (item) {
    canvasEditor.addBaseType(item, { scale: true });
  }
};

// 拖拽开始
const onDragStart = (event, shape) => {
  event.dataTransfer.effectAllowed = 'copy';
  event.dataTransfer.setData('application/vue-fabric-editor-shape', JSON.stringify(shape));
};

// 触发文件导入
const triggerFileImport = () => {
  fileInput.value?.click();
};

// 文件导入处理
const onFileImport = (event) => {
  const files = event.target.files;
  if (files && files.length > 0) {
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        customAssets.value.push({
          id: uuid(),
          name: file.name,
          type: 'custom',
          url: e.target.result,
          file: file,
        });
      };
      reader.readAsDataURL(file);
    });
  }
  // 清空文件输入
  event.target.value = '';
};

// 添加自定义素材
const onAddCustomAsset = (asset) => {
  const img = new Image();
  img.onload = async () => {
    const imgItem = await canvasEditor.createImgByElement(img);
    canvasEditor.addBaseType(imgItem, { scale: true });
  };
  img.src = asset.url;
};

// 移除自定义素材
const removeCustomAsset = (id) => {
  customAssets.value = customAssets.value.filter((asset) => asset.id !== id);
};
</script>

<style scoped lang="less">
.shapes-library {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 4px;
  overflow: hidden;

  .library-tabs {
    display: flex;
    border-bottom: 1px solid #eee;
    background: #f8f9fa;

    .tab-item {
      flex: 1;
      padding: 12px;
      text-align: center;
      cursor: pointer;
      transition: all 0.3s;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      font-size: 14px;

      &:hover {
        background: #e9ecef;
      }

      &.active {
        background: #fff;
        color: #4a90e2;
        border-bottom: 2px solid #4a90e2;
      }

      .tab-icon {
        font-size: 16px;
      }
    }
  }

  .library-content {
    flex: 1;
    overflow-y: auto;
    padding: 16px;

    .shape-category {
      margin-bottom: 24px;

      .category-title {
        font-size: 16px;
        font-weight: 600;
        margin-bottom: 12px;
        color: #333;
      }

      .shape-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
        gap: 12px;
      }

      .shape-item {
        cursor: pointer;
        transition: all 0.3s;
        border: 1px solid #eee;
        border-radius: 4px;
        padding: 8px;
        text-align: center;

        &:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
          border-color: #4a90e2;
        }

        .shape-preview {
          width: 60px;
          height: 60px;
          margin: 0 auto 8px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #f8f9fa;
          overflow: hidden;
        }

        .shape-name {
          font-size: 12px;
          color: #666;
          display: block;
        }
      }
    }

    .custom-import-section {
      text-align: center;

      .import-button {
        padding: 12px 24px;
        background: #4a90e2;
        color: #fff;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        margin-bottom: 8px;
        display: inline-flex;
        align-items: center;
        gap: 8px;

        &:hover {
          background: #357abd;
        }
      }

      .import-hint {
        font-size: 12px;
        color: #999;
        margin-bottom: 16px;
      }

      .custom-assets {
        margin-top: 24px;

        h4 {
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 12px;
          color: #333;
        }
      }
    }
  }
}
</style>
