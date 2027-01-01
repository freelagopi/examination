import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, Search } from 'lucide-react';
import { api } from '../../services/api';
import { formatKolkataDateTime } from '../../utils/time';

interface ExamResultRow {
  studentId: string;
  rollNumber: string;
  studentName: string;
  phoneNumber: string;
  mathematicsScore: number;
  physicsScore: number;
  chemistryScore: number;
  totalScore: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  accuracy: number;
  rank: number | null;
  timeTakenSeconds: number;
  status: string;
  submittedAt: string | null;
}

export const AdminExamResultsPage: React.FC = () => {
  const { examId } = useParams<{ examId: string }>();
  const [examTitle, setExamTitle] = useState('Examination Results');
  const [maxMarks, setMaxMarks] = useState(300);
  const [summary, setSummary] = useState<Record<string, number> | null>(null);
  const [rows, setRows] = useState<ExamResultRow[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/admin/exams/${examId}/results`)
      .then((res) => {
        setExamTitle(res.data.examination.title);
        setMaxMarks(res.data.examination.maximumMarks || 300);
        setSummary(res.data.summary);
        setRows(res.data.rows);
      })
      .finally(() => setLoading(false));
  }, [examId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (q && !r.studentName.toLowerCase().includes(q) && !r.rollNumber.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [rows, search, statusFilter]);

  const handleExport = async (format: 'csv' | 'xlsx') => {
    const res = await api.get('/admin/results/export', {
      params: { format, examinationId: examId },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `exam-${examId}-results.${format}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/admin/exams" className="p-1.5 rounded border border-[#D5DAE2] bg-white">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-semibold text-[#14336B]">{examTitle}</h1>
            <p className="text-xs text-slate-500">Examination-specific results</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="px-3 py-1.5 rounded border border-[#D5DAE2] bg-white text-xs font-medium flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="px-3 py-1.5 rounded bg-[#14336B] text-white text-xs font-medium flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </button>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-white border border-[#D5DAE2] rounded p-3">
            <div className="text-xs text-slate-500">Total Assigned</div>
            <div className="text-xl font-bold">{summary.totalAssigned}</div>
          </div>
          <div className="bg-white border border-[#D5DAE2] rounded p-3">
            <div className="text-xs text-slate-500">Completed</div>
            <div className="text-xl font-bold text-[#1D7A46]">{summary.completed}</div>
          </div>
          <div className="bg-white border border-[#D5DAE2] rounded p-3">
            <div className="text-xs text-slate-500">In Progress / Not Started</div>
            <div className="text-xl font-bold">
              {summary.inProgress} / {summary.notAttended}
            </div>
          </div>
          <div className="bg-white border border-[#D5DAE2] rounded p-3">
            <div className="text-xs text-slate-500">Avg / Highest / Lowest</div>
            <div className="text-sm font-bold">
              {summary.averageScore} / {summary.highestScore} / {summary.lowestScore}
            </div>
          </div>
          <div className="bg-white border border-[#D5DAE2] rounded p-3">
            <div className="text-xs text-slate-500">Math / Phy / Chem Avg</div>
            <div className="text-sm font-bold">
              {summary.mathAvg} / {summary.physicsAvg} / {summary.chemistryAvg}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#D5DAE2] rounded-lg p-3 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or roll number..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-[#D5DAE2] rounded"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs border border-[#D5DAE2] rounded bg-white"
        >
          <option value="">All Statuses</option>
          <option value="SUBMITTED">SUBMITTED</option>
          <option value="AUTO_SUBMITTED">AUTO_SUBMITTED</option>
          <option value="IN_PROGRESS">IN_PROGRESS</option>
          <option value="NOT_STARTED">NOT_STARTED</option>
        </select>
      </div>

      <div className="bg-white border border-[#D5DAE2] rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#F6F7F9] border-b border-[#D5DAE2]">
            <tr>
              <th className="p-2.5">Rank</th>
              <th className="p-2.5">Roll Number</th>
              <th className="p-2.5">Student Name</th>
              <th className="p-2.5">Phone</th>
              <th className="p-2.5">Math</th>
              <th className="p-2.5">Physics</th>
              <th className="p-2.5">Chem</th>
              <th className="p-2.5">Total / {maxMarks}</th>
              <th className="p-2.5">Accuracy</th>
              <th className="p-2.5">Status</th>
              <th className="p-2.5">Submitted At</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={11} className="p-6 text-center text-slate-500">
                  Loading...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={11} className="p-6 text-center text-slate-500">
                  No records found.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.studentId} className="border-b border-[#D5DAE2] hover:bg-[#F6F7F9]">
                  <td className="p-2.5 font-semibold">{r.rank ? `#${r.rank}` : '—'}</td>
                  <td className="p-2.5">{r.rollNumber}</td>
                  <td className="p-2.5 font-medium">{r.studentName}</td>
                  <td className="p-2.5">{r.phoneNumber || '—'}</td>
                  <td className="p-2.5">{r.mathematicsScore}</td>
                  <td className="p-2.5">{r.physicsScore}</td>
                  <td className="p-2.5">{r.chemistryScore}</td>
                  <td className="p-2.5 font-semibold text-[#14336B]">{r.totalScore}</td>
                  <td className="p-2.5">{r.accuracy}%</td>
                  <td className="p-2.5">{r.status}</td>
                  <td className="p-2.5">{r.submittedAt ? formatKolkataDateTime(r.submittedAt) : '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
