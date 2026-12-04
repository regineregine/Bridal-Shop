// A small set of thin-line icons drawn on a 24px grid with one stroke weight.
const PATHS = {
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></>,
  heart: <path d="M12 20s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" />,
  bag: <><path d="M5.5 8.5h13l-1 11.5h-11z" /><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" /></>,
  user: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></>,
  menu: <><path d="M3.5 8h17" /><path d="M3.5 16h17" /></>,
  close: <><path d="M6 6l12 12" /><path d="M18 6L6 18" /></>,
  chevronLeft: <path d="M14.5 6l-6 6 6 6" />,
  chevronRight: <path d="M9.5 6l6 6-6 6" />,
  chevronDown: <path d="M6 9.5l6 6 6-6" />,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  minus: <path d="M5 12h14" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  calendar: <><rect x="4" y="5.5" width="16" height="14.5" rx="1" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></>,
  compare: <><rect x="3.5" y="4.5" width="7" height="15" /><rect x="13.5" y="4.5" width="7" height="15" /></>,
  trash: <><path d="M5 7h14" /><path d="M9.5 7V5h5v2" /><path d="M6.5 7l1 13h9l1-13" /></>,
  zoom: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2M11 8v6M8 11h6" /></>,
  ruler: <><rect x="2.5" y="8" width="19" height="8" /><path d="M6 8v3M9.5 8v4.5M13 8v3M16.5 8v4.5M20 8v3" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M3 3l18 18" /><path d="M10.6 5.7A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.6 6.9C4 8.6 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1" /></>,
  logout: <><path d="M14 4.5H5.5v15H14" /><path d="M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5" /></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" /><rect x="13.5" y="4" width="6.5" height="6.5" /><rect x="4" y="13.5" width="6.5" height="6.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" /></>,
  filter: <><path d="M4 7h16M7 12h10M10 17h4" /></>,
  pin: <><path d="M12 21s-6.5-6.3-6.5-11a6.5 6.5 0 0 1 13 0c0 4.7-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>,
  mail: <><rect x="3.5" y="5.5" width="17" height="13" /><path d="M3.5 6.5l8.5 6.5 8.5-6.5" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  sparkle: <path d="M12 3.5l1.6 5.6 5.4 1.9-5.4 1.9L12 18.5l-1.6-5.6L5 11l5.4-1.9z" />,
  edit: <><path d="M4.5 19.5h4l10-10-4-4-10 10z" /><path d="M13 7l4 4" /></>,
  swap: <><path d="M5 9h13l-3.5-3.5" /><path d="M19 15H6l3.5 3.5" /></>,
  external: <><path d="M14 4.5h5.5V10" /><path d="M19.5 4.5L11 13" /><path d="M17.5 14v5.5h-13v-13H10" /></>,
};

export default function Icon({ name, size = 20, className = '', strokeWidth = 1.25, title }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      focusable="false"
    >
      {title && <title>{title}</title>}
      {PATHS[name]}
    </svg>
  );
}
