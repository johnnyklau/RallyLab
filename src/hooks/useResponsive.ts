import { useEffect, useState } from 'react';
import { computeUiTokens, type UiTokens } from '../constants';

export function useResponsive(): UiTokens {
  const [viewportW, setViewportW] = useState<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1200,
  );

  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return computeUiTokens(viewportW);
}
