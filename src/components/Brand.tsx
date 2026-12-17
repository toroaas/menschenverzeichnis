import { cn } from '../lib/utils';

export function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={cn('brand-mark', `brand-mark-${size}`)} aria-hidden="true">
      <span className="brand-mark-letter">M</span>
      <span className="brand-mark-dot" />
    </span>
  );
}

export function Brand({
  showSub = true,
  className,
}: {
  showSub?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('brand', className)}>
      <BrandMark />
      <div className="brand-text">
        <span className="brand-name">Menschen</span>
        {showSub && <span className="brand-sub">Dein persönliches Verzeichnis</span>}
      </div>
    </div>
  );
}
