function normalizeLabel(value) {
  return String(value || "").trim();
}

export function getVariantOptionLabel(variant) {
  const labels = [
    variant?.colorName || variant?.color || variant?.colour,
    variant?.material,
  ]
    .map(normalizeLabel)
    .filter(Boolean)
    .filter((label, index, values) =>
      values.findIndex((value) => value.toLowerCase() === label.toLowerCase()) === index,
    );
  return labels.join(" · ").slice(0, 100);
}

export function getVariantIdentity(variant) {
  return getVariantOptionLabel(variant) || "Default";
}

export function getProductVariantPrice(product, variant = null) {
  let value = variant?.selling_price ?? variant?.offer_price;
  if (value == null && variant?.mrp != null) {
    const mrp = Number(variant.mrp);
    const offer = Number(variant.offer) || 0;
    value = variant.offer_type === "Fixed Amount"
      ? mrp - offer
      : mrp * (1 - offer / 100);
  }
  if (value == null) value = product?.selling_price ?? product?.offer_price ?? product?.mrp ?? product?.price;
  return Math.max(0, Number(value) || 0);
}

export function getProductVariantMrp(product, variant = null) {
  return Number(variant?.mrp ?? product?.mrp) || 0;
}
