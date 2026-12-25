import { useContext, useEffect, useMemo, useState } from "react";
import {
  Armchair,
  Camera,
  CheckCircle2,
  ChevronRight,
  Heart,
  Home,
  LoaderCircle,
  Minus,
  Layers,
  MapPin,
  Palette,
  Ruler,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
  Zap,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../api";
import { AuthContext } from "../../PrivateRouter/AuthContext";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import { resolveMediaUrl } from "../../utils/media";
import { openBuyNowCheckout } from "../../utils/buyNow";
import {
  getProductVariantMrp,
  getProductVariantPrice,
  getVariantIdentity,
  getVariantOptionLabel,
} from "../../utils/productVariants";
import { getDefaultProductVariantSelection, getProductStock } from "../../utils/stock";
import PageContainer from "../CommenComponents/PageContainer";
import ProductCard from "./ProductCard";
import "./ProductsDetails.css";

const TABS = [
  { id: "details", label: "Product Details" },
  { id: "reviews", label: "Reviews" },
  { id: "dimensions", label: "Dimensions" },
  { id: "care", label: "Care & maintenance" },
  { id: "warranty", label: "Warranty" },
];

function parseImages(value) {
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter(Boolean) : [value];
    } catch {
      return [value];
    }
  }
  return Array.isArray(value) ? value.filter(Boolean) : [];
}

