import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma/prisma.module";
import { EmailModule } from "./common/email.module";
import { IdentityModule } from "./modules/identity/identity.module";
import { CatalogModule } from "./modules/catalog/catalog.module";
import { ProvidersModule } from "./modules/providers/providers.module";
import { GeographyModule } from "./modules/geography/geography.module";
import { AvailabilityModule } from "./modules/availability/availability.module";
import { BookingsModule } from "./modules/bookings/bookings.module";
import { RequestsModule } from "./modules/requests/requests.module";
import { ReviewsModule } from "./modules/reviews/reviews.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { AdminModule } from "./modules/admin/admin.module";
import { FilesModule } from "./modules/files/files.module";
import { PaymentsModule } from "./modules/payments/payments.module";
import { SupportModule } from "./modules/support/support.module";
import { SharesModule } from "./modules/shares/shares.module";
import { PricingModule } from "./modules/pricing/pricing.module";

@Module({
  imports: [
    PrismaModule,
    EmailModule,
    IdentityModule,
    CatalogModule,
    ProvidersModule,
    GeographyModule,
    AvailabilityModule,
    BookingsModule,
    RequestsModule,
    ReviewsModule,
    NotificationsModule,
    AdminModule,
    FilesModule,
    PaymentsModule,
    SupportModule,
    SharesModule,
    PricingModule,
  ],
})
export class AppModule {}
