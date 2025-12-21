import { Injectable } from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { FormSubmissionEntity } from '../../entities/form-submission.entity';

@Injectable()
export class FormSubmissionTransformer {
  mapFormSubmission(formSubmission: FormSubmissionEntity) {
    const { form } = formSubmission;
    const submissions = formSubmission.form_field_submission;

    const transformedForm = {
      form_submission_id: formSubmission.id,
      ...form,
      pages: form.pages.map((page) => ({
        ...page,
        formFields: page.formFields.map((field) => {
          // Find the submission for this field id
          const submission = submissions.find(
            (sub) => sub.form_field_id === field.id,
          );

          return {
            ...field,
            submittedValue: submission?.rawValue ?? null,
            attachments:
              submission?.form_field_submission_attachments?.map((a) => ({
                ...a,
              })) ?? [],
          };
        }),
      })),
    };

    return transformedForm;
  }
}
