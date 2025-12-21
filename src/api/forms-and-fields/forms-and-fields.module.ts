import { Module } from '@nestjs/common';
import { FormModule } from './form/form.module';
import { FormFieldModule } from './form-field/form-field.module';
import { PageModule } from './page/page.module';
import { FormFieldPermissionModule } from './form-field-permission/form-field-permission.module';
import { FormFieldDependencyModule } from './form-field-dependency/form-field-dependency.module';
import { FormFieldCopyDownModule } from './form-field-copy-down/form-field-copy-down.module';
import { SubFormModule } from './sub-form/sub-form.module';

@Module({
  imports: [
    FormModule,
    PageModule,
    FormFieldModule,
    FormFieldPermissionModule,
    FormFieldCopyDownModule,
    FormFieldDependencyModule,
    SubFormModule,
  ],
})
export class FormsAndFieldModule {}
