import { Armchair, Diamond, Flower2, ShieldCheck, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import PageContainer from "../CommenComponents/PageContainer";

const highlights = [
  { icon: Armchair, label: "Exclusive Designs", iconClassName: "text-[#261208]" },
  { icon: Diamond, label: "Premium Quality", iconClassName: "text-[#261208]" },
  { icon: Truck, label: "Free Delivery" },
  { icon: ShieldCheck, label: "5 Years Warranty" },
];

export default function FestiveSaleBanner() {
  return (
    <section aria-labelledby="festive-sale-title" className="py-4 sm:py-6">
      <PageContainer>
        <div
          className="relative isolate grid min-h-[196px] grid-cols-1 items-center gap-5 overflow-hidden rounded-[26px] border border-[#ab440d] bg-cover bg-center px-6 py-6 text-white shadow-[0_10px_24px_rgba(83,38,16,0.16)] sm:grid-cols-[minmax(0,1fr)_154px] sm:px-8 xl:grid-cols-[minmax(0,1.12fr)_190px_minmax(0,1.7fr)] xl:gap-7 xl:px-10 xl:py-5"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(171,68,13,.72) 0%, rgba(171,68,13,.34) 42%, rgba(171,68,13,.18) 72%, rgba(171,68,13,.48) 100%), url('/images/banner.png')",
          }}
        >
          <div aria-hidden="true" className="pointer-events-none absolute -left-36 -top-48 -z-10 h-[390px] w-[390px] rotate-[-24deg] rounded-[46%] border-[30px] border-[#ab440d]/90 shadow-[inset_0_0_0_15px_rgba(171, 68, 13,0.25)]" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-[260px] -right-36 -z-10 h-[440px] w-[560px] rotate-[-18deg] rounded-[48%] border-[34px] border-[#ab440d]/90 shadow-[inset_0_0_0_16px_rgba(171, 68, 13,0.25)]" />

          <div className="relative flex items-center gap-4 xl:gap-5">
            <Flower2 size={54} strokeWidth={1.5} className="shrink-0 text-[#f1d2bf]" aria-hidden="true" />
            <div>
              <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.18em] text-[#261208] sm:text-xs">
                <span className="hidden h-px w-8 bg-[#ab440d] sm:block" />
                Celebrate in style
                <span className="hidden h-px w-8 bg-[#ab440d] sm:block" />
              </p>
              <h2 id="festive-sale-title" className="mt-2 text-[30px] font-black leading-[1.05] tracking-tight text-[#261208] sm:text-[38px]">
                Festive
                <span className="block text-[#261208]">Furniture Sale</span>
              </h2>
              <p className="mt-2 max-w-[390px] text-sm leading-5 text-[#261208]">
                Upgrade your home this festive season with exclusive deals on premium furniture.
              </p>
            </div>
          </div>

          <div className="flex justify-center sm:col-start-2 sm:row-start-1 xl:col-start-2 xl:row-start-1 xl:border-x xl:border-white/20 xl:px-5">
            <div
              className="grid h-[148px] w-[148px] place-items-center bg-[#ab440d] p-[5px] drop-shadow-[0_5px_5px_rgba(44,20,7,0.32)]"
              style={{
                clipPath: "polygon(50% 0%, 59% 5%, 68% 1%, 75% 9%, 85% 8%, 90% 18%, 99% 25%, 95% 36%, 100% 46%, 95% 55%, 99% 65%, 90% 73%, 90% 84%, 80% 89%, 75% 98%, 63% 95%, 53% 100%, 44% 95%, 33% 99%, 26% 91%, 15% 92%, 11% 81%, 2% 75%, 5% 64%, 0% 54%, 5% 44%, 1% 33%, 10% 25%, 10% 15%, 20% 11%, 26% 2%, 37% 5%)",
              }}
            >
              <div
                className="flex h-full w-full flex-col items-center justify-center bg-[#fff4df] text-center text-[#ab440d]"
                style={{
                  clipPath: "polygon(50% 0%, 59% 5%, 68% 1%, 75% 9%, 85% 8%, 90% 18%, 99% 25%, 95% 36%, 100% 46%, 95% 55%, 99% 65%, 90% 73%, 90% 84%, 80% 89%, 75% 98%, 63% 95%, 53% 100%, 44% 95%, 33% 99%, 26% 91%, 15% 92%, 11% 81%, 2% 75%, 5% 64%, 0% 54%, 5% 44%, 1% 33%, 10% 25%, 10% 15%, 20% 11%, 26% 2%, 37% 5%)",
                }}
              >
                <span className="text-base font-extrabold">Up to</span>
                <span className="text-[42px] font-black leading-[0.95] text-[#ab440d]">40%</span>
                <span className="text-[22px] font-black leading-tight text-[#ab440d]">OFF</span>
              </div>
            </div>
          </div>

          <div className="relative sm:col-span-2 xl:col-span-1 xl:col-start-3 xl:row-start-1">
            <ul aria-label="Furniture benefits" className="grid grid-cols-2 gap-y-4 sm:grid-cols-4 sm:gap-y-3">
              {highlights.map(({ icon: Icon, label, iconClassName = "text-[#ffdfb7]" }, index) => (
                <li
                  key={label}
                  className={`flex min-h-[72px] flex-col items-center justify-center gap-1.5 px-2 text-center text-xs font-bold leading-4 text-white sm:px-3 ${
                    index < highlights.length - 1 ? "sm:border-r sm:border-white/20" : ""
                  }`}
                >
                  <Icon size={30} strokeWidth={1.8} className={iconClassName} aria-hidden="true" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/#offer-products"
              className="mx-auto mt-4 inline-flex min-h-[48px] w-full max-w-[250px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ab440d] to-[#ab440d] px-6 py-3 text-base font-extrabold text-white shadow-[0_5px_12px_rgba(40,18,6,0.26)] transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ab440d] sm:flex"
            >
              Shop the Sale
              <span aria-hidden="true" className="text-2xl leading-none">→</span>
            </Link>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
