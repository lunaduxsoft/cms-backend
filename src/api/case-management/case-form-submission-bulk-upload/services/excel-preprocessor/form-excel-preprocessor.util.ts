import { plainToInstance } from 'class-transformer';
import { FormFieldRowDto } from '../../dto/case-form-submission-row.dto';

export const formSubmissionPreprocessor = (row: any, rowNumber: number) => {
  const formFields = Object.keys(row).map((fieldKey) =>
    plainToInstance(FormFieldRowDto, {
      formField_name: fieldKey.trim(),
      rawValue: row[fieldKey],
    }),
  );

  return {
    formFields,
    rowNumber,
  };
};
