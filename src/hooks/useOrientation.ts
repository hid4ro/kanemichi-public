import { useState, useEffect } from 'react';

export const useOrientation = () => {
  const [isLandscape, setIsLandscape] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      // 幅が768px未満の場合は、スマホサイズとみなし、常に縦画面レイアウト（isLandscape = false）とする。
      // これにより、キーボード表示で高さが減っても横画面レイアウトにならない。
      if (width < 768) {
        setIsLandscape(false);
        return;
      }

      setIsLandscape(width > height);
    };
    
    checkOrientation();
    const mediaQuery = window.matchMedia('(orientation: landscape)');
    mediaQuery.addEventListener('change', checkOrientation);
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    
    return () => {
      mediaQuery.removeEventListener('change', checkOrientation);
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  return { isLandscape };
};
