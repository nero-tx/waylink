import { NextRequest } from "next/server";
import { productSerices } from "@/services/product.service";
import { cacheHandler, generateKey } from "@/lib/cache";

async function getProducts(req: NextRequest) {
  const params = req.nextUrl.searchParams;

  const type = params.get("type") as "experience" | "transport";

  const limit = Math.min(50, Math.max(1, Number(params.get("limit") ?? 12)));

  const page = Math.max(1, Number(params.get("page") ?? 1));

  const provider = params.get("provider") === "true";
  const loc = params.get("loc") === "true";

  return await productSerices.getProducts(type, limit, page, provider, loc);
}

async function getProduct(id: string) {
  const key = generateKey("products", "item", id);

  return cacheHandler(key, () => productSerices.getProductById(id) ,500);
}

async function productsSearch(url: string) {
  return await productSerices.getProductsSearch(url);
}

export const productController = { getProducts, getProduct, productsSearch };
