import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Permission } from '@smallu/data';
import { RequestUser } from '../auth/jwt.strategy';
import { RequirePermissions } from '../rbac/permissions.decorator';
import { PermissionsGuard } from '../rbac/permissions.guard';
import { TasksService } from './tasks.service';
import { CreateTaskBody, UpdateTaskBody } from './tasks.dto';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Post()
  @UseGuards(PermissionsGuard)
  @RequirePermissions(Permission.CREATE_TASK)
  create(
    @Req() req: { user: RequestUser },
    @Body() body: CreateTaskBody,
  ) {
    return this.tasks.create(req.user.userId, body);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @RequirePermissions(Permission.READ_TASK)
  list(@Req() req: { user: RequestUser }) {
    return this.tasks.findAllForUser(req.user.userId);
  }

  @Get('stats')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(Permission.READ_TASK)
  stats(@Req() req: { user: RequestUser }) {
    return this.tasks.stats(req.user.userId);
  }

  @Get('reminders')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(Permission.READ_TASK)
  reminders(@Req() req: { user: RequestUser }) {
    return this.tasks.reminders(req.user.userId);
  }

  @Put(':id')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(Permission.UPDATE_TASK)
  update(
    @Req() req: { user: RequestUser },
    @Param('id') id: string,
    @Body() body: UpdateTaskBody,
  ) {
    return this.tasks.update(req.user.userId, id, body);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(Permission.DELETE_TASK)
  remove(@Req() req: { user: RequestUser }, @Param('id') id: string) {
    return this.tasks.remove(req.user.userId, id);
  }
}
