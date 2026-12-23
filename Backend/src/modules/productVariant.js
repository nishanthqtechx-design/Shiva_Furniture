function getVariantOptionLabel(variant) {
  const labels = [
    variant?.colorName || variant?.color || variant?.colour,
    variant?.material,
  ]
    .map((label) => String(label || "").trim())
    .filter(Boolean)
    .filter((label, index, values) =>
      values.findIndex((value) => value.toLowerCase() === label.toLowerCase()) === index,
    );
  return labels.join(" · ").slice(0, 100);
}

function getVariantMatchLabels(variant) {
  const labels = [
    variant.colorName,
    variant.color,
    variant.colour,
    variant.material,
    getVariantOptionLabel(variant),
  ]
    .filter((label) => label != null)
    .map((label) => String(label).trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(labels)];
}

function variantMatchesSelection(variant, color, size) {
  const normalizedColor = String(color || "").trim().toLowerCase();
  if (normalizedColor && normalizedColor !== "default") {
    const labels = getVariantMatchLabels(variant);
    if (labels.length && !labels.includes(normalizedColor)) return false;
  }

  const normalizedSize = String(size || "").trim().toLowerCase();
  if (!normalizedSize) return true;
  if (variant.size != null && String(variant.size).trim()) {
    return String(variant.size).trim().toLowerCase() === normalizedSize;
  }
  if (Array.isArray(variant.selectedSizes) && variant.selectedSizes.length) {
    return variant.selectedSizes.some((availableSize) =>
      String(availableSize).trim().toLowerCase() === normalizedSize);
  }
  if (variant.sizesStock && typeof variant.sizesStock === "object") {
    return Object.keys(variant.sizesStock).some((availableSize) =>
      availableSize.toLowerCase() === normalizedSize);
  }
  return true;
}

function findProductVariant(variants, color, size) {
  return variants.find((variant) => (
    variant &&
    typeof variant === "object" &&
    variantMatchesSelection(variant, color, size)
  )) || null;
}

function calculateProductVariantPrice(product, variant) {
  let value = variant?.selling_price ?? variant?.offer_price;
  if (value == null && variant?.mrp != null) {
    const mrp = Number(variant.mrp);
    const offer = Number(variant.offer) || 0;
    value = variant.offer_type === "Fixed Amount"
      ? mrp - offer
      : mrp * (1 - offer / 100);
  }
  if (value == null) value = product?.selling_price ?? product?.offer_price ?? product?.mrp ?? product?.price;
  return Number(value);
}

module.exports = {
  calculateProductVariantPrice,
  findProductVariant,
  getVariantOptionLabel,
  variantMatchesSelection,
};
