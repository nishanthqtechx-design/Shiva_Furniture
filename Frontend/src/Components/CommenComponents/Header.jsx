import React, { useEffect, useState } from "react";
import {
  Phone,
  Truck,
  Tag,
  ShoppingBag,
  ShieldCheck,
  RefreshCw,
  Headset,
} from "lucide-react";
import PageContainer from "./PageContainer";
import api from "../../api";
import { storeEmail, storePhone, storePhoneHref } from "../../utils/storeContact";
import "./Header.css";

const fallbackOffers = [
  { id: "home", icon: Tag, text: "Make your home feel like yours with Shiva Furniture's" },
  { id: "rooms", icon: Truck, text: "Furniture for every room and every routine" },
  { id: "explore", icon: ShoppingBag, text: "Explore home and office furniture" },
];

const Header = () => {
  const [headerOffers, setHeaderOffers] = useState([]);
  const [activeOfferIndex, setActiveOfferIndex] = useState(0);
  const offerCount = headerOffers.length || fallbackOffers.length;

  useEffect(() => {
    let active = true;
    api.get("/offers")
      .then(({ data }) => {
        if (active) setHeaderOffers(Array.isArray(data.offers) ? data.offers : []);
      })
      .catch((error) => {
        console.error("Could not load website header offers:", error);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setActiveOfferIndex(0);
    if (offerCount < 2) return undefined;

    const interval = setInterval(() => {
      setActiveOfferIndex((currentIndex) => (currentIndex + 1) % offerCount);
    }, 3500);

    return () => clearInterval(interval);
  }, [offerCount]);

  const activeOffer = headerOffers.length
    ? {
        id: headerOffers[activeOfferIndex % headerOffers.length]?.id,
        icon: Tag,
        text: `${headerOffers[activeOfferIndex % headerOffers.length]?.title} — ${Number(headerOffers[activeOfferIndex % headerOffers.length]?.offer_percentage)}% OFF`,
      }
    : fallbackOffers[activeOfferIndex % fallbackOffers.length];

  return (
    <div className="storefront-utility-header hidden xl:block">
      <PageContainer>
        <div className="storefront-utility-inner">
          <div className="storefront-benefit">
            <Truck className="storefront-benefit-icon" size={22} />
            <span><strong>Free Delivery</strong> on Orders Above <b>₹5,000</b></span>
          </div>
          <div className="storefront-benefit">
            <ShieldCheck className="storefront-benefit-icon" size={22} />
            <strong>1 Year Warranty</strong>
          </div>
          <div className="storefront-benefit">
            <RefreshCw className="storefront-benefit-icon" size={21} />
            <strong>Easy Returns (7 Days)</strong>
          </div>
          <div className="storefront-benefit storefront-benefit-offer" aria-live="polite">
            <span className="storefront-benefit-icon"><activeOffer.icon size={21} /></span>
            <span key={activeOffer.id} className="storefront-utility-promo-text">{activeOffer.text}</span>
          </div>
          <a href={`mailto:${storeEmail}`} className="storefront-benefit">
            <Headset className="storefront-benefit-icon" size={22} />
            <strong>Customer Support</strong>
          </a>
          <a href={storePhoneHref} className="storefront-benefit storefront-benefit-phone">
            <Phone className="storefront-benefit-icon" size={22} />
            <strong>{storePhone}</strong>
          </a>
        </div>
      </PageContainer>
    </div>
  );
};

export default Header;