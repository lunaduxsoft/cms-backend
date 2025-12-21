import { Module } from '@nestjs/common';
import { UserModule } from './users/users.module';
import { UserEntityMappingModule } from './user-entity-mapping/user-entity-mapping.module';
import { PermissionModule } from './permission/permission.module';
import { RoleModule } from './role/role.module';
import { GroupModule } from './groups/group.module';

@Module({
  imports: [
    RoleModule,
    UserModule,
    UserEntityMappingModule,
    PermissionModule,
    GroupModule,
  ],
})
export class TeamsModule {}
