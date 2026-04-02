import { Controller, Get } from '@nestjs/common';
import { Public } from './auth/public.decorator';

/** Root route so opening http://localhost:3000/ in a browser is not a bare 404. */
@Controller()
export class AppController {
  @Get()
  @Public()
  root() {
    return {
      service: 'Task Management API',
      status: 'ok',
      hint: 'This is the JSON API. Open the Angular app at http://localhost:4200',
      auth: 'POST /auth/register | POST /auth/login',
      tasks: 'GET|POST /tasks',
      organizations: 'GET /organizations',
      auditLog: 'GET /audit-log',
    };
  }
}
