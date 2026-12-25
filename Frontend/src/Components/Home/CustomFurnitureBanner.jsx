import { Armchair, ArrowRight, BadgeCheck, ChevronRight, House, PackageCheck, Phone, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import PageContainer from "../CommenComponents/PageContainer";
import "./CustomFurnitureBanner.css";

const furnitureLinks = [
  { label: "Browse Furniture", Icon: Armchair, to: "/shop" },
  { label: "Shop by Room", Icon: House, to: "/shop?room=living-room" },
  { label: "Contact Us", Icon: Phone, to: "/contactus" },
];

const benefits = [
  { label: "Quality Craftsmanship", Icon: BadgeCheck },
  { label: "Comfort & Style", Icon: Armchair },
  { label: "Reliable Delivery", Icon: PackageCheck },
];

export default function CustomFurnitureBanner() {
  return (
    <section aria-labelledby="custom-furniture-title" className="custom-furniture-section">
      <PageContainer>
        <div className="custom-furniture-card">
          <div className="custom-furniture-visual">
            <img
              src="/images/custom_furniture.webp"
              alt="Warm living room with contemporary furniture"
              loading="lazy"
            />
            <span aria-hidden="true" />
          </div>

          <div className="custom-furniture-copy">
            <p className="custom-furniture-eyebrow">
              <span aria-hidden="true" />
              Comfort, Style & Quality
              <span aria-hidden="true" />
            </p>
            <h2 id="custom-furniture-title">
              Furniture for <span>Every Home</span>
            </h2>
            <p className="custom-furniture-description">
              Thoughtfully selected furniture for every room.
            </p>
            <Link to="/contactus" className="custom-furniture-cta">
              <ShoppingBag size={20} aria-hidden="true" />
              Explore Furniture
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>

          <div className="custom-furniture-details">
            <div className="custom-furniture-options">
              <h3>Explore Our Furniture</h3>
              <ul>
                {furnitureLinks.map(({ label, Icon, to }) => (
                  <li key={label}>
                    <Link to={to}>
                      <Icon size={20} aria-hidden="true" />
                      <span>{label}</span>
                      <ChevronRight size={17} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <ul className="custom-furniture-benefits" aria-label="Custom furniture benefits">
              {benefits.map(({ label, Icon }) => (
                <li key={label}>
                  <Icon size={22} aria-hidden="true" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
