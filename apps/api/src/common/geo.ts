import { Prisma } from "../generated/prisma/client";

/**
 * Haversine distance in kilometres from a reference point to the provider row
 * aliased as `p`. Used only inside raw SQL queries so radius filtering,
 * ordering and pagination happen in the database.
 */
export function providerDistanceSql(latitude: number, longitude: number): Prisma.Sql {
  return Prisma.sql`(6371 * acos(LEAST(1, GREATEST(-1,
    cos(radians(${latitude})) * cos(radians(p.latitude::double precision)) *
    cos(radians(p.longitude::double precision) - radians(${longitude})) +
    sin(radians(${latitude})) * sin(radians(p.latitude::double precision))
  ))))`;
}

export function likePattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
}
