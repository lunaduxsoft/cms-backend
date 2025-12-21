import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RbacService } from '../rbac.service';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Injectable()
export class RbacGuard implements CanActivate {
  private readonly logger = new Logger(RbacGuard.name);

  constructor(
    private reflector: Reflector,
    private rbacService: RbacService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
        PERMISSIONS_KEY,
        [context.getHandler(), context.getClass()],
      );

      if (!requiredPermissions || requiredPermissions.length === 0) {
        // No permissions required, allow
        return true;
      }

      const request = context.switchToHttp().getRequest();
      const user = request.user;

      if (!request.tenantConnection) {
        throw new ForbiddenException(
          'Tenant connection not found on request object',
        );
      }

      if (!user || !user?.id) {
        throw new UnauthorizedException('User not found in request');
      }

      const hasPermissions = await this.rbacService.userHasPermissions(
        request.tenantConnection,
        user.id,
        requiredPermissions,
        {
          /* optional context */
        },
      );

      if (!hasPermissions) {
        throw new ForbiddenException(
          'You do not have access to perform this action',
        );
      }
      return true;
    } catch (error) {
      logError('Error in Rbac Guard', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to evaluate user permissions',
          );
    }
  }
}
