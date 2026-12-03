interface IconProps {
  name: string;
  size?: number;
  className?: string;
  label?: string;
}

export function Icon({ name, size = 20, className = '', label }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={{ fontSize: `${size}px` }}
      aria-hidden={label ? undefined : true}
      aria-label={label}
    >
      {name}
    </span>
  );
}
