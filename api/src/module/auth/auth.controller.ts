import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { type Request } from 'express';

import { AuthService } from './auth.service';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { SessionMetadata } from '../../common/interface';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthGuard } from '../../common/guard/auth.guard';


@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  @Post('register')
  register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
  ) {
    const metadata: SessionMetadata = {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    };

    return this.authService.register(dto, metadata);
  }

  @Post('login')
  login(
    @Body() dto: LoginDto,
    @Req() req: Request,
  ) {
    const metadata: SessionMetadata = {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    };

    return this.authService.login(dto, metadata);
  }

  @Post('refresh')
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  logout(@CurrentUser('sid') sessionId: string) {
    return this.authService.logout(sessionId);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser('sub') userId: string) {
    return this.authService.getMe(userId);
  }
}