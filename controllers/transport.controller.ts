import { buildCacheKey, cacheHandler, generateKey } from "@/lib/cache";
import { transportService } from "@/services/transport.service";
import { NextRequest } from "next/server";

const feturedTransports = async (req: NextRequest) => {
  const params = req.nextUrl.searchParams;

  const limit = Math.min(50, Math.max(1, Number(params.get("limit") ?? 12)));
  const page = Math.max(1, Number(params.get("page") ?? 1));
  const offset = (page - 1) * limit;

  const key = generateKey("transport", "featured");
  return cacheHandler(
    key,
    () => transportService.featuredTransports(limit, offset),
    300,
  );
};

const getTransports = async (url: string) => {
  const key = await buildCacheKey("products:transport", url);
  return cacheHandler(
    key,
    () => transportService.getTransportWithUrl(url),
    300,
  );
};

export const transportController = { feturedTransports, getTransports };
