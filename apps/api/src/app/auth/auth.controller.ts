import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { IsEmail, IsString, MinLength } from 'class-validator';
import type { RequestUser } from './jwt.strategy';
import { AuthService } from './auth.service';
import { Public } from './public.decorator';

class LoginBody {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}

class RegisterBody {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @MinLength(1)
  organizationName!: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @Public()
  register(@Body() body: RegisterBody) {
    return this.auth.register(body.email, body.password, body.organizationName);
  }

  @Post('login')
  @Public()
  login(@Body() body: LoginBody) {
    return this.auth.login(body.email, body.password);
  }

  @Get('me')
  me(@Req() req: { user: RequestUser }) {
    return this.auth.getSession(req.user.userId);
  }
}
