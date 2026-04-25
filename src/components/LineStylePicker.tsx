import React from 'react';
import { LineStyle } from '@/types';
import { clsx } from 'clsx';

interface LineStylePickerProps {
  value: LineStyle;
  onChange: (style: LineStyle) => void;
  onClose?: () => void;
}

const lineStyles: { style: LineStyle; label: string; icon: React.ReactNode }[] = [
  {
    style: LineStyle.STRAIGHT,
    label: '直线',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4">
        <line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    style: LineStyle.CURVED,
    label: '曲线',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4">
        <path d="M4 12 Q12 4 20 12" stroke="currentColor" strokeWidth="2" fill="none" />
      </svg>
    ),
  },
  {
    style: LineStyle.STEP,
    label: '阶梯',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4">
        <path d="M4 12 L12 12 L12 18 L20 18" stroke="currentColor" strokeWidth="2" fill="none" />
      </svg>
    ),
  },
  {
    style: LineStyle.ORGANIC,
    label: '自然',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4">
        <path d="M4 12 C10 6 14 18 20 12" stroke="currentColor" strokeWidth="2" fill="none" />
      </svg>
    ),
  },
];

export const LineStylePicker: React.FC<LineStylePickerProps> = ({
  value,
  onChange,
  onClose,
}) => {
  return (
    <div className="bg-white rounded-lg shadow-lg p-3 border border-gray-200 animate-fade-in">
      <div className="text-xs text-gray-500 font-medium mb-2">线条样式</div>
      <div className="grid grid-cols-2 gap-2">
        {lineStyles.map((item) => (
          <button
            key={item.style}
            onClick={() => {
              onChange(item.style);
              onClose?.();
            }}
            className={clsx(
              'flex flex-col items-center justify-center gap-1 p-2 rounded-md transition-all duration-150',
              value === item.style
                ? 'bg-primary-100 text-primary-700'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            )}
            title={item.label}
          >
            {item.icon}
            <span className="text-xs">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
