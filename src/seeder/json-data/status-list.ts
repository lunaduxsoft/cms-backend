export const statusList = [
  {
    name: 'New',
    descripition:
      'A newly created case that has been reported but has not yet been reviewed or assigned for investigation.',
  },
  {
    name: 'Open',
    descripition:
      'The case has been assigned to an investigator or team, but the actual investigation has not yet started.This may be due to workload management, pending approvals, or initial preparation before active investigation begins.',
  },
  {
    name: 'Under Investigation',
    descripition:
      'The case is actively being investigated. Evidence is being gathered, interviews are being conducted, and the case is progressing toward a resolution.',
  },
  {
    name: 'Closed',
    descripition:
      'The case has been fully investigated, and a final decision or resolution has been reached. No further action is required.',
  },
  {
    name: 'Re-Opened',
    descripition:
      'A previously closed case has been reopened due to new evidence, appeals, or the need for further review.',
  },
];
