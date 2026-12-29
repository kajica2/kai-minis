import React, { useState } from 'react';
import { motion } from 'framer-motion';

export const DaVinciLab: React.FC = () => {
  const [proportion, setProportion] = useState(1.618); // Golden ratio default
  const [rotationOffset, setRotationOffset] = useState(45);

  return (
    <div className="flex flex-col md:flex-row gap-12 items-center p-8 bg-paper border border-ink/10 rounded-2xl">
      <div className="relative w-64 h-64 flex items-center justify-center shrink-0 border-2 border-ink/10 transition-all duration-700" style={{ transform: `rotate(${rotationOffset}deg)` }}>
        <motion.div 
           className="absolute border border-ink/30 rounded-full"
           animate={{
              width: `${100 / proportion}%`,
              height: `${100 / proportion}%`
           }}
           transition={{ type: "spring", bounce: 0.2 }}
        />
        <motion.div 
           className="absolute border border-accent/40"
           animate={{
              width: `${100 / (proportion * 0.8)}%`,
              height: `${100 / (proportion * 0.8)}%`
           }}
           transition={{ type: "spring", bounce: 0.2 }}
        />
        <div className="absolute inset-0 flex items-center justify-center transition-all duration-700" style={{ transform: `rotate(-${rotationOffset}deg)` }}>
           <span className="font-serif italic text-3xl opacity-20">Φ</span>
        </div>
      </div>

      <div className="flex-1 space-y-6">
        <div className="space-y-2">
          <h3 className="text-2xl font-serif">Leonardo's Proportion Lab</h3>
          <p className="text-sm text-ink/60 max-w-md">
            The Renaissance was built on mathematical harmony. Explore how the Divine Proportion (Golden Ratio) shifts the relationship of inscribed forms and spatial rotation.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-mono">
               <span>Human</span>
               <span className="font-bold text-accent">Divine ({proportion.toFixed(3)})</span>
               <span>Exaggerated</span>
            </div>
            <input 
               type="range" 
               min="1.0" 
               max="2.5" 
               step="0.001" 
               value={proportion} 
               onChange={(e) => setProportion(parseFloat(e.target.value))}
               className="w-full accent-ink h-1 bg-ink/10 appearance-none rounded-full"
            />
            <div className="flex gap-2 pt-2 flex-wrap">
               <button onClick={() => setProportion(1.618)} className="text-[10px] uppercase font-bold tracking-widest px-2 py-1 border border-ink/20 rounded-full hover:bg-ink hover:text-paper transition-colors">Reset Φ</button>
               <button onClick={() => setProportion(1.414)} className="text-[10px] uppercase font-bold tracking-widest px-2 py-1 border border-ink/20 rounded-full hover:bg-ink hover:text-paper transition-colors">Root 2</button>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-mono">
               <span>0°</span>
               <span className="font-bold text-accent">Rotation ({rotationOffset}°)</span>
               <span>180°</span>
            </div>
            <input 
               type="range" 
               min="0" 
               max="180" 
               step="5" 
               value={rotationOffset} 
               onChange={(e) => setRotationOffset(parseInt(e.target.value))}
               className="w-full accent-ink h-1 bg-ink/10 appearance-none rounded-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
