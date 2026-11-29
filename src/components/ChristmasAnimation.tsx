import { useEffect, useState, type CSSProperties } from 'react';
import { isChristmasWindowActive } from '../../shared/christmas';
import { usePublicData } from '../context/PublicDataContext';

const FLAKE_COUNT = 26;

function flakeStyle(index: number): CSSProperties {
  const size = 3 + (index % 5) * 2;
  return {
    left: `${(index * 37 + 7) % 100}%`,
    width: `${size}px`,
    height: `${size}px`,
    animationDuration: `${9 + (index % 7) * 1.7}s`,
    animationDelay: `${-(index % 11) * 1.3}s`,
    ['--christmas-drift' as string]: `${(index % 2 ? 1 : -1) * (18 + (index % 6) * 9)}px`,
  } as CSSProperties;
}

/** Capa decorativa global: nieve y guirnalda solo durante la ventana configurada. */
export function ChristmasAnimation() {
  const { settings } = usePublicData();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  if (!settings || !isChristmasWindowActive(settings.christmas, now)) return null;

  return (
    <div className="christmas-layer" aria-hidden="true">
      <div className="christmas-garland" />
      {Array.from({ length: FLAKE_COUNT }, (_, index) => (
        <span key={index} className="christmas-snow" style={flakeStyle(index)} />
      ))}
      <span className="christmas-badge">
        <span className="christmas-star">✦</span>
        Feliz temporada
      </span>
    </div>
  );
}
