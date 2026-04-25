import { create } from 'zustand';
import { 
  MindMapData, 
  MindMapNode, 
  NodeType, 
  LineStyle, 
  Point, 
  Viewport,
  DEFAULT_NODE_COLORS,
  ROOT_NODE_COLORS,
  DEFAULT_RENDER_CONFIG,
  NodeId,
  RenderConfig,
} from '@/types';
import { generateId } from '@/utils/uuid';

interface MindMapState {
  data: MindMapData;
  viewport: Viewport;
  renderConfig: RenderConfig;
  selectedNodeId: NodeId | null;
  editingNodeId: NodeId | null;
  isDragging: boolean;
  dragStart: Point | null;
  panStart: Point | null;
  initialViewport: Viewport | null;
  
  initializeMap: (title?: string) => void;
  loadMap: (data: MindMapData) => void;
  updateMapTitle: (title: string) => void;
  updateLineStyle: (style: LineStyle) => void;
  
  createNode: (parentId: NodeId | null, content?: string, index?: number) => MindMapNode;
  addNode: (parentId: NodeId | null, content?: string, index?: number) => NodeId;
  deleteNode: (nodeId: NodeId) => void;
  updateNode: (nodeId: NodeId, updates: Partial<MindMapNode>) => void;
  selectNode: (nodeId: NodeId | null) => void;
  startEditing: (nodeId: NodeId) => void;
  stopEditing: () => void;
  
  getNode: (nodeId: NodeId) => MindMapNode | undefined;
  getParent: (nodeId: NodeId) => MindMapNode | undefined;
  getChildren: (nodeId: NodeId) => MindMapNode[];
  getSiblings: (nodeId: NodeId) => MindMapNode[];
  
  setViewport: (viewport: Partial<Viewport>) => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: Point) => void;
  panBy: (delta: Point) => void;
  zoomBy: (delta: number, center?: Point) => void;
  centerOnNode: (nodeId: NodeId) => void;
  fitToView: () => void;
  
  startPanning: (screenPos: Point) => void;
  updatePanning: (screenPos: Point) => void;
  stopPanning: () => void;
  
  getVisibleNodes: () => NodeId[];
}

const createEmptyMindMap = (title: string = '新思维导图'): MindMapData => {
  const rootId = generateId();
  const now = Date.now();
  
  const rootNode: MindMapNode = {
    id: rootId,
    parentId: null,
    type: NodeType.ROOT,
    content: '中心主题',
    position: { x: 0, y: 0 },
    size: { width: 140, height: 50 },
    colors: ROOT_NODE_COLORS,
    children: [],
    attachments: [],
    isCollapsed: false,
    note: '',
    createdAt: now,
    updatedAt: now,
    order: 0,
  };
  
  return {
    id: generateId(),
    title,
    rootNodeId: rootId,
    nodes: { [rootId]: rootNode },
    createdAt: now,
    updatedAt: now,
    lineStyle: LineStyle.ORGANIC,
    zoom: 1,
    pan: { x: 0, y: 0 },
  };
};

