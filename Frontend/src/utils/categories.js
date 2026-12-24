export function categoryIsVisible(category) {
  if (typeof category?.name !== "string" || !category.name.trim()) {
    return false;
  }

  const status = String(category.status || "Active").trim().toLowerCase();
  return status !== "inactive";
}
