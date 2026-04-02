import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { AuditLog } from './entities/audit-log.entity';
import { Organization } from './entities/organization.entity';
import { Task } from './entities/task.entity';
import { User } from './entities/user.entity';
import { UserOrganization } from './entities/user-organization.entity';
import { AuthModule } from './auth/auth.module';
import { AuditModule } from './audit/audit.module';
import { DatabaseModule } from './database/database.module';
import { TasksModule } from './tasks/tasks.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { AppController } from './app.controller';
import { JwtAuthGuard } from './auth/jwt-auth.guard';

const entities = [User, Organization, UserOrganization, Task, AuditLog];

function typeOrmOptions(): TypeOrmModuleOptions {
  const logging = process.env.TYPEORM_LOGGING === 'true';
  const synchronize = process.env.TYPEORM_SYNC !== 'false';
  const dbType = process.env.DB_TYPE ?? 'sqlite';

  if (dbType === 'postgres') {
    return {
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USER ?? 'postgres',
      password: process.env.DB_PASSWORD ?? '',
      database: process.env.DB_NAME ?? 'smallu',
      entities,
      synchronize,
      logging,
    };
  }

  return {
    type: 'better-sqlite3',
    database: process.env.DATABASE_PATH ?? 'data.sqlite',
    entities,
    synchronize,
    logging,
  };
}

@Module({
  controllers: [AppController],
  providers: [
    { provide: APP_GUARD, useExisting: JwtAuthGuard },
  ],
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => typeOrmOptions(),
    }),
    DatabaseModule,
    AuthModule,
    AuditModule,
    TasksModule,
    OrganizationsModule,
  ],
})
export class AppModule {}
