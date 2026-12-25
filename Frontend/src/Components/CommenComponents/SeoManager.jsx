import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const PAGE_METADATA = {
  "/": {
    title: "Premium Furniture in Tamil Nadu | Shiva Furnitures",
    description: "Shop premium sofas, beds, dining tables and home furniture at Shiva Furnitures, with product delivery available across Tamil Nadu.",
  },
  "/shop": {
    title: "Shop Furniture Online in Tamil Nadu | Shiva Furnitures",
    description: "Explore sofas, beds, dining furniture, chairs and more. Find quality furniture at Shiva Furnitures with delivery across Tamil Nadu.",
  },
  "/combo": {
    title: "Furniture Combo Offers in Tamil Nadu | Shiva Furnitures",
    description: "Browse furniture combo offers from Shiva Furnitures and find coordinated pieces for your home, with delivery across Tamil Nadu.",
  },
  "/about": {
    title: "About Shiva Furnitures | Furniture in Tamil Nadu",
    description: "Learn about Shiva Furnitures and our collection of furniture for homes across Tamil Nadu.",
  },
  "/contactus": {
    title: "Contact Shiva Furnitures | Furniture Enquiries",
    description: "Contact Shiva Furnitures for product, order and furniture delivery enquiries across Tamil Nadu.",
  },
  "/privacy-policy": {
    title: "Privacy Policy | Shiva Furnitures",
    description: "Read the Shiva Furnitures privacy policy and learn how we handle customer information.",
  },
  "/login": {
    title: "Sign In | Shiva Furnitures",
    description: "Sign in to your Shiva Furnitures account.",
    noindex: true,
  },
  "/register": {
    title: "Create an Account | Shiva Furnitures",
    description: "Create a Shiva Furnitures account to shop and manage your orders.",
    noindex: true,
  },
};

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

export default function SeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (/^\/products\/[^/]+\/?$/.test(pathname)) return;

    const metadata = PAGE_METADATA[pathname] || (
      /^\/combo\/[^/]+\/?$/.test(pathname)
        ? {
            title: "Furniture Combo Details | Shiva Furnitures",
            description: "View furniture combo details and offers from Shiva Furnitures.",
          }
        : /^\/admin(?:\/|$)|^\/account(?:\/|$)|^\/checkout(?:\/|$)|^\/ordersmain(?:\/|$)/.test(pathname)
          ? {
              title: "Shiva Furnitures",
              description: "Shiva Furnitures customer and store management.",
              noindex: true,
            }
          : PAGE_METADATA["/"]
    );
    const canonical = new URL(pathname === "/" ? "/" : pathname.replace(/\/+$/, ""), window.location.origin);
    const canonicalLink = document.head.querySelector('link[rel="canonical"]');
    const createdCanonical = !canonicalLink;
    const link = canonicalLink || document.createElement("link");
    link.setAttribute("rel", "canonical");
    link.setAttribute("href", canonical.href);
    if (createdCanonical) document.head.appendChild(link);

    document.title = metadata.title;
    setMeta("name", "description", metadata.description);
    setMeta("name", "robots", metadata.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large");
    setMeta("property", "og:title", metadata.title);
    setMeta("property", "og:description", metadata.description);
    setMeta("property", "og:url", canonical.href);
    setMeta("property", "og:type", "website");
    setMeta("name", "twitter:title", metadata.title);
    setMeta("name", "twitter:description", metadata.description);
  }, [pathname]);

  return null;
}
