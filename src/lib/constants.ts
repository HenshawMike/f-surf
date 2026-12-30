// Provisional lists for Phase 1 onboarding.
// Replace with the official Arthur Jarvis University department & level list before launch (see RISK_REGISTER.md).
export const DEPARTMENT_OPTIONS = [
  { id: 'computer-science', label: 'Computer Science' },
  { id: 'accounting', label: 'Accounting' },
  { id: 'business-administration', label: 'Business Administration' },
  { id: 'economics', label: 'Economics' },
  { id: 'mass-communication', label: 'Mass Communication' },
  { id: 'microbiology', label: 'Microbiology' },
  { id: 'biochemistry', label: 'Biochemistry' },
  { id: 'law', label: 'Law' },
  { id: 'nursing-science', label: 'Nursing Science' },
  { id: 'other', label: 'Other department' },
] as const;

export const STUDENT_LEVEL_OPTIONS = [
  { id: '100', label: '100 Level' },
  { id: '200', label: '200 Level' },
  { id: '300', label: '300 Level' },
  { id: '400', label: '400 Level' },
  { id: '500', label: '500 Level' },
  { id: 'pg', label: 'Postgraduate' },
] as const;
