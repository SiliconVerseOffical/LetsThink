import React, { useEffect, useRef, useCallback, useState } from 'react';
import { MindMapNode } from '@/types';
import { useMindMapStore } from '@/store/mindMapStore';
import { CanvasRenderer } from '@/engine/CanvasRenderer';
import { useInputHandler } from '@/hooks/useInputHandler';
import { Toolbar } from './Toolbar';
import { NodeEditor } from './NodeEditor';
import { MarkdownEditor } from './MarkdownEditor';
import { generateId } from '@/utils/uuid';

export const MindMap: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const animationFrameRef = useRef<number>(0);
  
  const [attachmentPreview, setAttachmentPreview] = useState<{
    name: string;
    type: string;
    data: ArrayBuffer;
  } | null>(null);
  
  const [showMarkdownEditor, setShowMarkdownEditor] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  
  const {
    data,
    viewport,
    renderConfig,
    selectedNodeId,
    editingNodeId,
    getNode,
    getChildren,
    selectNode,
    startEditing,
    stopEditing,
    addNode,
    deleteNode,
    updateNode,
    updateLineStyle,
    setViewport,
    panBy,
    zoomBy,
    centerOnNode,
    fitToView,
    getVisibleNodes,
  } = useMindMapStore();
  
  useInputHandler({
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
    nodes: data.nodes,
  });
  
  useEffect(() => {
    if (!canvasRef.current) return;
    
    rendererRef.current = new CanvasRenderer(canvasRef.current);
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);
  
  useEffect(() => {
    if (!rendererRef.current) return;
    
    rendererRef.current.setViewport(viewport);
    rendererRef.current.setConfig(renderConfig);
  }, [viewport, renderConfig]);
  
  const render = useCallback(() => {
    if (!rendererRef.current) return;
    
    const visibleNodeIds = getVisibleNodes();
    const visibleNodes = visibleNodeIds
      .map((id) => getNode(id))
      .filter((n): n is NonNullable<typeof n> => n !== undefined);
    
    rendererRef.current.render(
      visibleNodes,
      getNode,
      data.lineStyle,
      selectedNodeId,
      editingNodeId
    );
    
    animationFrameRef.current = requestAnimationFrame(render);
  }, [
    getVisibleNodes,
    getNode,
    data.lineStyle,
    selectedNodeId,
    editingNodeId,
  ]);
  
  useEffect(() => {
    animationFrameRef.current = requestAnimationFrame(render);
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [render]);
  
  const handleUpdateNodeColors = useCallback((colors: MindMapNode['colors']) => {
    if (!selectedNodeId || !colors) return;
    updateNode(selectedNodeId, { colors });
  }, [selectedNodeId, updateNode]);
  
  const handleAttachFile = useCallback((file: File) => {
    if (!selectedNodeId) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const arrayBuffer = e.target?.result as ArrayBuffer;
      if (!arrayBuffer) return;
      
      const node = getNode(selectedNodeId);
      if (!node) return;
      
      const attachment = {
        id: generateId(),
        name: file.name,
        type: file.type,
        size: file.size,
        data: arrayBuffer,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      
      updateNode(selectedNodeId, {
        attachments: [...node.attachments, attachment],
      });
      
      if (file.type.startsWith('image/')) {
        setAttachmentPreview({
          name: file.name,
          type: file.type,
          data: arrayBuffer,
        });
      }
    };
    reader.readAsArrayBuffer(file);
  }, [selectedNodeId, getNode, updateNode]);
  
  const selectedNode = selectedNodeId ? getNode(selectedNodeId) : null;
  const editingNode = editingNodeId ? getNode(editingNodeId) : null;
  
  return (
    <div className="w-full h-full flex flex-col bg-canvas-bg">
      <Toolbar
        selectedNodeColors={selectedNode?.colors || null}
        lineStyle={data.lineStyle}
        zoom={viewport.zoom}
        onAddNode={() => {
          if (selectedNodeId) {
            addNode(selectedNodeId, '新节点');
          }
        }}
        onDeleteNode={() => {
          if (selectedNodeId) {
            deleteNode(selectedNodeId);
          }
        }}
        onUpdateNodeColors={handleUpdateNodeColors}
        onUpdateLineStyle={updateLineStyle}
        onZoomIn={() => zoomBy(0.1)}
        onZoomOut={() => zoomBy(-0.1)}
        onResetZoom={() => {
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
        }}
        onFitToView={fitToView}
        onCenterOnNode={() => {
          if (selectedNodeId) {
            centerOnNode(selectedNodeId);
          }
        }}
        onAttachFile={handleAttachFile}
        hasSelectedNode={!!selectedNodeId}
      />
      
      <div
        ref={containerRef}
        className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'none' }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full"
        />
        
        {editingNode && (
          <NodeEditor
            node={editingNode}
            viewport={viewport}
            onUpdate={(content) => {
              updateNode(editingNodeId!, { content });
            }}
            onComplete={stopEditing}
            onCancel={stopEditing}
          />
        )}
        
        {selectedNode && selectedNode.attachments.length > 0 && (
          <div className="fixed bottom-4 right-4 bg-white rounded-lg shadow-lg border border-gray-200 p-3 max-w-xs">
            <div className="text-xs font-medium text-gray-600 mb-2">
              附件 ({selectedNode.attachments.length})
            </div>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {selectedNode.attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-2 p-2 rounded hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => {
                    const blob = new Blob([att.data], { type: att.type });
                    const url = URL.createObjectURL(blob);
                    window.open(url, '_blank');
                  }}
                >
                  <span className="text-lg">
                    {att.type.startsWith('image/') ? '🖼️' :
                     att.type.startsWith('audio/') ? '🎵' :
                     att.type.startsWith('video/') ? '🎬' :
                     att.type.includes('pdf') ? '📄' :
                     att.type.includes('zip') || att.type.includes('rar') ? '📦' : '📎'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-gray-800 truncate">{att.name}</div>
                    <div className="text-xs text-gray-500">
                      {att.size < 1024 ? `${att.size} B` :
                       att.size < 1024 * 1024 ? `${(att.size / 1024).toFixed(1)} KB` :
                       `${(att.size / (1024 * 1024)).toFixed(1)} MB`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div className="fixed bottom-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg shadow border border-gray-200 px-3 py-2 text-xs text-gray-500">
          <div className="flex items-center gap-4">
            <span>缩放: {Math.round(viewport.zoom * 100)}%</span>
            <span className="hidden sm:inline">
              Tab: 添加子节点 | Enter: 添加同级 | F2: 编辑 | Delete: 删除
            </span>
          </div>
        </div>
        
        {attachmentPreview && (
          <div 
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
            onClick={() => setAttachmentPreview(null)}
          >
            <div 
              className="bg-white rounded-lg shadow-xl p-4 max-w-3xl max-h-[80vh] overflow-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-700">{attachmentPreview.name}</span>
                <button
                  onClick={() => setAttachmentPreview(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              {attachmentPreview.type.startsWith('image/') && (
                <img
                  src={URL.createObjectURL(new Blob([attachmentPreview.data], { type: attachmentPreview.type }))}
                  alt={attachmentPreview.name}
                  className="max-w-full max-h-[60vh] object-contain rounded"
                />
              )}
            </div>
          </div>
        )}
        
        {showMarkdownEditor && selectedNode && (
          <MarkdownEditor
            content={selectedNode.note}
            onChange={(content) => {
              updateNode(selectedNodeId!, { note: content });
            }}
            onClose={() => setShowMarkdownEditor(false)}
          />
        )}
        
        <div className="fixed top-20 right-4 flex items-center gap-2 z-40">
          <button
            onClick={() => setShowSearch(!showSearch)}
            className="toolbar-button bg-white rounded-lg shadow-md border border-gray-200 p-2 text-gray-600 hover:text-gray-800"
            title="搜索节点 (Ctrl+F)"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </button>
          
          <button
            onClick={() => {
              if (selectedNodeId) {
                setShowMarkdownEditor(true);
              }
            }}
            disabled={!selectedNodeId}
            className="toolbar-button bg-white rounded-lg shadow-md border border-gray-200 p-2 text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Markdown 笔记"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
          </button>
        </div>
        
        {showSearch && (
          <div className="fixed top-32 right-4 bg-white rounded-lg shadow-xl border border-gray-200 p-3 z-40 w-80">
            <div className="flex items-center gap-2 mb-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索节点内容..."
                className="flex-1 text-sm outline-none placeholder-gray-400"
                autoFocus
              />
              <button
                onClick={() => {
                  setShowSearch(false);
                  setSearchQuery('');
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {searchQuery && (
              <div className="max-h-60 overflow-y-auto border-t border-gray-100 pt-2">
                {Object.values(data.nodes)
                  .filter((node) =>
                    node.content.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((node) => (
                    <button
                      key={node.id}
                      onClick={() => {
                        selectNode(node.id);
                        centerOnNode(node.id);
                        setShowSearch(false);
                        setSearchQuery('');
                      }}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-gray-100 transition-colors"
                    >
                      <div className="text-sm font-medium text-gray-800 truncate">
                        {node.content}
                      </div>
                      <div className="text-xs text-gray-500">
                        {node.type === 'root' ? '中心主题' : 
                         node.type === 'branch' ? '分支节点' : '叶子节点'}
                        {node.attachments.length > 0 && ` · ${node.attachments.length} 个附件`}
                      </div>
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
