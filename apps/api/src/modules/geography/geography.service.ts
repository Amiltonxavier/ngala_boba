import { Injectable, Inject } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class GeographyService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  list(type?: string, parentId?: string) {
    return this.prisma.geoLocation.findMany({
      where: {
        ...(type ? { type } : {}),
        ...(parentId ? { parentId } : {}),
      },
      orderBy: { name: "asc" },
    });
  }

  get(id: string) {
    return this.prisma.geoLocation.findUnique({ where: { id }, include: { children: true } });
  }
}
