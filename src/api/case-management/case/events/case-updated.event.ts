import { Uuid } from 'src/common/types/common.type';
import { DataSource } from 'typeorm';
import { UpdateCaseDto } from '../dto/update-case.dto';

export class CaseUpdatedEvent {
  constructor(
    public readonly tenantConnection: DataSource,
    public readonly caseId: Uuid,
  ) {}
}
