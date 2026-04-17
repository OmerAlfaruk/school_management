import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Assessment, AssessmentDocument,
  Submission, SubmissionDocument,
  GradeConfig, GradeConfigDocument,
} from './schemas/assessment.schema';
import { AssessmentType, ExamType, AssessmentStatus, SubmissionStatus } from '@sms/shared';
import { PaginationDto, buildPaginationMeta } from '../../common/dto/pagination.dto';
import { JwtPayload } from '../../common/decorators/current-user.decorator';

export interface SubjectScore {
  subjectId: string;
  examScore: number | null;
  assignmentScore: number | null;
  quizScore: number | null;
  subjectTotal: number;
  passed: boolean;
}

function avg(scores: number[]): number {
  if (!scores.length) return 0;
  return scores.reduce((s, v) => s + v, 0) / scores.length;
}

function normalise(marks: number, maxMarks: number): number {
  return Math.round((marks / maxMarks) * 100 * 10) / 10;
}

@Injectable()
export class AssessmentsService {
  constructor(
    @InjectModel(Assessment.name) private assessmentModel: Model<AssessmentDocument>,
    @InjectModel(Submission.name) private submissionModel: Model<SubmissionDocument>,
    @InjectModel(GradeConfig.name) private gradeConfigModel: Model<GradeConfigDocument>,
  ) {}

  /* ─── GRADE CONFIG ──────────────────────────────────────── */

  async upsertGradeConfig(dto: {
    branchId: string;
    academicYear: string;
    weights?: { exam: number; assignment: number; quiz: number };
    passingScore?: number;
  }) {
    if (dto.weights) {
      const total = dto.weights.exam + dto.weights.assignment + dto.weights.quiz;
      if (total !== 100) throw new BadRequestException(`Weights must sum to 100, got ${total}`);
    }
    return this.gradeConfigModel.findOneAndUpdate(
      { branchId: dto.branchId, academicYear: dto.academicYear },
      { $set: dto },
      { upsert: true, new: true },
    );
  }

  async getGradeConfig(branchId: string, academicYear: string) {
    return this.gradeConfigModel.findOne({ branchId, academicYear }).lean();
  }

  /* ─── ASSESSMENTS CRUD ──────────────────────────────────── */

  async create(dto: {
    branchId: string; classId: string; subjectId: string; createdBy: string;
    type: AssessmentType; examType?: ExamType;
    title: string; term: string; academicYear: string;
    dueDate: string; maxMarks: number; passingMarks: number; description?: string;
  }) {
    if (dto.type === AssessmentType.EXAM && !dto.examType) {
      throw new BadRequestException('examType (test | mid | final) is required when type is exam');
    }
    return this.assessmentModel.create({ ...dto, dueDate: new Date(dto.dueDate) });
  }

