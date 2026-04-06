import clsx from "clsx";

type EspressoMachineIllustrationProps = {
  flip?: boolean;
  className?: string;
};

export function EspressoMachineIllustration({ flip = false, className }: EspressoMachineIllustrationProps) {
  return (
    <div className={clsx("opacity-90", className)} aria-hidden>
      <svg
        viewBox="0 0 420 320"
        className={clsx("h-full w-full", flip && "-scale-x-100")}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="metal" x1="20" y1="26" x2="390" y2="280" gradientUnits="userSpaceOnUse">
            <stop stopColor="#F5F2EE" />
            <stop offset="0.45" stopColor="#CFCAC3" />
            <stop offset="1" stopColor="#A9A39D" />
          </linearGradient>
          <linearGradient id="dark" x1="120" y1="142" x2="290" y2="260" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2B3038" />
            <stop offset="1" stopColor="#1A1E25" />
          </linearGradient>
        </defs>

        <rect x="32" y="35" width="356" height="180" rx="24" fill="url(#metal)" stroke="#8F8982" />
        <rect x="108" y="72" width="204" height="72" rx="11" fill="#ECE9E4" stroke="#ABA49C" />
        <rect x="166" y="218" width="92" height="46" rx="12" fill="url(#dark)" />
        <rect x="32" y="214" width="356" height="72" rx="18" fill="url(#metal)" stroke="#8E8881" />

        <circle cx="80" cy="102" r="20" fill="#EDEAE6" stroke="#928C85" />
        <circle cx="336" cy="102" r="20" fill="#EDEAE6" stroke="#928C85" />
        <circle cx="210" cy="108" r="26" fill="#F5F3F0" stroke="#A39D96" />

        <path d="M201 108L209 96L219 112" stroke="#908A84" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M146 188H274" stroke="#8B867F" strokeWidth="4" strokeLinecap="round" />
        <path d="M120 188V235" stroke="#1E232C" strokeWidth="8" strokeLinecap="round" />
        <path d="M300 188V235" stroke="#1E232C" strokeWidth="8" strokeLinecap="round" />

        <ellipse cx="210" cy="302" rx="176" ry="12" fill="#C8C2BC" fillOpacity="0.55" />
      </svg>
    </div>
  );
}
