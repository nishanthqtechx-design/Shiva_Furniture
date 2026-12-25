import {
  Armchair,
  ArrowRight,
  Baby,
  BedDouble,
  CookingPot,
  Leaf,
  Monitor,
  Sofa,
  Utensils,
} from "lucide-react";
import { Link } from "react-router-dom";
import PageContainer from "../CommenComponents/PageContainer";
import "./ShopByRoom.css";

const ALL_ROOMS = [
  { name: "Living Room", slug: "living-room", image: "images/rooms/living_room.webp", imagePosition: "object-[82%_center]", icon: Sofa },
  { name: "Bedroom", slug: "bedroom", image: "images/rooms/bed_room.webp", imagePosition: "object-[88%_center]", icon: BedDouble },
  { name: "Dining Room", slug: "dining-room", image: "images/rooms/dining_room.webp", imagePosition: "object-[60%_center]", icon: Utensils },
  { name: "Kitchen", slug: "kitchen", image: "images/rooms/kitchen.webp", imagePosition: "object-[65%_center]", icon: CookingPot },
  { name: "Home Office", slug: "home-office", image: "images/rooms/home_office.webp", imagePosition: "object-[96%_center]", icon: Monitor },
  { name: "Kids Room", slug: "kids-room", image: "images/rooms/kids_room.webp", imagePosition: "object-[76%_center]", icon: Baby },
  { name: "Outdoor", slug: "outdoor", image: "images/rooms/outdoor.webp", imagePosition: "object-[98%_center]", icon: Leaf },
];

export default function ShopByRoom() {
  return (
    <section aria-labelledby="shop-by-room-title" className="shop-by-room-section">
      <PageContainer className="shop-by-room-container">
        <div className="shop-by-room-panel">
          <div className="shop-by-room-intro">
            <p className="shop-by-room-eyebrow">
              Find by space
              <span aria-hidden="true" />
            </p>
            <h2 id="shop-by-room-title" className="shop-by-room-title">
              Shop by <span>Room</span>
            </h2>
            <p className="shop-by-room-description">
              Browse furniture designed for every room in your home.
            </p>
            <Link
              to="/shop"
              className="shop-by-room-all-link"
            >
              Explore All Rooms
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="shop-by-room-grid">
            {ALL_ROOMS.map((room) => {
              const RoomIcon = room.icon || Armchair;
              return (
                <Link
                  key={room.slug}
                  to={`/shop?room=${encodeURIComponent(room.slug)}`}
                  aria-label={`Shop ${room.name}`}
                  className="shop-by-room-card group"
                >
                  <span className="shop-by-room-image-wrap">
                    <img
                      src={room.image}
                      alt=""
                      loading="lazy"
                      className={`shop-by-room-image ${room.imagePosition}`}
                    />
                  </span>
                  <span className="shop-by-room-icon" aria-hidden="true">
                    <RoomIcon size={25} strokeWidth={2} />
                  </span>
                  <span className="shop-by-room-name">{room.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
