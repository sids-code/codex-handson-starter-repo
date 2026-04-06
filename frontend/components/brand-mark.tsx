import clsx from "clsx";

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={clsx("inline-flex items-center gap-2 text-[#2f343d]", className)}>
      <span
        aria-hidden
        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#333844] text-[15px]"
      >
        ✶
      </span>
      <span className="text-[2.35rem] font-semibold leading-none tracking-[-0.02em]">OpenAI</span>
    </div>
  );
}
