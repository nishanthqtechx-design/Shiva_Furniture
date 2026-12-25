import {
  Armchair,
  ArrowRight,
  BadgeCheck,
  Crown,
  Eye,
  Headphones,
  HeartHandshake,
  House,
  PackageCheck,
  Ruler,
  Sparkles,
  Store,
  Target,
  Truck,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PageContainer from "../CommenComponents/PageContainer";
import PageHeader from "../CommenComponents/PageHeader";
import ShopByRoom from "../Home/ShopByRoom";

const livingRoomImage = "/images/about1.webp";
const storyImage = "/images/about_us.webp";

const benefits = [
  {
    icon: BadgeCheck,
    title: "Thoughtful quality",
    description: "Furniture selected for everyday comfort, lasting style, and dependable use.",
  },
  {
    icon: Ruler,
    title: "Made for your space",
    description: "Find practical pieces for the rooms and routines that make a home yours.",
  },
  {
    icon: Truck,
    title: "A smoother delivery",
    description: "Helpful delivery support keeps your furniture journey simple from start to finish.",
  },
  {
    icon: Headphones,
    title: "Here to help",
    description: "Our team is ready to help you choose pieces that feel right for your home.",
  },
];

const steps = [
  ["Explore", "Browse furniture for every room and routine.", Armchair],
  ["Choose", "Find the style, size, and finish that fit your space.", Sparkles],
  ["Order", "Place your order with a few simple steps.", PackageCheck],
  ["Receive", "We will help coordinate delivery to your home.", Truck],
  ["Settle in", "Make yourself comfortable and enjoy your space.", HeartHandshake],
];

const journey = [
  {
    year: "2012",
    title: "Where It All Began",
    description: "A vision turned into reality. We opened our first retail store with a passion for quality furniture and a promise to transform every space into something special.",
    icon: House,
  },
  {
    year: "2016",
    title: "Building Trust, Growing Stronger",
    description: "With every customer and every creation, we built lasting relationships and earned a reputation for quality, reliability, and excellence.",
    icon: Store,
  },
  {
    year: "2020",
    title: "Crafting Our Own Legacy",
    description: "A major milestone! We stepped into our own manufacturing, bringing creativity, precision, and superior craftsmanship under one roof.",
    icon: Crown,
  },
  {
    year: "2023",
    title: "Redefining Furniture Excellence",
    description: "Expanding our collections with innovative designs, timeless styles, and thoughtfully crafted furniture for every lifestyle.",
    icon: Sparkles,
  },
  {
    year: "Today",
    title: "A Legacy in Motion",
    description: "Growing stronger every day, we continue to turn houses into homes with exceptional furniture, trusted quality, and a commitment to excellence.",
    icon: Users,
  },
];

const storyStats = [
  { value: "10,000+", label: "Happy Homes", icon: Armchair },
  { value: "500+", label: "Furniture Designs", icon: BadgeCheck },
  { value: "13+", label: "Years of Trust", icon: Store },
  { value: "25,000+", label: "Satisfied Customers", icon: HeartHandshake },
];

const AnimatedCount = ({ value }) => {
  const [count, setCount] = useState(0);
  const elementRef = useRef(null);
  const target = Number(value.replace(/[^0-9]/g, ""));
  const suffix = value.replace(/[0-9,]/g, "");

  useEffect(() => {
    const element = elementRef.current;
    let animationFrame;

    const animateCount = () => {
      const startTime = performance.now();
      const duration = 1200;

      const updateCount = (currentTime) => {
        const progress = Math.min((currentTime - startTime) / duration, 1);
        const easedProgress = 1 - (1 - progress) ** 3;
        setCount(Math.round(target * easedProgress));

        if (progress < 1) {
          animationFrame = requestAnimationFrame(updateCount);
        }
      };

      animationFrame = requestAnimationFrame(updateCount);
    };

    if (!("IntersectionObserver" in window)) {
      setCount(target);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          animateCount();
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(element);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(animationFrame);
    };
  }, [target]);
  return (
    <span ref={elementRef} aria-label={value}>
      {count.toLocaleString("en-US")}{suffix}
    </span>
  );
};

const About = () => (
  <>
    <PageHeader title="About Us" />
    <main className="overflow-hidden bg-[#fffaf4] text-[#351d0e]">

      <section id="our-story" className="relative py-14 sm:py-18 lg:py-10">
        <PageContainer>
          <div className="grid items-center gap-9 lg:grid-cols-[1fr_0.95fr] lg:gap-16">
            <div className="relative">
              <div className="absolute -left-7 -top-5 h-24 w-24 rounded-full bg-[#ffe5c7]" />
              <div className="relative h-[260px] overflow-hidden rounded-[36px] rounded-br-[80px] border-[7px] border-white shadow-[0_18px_50px_rgba(74,42,19,0.14)] sm:h-[340px]">
                <img src={storyImage} alt="A warm, thoughtfully furnished living room" loading="lazy" className="h-full w-full object-cover object-center" />
                <div className="absolute bottom-4 left-4 rounded-xl bg-white/90 px-4 py-3 shadow-md backdrop-blur">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8b735e]">Feel at home</p>
                  <p className="mt-0.5 text-sm font-bold text-[#351d0e]">Comfort, made personal</p>
                </div>
              </div>
              <div className="absolute -bottom-5 -right-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#ab440d] text-white shadow-lg sm:-right-5 sm:h-20 sm:w-20">
                <Armchair size={34} strokeWidth={1.5} />
              </div>
            </div>

            <div className="lg:py-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ab440d]">A little about us</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#351d0e] sm:text-4xl">
                Our <span className="text-[#ab440d]">Story</span>
              </h2>
              <span className="mt-3 block h-1 w-12 rounded-full bg-[#ab440d]" />
              <p className="mt-5 text-justify text-sm leading-7 text-[#58483a] sm:text-base">
                At Shiva Furniture, we believe great furniture makes every space feel like home. Since 2012, we have been bringing comfort, style, and quality to homes through thoughtfully designed furniture.
              </p>
              <p className="mt-3 text-justify text-sm leading-7 text-[#58483a] sm:text-base">
                Since 2012, we have been bringing comfort, style, and quality to homes through thoughtfully designed furniture. lasting durability to create furniture that fits every lifestyle.
              </p>
              <Link to="/shop" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#ab440d] transition hover:gap-3">
                Explore our collection <ArrowRight size={16} />
              </Link>
            </div>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {storyStats.map(({ value, label, icon: Icon }) => (
              <article
                key={label}
                className="flex min-h-[92px] items-center gap-3 rounded-2xl border border-[#f1e6da] bg-white px-4 py-4 shadow-[0_8px_24px_rgba(53,29,14,0.04)] sm:min-h-[104px] sm:px-5"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fff0df] text-[#ab440d] sm:h-12 sm:w-12">
                  <Icon size={23} strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-lg font-extrabold leading-tight text-[#351d0e] sm:text-xl">
                    <AnimatedCount value={value} />
                  </p>
                  <p className="mt-1 text-[11px] leading-4 text-[#806d5d] sm:text-xs">{label}</p>
                </div>
              </article>
            ))}
          </div>
        </PageContainer>
      </section>

      <section className="py-12 sm:py-14 lg:py-16">
        <PageContainer>
          <div className="mx-auto max-w-[1080px] text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ab440d]">Our journey</p>
            <h2 className="mt-2 text-3xl font-extrabold leading-[1.05] tracking-tight text-[#351d0e] sm:text-4xl">
              The Shiva <span className="text-[#ab440d]">Furniture's</span> Story
            </h2>
            <span className="mx-auto mt-4 block h-1 w-12 rounded-full bg-[#ab440d]" />
          </div>

          <div className="relative mx-auto mt-10 max-w-[980px] sm:mt-12">
            <span className="absolute bottom-0 left-6 top-0 w-px bg-[#ab440d]/25 md:left-1/2" aria-hidden="true" />
            <div className="space-y-8 md:space-y-10">
              {journey.map(({ year, title, description, icon: Icon }, index) => (
                <article
                  key={year}
                  className="relative grid grid-cols-[48px_minmax(0,1fr)] items-start gap-4 md:grid-cols-[minmax(0,1fr)_72px_minmax(0,1fr)] md:gap-7"
                >
                  <div className="col-start-1 row-start-1 flex flex-col items-center md:relative md:col-start-2 md:self-center">
                    <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-[#ab440d]/25 bg-[#ab440d] text-white shadow-[0_8px_20px_rgba(171,68,13,0.22)]">
                      <Icon size={22} strokeWidth={1.8} />
                    </span>
                    <span
                      className={`relative z-10 mt-2 rounded-full border border-[#ab440d]/30 bg-[#fffaf4] px-3 py-1 text-center text-sm font-extrabold text-[#ab440d] shadow-sm md:absolute md:top-1/2 md:mt-0 md:-translate-y-1/2 md:whitespace-nowrap ${index % 2 === 0
                        ? "md:right-[calc(100%+12px)]"
                        : "md:left-[calc(100%+12px)]"
                        }`}
                    >
                      {year}
                    </span>
                  </div>

                  <div
                    className={`relative z-10 col-start-2 row-start-1 rounded-2xl border border-[#ead9c8] bg-white px-5 py-5 text-left shadow-[0_10px_28px_rgba(53,29,14,0.07)] md:row-start-1 md:px-6 md:py-6 ${index % 2 === 0 ? "md:col-start-3" : "md:col-start-1"
                      }`}
                  >
                    <h3 className="text-base font-extrabold text-[#351d0e] sm:text-lg">{title}</h3>
                    <p className="mt-2 text-justify text-sm leading-6 text-[#806d5d]">{description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </PageContainer>
      </section>



      <ShopByRoom />


      <section className="py-14 sm:py-18 lg:py-20">
        <PageContainer>
          <div className="grid gap-8 lg:grid-cols-[0.75fr_1.6fr] lg:items-center lg:gap-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ab440d]">The Shiva difference</p>
              <h2 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight text-[#351d0e] sm:text-4xl">
                Why Choose <span className="text-[#ab440d]">Shiva Furniture's?</span>
              </h2>
              <span className="mt-3 block h-1 w-12 rounded-full bg-[#ab440d]" />
              <p className="mt-4 max-w-sm text-justify text-sm leading-7 text-[#725d4b]">
                A thoughtful mix of comfort, practical design, and helpful service for the spaces you live in.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {benefits.map(({ icon: Icon, title, description }) => (
                <article key={title} className="group rounded-2xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(53,29,14,0.04)] transition hover:-translate-y-1 hover:border-[#f5c99f] hover:shadow-[0_14px_30px_rgba(53,29,14,0.08)]">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fff0df] text-[#ab440d] transition group-hover:bg-[#ab440d] group-hover:text-white">
                    <Icon size={22} />
                  </span>
                  <h3 className="mt-4 text-sm font-bold text-[#351d0e]">{title}</h3>
                  <p className="mt-1.5 text-justify text-xs leading-5 text-[#806d5d]">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </PageContainer>
      </section>

      <section className="pb-12">
        <PageContainer>
          <div className="relative isolate overflow-hidden rounded-[26px] bg-[#351d0e]">
            <img src={livingRoomImage} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover object-center" />
            <div className="flex min-h-[190px] items-center px-6 py-8 sm:px-10 lg:px-14">
              <div className="max-w-xl text-white">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ab440d]">Make room for what matters</p>
                <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                  Let’s create your <span className="text-[#ab440d]">dream space.</span>
                </h2>
                <p className="mt-2 max-w-md text-justify text-sm leading-6 text-white/80">
                  Explore furniture for the moments and people that make a house feel like home.
                </p>
                <Link to="/shop" className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#ab440d] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#ab440d]">
                  Shop now <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>
        </PageContainer>
      </section>
    </main>
  </>
);

export default About;
