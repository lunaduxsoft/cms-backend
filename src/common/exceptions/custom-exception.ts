import { InternalServerErrorException } from '@nestjs/common';

export namespace CustomExceptions {
  export class SchemaCreationException extends InternalServerErrorException {
    constructor(tenantSchema: string) {
      super(`Failed to create schema "${tenantSchema}".`);
    }
  }

  export class SchemaDeletionException extends InternalServerErrorException {
    constructor(tenantSchema: string) {
      super(`Failed to delete schema "${tenantSchema}".`);
    }
  }

  export class TenantSetupException extends InternalServerErrorException {
    constructor(stepName: string) {
      super(`Tenant setup failed at step "${stepName}".`);
    }
  }

  export class ClientCreationException extends InternalServerErrorException {
    constructor() {
      super(`Failed to create client entities.`);
    }
  }
}
