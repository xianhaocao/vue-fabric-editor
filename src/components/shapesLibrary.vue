<!--
 * @Author: AI Assistant
 * @Date: 2025-05-23 10:00:00
 * @Description: 形状库/素材库面板
-->

<template>
  <div class="shapes-library">
    <div class="library-header">
      <h3>形状库</h3>
      <upload-material @upload-success="handleUploadSuccess"></upload-material>
    </div>

    <div class="library-tabs">
      <div
        v-for="tab in tabs"
        :key="tab.key"
        :class="['tab-item', { active: activeTab === tab.key }]"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
      </div>
    </div>

    <div class="library-content">
      <!-- 基础形状 -->
      <div v-if="activeTab === 'basic'" class="shape-grid">
        <div
          v-for="shape in basicShapes"
          :key="shape.key"
          class="shape-item"
          draggable="true"
          @dragstart="onDragStart($event, shape)"
          @click="onShapeClick(shape)"
        >
          <div class="shape-preview" v-html="shape.preview"></div>
          <span class="shape-name">{{ shape.name }}</span>
        </div>
      </div>

      <!-- 装饰元素 -->
      <div v-if="activeTab === 'decorative'" class="shape-grid">
        <div
          v-for="decor in decorativeElements"
          :key="decor.key"
          class="shape-item"
          draggable="true"
          @dragstart="onDragStart($event, decor)"
          @click="onShapeClick(decor)"
        >
          <div class="shape-preview" v-html="decor.preview"></div>
          <span class="shape-name">{{ decor.name }}</span>
        </div>
      </div>

      <!-- 材质纹理 -->
      <div v-if="activeTab === 'textures'" class="shape-grid">
        <div
          v-for="texture in textures"
          :key="texture.key"
          class="shape-item"
          draggable="true"
          @dragstart="onDragStart($event, texture)"
          @click="onShapeClick(texture)"
        >
          <div class="shape-preview" :style="{ background: texture.background }"></div>
          <span class="shape-name">{{ texture.name }}</span>
        </div>
      </div>

      <!-- 自定义素材 -->
      <div v-if="activeTab === 'custom'">
        <div class="upload-section">
          <Upload
            action=""
            :before-upload="handleFileUpload"
            :show-upload-list="false"
            accept=".svg,.png,.jpg,.jpeg"
            multiple
          >
            <Button type="primary" icon="md-add">上传素材</Button>
            <span style="margin-left: 10px; color: #666">支持 SVG、PNG、JPG 格式</span>
          </Upload>
        </div>
        <div class="shape-grid">
          <div
            v-for="(item, index) in customAssets"
            :key="index"
            class="shape-item"
            draggable="true"
            @dragstart="onDragStart($event, item)"
            @click="onShapeClick(item)"
          >
            <div class="shape-preview">
              <img v-if="item.type === 'image'" :src="item.src" alt="" />
              <div v-else v-html="item.content"></div>
            </div>
            <span class="shape-name">{{ item.name }}</span>
            <Icon
              type="ios-close-circle"
              class="remove-icon"
              @click.stop="removeCustomAsset(index)"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup name="ShapesLibrary">
import { ref } from 'vue';
import useSelect from '@/hooks/select';
import { fabric } from 'fabric';
import { Upload, Button, Icon } from 'view-ui-plus';

const { canvasEditor } = useSelect();

const activeTab = ref('basic');
const customAssets = ref([]);

// 标签页
const tabs = [
  { key: 'basic', label: '基础形状' },
  { key: 'decorative', label: '装饰元素' },
  { key: 'textures', label: '材质纹理' },
  { key: 'custom', label: '自定义素材' },
];

// 基础形状
const basicShapes = [
  {
    key: 'rect',
    name: '矩形',
    type: 'shape',
    preview:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/></svg>',
    create: () => {
      const rect = new fabric.Rect({
        width: 150,
        height: 100,
        fill: '#ff6b6b',
        stroke: '#333',
        strokeWidth: 2,
        cornerColor: '#ff6b6b',
        cornerStyle: 'circle',
      });
      return rect;
    },
  },
  {
    key: 'circle',
    name: '圆形',
    type: 'shape',
    preview:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>',
    create: () => {
      const circle = new fabric.Circle({
        radius: 75,
        fill: '#4ecdc4',
        stroke: '#333',
        strokeWidth: 2,
        cornerColor: '#4ecdc4',
        cornerStyle: 'circle',
      });
      return circle;
    },
  },
  {
    key: 'triangle',
    name: '三角形',
    type: 'shape',
    preview:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2"><polygon points="12 2 2 22 22 22"/></svg>',
    create: () => {
      const triangle = new fabric.Triangle({
        width: 150,
        height: 120,
        fill: '#45b7d1',
        stroke: '#333',
        strokeWidth: 2,
        cornerColor: '#45b7d1',
        cornerStyle: 'circle',
      });
      return triangle;
    },
  },
  {
    key: 'star',
    name: '星形',
    type: 'shape',
    preview:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9 17 14.74 18.18 21.02 12 17.77 5.82 21.02 7 14.74 2 9 8.91 8.26 12 2"/></svg>',
    create: () => {
      const star = new fabric.Star({
        radius: 75,
        innerRadius: 35,
        points: 5,
        fill: '#f9ca24',
        stroke: '#333',
        strokeWidth: 2,
        cornerColor: '#f9ca24',
        cornerStyle: 'circle',
      });
      return star;
    },
  },
  {
    key: 'arrow',
    name: '箭头',
    type: 'shape',
    preview:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    create: () => {
      const path = 'M 0 10 L 150 10 L 130 0 L 150 20 Z';
      const arrow = new fabric.Path(path, {
        fill: '#6c5ce7',
        stroke: '#333',
        strokeWidth: 2,
        cornerColor: '#6c5ce7',
        cornerStyle: 'circle',
      });
      return arrow;
    },
  },
];

