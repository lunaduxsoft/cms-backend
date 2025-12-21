import { Uuid } from 'src/common/types/common.type';
import { DataSource } from 'typeorm';
import { CreateCaseDto } from '../dto/create-case.dto';

export class CaseCreatedEvent {
  constructor(
    public readonly tenantConnection: DataSource,
    public readonly caseId: Uuid,
    public readonly caseData: CreateCaseDto,
  ) {}
}
