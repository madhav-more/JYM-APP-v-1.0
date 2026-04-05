import xlsx from 'xlsx';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { Employee } from '../models/Employee.model.js';
import { connectDB } from '../config/db.js';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to convert Excel serial date to JS Date
const excelDateToJSDate = (serial) => {
    if (!serial || serial === 'NULL' || serial === '-') return null;
    if (typeof serial === 'string') {
        const d = new Date(serial);
        return isNaN(d.getTime()) ? null : d;
    }
    // Excel base date is Dec 30, 1899
    const date = new Date(Math.round((serial - 25569) * 86400 * 1000));
    return isNaN(date.getTime()) ? null : date;
};

// Helper to clean strings
const cleanStr = (val) => {
    if (val === undefined || val === null || val === 'NULL' || val === '-' || val === 'null' || val === '0') return undefined; // '0' for IFSC etc if it's numeric 0 but meant to be string
    return String(val).trim();
};

// Helper to map 0/1 to Boolean
const toBool = (val) => {
    if (val === 1 || val === '1' || val === true || val === 'true') return true;
    return false;
};

const seedEmployees = async () => {
    try {
        await connectDB();

        const filePath = path.join(__dirname, '..', 'employees.xlsx');
        const workbook = xlsx.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = xlsx.utils.sheet_to_json(worksheet);

        logger.info(`Found ${data.length} employees in Excel.`);

        let insertedCount = 0;
        let skippedCount = 0;

        for (const row of data) {
            const employeeCode = cleanStr(row.EmployeeCode);
            if (!employeeCode) {
                logger.warn('Skipping row with missing EmployeeCode');
                skippedCount++;
                continue;
            }

            const existing = await Employee.findOne({ employeeCode });
            if (existing) {
                logger.info(`Employee ${employeeCode} already exists, skipping.`);
                skippedCount++;
                continue;
            }

            const employeeData = {
                employeeCode: employeeCode,
                password: cleanStr(row.Password) || '123456', // Default password if missing
                role: cleanStr(row.Role) || 'Employee',
                status: cleanStr(row.Status) || 'Active',
                name: cleanStr(row.Name),
                email: cleanStr(row.Email),
                mobileNumber: cleanStr(row.MobileNumber),
                alternateMobileNumber: cleanStr(row.AlternateMobileNumber),
                gender: cleanStr(row.Gender),
                dateOfBirth: excelDateToJSDate(row.DOB_Date),
                maritalStatus: cleanStr(row.MaritalStatus),
                
                // Address & Personal
                fatherName: cleanStr(row.FatherName),
                motherName: cleanStr(row.MotherName),
                currentAddress: cleanStr(row.Address),
                permanentAddress: cleanStr(row.PermanentAddress),
                district: cleanStr(row.District),
                state: cleanStr(row.State),
                pincode: cleanStr(row.Pincode),

                // Job
                joiningDate: excelDateToJSDate(row.JoiningDate),
                department: cleanStr(row.Department),
                position: cleanStr(row.Position),
                salary: Number(row.Salary) || 0,
                reportingManager: cleanStr(row.ReportingManager),
                
                // Experience
                experienceType: cleanStr(row.ExperienceType),
                totalExperienceYears: Number(row.TotalExperienceYears) || 0,
                lastCompanyName: cleanStr(row.LastCompanyName),
                
                // Education
                hscPercent: Number(row.HSCPercent) || 0,
                graduationCourse: cleanStr(row.GraduationCourse),
                graduationPercent: Number(row.GraduationPercent) || 0,
                postGraduationCourse: cleanStr(row.PostGraduationCourse),
                postGraduationPercent: Number(row.PostGraduationPercent) || 0,

                // Bank
                accountHolderName: cleanStr(row.AccountHolderName),
                bankName: cleanStr(row.BankName),
                accountNumber: cleanStr(row.AccountNumber),
                ifsc: cleanStr(row.IFSC),
                branch: cleanStr(row.Branch),
                bankVerified: toBool(row.BankVerified),

                // Documents & Vertification
                aadhaarNumber: cleanStr(row.AadhaarNumber),
                panNumber: cleanStr(row.PanNumber),
                aadhaarVerified: toBool(row.AadhaarVerified),
                panVerified: toBool(row.PanVerified),
                
                // Emergency
                emergencyContactName: cleanStr(row.EmergencyContactName),
                emergencyContactRelationship: cleanStr(row.EmergencyContactRelationship),
                emergencyContactMobile: cleanStr(row.EmergencyContactMobile),
                emergencyContactAddress: cleanStr(row.EmergencyContactAddress),

                // Health
                hasDisease: cleanStr(row.HasDisease) === 'Yes' ? 'Yes' : 'No',
                diseaseName: cleanStr(row.DiseaseName),
                diseaseType: cleanStr(row.DiseaseType),
                diseaseSince: cleanStr(row.DiseaseSince),
                medicinesRequired: cleanStr(row.MedicinesRequired),
                doctorName: cleanStr(row.DoctorName),
                doctorContact: cleanStr(row.DoctorContact),

                // Balances
                compOffBalance: Number(row.CompOffBalance) || 0,
                lastWorkingDate: excelDateToJSDate(row.LastWorkingDate),
            };

            // Remove undefined fields to let defaults work
            Object.keys(employeeData).forEach(key => employeeData[key] === undefined && delete employeeData[key]);

            try {
                await Employee.create(employeeData);
                insertedCount++;
            } catch (err) {
                logger.error(`Error inserting employee ${employeeCode}: ${err.message}`);
            }
        }

        logger.info(`Seeding completed. Inserted: ${insertedCount}, Skipped: ${skippedCount}`);
        process.exit(0);
    } catch (error) {
        logger.error(`Seeding failed: ${error.message}`);
        process.exit(1);
    }
};

seedEmployees();