// 装饰元素
const decorativeElements = [
  {
    key: 'border-1',
    name: '边框1',
    type: 'decorative',
    preview:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/></svg>',
    create: () => {
      const border = new fabric.Rect({
        width: 250,
        height: 180,
        fill: 'transparent',
        stroke: '#ff6b6b',
        strokeWidth: 4,
        strokeDashArray: [8, 4],
        cornerColor: '#ff6b6b',
        cornerStyle: 'circle',
      });
      return border;
    },
  },
  {
    key: 'divider-1',
    name: '分割线',
    type: 'decorative',
    preview:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    create: () => {
      const divider = new fabric.Line([0, 0, 300, 0], {
        stroke: '#4ecdc4',
        strokeWidth: 3,
        strokeDashArray: [5, 3],
        cornerColor: '#4ecdc4',
        cornerStyle: 'circle',
      });
      return divider;
    },
  },
  {
    key: 'deco-1',
    name: '装饰图案',
    type: 'decorative',
    preview:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>',
    create: () => {
      const deco = new fabric.Circle({
        radius: 40,
        fill: 'transparent',
        stroke: '#f9ca24',
        strokeWidth: 4,
        cornerColor: '#f9ca24',
        cornerStyle: 'circle',
      });
      return deco;
    },
  },
];

// 材质纹理
const textures = [
  {
    key: 'wood',
    name: '木纹',
    type: 'texture',
    background: '#8b4513',
    preview:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="#8b4513"><rect width="24" height="24"/></svg>',
    create: () => {
      const rect = new fabric.Rect({
        width: 250,
        height: 180,
        fill: '#8b4513',
        stroke: '#654321',
        strokeWidth: 2,
        cornerColor: '#8b4513',
        cornerStyle: 'circle',
      });
      return rect;
    },
  },
  {
    key: 'metal',
    name: '金属',
    type: 'texture',
    background: '#c0c0c0',
    preview:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="#c0c0c0"><rect width="24" height="24"/></svg>',
    create: () => {
      const rect = new fabric.Rect({
        width: 250,
        height: 180,
        fill: '#c0c0c0',
        stroke: '#999',
        strokeWidth: 2,
        cornerColor: '#c0c0c0',
        cornerStyle: 'circle',
      });
      return rect;
    },
  },
  {
    key: 'paper',
    name: '纸张',
    type: 'texture',
    background: '#f5f5dc',
    preview:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="#f5f5dc"><rect width="24" height="24"/></svg>',
    create: () => {
      const rect = new fabric.Rect({
        width: 250,
        height: 180,
        fill: '#f5f5dc',
        stroke: '#e0d9c8',
        strokeWidth: 2,
        cornerColor: '#f5f5dc',
        cornerStyle: 'circle',
      });
      return rect;
    },
  },
];

// 拖拽开始
const onDragStart = (event, shape) => {
  event.dataTransfer.effectAllowed = 'copy';
  event.dataTransfer.setData('shape', JSON.stringify(shape));
};

// 点击添加形状
const onShapeClick = (shape) => {
  const item = shape.create();
  canvasEditor.addBaseType(item, { scale: true });
};

// 处理文件上传
const handleFileUpload = (file) => {
  const reader = new FileReader();
  reader.onload = (e) => {
    const url = e.target.result;
    const fileName = file.name;
    const fileType = file.type.startsWith('image/') ? 'image' : 'svg';

    customAssets.value.push({
      key: 'custom-' + Date.now(),
      name: fileName,
      src: url,
      type: fileType,
      content: fileType === 'svg' ? url : '',
      create: async () => {
        if (fileType === 'svg') {
          return new Promise((resolve) => {
            fabric.loadSVGFromURL(url, (objects) => {
              const item = fabric.util.groupSVGElements(objects, { name: fileName });
              resolve(item);
            });
          });
        } else {
          return new Promise((resolve) => {
            fabric.Image.fromURL(url, (img) => {
              resolve(img);
            });
          });
        }
      },
    });
  };
  reader.readAsDataURL(file);
  return false; // 阻止自动上传
};

// 删除自定义素材
const removeCustomAsset = (index) => {
  customAssets.value.splice(index, 1);
};
</script>

<style scoped lang="less">
.shapes-library {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 16px;

  .library-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;

    h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
    }
  }

  .library-tabs {
    display: flex;
    margin-bottom: 16px;
    border-bottom: 1px solid #eee;

    .tab-item {
      padding: 8px 16px;
      cursor: pointer;
      border-bottom: 2px solid transparent;
      transition: all 0.3s;

      &:hover {
        color: #4a90e2;
      }

      &.active {
        color: #4a90e2;
        border-bottom-color: #4a90e2;
      }
    }
  }

  .library-content {
    flex: 1;
    overflow-y: auto;

    .shape-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
      gap: 12px;
    }

    .shape-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      cursor: pointer;
      padding: 8px;
      border-radius: 4px;
      transition: all 0.3s;

      &:hover {
        background-color: #f5f5f5;
        transform: translateY(-2px);
      }

      .shape-preview {
        width: 60px;
        height: 60px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 1px solid #eee;
        border-radius: 4px;
        margin-bottom: 4px;
        object-fit: cover;
      }

      .shape-name {
        font-size: 12px;
        text-align: center;
        color: #333;
      }
    }
  }
}
</style>
