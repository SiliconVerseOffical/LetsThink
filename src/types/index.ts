export type NodeId = string;

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Point, Size {}

export enum NodeType {
  ROOT = 'root',
  BRANCH = 'branch',
  LEAF = 'leaf',
}

export enum LineStyle {
  STRAIGHT = 'straight',
  CURVED = 'curved',
  STEP = 'step',
  ORGANIC = 'organic',
}

export interface NodeColors {
  background: string;
  text: string;
  border: string;
  line: string;
}

export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
  data: ArrayBuffer;
  thumbnail?: string;
  createdAt: number;
  updatedAt: number;
}

export interface MindMapNode {
  id: NodeId;
  parentId: NodeId | null;
  type: NodeType;
  content: string;
  position: Point;
  size: Size;
  colors: NodeColors;
  children: NodeId[];
  attachments: Attachment[];
  isCollapsed: boolean;
  note: string;
  createdAt: number;
  updatedAt: number;
  order: number;
}

export interface MindMapData {
  id: string;
  title: string;
  rootNodeId: NodeId;
  nodes: Record<NodeId, MindMapNode>;
  createdAt: number;
  updatedAt: number;
  lineStyle: LineStyle;
  zoom: number;
  pan: Point;
}

export interface Viewport {
  left: number;
  top: number;
  right: number;
  bottom: number;
  zoom: number;
}

export interface GestureState {
  isPinching: boolean;
  isPanning: boolean;
  isTapping: boolean;
  initialDistance: number;
  initialCenter: Point;
  initialZoom: number;
  initialPan: Point;
  lastTapTime: number;
  tapCount: number;
}

export interface MouseState {
  position: Point;
  screenPosition: Point;
  isLeftDown: boolean;
  isMiddleDown: boolean;
  isRightDown: boolean;
  isDragging: boolean;
  dragStartPosition: Point;
  dragStartTime: number;
  isHovering: boolean;
  hoveredNodeId: NodeId | null;
  isOverNode: boolean;
}

export interface KeyboardState {
  isCtrlPressed: boolean;
  isShiftPressed: boolean;
  isAltPressed: boolean;
  isMetaPressed: boolean;
}

export interface SelectionState {
  selectedNodeId: NodeId | null;
  editingNodeId: NodeId | null;
  multiSelection: NodeId[];
}

export interface RenderConfig {
  nodePadding: number;
  nodeSpacing: number;
  levelSpacing: number;
  lineWidth: number;
  gridSize: number;
  showGrid: boolean;
  minZoom: number;
  maxZoom: number;
  zoomStep: number;
}

export const DEFAULT_RENDER_CONFIG: RenderConfig = {
  nodePadding: 12,
  nodeSpacing: 20,
  levelSpacing: 120,
  lineWidth: 2,
  gridSize: 20,
  showGrid: true,
  minZoom: 0.1,
  maxZoom: 3,
  zoomStep: 0.1,
};

export const DEFAULT_NODE_COLORS: NodeColors = {
  background: '#ffffff',
  text: '#1f2937',
  border: '#e5e7eb',
  line: '#9ca3af',
};

export const ROOT_NODE_COLORS: NodeColors = {
  background: '#f0f9ff',
  text: '#0c4a6e',
  border: '#0ea5e9',
  line: '#0ea5e9',
};

export const COLOR_PALETTE: NodeColors[] = [
  DEFAULT_NODE_COLORS,
  { background: '#fff1f2', text: '#991b1b', border: '#fecaca', line: '#ef4444' },
  { background: '#fefce8', text: '#854d0e', border: '#fef08a', line: '#eab308' },
  { background: '#f0fdf4', text: '#166534', border: '#bbf7d0', line: '#22c55e' },
  { background: '#f0f9ff', text: '#0c4a6e', border: '#bae6fd', line: '#3b82f6' },
  { background: '#fdf4ff', text: '#581c87', border: '#e9d5ff', line: '#a855f7' },
  { background: '#fdf2f8', text: '#9d174d', border: '#fbcfe8', line: '#ec4899' },
  { background: '#f8fafc', text: '#475569', border: '#cbd5e1', line: '#64748b' },
];
