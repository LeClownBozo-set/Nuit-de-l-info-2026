import type { ReactNode, SVGProps } from 'react';

/**
 * Pictogrammes Line-up : même grille 24 px, même trait, couleur héritée du texte.
 * Décoratifs par défaut (aria-hidden) : le libellé visible porte le sens.
 */
export type IconName =
  | 'waves'
  | 'wind'
  | 'tide'
  | 'drop'
  | 'thermometer'
  | 'rain'
  | 'alert'
  | 'form'
  | 'chart'
  | 'people'
  | 'clock'
  | 'pin';

const PATHS: Record<IconName, ReactNode> = {
  waves: (
    <>
      <path d="M2 9q2.5-3 5 0t5 0 5 0 5 0" />
      <path d="M2 15q2.5-3 5 0t5 0 5 0 5 0" />
    </>
  ),
  wind: (
    <>
      <path d="M3 8.5h10a2.5 2.5 0 1 0-2.5-2.5" />
      <path d="M3 12.5h14.5a2.5 2.5 0 1 1-2.5 2.5" />
      <path d="M3 16.5h6" />
    </>
  ),
  tide: (
    <>
      <path d="M12 3v8" />
      <path d="m9 5.5 3-2.5 3 2.5" />
      <path d="m9 8.5 3 2.5 3-2.5" />
      <path d="M2 17q2.5-3 5 0t5 0 5 0 5 0" />
    </>
  ),
  drop: <path d="M12 3c3.6 4.4 6 7.5 6 10.6a6 6 0 0 1-12 0C6 10.5 8.4 7.4 12 3Z" />,
  thermometer: (
    <>
      <path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0Z" />
      <path d="M12 16.5v-6" />
    </>
  ),
  rain: (
    <>
      <path d="M7 15a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.6 1.5A3.3 3.3 0 0 1 17 15Z" />
      <path d="m9 18-1 2.5M13 18l-1 2.5M17 18l-1 2.5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.5 2.5 20h19L12 3.5Z" />
      <path d="M12 10v4.5M12 17.5v.01" />
    </>
  ),
  form: (
    <>
      <path d="M9 3.5h6v3H9z" />
      <path d="M9 5H5.5v15.5h13V5H15" />
      <path d="m8.5 12.5 2 2 4-4M8.5 17.5h7" />
    </>
  ),
  chart: (
    <>
      <path d="M3 20.5h18" />
      <path d="M6 20.5v-7M11 20.5V6M16 20.5v-10" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" />
      <path d="M16 5.5a3 3 0 0 1 0 5.5M17.5 14a5.5 5.5 0 0 1 3 5.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
};

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 20, className = '', ...rest }: Readonly<IconProps>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}
