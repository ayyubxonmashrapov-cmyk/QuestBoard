import {
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';

import { type Request } from 'express';
import { AccessTokenPayload } from '../interface';

export const CurrentUser = createParamDecorator(
  (
    data: keyof AccessTokenPayload | undefined,
    ctx: ExecutionContext,
  ) => {
    const request = ctx
      .switchToHttp()
      .getRequest<Request & { user: AccessTokenPayload }>();

    const user = request.user;

    return data ? user?.[data] : user;
  },
);