import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const boundsSchema = z
  .object({
    south: z.number().finite().min(-90).max(90),
    north: z.number().finite().min(-90).max(90),
    west: z.number().finite().min(-180).max(180),
    east: z.number().finite().min(-180).max(180),
  })
  .refine((b) => b.north > b.south && b.east > b.west, "Invalid map area");

/** Open Charge Map chargers in a box. The API key never leaves the server. */
export const getOcmChargers = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => boundsSchema.parse(input))
  .handler(async ({ data }) => {
    const { fetchOcmJson } = await import("./ocm.server");
    return { json: await fetchOcmJson(data) };
  });
