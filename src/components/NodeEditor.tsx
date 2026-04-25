import React, { useEffect, useRef } from 'react';
import { MindMapNode, Viewport } from '@/types';
import { worldToScreen } from '@/utils/geometry';

interface NodeEditorProps {
  node: MindMapNode;
  viewport: Viewport;
  onUpdate: (content: string) => void;
  onComplete: () => void;
  onCancel: () => void;
}

export const NodeEditor: React.FC<NodeEditorProps> = ({
  node,
  viewport,
  onUpdate,
  onComplete,
  onCancel,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const input = inputRef.current;
    if (input) {
      input.focus();
      input.select();
    }
  }, []);
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'Enter':
        e.preventDefault();
        onComplete();
        break;
      case 'Escape':
        e.preventDefault();
        onCancel();
        break;
    }
  };
  
  const handleBlur = () => {
    setTimeout(() => {
      const activeElement = document.activeElement;
      if (activeElement !== inputRef.current) {
        onComplete();
      }
    }, 0);
  };
  
  const screenPos = worldToScreen(node.position, viewport);
  const screenWidth = node.size.width * viewport.zoom;
  const screenHeight = node.size.height * viewport.zoom;
  
  return (
    <div
      ref={containerRef}
      className="absolute pointer-events-auto"
      style={{
        left: screenPos.x,
        top: screenPos.y,
        width: screenWidth,
        height: screenHeight,
        zIndex: 1000,
      }}
    >
      <input
        ref={inputRef}
        type="text"
        value={node.content}
        onChange={(e) => onUpdate(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        className="w-full h-full text-center text-sm bg-white border-2 border-primary-500 rounded-lg outline-none px-3 shadow-lg"
        style={{
          fontSize: `${14 * viewport.zoom}px`,
          color: node.colors.text,
          backgroundColor: node.colors.background,
        }}
        autoFocus
      />
    </div>
  );
};
