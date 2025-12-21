import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { TaskListController } from './task-list.controller';
import { TaskListService } from './task-list.service';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [TaskListController],
  providers: [TaskListService],
})
export class TaskListModule {}
