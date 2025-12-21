import { CreateRequestDto } from 'src/api/request-management/request/dto/create-request.dto';
import { RequestEntity } from 'src/api/request-management/request/entities/request.entity';
import { FormInputInterface } from 'src/common/interface/form-input.interface';

export function transformRequestInput(
  requestInput: CreateRequestDto,
): FormInputInterface {
  const input: FormInputInterface = {};

  input['form_type_id'] = requestInput.form_type_id;

  for (const field of requestInput.formData.formFields) {
    input[field.form_field_id] = field.rawValue;
  }

  return input;
}

export function transformRequestData(
  requestData: RequestEntity,
): FormInputInterface {
  const input: FormInputInterface = {};

  input['form_type_id'] = requestData.form_type_id;

  for (const submission of requestData.form_submission) {
    for (const formField of submission.form_field_submission) {
      input[formField.form_field_id] = formField.rawValue;
    }
  }

  return input;
}
