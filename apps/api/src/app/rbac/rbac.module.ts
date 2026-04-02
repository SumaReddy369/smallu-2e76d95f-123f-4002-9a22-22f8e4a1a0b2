import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from '../entities/organization.entity';
import { UserOrganization } from '../entities/user-organization.entity';
import { Task } from '../entities/task.entity';
import { PermissionsGuard } from './permissions.guard';
import { RolesGuard } from './roles.guard';
import { RbacService } from './rbac.service';

@Module({
  imports: [TypeOrmModule.forFeature([Organization, UserOrganization, Task])],
  providers: [RbacService, PermissionsGuard, RolesGuard],
  exports: [RbacService, PermissionsGuard, RolesGuard],
})
export class RbacModule {}
