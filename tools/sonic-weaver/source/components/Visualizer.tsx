import React, { useRef, useEffect } from 'react';

interface VisualizerProps {
  analyserNode: AnalyserNode | null;
  isActive: boolean;
  barColor?: string;
  barCount?: number;
}

export const Visualizer: React.FC<VisualizerProps> = ({
  analyserNode,
  isActive,
  barColor = '#FFFFFF',
  barCount = 32,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameId = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!analyserNode || !canvas) return;

    if (!isActive) {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
        animationFrameId.current = null;
      }
      // Clear canvas when not active
      const context = canvas.getContext('2d');
      if (context) {
        context.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    const context = canvas.getContext('2d');
    if (!context) return;
    
    analyserNode.fftSize = 256;
    const bufferLength = analyserNode.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const draw = () => {
      animationFrameId.current = requestAnimationFrame(draw);
      
      analyserNode.getByteFrequencyData(dataArray);

      context.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / barCount);
      let x = 0;

      for (let i = 0; i < barCount; i++) {
        // Use a logarithmic scale for frequency bands
        const percent = i / barCount;
        const index = Math.floor(Math.pow(percent, 2) * (bufferLength - 1));
        const barValue = dataArray[index] / 255.0;
        const barHeight = barValue * canvas.height;

        // Apply a subtle curve to the visualizer for a more organic feel
        const y = canvas.height - barHeight;

        context.fillStyle = barColor;
        context.fillRect(
          x,
          y,
          barWidth * 0.8, // Make bars slightly thinner than their allocated space
          barHeight
        );

        x += barWidth;
      }
    };

    draw();

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
        animationFrameId.current = null;
      }
    };
  }, [isActive, analyserNode, barColor, barCount]);

  return (
    <div className={`
      w-full h-16
      transition-all duration-300 ease-in-out
      ${isActive ? 'max-h-16 opacity-100 mt-4' : 'max-h-0 opacity-0 mt-0 overflow-hidden'}
    `}>
      <canvas ref={canvasRef} width="600" height="80" className="w-full h-full" />
    </div>
  );
};
