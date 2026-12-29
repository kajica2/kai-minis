import React, { useState } from 'react';
import { motion } from 'framer-motion';

export const SymbolismLab: React.FC = () => {
  const [dreamState, setDreamState] = useState(50); // 0 to 100
  const [vividness, setVividness] = useState(50);

  return (
    <div className="flex flex-col md:flex-row gap-12 items-center p-8 bg-paper border border-ink/10 rounded-2xl">
      <div className="relative w-64 h-64 flex items-center justify-center shrink-0 border border-ink/10 overflow-hidden"
           style={{ backgroundColor: `rgba(0,0,0,${dreamState / 100})` }}>
        
        {/* The "Reality" form */}
        <motion.div 
           className="w-24 h-32 border-2 border-accent transition-all duration-500"
           style={{ 
             opacity: 1 - (dreamState / 100) * 0.8,
             filter: `blur(${dreamState / 20}px)`,
             borderColor: `color-mix(in srgb, var(--color-accent) ${vividness}%, var(--color-ink))`,
           }}
        />

        {/* The "Dream" / Symbol form */}
        <motion.div 
           className="absolute w-32 h-32 rounded-full border border-paper transition-all duration-500 mix-blend-screen"
           style={{ 
             opacity: (dreamState / 100) * (vividness / 50),
             scale: 0.5 + (dreamState / 100) * 1.5,
             filter: `blur(${vividness / 10}px)`,
           }}
        />
        
        {/* Fog/Atmosphere */}
        <div className="absolute inset-0 bg-accent/20 backdrop-blur-3xl" 
             style={{ 
               opacity: dreamState / 100,
               mixBlendMode: vividness > 50 ? 'overlay' : 'normal'
             }} />
      </div>

      <div className="flex-1 space-y-6">
        <div className="space-y-2">
          <h3 className="text-2xl font-serif">Redon's Chiaroscuro Lab</h3>
          <p className="text-sm text-ink/60 max-w-md">
            Symbolism sought to visualize the unconscious. Drag the sliders to transition from physical reality into the "Dream State," and increase the vividness of the vision.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-mono">
               <span>Reality</span>
               <span className="font-bold text-accent">Dream ({dreamState}%)</span>
               <span>Chaos</span>
            </div>
            <input 
               type="range" 
               min="0" 
               max="100" 
               value={dreamState} 
               onChange={(e) => setDreamState(parseInt(e.target.value))}
               className="w-full accent-ink h-1 bg-ink/10 appearance-none rounded-full"
            />
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-mono">
               <span>Muted</span>
               <span className="font-bold text-accent">Vividness ({vividness}%)</span>
               <span>Radiant</span>
            </div>
            <input 
               type="range" 
               min="0" 
               max="100" 
               value={vividness} 
               onChange={(e) => setVividness(parseInt(e.target.value))}
               className="w-full accent-ink h-1 bg-ink/10 appearance-none rounded-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
