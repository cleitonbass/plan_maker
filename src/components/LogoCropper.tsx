/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { X, Check, Crop } from 'lucide-react';

interface LogoCropperProps {
  imageSrc: string;
  onCrop: (croppedBase64: string) => void;
  onClose: () => void;
}

export function LogoCropper({ imageSrc, onCrop, onClose }: LogoCropperProps) {
  // Crop area coordinates in percentages of the container (0 to 100)
  const [crop, setCrop] = useState({ x: 15, y: 15, width: 70, height: 70 });
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  
  // Drag states
  const [isDragging, setIsDragging] = useState(false);
  const [dragType, setDragType] = useState<'move' | 'tl' | 'tr' | 'bl' | 'br' | null>(null);
  const dragStart = useRef({ mouseX: 0, mouseY: 0, cropX: 0, cropY: 0, cropW: 0, cropH: 0 });

  // Handle pointer down (Mouse & Touch compatible)
  const handleStart = (
    e: React.MouseEvent | React.TouchEvent, 
    type: 'move' | 'tl' | 'tr' | 'bl' | 'br'
  ) => {
    e.preventDefault();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    setIsDragging(true);
    setDragType(type);
    
    dragStart.current = {
      mouseX: clientX,
      mouseY: clientY,
      cropX: crop.x,
      cropY: crop.y,
      cropW: crop.width,
      cropH: crop.height
    };
  };

  useEffect(() => {
    const handleMove = (e: MouseEvent | TouchEvent) => {
      if (!isDragging || !dragType || !containerRef.current) return;
      
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      
      const containerRect = containerRef.current.getBoundingClientRect();
      const dxPx = clientX - dragStart.current.mouseX;
      const dyPx = clientY - dragStart.current.mouseY;
      
      // Convert pixels change to percentages
      const dxPct = (dxPx / containerRect.width) * 100;
      const dyPct = (dyPx / containerRect.height) * 100;
      
      setCrop((prev) => {
        let { cropX, cropY, cropW, cropH } = dragStart.current;
        let x = cropX;
        let y = cropY;
        let width = cropW;
        let height = cropH;
        
        if (dragType === 'move') {
          x = Math.max(0, Math.min(100 - width, cropX + dxPct));
          y = Math.max(0, Math.min(100 - height, cropY + dyPct));
        } else if (dragType === 'br') {
          // Bottom Right corner resize
          const newW = Math.max(10, Math.min(100 - x, cropW + dxPct));
          const newH = Math.max(10, Math.min(100 - y, cropH + dyPct));
          width = newW;
          height = newH;
        } else if (dragType === 'tl') {
          // Top Left corner resize
          const maxLeftX = x + width - 10;
          const maxTopY = y + height - 10;
          const newX = Math.max(0, Math.min(maxLeftX, cropX + dxPct));
          const newY = Math.max(0, Math.min(maxTopY, cropY + dyPct));
          width = width + (x - newX);
          height = height + (y - newY);
          x = newX;
        } else if (dragType === 'tr') {
          // Top Right corner resize
          const maxTopY = y + height - 10;
          const newY = Math.max(0, Math.min(maxTopY, cropY + dyPct));
          width = Math.max(10, Math.min(100 - x, cropW + dxPct));
          height = height + (y - newY);
          y = newY;
        } else if (dragType === 'bl') {
          // Bottom Left corner resize
          const maxLeftX = x + width - 10;
          const newX = Math.max(0, Math.min(maxLeftX, cropX + dxPct));
          width = width + (x - newX);
          height = Math.max(10, Math.min(100 - y, cropH + dyPct));
          x = newX;
        }
        
        return { x, y, width, height };
      });
    };

    const handleEnd = () => {
      setIsDragging(false);
      setDragType(null);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleEnd);
      window.addEventListener('touchmove', handleMove);
      window.addEventListener('touchend', handleEnd);
    }

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
    };
  }, [isDragging, dragType]);

  const handleSave = () => {
    if (!imageRef.current || !containerRef.current) return;
    
    const img = imageRef.current;
    
    // Create canvas to slice the visual image
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Get actual pixel crop coordinates based on original image size
    const cropXSource = (crop.x / 100) * img.naturalWidth;
    const cropYSource = (crop.y / 100) * img.naturalHeight;
    const cropWSource = (crop.width / 100) * img.naturalWidth;
    const cropHSource = (crop.height / 100) * img.naturalHeight;
    
    canvas.width = cropWSource;
    canvas.height = cropHSource;
    
    ctx.drawImage(
      img,
      cropXSource,
      cropYSource,
      cropWSource,
      cropHSource,
      0,
      0,
      cropWSource,
      cropHSource
    );
    
    const croppedDataUrl = canvas.toDataURL('image/png');
    onCrop(croppedDataUrl);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl bg-stone-900 border border-stone-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-stone-100">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-800 bg-stone-900/50">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-amber-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-500">Recorte Livre de Logotipo</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-md text-stone-400 hover:text-stone-200 hover:bg-stone-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        
        {/* Canvas Cropper Area */}
        <div className="p-6 flex flex-col items-center justify-center bg-stone-950/50">
          
          <div 
            ref={containerRef}
            className="relative select-none overflow-hidden max-w-full max-h-[380px] border border-stone-800 rounded-lg shadow-inner bg-stone-900 flex items-center justify-center"
            style={{ touchAction: 'none' }}
          >
            {/* The base image */}
            <img
              ref={imageRef}
              src={imageSrc}
              alt="Croppable logo original"
              className="max-w-full max-h-[320px] object-contain block pointer-events-none"
              crossOrigin="anonymous"
            />
            
            {/* Dark Mask Overlay */}
            <div className="absolute inset-0 bg-black/60 pointer-events-none" />
            
            {/* Clear Draggable Selected Area Box */}
            <div 
              className="absolute border-2 border-amber-500 shadow-2xl cursor-move flex flex-col justify-between"
              style={{
                left: `${crop.x}%`,
                top: `${crop.y}%`,
                width: `${crop.width}%`,
                height: `${crop.height}%`,
                background: 'rgba(255, 255, 255, 0.05)',
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.35)', // extra heavy ambient shading
              }}
              onMouseDown={(e) => handleStart(e, 'move')}
              onTouchStart={(e) => handleStart(e, 'move')}
            >
              {/* Corner Handles */}
              {/* Top-Left */}
              <div 
                className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-amber-500 border border-stone-950 rounded-full cursor-nwse-resize z-20"
                onMouseDown={(e) => { e.stopPropagation(); handleStart(e, 'tl'); }}
                onTouchStart={(e) => { e.stopPropagation(); handleStart(e, 'tl'); }}
              />
              {/* Top-Right */}
              <div 
                className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-amber-500 border border-stone-950 rounded-full cursor-nesw-resize z-20"
                onMouseDown={(e) => { e.stopPropagation(); handleStart(e, 'tr'); }}
                onTouchStart={(e) => { e.stopPropagation(); handleStart(e, 'tr'); }}
              />
              {/* Bottom-Left */}
              <div 
                className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-amber-500 border border-stone-950 rounded-full cursor-nesw-resize z-20"
                onMouseDown={(e) => { e.stopPropagation(); handleStart(e, 'bl'); }}
                onTouchStart={(e) => { e.stopPropagation(); handleStart(e, 'bl'); }}
              />
              {/* Bottom-Right */}
              <div 
                className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-amber-500 border border-stone-950 rounded-full cursor-nwse-resize z-20"
                onMouseDown={(e) => { e.stopPropagation(); handleStart(e, 'br'); }}
                onTouchStart={(e) => { e.stopPropagation(); handleStart(e, 'br'); }}
              />
              
              {/* Decorative Guide lines */}
              <div className="absolute inset-0 border border-amber-500/10 pointer-events-none flex flex-col justify-around">
                <div className="w-full border-b border-amber-500/15" />
                <div className="w-full border-b border-amber-500/15" />
              </div>
              <div className="absolute inset-0 pointer-events-none flex justify-around">
                <div className="h-full border-r border-amber-500/15" />
                <div className="h-full border-r border-amber-500/15" />
              </div>
            </div>
            
          </div>
          
          <p className="text-[10px] text-stone-500 mt-4 text-center">
            Arraste o retângulo central para mover ou use as quinas amarelas para ajustar a área de recorte livre.
          </p>
        </div>
        
        {/* Controls action buttons */}
        <div className="flex gap-3 justify-end px-5 py-4 border-t border-stone-850 bg-stone-900/35">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg border border-stone-800 text-xs font-bold text-stone-400 hover:text-stone-200 hover:bg-stone-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold px-4 py-1.5 rounded-lg text-xs tracking-wide uppercase"
          >
            <Check className="w-3.5 h-3.5" />
            Salvar Recorte
          </button>
        </div>
        
      </div>
    </div>
  );
}
