import { TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES } from '@smallu/data';
import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class CreateTaskBody {
  @IsString()
  @MinLength(1)
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsUUID()
  organizationId!: string;

  @IsOptional()
  @IsIn([...TASK_CATEGORIES])
  category?: (typeof TASK_CATEGORIES)[number];

  @IsOptional()
  @IsIn([...TASK_STATUSES])
  status?: (typeof TASK_STATUSES)[number];

  @IsOptional()
  @IsIn([...TASK_PRIORITIES])
  priority?: (typeof TASK_PRIORITIES)[number];

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

export class UpdateTaskBody {
  @IsOptional()
  @IsString()
  @MinLength(1)
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsIn([...TASK_CATEGORIES])
  category?: (typeof TASK_CATEGORIES)[number];

  @IsOptional()
  @IsIn([...TASK_STATUSES])
  status?: (typeof TASK_STATUSES)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsIn([...TASK_PRIORITIES])
  priority?: (typeof TASK_PRIORITIES)[number];

  @IsOptional()
  @IsDateString()
  dueDate?: string | null;
}
