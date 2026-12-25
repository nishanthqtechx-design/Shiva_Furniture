import HomeProductRail from "./HomeProductRail";
import { sortByRating } from "./homeProductSorters";

export default function TopRatedProducts() {
  return (
    <HomeProductRail
      id="top-rated-products"
      eyebrow="Customer favourites"
      title="Top Rated"
      accentTitle="Products"
      description="Explore our highest-rated furniture picks, loved by our customers."
      emptyMessage="New customer favourites will appear here soon."
      sortProducts={sortByRating}
      layout="split"
      autoSwipe
    />
  );
}