function parseRecords(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function getReviewDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { wishlist, addToCart, toggleWishlist } = useContext(StoreContext);
  const [product, setProduct] = useState(null);
  const [productLoading, setProductLoading] = useState(true);
  const [productError, setProductError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [activeImage, setActiveImage] = useState(0);
  const [zoomPosition, setZoomPosition] = useState(null);
  const [activeVariant, setActiveVariant] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState("details");
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(true);
  const [relatedError, setRelatedError] = useState("");
  const [comboComponents, setComboComponents] = useState([]);
  const [comboComponentsLoading, setComboComponentsLoading] = useState(false);
  const [comboComponentsError, setComboComponentsError] = useState("");
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");
  const [myReview, setMyReview] = useState(null);
  const [myReviewError, setMyReviewError] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewImage, setReviewImage] = useState(null);
  const [uploadingReviewImage, setUploadingReviewImage] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setProduct(null);
    setProductLoading(true);
    setProductError("");

    api.get(`/products/public/${id}`)
      .then(({ data }) => {
        if (active) {
          const defaultSelection = getDefaultProductVariantSelection(data);
          setProduct(data);
          setActiveVariant(defaultSelection.variantIndex);
          setSelectedSize(defaultSelection.size);
        }
      })
      .catch((error) => {
        console.error("Product details request failed:", error);
        if (active) {
          setProductError(error.response?.data?.message || error.message || "Could not load this product.");
        }
      })
      .finally(() => {
        if (active) setProductLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  useEffect(() => {
    if (!product) return undefined;

    const seoVariant = Array.isArray(product.variants) ? product.variants[activeVariant] : null;
    const seoVariantSizes = Array.isArray(seoVariant?.selectedSizes)
      ? seoVariant.selectedSizes
      : seoVariant?.size
        ? [seoVariant.size]
        : [];
    const seoStock = getProductStock(product, seoVariant, selectedSize || seoVariantSizes[0] || "");
    const previousTitle = document.title;
    const keywords = Array.isArray(product.search_tags)
      ? product.search_tags.join(", ")
      : String(product.search_tags || "");
    const description = String(product.meta_description || product.description || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 160);
    const metaUpdates = [
      ["name", "description", description],
      ["name", "keywords", keywords],
      ["property", "og:title", product.meta_title || product.name],
      ["property", "og:description", description],
      ["property", "og:type", "product"],
      ["property", "og:locale", "en_IN"],
      ["name", "robots", "index, follow, max-image-preview:large"],
      ["name", "twitter:card", "summary_large_image"],
      ["name", "twitter:title", product.meta_title || product.name],
      ["name", "twitter:description", description],
    ].filter(([, , content]) => content);
    const previousMeta = metaUpdates.map(([attribute, name, content]) => {
      let element = document.head.querySelector(`meta[${attribute}="${name}"]`);
      const created = !element;
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, name);
        document.head.appendChild(element);
      }
      const previousContent = element.getAttribute("content");
      element.setAttribute("content", content);
      return { element, created, previousContent };
    });
    let canonicalLink = null;
    let canonicalCreated = false;
    let previousCanonicalHref = null;
    {
      canonicalLink = document.head.querySelector('link[rel="canonical"]');
      canonicalCreated = !canonicalLink;
      if (!canonicalLink) {
        canonicalLink = document.createElement("link");
        canonicalLink.setAttribute("rel", "canonical");
        document.head.appendChild(canonicalLink);
      }
      previousCanonicalHref = canonicalLink.getAttribute("href");
      canonicalLink.setAttribute(
        "href",
        new URL(`/products/${encodeURIComponent(product.url_slug || product.id)}`, window.location.origin).href,
      );
    }

    const canonicalUrl = new URL(
      `/products/${encodeURIComponent(product.url_slug || product.id || product.product_id)}`,
      window.location.origin,
    ).href;
    const images = parseImages(product.images);
    const primaryImage = images.length ? resolveMediaUrl(images[0]) : resolveMediaUrl(product.image);
    const seoMeta = [
      ["property", "og:url", canonicalUrl],
      ["property", "og:image", primaryImage],
      ["name", "twitter:image", primaryImage],
    ].filter(([, , content]) => content);
    const previousSeoMeta = seoMeta.map(([attribute, name, content]) => {
      let element = document.head.querySelector(`meta[${attribute}="${name}"]`);
      const created = !element;
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, name);
        document.head.appendChild(element);
      }
      const previousContent = element.getAttribute("content");
      element.setAttribute("content", content);
      return { element, created, previousContent };
    });

    const price = getProductVariantPrice(product, seoVariant);
    const productJsonLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: description || `${product.name} from Shiva Furnitures`,
      image: primaryImage ? [primaryImage] : undefined,
      sku: product.product_code || undefined,
      brand: { "@type": "Brand", name: product.brand || "Shiva Furnitures" },
      category: product.category,
      offers: {
        "@type": "Offer",
        url: canonicalUrl || window.location.href,
        priceCurrency: "INR",
        price,
        availability: seoStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
        areaServed: { "@type": "State", name: "Tamil Nadu" },
      },
    };
    const breadcrumbJsonLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${window.location.origin}/` },
        { "@type": "ListItem", position: 2, name: "Shop", item: `${window.location.origin}/shop` },
        { "@type": "ListItem", position: 3, name: product.name, item: canonicalUrl || window.location.href },
      ],
    };
    const createJsonLd = (data) => {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.text = JSON.stringify(data).replace(/</g, "\\u003c");
      document.head.appendChild(script);
      return script;
    };
    const productJsonLdScript = createJsonLd(productJsonLd);
    const breadcrumbJsonLdScript = createJsonLd(breadcrumbJsonLd);

    document.title = product.meta_title || product.name;
    return () => {
      document.title = previousTitle;
      productJsonLdScript.remove();
      breadcrumbJsonLdScript.remove();
      previousSeoMeta.forEach(({ element, created, previousContent }) => {
        if (created) element.remove();
        else if (previousContent === null) element.removeAttribute("content");
        else element.setAttribute("content", previousContent);
      });
      if (canonicalLink) {
        if (canonicalCreated) canonicalLink.remove();
        else if (previousCanonicalHref === null) canonicalLink.removeAttribute("href");
        else canonicalLink.setAttribute("href", previousCanonicalHref);
      }
      previousMeta.forEach(({ element, created, previousContent }) => {
        if (created) element.remove();
        else if (previousContent === null) element.removeAttribute("content");
        else element.setAttribute("content", previousContent);
      });
    };
  }, [product, activeVariant, selectedSize]);

  useEffect(() => {
    setActiveImage(0);
    setZoomPosition(null);
    setActiveVariant(0);
    setSelectedSize("");
    setQuantity(1);
  }, [id]);

  useEffect(() => {
    if (!product) return;
    let active = true;

    setRelatedLoading(true);
    setRelatedError("");
    api.get("/products", { params: { page: 1, limit: 100, status: "Active" } })
      .then(({ data }) => {
        if (!Array.isArray(data?.products)) {
          throw new Error("The products response did not contain a product list.");
        }
        const related = data.products.filter((item) =>
          String(item.id ?? item.product_id) !== String(product.id) &&
          String(item.category || "").trim().toLowerCase() === String(product.category || "").trim().toLowerCase(),
        );
        if (active) setRelatedProducts(related.slice(0, 4));
      })
      .catch((error) => {
        console.error("Related products request failed:", error);
        if (active) setRelatedError(error.response?.data?.message || error.message || "Could not load related products.");
      })
      .finally(() => {
        if (active) setRelatedLoading(false);
      });

    return () => {
      active = false;
    };
  }, [product]);

  useEffect(() => {
    if (!product || product.product_type !== "Combo Product") {
      setComboComponents([]);
      return undefined;
    }

    const comboItems = parseRecords(product.combo_items);
    if (!comboItems.length) {
      setComboComponents([]);
      setComboComponentsError("");
      return undefined;
    }

    let active = true;
    setComboComponentsLoading(true);
    setComboComponentsError("");
    Promise.all(comboItems.map(async (item) => {
      const { data } = await api.get(`/products/public/${item.product_id}`);
      return { item, product: data };
    }))
      .then((components) => {
        if (active) setComboComponents(components);
      })
      .catch((error) => {
        console.error("Combo components request failed:", error);
        if (active) {
          setComboComponentsError(error.response?.data?.message || error.message || "Could not load included products.");
        }
      })
      .finally(() => {
        if (active) setComboComponentsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [product]);

  useEffect(() => {
    if (!product || ![product.url_slug, product.id, product.product_id]
      .some((value) => value != null && String(value) === id)) {
      return undefined;
    }

    const productReviewId = [product.id, product.product_id]
      .map(Number)
      .find((value) => Number.isSafeInteger(value) && value > 0);
    if (!productReviewId) {
      setReviews([]);
      setReviewsLoading(false);
      setReviewsError("Reviews are unavailable for this product.");
      setMyReview(null);
      setMyReviewError(user?.id ? "Your review status is unavailable for this product." : "");
      return undefined;
    }

    let active = true;
    setReviews([]);
    setReviewsLoading(true);
    setReviewsError("");
    api.get(`/reviews/product/${productReviewId}`)
      .then(({ data }) => {
        if (!Array.isArray(data?.reviews)) {
          throw new Error("The server returned an invalid review list.");
        }
        if (active) setReviews(data.reviews);
      })
      .catch((error) => {
        console.error("Product reviews request failed:", error);
        if (active) {
          setReviewsError(error.response?.data?.message || error.message || "Could not load product reviews.");
        }
      })
      .finally(() => {
        if (active) setReviewsLoading(false);
      });

    if (user?.id) {
      setMyReview(null);
      setMyReviewError("");
      api.get(`/reviews/product/${productReviewId}/mine`)
        .then(({ data }) => {
          if (active) setMyReview(data?.review || null);
        })
        .catch((error) => {
          console.error("Customer review status request failed:", error);
          if (active) {
            setMyReviewError(error.response?.data?.message || error.message || "Could not check your review status.");
          }
        });
    } else {
      setMyReview(null);
      setMyReviewError("");
    }

    return () => {
      active = false;
    };
  }, [id, product, user?.id]);

  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const variant = variants[activeVariant] || null;
  const variantSizes = Array.isArray(variant?.selectedSizes)
    ? variant.selectedSizes
    : variant?.size
      ? [variant.size]
      : [];
  const effectiveSize = selectedSize || variantSizes[0] || "";
  const availableStock = product ? getProductStock(product, variant, effectiveSize) : 0;
  const price = getProductVariantPrice(product, variant);
  const mrp = getProductVariantMrp(product, variant);
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const averageReviewRating = reviews.length
    ? reviews.reduce((total, review) => total + Number(review.rating || 0), 0) / reviews.length
    : 0;
  const colorName = getVariantIdentity(variant);
  const variantOptionLabel = variants.some((item) => item?.material)
    ? "Material / finish"
    : "Finish";
  const productId = product?.id ?? product?.product_id;
  const isCombo = product?.product_type === "Combo Product";
  const isWishlisted = wishlist.some((item) =>
    String(item.product_id ?? item.productId ?? item.id) === String(productId),
  );
  const gallery = useMemo(() => {
    const variantImages = parseImages(variant?.images);
    if (variant?.image && !variantImages.length) variantImages.push(variant.image);
    if (variantImages.length) return variantImages;
    const productImages = parseImages(product?.images);
    if (productImages.length) return productImages;
    return product?.image ? [product.image] : [];
  }, [product, variant]);

  const specifications = [
    { label: "Brand", value: product?.brand },
    { label: "Model", value: product?.model_number },
    { label: "Material", value: product?.material_type || product?.material },
    { label: "Wood type", value: product?.wood_type },
    { label: "Colour", value: product?.colour },
    { label: "Finish", value: product?.finish_type },
    {
      label: "Dimensions (H × W × D)",
      value: [product?.height, product?.width, product?.depth].filter(Boolean).join(" × "),
    },
    { label: "Weight", value: product?.weight ? `${product.weight} kg` : "" },
    { label: "Seating capacity", value: product?.seating_capacity },
    { label: "Warranty", value: product?.warranty_period },
    { label: "Origin", value: product?.country_of_origin },
  ].filter((item) => item.value);
  const dimensionSpecifications = specifications.filter((item) =>
    ["Dimensions (H × W × D)", "Weight", "Seating capacity"].includes(item.label),
  );

  const changeVariant = (index) => {
    setActiveVariant(index);
    setActiveImage(0);
    setSelectedSize("");
    setQuantity(1);
  };

  const handleBuyNow = () => {
    if (!user?.user_id) {
      toast.error("Please login to continue with your purchase");
      navigate("/login");
      return;
    }
    openBuyNowCheckout(navigate, {
      product_id: product.id ?? product.product_id,
      quantity,
      variant_color: colorName,
      variant_size: effectiveSize,
      name: product.name,
      image: resolveMediaUrl(gallery[activeImage] || gallery[0] || product.image || ""),
      price,
      item_type: "product",
      combo_items: [],
    }, user);
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    if (!user?.user_id) {
      toast.error("Please login to write a review");
      navigate("/login");
      return;
    }
    if (!comment.trim()) {
      toast.error("Please enter your review");
      return;
    }

    setSubmittingReview(true);
    try {
      const { data } = await api.post("/reviews/customer", {
        product_id: Number(productId),
        rating,
        comment: comment.trim(),
        review_image: reviewImage,
      });
      setMyReview(data.review);
      setComment("");
      setReviewImage(null);
      toast.success("Your review was submitted for approval");
    } catch (error) {
      console.error("Customer review submission failed:", error);
      toast.error(error.response?.data?.message || "Could not submit your review");
      if (error.response?.status === 409) {
        api.get(`/reviews/product/${id}/mine`)
          .then(({ data }) => setMyReview(data?.review || null))
          .catch((statusError) => {
            console.error("Customer review status request failed:", statusError);
            setMyReviewError(statusError.response?.data?.message || statusError.message || "Could not check your review status.");
          });
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleReviewImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file to upload");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Review image is too large. Maximum size is 5 MB.");
      return;
    }

    setUploadingReviewImage(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await api.post("/reviews/upload", formData);
      setReviewImage(data.url);
      toast.success("Review image uploaded");
    } catch (error) {
      console.error("Product review image upload failed:", error);
      toast.error(error.response?.data?.message || "Review image upload failed");
    } finally {
      setUploadingReviewImage(false);
    }
  };

  return (
    <>
      {product && (
        <section className="product-page-hero">
          <img
            src="/images/pageheader.webp"
            alt=""
            aria-hidden="true"
            className="product-page-hero-image"
          />
          <div aria-hidden="true" className="product-page-hero-overlay" />
          <div className="product-page-hero-inner">
            <nav aria-label="Breadcrumb" className="product-breadcrumb">
              <Link to="/" aria-label="Home">
                <Home size={15} aria-hidden="true" />
                <span>Home</span>
              </Link>
              <ChevronRight size={14} aria-hidden="true" />
              {isCombo ? (
                <Link to="/combo">Combos</Link>
              ) : product.category ? (
                <Link to={`/shop?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>
              ) : (
                <Link to="/shop">Shop</Link>
              )}
              <ChevronRight size={14} aria-hidden="true" />
              <span className="product-breadcrumb-current">{product.name}</span>
            </nav>
            <h1 className="product-page-hero-title">{product.name}</h1>
          </div>
        </section>
      )}
      <main className="product-details-page min-h-[60vh] py-6 sm:py-8">
        <PageContainer>
          {productLoading ? (
            <div className="product-loading grid gap-8 lg:grid-cols-2">
              <div className="aspect-[4/3] animate-pulse rounded-3xl bg-[#f1e9df]" />
              <div className="space-y-5">
                <div className="h-5 w-32 animate-pulse rounded bg-[#f1e9df]" />
                <div className="h-10 w-3/4 animate-pulse rounded bg-[#f1e9df]" />
                <div className="h-32 animate-pulse rounded bg-[#f1e9df]" />
              </div>
            </div>
          ) : productError ? (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-12 text-center">
              <p className="font-medium text-red-800">{productError}</p>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="mt-4 rounded-lg bg-[#351d0e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ab440d]"
              >
                Try again
              </button>
            </div>
          ) : product ? (
            <>
              <section className="product-showcase">
                <div
                  className={`product-gallery relative ${zoomPosition ? "z-30" : ""}`}
                  onPointerLeave={() => setZoomPosition(null)}
                >
                  <div className="product-gallery-main relative aspect-[4/3] overflow-hidden rounded-3xl bg-[#f4ece2]">
                    {gallery.length ? (
                      <img
                        src={resolveMediaUrl(gallery[activeImage] || gallery[0])}
                        alt={product.image_alt_text || product.name}
                        loading="eager"
                        fetchPriority="high"
                        decoding="async"
                        className="product-gallery-image h-full w-full cursor-zoom-in object-contain"
                        onPointerMove={(event) => {
                          if (event.pointerType === "touch") return;
                          const bounds = event.currentTarget.getBoundingClientRect();
                          const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
                          const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
                          setZoomPosition({
                            x,
                            y,
                            lensX: Math.max(0.2, Math.min(0.8, x)),
                            lensY: Math.max(0.2, Math.min(0.8, y)),
                          });
                        }}
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#c7b5a2]">
                        <Armchair size={76} strokeWidth={1.1} />
                      </div>
                    )}
                    {zoomPosition && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute h-2/5 w-2/5 -translate-x-1/2 -translate-y-1/2 border-2 border-white/90 bg-white/25 shadow-[0_0_0_1px_rgba(53,29,14,0.35)]"
                        style={{
                          left: `${zoomPosition.lensX * 100}%`,
                          top: `${zoomPosition.lensY * 100}%`,
                        }}
                      />
                    )}
                    {discount > 0 && (
                      <span className="product-discount-badge absolute left-4 top-4 rounded-full px-3 py-1.5 text-xs font-bold text-white">
                        {discount}% OFF
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product)}
                      aria-label={isWishlisted ? "Remove from favorites" : "Add to favorites"}
                      aria-pressed={isWishlisted}
                      className={`product-gallery-favorite${isWishlisted ? " is-favorite" : ""}`}
                    >
                      <Heart size={19} fill={isWishlisted ? "currentColor" : "none"} />
                    </button>
                    {gallery.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Show previous product image"
                          onClick={() => setActiveImage((index) => (index - 1 + gallery.length) % gallery.length)}
                          className="product-gallery-arrow absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow transition hover:bg-white"
                        >
                          <span aria-hidden="true">‹</span>
                        </button>
                        <button
                          type="button"
                          aria-label="Show next product image"
                          onClick={() => setActiveImage((index) => (index + 1) % gallery.length)}
                          className="product-gallery-arrow absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow transition hover:bg-white"
                        >
                          <span aria-hidden="true">›</span>
                        </button>
                      </>
                    )}
                  </div>
                  {zoomPosition && gallery.length > 0 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-full top-0 z-40 ml-4 hidden aspect-[4/3] w-full overflow-hidden rounded-3xl border border-[#e8d8c7] bg-[#f4ece2] shadow-2xl lg:block"
                    >
                      <img
                        src={resolveMediaUrl(gallery[activeImage] || gallery[0])}
                        alt=""
                        className="h-full w-full object-contain"
                        style={{
                          transform: "scale(2)",
                          transformOrigin: `${zoomPosition.x * 100}% ${zoomPosition.y * 100}%`,
                        }}
                      />
                    </div>
                  )}
                  {gallery.length > 1 && (
                    <div className="product-gallery-thumbnails mt-3 grid grid-cols-5 gap-3">
                      {gallery.map((image, index) => (
                        <button
                          key={`${image}-${index}`}
                          type="button"
                          onClick={() => setActiveImage(index)}
                          aria-label={`Show product image ${index + 1}`}
                          aria-pressed={activeImage === index}
                          className={`product-gallery-thumb aspect-square overflow-hidden rounded-xl border-2 transition ${activeImage === index ? "is-active" : ""}`}
                        >
                          <img src={resolveMediaUrl(image)} alt="" className="h-full w-full object-contain" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="product-summary">
                  <p className="product-category-label">
                    {product.category || "Furniture"}
                    {product.subcategory ? ` · ${product.subcategory}` : ""}
                  </p>
                  <h1 className="product-title">
                    {product.name}
                  </h1>
                  <div className="product-rating-row">
                    <span className="product-rating">
                      <Star size={16} className="fill-[#ab440d] text-[#f1d2bf]" />
                      {Number(product.rating || 0).toFixed(1)}
                    </span>
                    <button type="button" onClick={() => setActiveTab("reviews")} className="product-review-link">
                      {reviews.length} {reviews.length === 1 ? "Review" : "Reviews"}
                    </button>
                    {product.product_code && (
                      <span className="product-sku">SKU: {product.product_code}</span>
                    )}
                  </div>

                  <p className="product-description">
                    {product.description || "Thoughtfully designed to bring comfort and character to your home."}
                  </p>

                  {variants.length > 0 && (
                    <div className="product-option-group">
                      <p className="product-option-heading">
                        {variantOptionLabel} <span>{colorName}</span>
                      </p>
                      <div className="product-variant-list">
                        {variants.map((item, index) => {
                          const label = getVariantOptionLabel(item) || `Option ${index + 1}`;
                          return (
                            <button
                              key={`${label}-${index}`}
                              type="button"
                              onClick={() => changeVariant(index)}
                              aria-pressed={activeVariant === index}
                              className={`product-variant-button${activeVariant === index ? " is-active" : ""}`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="product-price-row">
                    <span className="product-price">{formatPrice(price)}</span>
                    {mrp > price && (
                      <>
                        <span className="product-mrp">{formatPrice(mrp)}</span>
                        <span className="product-discount-text">{discount}% OFF</span>
                      </>
                    )}
                  </div>
                  <p className="product-tax-note">Inclusive of all taxes</p>
                  {isCombo && mrp > price && (
                    <p className="product-savings">You save {formatPrice(mrp - price)} with this combo</p>
                  )}

                  <div className="product-highlights">
                    {[
                      {
                        Icon: Armchair,
                        title: product.material_type || product.material || product.wood_type || "Material details",
                        detail: "Product material",
                      },
                      {
                        Icon: ShieldCheck,
                        title: product.warranty_period || "Warranty information",
                        detail: product.warranty_period ? "Warranty" : "Contact us for details",
                      },
                      {
                        Icon: Truck,
                        title: "Delivery available",
                        detail: "To your location",
                      },
                    ].filter(Boolean).map(({ Icon, title, detail }) => (
                      <div key={`${title}-${detail}`}>
                        <Icon size={19} />
                        <span><strong>{title}</strong><small>{detail}</small></span>
                      </div>
                    ))}
                  </div>

                  {isCombo && (
                    <div className="mt-6 rounded-2xl border border-orange-100 bg-orange-50/50 p-4">
                      <h2 className="text-sm font-bold text-[#351d0e]">Included in this combo</h2>
                      {comboComponentsLoading ? (
                        <p className="mt-3 text-xs text-[#8b735e]">Loading included products…</p>
                      ) : comboComponentsError ? (
                        <p role="alert" className="mt-3 text-xs text-red-700">{comboComponentsError}</p>
                      ) : comboComponents.length ? (
                        <ul className="mt-3 space-y-3">
                          {comboComponents.map(({ item, product: component }) => {
                            const componentVariant = parseRecords(component.variants)[Number(item.variant_index) || 0];
                            const componentPrice = getProductVariantPrice(component, componentVariant);
                            const variantLabel = [
                              item.variant_color || componentVariant?.colorName || componentVariant?.color || componentVariant?.colour,
                              item.variant_size || componentVariant?.size,
                              item.variant_material || componentVariant?.material,
                            ].filter(Boolean).join(" · ");
                            const componentImages = parseImages(component.images);
                            const componentImage = componentImages[Number(component.main_image_index) || 0] || componentImages[0] || component.image;
                            return (
                              <li key={`${component.id}-${item.variant_index}`} className="flex items-center gap-3">
                                {componentImage ? (
                                  <img src={resolveMediaUrl(componentImage)} alt="" className="h-14 w-14 rounded-lg object-cover" />
                                ) : (
                                  <div className="h-14 w-14 rounded-lg bg-white" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-[#493522]">{component.name}</p>
                                  {variantLabel && <p className="truncate text-xs text-[#8b735e]">{variantLabel}</p>}
                                  <p className="text-xs text-[#8b735e]">Qty {item.quantity} · {formatPrice(componentPrice)} each</p>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="mt-2 text-xs text-[#8b735e]">Included product information is not available.</p>
                      )}
                    </div>
                  )}
                </div>

                <aside className="product-purchase-panel" aria-label="Purchase options">
                  {variantSizes.length > 1 && (
                    <div className="product-option-group">
                      <p className="product-option-heading">Size</p>
                      <div className="product-variant-list">
                        {variantSizes.map((size) => (
                          <button
                            key={size}
                            type="button"
                            onClick={() => {
                              setSelectedSize(size);
                              setQuantity(1);
                            }}
                            aria-pressed={effectiveSize === size}
                            className={`product-variant-button${effectiveSize === size ? " is-active" : ""}`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="product-stock-row">
                    <span className="product-option-heading">Quantity</span>
                    <div className="product-stock-status">
                      <CheckCircle2 size={16} />
                      {availableStock ? "In stock" : "Out of stock"}
                    </div>
                  </div>
                  <div className="product-quantity-row">
                    <div className="product-quantity-control inline-flex h-11 items-center overflow-hidden rounded-xl border">
                      <button
                        type="button"
                        onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                        disabled={quantity <= 1}
                        aria-label="Decrease quantity"
                        className="flex h-full w-10 items-center justify-center transition disabled:opacity-40"
                      >
                        <Minus size={16} />
                      </button>
                      <span aria-live="polite" className="min-w-10 text-center text-sm font-semibold text-[#351d0e]">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((value) => Math.min(availableStock, value + 1))}
                        disabled={quantity >= availableStock}
                        aria-label="Increase quantity"
                        className="flex h-full w-10 items-center justify-center transition disabled:opacity-40"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    <span className="product-stock-note">{availableStock ? "Ready to dispatch" : "Currently unavailable"}</span>
                  </div>

                  <div className="product-purchase-actions">
                    <button
                      type="button"
                      onClick={() => addToCart(product, variant, effectiveSize, quantity)}
                      disabled={!availableStock}
                      className="product-add-to-cart inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:bg-[#c7b5a2]"
                    >
                      <ShoppingBag size={18} />
                      Add to Cart
                    </button>
                    <button
                      type="button"
                      onClick={handleBuyNow}
                      disabled={!availableStock}
                      className="product-buy-now min-h-12 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:bg-[#c7b5a2]"
                    >
                      <Zap size={18} />
                      Buy now
                    </button>
                  </div>

                  <div className="product-purchase-assurances" aria-label="Shopping benefits">
                    {[
                      {
                        Icon: Truck,
                        title: "Delivery available",
                        detail: "Options at checkout",
                      },
                      {
                        Icon: ShieldCheck,
                        title: "Secure checkout",
                        detail: "Protected payment",
                      },
                      {
                        Icon: RotateCcw,
                        title: "Quality assured",
                        detail: "Made for everyday",
                      },
                    ].map(({ Icon, title, detail }) => (
                      <div key={title} className="product-assurance-card">
                        <span className="product-assurance-icon">
                          <Icon size={18} aria-hidden="true" />
                        </span>
                        <span className="product-assurance-copy">
                          <strong>{title}</strong>
                          <small>{detail}</small>
                        </span>
                      </div>
                    ))}
                  </div>
                </aside>
              </section>

              <section className="product-information mt-10 overflow-hidden rounded-3xl border border-[#eee4d8] bg-white">
                <div role="tablist" aria-label="Product information" className="flex overflow-x-auto border-b border-[#eee4d8]">
                  {TABS.map((tab) => (
                    <button
                      key={tab.id}
                      id={`product-tab-${tab.id}`}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      aria-controls={`product-panel-${tab.id}`}
                      onClick={() => setActiveTab(tab.id)}
                      className={`shrink-0 border-b-2 px-5 py-4 text-sm font-semibold transition sm:px-7 ${activeTab === tab.id ? "border-[#ab440d] text-[#351d0e]" : "border-transparent text-[#8b735e] hover:text-[#351d0e]"}`}
                    >
                      {tab.id === "details" ? <ShoppingBag size={17} /> :
                        tab.id === "reviews" ? <Star size={17} /> :
                          tab.id === "dimensions" ? <Ruler size={17} /> :
                            tab.id === "care" ? <RotateCcw size={17} /> :
                              <ShieldCheck size={17} />}
                      {tab.label}{tab.id === "reviews" ? ` (${reviews.length})` : ""}
                    </button>
                  ))}
                </div>

                {activeTab === "details" && (
                  <div id="product-panel-details" role="tabpanel" aria-labelledby="product-tab-details" className="p-5 sm:p-8">
                    <h2 className="text-xl font-semibold text-[#351d0e]">Product details</h2>
                    <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#725d4b]">
                      {product.description || "No additional description is available for this product."}
                    </p>
                    {specifications.length > 0 && (
                      <dl className="product-specification-grid mt-6 grid gap-3">
                        {specifications.map((item) => (
                          <div key={item.label} className="product-specification-card">
                            <span className="product-specification-icon" aria-hidden="true">
                              {item.label === "Dimensions (H × W × D)" || item.label === "Weight" ? <Ruler size={18} /> :
                                item.label === "Warranty" ? <ShieldCheck size={18} /> :
                                  item.label === "Origin" ? <MapPin size={18} /> :
                                    item.label === "Colour" || item.label === "Finish" ? <Palette size={18} /> :
                                      item.label === "Material" || item.label === "Wood type" ? <Layers size={18} /> :
                                        <Armchair size={18} />}
                            </span>
                            <span>
                              <dt>{item.label}</dt>
                              <dd>{item.value}</dd>
                            </span>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                )}

                {activeTab === "dimensions" && (
                  <div id="product-panel-dimensions" role="tabpanel" aria-labelledby="product-tab-dimensions" className="p-5 sm:p-8">
                    <h2 className="text-xl font-semibold text-[#351d0e]">Dimensions & weight</h2>
                    {dimensionSpecifications.length ? (
                      <dl className="product-specification-grid mt-5 grid gap-3">
                        {dimensionSpecifications.map((item) => (
                          <div key={item.label} className="product-specification-card">
                            <span className="product-specification-icon" aria-hidden="true"><Ruler size={18} /></span>
                            <span><dt>{item.label}</dt><dd>{item.value}</dd></span>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="mt-3 text-sm text-[#725d4b]">Dimensions have not been provided for this product.</p>
                    )}
                  </div>
                )}

                {activeTab === "care" && (
                  <div id="product-panel-care" role="tabpanel" aria-labelledby="product-tab-care" className="p-5 sm:p-8">
                    <h2 className="text-xl font-semibold text-[#351d0e]">Care & maintenance</h2>
                    <p className="mt-3 max-w-3xl text-sm leading-7 text-[#725d4b]">
                      For care guidance specific to this product and its finish, please contact our team.
                    </p>
                  </div>
                )}

                {activeTab === "warranty" && (
                  <div id="product-panel-warranty" role="tabpanel" aria-labelledby="product-tab-warranty" className="p-5 sm:p-8">
                    <h2 className="text-xl font-semibold text-[#351d0e]">Warranty information</h2>
                    <p className="mt-3 text-sm leading-7 text-[#725d4b]">
                      {product.warranty_period
                        ? `${product.warranty_period} warranty`
                        : "Please contact our team for warranty information about this product."}
                    </p>
                  </div>
                )}

                {activeTab === "reviews" && (
                  <div id="product-panel-reviews" role="tabpanel" aria-labelledby="product-tab-reviews" className="p-5 sm:p-8">
                    <div className="flex flex-col gap-5 rounded-2xl bg-[#fcfaf7] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#ab440d]">Feedback from our customers</p>
                        <h2 className="mt-1 text-2xl font-semibold text-[#351d0e]">Customer reviews</h2>
                        <p className="mt-1 text-sm text-[#8b735e]">Reviews shown here are for this product only.</p>
                      </div>
                      <div className="flex items-center gap-3 rounded-xl border border-[#eee4d8] bg-white px-4 py-3">
                        <span className="text-3xl font-bold leading-none text-[#351d0e]">
                          {reviews.length ? averageReviewRating.toFixed(1) : "—"}
                        </span>
                        <span>
                          <span className="flex items-center gap-0.5" aria-label={`${averageReviewRating.toFixed(1)} out of 5 stars`}>
                            {Array.from({ length: 5 }, (_, index) => (
                              <Star
                                key={index}
                                size={14}
                                className={index < Math.round(averageReviewRating) ? "fill-[#ab440d] text-[#f1d2bf]" : "text-[#d9cfc4]"}
                              />
                            ))}
                          </span>
                          <span className="mt-1 block text-xs text-[#8b735e]">
                            {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
                          </span>
                        </span>
                      </div>
                    </div>

                    {reviewsLoading ? (
                      <div className="mt-5 space-y-3">
                        {Array.from({ length: 2 }, (_, index) => (
                          <div key={index} className="h-28 animate-pulse rounded-2xl bg-[#f1e9df]" />
                        ))}
                      </div>
                    ) : reviewsError ? (
                      <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800">{reviewsError}</p>
                    ) : reviews.length ? (
                      <div className="mt-5 space-y-4">
                        {reviews.map((review) => (
                          <article key={review.id} className="rounded-2xl border border-[#eee4d8] bg-white p-4 shadow-[0_6px_18px_rgba(53,29,14,0.04)] sm:p-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fff0df] text-sm font-bold text-[#ab440d]">
                                  {String(review.user_name || "Customer").trim().charAt(0).toUpperCase()}
                                </span>
                                <span className="min-w-0">
                                  <span className="block truncate font-semibold text-[#351d0e]">{review.user_name || "Customer"}</span>
                                  {getReviewDate(review.created_at) && (
                                    <span className="mt-1 block text-xs text-[#9a8979]">{getReviewDate(review.created_at)}</span>
                                  )}
                                </span>
                              </div>
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff7e8] px-3 py-1.5 text-xs font-bold text-[#634d3b]" aria-label={`${review.rating} out of 5 stars`}>
                                <span className="flex items-center gap-0.5">
                                  {Array.from({ length: 5 }, (_, index) => (
                                  <Star
                                    key={index}
                                    size={13}
                                    className={index < Number(review.rating) ? "fill-[#ab440d] text-[#f1d2bf]" : "text-[#d9cfc4]"}
                                  />
                                  ))}
                                </span>
                                {Number(review.rating).toFixed(1)}
                              </span>
                            </div>
                            <p className="mt-4 whitespace-pre-line rounded-xl bg-[#fcfaf7] p-4 text-sm leading-7 text-[#634d3b]">{review.comment}</p>
                            {review.review_image && (
                              <img
                                src={resolveMediaUrl(review.review_image)}
                                alt={`Photo for ${product.name} review`}
                                loading="lazy"
                                className="mt-4 max-h-64 max-w-full rounded-xl border border-[#eee4d8] bg-[#fcfaf7] object-contain p-1"
                              />
                            )}
                            {review.admin_reply && (
                              <div className="mt-4 rounded-xl border border-[#f1e2cf] border-l-4 border-l-[#ab440d] bg-[#fffaf2] px-4 py-3">
                                <p className="text-xs font-bold uppercase tracking-wide text-[#ab440d]">Shiva Furniture's reply</p>
                                <p className="mt-1 text-sm leading-6 text-[#634d3b]">{review.admin_reply}</p>
                              </div>
                            )}
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-5 rounded-xl bg-[#fcfaf7] px-4 py-6 text-center text-sm text-[#8b735e]">
                        No published reviews yet. Be the first to share your experience.
                      </p>
                    )}

                    <div className="mt-8 rounded-2xl bg-[#fcfaf7] p-5 sm:p-6">
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#ab440d]">Your feedback matters</p>
                      <h3 className="mt-1 text-lg font-semibold text-[#351d0e]">Write a review</h3>
                      {myReviewError ? (
                        <p role="alert" className="mt-3 text-sm text-red-700">{myReviewError}</p>
                      ) : myReview ? (
                        <p className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                          <CheckCircle2 size={18} />
                          {myReview.status === "Published" ? "You have reviewed this product." : "Your review is awaiting approval."}
                        </p>
                      ) : user?.user_id ? (
                        <form onSubmit={handleReviewSubmit} className="mt-4 max-w-2xl space-y-4">
                          <p className="text-sm text-[#8b735e]">
                            Reviewing as <span className="font-semibold text-[#493522]">{user.username || user.name || "your account"}</span>
                          </p>
                          <fieldset>
                            <legend className="mb-2 text-sm font-medium text-[#634d3b]">Your rating</legend>
                            <div className="flex gap-1">
                              {Array.from({ length: 5 }, (_, index) => {
                                const value = index + 1;
                                return (
                                  <button
                                    key={value}
                                    type="button"
                                    onClick={() => setRating(value)}
                                    aria-label={`${value} star${value === 1 ? "" : "s"}`}
                                    aria-pressed={rating === value}
                                    className="rounded p-1 transition hover:scale-110"
                                  >
                                    <Star size={23} className={value <= rating ? "fill-[#ab440d] text-[#f1d2bf]" : "text-[#d9cfc4]"} />
                                  </button>
                                );
                              })}
                            </div>
                          </fieldset>
                          <label className="block text-sm font-medium text-[#634d3b]">
                            Your review
                            <textarea
                              value={comment}
                              onChange={(event) => setComment(event.target.value)}
                              maxLength={5000}
                              rows={4}
                              required
                              placeholder="Tell us what you think about this product..."
                              className="mt-2 w-full resize-y rounded-xl border border-[#e5d8ca] bg-white px-4 py-3 text-sm text-[#351d0e] outline-none transition focus:border-[#ab440d] focus:ring-2 focus:ring-[#ab440d]/10"
                            />
                          </label>
                          <div>
                            <label htmlFor="product-review-image" className="mb-2 block text-sm font-medium text-[#634d3b]">
                              Add a photo (optional)
                            </label>
                            <input
                              id="product-review-image"
                              type="file"
                              accept="image/jpeg,image/png,image/gif,image/webp"
                              onChange={handleReviewImageUpload}
                              disabled={uploadingReviewImage || submittingReview}
                              className="sr-only"
                            />
                            <label
                              htmlFor="product-review-image"
                              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#e5d8ca] px-4 text-sm font-semibold text-[#634d3b] transition hover:border-[#ab440d] hover:bg-[#fcfaf7]"
                            >
                              {uploadingReviewImage ? (
                                <LoaderCircle size={16} className="animate-spin" />
                              ) : (
                                <Camera size={16} />
                              )}
                              {uploadingReviewImage ? "Uploading image…" : "Upload review image"}
                            </label>
                            <p className="mt-1 text-xs text-[#9a8979]">JPG, PNG, GIF or WEBP up to 5 MB.</p>
                            {reviewImage && (
                              <div className="mt-3 flex items-start gap-3">
                                <img
                                  src={resolveMediaUrl(reviewImage)}
                                  alt="Selected review upload"
                                  className="h-24 w-24 rounded-xl border border-[#eee4d8] object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() => setReviewImage(null)}
                                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                >
                                  <X size={14} />
                                  Remove image
                                </button>
                              </div>
                            )}
                          </div>
                          <button
                            type="submit"
                            disabled={submittingReview || uploadingReviewImage || !comment.trim()}
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#351d0e] px-5 text-sm font-semibold text-white transition hover:bg-[#ab440d] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {submittingReview && <LoaderCircle size={16} className="animate-spin" />}
                            Submit review
                          </button>
                          <p className="text-xs text-[#9a8979]">You can submit one review for this product. Reviews are published after approval.</p>
                        </form>
                      ) : (
                        <p className="mt-3 text-sm text-[#8b735e]">
                          <Link to="/login" className="font-semibold text-[#ab440d] hover:underline">Log in</Link> to write a review.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </section>

              <section aria-labelledby="related-products-heading" className="mt-10 rounded-3xl border border-[#eee4d8] bg-white p-5 sm:p-8">
                <div className="mb-5">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ab440d]">You may also like</p>
                  <h2 id="related-products-heading" className="mt-2 text-2xl font-semibold text-[#351d0e]">Related products</h2>
                </div>
                {relatedLoading ? (
                  <div className="flex gap-5 overflow-hidden">
                    {Array.from({ length: 4 }, (_, index) => (
                      <div key={index} className={`${index > 0 ? "hidden sm:block " : ""}aspect-[4/5] w-full shrink-0 animate-pulse rounded-2xl bg-[#f1e9df] sm:w-[min(78vw,280px)]`} />
                    ))}
                  </div>
                ) : relatedError ? (
                  <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{relatedError}</p>
                ) : relatedProducts.length ? (
                  <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-3" aria-label="Related products">
                    {relatedProducts.map((item) => (
                      <div key={item.id} className="w-full shrink-0 snap-start sm:w-[min(78vw,280px)]">
                        <ProductCard product={item} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#8b735e]">There are no related products to show right now.</p>
                )}
              </section>
            </>
          ) : null}
        </PageContainer>
      </main>
    </>
  );
}

export default ProductDetails;
