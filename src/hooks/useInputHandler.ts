import { useCallback, useRef, useEffect } from 'react';
import { 
  Point, 
  GestureState, 
  MouseState, 
  KeyboardState,
  Viewport,
  MindMapNode,
  DEFAULT_RENDER_CONFIG,
} from '@/types';
import { 
  getEventPosition, 
  getTouchCenter, 
  getTouchDistance,
  isMouseEvent,
  isTouchEvent,
} from '@/utils/input';
import { 
  screenToWorld, 
  worldToScreen, 
  rectContainsPoint 
} from '@/utils/geometry';

interface UseInputHandlerParams {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  viewport: Viewport;
  setViewport: (viewport: Partial<Viewport>) => void;
  panBy: (delta: Point) => void;
  zoomBy: (delta: number, center?: Point) => void;
  selectNode: (nodeId: string | null) => void;
  startEditing: (nodeId: string) => void;
  addNode: (parentId: string | null, content?: string, index?: number) => string;
  deleteNode: (nodeId: string) => void;
  getNode: (nodeId: string) => MindMapNode | undefined;
  selectedNodeId: string | null;
  editingNodeId: string | null;
  nodes: Record<string, MindMapNode>;
}

const DOUBLE_TAP_DELAY = 300;
const CLICK_THRESHOLD = 5;
const DRAG_THRESHOLD = 3;

