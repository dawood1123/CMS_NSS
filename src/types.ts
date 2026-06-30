/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface FeePayment {
  receiptNo: string;
  studentId: string;
  academicYear: number;
  month: string;
  tuitionFee: number;
  transportFee: number;
  examFee: number;
  totalPaid: number;
  paymentMethod: 'Cash' | 'Bank Transfer' | 'Cheque' | 'Online';
  paymentDate: string;
  remarks?: string;
}

export interface Student {
  id: string;
  name: string;
  fatherName: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  classGrade: string; // e.g. "Grade 1" to "Grade 10"
  section: 'A' | 'B' | 'C';
  studentMobile?: string;
  guardianName: string;
  parentMobile: string;
  parentEmail?: string;
  address: string;
  admissionDate: string;
  photoUrl?: string;
  
  // Paid months lookup table for year 2026
  paidMonths: {
    [key: string]: {
      paid: boolean;
      amountPaid: number;
      receiptNo: string;
      paymentDate: string;
      paymentMethod: string;
    };
  };
}
