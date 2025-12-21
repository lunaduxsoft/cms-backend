import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { ProductTypeController } from './product-type.controller';
import { ProductTypeService } from './product-type.service';
import { ProductTypeUploadProcessor } from './product-type-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    BullModule.registerQueue({
      name: 'bulk-upload-product-type',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [ProductTypeController],
  providers: [ProductTypeService, ProductTypeUploadProcessor],
})
export class ProductTypeModule {}