export const useInputHandler = ({
  canvasRef,
  viewport,
  setViewport,
  panBy,
  zoomBy,
  selectNode,
  startEditing,
  addNode,
  deleteNode,
  getNode,
  selectedNodeId,
  editingNodeId,
  nodes,
}: UseInputHandlerParams) => {
  const gestureRef = useRef<GestureState>({
    isPinching: false,
    isPanning: false,
    isTapping: false,
    initialDistance: 0,
    initialCenter: { x: 0, y: 0 },
    initialZoom: 1,
    initialPan: { x: 0, y: 0 },
    lastTapTime: 0,
    tapCount: 0,
  });
  
  const mouseRef = useRef<MouseState>({
    position: { x: 0, y: 0 },
    screenPosition: { x: 0, y: 0 },
    isLeftDown: false,
    isMiddleDown: false,
    isRightDown: false,
    isDragging: false,
    dragStartPosition: { x: 0, y: 0 },
    dragStartTime: 0,
    isHovering: false,
    hoveredNodeId: null,
    isOverNode: false,
  });
  
  const keyboardRef = useRef<KeyboardState>({
    isCtrlPressed: false,
    isShiftPressed: false,
    isAltPressed: false,
    isMetaPressed: false,
  });
  
  const initialViewportRef = useRef<Viewport | null>(null);
  const dragTargetNodeRef = useRef<string | null>(null);
  const dragNodeStartPosRef = useRef<Point | null>(null);
  
  const getNodeAtPosition = useCallback((screenPos: Point): string | null => {
    const worldPos = screenToWorld(screenPos, viewport);
    
    const nodeArray = Object.values(nodes);
    for (let i = nodeArray.length - 1; i >= 0; i--) {
      const node = nodeArray[i];
      const nodeRect = {
        x: node.position.x,
        y: node.position.y,
        width: node.size.width,
        height: node.size.height,
      };
      
      if (rectContainsPoint(nodeRect, worldPos)) {
        return node.id;
      }
    }
    
    return null;
  }, [viewport, nodes]);
  
  const handlePointerDown = useCallback((e: PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const screenPos = getEventPosition(e);
    const rect = canvas.getBoundingClientRect();
    const relativePos = {
      x: screenPos.x - rect.left,
      y: screenPos.y - rect.top,
    };
    
    const nodeId = getNodeAtPosition(relativePos);
    
    mouseRef.current = {
      ...mouseRef.current,
      screenPosition: screenPos,
      position: relativePos,
      isLeftDown: e.button === 0,
      isMiddleDown: e.button === 1,
      isRightDown: e.button === 2,
      dragStartPosition: relativePos,
      dragStartTime: Date.now(),
      isDragging: false,
      hoveredNodeId: nodeId,
      isOverNode: !!nodeId,
    };
    
    const now = Date.now();
    const isDoubleTap = now - gestureRef.current.lastTapTime < DOUBLE_TAP_DELAY;
    gestureRef.current.lastTapTime = now;
    
    if (isDoubleTap && nodeId) {
      startEditing(nodeId);
      gestureRef.current.tapCount = 0;
      return;
    }
    
    gestureRef.current.tapCount = 1;
    
    if (mouseRef.current.isMiddleDown || (mouseRef.current.isLeftDown && !nodeId)) {
      initialViewportRef.current = { ...viewport };
      gestureRef.current.isPanning = true;
      gestureRef.current.initialPan = {
        x: (viewport.left + viewport.right) / 2,
        y: (viewport.top + viewport.bottom) / 2,
      };
      gestureRef.current.initialCenter = relativePos;
    } else if (nodeId) {
      dragTargetNodeRef.current = nodeId;
      const node = getNode(nodeId);
      if (node) {
        dragNodeStartPosRef.current = { ...node.position };
      }
      
      if (selectedNodeId !== nodeId) {
        selectNode(nodeId);
      }
    }
  }, [canvasRef, viewport, getNodeAtPosition, getNode, selectedNodeId, selectNode, startEditing]);
  
  const handlePointerMove = useCallback((e: PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const screenPos = getEventPosition(e);
    const rect = canvas.getBoundingClientRect();
    const relativePos = {
      x: screenPos.x - rect.left,
      y: screenPos.y - rect.top,
    };
    
    const nodeId = getNodeAtPosition(relativePos);
    
    mouseRef.current = {
      ...mouseRef.current,
      screenPosition: screenPos,
      position: relativePos,
      hoveredNodeId: nodeId,
      isOverNode: !!nodeId,
    };
    
    if (gestureRef.current.isPanning && initialViewportRef.current) {
      const dx = (relativePos.x - gestureRef.current.initialCenter.x) / initialViewportRef.current.zoom;
      const dy = (relativePos.y - gestureRef.current.initialCenter.y) / initialViewportRef.current.zoom;
      
      setViewport({
        left: initialViewportRef.current.left - dx,
        right: initialViewportRef.current.right - dx,
        top: initialViewportRef.current.top - dy,
        bottom: initialViewportRef.current.bottom - dy,
      });
    }
    
    if (dragTargetNodeRef.current && dragNodeStartPosRef.current) {
      const dx = relativePos.x - mouseRef.current.dragStartPosition.x;
      const dy = relativePos.y - mouseRef.current.dragStartPosition.y;
      
      const moveDistance = Math.sqrt(dx * dx + dy * dy);
      
      if (moveDistance > DRAG_THRESHOLD) {
        mouseRef.current.isDragging = true;
        
        const worldDx = dx / viewport.zoom;
        const worldDy = dy / viewport.zoom;
        
        const node = getNode(dragTargetNodeRef.current);
        if (node) {
          const newPosition = {
            x: dragNodeStartPosRef.current.x + worldDx,
            y: dragNodeStartPosRef.current.y + worldDy,
          };
          
          nodes[node.id] = {
            ...node,
            position: newPosition,
          };
        }
      }
    }
  }, [canvasRef, viewport, setViewport, getNodeAtPosition, getNode, nodes]);
  
  const handlePointerUp = useCallback((e: PointerEvent) => {
    const screenPos = getEventPosition(e);
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const relativePos = {
      x: screenPos.x - rect.left,
      y: screenPos.y - rect.top,
    };
    
    const wasDragging = mouseRef.current.isDragging;
    
    mouseRef.current = {
      ...mouseRef.current,
      isLeftDown: e.button === 0 ? false : mouseRef.current.isLeftDown,
      isMiddleDown: e.button === 1 ? false : mouseRef.current.isMiddleDown,
      isRightDown: e.button === 2 ? false : mouseRef.current.isRightDown,
      isDragging: false,
    };
    
    gestureRef.current.isPanning = false;
    initialViewportRef.current = null;
    
    if (dragTargetNodeRef.current && !wasDragging) {
      const nodeId = getNodeAtPosition(relativePos);
      if (nodeId === dragTargetNodeRef.current) {
        selectNode(nodeId);
      }
    }
    
    dragTargetNodeRef.current = null;
    dragNodeStartPosRef.current = null;
  }, [canvasRef, getNodeAtPosition, selectNode]);
  
  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const relativePos = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
    
    const worldPos = screenToWorld(relativePos, viewport);
    
    const delta = e.deltaMode === 1 ? e.deltaY * 20 : e.deltaY;
    const zoomDelta = delta > 0 ? -0.1 : 0.1;
    
    zoomBy(zoomDelta, worldPos);
  }, [canvasRef, viewport, zoomBy]);
  
  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (e.touches.length === 2) {
      gestureRef.current.isPinching = true;
      gestureRef.current.initialDistance = getTouchDistance(e.touches);
      gestureRef.current.initialCenter = getTouchCenter(e.touches);
      gestureRef.current.initialZoom = viewport.zoom;
      initialViewportRef.current = { ...viewport };
    }
  }, [viewport]);
  
  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (gestureRef.current.isPinching && e.touches.length === 2) {
      const currentDistance = getTouchDistance(e.touches);
      const currentCenter = getTouchCenter(e.touches);
      
      const scale = currentDistance / gestureRef.current.initialDistance;
      const newZoom = gestureRef.current.initialZoom * scale;
      
      const config = DEFAULT_RENDER_CONFIG;
      const clampedZoom = Math.max(
        config.minZoom,
        Math.min(config.maxZoom, newZoom)
      );
      
      if (initialViewportRef.current) {
        const canvas = canvasRef.current;
        if (canvas) {
          const rect = canvas.getBoundingClientRect();
          const relativeCenter = {
            x: gestureRef.current.initialCenter.x - rect.left,
            y: gestureRef.current.initialCenter.y - rect.top,
          };
          
          const worldCenter = screenToWorld(relativeCenter, initialViewportRef.current);
          
          const initialWidth = initialViewportRef.current.right - initialViewportRef.current.left;
          const initialHeight = initialViewportRef.current.bottom - initialViewportRef.current.top;
          
          const newWidth = initialWidth * initialViewportRef.current.zoom / clampedZoom;
          const newHeight = initialHeight * initialViewportRef.current.zoom / clampedZoom;
          
          const panDx = (currentCenter.x - gestureRef.current.initialCenter.x) / clampedZoom;
          const panDy = (currentCenter.y - gestureRef.current.initialCenter.y) / clampedZoom;
          
          setViewport({
            left: worldCenter.x - newWidth / 2 - panDx,
            right: worldCenter.x + newWidth / 2 - panDx,
            top: worldCenter.y - newHeight / 2 - panDy,
            bottom: worldCenter.y + newHeight / 2 - panDy,
            zoom: clampedZoom,
          });
        }
      }
    }
  }, [canvasRef, setViewport]);
  
  const handleTouchEnd = useCallback((e: TouchEvent) => {
    if (e.touches.length < 2) {
      gestureRef.current.isPinching = false;
      initialViewportRef.current = null;
    }
  }, []);
  
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    keyboardRef.current = {
      isCtrlPressed: e.ctrlKey,
      isShiftPressed: e.shiftKey,
      isAltPressed: e.altKey,
      isMetaPressed: e.metaKey,
    };
    
    if (editingNodeId) {
      if (e.key === 'Escape') {
        selectNode(null);
      }
      return;
    }
    
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const modifier = isMac ? e.metaKey : e.ctrlKey;
    
    switch (e.key) {
      case 'Tab':
        e.preventDefault();
        if (selectedNodeId) {
          addNode(selectedNodeId, '新节点');
        }
        break;
        
      case 'Enter':
        e.preventDefault();
        if (selectedNodeId) {
          const node = getNode(selectedNodeId);
          if (node?.parentId) {
            const parent = getNode(node.parentId);
            if (parent) {
              const currentIndex = parent.children.indexOf(selectedNodeId);
              addNode(node.parentId, '新节点', currentIndex + 1);
            }
          } else {
            addNode(selectedNodeId, '新节点');
          }
        } else {
          const rootNode = Object.values(nodes).find((n) => n.type === 'root');
          if (rootNode) {
            selectNode(rootNode.id);
          }
        }
        break;
        
      case 'F2':
        e.preventDefault();
        if (selectedNodeId) {
          startEditing(selectedNodeId);
        }
        break;
        
      case 'Backspace':
      case 'Delete':
        e.preventDefault();
        if (selectedNodeId) {
          deleteNode(selectedNodeId);
        }
        break;
        
      case 'Escape':
        selectNode(null);
        break;
        
      case '=':
      case '+':
        if (modifier) {
          e.preventDefault();
          zoomBy(0.1);
        }
        break;
        
      case '-':
        if (modifier) {
          e.preventDefault();
          zoomBy(-0.1);
        }
        break;
        
      case '0':
        if (modifier) {
          e.preventDefault();
          const center = {
            x: (viewport.left + viewport.right) / 2,
            y: (viewport.top + viewport.bottom) / 2,
          };
          const width = viewport.right - viewport.left;
          const height = viewport.bottom - viewport.top;
          
          setViewport({
            left: center.x - (width * viewport.zoom) / 2,
            right: center.x + (width * viewport.zoom) / 2,
            top: center.y - (height * viewport.zoom) / 2,
            bottom: center.y + (height * viewport.zoom) / 2,
            zoom: 1,
          });
        }
        break;
    }
  }, [
    selectedNodeId,
    editingNodeId,
    nodes,
    viewport,
    addNode,
    getNode,
    selectNode,
    startEditing,
    deleteNode,
    zoomBy,
    setViewport,
  ]);
  
  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    keyboardRef.current = {
      isCtrlPressed: e.ctrlKey,
      isShiftPressed: e.shiftKey,
      isAltPressed: e.altKey,
      isMetaPressed: e.metaKey,
    };
  }, []);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: true });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      canvas.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('wheel', handleWheel);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    canvasRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleWheel,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleKeyDown,
    handleKeyUp,
  ]);
  
  return {
    mouseState: mouseRef.current,
    gestureState: gestureRef.current,
    keyboardState: keyboardRef.current,
  };
};
