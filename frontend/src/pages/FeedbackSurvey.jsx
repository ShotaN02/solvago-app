/**
 * @file FeedbackSurvey.jsx
 * @description Section 5 - Structured User Feedback Survey Form for SOLVAGO
 * covering instructions, respondent info, 1-5 Likert rating scales (usability,
 * design, performance, satisfaction), and open-ended feedback questions.
 */
import React, { useState } from 'react';
import { solvagoApi } from '../api/mockApi';
import {
  ChevronLeft,
  ClipboardCheck,
  CheckCircle2,
  Send,
  RotateCcw,
} from 'lucide-react';

const SURVEY_SECTIONS = [
  {
    id: 'usability',
    title: 'B1. Usability & Navigation',
    questions: [
      { id: 'u1', text: 'Signing in and navigating between screens is intuitive and easy to learn.' },
      { id: 'u2', text: 'Browsing services and comparing vendors side-by-side is straightforward.' },
      { id: 'u3', text: 'Submitting a booking, approving a quote, and sending messages take logical steps.' },
    ],
  },
  {
    id: 'design',
    title: 'B2. Interface Design & Visual Clarity',
    questions: [
      { id: 'd1', text: 'The Solvago branding, color theme, and typography look clean and consistent.' },
      { id: 'd2', text: 'Buttons, vendor cards, and input forms are well-spaced and easy to tap on mobile.' },
      { id: 'd3', text: 'Status badges and the progress bar clearly show the current stage of a request.' },
    ],
  },
  {
    id: 'performance',
    title: 'B3. Performance & Functionality',
    questions: [
      { id: 'p1', text: 'Screens, modals, and status updates respond quickly without lag.' },
      { id: 'p2', text: 'Interactive features (comparison modal, quotation approval, chat, review) work accurately.' },
      { id: 'p3', text: 'I encountered no crashes, broken buttons, or display glitches while using the app.' },
    ],
  },
  {
    id: 'satisfaction',
    title: 'B4. Overall Satisfaction',
    questions: [
      { id: 's1', text: 'SOLVAGO effectively solves the challenge of finding and booking local services.' },
      { id: 's2', text: 'Overall, I am satisfied with my experience using the SOLVAGO application.' },
      { id: 's3', text: 'I would use SOLVAGO again and recommend it to others.' },
    ],
  },
];

const TOTAL_RATING_QUESTIONS = SURVEY_SECTIONS.reduce(
  (sum, sec) => sum + sec.questions.length,
  0
);

