import { avatarTone, cn, initials } from '../lib/utils';

export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  return (
    <span
      className={cn('avatar', `avatar-${size}`, `tone-${avatarTone(name)}`, className)}
      aria-hidden="true"
    >
      <span>{initials(name)}</span>
    </span>
  );
}
