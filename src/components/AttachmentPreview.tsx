import React, { useEffect, useRef, useState } from 'react';
import { Attachment } from '@/types';

interface AttachmentPreviewProps {
  attachment: Attachment;
  onClose: () => void;
  onDelete?: () => void;
}

export const AttachmentPreview: React.FC<AttachmentPreviewProps> = ({
  attachment,
  onClose,
  onDelete,
}) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const blob = new Blob([attachment.data], { type: attachment.type });
    const url = URL.createObjectURL(blob);
    setObjectUrl(url);
    setIsLoading(false);

    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [attachment]);

  const handleDownload = () => {
    if (objectUrl) {
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = attachment.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const handleOpenInNewTab = () => {
    if (objectUrl) {
      window.open(objectUrl, '_blank');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (): string => {
    if (attachment.type.startsWith('image/')) return '🖼️';
    if (attachment.type.startsWith('audio/')) return '🎵';
    if (attachment.type.startsWith('video/')) return '🎬';
    if (attachment.type.includes('pdf')) return '📄';
    if (attachment.type.includes('zip') || attachment.type.includes('rar')) return '📦';
    if (attachment.type.includes('word') || attachment.name.endsWith('.docx') || attachment.name.endsWith('.doc')) return '📝';
    if (attachment.type.includes('excel') || attachment.name.endsWith('.xlsx') || attachment.name.endsWith('.xls')) return '📊';
    return '📎';
  };

  const renderPreview = () => {
    if (isLoading || !objectUrl) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin"></div>
            <span className="text-sm text-gray-500">加载中...</span>
          </div>
        </div>
      );
    }

    if (attachment.type.startsWith('image/')) {
      return (
        <div className="flex items-center justify-center">
          <img
            src={objectUrl}
            alt={attachment.name}
            className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-md"
          />
        </div>
      );
    }

    if (attachment.type.startsWith('audio/')) {
      return (
        <div className="flex flex-col items-center justify-center gap-6 py-8">
          <div className="text-8xl">🎵</div>
          <div className="text-center">
            <p className="text-lg font-medium text-gray-800">{attachment.name}</p>
            <p className="text-sm text-gray-500 mt-1">{formatFileSize(attachment.size)}</p>
          </div>
          <audio
            ref={audioRef}
            controls
            className="w-full max-w-md"
            src={objectUrl}
          />
        </div>
      );
    }

    if (attachment.type.startsWith('video/')) {
      return (
        <div className="flex flex-col items-center gap-4">
          <video
            ref={videoRef}
            controls
            className="max-w-full max-h-[60vh] rounded-lg shadow-md"
            src={objectUrl}
          />
          <div className="text-center">
            <p className="text-base font-medium text-gray-800">{attachment.name}</p>
            <p className="text-sm text-gray-500 mt-1">{formatFileSize(attachment.size)}</p>
          </div>
        </div>
      );
    }

    if (attachment.type.includes('pdf')) {
      return (
        <div className="flex flex-col items-center justify-center gap-6 py-12">
          <div className="text-8xl">📄</div>
          <div className="text-center">
            <p className="text-lg font-medium text-gray-800">{attachment.name}</p>
            <p className="text-sm text-gray-500 mt-1">{formatFileSize(attachment.size)}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleOpenInNewTab}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors text-sm font-medium"
            >
              在新标签页打开
            </button>
            <button
              onClick={handleDownload}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
            >
              下载文件
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center gap-6 py-12">
        <div className="text-8xl">{getFileIcon()}</div>
        <div className="text-center">
          <p className="text-lg font-medium text-gray-800">{attachment.name}</p>
          <p className="text-sm text-gray-500 mt-1">
            {attachment.type || '未知文件类型'} · {formatFileSize(attachment.size)}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleDownload}
            className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors text-sm font-medium"
          >
            下载文件
          </button>
          {attachment.type && (
            <button
              onClick={handleOpenInNewTab}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
            >
              尝试预览
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{getFileIcon()}</span>
            <div>
              <p className="text-base font-semibold text-gray-800 truncate max-w-md">
                {attachment.name}
              </p>
              <p className="text-xs text-gray-500">
                {formatFileSize(attachment.size)}
                {attachment.type && ` · ${attachment.type}`}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="toolbar-button flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-800"
              title="下载"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span className="hidden sm:inline">下载</span>
            </button>
            
            {onDelete && (
              <button
                onClick={() => {
                  if (confirm('确定要删除这个附件吗？此操作无法撤销。')) {
                    onDelete();
                  }
                }}
                className="toolbar-button flex items-center gap-1.5 text-sm text-red-500 hover:text-red-600"
                title="删除"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span className="hidden sm:inline">删除</span>
              </button>
            )}
            
            <button
              onClick={onClose}
              className="toolbar-button text-gray-400 hover:text-gray-600"
              title="关闭 (Esc)"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
        
        <div className="flex-1 overflow-auto p-4 bg-gray-50/50">
          {renderPreview()}
        </div>
      </div>
    </div>
  );
};
