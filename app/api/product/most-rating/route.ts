import { buildCacheKey, cacheHandler } from "@/lib/cache";
import { tryCatch } from "@/lib/handler";
import { productSerices } from "@/services/product.service";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  return tryCatch(req, async () => {
    const url = req.url;
    const key = await buildCacheKey("products:top-rated", url);
    return cacheHandler(key, () => productSerices.mostRatedProducts(url), 300);
  });
}
