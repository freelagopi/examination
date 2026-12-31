import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Examination } from '../src/models/Examination.js';
import { Question } from '../src/models/Question.js';
import { Student } from '../src/models/Student.js';
import { ExamAssignment } from '../src/models/ExamAssignment.js';

async function main() {
  await mongoose.connect(process.env.MONGODB_URI!);

  const exam = await Examination.findOneAndUpdate(
    { publicExamId: 'load-test-exam' },
    {
      title: 'Load Test Mock Examination',
      durationMinutes: 180,
      totalQuestions: 75,
      maximumMarks: 75,
      markingScheme: { correct: 1, wrong: 0, unanswered: 0 },
      status: 'Active',
      linkActive: true,
      publicExamId: 'load-test-exam',
      version: 1,
    },
    { upsert: true, new: true }
  );

  const qOps = [];
  for (let i = 1; i <= 75; i++) {
    const subject = i <= 25 ? 'Mathematics' : i <= 50 ? 'Physics' : 'Chemistry';
    const questionType = (i - 1) % 25 >= 20 ? 'NUMERICAL' : 'MCQ';
    qOps.push({
      updateOne: {
        filter: { examinationId: exam._id, examinationVersion: 1, questionNumber: i },
        update: {
          $set: {
            examinationId: exam._id,
            examinationVersion: 1,
            questionNumber: i,
            subject,
            questionType,
            imageUrl: `/api/questions/image/q${i}.png`,
            options: questionType === 'MCQ' ? ['A', 'B', 'C', 'D'] : [],
            correctAnswer: i === 46 ? 'del' : questionType === 'MCQ' ? 'A' : '15',
            positiveMarks: 1,
            negativeMarks: 0,
            isDeleted: i === 46,
          },
        },
        upsert: true,
      },
    });
  }
  await Question.bulkWrite(qOps, { ordered: false });

  const fixtureList = [];
  const stuOps = [];
  for (let i = 1; i <= 1000; i++) {
    const roll = `LOAD${String(i).padStart(4, '0')}`;
    const fullName = `Load Student ${i}`;
    const phoneNumber = `900000${String(i).padStart(4, '0')}`;
    fixtureList.push({ fullName, rollNumber: roll, phoneNumber });
    stuOps.push({
      updateOne: {
        filter: { rollNumber: roll },
        update: { $set: { fullName, rollNumber: roll, phoneNumber, isActive: true } },
        upsert: true,
      },
    });
  }
  await Student.bulkWrite(stuOps, { ordered: false });

  const docs = await Student.find({ rollNumber: /^LOAD/ }).select('_id fullName rollNumber phoneNumber').lean();
  const hash = await bcrypt.hash('OPEN', 10);
  const assignOps = docs.map((d) => ({
    updateOne: {
      filter: { examinationId: exam._id, studentId: d._id },
      update: {
        $set: {
          accessCodeHash: hash,
          allowedAttempts: 1,
          isEligible: true,
          registeredFullName: d.fullName,
          registeredRollNumber: d.rollNumber,
          registeredPhoneNumber: d.phoneNumber,
          assignedAt: new Date(),
        },
      },
      upsert: true,
    },
  }));
  await ExamAssignment.bulkWrite(assignOps, { ordered: false });

  const fixturePath = path.resolve(process.cwd(), '../performance-tests/fixtures/students.json');
  fs.mkdirSync(path.dirname(fixturePath), { recursive: true });
  fs.writeFileSync(fixturePath, JSON.stringify(fixtureList, null, 2));

  console.log('Seeded 1,000 load-test students and 75 questions for publicExamId=load-test-exam.');
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
