import 'dotenv/config';
import mongoose from 'mongoose';
import { Examination } from '../src/models/Examination.js';
import { Attempt } from '../src/models/Attempt.js';
import { Result } from '../src/models/Result.js';

async function main() {
  await mongoose.connect(process.env.MONGODB_URI!);
  const exam = await Examination.findOne({ publicExamId: 'load-test-exam' }).lean();
  if (!exam) throw new Error('load-test-exam not found');

  const attempts = await Attempt.find({ examinationId: exam._id }).lean();
  const results = await Result.find({ examinationId: exam._id }).lean();

  const dupAttempts = await Attempt.aggregate([
    { $match: { examinationId: exam._id } },
    { $group: { _id: '$studentId', count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
  ]);

  const dupResults = await Result.aggregate([
    { $match: { examinationId: exam._id } },
    { $group: { _id: '$attemptId', count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
  ]);

  console.log({
    totalAttempts: attempts.length,
    totalResults: results.length,
    duplicateAttempts: dupAttempts.length,
    duplicateResults: dupResults.length,
  });

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
