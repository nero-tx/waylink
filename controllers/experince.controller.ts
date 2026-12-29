import { buildCacheKey, cacheHandler } from "@/lib/cache";
import { experienceServices } from "@/services/experience.service";

const getExperiences = async (url: string) => {
  if (!url) throw new Error("url required for extract query.");

  const key = await buildCacheKey("products:experience", url);
  return cacheHandler(key, () => experienceServices.getExperiences(url), 300);
};

export const experiencesController = { getExperiences };
