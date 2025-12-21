import { Module } from '@nestjs/common';
import { InvestigationConfigurationModule } from './investigation-configuration/investigation-configuration.module';
import { InvestigationModule } from './investigation/investigation.module';

@Module({
  imports: [InvestigationConfigurationModule, InvestigationModule],
})
export class InvestigationCoreModule {}
