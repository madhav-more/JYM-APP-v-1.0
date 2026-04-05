import xlsx from 'xlsx';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { Attendance } from '../models/Attendance.model.js';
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
    const date = new Date(Math.round((serial - 25569) * 86400 * 1000));
    return isNaN(date.getTime()) ? null : date;
};

const normalizeDate = (serial) => {
    const d = excelDateToJSDate(serial);
    if (!d) return null;
    d.setHours(0, 0, 0, 0);
    return d;
};

const cleanStr = (val) => {
    if (val === undefined || val === null || val === 'NULL' || val === '-' || val === 'null' || val === '0') return undefined;
    return String(val).trim();
};

const toBool = (val) => {
    if (val === 1 || val === '1' || val === true || val === 'true') return true;
    return false;
};

const seedAttendance = async () => {
    try {
        await connectDB();

        const filePath = path.join(__dirname, '..', 'attendance.xlsx');
        const workbook = xlsx.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = xlsx.utils.sheet_to_json(worksheet);

        logger.info(`Found ${data.length} attendance records in Excel.`);

        // Cache employees
        const employees = await Employee.find({}, { _id: 1, employeeCode: 1, name: 1 });
        const employeeMap = new Map();
        employees.forEach(emp => {
            employeeMap.set(emp.employeeCode.toUpperCase(), {
                id: emp._id,
                name: emp.name
            });
        });

        // Cache existing attendance records (deduplication)
        logger.info('Fetching existing attendance records for deduplication...');
        const existingRecords = await Attendance.find({}, { employeeCode: 1, date: 1 }).lean();
        const existingSet = new Set(existingRecords.map(r => `${r.employeeCode}_${r.date.toISOString()}`));
        logger.info(`Found ${existingSet.size} existing records in DB.`);

        const toInsert = [];
        let skippedCount = 0;

        for (const row of data) {
            const employeeCode = cleanStr(row.Emp_Code)?.toUpperCase();
            const date = normalizeDate(row.Date);

            if (!employeeCode || !date) {
                skippedCount++;
                continue;
            }

            const key = `${employeeCode}_${date.toISOString()}`;
            if (existingSet.has(key)) {
                skippedCount++;
                continue;
            }

            const empInfo = employeeMap.get(employeeCode);
            if (!empInfo) {
                skippedCount++;
                continue;
            }

            const attendanceData = {
                employeeId: empInfo.id,
                employeeCode: employeeCode,
                employeeName: empInfo.name,
                date: date,
                inTime: excelDateToJSDate(row.InTime),
                outTime: excelDateToJSDate(row.OutTime),
                status: cleanStr(row.Status) || 'P',
                totalHours: Number(row.Total_Hours) || 0,
                isLate: toBool(row.IsLate),
                lateMinutes: Number(row.LateMinutes) || 0,
                isGeoAttendance: toBool(row.IsGeoAttendance),
                checkInLatitude: row.CheckInLatitude !== 'NULL' ? Number(row.CheckInLatitude) : undefined,
                checkInLongitude: row.CheckInLongitude !== 'NULL' ? Number(row.CheckInLongitude) : undefined,
                checkOutLatitude: row.CheckOutLatitude !== 'NULL' ? Number(row.CheckOutLatitude) : undefined,
                checkOutLongitude: row.CheckOutLongitude !== 'NULL' ? Number(row.CheckOutLongitude) : undefined,
                correctionRequested: toBool(row.CorrectionRequested),
                correctionStatus: cleanStr(row.CorrectionStatus) || 'None',
                isCompOffCredited: toBool(row.IsCompOffCredited),
            };

            // Remove undefined fields
            Object.keys(attendanceData).forEach(key => attendanceData[key] === undefined && delete attendanceData[key]);
            
            toInsert.push(attendanceData);
            // Add to set to prevent duplicates within the Excel itself
            existingSet.add(key);
        }

        logger.info(`Found ${toInsert.length} new records to insert. Skipping ${skippedCount} existing/invalid records.`);

        // Bulk insert in chunks
        const chunkSize = 1000;
        let insertedCount = 0;
        for (let i = 0; i < toInsert.length; i += chunkSize) {
            const chunk = toInsert.slice(i, i + chunkSize);
            await Attendance.insertMany(chunk, { ordered: false });
            insertedCount += chunk.length;
            logger.info(`Inserted ${insertedCount} / ${toInsert.length} records...`);
        }

        logger.info(`Seeding completed successfully. Total inserted: ${insertedCount}`);
        process.exit(0);
    } catch (error) {
        logger.error(`Seeding failed: ${error.message}`);
        process.exit(1);
    }
};

seedAttendance();
