import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Put,
  Delete,
  ParseUUIDPipe,
  Query,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { DataSource } from 'typeorm';
import { User } from 'src/utils/decorators/user.decorator';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { Uuid } from 'src/common/types/common.type';
import { FormFieldService } from './form-field.service';
import { UpdateFormFieldDto } from './dto/update-form-field.dto';
import { CreateFormFieldDto } from './dto/create-form-field.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { FormFieldQueryOptionsDto } from './dto/form-field-query-options.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { FormFieldBulkUploadRowDto } from './dto/form-field-bulk-upload.dto';
import { formFieldPreprocessRow } from './excel-prepocessor/form-fields-excel-preprocessor.util';
import { Permissions } from '../../rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { ApiResponse } from '@nestjs/swagger';
import { FormFieldDto } from './dto/form-field.dto';
import { FormFieldDropDownDto } from './dto/form-field-drop-down.dto';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { ValidationRulesDto } from './dto/validation-rules.dto';
import { FieldType } from 'src/constants/enums/form-fields.enum';
import { FormFieldWriteService } from './services/form-field-write.service';

@Controller('forms/formfields')
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacModule)
export class FormFieldController {
  constructor(
    private readonly formFieldService: FormFieldService,
    private readonly formFieldWriteService: FormFieldWriteService,
  ) {}

  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_WRITE)
  @Post('bulk-upload/:pageId')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadFormField(
    @TenantConnection() tenantConnection: DataSource,
    @Param('pageId', ParseUUIDPipe) pageId: Uuid,
    @TenantSchema() tenantSchema: string,
    @UploadedFile(
      new ExcelRowsPipe(FormFieldBulkUploadRowDto, {
        preprocessor: formFieldPreprocessRow,
      }),
    )
    validated: ValidatedExcelResultDto<FormFieldBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    return await this.formFieldService.bulkUpsertFormField(
      tenantConnection,
      tenantSchema,
      pageId,
      validated.validRows,
      validated.invalidRows,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_WRITE)
  @Post()
  async createFormField(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createformFieldData: CreateFormFieldDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formFieldWriteService.createFormField(
      tenantConnection,
      user,
      createformFieldData,
    );
  }

  @ApiResponse({ type: FormFieldDto })
  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_READ)
  @Get(':id')
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.formFieldService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_WRITE)
  @Put('/reorder')
  async reOrderForm(
    @TenantConnection() tenantConnection: DataSource,
    @Body() reorderedField: CommonReorderDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formFieldWriteService.reorderFieldsInForm(
      tenantConnection,
      reorderedField,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_WRITE)
  @Put(':id')
  async updateFormField(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateFormField: UpdateFormFieldDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formFieldWriteService.update(
      tenantConnection,
      id,
      updateFormField,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_DELETE)
  @Delete(':id')
  async delete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.formFieldService.deleteFormField(tenantConnection, id);
  }

  @ApiResponse({ type: FormFieldDropDownDto })
  @Get('formId/:formId')
  async getFormFieldsByFormId(
    @TenantConnection() tenantConnection: DataSource,
    @Param('formId', ParseUUIDPipe) formId: Uuid,
    @Query() queryParam: FormFieldQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    return await this.formFieldService.getFormFieldsByFormId(
      tenantConnection,
      formId,
      queryParam,
    );
  }

  @Get('get-field-types')
  async getUserLevelCtas(): Promise<CommonResponseDto> {
    return await this.formFieldService.getFormFieldTypes();
  }

  @ApiResponse({ type: ValidationRulesDto })
  @Get('get-validation-rules')
  async getValidationRules(): Promise<CommonResponseDto> {
    return await this.formFieldService.getValidationRules();
  }
}
