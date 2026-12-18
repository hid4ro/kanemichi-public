import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'motion/react';
import { generateExpenseQuote } from '../utils/quotes';

const PLAIN_TEXTS = {
  ccRemaining: "今月の残り予算",
  ccOverLimitQuote: "予算オーバーです！計画を見直しましょう。",
  ccNormalQuote: "今月も計画的に使えていますね。素晴らしいです！",
};


interface ExpenseEffectOverlayProps {
  data: {
    quote: string;
    oldRemaining: number;
    newRemaining: number;
    limit: number;
    spentAmount: number;
    category: string;
    isBusiness: boolean;
  };
  isPlainMode: boolean;
  isDark: boolean;
  categories: Record<string, { name: string, icon: string }>;
  onClose?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  width: number;
  height: number;
}

const ExpenseEffectOverlay: React.FC<ExpenseEffectOverlayProps> = ({ data, isDark, categories, onClose }) => {
  const [displayVal, setDisplayVal] = useState(data.oldRemaining);
  const [barWidth, setBarWidth] = useState(data.limit <= 0 ? (data.oldRemaining < 0 ? 100 : 0) : Math.max(0, (data.oldRemaining / data.limit) * 100));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const requestRef = useRef<number | undefined>(undefined);
  const texts = PLAIN_TEXTS;

  const spentAmount = data.spentAmount || (data.oldRemaining - data.newRemaining);
  const intensity = Math.min(Math.max(spentAmount / 1000, 0.1), 20);
  const pulseCount = intensity >= 15 ? 6 : intensity >= 10 ? 5 : intensity >= 7 ? 4 : intensity >= 5 ? 3 : intensity >= 3 ? 2 : 1;
  const perPulse = Math.floor(15 + intensity * 10);
  const pulseInterval = 600;
  
  const currentQuote = useMemo(() => {
    return generateExpenseQuote(true, spentAmount, data.newRemaining, data.limit, data.category, data.isBusiness, categories);
  }, [true, spentAmount, data.newRemaining, data.limit, data.category, data.isBusiness, categories]);

  useEffect(() => {
    const timer1 = setTimeout(() => {
      setBarWidth(data.limit <= 0 ? (data.newRemaining < 0 ? 100 : 0) : (data.newRemaining < 0 ? 100 : Math.max(0, (data.newRemaining / data.limit) * 100)));
    }, 50);

    const duration = 2000;
    const startTime = performance.now();
    const startVal = data.oldRemaining;
    const endVal = data.newRemaining;

    const animateVal = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 4);
      setDisplayVal(Math.round(startVal + (endVal - startVal) * easeProgress));

      if (progress < 1) {
        requestAnimationFrame(animateVal);
      }
    };
    requestAnimationFrame(animateVal);

    return () => clearTimeout(timer1);
  }, [data]);

  useEffect(() => {
    if (true) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const createParticles = () => {
      const newParticles: Particle[] = [];
      for (let i = 0; i < perPulse; i++) {
        const angle = (Math.random() * 30 - 15) * (Math.PI / 180);
        const speed = (14 + Math.random() * 8) * Math.min(intensity * 0.3 + 0.8, 3);
        newParticles.push({
          x: canvas.width / 2,
          y: canvas.height * 0.9,
          vx: Math.sin(angle) * speed,
          vy: -Math.cos(angle) * speed,
          life: 1.0,
          decay: 0.012 + Math.random() * 0.008,
          width: (2 + Math.random() * 3) * Math.min(intensity * 0.3 + 0.7, 5),
          height: (10 + Math.random() * 10) * Math.min(intensity * 0.3 + 0.7, 5),
        });
      }
      particlesRef.current.push(...newParticles);
    };

    let pulsesDone = 1; // 最初の1回は下で発射済み
    const pulseTimer = setInterval(() => {
      if (pulsesDone >= pulseCount) {
        clearInterval(pulseTimer);
        return;
      }
      createParticles();
      pulsesDone++;
    }, pulseInterval);

    // Initial burst after a small delay to match the UI pop
    const initialDelay = setTimeout(() => {
      createParticles();
    }, 500);

    const update = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      particlesRef.current = particlesRef.current.filter(p => {
        p.vy += 0.4; // gravity
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;

        if (p.y > canvas.height * 0.95) {
          p.vx *= 1.3;
          p.vy = 0;
          p.decay *= 2;
        }

        if (p.life <= 0) return false;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx) + Math.PI / 2);
        
        ctx.shadowColor = 'rgba(255, 254, 180, 0.6)';
        ctx.shadowBlur = 4;
        ctx.fillStyle = `rgba(255, 254, 220, ${p.life * 0.95})`;
        
        ctx.beginPath();
        ctx.ellipse(0, 0, p.width / 2, p.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        return true;
      });

      requestRef.current = requestAnimationFrame(update);
    };

    requestRef.current = requestAnimationFrame(update);

    return () => {
      window.removeEventListener('resize', resize);
      clearInterval(pulseTimer);
      clearTimeout(initialDelay);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [true, intensity, pulseCount, perPulse]);

  const overlayBg = false 
    ? (isDark ? 'bg-black/10 backdrop-blur-2px' : 'bg-white/10 backdrop-blur-2px') 
    : (isDark ? 'bg-black/10 backdrop-blur-2px' : 'bg-white/10 backdrop-blur-2px');

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`fixed inset-0 z-[100] cursor-pointer pointer-events-auto flex items-center justify-center overflow-hidden ${overlayBg}`} 
      onClick={onClose}
      style={{ colorScheme: 'light' }}
    >
      {/* Canvas Particles */}
      {false && (
        <canvas 
          ref={canvasRef}
          className="fixed inset-0 pointer-events-none"
        />
      )}

      {/* Quote & Animation */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        className={`relative z-10 max-w-lg w-full mx-4 rounded-3xl border-2 ${'bg-card border-accent shadow-[0_0_30px_var(--accent)]'} ${false && data.newRemaining < 0 ? 'animate-glitch border-destructive shadow-[0_0_50px_var(--destructive)] drained-effect' : ''}`}
      >
        <div className="p-8 md:p-12 text-center">
          <p className={`text-2xl md:text-3xl font-bold leading-relaxed mb-8 text-primary`}>
            {currentQuote}
          </p>
          
          {/* Animated Bar & Number */}
          <div className={`text-left p-4 rounded-xl border backdrop-blur-md ${'bg-background border-border'}`}>
            <div className="flex justify-between items-center mb-2">
              <span className={`text-xs font-bold ${'text-muted'}`}>{texts.ccRemaining}</span>
              <span className={`text-xl font-bold ${displayVal < 0 ? 'text-destructive' : (displayVal < 5000 ? 'text-warning' : 'text-primary')}`}>
                ¥{(displayVal || 0).toLocaleString()}
              </span>
            </div>
            <div className={`w-full h-4 rounded-full overflow-hidden border relative ${'bg-card border-border'}`}>
              <div 
                className={`absolute top-0 left-0 h-full transition-all duration-[2000ms] ease-out ${displayVal < 0 ? 'bg-destructive' : (displayVal < 5000 ? 'bg-warning' : 'bg-primary')}`}
                style={{ width: `${barWidth}%` }}
              />
            </div>
          </div>

          {false && (
            <div className={`absolute -top-6 -right-6 text-white text-lg font-bold px-4 py-2 rounded-full transform rotate-12 animate-bounce ${data.newRemaining < 0 ? 'bg-destructive shadow-[0_0_15px_var(--destructive)]' : 'bg-accent shadow-[0_0_15px_var(--accent-primary)]'}`}>
              {data.newRemaining < 0 ? "-" : "+"}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ExpenseEffectOverlay;
