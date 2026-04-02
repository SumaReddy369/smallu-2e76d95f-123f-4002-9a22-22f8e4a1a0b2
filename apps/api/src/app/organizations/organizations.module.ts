import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from '../entities/organization.entity';
import { RbacModule } from '../rbac/rbac.module';
import { OrganizationsController } from './organizations.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Organization]), RbacModule],
  controllers: [OrganizationsController],
})
export class OrganizationsModule {}
