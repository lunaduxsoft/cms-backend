import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { FormSubmissionEntity } from '../entities/form-submission.entity';

export function transformSubmissionsToTabularData(
  form: FormEntity,
  submissions: FormSubmissionEntity[],
): {
  columns: string[];
  rows: Record<string, string>[];
} {
  if (!form || !form.pages) {
    return { columns: [], rows: [] };
  }

  const fieldIdToMeta = new Map<
    string,
    { name: string; sequence: number; optionMap: Map<string, string> }
  >();

  for (const page of form.pages) {
    for (const formField of page.formFields ?? []) {
      const optionMap = new Map(
        (formField?.field?.options ?? []).map((opt) => [opt.id, opt.name]),
      );
      fieldIdToMeta.set(formField.id, {
        name: formField.name,
        sequence: formField.sequence_order ?? 0,
        optionMap,
      });
    }
  }

  const sortedFieldMetas = Array.from(fieldIdToMeta.values()).sort(
    (a, b) => a.sequence - b.sequence,
  );
  const sortedColumnNames = sortedFieldMetas.map((meta) => meta.name);

  const rows = submissions.map((formSubmission) => {
    const row: Record<string, string> = {
      form_submission_id: formSubmission.id,
      ...(formSubmission.notice_mapping_id && {
        notice_mapping_id: formSubmission.notice_mapping_id,
      }),
    };

    for (const fieldMeta of sortedFieldMetas) {
      const submission = formSubmission.form_field_submission.find(
        (sub) => fieldIdToMeta.get(sub.form_field_id)?.name === fieldMeta.name,
      );

      if (submission) {
        const value =
          (fieldMeta.optionMap.get(submission.rawValue) ||
            submission.rawValue) ??
          submission.form_field_submission_attachments
            ?.map((att) => att.filename)
            ?.join(', ');
        row[fieldMeta.name] = value;
      } else {
        row[fieldMeta.name] = ''; // optional: leave empty if not filled
      }
    }

    return row;
  });

  return {
    columns: sortedColumnNames,
    rows,
  };
}