export default function FeedbackSurvey({ role, onBack }) {
  const [userType, setUserType] = useState(role === 'vendor' ? 'Vendor' : 'Consumer');
  const [device, setDevice] = useState('Android Smartphone');
  const [ratings, setRatings] = useState({});
  const [openEnded, setOpenEnded] = useState({
    mostUseful: '',
    issuesFaced: '',
    futureSuggestions: '',
  });
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = Object.keys(ratings).length;

  const handleRate = (questionId, value) => {
    setRatings((prev) => ({ ...prev, [questionId]: value }));
    if (error) setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (answeredCount < TOTAL_RATING_QUESTIONS) {
      setError(
        `Please rate all ${TOTAL_RATING_QUESTIONS} statements (${answeredCount}/${TOTAL_RATING_QUESTIONS} completed).`
      );
      return;
    }
    const overallAvg = (
      Object.values(ratings).reduce((a, b) => a + b, 0) / TOTAL_RATING_QUESTIONS
    ).toFixed(2);
    solvagoApi.submitSurvey({ userType, device, ratings, overallAverage: overallAvg, openEnded });
    setSubmitted(true);
  };

  const handleReset = () => {
    setRatings({});
    setOpenEnded({ mostUseful: '', issuesFaced: '', futureSuggestions: '' });
    setError('');
    setSubmitted(false);
  };

  const getSectionAverage = (section) => {
    const sum = section.questions.reduce((acc, q) => acc + (ratings[q.id] || 0), 0);
    return (sum / section.questions.length).toFixed(1);
  };

  if (submitted) {
    const overallAvg = (
      Object.values(ratings).reduce((a, b) => a + b, 0) / TOTAL_RATING_QUESTIONS
    ).toFixed(1);

    return (
      <div className="p-4 space-y-5 animate-fade-in">
        <div className="bg-white p-6 rounded-2xl border border-emerald-200 shadow-sm text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 size={28} />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Feedback Submitted!</h2>
          <p className="text-xs text-slate-500">
            Thank you for evaluating SOLVAGO as a <strong>{userType}</strong> ({device}).
          </p>

          {/* Category Score Summary */}
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-left space-y-2 mt-3">
            <div className="flex justify-between text-xs font-bold text-slate-800 border-b border-slate-200 pb-1.5">
              <span>Overall Rating Average</span>
              <span className="text-blue-600">{overallAvg} / 5.0</span>
            </div>
            {SURVEY_SECTIONS.map((sec) => (
              <div key={sec.id} className="flex justify-between text-xs text-slate-600">
                <span>{sec.title}</span>
                <span className="font-semibold text-slate-900">
                  {getSectionAverage(sec)} / 5.0
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="py-2.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl flex items-center justify-center gap-1"
            >
              <RotateCcw size={13} /> Retake Survey
            </button>
            <button
              type="button"
              onClick={onBack}
              className="py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl"
            >
              Back to App
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onBack}
            className="p-1 text-slate-600 hover:bg-slate-200 rounded-md transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <h2 className="font-bold text-slate-800 text-base">User Feedback Survey</h2>
        </div>
        <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
          {answeredCount}/{TOTAL_RATING_QUESTIONS} Rated
        </span>
      </div>

      {/* Instructions Card */}
      <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl space-y-1.5">
        <div className="flex items-center gap-1.5 text-blue-900 font-bold text-xs">
          <ClipboardCheck size={15} className="text-blue-600" /> Survey Instructions
        </div>
        <p className="text-[11px] text-blue-800 leading-relaxed">
          Please complete Parts A, B, and C (approx. 3–5 minutes). For Part B, rate each
          statement from <strong>1 (Strongly Disagree)</strong> to{' '}
          <strong>5 (Strongly Agree)</strong>. Responses are confidential and used to improve SOLVAGO.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Part A: Respondent Background */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">
            Part A: Respondent Information
          </h3>

          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1.5">
              1. Role Tested
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {['Consumer', 'Vendor', 'Both'].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setUserType(option)}
                  className={`py-1.5 rounded-lg text-xs border transition-all ${
                    userType === option
                      ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1">
              2. Device / Platform Used
            </label>
            <select
              value={device}
              onChange={(e) => setDevice(e.target.value)}
              className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            >
              <option value="Android Smartphone">Android Smartphone</option>
              <option value="iOS Smartphone">iOS Smartphone</option>
              <option value="Desktop Browser (Mobile View)">Desktop Browser (Mobile View)</option>
            </select>
          </div>
        </div>

        {/* Part B: Likert Rating Scales */}
        {SURVEY_SECTIONS.map((section) => (
          <div
            key={section.id}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3"
          >
            <h3 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-2">
              {section.title}
            </h3>

            <div className="space-y-3">
              {section.questions.map((q) => (
                <div key={q.id} className="space-y-1.5">
                  <p className="text-xs text-slate-700 leading-snug">{q.text}</p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleRate(q.id, num)}
                        className={`py-1.5 rounded-lg text-xs font-bold border transition-all ${
                          ratings[q.id] === num
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between text-[10px] text-slate-400 pt-1">
              <span>1 = Strongly Disagree</span>
              <span>5 = Strongly Agree</span>
            </div>
          </div>
        ))}

        {/* Part C: Open-Ended Feedback */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">
            Part C: Open-Ended Feedback
          </h3>

          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1">
              1. Which feature or screen did you find most useful, and why?
            </label>
            <textarea
              rows={2}
              value={openEnded.mostUseful}
              onChange={(e) =>
                setOpenEnded({ ...openEnded, mostUseful: e.target.value })
              }
              placeholder="e.g., Vendor comparison drawer, quotation review, live chat..."
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1">
              2. Did you face any confusing steps, UI issues, or bugs?
            </label>
            <textarea
              rows={2}
              value={openEnded.issuesFaced}
              onChange={(e) =>
                setOpenEnded({ ...openEnded, issuesFaced: e.target.value })
              }
              placeholder="Describe the screen and what happened..."
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1">
              3. What new features would you suggest for future versions?
            </label>
            <textarea
              rows={2}
              value={openEnded.futureSuggestions}
              onChange={(e) =>
                setOpenEnded({ ...openEnded, futureSuggestions: e.target.value })
              }
              placeholder="e.g., In-app e-wallet payment, live GPS tracking, photo uploads..."
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Validation Warning */}
        {error && (
          <p className="text-xs text-rose-600 font-semibold bg-rose-50 border border-rose-200 p-2.5 rounded-lg">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-colors"
        >
          <Send size={14} /> Submit Feedback Survey
        </button>
      </form>
    </div>
  );
}