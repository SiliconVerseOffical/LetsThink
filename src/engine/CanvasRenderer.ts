import { 
  MindMapNode, 
  Viewport, 
  LineStyle,
  Point,
  Rect,
  DEFAULT_RENDER_CONFIG,
  RenderConfig,
} from '@/types';
import { worldToScreen, getViewportRect } from '@/utils/geometry';

interface RenderContext {
  ctx: CanvasRenderingContext2D;
  viewport: Viewport;
  config: RenderConfig;
  canvasWidth: number;
  canvasHeight: number;
  dpr: number;
}

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr: number;
  private viewport: Viewport;
  private config: RenderConfig;
  
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true })!;
    this.dpr = window.devicePixelRatio || 1;
    this.viewport = {
      left: -500,
      top: -400,
      right: 500,
      bottom: 400,
      zoom: 1,
    };
    this.config = DEFAULT_RENDER_CONFIG;
    
    this.setupCanvas();
    window.addEventListener('resize', () => this.setupCanvas());
  }
  
  private setupCanvas() {
    const container = this.canvas.parentElement;
    if (!container) return;
    
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    this.canvas.width = width * this.dpr;
    this.canvas.height = height * this.dpr;
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    
    const currentWidth = this.viewport.right - this.viewport.left;
    const currentHeight = this.viewport.bottom - this.viewport.top;
    const centerX = (this.viewport.left + this.viewport.right) / 2;
    const centerY = (this.viewport.top + this.viewport.bottom) / 2;
    
    this.viewport = {
      left: centerX - (width / this.viewport.zoom) / 2,
      top: centerY - (height / this.viewport.zoom) / 2,
      right: centerX + (width / this.viewport.zoom) / 2,
      bottom: centerY + (height / this.viewport.zoom) / 2,
      zoom: this.viewport.zoom,
    };
  }
  
  setViewport(viewport: Viewport) {
    this.viewport = viewport;
  }
  
  setConfig(config: Partial<RenderConfig>) {
    this.config = { ...this.config, ...config };
  }
  
  clear() {
    const width = this.canvas.width / this.dpr;
    const height = this.canvas.height / this.dpr;
    this.ctx.clearRect(0, 0, width, height);
  }
  
  drawGrid() {
    if (!this.config.showGrid) return;
    
    const { ctx, viewport } = this;
    const gridSize = this.config.gridSize;
    const zoom = viewport.zoom;
    
    if (zoom < 0.3) return;
    
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)';
    ctx.lineWidth = 1 / zoom;
    
    const viewportRect = getViewportRect(viewport);
    const startX = Math.floor(viewportRect.x / gridSize) * gridSize;
    const startY = Math.floor(viewportRect.y / gridSize) * gridSize;
    
    ctx.beginPath();
    
    for (let x = startX; x <= viewportRect.x + viewportRect.width; x += gridSize) {
      const screenX = (x - viewport.left) * zoom;
      ctx.moveTo(screenX / zoom, 0);
      ctx.lineTo(screenX / zoom, viewportRect.height);
    }
    
    for (let y = startY; y <= viewportRect.y + viewportRect.height; y += gridSize) {
      const screenY = (y - viewport.top) * zoom;
      ctx.moveTo(0, screenY / zoom);
      ctx.lineTo(viewportRect.width, screenY / zoom);
    }
    
    ctx.stroke();
    ctx.restore();
  }
  
  drawConnection(
    from: Point,
    to: Point,
    style: LineStyle,
    color: string,
    width: number = 2
  ) {
    const { ctx, viewport } = this;
    const zoom = viewport.zoom;
    
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width / zoom;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    const fromScreen = worldToScreen(from, viewport);
    const toScreen = worldToScreen(to, viewport);
    
    ctx.beginPath();
    
    switch (style) {
      case LineStyle.STRAIGHT:
        this.drawStraightLine(fromScreen, toScreen);
        break;
      case LineStyle.CURVED:
        this.drawCurvedLine(fromScreen, toScreen, from, to);
        break;
      case LineStyle.STEP:
        this.drawStepLine(fromScreen, toScreen, from, to);
        break;
      case LineStyle.ORGANIC:
      default:
        this.drawOrganicLine(fromScreen, toScreen, from, to);
        break;
    }
    
    ctx.stroke();
    ctx.restore();
  }
  
  private drawStraightLine(from: Point, to: Point) {
    this.ctx.moveTo(from.x, from.y);
    this.ctx.lineTo(to.x, to.y);
  }
  
  private drawCurvedLine(from: Point, to: Point, fromWorld: Point, toWorld: Point) {
    const dx = toWorld.x - fromWorld.x;
    const dy = toWorld.y - fromWorld.y;
    
    const controlOffset = Math.min(Math.abs(dx) * 0.5, 100);
    
    const cp1 = {
      x: from.x + (dx > 0 ? controlOffset : -controlOffset),
      y: from.y,
    };
    
    const cp2 = {
      x: to.x - (dx > 0 ? controlOffset : -controlOffset),
      y: to.y,
    };
    
    this.ctx.moveTo(from.x, from.y);
    this.ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, to.x, to.y);
  }
  
  private drawStepLine(from: Point, to: Point, fromWorld: Point, toWorld: Point) {
    const midX = (from.x + to.x) / 2;
    
    this.ctx.moveTo(from.x, from.y);
    this.ctx.lineTo(midX, from.y);
    this.ctx.lineTo(midX, to.y);
    this.ctx.lineTo(to.x, to.y);
  }
  
  private drawOrganicLine(from: Point, to: Point, fromWorld: Point, toWorld: Point) {
    const dx = toWorld.x - fromWorld.x;
    const dy = toWorld.y - fromWorld.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    const horizontalPull = 0.4;
    const verticalPull = 0.15;
    
    const cp1 = {
      x: from.x + dx * horizontalPull,
      y: from.y + dy * verticalPull,
    };
    
    const cp2 = {
      x: to.x - dx * horizontalPull,
      y: to.y - dy * verticalPull,
    };
    
    this.ctx.moveTo(from.x, from.y);
    this.ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, to.x, to.y);
  }
  
  drawNode(node: MindMapNode, isSelected: boolean, isEditing: boolean) {
    const { ctx, viewport } = this;
    const zoom = viewport.zoom;
    
    const screenPos = worldToScreen(node.position, viewport);
    const screenWidth = node.size.width * zoom;
    const screenHeight = node.size.height * zoom;
    
    const radius = 8 * zoom;
    
    ctx.save();
    
    ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
    ctx.shadowBlur = 4 * zoom;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2 * zoom;
    
    ctx.fillStyle = node.colors.background;
    ctx.strokeStyle = isSelected ? node.colors.border : 'rgba(0, 0, 0, 0.1)';
    ctx.lineWidth = isSelected ? 2 * zoom : 1 * zoom;
    
    this.roundRect(
      screenPos.x,
      screenPos.y,
      screenWidth,
      screenHeight,
      radius
    );
    ctx.fill();
    ctx.stroke();
    
    ctx.shadowColor = 'transparent';
    
    ctx.fillStyle = node.colors.text;
    ctx.font = `14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    const textX = screenPos.x + screenWidth / 2;
    const textY = screenPos.y + screenHeight / 2;
    
    if (zoom < 0.5) {
      ctx.fillStyle = node.colors.text + '80';
      ctx.fillRect(
        screenPos.x + screenWidth * 0.1,
        textY - 3 * zoom,
        screenWidth * 0.8,
        6 * zoom
      );
    } else {
      const maxWidth = screenWidth - 20 * zoom;
      const displayText = this.truncateText(node.content, maxWidth);
      ctx.fillText(displayText, textX, textY);
    }
    
    if (node.attachments.length > 0) {
      ctx.fillStyle = node.colors.text;
      ctx.font = `${10 * zoom}px sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText(
        '📎',
        screenPos.x + screenWidth - 8 * zoom,
        screenPos.y + 16 * zoom
      );
    }
    
    if (node.children.length > 0 && node.isCollapsed) {
      ctx.fillStyle = node.colors.line;
      ctx.beginPath();
      ctx.arc(
        screenPos.x + screenWidth,
        screenPos.y + screenHeight / 2,
        8 * zoom,
        0,
        Math.PI * 2
      );
      ctx.fill();
      
      ctx.fillStyle = 'white';
      ctx.font = `${12 * zoom}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', screenPos.x + screenWidth, screenPos.y + screenHeight / 2);
    }
    
    ctx.restore();
  }
  
  private roundRect(
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number
  ) {
    const { ctx } = this;
    
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
  
  private truncateText(text: string, maxWidth: number): string {
    const { ctx } = this;
    
    const metrics = ctx.measureText(text);
    if (metrics.width <= maxWidth) {
      return text;
    }
    
    const ellipsis = '...';
    const ellipsisWidth = ctx.measureText(ellipsis).width;
    
    if (ellipsisWidth >= maxWidth) {
      return ellipsis;
    }
    
    let low = 0;
    let high = text.length;
    let result = '';
    
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const subText = text.slice(0, mid);
      const subWidth = ctx.measureText(subText).width;
      
      if (subWidth + ellipsisWidth <= maxWidth) {
        result = subText;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    
    return result + ellipsis;
  }
  
  drawConnections(
    nodes: MindMapNode[],
    getNode: (id: string) => MindMapNode | undefined,
    lineStyle: LineStyle
  ) {
    nodes.forEach((node) => {
      if (!node.parentId) return;
      
      const parent = getNode(node.parentId);
      if (!parent) return;
      
      const fromPoint = {
        x: parent.position.x + parent.size.width,
        y: parent.position.y + parent.size.height / 2,
      };
      
      const toPoint = {
        x: node.position.x,
        y: node.position.y + node.size.height / 2,
      };
      
      this.drawConnection(
        fromPoint,
        toPoint,
        lineStyle,
        node.colors.line
      );
    });
  }
  
  render(
    nodes: MindMapNode[],
    getNode: (id: string) => MindMapNode | undefined,
    lineStyle: LineStyle,
    selectedNodeId: string | null,
    editingNodeId: string | null
  ) {
    this.clear();
    this.drawGrid();
    
    const visibleNodes = nodes.filter((node) => {
      const viewportRect = getViewportRect(this.viewport);
      const margin = 100;
      
      return !(
        node.position.x > viewportRect.x + viewportRect.width + margin ||
        node.position.x + node.size.width < viewportRect.x - margin ||
        node.position.y > viewportRect.y + viewportRect.height + margin ||
        node.position.y + node.size.height < viewportRect.y - margin
      );
    });
    
    this.drawConnections(visibleNodes, getNode, lineStyle);
    
    visibleNodes.forEach((node) => {
      const isSelected = node.id === selectedNodeId;
      const isEditing = node.id === editingNodeId;
      this.drawNode(node, isSelected, isEditing);
    });
  }
}
