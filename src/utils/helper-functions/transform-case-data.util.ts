import { CreateCaseDto } from 'src/api/case-management/case/dto/create-case.dto';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { FormInputInterface } from 'src/common/interface/form-input.interface';

export function transformCaseInput(
  caseInput: CreateCaseDto,
): FormInputInterface {
  const input: FormInputInterface = {};

  for (const { level_hierarchy_id, entity_id } of caseInput.entity_hierarchy) {
    input[String(level_hierarchy_id)] = entity_id;
  }

  input['product_type_id'] = caseInput.product_type_id;

  for (const field of caseInput.form_data.formFields) {
    input[field.form_field_id] = field.rawValue;
  }

  return input;
}

export function transformCaseData(caseData: CaseEntity): FormInputInterface {
  const input: FormInputInterface = {};

  for (const {
    level_hierarchy_id,
    entity_id,
  } of caseData.entity_hierarchy_mapping) {
    input[String(level_hierarchy_id)] = entity_id;
  }

  input['product_type_id'] = caseData.product_type_id;

  for (const submission of caseData.form_submission) {
    for (const formField of submission.form_field_submission) {
      input[formField.form_field_id] = formField.rawValue;
    }
  }

  return input;
}
