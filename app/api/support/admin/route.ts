import { NextRequest } from "next/server";
import { tryCatch } from "@/lib/handler";
import { listFullTicketsController } from "@/controllers/support.controller";

export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const params = url.searchParams;

  return tryCatch(req, async () => {
    return await listFullTicketsController(params);
  });
}
