import { Module } from '@nestjs/common';
import { NoticeModule } from './notice/notice.module';
import { NoticeConfigurationModule } from './notice-configuration/notice-configuration.module';

@Module({
  imports: [NoticeModule, NoticeConfigurationModule],
})
export class NoticeCoreModule {}
