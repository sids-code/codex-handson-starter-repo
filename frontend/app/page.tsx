import { BadgeInfo, Info, Ticket, TriangleAlert } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { ClaimCard } from "@/components/claim-card";
import { EspressoMachineIllustration } from "@/components/espresso-machine-illustration";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <main className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_24%,rgba(255,255,255,0.88),rgba(237,234,230,0.92)_48%,rgba(223,220,216,0.96)_100%)]" />

      <section className="relative mx-auto max-w-[1260px] px-6 pb-24 pt-10 sm:px-10 sm:pt-12 lg:px-12 lg:pt-16">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#cfcac4] bg-[#f5f2ee]/90 px-6 py-2 text-[1.05rem] font-medium text-[#5d5a57] shadow-sm">
            <BadgeInfo className="h-4 w-4" />
            INTERNAL OpenAI page
          </p>

          <BrandMark className="mt-9" />

          <h1 className="mt-8 text-center font-serif-display text-[6.4rem] leading-[0.84] tracking-[-0.02em] text-[#272d36] sm:text-[7.8rem] md:text-[8.7rem] lg:text-[10.4rem]">
            <span className="block">Breville</span>
            <span className="block italic">Giveaway</span>
          </h1>

          <p className="mt-8 text-[2rem] text-[#6a6560] sm:text-[2.2rem]">Enjoy an exclusive discount on Breville US gear.</p>
        </div>

        <div className="relative mt-12 lg:mt-14">
          <div className="pointer-events-none absolute inset-x-0 -bottom-8 hidden h-[350px] lg:block">
            <EspressoMachineIllustration className="absolute -left-40 bottom-0 h-[340px] w-[430px]" />
            <EspressoMachineIllustration flip className="absolute -right-40 bottom-0 h-[340px] w-[430px]" />
          </div>

          <div className="relative mx-auto max-w-[760px]">
            <ClaimCard />
          </div>
        </div>
      </section>

      <section className="relative border-t border-[#ddd8d3] bg-[#efedea]/85 px-6 py-12 sm:px-10 lg:px-12 lg:py-16">
        <div className="mx-auto max-w-[920px] rounded-[30px] border border-[#ddd8d3] bg-[#f7f5f2] px-6 py-7 shadow-[0_12px_36px_rgba(40,42,48,0.06)] sm:px-8 sm:py-8">
          <h3 className="inline-flex items-center gap-2 text-[2rem] font-semibold text-[#323843]">
            <Info className="h-5 w-5" /> Instructions
          </h3>

          <div className="mt-5 space-y-6 text-[1.15rem] leading-relaxed text-[#4f4b47] sm:text-[1.2rem]">
            <div className="flex items-start gap-4">
              <span className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#efece8]">
                <Ticket className="h-5 w-5 text-[#55514c]" />
              </span>
              <p>
                Each code provides a 30% discount off the total value of 1 shopping cart at breville.com in the US only,
                up to $5,000 USD in total cart value after discount.
              </p>
            </div>

            <div className="flex items-start gap-4">
              <span className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#efece8]">
                <TriangleAlert className="h-5 w-5 text-[#55514c]" />
              </span>
              <p>
                Keep in mind that once a code is applied in the shopping cart, the system considers it used. So use it
                only when you are ready to checkout.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
