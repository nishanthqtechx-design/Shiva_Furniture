import { ArrowRight, BadgeCheck, ChevronRight, Gem, House, Layers, Palette, Pencil, Ruler } from "lucide-react";
import { Link } from "react-router-dom";
import PageContainer from "../CommenComponents/PageContainer";
import "./CustomFurnitureBanner.css";

const customizationOptions = [
  { label: "Choose Size", Icon: Ruler },
  { label: "Select Material", Icon: Layers },
  { label: "Pick a Color", Icon: Palette },
];

const benefits = [
  { label: "Custom Design", Icon: Gem },
  { label: "Premium Quality", Icon: BadgeCheck },
  { label: "Perfect Fit", Icon: House },
];

export default function CustomFurnitureBanner() {
  return (
    <section aria-labelledby="custom-furniture-title" className="custom-furniture-section">
      <PageContainer>
        <div className="custom-furniture-card">
          <div className="custom-furniture-visual">
            <img
              src="/images/custom_furniture.png"
              alt="Warm living room with contemporary furniture"
              loading="lazy"
            />
            <span aria-hidden="true" />
          </div>

          <div className="custom-furniture-copy">
            <p className="custom-furniture-eyebrow">
              <span aria-hidden="true" />
              Your Idea, Our Craft
              <span aria-hidden="true" />
            </p>
            <h2 id="custom-furniture-title">
              Custom <span>Furniture</span>
            </h2>
            <p className="custom-furniture-description">
              Design. Personalize. Make it yours.
            </p>
            <Link to="/contactus" className="custom-furniture-cta">
              <Pencil size={20} aria-hidden="true" />
              Explore Customization
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>

          <div className="custom-furniture-details">
            <div className="custom-furniture-options">
              <h3>Personalize Your Furniture</h3>
              <ul>
                {customizationOptions.map(({ label, Icon }) => (
                  <li key={label}>
                    <Icon size={20} aria-hidden="true" />
                    <span>{label}</span>
                    <ChevronRight size={17} aria-hidden="true" />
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
