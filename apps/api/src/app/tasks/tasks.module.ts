import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module';
import { Task } from '../entities/task.entity';
import { RbacModule } from '../rbac/rbac.module';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';

@Module({
  imports: [TypeOrmModule.forFeature([Task]), RbacModule, AuditModule],
  controllers: [TasksController],
  providers: [TasksService],
})
export class TasksModule {}
