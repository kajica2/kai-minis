import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Tooltip } from './Tooltip';
import { cn } from '../lib/utils';

export const AlbersLab: React.FC = () => {
  const [outerColor, setOuterColor] = useState('#E5D6C1');
  const [innerColor, setInnerColor] = useState('#F0A500');
  const [innerScale, setInnerScale] = useState(1);
  const [innerRotation, setInnerRotation] = useState(0);

  const presets = [
    { outer: '#E5D6C1', inner: '#F0A500' },
    { outer: '#334756', inner: '#CF0A0A' },
    { outer: '#005F99', inner: '#FFCC00' },
    { outer: '#1a1a1a', inner: '#f5f2ed' },
  ];

  return (
    <div className="flex flex-col md:flex-row gap-12 items-center p-8 bg-paper border border-ink/10 rounded-2xl">
      <div className="relative w-64 h-64 flex items-center justify-center shrink-0">
        {/* Outer Square */}
        <motion.div 
          animate={{ backgroundColor: outerColor }}
          className="absolute inset-0 shadow-lg"
        />
        {/* Inner Square */}
        <motion.div 
          animate={{ backgroundColor: innerColor, scale: innerScale, rotate: innerRotation }}
          className="relative w-32 h-32 shadow-xl z-20 origin-center"
        />
        {/* Comparison Squares */}
        <div className="absolute -right-24 flex flex-col gap-4">
           <div className="w-16 h-16 shadow-md" style={{ backgroundColor: innerColor }} />
           <p className="text-[10px] uppercase tracking-widest font-bold opacity-40">Static Hue</p>
        </div>
      </div>

      <div className="flex-1 space-y-6">
        <div className="space-y-2">
          <h3 className="text-2xl font-serif">Albers' Relativity Lab</h3>
          <p className="text-sm text-ink/60 max-w-md">
            Josef Albers proved that color perception is entirely relative. 
            Does the inner square change when the boundary shifts, mass changes, or form rotates?
          </p>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-2">
            {presets.map((p, idx) => (
              <Tooltip key={idx} content="Apply Preset">
                <button
                  onClick={() => { setOuterColor(p.outer); setInnerColor(p.inner); }}
                  className="w-full h-10 border border-ink/10 hover:border-ink transition-colors"
                  style={{ background: `linear-gradient(135deg, ${p.outer} 50%, ${p.inner} 50%)` }}
                />
              </Tooltip>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-8 pt-2">
            <div>
              <div className="flex justify-between items-center text-xs font-mono mb-2">
                <span>Small</span>
                <span className="font-bold text-accent">Mass ({innerScale.toFixed(1)}x)</span>
                <span>Large</span>
              </div>
              <input 
                type="range" 
                min="0.2" 
                max="1.5" 
                step="0.1" 
                value={innerScale} 
                onChange={(e) => setInnerScale(parseFloat(e.target.value))}
                className="w-full accent-ink h-1 bg-ink/10 appearance-none rounded-full"
              />
            </div>
            
            <div>
              <div className="flex justify-between items-center text-xs font-mono mb-2">
                <span>0°</span>
                <span className="font-bold text-accent">Angle ({innerRotation}°)</span>
                <span>90°</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="90" 
                step="1" 
                value={innerRotation} 
                onChange={(e) => setInnerRotation(parseFloat(e.target.value))}
                className="w-full accent-ink h-1 bg-ink/10 appearance-none rounded-full"
              />
            </div>
          </div>
          
          <div className="flex gap-8 pt-2">
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold tracking-tighter opacity-50 text-ink">Outer Boundary</label>
              <input 
                type="color" 
                value={outerColor} 
                onChange={(e) => setOuterColor(e.target.value)}
                className="block w-full h-8 cursor-pointer bg-transparent"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold tracking-tighter opacity-50 text-ink">Inner Core</label>
              <input 
                type="color" 
                value={innerColor} 
                onChange={(e) => setInnerColor(e.target.value)}
                className="block w-full h-8 cursor-pointer bg-transparent"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