export const useMindMapStore = create<MindMapState>((set, get) => ({
  data: createEmptyMindMap(),
  viewport: {
    left: -500,
    top: -400,
    right: 500,
    bottom: 400,
    zoom: 1,
  },
  renderConfig: DEFAULT_RENDER_CONFIG,
  selectedNodeId: null,
  editingNodeId: null,
  isDragging: false,
  dragStart: null,
  panStart: null,
  initialViewport: null,
  
  initializeMap: (title = '新思维导图') => {
    const data = createEmptyMindMap(title);
    set({
      data,
      selectedNodeId: null,
      editingNodeId: null,
    });
  },
  
  loadMap: (data: MindMapData) => {
    set({
      data,
      selectedNodeId: null,
      editingNodeId: null,
      viewport: {
        left: data.pan.x - window.innerWidth / (2 * data.zoom),
        top: data.pan.y - window.innerHeight / (2 * data.zoom),
        right: data.pan.x + window.innerWidth / (2 * data.zoom),
        bottom: data.pan.y + window.innerHeight / (2 * data.zoom),
        zoom: data.zoom,
      },
    });
  },
  
  updateMapTitle: (title: string) => {
    set((state) => ({
      data: {
        ...state.data,
        title,
        updatedAt: Date.now(),
      },
    }));
  },
  
  updateLineStyle: (style: LineStyle) => {
    set((state) => ({
      data: {
        ...state.data,
        lineStyle: style,
        updatedAt: Date.now(),
      },
    }));
  },
  
  createNode: (parentId: NodeId | null, content = '新节点', index?: number) => {
    const now = Date.now();
    const parent = parentId ? get().getNode(parentId) : null;
    
    let nodeType = NodeType.LEAF;
    let position = { x: 0, y: 0 };
    
    if (parent) {
      if (parent.type === NodeType.ROOT) {
        nodeType = NodeType.BRANCH;
        const siblingCount = parent.children.length;
        const spacing = get().renderConfig.levelSpacing;
        
        const leftSiblings = parent.children.filter((_, i) => i % 2 === 0).length;
        const rightSiblings = siblingCount - leftSiblings;
        
        if (index === undefined) {
          index = siblingCount;
        }
        
        const isLeft = index % 2 === 0;
        const groupIndex = Math.floor(index / 2);
        const verticalSpacing = get().renderConfig.nodeSpacing + 60;
        
        position = {
          x: parent.position.x + (isLeft ? -spacing : spacing),
          y: parent.position.y + (groupIndex - (isLeft ? leftSiblings - 1 : rightSiblings - 1) / 2) * verticalSpacing,
        };
      } else {
        const siblings = get().getSiblings(parentId!);
        const siblingCount = siblings.length;
        position = {
          x: parent.position.x + (parent.position.x >= 0 ? get().renderConfig.levelSpacing : -get().renderConfig.levelSpacing),
          y: parent.position.y + (siblingCount) * (get().renderConfig.nodeSpacing + 50),
        };
      }
    }
    
    const colors = parent ? DEFAULT_NODE_COLORS : ROOT_NODE_COLORS;
    
    return {
      id: generateId(),
      parentId,
      type: nodeType,
      content,
      position,
      size: { width: 100, height: 40 },
      colors,
      children: [],
      attachments: [],
      isCollapsed: false,
      note: '',
      createdAt: now,
      updatedAt: now,
      order: index ?? 0,
    };
  },
  
  addNode: (parentId: NodeId | null, content = '新节点', index?: number) => {
    const newNode = get().createNode(parentId, content, index);
    
    set((state) => {
      const newNodes = { ...state.data.nodes, [newNode.id]: newNode };
      
      if (parentId) {
        const parent = newNodes[parentId];
        if (parent) {
          const insertIndex = index ?? parent.children.length;
          const newChildren = [...parent.children];
          newChildren.splice(insertIndex, 0, newNode.id);
          
          newNodes[parentId] = {
            ...parent,
            children: newChildren,
            type: parent.type === NodeType.LEAF ? NodeType.BRANCH : parent.type,
            updatedAt: Date.now(),
          };
        }
      }
      
      return {
        data: {
          ...state.data,
          nodes: newNodes,
          updatedAt: Date.now(),
        },
        selectedNodeId: newNode.id,
        editingNodeId: newNode.id,
      };
    });
    
    return newNode.id;
  },
  
  deleteNode: (nodeId: NodeId) => {
    if (nodeId === get().data.rootNodeId) {
      console.warn('Cannot delete root node');
      return;
    }
    
    const node = get().getNode(nodeId);
    if (!node) return;
    
    set((state) => {
      const newNodes = { ...state.data.nodes };
      
      const deleteRecursively = (id: NodeId) => {
        const n = newNodes[id];
        if (n) {
          n.children.forEach(deleteRecursively);
          delete newNodes[id];
        }
      };
      
      if (node.parentId) {
        const parent = newNodes[node.parentId];
        if (parent) {
          const newChildren = parent.children.filter((id) => id !== nodeId);
          newNodes[node.parentId] = {
            ...parent,
            children: newChildren,
            type: newChildren.length === 0 ? NodeType.LEAF : parent.type,
            updatedAt: Date.now(),
          };
        }
      }
      
      deleteRecursively(nodeId);
      
      return {
        data: {
          ...state.data,
          nodes: newNodes,
          updatedAt: Date.now(),
        },
        selectedNodeId: state.selectedNodeId === nodeId ? null : state.selectedNodeId,
        editingNodeId: state.editingNodeId === nodeId ? null : state.editingNodeId,
      };
    });
  },
  
  updateNode: (nodeId: NodeId, updates: Partial<MindMapNode>) => {
    set((state) => {
      const node = state.data.nodes[nodeId];
      if (!node) return state;
      
      return {
        data: {
          ...state.data,
          nodes: {
            ...state.data.nodes,
            [nodeId]: {
              ...node,
              ...updates,
              updatedAt: Date.now(),
            },
          },
          updatedAt: Date.now(),
        },
      };
    });
  },
  
  selectNode: (nodeId: NodeId | null) => {
    set({
      selectedNodeId: nodeId,
      editingNodeId: null,
    });
  },
  
  startEditing: (nodeId: NodeId) => {
    set({
      selectedNodeId: nodeId,
      editingNodeId: nodeId,
    });
  },
  
  stopEditing: () => {
    set({
      editingNodeId: null,
    });
  },
  
  getNode: (nodeId: NodeId) => {
    return get().data.nodes[nodeId];
  },
  
  getParent: (nodeId: NodeId) => {
    const node = get().getNode(nodeId);
    if (!node || !node.parentId) return undefined;
    return get().getNode(node.parentId);
  },
  
  getChildren: (nodeId: NodeId) => {
    const node = get().getNode(nodeId);
    if (!node) return [];
    return node.children.map((id) => get().getNode(id)).filter(Boolean) as MindMapNode[];
  },
  
  getSiblings: (nodeId: NodeId) => {
    const node = get().getNode(nodeId);
    if (!node || !node.parentId) return [];
    const parent = get().getNode(node.parentId);
    if (!parent) return [];
    return parent.children
      .filter((id) => id !== nodeId)
      .map((id) => get().getNode(id))
      .filter(Boolean) as MindMapNode[];
  },
  
  setViewport: (viewport: Partial<Viewport>) => {
    set((state) => ({
      viewport: {
        ...state.viewport,
        ...viewport,
      },
    }));
  },
  
  setZoom: (zoom: number) => {
    const config = get().renderConfig;
    const clampedZoom = Math.max(config.minZoom, Math.min(config.maxZoom, zoom));
    
    set((state) => ({
      viewport: {
        ...state.viewport,
        zoom: clampedZoom,
      },
    }));
  },
  
  setPan: (pan: Point) => {
    const viewport = get().viewport;
    const width = viewport.right - viewport.left;
    const height = viewport.bottom - viewport.top;
    
    set({
      viewport: {
        left: pan.x - width / 2,
        top: pan.y - height / 2,
        right: pan.x + width / 2,
        bottom: pan.y + height / 2,
        zoom: viewport.zoom,
      },
    });
  },
  
  panBy: (delta: Point) => {
    set((state) => ({
      viewport: {
        ...state.viewport,
        left: state.viewport.left - delta.x,
        right: state.viewport.right - delta.x,
        top: state.viewport.top - delta.y,
        bottom: state.viewport.bottom - delta.y,
      },
    }));
  },
  
  zoomBy: (delta: number, center?: Point) => {
    const config = get().renderConfig;
    const viewport = get().viewport;
    
    const newZoom = Math.max(
      config.minZoom,
      Math.min(config.maxZoom, viewport.zoom * (1 + delta))
    );
    
    const width = viewport.right - viewport.left;
    const height = viewport.bottom - viewport.top;
    
    const centerWorld = center ?? {
      x: viewport.left + width / 2,
      y: viewport.top + height / 2,
    };
    
    const newWidth = width * viewport.zoom / newZoom;
    const newHeight = height * viewport.zoom / newZoom;
    
    const scaleFactor = viewport.zoom / newZoom;
    
    const newLeft = centerWorld.x - (centerWorld.x - viewport.left) * scaleFactor;
    const newTop = centerWorld.y - (centerWorld.y - viewport.top) * scaleFactor;
    
    set({
      viewport: {
        left: newLeft,
        top: newTop,
        right: newLeft + newWidth,
        bottom: newTop + newHeight,
        zoom: newZoom,
      },
    });
  },
  
  centerOnNode: (nodeId: NodeId) => {
    const node = get().getNode(nodeId);
    if (!node) return;
    
    const center = {
      x: node.position.x + node.size.width / 2,
      y: node.position.y + node.size.height / 2,
    };
    
    get().setPan(center);
  },
  
  fitToView: () => {
    const nodes = Object.values(get().data.nodes);
    if (nodes.length === 0) return;
    
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    
    nodes.forEach((node) => {
      minX = Math.min(minX, node.position.x);
      minY = Math.min(minY, node.position.y);
      maxX = Math.max(maxX, node.position.x + node.size.width);
      maxY = Math.max(maxY, node.position.y + node.size.height);
    });
    
    const padding = 50;
    const contentWidth = maxX - minX + padding * 2;
    const contentHeight = maxY - minY + padding * 2;
    
    const viewport = get().viewport;
    const viewportWidth = viewport.right - viewport.left;
    const viewportHeight = viewport.bottom - viewport.top;
    
    const scaleX = viewportWidth / contentWidth;
    const scaleY = viewportHeight / contentHeight;
    const newZoom = Math.min(scaleX, scaleY, 1);
    
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    
    set((state) => {
      const newWidth = viewportWidth * state.viewport.zoom / newZoom;
      const newHeight = viewportHeight * state.viewport.zoom / newZoom;
      
      return {
        viewport: {
          left: centerX - newWidth / 2,
          top: centerY - newHeight / 2,
          right: centerX + newWidth / 2,
          bottom: centerY + newHeight / 2,
          zoom: newZoom,
        },
      };
    });
  },
  
  startPanning: (screenPos: Point) => {
    set({
      panStart: screenPos,
      initialViewport: { ...get().viewport },
    });
  },
  
  updatePanning: (screenPos: Point) => {
    const { panStart, initialViewport } = get();
    if (!panStart || !initialViewport) return;
    
    const dx = (screenPos.x - panStart.x) / initialViewport.zoom;
    const dy = (screenPos.y - panStart.y) / initialViewport.zoom;
    
    set({
      viewport: {
        ...initialViewport,
        left: initialViewport.left - dx,
        right: initialViewport.right - dx,
        top: initialViewport.top - dy,
        bottom: initialViewport.bottom - dy,
      },
    });
  },
  
  stopPanning: () => {
    set({
      panStart: null,
      initialViewport: null,
    });
  },
  
  getVisibleNodes: () => {
    const viewport = get().viewport;
    const nodes = Object.values(get().data.nodes);
    const margin = 100;
    
    const expandedViewport = {
      left: viewport.left - margin,
      right: viewport.right + margin,
      top: viewport.top - margin,
      bottom: viewport.bottom + margin,
      zoom: viewport.zoom,
    };
    
    return nodes
      .filter((node) => {
        const nodeRight = node.position.x + node.size.width;
        const nodeBottom = node.position.y + node.size.height;
        
        return !(
          node.position.x > expandedViewport.right ||
          nodeRight < expandedViewport.left ||
          node.position.y > expandedViewport.bottom ||
          nodeBottom < expandedViewport.top
        );
      })
      .map((node) => node.id);
  },
}));
