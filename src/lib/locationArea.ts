import { findBusinessSearchDistrict } from "@/lib/businessNearby";
import { getApproximateLocation } from "@/lib/geolocation";
import { lookupDistrict, type PlaceFix } from "@/lib/marketDeals";

/**
 * Turn an explicit device-location request into a private UK postcode district.
 * The device position is only sent to Postcodes.io after it has been rounded by
 * findBusinessSearchDistrict; RevMate receives and keeps only the district fix.
 */
export async function getCurrentArea(
  locate: typeof getApproximateLocation = getApproximateLocation,
  findDistrict: typeof findBusinessSearchDistrict = findBusinessSearchDistrict,
  lookup: typeof lookupDistrict = lookupDistrict,
): Promise<PlaceFix> {
  const position = await locate();
  const district = await findDistrict(position);
  return lookup(district);
}
