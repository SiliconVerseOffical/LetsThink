import React from 'react';
import { NodeColors, COLOR_PALETTE } from '@/types';
import { clsx } from 'clsx';

interface ColorPickerProps {
  value: NodeColors;
  onChange: (colors: NodeColors) => void;
  onClose?: () => void;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({
  value,
  onChange,
  onClose,
}) => {
  const isSelected = (colors: NodeColors) => {
    return (
      colors.background === value.background &&
      colors.text === value.text &&
      colors.border === value.border &&
      colors.line === value.line
    );
  };
  
  return (
    <div className="bg-white rounded-lg shadow-lg p-3 border border-gray-200 animate-fade-in">
      <div className="text-xs text-gray-500 font-medium mb-2">选择颜色</div>
      <div className="grid grid-cols-4 gap-2">
        {COLOR_PALETTE.map((colors, index) => (
          <button
            key={index}
            onClick={() => {
              onChange(colors);
              onClose?.();
            }}
            className={clsx(
              'w-8 h-8 rounded-md border-2 transition-all duration-150 hover:scale-110',
              isSelected(colors) ? 'border-gray-800 ring-2 ring-offset-1 ring-primary-500' : 'border-gray-200'
            )}
            style={{ backgroundColor: colors.background }}
            title={`配色方案 ${index + 1}`}
          >
            <div
              className="w-2 h-2 rounded-full mx-auto mt-2"
              style={{ backgroundColor: colors.line }}
            />
          </button>
        ))}
      </div>
      
      <div className="mt-3 pt-2 border-t border-gray-100">
        <div className="text-xs text-gray-500 font-medium mb-1">自定义</div>
        <div className="flex gap-2 items-center">
          <input
            type="color"
            value={value.background}
            onChange={(e) => {
              onChange({
                ...value,
                background: e.target.value,
              });
            }}
            className="w-8 h-8 rounded cursor-pointer"
            title="背景色"
          />
          <input
            type="color"
            value={value.text}
            onChange={(e) => {
              onChange({
                ...value,
                text: e.target.value,
              });
            }}
            className="w-8 h-8 rounded cursor-pointer"
            title="文字色"
          />
          <input
            type="color"
            value={value.line}
            onChange={(e) => {
              onChange({
                ...value,
                line: e.target.value,
              });
            }}
            className="w-8 h-8 rounded cursor-pointer"
            title="线条色"
          />
        </div>
      </div>
    </div>
  );
};
