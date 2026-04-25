import { Point } from '@/types';

export const getEventPosition = (
  event: MouseEvent | TouchEvent | PointerEvent
): Point => {
  if ('touches' in event && event.touches.length > 0) {
    return {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
    };
  }
  
  if ('changedTouches' in event && event.changedTouches.length > 0) {
    return {
      x: event.changedTouches[0].clientX,
      y: event.changedTouches[0].clientY,
    };
  }
  
  if ('clientX' in event) {
    return {
      x: event.clientX,
      y: event.clientY,
    };
  }
  
  return { x: 0, y: 0 };
};

export const getEventButtons = (
  event: MouseEvent | TouchEvent | PointerEvent
): { left: boolean; middle: boolean; right: boolean } => {
  if ('touches' in event) {
    return {
      left: event.touches.length > 0,
      middle: false,
      right: false,
    };
  }
  
  if ('buttons' in event) {
    return {
      left: (event.buttons & 1) !== 0,
      middle: (event.buttons & 4) !== 0,
      right: (event.buttons & 2) !== 0,
    };
  }
  
  return { left: false, middle: false, right: false };
};

export const getTouchCenter = (touches: TouchList): Point => {
  if (touches.length === 0) return { x: 0, y: 0 };
  if (touches.length === 1) {
    return {
      x: touches[0].clientX,
      y: touches[0].clientY,
    };
  }
  
  const t1 = touches[0];
  const t2 = touches[1];
  
  return {
    x: (t1.clientX + t2.clientX) / 2,
    y: (t1.clientY + t2.clientY) / 2,
  };
};

export const getTouchDistance = (touches: TouchList): number => {
  if (touches.length < 2) return 0;
  
  const t1 = touches[0];
  const t2 = touches[1];
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  
  return Math.sqrt(dx * dx + dy * dy);
};

export const getRelativePosition = (
  event: MouseEvent | TouchEvent | PointerEvent,
  element: HTMLElement
): Point => {
  const rect = element.getBoundingClientRect();
  const pos = getEventPosition(event);
  
  return {
    x: pos.x - rect.left,
    y: pos.y - rect.top,
  };
};

export const isTouchDevice = (): boolean => {
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
};

export const isMouseEvent = (
  event: MouseEvent | TouchEvent | PointerEvent
): event is MouseEvent => {
  return 'clientX' in event && !('touches' in event);
};

export const isTouchEvent = (
  event: MouseEvent | TouchEvent | PointerEvent
): event is TouchEvent => {
  return 'touches' in event;
};

export const isPointerEvent = (
  event: MouseEvent | TouchEvent | PointerEvent
): event is PointerEvent => {
  return 'pointerId' in event;
};
