import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Mail,
  Phone,
  MapPin,
  Home,
  Info,
  ShoppingBag,
  PhoneCall,
  ChevronRight,
  ChevronUp,
  ShieldCheck,
  Tag,
  Armchair,
  BedDouble,
  Baby,
  CookingPot,
  BriefcaseBusiness,
  Leaf,
  Truck,
  RefreshCw,
  Headphones,
  Store,
  Navigation,
  Percent,
} from "lucide-react";
import { FaFacebook, FaInstagram, FaPinterestP, FaWhatsapp, FaYoutube } from "react-icons/fa";
import PageContainer from "./PageContainer";
import api from "../../api";
import { categoryIsVisible } from "../../utils/categories";
import {
  storeAddress,
  storeEmail,
  storeMapEmbedUrl,
  storePhone,
  storePhoneHref,
  storeWhatsAppNumber,
  storeDirectionsUrl,
} from "../../utils/storeContact";

const Footer = () => {
  const [categories, setCategories] = useState([]);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const noTopMargin = pathname === "/contactus";

  const facebookUrl = import.meta.env.VITE_FACEBOOK_URL;
  const instagramUrl = import.meta.env.VITE_INSTAGRAM_URL || "https://www.instagram.com/";
  const youtubeUrl = import.meta.env.VITE_YOUTUBE_URL || "https://www.youtube.com/";
  const pinterestUrl = import.meta.env.VITE_PINTEREST_URL;
  useEffect(() => {
    let isMounted = true;

    const fetchCategories = async () => {
      try {
        const response = await api.get("/categories");
        if (isMounted) {
          setCategories(
            Array.isArray(response.data) ? response.data.filter(categoryIsVisible) : [],
          );
        }
      } catch (error) {
        console.error("Error loading footer categories:", error);
      }
    };

    fetchCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  const quickLinks = [
    { label: "Home", to: "/", icon: Home },
    { label: "About Us", to: "/about", icon: Info },
    { label: "Shop Furniture", to: "/shop", icon: ShoppingBag },
    { label: "Combos", to: "/combo", icon: Tag },
    { label: "Contact Us", to: "/contactus", icon: PhoneCall },
    { label: "Privacy Policy", to: "/privacy-policy", icon: ShieldCheck },
  ];

  const handleSubscribe = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim();
    navigate(`/contactus?email=${encodeURIComponent(email)}#contact-form`);
  };

  return (
    <footer className={`${noTopMargin ? "" : "mt-20"} overflow-hidden bg-[#5a2612] text-white`}>
      <section
        className="relative h-auto min-h-[150px] overflow-hidden bg-[#fff7f0] bg-cover bg-center text-[#241a16] lg:h-[150px]"
        style={{ backgroundImage: "url('/images/subscribe.webp')" }}
      >
        <PageContainer className="relative h-full">
          <div className="grid h-full items-center gap-5 py-5 lg:grid-cols-[250px_minmax(390px,1fr)_340px] lg:py-0">
            <div className="relative hidden h-full items-end justify-center lg:flex">
              <div className="absolute left-1/2 top-[34px] h-16 w-24 -translate-x-1/2 rounded-b-xl bg-[#ab440d]" />
              <div className="absolute left-1/2 top-[20px] h-14 w-16 -translate-x-1/2 -rotate-6 rounded-t-md border border-[#d6d0ca] bg-white shadow-md">
                <Percent size={34} strokeWidth={2.4} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[#ab440d]" />
              </div>
              <Leaf size={56} strokeWidth={1.4} className="absolute bottom-5 left-8 text-[#7ba02d] -rotate-12" />
            </div>

            <div className="border-l-2 border-[#ab440d] pl-5 lg:pl-7">
              <p className="text-[13px] font-black uppercase tracking-[0.18em] text-[#2e2723]">Stay Updated</p>
              <h2 className="mt-1 text-2xl font-black leading-tight sm:text-[34px]">
                Subscribe to Our <span className="text-[#ab440d]">Newsletter</span>
              </h2>
              <p className="mt-2 text-sm font-medium text-[#5f554f]">Get latest offers, new arrivals &amp; exclusive deals.</p>
            </div>

            <form
              className="flex h-12 w-full overflow-hidden rounded-full border border-[#eadfd7] bg-white shadow-[0_8px_18px_rgba(80,43,20,0.12)]"
              onSubmit={handleSubscribe}
            >
              <label className="flex min-w-0 flex-1 items-center gap-3 px-5">
                <Mail size={22} className="shrink-0 text-[#ab440d]" />
                <span className="sr-only">Email address</span>
                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email address"
                  required
                  className="min-w-0 flex-1 border-0 bg-transparent text-sm outline-none placeholder:text-[#77716d]"
                />
              </label>
              <button type="submit" className="m-0.5 flex shrink-0 items-center gap-3 rounded-full bg-[#ab440d] px-5 text-sm font-bold text-white shadow-sm sm:px-7">
                Subscribe
                <ChevronRight size={20} />
              </button>
            </form>
          </div>
        </PageContainer>
      </section>

      <section className="border-b border-[#eee6dd] bg-white text-[#241a16]" aria-label="Shopping benefits">
        <PageContainer>
          <div className="grid grid-cols-2 divide-x divide-[#ddd5ce] py-6 sm:grid-cols-4">
            {[
              { Icon: Truck, title: "Free Delivery", detail: "On orders above ₹50,000" },
              { Icon: ShieldCheck, title: "5 Years Warranty", detail: "On selected furniture" },
              { Icon: RefreshCw, title: "Easy Returns", detail: "Hassle-free & quick" },
              { Icon: Headphones, title: "24/7 Support", detail: "Always here to help" },
            ].map(({ Icon, title, detail }, index) => (
              <div key={title} className={`flex items-center justify-center gap-4 px-3 py-3 ${index % 2 === 0 ? "" : "border-l-0"}`}>
                <Icon size={43} strokeWidth={1.9} className="shrink-0 text-[#ab440d]" />
                <div>
                  <p className="text-base font-black leading-tight">{title}</p>
                  <p className="mt-1 text-sm text-[#594f49]">{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </PageContainer>
      </section>

      <div className="relative bg-[linear-gradient(135deg,#502311_0%,#ab440d_100%)]">
        <PageContainer>
          <div className="grid grid-cols-1 gap-x-8 gap-y-9 py-10 sm:grid-cols-2 lg:grid-cols-12 lg:py-12">
            <div className="sm:col-span-2 lg:col-span-3">
              <Link to="/" className="mb-5 inline-flex items-center">
                <div className="grid h-14 w-14 place-items-center rounded-xl bg-[#ab440d] text-white">
                  <Armchair size={38} strokeWidth={1.8} />
                </div>
                <div className="ml-3 leading-none">
                  <span className="block text-[29px] font-black">Shiva</span>
                  <span className="block text-[22px] font-bold">Furniture&apos;s</span>
                </div>
              </Link>
              <p className="max-w-[300px] text-[15px] leading-7 text-white/85">
                At Shiva Furniture&apos;s, find thoughtfully selected pieces for living, dining, and bedroom spaces.
                Our collection balances everyday comfort, practical function, and timeless design.
              </p>
              <div className="mt-5 flex items-center gap-2">
                {instagramUrl && (
                  <a href={instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram" className="grid h-11 w-11 place-items-center rounded-lg bg-gradient-to-br from-[#833AB4] via-[#FD1D1D] to-[#ab440d]">
                    <FaInstagram size={22} />
                  </a>
                )}
                {youtubeUrl && (
                  <a href={youtubeUrl} target="_blank" rel="noreferrer" aria-label="YouTube" className="grid h-11 w-11 place-items-center rounded-lg bg-[#ff1111]">
                    <FaYoutube size={22} />
                  </a>
                )}
                <a href={`https://wa.me/${storeWhatsAppNumber}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="grid h-11 w-11 place-items-center rounded-lg bg-[#25D366]">
                  <FaWhatsapp size={22} />
                </a>
                {facebookUrl && (
                  <a href={facebookUrl} target="_blank" rel="noreferrer" aria-label="Facebook" className="grid h-11 w-11 place-items-center rounded-lg bg-[#1877F2]">
                    <FaFacebook size={22} />
                  </a>
                )}
                {pinterestUrl && (
                  <a href={pinterestUrl} target="_blank" rel="noreferrer" aria-label="Pinterest" className="grid h-11 w-11 place-items-center rounded-lg bg-[#E60023]">
                    <FaPinterestP size={22} />
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-2">
              <h2 className="mb-6 text-xl font-black">Quick Links</h2>
              <ul className="space-y-4 text-[15px]">
                {quickLinks.map(({ label, to, icon: Icon }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className="group flex items-center gap-3 text-white/90 transition-transform duration-200 hover:translate-x-1 hover:text-white"
                    >
                      <Icon size={21} className="text-[#ffb477]" />
                      <span>{label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h2 className="mb-6 text-xl font-black">Categories</h2>
              <ul className="space-y-4 text-[15px]">
                {categories.slice(0, 6).map((category, index) => {
                  const name = category.name || category.category_name || category.categoryName;
                  if (!name) return null;
                  const CategoryIcon = [Armchair, BedDouble, Leaf, Baby, CookingPot, BriefcaseBusiness][index % 6];
                  return (
                    <li key={category.catId || category.id || name}>
                      <Link
                        to={`/shop?category=${encodeURIComponent(name)}`}
                        onClick={() => window.scrollTo({ top: 0, behavior: "instant" })}
                        className="flex items-center gap-3 text-white/90 transition-transform duration-200 hover:translate-x-1 hover:text-white"
                      >
                        <CategoryIcon size={21} className="shrink-0 text-[#ffb477]" />
                        <span>{name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h2 className="mb-6 text-xl font-black">Get in Touch</h2>
              <div className="space-y-4 text-[15px] text-white/90">
                <a href={storePhoneHref} className="flex items-center gap-3">
                  <Phone size={20} className="shrink-0 text-[#ffb477]" />
                  {storePhone}
                </a>
                <a href={`mailto:${storeEmail}`} className="flex items-center gap-3">
                  <Mail size={20} className="shrink-0 text-[#ffb477]" />
                  {storeEmail}
                </a>
                <a
                  href={storeDirectionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-start gap-3"
                >
                  <MapPin size={20} className="shrink-0 text-[#ffb477]" />
                  <span>{storeAddress}</span>
                </a>
              </div>
              <a
                href={storeDirectionsUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-7 inline-flex h-12 items-center gap-3 rounded-full border-2 border-[#ab440d] px-6 text-sm font-black text-white"
              >
                <Navigation size={19} fill="#ffb477" className="text-[#ffb477]" />
                Get Directions
                <ChevronRight size={19} />
              </a>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <h2 className="mb-6 text-xl font-black">Our Location</h2>
              <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#f4f1e9]">
                <iframe
                  src={storeMapEmbedUrl}
                  title="Shiva Furniture's store location"
                  className="h-[150px] w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
              <div className="mt-4 flex items-start gap-3">
                <Store size={29} className="shrink-0 text-[#ffb477]" />
                <div>
                  <p className="text-base font-black">Visit Our Store</p>
                  <p className="mt-1 text-sm text-white/80">Mon - Sat: 10:00 AM - 8:00 PM</p>
                </div>
              </div>
            </div>
          </div>
        </PageContainer>

        <div className="border-t border-white/10">
          <PageContainer>
            <div className="relative flex min-h-[78px] flex-col items-center justify-center gap-3 py-4 text-sm lg:flex-row lg:justify-between">
              <p className="text-white/85">© {new Date().getFullYear()} Shiva Furniture&apos;s. All Rights Reserved.</p>
              <div className="flex items-center gap-2">
                {[
                  ["VISA", "text-[#1a1f71]"],
                  ["MC", "text-[#e10b18]"],
                  ["RuPay", "text-[#1468b3]"],
                  ["UPI", "text-[#1a1a1a]"],
                ].map(([label, color]) => (
                  <span key={label} className={`grid h-9 min-w-[58px] place-items-center rounded-md border border-[#e5e0da] bg-white px-2 text-sm font-black italic ${color}`}>
                    {label}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-4 text-white/80">
                <Link to="/privacy-policy" className="hidden hover:text-white sm:inline">Terms &amp; Conditions</Link>
                <span className="hidden text-white/30 sm:inline">|</span>
                <Link to="/privacy-policy" className="hover:text-white">Shipping Policy</Link>
                <span className="text-white/30">|</span>
                <Link to="/privacy-policy" className="hover:text-white">Refund Policy</Link>
              </div>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                aria-label="Back to top"
                className="absolute right-0 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-[#ab440d] text-white shadow-lg lg:-right-14"
              >
                <ChevronUp size={26} />
              </button>
            </div>
          </PageContainer>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
