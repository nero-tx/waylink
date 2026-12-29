import { generateKey } from "./cache";

export const CACHE_GROUPS = {
  experience: {
    namespaces: ["products:experience"],
    keys: [generateKey("products", "exp", "featured")],
  },

  provider: {
    namespaces: ["providers"],
    keys: [generateKey("providers", "featured")],
  },

  transport: {
    namespaces: ["products:transport"],
    keys: [generateKey("transport", "featured")],
  },

  products: {
    namespace: ["products:top-rated"],
    keys: [],
  },
} as const;

export type CacheGroup = keyof typeof CACHE_GROUPS;