  async findAll(user: JwtPayload, pagination: PaginationDto, filters: {
    classId?: string; subjectId?: string; type?: AssessmentType; examType?: ExamType;
    term?: string; academicYear?: string;
  }) {
    const { page, limit } = pagination;
    const filter: Record<string, unknown> = { isDeleted: false };
    if (user.branchId) filter['branchId'] = user.branchId;
    Object.entries(filters).forEach(([k, v]) => { if (v) filter[k] = v; });

    const [data, total] = await Promise.all([
      this.assessmentModel.find(filter)
        .populate('classId', 'name section')
        .populate('subjectId', 'name code')
        .sort({ dueDate: 1 })
        .skip((page - 1) * limit).limit(limit).lean(),
      this.assessmentModel.countDocuments(filter),
    ]);
    return { data, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOne(id: string) {
    const a = await this.assessmentModel.findById(id).populate('classId subjectId createdBy').lean();
    if (!a) throw new NotFoundException('Assessment not found');
    return a;
  }

  async update(id: string, dto: Partial<Assessment>) {
    const a = await this.assessmentModel.findByIdAndUpdate(id, dto, { new: true }).lean();
    if (!a) throw new NotFoundException('Assessment not found');
    return a;
  }

  async publish(id: string) {
    return this.assessmentModel.findByIdAndUpdate(id, { status: AssessmentStatus.PUBLISHED }, { new: true }).lean();
  }

  async remove(id: string) {
    await this.assessmentModel.findByIdAndUpdate(id, { isDeleted: true });
    return { message: 'Assessment deleted' };
  }

  /* ─── GRADING ───────────────────────────────────────────── */

  async gradeSubmission(dto: {
    assessmentId: string; studentId: string;
    marksObtained: number; feedback?: string; gradedBy: string;
  }) {
    const assessment = await this.assessmentModel.findById(dto.assessmentId);
    if (!assessment) throw new NotFoundException('Assessment not found');
    if (dto.marksObtained > assessment.maxMarks) {
      throw new BadRequestException(`Marks ${dto.marksObtained} exceed max ${assessment.maxMarks}`);
    }
    const scoreOutOf100 = normalise(dto.marksObtained, assessment.maxMarks);
    return this.submissionModel.findOneAndUpdate(
      { assessmentId: dto.assessmentId, studentId: dto.studentId },
      {
        $set: {
          marksObtained: dto.marksObtained,
          scoreOutOf100,
          feedback: dto.feedback,
          gradedBy: dto.gradedBy,
          gradedAt: new Date(),
          status: SubmissionStatus.GRADED,
          submittedAt: new Date(),
        },
      },
      { upsert: true, new: true },
    );
  }

  async bulkGrade(
    assessmentId: string,
    results: Array<{ studentId: string; marksObtained: number; feedback?: string }>,
    gradedBy: string,
  ) {
    await Promise.all(results.map((r) => this.gradeSubmission({ assessmentId, ...r, gradedBy })));
    return { message: `${results.length} submissions graded` };
  }

  /* ─── TERM REPORT CARD ──────────────────────────────────── */
  // Each subject scored out of 100 via weighted average of exam/assignment/quiz
  // Exam sub-types (test/mid/final) are averaged together as one "exam" score
  // Term average = average of all subject totals
  // Class rank = position by term average

  async getTermReportCard(studentId: string, classId: string, term: string, academicYear: string) {
    const branchDoc = await this.assessmentModel.findOne({ classId, term, academicYear }).lean();
    const branchId = branchDoc?.branchId?.toString();
    const config = branchId ? await this.gradeConfigModel.findOne({ branchId, academicYear }).lean() : null;
    const weights = config?.weights ?? { exam: 60, assignment: 25, quiz: 15 };
    const passingScore = config?.passingScore ?? 50;

    const assessments = await this.assessmentModel.find({
      classId, term, academicYear,
      status: AssessmentStatus.PUBLISHED,
      isDeleted: false,
    }).lean();

    if (!assessments.length) {
      return { studentId, classId, term, academicYear, subjects: [], totalMarks: 0, average: 0, classRank: null, passed: false };
    }

    const submissions = await this.submissionModel.find({
      assessmentId: { $in: assessments.map((a) => a._id) },
      studentId,
      status: SubmissionStatus.GRADED,
    }).lean();

    const subjectIds = [...new Set(assessments.map((a) => a.subjectId.toString()))];

    const subjectScores: SubjectScore[] = subjectIds.map((subjectId) => {
      const subjectAssessments = assessments.filter((a) => a.subjectId.toString() === subjectId);

      const getTypeScores = (type: AssessmentType) =>
        subjectAssessments
          .filter((a) => a.type === type)
          .map((a) => {
            const sub = submissions.find((s) => s.assessmentId.toString() === a._id.toString());
            return sub?.scoreOutOf100 ?? null;
          })
          .filter((s): s is number => s !== null);

      // All exam sub-types (test, mid, final) are averaged together
      const examScores = getTypeScores(AssessmentType.EXAM);
      const assignScores = getTypeScores(AssessmentType.ASSIGNMENT);
      const quizScores = getTypeScores(AssessmentType.QUIZ);

      const examAvg = examScores.length ? avg(examScores) : null;
      const assignAvg = assignScores.length ? avg(assignScores) : null;
      const quizAvg = quizScores.length ? avg(quizScores) : null;

      let totalWeight = 0;
      let weightedSum = 0;
      if (examAvg !== null) { weightedSum += examAvg * weights.exam; totalWeight += weights.exam; }
      if (assignAvg !== null) { weightedSum += assignAvg * weights.assignment; totalWeight += weights.assignment; }
      if (quizAvg !== null) { weightedSum += quizAvg * weights.quiz; totalWeight += weights.quiz; }

      const subjectTotal = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 10) / 10 : 0;

      return {
        subjectId,
        examScore: examAvg !== null ? Math.round(examAvg * 10) / 10 : null,
        assignmentScore: assignAvg !== null ? Math.round(assignAvg * 10) / 10 : null,
        quizScore: quizAvg !== null ? Math.round(quizAvg * 10) / 10 : null,
        subjectTotal,
        passed: subjectTotal >= passingScore,
      };
    });

    const totalMarks = Math.round(subjectScores.reduce((s, sub) => s + sub.subjectTotal, 0) * 10) / 10;
    const average = subjectScores.length ? Math.round((totalMarks / subjectScores.length) * 10) / 10 : 0;
    const classRank = await this._getClassRank(studentId, classId, term, academicYear);

    return { studentId, classId, term, academicYear, subjects: subjectScores, totalMarks, average, classRank, passed: average >= passingScore };
  }

  /* ─── CUMULATIVE REPORT ─────────────────────────────────── */

  async getCumulativeReport(studentId: string, classId: string, academicYear: string): Promise<{
    studentId: string; classId: string; academicYear: string;
    terms: Awaited<ReturnType<AssessmentsService['getTermReportCard']>>[];
    overallAverage: number; cumulativeRank: number;
  }> {
    const terms = await this.assessmentModel.distinct('term', {
      classId, academicYear, status: AssessmentStatus.PUBLISHED, isDeleted: false,
    }) as string[];

    const termResults = await Promise.all(
      terms.map((term) => this.getTermReportCard(studentId, classId, term, academicYear)),
    );

    const overallAverage = termResults.length
      ? Math.round((termResults.reduce((s, t) => s + t.average, 0) / termResults.length) * 10) / 10
      : 0;

    const cumulativeRank = await this._getCumulativeRank(studentId, classId, academicYear, terms);

    return { studentId, classId, academicYear, terms: termResults, overallAverage, cumulativeRank };
  }

  /* ─── CLASS RANKING ─────────────────────────────────────── */

  async getClassRanking(classId: string, term: string, academicYear: string) {
    const assessments = await this.assessmentModel.find({
      classId, term, academicYear, status: AssessmentStatus.PUBLISHED, isDeleted: false,
    }).lean();
    if (!assessments.length) return [];

    const studentIds = await this.submissionModel.distinct('studentId', {
      assessmentId: { $in: assessments.map((a) => a._id) },
      status: SubmissionStatus.GRADED,
    }) as Types.ObjectId[];

    const rows = await Promise.all(
      studentIds.map(async (sid) => {
        const r = await this.getTermReportCard(sid.toString(), classId, term, academicYear);
        return { studentId: sid.toString(), average: r.average, totalMarks: r.totalMarks, passed: r.passed };
      }),
    );

    rows.sort((a, b) => b.average - a.average);
    return rows.map((s, i) => ({ ...s, rank: i + 1 }));
  }

  /* ─── ANALYTICS ─────────────────────────────────────────── */

  async getAssessmentAnalytics(assessmentId: string) {
    return this.submissionModel.aggregate([
      { $match: { assessmentId: new Types.ObjectId(assessmentId), status: SubmissionStatus.GRADED } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          avgScore: { $avg: '$scoreOutOf100' },
          maxScore: { $max: '$scoreOutOf100' },
          minScore: { $min: '$scoreOutOf100' },
          passCount: { $sum: { $cond: [{ $gte: ['$scoreOutOf100', 50] }, 1, 0] } },
        },
      },
    ]);
  }

