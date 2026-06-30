/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Student, FeePayment } from './types';

export const ALL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

export const INITIAL_STUDENTS: Student[] = [
  {
    id: 'STU-2026-001',
    name: 'Muhammad Ali Khan',
    fatherName: 'Sajid Ali Khan',
    dateOfBirth: '2015-04-12',
    gender: 'Male',
    classGrade: 'Grade 5',
    section: 'A',
    studentMobile: '',
    guardianName: 'Sajid Ali Khan',
    parentMobile: '03001234567',
    parentEmail: 'sajid.khan@gmail.com',
    address: 'House 42, Street 5, Sector F-11, Islamabad',
    admissionDate: '2022-03-15',
    paidMonths: {
      'January': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-001', paymentDate: '2026-01-05', paymentMethod: 'Cash' },
      'February': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-025', paymentDate: '2026-02-04', paymentMethod: 'Cash' },
      'March': { paid: true, amountPaid: 5500, receiptNo: 'RCP-2026-048', paymentDate: '2026-03-05', paymentMethod: 'Cash' },
      'April': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-072', paymentDate: '2026-04-06', paymentMethod: 'Bank Transfer' }
    }
  },
  {
    id: 'STU-2026-002',
    name: 'Fatima Zahra',
    fatherName: 'Syed Amjad Hussain',
    dateOfBirth: '2016-08-22',
    gender: 'Female',
    classGrade: 'Grade 4',
    section: 'B',
    studentMobile: '',
    guardianName: 'Syed Amjad Hussain',
    parentMobile: '03219876543',
    parentEmail: 'amjad.hussain@yahoo.com',
    address: 'Apartment 3B, Gulberg Heights, Lahore',
    admissionDate: '2023-04-10',
    paidMonths: {
      'January': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-002', paymentDate: '2026-01-07', paymentMethod: 'Cash' },
      'February': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-026', paymentDate: '2026-02-05', paymentMethod: 'Online' },
      'March': { paid: true, amountPaid: 4300, receiptNo: 'RCP-2026-049', paymentDate: '2026-03-04', paymentMethod: 'Online' },
      'April': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-073', paymentDate: '2026-04-05', paymentMethod: 'Cash' }
    }
  },
  {
    id: 'STU-2026-003',
    name: 'Muhammad Ahmed Shah',
    fatherName: 'Adnan Ahmed Shah',
    dateOfBirth: '2014-01-30',
    gender: 'Male',
    classGrade: 'Grade 6',
    section: 'A',
    studentMobile: '03451122334',
    guardianName: 'Adnan Ahmed Shah',
    parentMobile: '03335558822',
    parentEmail: 'adnan.shah@hotmail.com',
    address: 'Flat 12, Block C, Clifton View, Karachi',
    admissionDate: '2021-08-14',
    paidMonths: {
      'January': { paid: true, amountPaid: 5500, receiptNo: 'RCP-2026-003', paymentDate: '2026-01-10', paymentMethod: 'Bank Transfer' },
      'February': { paid: true, amountPaid: 5500, receiptNo: 'RCP-2026-027', paymentDate: '2026-02-10', paymentMethod: 'Cheque' },
      'March': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-050', paymentDate: '2026-03-12', paymentMethod: 'Bank Transfer' },
      'April': { paid: true, amountPaid: 5500, receiptNo: 'RCP-2026-074', paymentDate: '2026-04-10', paymentMethod: 'Bank Transfer' }
    }
  },
  {
    id: 'STU-2026-004',
    name: 'Aisha Bibi',
    fatherName: 'Muhammad Sadiq',
    dateOfBirth: '2013-11-05',
    gender: 'Female',
    classGrade: 'Grade 7',
    section: 'C',
    studentMobile: '',
    guardianName: 'Muhammad Sadiq',
    parentMobile: '03014445556',
    parentEmail: '',
    address: 'Mohallah Jinnah Abad, Peshawar',
    admissionDate: '2020-09-01',
    paidMonths: {
      'January': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-004', paymentDate: '2026-01-08', paymentMethod: 'Cash' },
      'February': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-028', paymentDate: '2026-02-08', paymentMethod: 'Cash' },
      'March': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-051', paymentDate: '2026-03-10', paymentMethod: 'Cash' },
      'April': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-075', paymentDate: '2026-04-08', paymentMethod: 'Cash' }
    }
  },
  {
    id: 'STU-2026-005',
    name: 'Hamza Yousaf',
    fatherName: 'Yousaf Masih',
    dateOfBirth: '2012-05-18',
    gender: 'Male',
    classGrade: 'Grade 8',
    section: 'A',
    studentMobile: '03159988776',
    guardianName: 'Yousaf Masih',
    parentMobile: '03125556677',
    parentEmail: 'yousaf.masih@gmail.com',
    address: 'Christian Colony, Bahawalpur Road, Multan',
    admissionDate: '2019-04-01',
    paidMonths: {
      'January': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-005', paymentDate: '2026-01-04', paymentMethod: 'Cash' },
      'February': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-029', paymentDate: '2026-02-04', paymentMethod: 'Cash' },
      'March': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-052', paymentDate: '2026-03-05', paymentMethod: 'Cash' },
      'April': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-076', paymentDate: '2026-04-05', paymentMethod: 'Cash' }
    }
  },
  {
    id: 'STU-2026-006',
    name: 'Zainab Jamil',
    fatherName: 'Jamil Akhter',
    dateOfBirth: '2017-09-14',
    gender: 'Female',
    classGrade: 'Grade 3',
    section: 'B',
    studentMobile: '',
    guardianName: 'Jamil Akhter',
    parentMobile: '03423334445',
    parentEmail: 'jamil.akhter@gmail.com',
    address: 'Samanabad Block A, Lahore',
    admissionDate: '2024-03-10',
    paidMonths: {
      'January': { paid: true, amountPaid: 5500, receiptNo: 'RCP-2026-006', paymentDate: '2026-01-05', paymentMethod: 'Online' },
      'February': { paid: true, amountPaid: 5500, receiptNo: 'RCP-2026-030', paymentDate: '2026-02-05', paymentMethod: 'Online' },
      'March': { paid: true, amountPaid: 5500, receiptNo: 'RCP-2026-053', paymentDate: '2026-03-05', paymentMethod: 'Online' },
      'April': { paid: true, amountPaid: 5500, receiptNo: 'RCP-2026-077', paymentDate: '2026-04-05', paymentMethod: 'Online' }
    }
  },
  {
    id: 'STU-2026-007',
    name: 'Bilal Siddiqui',
    fatherName: 'Tariq Siddiqui',
    dateOfBirth: '2011-02-28',
    gender: 'Male',
    classGrade: 'Grade 9',
    section: 'A',
    studentMobile: '03005554441',
    guardianName: 'Tariq Siddiqui',
    parentMobile: '03009998887',
    parentEmail: 't.siddiqui@siddiquigroup.com',
    address: 'Defence Phase 6, Karachi',
    admissionDate: '2018-09-05',
    paidMonths: {
      'January': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-007', paymentDate: '2026-01-12', paymentMethod: 'Cheque' },
      'February': { paid: true, amountPaid: 4300, receiptNo: 'RCP-2026-031', paymentDate: '2026-02-12', paymentMethod: 'Cheque' },
      'March': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-054', paymentDate: '2026-03-12', paymentMethod: 'Cheque' },
      'April': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-078', paymentDate: '2026-04-12', paymentMethod: 'Cheque' }
    }
  },
  {
    id: 'STU-2026-008',
    name: 'Sana Malik',
    fatherName: 'Malik Jahangir',
    dateOfBirth: '2010-07-07',
    gender: 'Female',
    classGrade: 'Grade 10',
    section: 'A',
    studentMobile: '03214455667',
    guardianName: 'Malik Jahangir',
    parentMobile: '03218889994',
    parentEmail: 'jahangir.malik@outlook.com',
    address: 'Satellite Town, Rawalpindi',
    admissionDate: '2017-04-15',
    paidMonths: {
      'January': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-008', paymentDate: '2026-01-09', paymentMethod: 'Cash' },
      'February': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-032', paymentDate: '2026-02-09', paymentMethod: 'Cash' },
      'March': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-055', paymentDate: '2026-03-09', paymentMethod: 'Cash' },
      'April': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-079', paymentDate: '2026-04-09', paymentMethod: 'Cash' }
    }
  },
  {
    id: 'STU-2026-009',
    name: 'Usman Tariq',
    fatherName: 'Tariq Mehmood',
    dateOfBirth: '2018-10-10',
    gender: 'Male',
    classGrade: 'Grade 1',
    section: 'C',
    studentMobile: '',
    guardianName: 'Tariq Mehmood',
    parentMobile: '03348887776',
    parentEmail: '',
    address: 'Mohallah Shahnawaz, Faisalabad',
    admissionDate: '2025-04-05',
    paidMonths: {
      'January': { paid: true, amountPaid: 5500, receiptNo: 'RCP-2026-009', paymentDate: '2026-01-05', paymentMethod: 'Cash' },
      'February': { paid: true, amountPaid: 5500, receiptNo: 'RCP-2026-033', paymentDate: '2026-02-05', paymentMethod: 'Cash' },
      'March': { paid: true, amountPaid: 5500, receiptNo: 'RCP-2026-056', paymentDate: '2026-03-05', paymentMethod: 'Cash' },
      'April': { paid: true, amountPaid: 5500, receiptNo: 'RCP-2026-080', paymentDate: '2026-04-05', paymentMethod: 'Cash' }
    }
  },
  {
    id: 'STU-2026-010',
    name: 'Maryam Nawaz',
    fatherName: 'Nawaz Shareef Bhatti',
    dateOfBirth: '2017-03-15',
    gender: 'Female',
    classGrade: 'Grade 2',
    section: 'A',
    studentMobile: '',
    guardianName: 'Nawaz Shareef Bhatti',
    parentMobile: '03004445551',
    parentEmail: 'nawaz.bhatti@gmail.com',
    address: 'Kot Lakhpat, Lahore',
    admissionDate: '2024-04-01',
    paidMonths: {
      'January': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-010', paymentDate: '2026-01-11', paymentMethod: 'Cash' },
      'February': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-034', paymentDate: '2026-02-11', paymentMethod: 'Cash' },
      'March': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-057', paymentDate: '2026-03-11', paymentMethod: 'Cash' },
      'April': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-081', paymentDate: '2026-04-11', paymentMethod: 'Cash' }
    }
  },
  {
    id: 'STU-2026-011',
    name: 'Shahzad Iqbal',
    fatherName: 'Zafar Iqbal',
    dateOfBirth: '2013-05-14',
    gender: 'Male',
    classGrade: 'Grade 7',
    section: 'B',
    studentMobile: '',
    guardianName: 'Zafar Iqbal',
    parentMobile: '03212345678',
    parentEmail: 'zafar.iqbal@yahoo.com',
    address: 'Saddar Bazar, Peshawar Cantt',
    admissionDate: '2021-04-01',
    paidMonths: {
      'January': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-011', paymentDate: '2026-01-05', paymentMethod: 'Bank Transfer' },
      'February': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-035', paymentDate: '2026-02-05', paymentMethod: 'Bank Transfer' },
      'March': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-058', paymentDate: '2026-03-05', paymentMethod: 'Bank Transfer' },
      'April': { paid: true, amountPaid: 4700, receiptNo: 'RCP-2026-082', paymentDate: '2026-04-05', paymentMethod: 'Bank Transfer' }
    }
  },
  {
    id: 'STU-2026-012',
    name: 'Hina Rasheed',
    fatherName: 'Rasheed Ahmed',
    dateOfBirth: '2010-12-12',
    gender: 'Female',
    classGrade: 'Grade 10',
    section: 'B',
    studentMobile: '03419998887',
    guardianName: 'Rasheed Ahmed',
    parentMobile: '03417776665',
    parentEmail: 'rasheed.ahmed@gmail.com',
    address: 'Samanabad Town, Lahore',
    admissionDate: '2017-09-01',
    paidMonths: {
      'January': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-012', paymentDate: '2026-01-10', paymentMethod: 'Cash' },
      'February': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-036', paymentDate: '2026-02-10', paymentMethod: 'Cash' },
      'March': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-059', paymentDate: '2026-03-10', paymentMethod: 'Cash' },
      'April': { paid: true, amountPaid: 3500, receiptNo: 'RCP-2026-083', paymentDate: '2026-04-10', paymentMethod: 'Cash' }
    }
  }
];

export const INITIAL_ALL_PAYMENTS: FeePayment[] = [];

// Initialize starting payments for default paid months
INITIAL_STUDENTS.forEach(student => {
  Object.keys(student.paidMonths).forEach(month => {
    const record = student.paidMonths[month];
    
    // De-construct total paid into tuition, transport, exam (approximate)
    let tuition = 3500;
    let transport = 0;
    let exam = 0;
    
    if (record.amountPaid === 4700) {
      transport = 1200;
    } else if (record.amountPaid === 5500) {
      transport = 1200;
      exam = 800;
    } else if (record.amountPaid === 4300) {
      exam = 800;
    }
    
    INITIAL_ALL_PAYMENTS.push({
      receiptNo: record.receiptNo,
      studentId: student.id,
      academicYear: 2026,
      month: month,
      tuitionFee: tuition,
      transportFee: transport,
      examFee: exam,
      totalPaid: record.amountPaid,
      paymentMethod: record.paymentMethod as any,
      paymentDate: record.paymentDate
    });
  });
});
