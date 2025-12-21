import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ClientDetailsDto } from './dto/client-details.dto';
import { SchemaService } from './schema.service';
import { TenantSetupPipeline } from './tenant-setup.pipeline';
import { TenantConnectionService } from '../multi-tenancy/tenant-connection.service';
import { ClientManagementService } from './client-management.service';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Injectable()
export class ClientSetupService {
  private readonly logger = new Logger(ClientSetupService.name);

  constructor(
    private readonly schemaService: SchemaService,
    private readonly tenantPipeline: TenantSetupPipeline,
    private readonly tenantConnection: TenantConnectionService,
    private readonly clientManagementService: ClientManagementService,
  ) {}

  async setupClient(
    clientDetails: ClientDetailsDto,
  ): Promise<CommonResponseDto> {
    const tenantSchema = clientDetails.domain_name;
    this.logger.log(`Setting up client: ${tenantSchema}`);

    try {
      await this.schemaService.createSchema(tenantSchema);
      const tenantDataSource =
        await this.tenantConnection.createConnectionWithoutSchemaCheck(
          tenantSchema,
        );

      await this.tenantPipeline.execute(tenantDataSource, tenantSchema);

      await this.clientManagementService.createClientAndUser(
        tenantDataSource,
        tenantSchema,
        clientDetails,
      );

      return {
        message: 'Client Created Successfully',
        data: {
          clientName: clientDetails.name,
          domainName: clientDetails.domain_name,
        },
      };
    } catch (error) {
      logError('Error setting up client and user', this.logger, error);
      await this.schemaService.dropSchema(tenantSchema);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to setup client and user');
    }
  }
}
