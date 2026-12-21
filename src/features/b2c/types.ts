export interface B2CRow {
  id: number;
  fullName: string;
  registerNumber: string | null;
  isDuplicate: boolean;
  email: string | null;
  phone: string | null;
  organization: string | null;
  department: string | null;
  yearOfStudy: string | null;
  program: string | null;
  paymentStatus: string;
  outreachStatus: string;
}
