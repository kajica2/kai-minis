import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Mic, MicOff } from 'lucide-react';
import { useMicrophone } from '../hooks/useMicrophone';

export const KandinskyLab: React.FC = () => {
  const [activeShape, setActiveShape] = useState<number | null>(null);
  const [frequency, setFrequency] = useState(1);
  const [amplitude, setAmplitude] = useState(1);
  const [micEnabled, setMicEnabled] = useState(false);

  const micLevel = useMicrophone(micEnabled);

  // If mic is enabled, override amplitude with mic input
  const currentAmplitude = micEnabled ? 0.5 + (micLevel * 3): amplitude;

  const shapes = [
    { id: 1, type: 'circle', color: '#ffcc00', sound: 'High Pitch (Yellow)', desc: 'Yellow circle: acute, shrill, aggressive' },
    { id: 2, type: 'triangle', color: '#cf0a0a', sound: 'Trumpet (Red)', desc: 'Red triangle: warm, restless, confident' },
    { id: 3, type: 'square', color: '#005f99', sound: 'Cello (Blue)', desc: 'Blue square: peaceful, deep, transcendent' },
  ];

  return (
    <div className="flex flex-col md:flex-row gap-12 items-center p-8 bg-paper border border-ink/10 rounded-2xl relative overflow-hidden backdrop-blur-md">
      <div className="relative w-64 h-64 flex items-center justify-center shrink-0 border border-ink/5 bg-paper/50 rounded-full">
        {shapes.map((shape, index) => {
          const isActive = activeShape === shape.id;
          const offset = frequency * 10 * currentAmplitude;
          return (
            <motion.div
              key={shape.id}
              onHoverStart={() => setActiveShape(shape.id)}
              onHoverEnd={() => setActiveShape(null)}
              animate={{
                scale: isActive ? 1.2 + (currentAmplitude * 0.1) : 1 + (micEnabled ? (micLevel * 0.5) : 0),
                rotate: isActive ? 15 + offset : offset * (index - 1),
                x: isActive ? (index - 1) * 20 : (index - 1) * (40 + offset),
                y: isActive ? -10 * currentAmplitude : offset * (index % 2 === 0 ? 1 : -1)
              }}
              transition={{ type: 'spring', stiffness: 200, damping: 10 }}
              className="absolute shadow-lg backdrop-blur-md cursor-pointer mix-blend-multiply"
              style={{
                width: shape.type === 'circle' ? '5rem' : shape.type === 'square' ? '6rem' : '0',
                height: shape.type === 'circle' ? '5rem' : shape.type === 'square' ? '6rem' : '0',
                backgroundColor: shape.type !== 'triangle' ? shape.color : 'transparent',
                borderRadius: shape.type === 'circle' ? '50%' : '0',
                borderLeft: shape.type === 'triangle' ? `${3 * currentAmplitude}rem solid transparent` : 'none',
                borderRight: shape.type === 'triangle' ? `${3 * currentAmplitude}rem solid transparent` : 'none',
                borderBottom: shape.type === 'triangle' ? `${5 * currentAmplitude}rem solid ${shape.color}` : 'none',
                zIndex: isActive ? 10 : 1
              }}
            />
          );
        })}
      </div>

      <div className="flex-1 space-y-6">
        <div className="space-y-2">
          <h3 className="text-2xl font-serif">Kandinsky's Synesthesia Lab</h3>
          <p className="text-sm text-ink/60 max-w-md">
            Hover over the shapes to experience Wassily Kandinsky's theory connecting color, form, and sound. Adjust the frequency and amplitude to explore dissonance and volume.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-mono">
               <span>Consonance</span>
               <span className="font-bold text-accent">Freq ({frequency.toFixed(1)})</span>
               <span>Dissonance</span>
            </div>
            <input 
               type="range" 
               min="1.0" 
               max="5.0" 
               step="0.1" 
               value={frequency} 
               onChange={(e) => setFrequency(parseFloat(e.target.value))}
               className="w-full accent-ink h-1 bg-ink/10 appearance-none rounded-full"
            />
            <div className="flex gap-2 pt-2 flex-wrap">
               <button 
                 onClick={() => setMicEnabled(!micEnabled)} 
                 className={`text-[10px] uppercase font-bold tracking-widest px-2 py-1 border rounded-full transition-colors flex items-center gap-1 ${micEnabled ? 'bg-accent text-paper border-accent' : 'border-ink/20 hover:bg-ink hover:text-paper'}`}
               >
                 {micEnabled ? <Mic size={12} /> : <MicOff size={12} />}
                 {micEnabled ? 'Live Mic' : 'Enable Mic'}
               </button>
            </div>
          </div>
          
          <div className={`space-y-2 transition-opacity ${micEnabled ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
            <div className="flex justify-between items-center text-xs font-mono">
               <span>Quiet</span>
               <span className="font-bold text-accent">Volume ({amplitude.toFixed(1)})</span>
               <span>Loud</span>
            </div>
            <input 
               type="range" 
               min="0.5" 
               max="2.0" 
               step="0.1" 
               value={amplitude} 
               onChange={(e) => setAmplitude(parseFloat(e.target.value))}
               className="w-full accent-ink h-1 bg-ink/10 appearance-none rounded-full"
            />
          </div>
        </div>

        <div className="h-24">
          {activeShape ? (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2 p-4 border border-ink/20 rounded-lg bg-ink/5"
            >
              <div className="flex items-center gap-4">
                <span className="text-[10px] uppercase font-bold tracking-widest text-ink/50">Synesthetic Link:</span>
                <span className="font-mono text-sm">{shapes.find(s => s.id === activeShape)?.sound}</span>
              </div>
              <p className="text-sm font-serif italic">{shapes.find(s => s.id === activeShape)?.desc}</p>
            </motion.div>
          ) : (
            <div className="h-full flex items-center justify-center border border-ink/10 rounded-lg border-dashed">
               <span className="text-xs uppercase font-bold tracking-widest text-ink/30">Awaiting Interaction</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