  /* ─── PRIVATE ───────────────────────────────────────────── */

  private async _getClassRank(studentId: string, classId: string, term: string, academicYear: string): Promise<number> {
    const ranking = await this.getClassRanking(classId, term, academicYear);
    return ranking.find((r) => r.studentId === studentId)?.rank ?? ranking.length + 1;
  }

  private async _getCumulativeRank(studentId: string, classId: string, academicYear: string, terms: string[]): Promise<number> {
    const allAssessmentIds = (await this.assessmentModel.find({ classId, academicYear, isDeleted: false }).select('_id').lean()).map((a) => a._id);
    const studentIds = await this.submissionModel.distinct('studentId', {
      assessmentId: { $in: allAssessmentIds },
      status: SubmissionStatus.GRADED,
    }) as Types.ObjectId[];

    const averages = await Promise.all(
      studentIds.map(async (sid) => {
        const termResults = await Promise.all(terms.map((t) => this.getTermReportCard(sid.toString(), classId, t, academicYear)));
        const overall = termResults.length ? termResults.reduce((s, t) => s + t.average, 0) / termResults.length : 0;
        return { studentId: sid.toString(), overall };
      }),
    );

    averages.sort((a, b) => b.overall - a.overall);
    const rank = averages.findIndex((a) => a.studentId === studentId) + 1;
    return rank || averages.length + 1;
  }
}
