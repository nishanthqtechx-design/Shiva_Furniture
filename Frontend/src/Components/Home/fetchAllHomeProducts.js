import api from "../../api";
import { createRequestCacheKey, getCachedRequest } from "../../utils/requestCache";

const PRODUCT_PAGE_SIZE = 100;

export async function fetchAllHomeProducts(filters, { force = false } = {}) {
  const products = [];
  let totalPages = 1;

  for (let page = 1; page <= totalPages; page += 1) {
    const params = { ...filters, page, limit: PRODUCT_PAGE_SIZE };
    const responseData = await getCachedRequest(
      createRequestCacheKey("/products", params),
      async () => (await api.get("/products", { params })).data,
      { force },
    );
    const pageProducts = responseData?.products;
    const pageCount = Number(responseData?.pagination?.totalPages);
    if (!Array.isArray(pageProducts) || !Number.isInteger(pageCount) || pageCount < 1) {
      throw new Error("The products response did not contain a valid product page.");
    }

    products.push(...pageProducts);
    totalPages = pageCount;
  }

  return products;
}
