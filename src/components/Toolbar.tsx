import React, { useState, useRef, useEffect } from 'react';
import { LineStyle, NodeColors } from '@/types';
import { ColorPicker } from './ColorPicker';
import { LineStylePicker } from './LineStylePicker';
import { clsx } from 'clsx';

interface ToolbarProps {
  selectedNodeColors: NodeColors | null;
  lineStyle: LineStyle;
  zoom: number;
  onAddNode: () => void;
  onDeleteNode: () => void;
  onUpdateNodeColors: (colors: NodeColors) => void;
  onUpdateLineStyle: (style: LineStyle) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onFitToView: () => void;
  onCenterOnNode: () => void;
  onAttachFile: (file: File) => void;
  hasSelectedNode: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  selectedNodeColors,
  lineStyle,
  zoom,
  onAddNode,
  onDeleteNode,
  onUpdateNodeColors,
  onUpdateLineStyle,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFitToView,
  onCenterOnNode,
  onAttachFile,
  hasSelectedNode,
}) => {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showLineStylePicker, setShowLineStylePicker] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (showColorPicker || showLineStylePicker) {
        setShowColorPicker(false);
        setShowLineStylePicker(false);
      }
    };
    
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showColorPicker, showLineStylePicker]);
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onAttachFile(files[0]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 px-2 py-1.5 flex items-center gap-1">
        <div className="flex items-center gap-0.5 pr-2 border-r border-gray-200">
          <button
            onClick={onAddNode}
            disabled={!hasSelectedNode}
            className={clsx(
              'toolbar-button flex items-center gap-1.5 rounded-md text-sm font-medium',
              hasSelectedNode
                ? 'text-gray-700 hover:bg-primary-50 hover:text-primary-600'
                : 'text-gray-400 cursor-not-allowed'
            )}
            title="添加子节点 (Tab)"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="10" height="6" rx="1.5" />
              <rect x="15" y="3" width="6" height="6" rx="1.5" />
              <rect x="15" y="15" width="6" height="6" rx="1.5" />
              <line x1="13" y1="14" x2="15" y2="6" />
              <line x1="13" y1="14" x2="15" y2="18" />
            </svg>
            <span className="hidden sm:inline">添加</span>
          </button>
          
          <button
            onClick={onDeleteNode}
            disabled={!hasSelectedNode}
            className={clsx(
              'toolbar-button flex items-center gap-1.5 rounded-md text-sm font-medium',
              hasSelectedNode
                ? 'text-gray-700 hover:bg-red-50 hover:text-red-600'
                : 'text-gray-400 cursor-not-allowed'
            )}
            title="删除节点 (Delete)"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="4" y1="6" x2="20" y2="6" />
              <path d="M10 11v6" />
              <path d="M14 11v6" />
              <path d="M5 6l1 14a2 2 0 002 2h8a2 2 0 002-2l1-14" />
              <path d="M9 6V4a2 2 0 012-2h2a2 2 0 012 2v2" />
            </svg>
            <span className="hidden sm:inline">删除</span>
          </button>
        </div>
        
        <div className="flex items-center gap-0.5 px-2 border-r border-gray-200">
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (hasSelectedNode) {
                  setShowColorPicker(!showColorPicker);
                  setShowLineStylePicker(false);
                }
              }}
              disabled={!hasSelectedNode || !selectedNodeColors}
              className={clsx(
                'toolbar-button flex items-center gap-1.5 rounded-md text-sm',
                hasSelectedNode && selectedNodeColors
                  ? 'text-gray-700'
                  : 'text-gray-400 cursor-not-allowed'
              )}
              title="节点颜色"
            >
              <div
                className="w-4 h-4 rounded border border-gray-300"
                style={{ backgroundColor: selectedNodeColors?.background || '#fff' }}
              />
              <span className="hidden sm:inline">颜色</span>
            </button>
            
            {showColorPicker && selectedNodeColors && (
              <div 
                className="absolute top-full left-0 mt-2"
                onClick={(e) => e.stopPropagation()}
              >
                <ColorPicker
                  value={selectedNodeColors}
                  onChange={onUpdateNodeColors}
                  onClose={() => setShowColorPicker(false)}
                />
              </div>
            )}
          </div>
          
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowLineStylePicker(!showLineStylePicker);
                setShowColorPicker(false);
              }}
              className="toolbar-button flex items-center gap-1.5 rounded-md text-sm text-gray-700"
              title="线条样式"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 12 C10 6 14 18 20 12" />
              </svg>
              <span className="hidden sm:inline">线条</span>
            </button>
            
            {showLineStylePicker && (
              <div 
                className="absolute top-full right-0 mt-2"
                onClick={(e) => e.stopPropagation()}
              >
                <LineStylePicker
                  value={lineStyle}
                  onChange={onUpdateLineStyle}
                  onClose={() => setShowLineStylePicker(false)}
                />
              </div>
            )}
          </div>
          
          <button
            onClick={() => {
              if (hasSelectedNode && fileInputRef.current) {
                fileInputRef.current.click();
              }
            }}
            disabled={!hasSelectedNode}
            className={clsx(
              'toolbar-button flex items-center gap-1.5 rounded-md text-sm',
              hasSelectedNode
                ? 'text-gray-700'
                : 'text-gray-400 cursor-not-allowed'
            )}
            title="挂载文件"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
            </svg>
            <span className="hidden sm:inline">附件</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
        
        <div className="flex items-center gap-0.5 px-2 border-r border-gray-200">
          <button
            onClick={onZoomOut}
            className="toolbar-button rounded-md text-gray-700"
            title="缩小 (-)"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="8" y1="11" x2="14" y2="11" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>
          
          <div className="text-sm font-medium text-gray-700 min-w-[3rem] text-center">
            {Math.round(zoom * 100)}%
          </div>
          
          <button
            onClick={onZoomIn}
            className="toolbar-button rounded-md text-gray-700"
            title="放大 (+)"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="11" y1="8" x2="11" y2="14" />
              <line x1="8" y1="11" x2="14" y2="11" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>
          
          <button
            onClick={onResetZoom}
            className="toolbar-button rounded-md text-gray-700"
            title="重置缩放 (Ctrl+0)"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-9 9z" />
              <path d="M12 7v5l3 3" />
            </svg>
          </button>
        </div>
        
        <div className="flex items-center gap-0.5 pl-2">
          <button
            onClick={onCenterOnNode}
            disabled={!hasSelectedNode}
            className={clsx(
              'toolbar-button flex items-center gap-1.5 rounded-md text-sm',
              hasSelectedNode
                ? 'text-gray-700'
                : 'text-gray-400 cursor-not-allowed'
            )}
            title="居中到选中节点"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 1v2" />
              <path d="M12 21v2" />
              <path d="M4.22 4.22l1.42 1.42" />
              <path d="M18.36 18.36l1.42 1.42" />
              <path d="M1 12h2" />
              <path d="M21 12h2" />
              <path d="M4.22 19.78l1.42-1.42" />
              <path d="M18.36 5.64l1.42-1.42" />
            </svg>
            <span className="hidden sm:inline">居中</span>
          </button>
          
          <button
            onClick={onFitToView}
            className="toolbar-button flex items-center gap-1.5 rounded-md text-sm text-gray-700"
            title="适应视图"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M8 3H5a2 2 0 00-2 2v3" />
              <path d="M21 8V5a2 2 0 00-2-2h-3" />
              <path d="M3 16v3a2 2 0 002 2h3" />
              <path d="M16 21h3a2 2 0 002-2v-3" />
            </svg>
            <span className="hidden sm:inline">适应</span>
          </button>
        </div>
      </div>
    </div>
  );
};
