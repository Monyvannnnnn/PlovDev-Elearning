import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation } from "react-router-dom";
import axiosClient from "../../api/axiosClient";
import { startUploadNotification } from "../../components/reviews/UploadNotification";
import { useUpload } from "../../context/UploadContext";
import { BookOpen, CircleDollarSign, LayoutGrid } from "lucide-react";

const parseDurationToSeconds = (durationStr) => {
  if (!durationStr) return 0;
  const parts = durationStr.split(':');
  if (parts.length === 2) {
    const mins = parseInt(parts[0], 10) || 0;
    const secs = parseInt(parts[1], 10) || 0;
    return mins * 60 + secs;
  } else if (parts.length === 3) {
    const hrs = parseInt(parts[0], 10) || 0;
    const mins = parseInt(parts[1], 10) || 0;
    const secs = parseInt(parts[2], 10) || 0;
    return hrs * 3600 + mins * 60 + secs;
  }
  return parseInt(durationStr, 10) || 0;
};

function VideoLesson({
  sectionId,
  lesson,
  onDelete,
  onToggleAccess,
  onPreviewVideo,
  onUpdateTitle,
  onSelectVideoFile,
  uploadProgress,
  originalLessonIds,
  onShowToast,
  isFirstLessonOfCourse
}) {
  const isUploading = uploadProgress !== undefined;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 500 * 1024 * 1024) {
        if (onShowToast) onShowToast("File is too large! Maximum video limit is 500MB.");
        e.target.value = "";
        return;
      }
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        const minutes = Math.floor(video.duration / 60);
        const seconds = Math.floor(video.duration % 60);
        const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        onSelectVideoFile(sectionId, lesson.id, file, formatted);
        URL.revokeObjectURL(video.src);
      };
      video.onerror = () => {
        onSelectVideoFile(sectionId, lesson.id, file, "00:00");
        URL.revokeObjectURL(video.src);
      };
      video.src = URL.createObjectURL(file);
    }
  };

  return (
    <div className="flex flex-col gap-3 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mb-3 shadow-sm transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 bg-amber-400 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-slate-900" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.628v6.744a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-jakarta">
              Video Lesson &bull; {lesson.duration || "00:00"}
            </p>
            <input
              type="text"
              className="w-full bg-transparent border-none focus:outline-none focus:ring-0 text-sm font-bold text-slate-850 dark:text-slate-100 p-0 placeholder-slate-350 font-inter"
              placeholder="Enter lesson title"
              value={lesson.title}
              maxLength={50}
              onChange={e => onUpdateTitle(lesson.id, e.target.value)}
            />
            <span className={`text-[10px] font-semibold ${lesson.title.length >= 40 ? "text-red-400" : "text-slate-400"}`}>
              {lesson.title.length}/50
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {lesson.videoUrl && (
            <button
              onClick={() => onPreviewVideo(lesson)}
              className="flex items-center justify-center p-1.5 rounded-full border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500 hover:bg-amber-55 dark:hover:bg-amber-955/20 dark:hover:border-amber-800 transition-colors cursor-pointer"
              title="Preview Video"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <circle cx="12" cy="12" r="9" strokeWidth={2} />
              </svg>
            </button>
          )}
          <button
            onClick={isFirstLessonOfCourse ? undefined : () => onToggleAccess(lesson.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all font-jakarta uppercase tracking-wider ${
              isFirstLessonOfCourse 
                ? "cursor-not-allowed opacity-85 border-amber-400 text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-955/20" 
                : "cursor-pointer hover:border-amber-400 hover:text-amber-500"
            } ${
              !isFirstLessonOfCourse && lesson.access === "Preview"
                ? "border-amber-400 text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-955/20"
                : !isFirstLessonOfCourse && "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900"
            }`}
            title={isFirstLessonOfCourse ? "The first lesson of the course must be a Free Preview" : "Toggle Access Mode"}
          >
            {lesson.access === "Preview" ? (
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            )}
            <span>{lesson.access}</span>
          </button>
          <button onClick={() => onDelete(lesson.id)} className="text-slate-350 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer bg-transparent border-none">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Video Upload Area for Lesson */}
      <div className="mt-2 border-t border-slate-100 dark:border-slate-800/80 pt-2 flex flex-col gap-2">
        {isUploading ? (
          <div className="w-full flex flex-col gap-1.5">
            <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
              <span>Uploading video...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-200/50 dark:border-slate-700/50">
              <div className="bg-amber-450 h-full rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        ) : lesson.videoFile ? (
          <div className="flex items-center justify-between text-xs text-slate-550">
            <span className="truncate max-w-[70%] font-semibold text-amber-500 dark:text-amber-450">
              Selected: {lesson.videoFile.name} ({(lesson.videoFile.size / (1024 * 1024)).toFixed(1)} MB) (Pending save)
            </span>
            <label className="text-amber-500 hover:text-amber-600 font-bold cursor-pointer transition-colors">
              Change Video
              <input type="file" accept="video/*" className="hidden" onChange={handleFileChange} />
            </label>
          </div>
        ) : lesson.videoUrl ? (
          <div className="flex items-center justify-between text-xs text-slate-505">
            <span className="truncate max-w-[70%] font-medium">Linked Video ID: {lesson.videoPublicId}</span>
            <label className="text-amber-500 hover:text-amber-600 font-bold cursor-pointer transition-colors">
              Change Video
              <input type="file" accept="video/*" className="hidden" onChange={handleFileChange} />
            </label>
          </div>
        ) : (
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">No video uploaded yet.</span>
            <label className="text-amber-500 hover:text-amber-600 font-bold cursor-pointer transition-colors flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Upload Video
              <input type="file" accept="video/*" className="hidden" onChange={handleFileChange} />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}

function QuizSection({ quiz, onBuildQuestions, onRemoveQuiz, onUpdateTitle }) {
  return (
    <div className="flex items-center justify-between px-5 py-4 rounded-xl bg-gray-900 text-white mt-2">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="w-9 h-9 bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0">
          <svg className="w-5 h-5 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Interactive Quiz</p>
          <input
            type="text"
            className="w-full bg-transparent border-none focus:outline-none focus:ring-0 text-sm font-semibold text-white p-0 placeholder-gray-500 font-inter"
            placeholder="Enter quiz title"
            value={quiz.title || ""}
            maxLength={50}
            onChange={e => onUpdateTitle(e.target.value)}
          />
          <p className={`text-[10px] mt-0.5 font-semibold ${(quiz.title || "").length >= 40 ? "text-red-400" : "text-gray-500"}`}>
            {(quiz.title || "").length}/50
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={onBuildQuestions}
          className="flex items-center gap-2 px-5 py-2 bg-yellow-400 text-gray-900 rounded-full text-sm font-bold hover:bg-yellow-300 transition-colors cursor-pointer"
        >
          Build Questions
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
        <button
          onClick={onRemoveQuiz}
          className="text-gray-400 hover:text-red-400 transition-colors cursor-pointer bg-transparent border-none p-1.5"
          title="Remove Quiz"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function AnswerOption({ option, index, onToggleCorrect, onChangeText, onDelete }) {
  return (
    <div className="flex items-center gap-2 mb-2">
      <button
        onClick={() => onToggleCorrect(index)}
        className={`w-5 h-5 rounded-full border-2 flex-shrink-0 transition-all ${option.isCorrect
          ? "border-yellow-400 bg-yellow-400"
          : "border-gray-300 bg-white"
          }`}
      >
        {option.isCorrect && (
          <svg className="w-3 h-3 text-white mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>
      <input
        className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-white"
        placeholder={`Option ${index + 1}`}
        value={option.text}
        maxLength={200}
        onChange={e => onChangeText(index, e.target.value)}
      />
      <button
        onClick={() => onDelete(index)}
        className="text-gray-300 hover:text-red-400 transition-colors flex-shrink-0"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

function QuestionCard({ question, questionIndex, onUpdateQuestion, onDeleteQuestion }) {
  const updateText = (text) => onUpdateQuestion(questionIndex, { ...question, text });

  const toggleCorrect = (optIndex) => {
    const updated = question.options.map((o, i) => ({ ...o, isCorrect: i === optIndex }));
    onUpdateQuestion(questionIndex, { ...question, options: updated });
  };

  const changeOptionText = (optIndex, text) => {
    const updated = question.options.map((o, i) => i === optIndex ? { ...o, text } : o);
    onUpdateQuestion(questionIndex, { ...question, options: updated });
  };

  const deleteOption = (optIndex) => {
    if (question.options.length <= 2) return;
    const updated = question.options.filter((_, i) => i !== optIndex);
    onUpdateQuestion(questionIndex, { ...question, options: updated });
  };

  const addOption = () => {
    if (question.options.length >= 6) return;
    const updated = [...question.options, { text: "", isCorrect: false }];
    onUpdateQuestion(questionIndex, { ...question, options: updated });
  };

  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5 mb-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
          Question {questionIndex + 1}
        </span>
        <button
          onClick={() => onDeleteQuestion(questionIndex)}
          className="text-gray-300 hover:text-red-400 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>

      <input
        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-yellow-400 mb-1 bg-white dark:bg-slate-900 placeholder-gray-300"
        placeholder="Enter your question"
        value={question.text}
        maxLength={200}
        onChange={e => updateText(e.target.value)}
      />
      <p className={`text-[10px] font-semibold mb-3 ${question.text.length >= 180 ? "text-red-400" : "text-gray-400"}`}>
        {question.text.length}/200
      </p>

      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
        Answer Options{" "}
        <span className="normal-case font-normal text-gray-300">(click to mark correct)</span>
      </p>

      {question.options.map((opt, i) => (
        <AnswerOption
          key={i}
          option={opt}
          index={i}
          onToggleCorrect={toggleCorrect}
          onChangeText={changeOptionText}
          onDelete={deleteOption}
        />
      ))}

      {question.options.length < 6 && (
        <button
          onClick={addOption}
          className="mt-2 text-xs font-bold text-yellow-500 hover:text-yellow-600 transition-colors flex items-center gap-1 cursor-pointer bg-transparent border-none p-0"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          Add Option
        </button>
      )}
    </div>
  );
}

function BuildQuestionsModal({ onClose, onSave, initialQuestions, showToast }) {
  const [questions, setQuestions] = useState(
    initialQuestions && initialQuestions.length > 0
      ? initialQuestions
      : [
        {
          text: "",
          options: [
            { text: "", isCorrect: false },
            { text: "", isCorrect: false },
            { text: "", isCorrect: false },
            { text: "", isCorrect: false },
          ],
        },
      ]
  );

  const addQuestion = () => {
    setQuestions(prev => [
      ...prev,
      {
        text: "",
        options: [
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
        ],
      },
    ]);
  };

  const updateQuestion = (index, updated) => {
    setQuestions(prev => prev.map((q, i) => i === index ? updated : q));
  };

  const deleteQuestion = (index) => {
    if (questions.length === 1) return;
    setQuestions(prev => prev.filter((_, i) => i !== index));
  };

  const validateQuestions = () => {
    if (questions.length === 0) {
      if (showToast) showToast("Please add at least one question!");
      return false;
    }
    for (let idx = 0; idx < questions.length; idx++) {
      const q = questions[idx];
      if (!q.text || !q.text.trim()) {
        if (showToast) showToast(`Question ${idx + 1} cannot be empty!`);
        return false;
      }
      const nonEmptyOptions = q.options.filter(o => o.text && o.text.trim() !== "");
      if (nonEmptyOptions.length < 2) {
        if (showToast) showToast(`Question ${idx + 1} must have at least 2 filled options!`);
        return false;
      }
      const hasCorrect = nonEmptyOptions.some(o => o.isCorrect);
      if (!hasCorrect) {
        if (showToast) showToast(`Please select a correct answer among the filled options for Question ${idx + 1}!`);
        return false;
      }
    }
    return true;
  };

  return createPortal(
    <div
      className="fixed inset-0 bg-black/40 z-[9999] flex items-center justify-center p-4"
    >
      <div
        className="bg-white rounded-2xl w-full max-w-xl shadow-2xl flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100 flex-shrink-0">
          <h3 className="text-xl font-black text-gray-900 tracking-tight">Build Questions</h3>
          <button onClick={onClose} className="text-gray-300 hover:text-gray-500 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-6 py-4">
          {questions.map((q, i) => (
            <QuestionCard
              key={i}
              question={q}
              questionIndex={i}
              onUpdateQuestion={updateQuestion}
              onDeleteQuestion={deleteQuestion}
            />
          ))}

          <button
            onClick={addQuestion}
            className="w-full border-2 border-dashed border-gray-200 rounded-xl py-4 flex items-center justify-center gap-2 text-gray-400 hover:border-yellow-400 hover:text-yellow-500 transition-all text-sm font-semibold"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            Add New Question
          </button>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-gray-100 flex-shrink-0">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (validateQuestions()) {
                const filteredQuestions = questions.map(q => ({
                  ...q,
                  options: q.options.filter(o => o.text && o.text.trim() !== "")
                }));
                onSave(filteredQuestions);
                onClose();
              }
            }}
            className="flex-1 py-2.5 rounded-xl bg-gray-900 text-sm font-bold text-white hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            Save Questions
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

const categoryGroups = [
  {
    name: "Web Development & Foundations",
    ids: [1, 2, 3, 4, 5, 6]
  },
  {
    name: "Mobile App Development",
    ids: [7, 8, 9]
  },
  {
    name: "Data & Artificial Intelligence (AI)",
    ids: [16, 17, 18]
  },
  {
    name: "Systems, Security & DevOps",
    ids: [13, 14, 15]
  },
  {
    name: "Specialized Tech & Blockchain",
    ids: [19, 20]
  },
  {
    name: "Design, QA & No-Code",
    ids: [10, 11, 12, 21]
  }
];

const categoryDetails = {
  1: {
    level: "Beginner",
    levelColor: "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/30 dark:text-green-400 dark:border-green-900/50",
    topics: ["Programming logic", "Variables, loops, and conditions", "Scratch", "Basic command line / Terminal", "Algorithmic thinking"],
    examples: ["Introduction to Coding Logic", "Scratch Programming for Younger Learners", "Terminal Basics for Absolute Beginners"],
    desc: "For absolute beginners with zero programming experience. Focuses on logic, computational thinking, and basic command line tools."
  },
  2: {
    level: "Beginner",
    levelColor: "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/30 dark:text-green-400 dark:border-green-900/50",
    topics: ["HTML5 semantic tags", "CSS3 styling & layout", "Flexbox and CSS Grid", "Tailwind CSS / Bootstrap", "Responsive web pages"],
    examples: ["HTML & CSS Course for Beginners", "Mastering Tailwind CSS", "Build Responsive Websites from Scratch"],
    desc: "Teaches the structural and styling building blocks of the web. Perfect for creating landing pages and visual websites."
  },
  3: {
    level: "Beginner to Intermediate",
    levelColor: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/30 dark:text-teal-400 dark:border-teal-900/50",
    topics: ["ES6+ syntax & features", "Asynchronous JavaScript (Promises, Async/Await)", "DOM manipulation & APIs", "TypeScript types & compiler", "Object-Oriented Programming in JS"],
    examples: ["Modern JavaScript Deep Dive", "TypeScript Masterclass", "JavaScript Data Structures and Algorithms"],
    desc: "Focuses on mastering standard JavaScript and TypeScript. Essential for all modern web developers and software engineers."
  },
  4: {
    level: "Intermediate",
    levelColor: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-900/50",
    topics: ["React / Next.js / Vue / Nuxt", "State management (Redux, Zustand, Pinia)", "Client-side routing", "API integration & consumption", "Web performance optimization"],
    examples: ["Next.js 14 Full Course", "React & TypeScript Complete Guide", "Vue.js & Nuxt Production-Ready Apps"],
    desc: "Building interactive, dynamic user interfaces and client-side single-page applications using modern frameworks."
  },
  5: {
    level: "Intermediate to Advanced",
    levelColor: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50",
    topics: ["Node.js & Express / NestJS", "Python Django / FastAPI", "RESTful & GraphQL APIs", "Authentication (JWT, OAuth)", "Server architecture & middleware"],
    examples: ["Node.js API Development Bootcamp", "FastAPI Mastery with Python", "Build Secure Backend Systems"],
    desc: "Creating server-side logic, routing, request handling, business logic, API design, and server architectures."
  },
  6: {
    level: "Intermediate",
    levelColor: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-900/50",
    topics: ["SQL (PostgreSQL, MySQL)", "NoSQL (MongoDB, Redis)", "Database normalization & modeling", "ORMs (Prisma, Mongoose, Sequelize)", "Indexing & query optimization"],
    examples: ["SQL Database Design Essentials", "MongoDB Production Guide", "PostgreSQL Query Optimization"],
    desc: "Storing, structuring, querying, and managing data with high reliability and performance."
  },
  7: {
    level: "Intermediate to Advanced",
    levelColor: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50",
    topics: ["Swift & Swift Playgrounds", "SwiftUI declarative UI framework", "UIKit legacy support", "Xcode development environment", "Apple App Store guidelines"],
    examples: ["iOS App Development with SwiftUI", "iOS Programming for Beginners", "Xcode Advanced Techniques"],
    desc: "Building native applications exclusively for Apple iOS platforms (iPhone and iPad)."
  },
  8: {
    level: "Intermediate to Advanced",
    levelColor: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50",
    topics: ["Kotlin language", "Jetpack Compose modern UI", "Android SDK & Android Studio", "Material Design guidelines", "Google Play Store deployment"],
    examples: ["Android Development with Kotlin", "Jetpack Compose UI Tutorial", "Publishing Android Apps"],
    desc: "Building native applications exclusively for the Google Android operating system and mobile devices."
  },
  9: {
    level: "Intermediate to Advanced",
    levelColor: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50",
    topics: ["React Native mobile framework", "Flutter & Dart language", "Shared logic & native bridges", "Responsive mobile layouts", "Push notifications"],
    examples: ["Flutter & Dart Complete Bootcamp", "React Native for Web Developers", "Build Multiplatform Mobile Apps"],
    desc: "Creating mobile apps using cross-platform frameworks to deploy to both iOS and Android from a single codebase."
  },
  10: {
    level: "Beginner to Intermediate",
    levelColor: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/30 dark:text-teal-400 dark:border-teal-900/50",
    topics: ["Figma UI design tools", "Wireframing & interactive prototyping", "User research & user journeys", "Design systems & component libraries", "Typography and visual layouts"],
    examples: ["Figma UI/UX Essentials", "User Interface Design Principles", "Responsive Web Design Layouts in Figma"],
    desc: "Designing the visual layout, interaction flows, accessibility, and user experience for digital products."
  },
  11: {
    level: "Beginner to Advanced",
    levelColor: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/30 dark:text-teal-400 dark:border-teal-900/50",
    topics: ["Blender 3D modeler", "Maya / Cinema 4D", "3D asset creation for game engines", "Texturing, lighting, and rendering", "Low-poly and high-poly sculpting"],
    examples: ["Blender 3D Modeling for Beginners", "Character Design in Blender", "Creating Assets for Unity & Unreal Engine"],
    desc: "Creating three-dimensional digital assets, assets for virtual/augmented reality, gaming, or animations."
  },
  12: {
    level: "Intermediate",
    levelColor: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-900/50",
    topics: ["Unit testing with Jest / Vitest / PyTest", "Integration testing strategies", "E2E testing (Cypress, Playwright)", "Mocking APIs & dependency injection", "Test-driven development (TDD)"],
    examples: ["Cypress End-to-End Testing", "JavaScript Testing with Jest", "Playwright Automation Guide"],
    desc: "Writing automated scripts and verification tests to identify software defects and guarantee code quality."
  },
  13: {
    level: "Advanced",
    levelColor: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/30 dark:text-purple-400 dark:border-purple-900/50",
    topics: ["Docker containerization", "Kubernetes cluster orchestration", "CI/CD pipelines (GitHub Actions, Jenkins)", "Infrastructure as Code (Terraform)", "Monitoring & logging (Prometheus, ELK)"],
    examples: ["Docker & Kubernetes Complete Guide", "GitHub Actions CI/CD Masterclass", "Terraform for AWS Infrastructure"],
    desc: "Automating software builds, automated testing pipelines, server deployments, system scaling, and infrastructure configurations."
  },
  14: {
    level: "Intermediate to Advanced",
    levelColor: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50",
    topics: ["AWS (EC2, S3, RDS, Lambda)", "Google Cloud Platform / Microsoft Azure", "Identity & Access Management (IAM)", "VPCs and cloud networking", "Serverless architectures"],
    examples: ["AWS Cloud Practitioner Preparation", "Google Cloud Associate Engineer Course", "Azure Fundamentals (AZ-900) Guide"],
    desc: "Configuring, deploying, and maintaining software applications and databases on remote cloud provider systems."
  },
  15: {
    level: "Intermediate to Advanced",
    levelColor: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50",
    topics: ["Ethical hacking & penetration testing", "Network security & cryptography", "Vulnerability assessments", "Linux security & shell scripting", "OWASP Top 10 vulnerabilities"],
    examples: ["Ethical Hacking Fundamentals", "Web Application Penetration Testing", "Cryptography Basics for Developers"],
    desc: "Analyzing software systems for vulnerabilities, defending networks against cyber attacks, and scanning software security."
  },
  16: {
    level: "Advanced",
    levelColor: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/30 dark:text-purple-400 dark:border-purple-900/50",
    topics: ["Machine Learning workflows", "Scikit-Learn Python library", "Supervised & unsupervised learning", "Linear regression and classification", "Data preprocessing & feature engineering"],
    examples: ["Python Machine Learning from Scratch", "Data Science & Machine Learning Bootcamp", "Supervised Learning Algorithms Guide"],
    desc: "Building computer models that learn and adapt from data without following explicit programming steps."
  },
  17: {
    level: "Advanced",
    levelColor: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/30 dark:text-purple-400 dark:border-purple-900/50",
    topics: ["Artificial Neural Networks (ANNs)", "Deep Learning frameworks (TensorFlow, PyTorch)", "Convolutional Neural Networks (CNNs for vision)", "Recurrent Neural Networks & LSTMs", "Computer Vision and NLP"],
    examples: ["PyTorch Deep Learning Masterclass", "Computer Vision with TensorFlow", "Natural Language Processing Tutorial"],
    desc: "Designing and training layered deep neural networks to model complex visual, textual, and audial patterns."
  },
  18: {
    level: "Advanced",
    levelColor: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/30 dark:text-purple-400 dark:border-purple-900/50",
    topics: ["Large Language Models (LLMs) concepts", "Prompt engineering principles (Zero-shot, Few-shot)", "OpenAI / Anthropic APIs integration", "LangChain & LlamaIndex frameworks", "Vector databases (Pinecone, Chroma)"],
    examples: ["Prompt Engineering Essentials", "Building AI Apps with OpenAI & LangChain", "Retrieval-Augmented Generation (RAG) Apps"],
    desc: "Leveraging, customizing, and engineering queries for generative AI models, and building apps using LLM APIs."
  },
  19: {
    level: "Intermediate to Advanced",
    levelColor: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50",
    topics: ["Unity engine & C# programming", "Unreal Engine & C++ / Blueprints", "Game loop architecture", "Physics engines and collision rules", "Game design mechanics"],
    examples: ["Unity 2D & 3D Game Development", "Unreal Engine 5 Blueprint Course", "Game Mechanics Design Principles"],
    desc: "Building two-dimensional and three-dimensional video games, scripts, and level configurations for desktop, mobile, or console."
  },
  20: {
    level: "Advanced",
    levelColor: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/30 dark:text-purple-400 dark:border-purple-900/50",
    topics: ["Solidity smart contracts language", "Ethereum Virtual Machine (EVM) blockchain", "Rust programming for Solana", "Decentralized applications (dApps) development", "Web3.js or Ethers.js library integration"],
    examples: ["Solidity & Ethereum Smart Contracts Masterclass", "Rust Web3 & Solana Tutorial", "Build a Decentralized NFT Marketplace"],
    desc: "Designing smart contracts, developing Web3 protocols, building decentralized applications, and working with distributed ledgers."
  },
  21: {
    level: "Beginner",
    levelColor: "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/30 dark:text-green-400 dark:border-green-900/50",
    topics: ["Webflow custom website builder", "Bubble application builder", "Zapier workflow automation", "Shopify online store configuration", "WordPress content system"],
    examples: ["Webflow Web Design Mastery", "Bubble No-Code App Development", "Zapier Workflow Automation Guide"],
    desc: "Building functional websites, web apps, databases, and workflow integrations without writing code."
  }
};

// Custom CategoryDropdown component with group headers matching the recruiter style
function CategoryDropdown({ value, onChange, categoriesList }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selectedCategory = categoriesList.find(c => String(c.id) === String(value));
  const displayLabel = selectedCategory ? selectedCategory.name : "Select a category";

  const groupedIds = categoryGroups.flatMap(g => g.ids);
  const otherCats = categoriesList.filter(c => !groupedIds.includes(Number(c.id)));

  const handleSelect = (cat) => {
    onChange(String(cat.id), cat.name);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative w-full font-sans">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full inline-flex items-center justify-between bg-white dark:bg-slate-955 border border-slate-205/85 dark:border-slate-805 rounded-2xl py-3 px-4 text-sm font-semibold font-inter outline-none cursor-pointer focus:border-amber-400 focus:ring-2 focus:ring-amber-300/20 transition-all text-left"
      >
        <span className={!value ? 'text-slate-400/60 dark:text-slate-500/60' : 'text-slate-800 dark:text-slate-200'}>
          {displayLabel}
        </span>
        <svg className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-2 z-50 bg-white dark:bg-slate-900 rounded-2xl border border-slate-150 dark:border-slate-800 shadow-[0_10px_40px_rgba(15,23,42,0.12)] py-2 max-h-[260px] overflow-y-auto animate-entrance instructor-scroll">
          {categoryGroups.map(group => {
            const groupCats = categoriesList.filter(c => group.ids.includes(Number(c.id)));
            if (groupCats.length === 0) return null;
            return (
              <div key={group.name} className="mb-2">
                <div className="px-4 py-1.5 text-[9px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wider select-none bg-slate-50/50 dark:bg-slate-950/20">
                  {group.name}
                </div>
                {groupCats.map(c => {
                  const isSelected = String(c.id) === String(value);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelect(c)}
                      className={`w-full flex items-center justify-between px-5 py-2 text-xs font-bold transition-all cursor-pointer bg-transparent border-none text-left ${
                        isSelected 
                          ? 'bg-amber-50/60 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 font-extrabold' 
                          : 'text-slate-600 dark:text-slate-350 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span>{c.name}</span>
                      {isSelected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 ml-2" />
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}

          {otherCats.length > 0 && (
            <div>
              <div className="px-4 py-1.5 text-[9px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wider select-none bg-slate-50/50 dark:bg-slate-950/20">
                Other Categories
              </div>
              {otherCats.map(c => {
                const isSelected = String(c.id) === String(value);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelect(c)}
                    className={`w-full flex items-center justify-between px-5 py-2 text-xs font-bold transition-all cursor-pointer bg-transparent border-none text-left ${
                      isSelected 
                        ? 'bg-amber-50/60 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 font-extrabold' 
                        : 'text-slate-600 dark:text-slate-350 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span>{c.name}</span>
                    {isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 ml-2" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function BasicInfoForm({ courseInfo, setCourseInfo, categoriesList, onShowToast }) {
  const fileInputRef = useRef();
  const [outcomes, setOutcomes] = useState([]);
  const [inputValue, setInputValue] = useState("");

  // Sync with courseInfo when loaded (e.g. from API)
  useEffect(() => {
    if (courseInfo.whatYouLearn) {
      const parsed = courseInfo.whatYouLearn.split('\n').filter(p => p.trim());
      if (parsed.join('\n') !== outcomes.join('\n')) {
        setOutcomes(parsed);
      }
    } else {
      setOutcomes([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseInfo.whatYouLearn]);

  const handleAddOutcome = (e) => {
    if (e) e.preventDefault();
    const val = inputValue.trim();
    if (val && !outcomes.includes(val)) {
      const newOutcomes = [...outcomes, val];
      const joined = newOutcomes.join('\n');
      if (joined.length > 600) {
        if (onShowToast) onShowToast("What You Will Learn text cannot exceed 600 characters in total!");
        return;
      }
      setOutcomes(newOutcomes);
      setInputValue("");
      setCourseInfo(prev => ({ ...prev, whatYouLearn: joined }));
    }
  };

  const handleRemoveOutcome = (indexToRemove) => {
    const newOutcomes = outcomes.filter((_, i) => i !== indexToRemove);
    setOutcomes(newOutcomes);
    setCourseInfo(prev => ({ ...prev, whatYouLearn: newOutcomes.join('\n') }));
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddOutcome();
    }
  };

  const handleFile = (file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCourseInfo(prev => ({ ...prev, thumbnail: url, thumbnailFile: file }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "category_id") {
      const selected = categoriesList.find(c => String(c.id) === String(value));
      setCourseInfo(prev => ({
        ...prev,
        category_id: value,
        category: selected ? selected.name : ""
      }));
    } else {
      setCourseInfo(prev => ({ ...prev, [name]: value }));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm w-full space-y-6 animate-entrance">

      {/* Core Info Section */}
      <div>
        <h3 className="text-sm font-extrabold text-slate-850 dark:text-slate-200 mb-5 flex items-center gap-2 font-jakarta uppercase tracking-wider">
          <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <span>Core Information</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 font-jakarta tracking-wide">Course Title *</label>
              <span className="text-[10px] font-bold text-slate-400">{(courseInfo.title || "").length}/80</span>
            </div>
            <input
              type="text"
              name="title"
              required
              maxLength={80}
              placeholder="e.g. Master React and TypeScript from Scratch"
              value={courseInfo.title}
              onChange={handleChange}
              className="w-full bg-white dark:bg-slate-955 border border-slate-200 dark:border-slate-805 rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter placeholder-slate-400 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-300/20 transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 font-jakarta tracking-wide">Category *</label>
            <CategoryDropdown
              value={courseInfo.category_id || ""}
              categoriesList={categoriesList}
              onChange={(id, name) => {
                setCourseInfo(prev => ({
                  ...prev,
                  category_id: id,
                  category: name
                }));
              }}
            />
          </div>
        </div>

        {(() => {
          const details = categoryDetails[courseInfo.category_id];
          if (!details) return null;
          return (
            <div className="mt-5 bg-slate-50/50 dark:bg-slate-955/40 border border-slate-200 dark:border-slate-805 rounded-3xl p-6 space-y-4 animate-fade-in shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-jakarta">
                  Category Guideline & Scope
                </span>
                <span className={`self-start text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full border font-jakarta ${details.levelColor}`}>
                  {details.level}
                </span>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-350 font-medium leading-relaxed font-inter">
                {details.desc}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-slate-100 dark:border-slate-850">
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5 font-jakarta">
                    <svg className="w-3.5 h-3.5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <span>Core Topics to Teach</span>
                  </h4>
                  <ul className="space-y-1.5">
                    {details.topics.map((topic, i) => (
                      <li key={i} className="text-[13px] text-slate-700 dark:text-slate-300 font-semibold font-inter flex items-start gap-1.5">
                        <span className="text-amber-500 shrink-0 select-none">•</span>
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5 font-jakarta">
                    <svg className="w-3.5 h-3.5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                    <span>Example Course Titles</span>
                  </h4>
                  <ul className="space-y-1.5">
                    {details.examples.map((ex, i) => (
                      <li key={i} className="text-[13px] text-slate-600 dark:text-slate-400 italic font-semibold font-inter flex items-start gap-1.5">
                        <span className="text-slate-450 dark:text-slate-550 shrink-0 select-none">“</span>
                        <span>{ex}”</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          );
        })()}

        <div className="mt-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 font-jakarta tracking-wide">Course Thumbnail Image *</label>
            <div className="flex flex-col md:flex-row gap-6 items-start bg-slate-50/30 dark:bg-slate-955/10 border border-slate-150 dark:border-slate-800 rounded-3xl p-6">

              {/* Course Card Preview Shape */}
              <div className="w-full max-w-[290px] h-[190px] rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-hidden shrink-0 shadow-inner relative">
                {courseInfo.thumbnail ? (
                  <img src={courseInfo.thumbnail} alt="Thumbnail Preview" className="w-full h-full object-cover animate-fade-in" />
                ) : (
                  <div className="text-center p-4">
                    <svg className="w-10 h-10 text-slate-350 dark:text-slate-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    <span className="text-xs font-bold text-slate-400 dark:text-slate-550">No Image Uploaded</span>
                  </div>
                )}
              </div>

              {/* Upload controls */}
              <div className="flex flex-col justify-center h-[190px] py-1">
                <h4 className="text-sm font-bold text-slate-850 dark:text-slate-200 font-jakarta mb-1 flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>Upload Course Thumbnail</span>
                </h4>
                <p className="text-sm text-slate-500 dark:text-slate-455 font-medium font-inter mb-4 leading-relaxed max-w-md">
                  This image will be displayed on the course search listing card. A landscape image with a 16:9 aspect ratio is required to render cleanly.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={e => handleFile(e.target.files[0])}
                  id="thumbnail-upload"
                />
                <div className="flex gap-2">
                  <label
                    htmlFor="thumbnail-upload"
                    className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-extrabold text-[11px] uppercase tracking-wider rounded-xl cursor-pointer transition-colors inline-block font-jakarta border border-slate-200 dark:border-slate-700"
                  >
                    {courseInfo.thumbnail ? "Change Image" : "Upload Image"}
                  </label>
                  {courseInfo.thumbnail && (
                    <button
                      type="button"
                      onClick={() => setCourseInfo(prev => ({ ...prev, thumbnail: null, thumbnailFile: null }))}
                      className="py-2.5 px-4 bg-red-50 hover:bg-red-100 dark:bg-red-955/20 text-red-600 dark:text-red-400 font-extrabold text-[11px] uppercase tracking-wider rounded-xl transition-colors cursor-pointer border border-red-200 dark:border-red-900/40"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 font-inter font-semibold">PNG, JPG, or WEBP (Max 5MB)</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Description & Learning Objectives */}
      <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
        <h3 className="text-sm font-extrabold text-slate-855 dark:text-slate-200 mb-5 flex items-center gap-2 font-jakarta uppercase tracking-wider">
          <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span>Course Content &amp; Goals</span>
        </h3>
        <div className="space-y-5">
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 font-jakarta tracking-wide">Description *</label>
              <span className="text-[10px] font-bold text-slate-400">{(courseInfo.description || "").length}/1500</span>
            </div>
            <textarea
              name="description"
              placeholder="Provide details regarding the course learning objectives and targeted students..."
              rows={5}
              maxLength={1500}
              value={courseInfo.description}
              onChange={handleChange}
              className="w-full bg-white dark:bg-slate-955 border border-slate-200 dark:border-slate-805 rounded-2xl py-3.5 px-4 text-sm text-slate-900 dark:text-slate-100 font-semibold font-inter placeholder-slate-400 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-300/20 transition-all resize-y"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 font-jakarta tracking-wide">What You Will Learn *</label>
            <div className="border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-4 bg-slate-50/10 dark:bg-slate-955/5">

              {/* Outcomes List */}
              {outcomes.length > 0 && (
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {outcomes.map((point, index) => (
                    <div key={index} className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800/80 py-3 px-4 rounded-2xl shadow-sm hover:shadow transition-all duration-200 animate-entrance group">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="text-emerald-500 dark:text-emerald-400 shrink-0 select-none mt-0.5 bg-emerald-50 dark:bg-emerald-950/40 p-1 rounded-lg">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </span>
                        <span className="text-xs text-slate-700 dark:text-slate-250 font-semibold font-inter leading-relaxed break-words pt-0.5">
                          {point}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveOutcome(index)}
                        className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 p-1.5 transition-colors cursor-pointer rounded-xl border-none bg-transparent shrink-0 opacity-0 group-hover:opacity-100 focus:opacity-100"
                        title="Remove outcome"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 mb-1">
                <span>Outcome List total characters: {(courseInfo.whatYouLearn || "").length}/600</span>
                <span>Outcome characters: {inputValue.length}/120</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={120}
                  placeholder="e.g. Build responsive layouts with Tailwind CSS"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="flex-1 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-2xl py-3.5 px-4 text-xs text-slate-900 dark:text-slate-100 font-semibold font-inter outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-300/20 transition-all placeholder-slate-400"
                />
                <button
                  type="button"
                  onClick={handleAddOutcome}
                  disabled={!inputValue.trim()}
                  className={`py-3 px-5 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all border-none flex items-center gap-1.5 shrink-0 font-jakarta ${inputValue.trim()
                      ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-md shadow-amber-100 hover:shadow-lg hover:shadow-amber-200 cursor-pointer'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed shadow-none'
                    }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Add</span>
                </button>
              </div>

              {/* Context Tip helper */}
              <p className="text-xs text-slate-450 dark:text-slate-500 font-inter font-semibold leading-relaxed bg-slate-50/50 dark:bg-slate-900/30 p-3 rounded-xl border border-slate-100/50 dark:border-slate-800/40">
                <strong>Pro Tip</strong>: Enter one short outcome at a time (e.g. <i>"Deploy APIs using Docker"</i>) and press <strong>Enter</strong> or click <strong>Add</strong>. These will automatically render as bullet points on your public course page.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PricingForm({ pricing, setPricing, onPublish, onSaveDraft, isSubmitting }) {
  const [discountPercent, setDiscountPercent] = useState(() => {
    if (pricing.mode === "free") return 100;
    const orig = parseFloat(pricing.original_price || 0);
    const disc = parseFloat(pricing.price || 0);
    if (orig > 0 && disc < orig) {
      return Math.round(((orig - disc) / orig) * 100);
    }
    return 0;
  });

  const handleSetFree = () => {
    setDiscountPercent(100);
    setPricing(prev => ({ ...prev, mode: "free", price: "0.00" }));
  };

  const handleSetPremium = () => {
    const defaultOrig = parseFloat(pricing.original_price) || 49.99;
    const pct = discountPercent === 100 ? 0 : (parseFloat(discountPercent) || 0);
    setDiscountPercent(pct);
    const newPrice = defaultOrig - (defaultOrig * pct) / 100;
    setPricing({
      mode: "premium",
      original_price: defaultOrig.toString(),
      price: newPrice.toFixed(2)
    });
  };

  const handleOriginalPriceChange = (val) => {
    // 1. Only allow digits and a single dot
    let cleaned = val.replace(/[^0-9.]/g, "");

    // 2. Allow only one dot
    const parts = cleaned.split(".");
    if (parts.length > 2) {
      cleaned = parts[0] + "." + parts.slice(1).join("");
    }

    // 3. Prevent leading zeros followed by other digits (e.g. "05" -> "5", but allow "0.")
    if (cleaned.startsWith("0") && cleaned.length > 1 && cleaned[1] !== ".") {
      cleaned = cleaned.replace(/^0+/, "");
    }

    // 4. Limit decimal places to 2 (e.g. "49.999" -> "49.99")
    if (parts[1] && parts[1].length > 2) {
      cleaned = parts[0] + "." + parts[1].slice(0, 2);
    }

    // 5. Cap at 100
    if (cleaned !== "") {
      const num = parseFloat(cleaned);
      if (num > 100) {
        cleaned = "100";
      }
    }

    const orig = parseFloat(cleaned) || 0;
    let pct = parseFloat(discountPercent) || 0;
    const newPrice = orig - (orig * pct) / 100;

    // Auto-switch to FREE if original price is 0 or empty
    if (orig === 0 || cleaned === "" || cleaned === "0") {
      setDiscountPercent(100);
      setPricing(prev => ({ ...prev, original_price: cleaned, mode: "free", price: "0.00" }));
      return;
    }

    setPricing(prev => ({
      ...prev,
      original_price: cleaned,
      price: newPrice.toFixed(2)
    }));
  };

  const handleDiscountPercentChange = (val) => {
    // 1. Only allow digits (0-9)
    let cleaned = val.replace(/\D/g, "");
    // 2. Strip leading zeroes (e.g. "050" -> "50", "00" -> "0")
    cleaned = cleaned.replace(/^0+(?=\d)/, "");

    // 3. Cap at 100%
    if (cleaned !== "") {
      const num = parseInt(cleaned, 10);
      if (num > 100) {
        cleaned = "100";
      }
    }

    setDiscountPercent(cleaned);

    let pct = parseFloat(cleaned) || 0;
    const orig = parseFloat(pricing.original_price) || 0;
    const newPrice = orig - (orig * pct) / 100;

    // If original price is 0 or not set and discount is entered, auto-switch to free
    if (orig === 0) {
      setPricing(prev => ({ ...prev, mode: "free", price: "0.00" }));
      return;
    }

    // If new price would be 0 (100% discount), auto-switch to free
    if (newPrice <= 0 || pct >= 100) {
      setDiscountPercent(100);
      setPricing(prev => ({ ...prev, mode: "free", price: "0.00" }));
      return;
    }

    setPricing(prev => ({
      ...prev,
      price: newPrice.toFixed(2)
    }));
  };

  return (
    <div className="w-full max-w-5xl mx-auto pb-12 animate-entrance">
      {/* Sticky Header */}
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 mb-6 bg-slate-50/90 dark:bg-slate-955/90 backdrop-blur-md px-4 py-4 -mx-4 rounded-2xl">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-jakarta leading-tight">Pricing</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 font-inter">Value your knowledge and reach your audience.</p>
        </div>
      </div>

      {/* Pricing card */}
      <div className="course-creator-stat-card w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm flex flex-col items-center gap-6">

        {/* Icon */}
        <div className="w-20 h-20 rounded-full bg-amber-50 dark:bg-amber-955/20 border border-amber-100 dark:border-amber-900/50 flex items-center justify-center">
          <svg className="w-9 h-9 text-amber-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
        </div>

        {/* Label + price inputs */}
        <div className="flex gap-12 justify-center w-full px-8">
          {/* Original Price */}
          <div className="flex flex-col items-center gap-2 flex-1 max-w-[200px]">
            <span className="text-xs font-bold text-slate-455 dark:text-slate-400 uppercase tracking-widest text-center font-jakarta">
              Original Price
            </span>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-slate-455">$</span>
              <input
                type="text"
                className="text-2xl font-bold text-slate-900 dark:text-white w-28 border-b-2 border-slate-200 dark:border-slate-700 focus:border-amber-400 focus:outline-none text-center bg-transparent transition-colors disabled:text-slate-400 dark:disabled:text-slate-600 disabled:cursor-not-allowed font-inter"
                value={pricing.original_price || ""}
                onChange={e => handleOriginalPriceChange(e.target.value)}
              />
            </div>
          </div>

          {/* Discount Percentage */}
          <div className="flex flex-col items-center gap-2 flex-1 max-w-[200px]">
            <span className="text-xs font-bold text-slate-450 dark:text-slate-400 uppercase tracking-widest text-center font-jakarta">
              Discount %
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                disabled={pricing.mode === "free"}
                className="text-2xl font-bold text-slate-900 dark:text-white w-20 border-b-2 border-slate-200 dark:border-slate-700 focus:border-amber-400 focus:outline-none text-center bg-transparent transition-colors disabled:text-slate-400 dark:disabled:text-slate-600 disabled:cursor-not-allowed font-inter"
                value={pricing.mode === "free" ? "100" : discountPercent}
                onChange={e => handleDiscountPercentChange(e.target.value)}
              />
              <span className="text-2xl font-bold text-slate-455">%</span>
            </div>
          </div>
        </div>

        {/* Calculated Discount Price Output */}
        <div className="flex flex-col items-center gap-1.5 mt-2 bg-amber-50/50 dark:bg-amber-955/20 border border-amber-200/50 dark:border-amber-900/30 rounded-2xl px-8 py-3 max-w-[320px] w-full text-center">
          <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider font-jakarta">
            Discount Price
          </span>
          <span className="text-3xl font-extrabold text-slate-900 dark:text-white font-inter">
            ${pricing.mode === "free" ? "0.00" : parseFloat(pricing.price || 0).toFixed(2)}
          </span>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleSetFree}
            className={`px-8 py-3 rounded-full text-sm font-bold transition-all border-2 cursor-pointer font-jakarta ${pricing.mode === "free"
              ? "bg-amber-50 border-amber-400 text-amber-600 dark:bg-amber-955/20 dark:border-amber-500 dark:text-amber-400"
              : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-350 hover:border-slate-300 dark:hover:border-slate-600"
              }`}
          >
            SET FREE
          </button>
          <button
            onClick={handleSetPremium}
            className={`px-8 py-3 rounded-full text-sm font-bold transition-all border-2 cursor-pointer font-jakarta ${pricing.mode === "premium"
              ? "bg-slate-900 border-slate-900 dark:bg-white dark:border-white text-white dark:text-slate-900"
              : "bg-slate-200 dark:bg-slate-750 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700"
              }`}
          >
            PREMIUM
          </button>
        </div>
      </div>

      {/* Request Publish with clear Discount Price next to it */}
      <div className="mt-6 w-full flex flex-col sm:flex-row justify-between items-center gap-4 font-jakarta">
        <div className="text-sm font-semibold text-slate-655 dark:text-slate-400 bg-slate-50 dark:bg-slate-955/40 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-2 font-inter">
          <span>Discount Price before publish:</span>
          <span className="text-lg font-bold text-slate-900 dark:text-white">
            ${pricing.mode === "free" ? "0.00" : parseFloat(pricing.price || 0).toFixed(2)}
          </span>
        </div>
        <div className="flex gap-4">
          <button
            onClick={onSaveDraft}
            disabled={isSubmitting}
            className="px-6 py-4 bg-slate-100 hover:bg-slate-205 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold text-base rounded-2xl transition-all cursor-pointer border-none font-jakarta disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Saving..." : "Save Draft"}
          </button>
          <button
            onClick={onPublish}
            disabled={isSubmitting}
            className="px-8 py-4 bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-base rounded-2xl shadow-lg hover:shadow-amber-400/20 transition-all cursor-pointer border-none disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Submitting..." : "Request Publish"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({
  section,
  sectionIndex,
  onUpdateTitle,
  onAddLesson,
  onDeleteLesson,
  onToggleAccess,
  onDelete,
  onBuildQuestions,
  onPreviewVideo,
  onAddQuiz,
  onUpdateLessonTitle,
  onRemoveQuiz,
  onUpdateQuizTitle,
  onShowToast,
  onSelectVideoFile,
  uploadingLessons,
  originalLessonIds
}) {
  const handleNewVideoClick = (e) => {
    if (!section.title || !section.title.trim()) {
      e.preventDefault();
      onShowToast("Please enter a section title before uploading a video lesson!");
      return;
    }

    const emptyLesson = section.lessons.find(l => !l.title || !l.title.trim());
    if (emptyLesson) {
      e.preventDefault();
      onShowToast("Please fill in the titles of all existing video lessons first!");
      return;
    }
  };

  const handleVideoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 500 * 1024 * 1024) {
      onShowToast("File is too large! Maximum video limit is 500MB.");
      e.target.value = "";
      return;
    }

    const video = document.createElement("video");
    video.preload = "metadata";

    const handleDuration = () => {
      const minutes = Math.floor(video.duration / 60);
      const seconds = Math.floor(video.duration % 60);
      const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

      const tempId = `temp-${Date.now()}`;
      onAddLesson(section.id, {
        id: tempId,
        title: "",
        duration: formatted,
        videoFile: file
      });

      e.target.value = "";
      URL.revokeObjectURL(video.src);
    };

    video.onloadedmetadata = handleDuration;
    video.onerror = () => {
      const tempId = `temp-${Date.now()}`;
      onAddLesson(section.id, {
        id: tempId,
        title: "",
        duration: "00:00",
        videoFile: file
      });
      e.target.value = "";
      URL.revokeObjectURL(video.src);
    };

    video.src = URL.createObjectURL(file);
  };

  return (
    <div className="mb-6 last:mb-0">
      <input
        id={`video-file-input-${section.id}`}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={handleVideoFileChange}
      />
      <div className="flex items-center gap-3 mb-3 bg-slate-50 dark:bg-slate-955/40 border border-slate-200 dark:border-slate-800 px-4 py-2 rounded-2xl">
        <svg className="w-4 h-4 text-slate-400 cursor-grab shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path d="M7 2a2 2 0 110 4 2 2 0 010-4zm6 0a2 2 0 110 4 2 2 0 010-4zM7 8a2 2 0 110 4 2 2 0 010-4zm6 0a2 2 0 110 4 2 2 0 010-4zM7 14a2 2 0 110 4 2 2 0 010-4zm6 0a2 2 0 110 4 2 2 0 010-4z" />
        </svg>
        <span className="text-sm font-extrabold text-slate-400 dark:text-slate-500 font-jakarta">
          {String(sectionIndex).padStart(2, "0")}
        </span>
        <div className="flex-1 min-w-0">
          <input
            className="w-full min-h-10 rounded-lg px-2 py-1 text-sm font-bold text-slate-800 dark:text-white bg-transparent border border-transparent focus:border-amber-400 focus:outline-none transition-colors placeholder-slate-400 font-inter"
            placeholder="Enter section title"
            value={section.title}
            maxLength={50}
            onChange={e => onUpdateTitle(section.id, e.target.value)}
          />
          <span className={`text-[10px] font-semibold px-2 ${section.title.length >= 40 ? "text-red-400" : "text-slate-400"}`}>
            {section.title.length}/50
          </span>
        </div>
        <button onClick={() => onDelete(section.id)} className="text-slate-350 hover:text-red-500 dark:hover:text-red-400 transition-colors ml-2 cursor-pointer bg-transparent border-none">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>

      <div className="bg-slate-50/50 dark:bg-slate-955/10 border border-slate-150 dark:border-slate-800/80 rounded-2xl p-5">
        {/* Instructor note: first lesson is free */}
        {sectionIndex === 1 && section.lessons.length === 0 && (
          <div className="flex items-start gap-2.5 mb-4 bg-amber-50 dark:bg-amber-955/20 border border-amber-200 dark:border-amber-900/40 rounded-xl px-4 py-3">
            <svg className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 font-inter">
              <span className="font-extrabold">Tip:</span> The first video lesson of this course will be set to <span className="font-extrabold">Free Preview</span> automatically so students can try it before enrolling.
            </p>
          </div>
        )}
        {section.lessons.map((lesson, lessonIdx) => (
          <VideoLesson
            key={lesson.id}
            sectionId={section.id}
            lesson={lesson}
            isFirstLessonOfCourse={sectionIndex === 1 && lessonIdx === 0}
            onDelete={(id) => onDeleteLesson(section.id, id)}
            onToggleAccess={(id) => onToggleAccess(section.id, id)}
            onPreviewVideo={onPreviewVideo}
            onUpdateTitle={(lessonId, title) => onUpdateLessonTitle(section.id, lessonId, title)}
            onSelectVideoFile={onSelectVideoFile}
            uploadProgress={uploadingLessons[lesson.id]}
            originalLessonIds={originalLessonIds}
            onShowToast={onShowToast}
          />
        ))}

        {/* Render New Video Lesson and Add Quiz side-by-side if there is >= 1 lesson & no quiz */}
        <div className="flex flex-col sm:flex-row gap-3 my-2 w-full">
          <label
            htmlFor={`video-file-input-${section.id}`}
            onClick={handleNewVideoClick}
            className={`${(section.lessons.length >= 1 && !section.showQuiz) ? "flex-1" : "w-full"} border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl py-6 flex flex-col items-center gap-1.5 text-slate-400 dark:text-slate-500 hover:border-amber-400 dark:hover:border-amber-500 hover:text-amber-500 dark:hover:text-amber-400 transition-all group bg-white dark:bg-slate-900/45 cursor-pointer justify-center`}
          >
            <div className="w-8 h-8 border-2 border-slate-200 dark:border-slate-700 group-hover:border-amber-400 dark:group-hover:border-amber-500 rounded-full flex items-center justify-center transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <span className="text-xs font-extrabold uppercase tracking-widest font-jakarta">New Video Lesson</span>
          </label>

          {section.lessons.length >= 1 && !section.showQuiz && (
            <button
              onClick={() => {
                // Guard: section must have a title before adding a quiz
                if (!section.title || !section.title.trim()) {
                  onShowToast("Please enter a section title before adding a quiz!");
                  return;
                }
                // Guard: all lesson titles must be filled before adding a quiz
                const emptyLesson = section.lessons.find(l => !l.title || !l.title.trim());
                if (emptyLesson) {
                  onShowToast("Please fill in all lesson titles before adding a quiz!");
                  return;
                }
                onAddQuiz(section.id);
              }}
              className="flex-1 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl py-6 flex flex-col items-center gap-1.5 text-slate-400 dark:text-slate-500 hover:border-amber-400 dark:hover:border-amber-500 hover:text-amber-500 dark:hover:text-amber-400 transition-all group bg-white dark:bg-slate-900/45 cursor-pointer"
            >
              <div className="w-8 h-8 border-2 border-slate-200 dark:border-slate-700 group-hover:border-amber-400 dark:group-hover:border-amber-500 rounded-full flex items-center justify-center transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <span className="text-xs font-extrabold uppercase tracking-widest font-jakarta">Add Quiz</span>
            </button>
          )}
        </div>

        {section.showQuiz && (
          <QuizSection
            quiz={section.quiz}
            onBuildQuestions={() => onBuildQuestions(section.id)}
            onRemoveQuiz={() => onRemoveQuiz(section.id)}
            onUpdateTitle={(title) => onUpdateQuizTitle(section.id, title)}
          />
        )}
      </div>
    </div>
  );
}

export default function CourseCreator() {
  const navigate = useNavigate();
  const { addUploadJob } = useUpload();

  const location = useLocation();
  const editMode = location?.state?.mode === "edit";
  const editCourseId = location?.state?.courseId;

  const [isPendingLimitReached, setIsPendingLimitReached] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!editMode) {
      axiosClient.get("/courses/me")
        .then(res => {
          if (res.data && res.data.courses) {
            const pending = res.data.courses.filter(c => c.status === "pending review");
            setPendingCount(pending.length);
            if (pending.length >= 5) {
              setIsPendingLimitReached(true);
            }
          }
        })
        .catch(err => {
          console.error("Failed to check pending course limits:", err);
        });
    }
  }, [editMode]);

  const [originalSectionIds, setOriginalSectionIds] = useState(new Set());
  const [originalLessonIds, setOriginalLessonIds] = useState(new Set());


  const [activeStep, setActiveStep] = useState("Basic Info");
  const [courseInfo, setCourseInfo] = useState({
    title: "",
    description: "",
    whatYouLearn: "",
    category: "Web Design",
    category_id: "",
    thumbnail: null,
    thumbnailFile: null
  });
  const [pricing, setPricing] = useState({
    price: "49.99",
    original_price: "49.99",
    mode: "premium"
  });
  const [sections, setSections] = useState([]);

  const totalVideoSize = (() => {
    let bytes = 0;
    sections.forEach(s => {
      s.lessons.forEach(l => {
        if (l.videoFile) {
          bytes += l.videoFile.size;
        }
      });
    });
    return bytes / (1024 * 1024); // Size in MB
  })();
  const [nextSectionId, setNextSectionId] = useState(1);
  const [nextLessonId, setNextLessonId] = useState(1);
  const [toast, setToast] = useState(null);

  const [categoriesList, setCategoriesList] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingLessons, setUploadingLessons] = useState({});
  const [submissionStatus, setSubmissionStatus] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showPublishSuccessModal, setShowPublishSuccessModal] = useState(false);

  const isDraftLoadedRef = useRef(false);

  // Load draft from localStorage on mount (only if not in editMode)
  useEffect(() => {
    if (editMode) {
      isDraftLoadedRef.current = true;
      return;
    }

    try {
      const savedDraft = localStorage.getItem("plovdev_course_creator_draft");
      if (savedDraft) {
        const draft = JSON.parse(savedDraft);
        if (draft) {
          if (draft.courseInfo) {
            setCourseInfo(prev => ({
              ...prev,
              title: draft.courseInfo.title || "",
              description: draft.courseInfo.description || "",
              whatYouLearn: draft.courseInfo.whatYouLearn || "",
              category: draft.courseInfo.category || prev.category,
              category_id: draft.courseInfo.category_id || prev.category_id,
              thumbnail: draft.courseInfo.thumbnail || null,
              thumbnailFile: null
            }));
          }
          if (draft.pricing) {
            setPricing(draft.pricing);
          }
          if (draft.sections) {
            const restoredSections = draft.sections.map(s => ({
              ...s,
              lessons: (s.lessons || []).map(l => ({
                ...l,
                videoFile: null
              }))
            }));
            setSections(restoredSections);
          }
          if (draft.nextSectionId) setNextSectionId(draft.nextSectionId);
          if (draft.nextLessonId) setNextLessonId(draft.nextLessonId);
          if (draft.activeStep) setActiveStep(draft.activeStep);
          
          setTimeout(() => {
            showToast("Draft restored successfully!");
          }, 300);
        }
      }
    } catch (err) {
      console.error("Failed to load draft:", err);
    } finally {
      isDraftLoadedRef.current = true;
    }
  }, [editMode]);

  // Enforce that the first lesson of the first section is always set to "Preview" (Free Preview)
  useEffect(() => {
    if (sections.length > 0 && sections[0].lessons?.length > 0) {
      const firstLesson = sections[0].lessons[0];
      if (firstLesson.access !== "Preview") {
        setSections(prev => prev.map((s, idx) => 
          idx === 0 
            ? {
                ...s,
                lessons: s.lessons.map((l, lIdx) => 
                  lIdx === 0 ? { ...l, access: "Preview" } : l
                )
              }
            : s
        ));
      }
    }
  }, [sections]);

  // Auto-save draft to localStorage on changes
  useEffect(() => {
    if (editMode || !isDraftLoadedRef.current) return;

    try {
      const draftData = {
        courseInfo: {
          title: courseInfo.title,
          description: courseInfo.description,
          whatYouLearn: courseInfo.whatYouLearn,
          category: courseInfo.category,
          category_id: courseInfo.category_id,
          thumbnail: courseInfo.thumbnail
        },
        pricing,
        sections: sections.map(s => ({
          id: s.id,
          title: s.title,
          showQuiz: s.showQuiz,
          lessons: (s.lessons || []).map(l => ({
            id: l.id,
            title: l.title,
            duration: l.duration,
            duration_secs: l.duration_secs,
            access: l.access,
            videoUrl: l.videoUrl
          })),
          quiz: s.quiz
        })),
        nextSectionId,
        nextLessonId,
        activeStep
      };

      localStorage.setItem("plovdev_course_creator_draft", JSON.stringify(draftData));
    } catch (err) {
      console.error("Failed to save draft:", err);
    }
  }, [courseInfo, pricing, sections, nextSectionId, nextLessonId, activeStep, editMode]);

  const stepPanelRef = useRef(null);
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0, height: 0, top: 14 });

  const updateIndicator = () => {
    if (!stepPanelRef.current) return;
    const activeButton = stepPanelRef.current.querySelector(".course-creator-step-button-active-ref");
    if (activeButton) {
      setIndicatorStyle({
        left: activeButton.offsetLeft,
        width: activeButton.offsetWidth,
        height: activeButton.offsetHeight,
        top: activeButton.offsetTop,
      });
    }
  };

  useEffect(() => {
    updateIndicator();
    window.addEventListener("resize", updateIndicator);
    return () => window.removeEventListener("resize", updateIndicator);
  }, [activeStep, sections, categoriesList]);

  const [previewVideoUrl, setPreviewVideoUrl] = useState("");
  const [previewVideoTitle, setPreviewVideoTitle] = useState("");
  const activeObjectUrlRef = useRef(null);

  useEffect(() => {
    return () => {
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
    };
  }, []);

  const handlePreviewVideo = (lesson) => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }

    if (lesson.videoFile) {
      const url = URL.createObjectURL(lesson.videoFile);
      activeObjectUrlRef.current = url;
      setPreviewVideoUrl(url);
    } else if (lesson.videoUrl) {
      setPreviewVideoUrl(lesson.videoUrl);
    }
    setPreviewVideoTitle(lesson.title);
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const validateBasicInfo = () => {
    if (!courseInfo.title || !courseInfo.title.trim()) {
      showToast("Course Title is required!");
      return false;
    }
    if (!courseInfo.category_id) {
      showToast("Course Category is required!");
      return false;
    }
    if (!courseInfo.thumbnail) {
      showToast("Course Thumbnail Image is required!");
      return false;
    }
    if (!courseInfo.description || !courseInfo.description.trim()) {
      showToast("Course Description is required!");
      return false;
    }
    if (courseInfo.description.length > 1500) {
      showToast("Course Description cannot exceed 1500 characters!");
      return false;
    }
    if (!courseInfo.whatYouLearn || !courseInfo.whatYouLearn.trim()) {
      showToast("What You Will Learn is required!");
      return false;
    }
    if (courseInfo.whatYouLearn.length > 600) {
      showToast("What You Will Learn cannot exceed 600 characters!");
      return false;
    }
    if (courseInfo.title && courseInfo.title.length > 80) {
      showToast("Course Title cannot exceed 80 characters!");
      return false;
    }

    return true;
  };

  const validateSectionQuiz = (section, sectionIndex) => {
    const sectionLabel = section.title?.trim() ? `"${section.title.trim()}"` : `Section ${sectionIndex}`;
    if (!section.showQuiz) return true;

    if (!section.quiz || !section.quiz.title || !section.quiz.title.trim()) {
      showToast(`Quiz in ${sectionLabel} must have a title!`);
      return false;
    }

    const questions = section.quiz.questions || [];
    if (questions.length === 0) {
      showToast(`Quiz in ${sectionLabel} must have at least one question!`);
      return false;
    }

    for (let idx = 0; idx < questions.length; idx++) {
      const q = questions[idx];
      if (!q.text || !q.text.trim()) {
        showToast(`Question ${idx + 1} in ${sectionLabel} quiz cannot be empty!`);
        return false;
      }

      const nonEmptyOptions = q.options.filter(o => o.text && o.text.trim() !== "");
      if (nonEmptyOptions.length < 2) {
        showToast(`Question ${idx + 1} in ${sectionLabel} quiz must have at least 2 filled options!`);
        return false;
      }

      const hasCorrect = nonEmptyOptions.some(opt => opt.isCorrect);
      if (!hasCorrect) {
        showToast(`Please select a correct answer among the filled options for Question ${idx + 1} in ${sectionLabel} quiz!`);
        return false;
      }
    }

    return true;
  };

  const validateCurriculum = () => {
    if (sections.length === 0) {
      showToast("Please add at least one section first!");
      return false;
    }

    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];
      if (!section.title || !section.title.trim()) {
        showToast(`Section ${i + 1} must have a title!`);
        return false;
      }

      if (section.lessons.length === 0) {
        showToast(`Please add at least one video lesson in Section "${section.title}"!`);
        return false;
      }

      for (let j = 0; j < section.lessons.length; j++) {
        const lesson = section.lessons[j];
        if (!lesson.title || !lesson.title.trim()) {
          showToast(`Lesson ${j + 1} in Section "${section.title}" must have a title!`);
          return false;
        }
      }

      if (!validateSectionQuiz(section, i + 1)) {
        return false;
      }
    }
    return true;
  };


  useEffect(() => {
    if (location.state?.toastMessage) {
      showToast(location.state.toastMessage);
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  useEffect(() => {
    axiosClient.get("/category")
      .then(res => {
        if (res.data && res.data.data) {
          setCategoriesList(res.data.data);
          if (res.data.data.length > 0 && !editMode) {
            setCourseInfo(prev => ({
              ...prev,
              category_id: res.data.data[0].id,
              category: res.data.data[0].name
            }));
          }
        }
      })
      .catch(err => {
        console.error("Failed to load categories:", err);
      });
  }, [editMode]);

  useEffect(() => {
    if (editMode && editCourseId) {
      axiosClient.get(`/courses/me/${editCourseId}`)
        .then(res => {
          if (res.data && res.data.courses) {
            const c = res.data.courses;
            setCourseInfo({
              title: c.title_en || "",
              description: c.description || "",
              whatYouLearn: c.what_you_learn || "",
              category: c.category?.[0]?.name || "Web Design",
              category_id: c.category?.[0]?.id || "",
              thumbnail: c.thumbnailUrl || null,
              thumbnailFile: null
            });
            setPricing({
              price: c.price || "49.99",
              original_price: c.original_price || c.price || "49.99",
              mode: parseFloat(c.price || 0) === 0 ? "free" : "premium"
            });

            // Map sections and lessons
            if (c.sections && c.sections.length > 0) {
              const secIds = new Set();
              const lesIds = new Set();

              const formatDuration = (secs) => {
                if (!secs) return "00:00";
                const m = Math.floor(secs / 60);
                const s = secs % 60;
                return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
              };

              const mappedSections = c.sections.map(sec => {
                secIds.add(sec.id);
                const hasQuiz = sec.quiz && sec.quiz.questions && sec.quiz.questions.length > 0;
                return {
                  id: sec.id,
                  title: sec.title,
                  lessons: (sec.lessons || []).map(l => {
                    lesIds.add(l.id);
                    return {
                      id: l.id,
                      title: l.title,
                      duration: formatDuration(l.duration_secs),
                      duration_secs: l.duration_secs || 0,
                      access: l.is_free_preview ? "Preview" : "Paid",
                      videoFile: null,
                      videoUrl: l.videoUrl
                    };
                  }),
                  quiz: sec.quiz ? {
                    title: sec.quiz.title || "",
                    questions: (sec.quiz.questions || []).map(q => ({
                      text: q.question || "",
                      options: (q.options || []).map(optText => ({
                        text: optText || "",
                        isCorrect: optText === q.correct_answer
                      }))
                    }))
                  } : { title: "", questions: [] },
                  showQuiz: hasQuiz
                };
              });

              setSections(mappedSections);
              setOriginalSectionIds(secIds);
              setOriginalLessonIds(lesIds);

              // Set next ID counters to prevent overlaps
              const maxSecId = Math.max(...c.sections.map(s => s.id), 1);
              setNextSectionId(maxSecId + 1);

              let maxLId = 1;
              c.sections.forEach(s => {
                if (s.lessons && s.lessons.length > 0) {
                  const sMax = Math.max(...s.lessons.map(l => l.id));
                  if (sMax > maxLId) maxLId = sMax;
                }
              });
              setNextLessonId(maxLId + 1);
            }
          }
        })
        .catch(err => {
          console.error("Failed to load course details for editing:", err);
        });
    }
  }, [editMode, editCourseId]);

  const addSection = () => {
    // Validate every existing section before allowing a new one
    for (let i = 0; i < sections.length; i++) {
      const s = sections[i];
      const label = s.title?.trim() ? `"${s.title.trim()}"` : `Section ${i + 1}`;

      // 1. Section title must be filled
      if (!s.title || !s.title.trim()) {
        showToast(`Please enter a title for ${label} before adding a new section!`);
        return;
      }

      // 2. Every video lesson title must be filled
      const emptyLesson = s.lessons.find(l => !l.title || !l.title.trim());
      if (emptyLesson) {
        showToast(`Please fill in all video lesson titles in ${label} before adding a new section!`);
        return;
      }

      // 3. If a quiz is active, validate it
      if (!validateSectionQuiz(s, i + 1)) {
        return;
      }
    }

    setSections(prev => [...prev, {
      id: nextSectionId,
      title: "",
      lessons: [],
      quiz: { title: "", questions: [] },
      showQuiz: false,
    }]);
    setNextSectionId(n => n + 1);
    showToast("New section added!");
  };

  const updateSectionTitle = (id, title) => {
    setSections(prev => prev.map(s => s.id === id ? { ...s, title } : s));
  };

  const deleteSection = (id) => {
    if (sections.length === 1) return showToast("You need at least one section.");
    setSections(prev => prev.filter(s => s.id !== id));
    showToast("Section removed.");

    // Delete section from database if it already existed
    if (editMode && originalSectionIds.has(id)) {
      axiosClient.delete(`/course/${editCourseId}/section/${id}`)
        .catch(err => console.error("Failed to delete section in DB:", err));
    }
  };

  const addLesson = (sectionId, lesson) => {
    // Only default to Free Preview if it's the first lesson of the first section of the course
    const section = sections.find(s => s.id === sectionId);
    const isFirstSection = sections.length > 0 && sections[0].id === sectionId;
    const isFirstLesson = section && section.lessons.length === 0;
    const defaultToPreview = isFirstSection && isFirstLesson;

    const newLesson = {
      id: lesson.id || nextLessonId,
      ...lesson,
      access: defaultToPreview ? "Preview" : "Paid",
      duration_secs: parseDurationToSeconds(lesson.duration)
    };
    if (!lesson.id) {
      setNextLessonId(n => n + 1);
    }
    setSections(prev => prev.map(s =>
      s.id === sectionId ? { ...s, lessons: [...s.lessons, newLesson] } : s
    ));
    showToast(defaultToPreview ? "First lesson set to Free Preview automatically!" : "Lesson added!");
  };

  const deleteLesson = (sectionId, lessonId) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId ? { ...s, lessons: s.lessons.filter(l => l.id !== lessonId) } : s
    ));
    showToast("Lesson removed.");

    // Delete lesson from database if it already existed
    if (editMode && originalLessonIds.has(lessonId)) {
      axiosClient.delete(`/lesson/${lessonId}`)
        .catch(err => console.error("Failed to delete lesson in DB:", err));
    }
  };

  const performSaveOutline = async () => {
    const sectionsMeta = sections.map((section, i) => ({
      title: section.title ? section.title.trim() : `Section ${i + 1}`,
      position: i + 1,
      lessons: section.lessons.map((lesson, j) => ({
        title: lesson.title ? lesson.title.trim() : `Lesson ${j + 1}`,
        is_free_preview: lesson.access === "Preview",
        position: j + 1,
        hasVideo: false,
        videoIndex: null,
        duration_secs: lesson.duration_secs || 0,
      })),
      quiz: (section.quiz?.questions?.length > 0)
        ? {
          title: section.quiz.title,
          questions: section.quiz.questions.map((q, idx) => {
            const correctOpt = q.options.find(o => o.isCorrect);
            return {
              question: q.text,
              options: q.options.map(o => o.text),
              correct_answer: correctOpt ? correctOpt.text : "",
              explanation: "",
              position: idx + 1,
            };
          }),
        }
        : null,
    }));

    const meta = {
      course: {
        title_en: courseInfo.title.trim(),
        description: courseInfo.description ? courseInfo.description.trim() : "",
        price: pricing.mode === "free" ? "0.00" : pricing.price,
        original_price: pricing.original_price,
        what_you_learn: courseInfo.whatYouLearn ? courseInfo.whatYouLearn.trim() : "",
        category_id: courseInfo.category_id || null,
        meta_title: courseInfo.meta_title || null,
        meta_keywords: courseInfo.meta_keywords || null,
        meta_description: courseInfo.meta_description || null,
      },
      sections: sectionsMeta,
      submitForReview: false
    };

    const formData = new FormData();
    formData.append("meta", JSON.stringify(meta));
    if (courseInfo.thumbnailFile) formData.append("thumbnail", courseInfo.thumbnailFile);

    if (editMode && editCourseId) {
      const courseData = new FormData();
      courseData.append("title_en", courseInfo.title.trim());
      courseData.append("description", courseInfo.description ? courseInfo.description.trim() : "");
      courseData.append("price", pricing.mode === "free" ? "0.00" : pricing.price);
      courseData.append("original_price", pricing.original_price);
      courseData.append("what_you_learn", courseInfo.whatYouLearn ? courseInfo.whatYouLearn.trim() : "");
      if (courseInfo.category_id) courseData.append("category_id", courseInfo.category_id);
      if (courseInfo.thumbnailFile) courseData.append("thumbnail", courseInfo.thumbnailFile);

      await axiosClient.put(`/courses/${editCourseId}`, courseData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        let sectionId = section.id;

        if (originalSectionIds.has(section.id)) {
          await axiosClient.put(`/course/${editCourseId}/section/${section.id}`, {
            title: section.title.trim() || `Section ${i + 1}`,
            position: i + 1,
          });
        } else {
          const sectionRes = await axiosClient.post(`/course/${editCourseId}/section`, {
            title: section.title.trim() || `Section ${i + 1}`,
            position: i + 1,
          });
          sectionId = sectionRes.data.section.id;
        }

        for (let j = 0; j < section.lessons.length; j++) {
          const lesson = section.lessons[j];
          const lessonData = new FormData();
          lessonData.append("title", lesson.title ? lesson.title.trim() : `Lesson ${j + 1}`);
          lessonData.append("is_free_preview", lesson.access === "Preview");
          lessonData.append("position", j + 1);

          if (originalLessonIds.has(lesson.id)) {
            await axiosClient.put(`/lesson/${lesson.id}`, lessonData);
          } else {
            await axiosClient.post(`/section/${sectionId}/lesson`, lessonData);
          }
        }

        if (section.quiz?.questions?.length > 0) {
          const quizRes = await axiosClient.post(`/courses/${editCourseId}/quizzes`, {
            title: section.quiz.title,
            sectionId,
          });
          const quizId = quizRes.data.data.id;
          const formattedQuestions = section.quiz.questions.map((q, idx) => {
            const correctOpt = q.options.find(o => o.isCorrect);
            return {
              question: q.text,
              options: q.options.map(o => o.text),
              correct_answer: correctOpt ? correctOpt.text : "",
              explanation: "",
              position: idx + 1,
            };
          });
          await axiosClient.post(`/quizzes/${quizId}/questions`, { questions: formattedQuestions });
        }
      }

      return editCourseId;
    } else {
      const res = await axiosClient.post("/courses/async-create", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      const { courseId } = res.data;
      return courseId;
    }
  };

  const uploadLessonVideo = async (sectionId, lessonId, file) => {
    if (!originalLessonIds.has(lessonId)) {
      try {
        setIsSubmitting(true);
        setSubmissionStatus("Saving course outline...");

        const savedCourseId = await performSaveOutline();

        const res = await axiosClient.get(`/courses/me/${savedCourseId}`);
        const c = res.data.courses;

        const lesIds = new Set();
        const secIds = new Set();
        
        const dbSections = (c.sections || []).map((sec, sIdx) => {
          secIds.add(sec.id);
          const localSec = sections[sIdx];
          return {
            id: sec.id,
            title: sec.title || "",
            position: sec.position,
            lessons: (sec.lessons || []).map((l, lIdx) => {
              lesIds.add(l.id);
              const localLes = localSec?.lessons?.[lIdx];
              return {
                id: l.id,
                title: l.title || "",
                duration: l.duration_secs ? `${Math.floor(l.duration_secs / 60).toString().padStart(2, '0')}:${(l.duration_secs % 60).toString().padStart(2, '0')}` : "00:00",
                access: l.is_free_preview ? "Preview" : "Paid",
                videoUrl: l.videoUrl || null,
                videoPublicId: l.videoPublicId || null,
                videoFile: localLes?.videoFile || null
              };
            })
          };
        });

        setOriginalSectionIds(secIds);
        setOriginalLessonIds(lesIds);
        setSections(dbSections);
        
        location.state = { ...location.state, courseId: savedCourseId };
        
        setIsSubmitting(false);

        let targetSectionIdx = sections.findIndex(s => s.id === sectionId);
        if (targetSectionIdx !== -1) {
          const localSec = sections[targetSectionIdx];
          let targetLessonIdx = localSec.lessons.findIndex(l => l.id === lessonId);
          if (targetLessonIdx !== -1) {
            const realSection = dbSections[targetSectionIdx];
            const realLesson = realSection.lessons[targetLessonIdx];
            if (realLesson) {
              uploadLessonVideo(realSection.id, realLesson.id, file);
            }
          }
        }
      } catch (err) {
        console.error(err);
        setIsSubmitting(false);
        showToast("Failed to save outline before upload.");
      }
      return;
    }

    setUploadingLessons(prev => ({ ...prev, [lessonId]: 0 }));

    const formData = new FormData();
    formData.append("video", file);

    try {
      const res = await axiosClient.put(`/lesson/${lessonId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadingLessons(prev => ({ ...prev, [lessonId]: percent }));
        }
      });

      const updatedLesson = res.data.lessonWithsection;
      setSections(prev => prev.map(s => {
        if (s.id === sectionId) {
          return {
            ...s,
            lessons: s.lessons.map(l => {
              if (l.id === lessonId) {
                const duration_mins = Math.floor((updatedLesson?.duration_secs || 0) / 60);
                const duration_secs = Math.floor((updatedLesson?.duration_secs || 0) % 60);
                const formatted = `${String(duration_mins).padStart(2, '0')}:${String(duration_secs).padStart(2, '0')}`;
                return {
                  ...l,
                  videoUrl: updatedLesson?.videoUrl,
                  videoPublicId: updatedLesson?.videoPublicId,
                  duration: formatted,
                  videoFile: null
                };
              }
              return l;
            })
          };
        }
        return s;
      }));

      showToast("Video uploaded successfully!");
    } catch (err) {
      console.error(err);
      showToast("Failed to upload video.");
    } finally {
      setUploadingLessons(prev => {
        const next = { ...prev };
        delete next[lessonId];
        return next;
      });
    }
  };

  const toggleAccess = (sectionId, lessonId) => {
    // Prevent toggling the first lesson of the entire course
    const firstSection = sections[0];
    const firstLesson = firstSection?.lessons?.[0];
    if (firstSection && firstLesson && firstSection.id === sectionId && firstLesson.id === lessonId) {
      showToast("The first lesson of the course must remain a Free Preview!");
      return;
    }

    setSections(prev => prev.map(s =>
      s.id === sectionId
        ? {
          ...s,
          lessons: s.lessons.map(l =>
            l.id === lessonId
              ? { ...l, access: l.access === "Paid" ? "Preview" : "Paid" }
              : l
          )
        }
        : s
    ));
  };

  const updateLessonTitle = (sectionId, lessonId, newTitle) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId
        ? {
          ...s,
          lessons: s.lessons.map(l =>
            l.id === lessonId ? { ...l, title: newTitle } : l
          )
        }
        : s
    ));
  };

  const selectVideoFile = (sectionId, lessonId, file, duration) => {
    setSections(prev => prev.map(s => {
      if (s.id === sectionId) {
        return {
          ...s,
          lessons: s.lessons.map(l => {
            if (l.id === lessonId) {
              return {
                ...l,
                videoFile: file,
                duration: duration,
                duration_secs: parseDurationToSeconds(duration)
              };
            }
            return l;
          })
        };
      }
      return s;
    }));
    showToast("Video file selected! It will upload when you save/publish.");
  };

  const updateQuizTitle = (sectionId, newTitle) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId
        ? {
          ...s,
          quiz: { ...s.quiz, title: newTitle }
        }
        : s
    ));
  };

  const [quizModal, setQuizModal] = useState(null);

  const handleAddQuiz = (sectionId) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId ? { ...s, showQuiz: true } : s
    ));
    showToast("Interactive Quiz added!");
  };

  const handleRemoveQuiz = (sectionId) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId ? { ...s, showQuiz: false, quiz: { title: "", questions: [] } } : s
    ));
    showToast("Quiz removed!");
  };

  const handleBuildQuestions = (sectionId) => {
    setQuizModal(sectionId);
  };

  const validateDraft = () => {
    if (!courseInfo.title || !courseInfo.title.trim()) {
      showToast("Course Title is required to save a draft!");
      return false;
    }
    return true;
  };

  const handlePublish = async (submitForReview = true) => {
    if (isSubmitting) return;
    if (submitForReview) {
      if (!validateBasicInfo()) {
        setActiveStep("Basic Info");
        return;
      }

      if (!validateCurriculum()) {
        setActiveStep("Curriculum");
        return;
      }
    } else {
      if (!validateDraft()) {
        return;
      }
    }

    try {
      setIsSubmitting(true);
      setSubmissionStatus("Saving outline & preparing background uploads...");

      // 1. Save the outline first
      const savedCourseId = await performSaveOutline();

      // 2. Fetch the newly created structure with real database IDs
      const res = await axiosClient.get(`/courses/me/${savedCourseId}`);
      const c = res.data.courses;

      // 3. Match the local videoFiles to the database lesson IDs by position
      const filesToUpload = [];
      c.sections.forEach((sec, sIdx) => {
        const localSec = sections[sIdx];
        sec.lessons.forEach((l, lIdx) => {
          const localLes = localSec?.lessons?.[lIdx];
          if (localLes?.videoFile) {
            filesToUpload.push({
              lessonId: l.id,
              file: localLes.videoFile,
              title: l.title || "Lesson Video"
            });
          }
        });
      });

      // 4. Trigger the background upload queue
      addUploadJob(savedCourseId, courseInfo.title.trim(), filesToUpload, submitForReview);

      // Clear local storage draft upon successful upload/save
      localStorage.removeItem("plovdev_course_creator_draft");

      setIsSubmitting(false);

      // Redirect immediately to mycourse
      navigate("/instructor/mycourse", { 
        state: { 
          activeTab: submitForReview ? "Pending" : "Draft", 
          toastMessage: submitForReview 
            ? "Course outline created! Video uploads will continue in the background."
            : "Course draft saved! Video uploads will continue in the background." 
        } 
      });

    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.message || err.message || "Failed to save course";
      showToast(`Error: ${errMsg}`);
      setIsSubmitting(false);
    }
  };

  if (isPendingLimitReached && !editMode) {
    return (
      <div className="course-creator-page relative w-full flex-1 animate-entrance flex items-center justify-center p-6">
        <div className="max-w-xl w-full bg-white dark:bg-slate-900 border border-amber-205 dark:border-amber-955/60 rounded-3xl p-8 shadow-lg text-center flex flex-col items-center gap-6">
          <div className="w-16 h-16 bg-amber-100 dark:bg-amber-955/30 rounded-2xl flex items-center justify-center text-amber-500 dark:text-amber-400">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight font-jakarta mb-2">
              Pending Submissions Limit Reached
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-inter leading-relaxed">
              You currently have <strong className="text-amber-500 dark:text-amber-400">{pendingCount} courses</strong> pending administrator review.
              To maintain platform quality and prevent spam, creators are limited to 5 pending courses at a time.
            </p>
          </div>
          <div className="flex gap-4 w-full">
            <button
              onClick={() => navigate("/instructor/mycourse")}
              className="flex-1 px-6 py-3.5 bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-sm rounded-2xl shadow-md transition-all cursor-pointer border-none font-jakarta"
            >
              Manage My Courses
            </button>
            <button
              onClick={() => navigate("/instructor")}
              className="flex-1 px-6 py-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-250 font-bold text-sm rounded-2xl transition-all cursor-pointer border-none font-jakarta"
            >
              Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="course-creator-page relative w-full flex-1 animate-entrance h-full flex flex-col">

      <style>{`
        .course-creator-page .course-creator-yellow-button,
        .course-creator-page .course-creator-yellow-button:hover,
        .course-creator-page .course-creator-yellow-button:active,
        .course-creator-page .course-creator-yellow-button:focus,
        .course-creator-page .course-creator-step-button-active,
        .course-creator-page .course-creator-step-button-active:hover,
        .course-creator-page .course-creator-step-button-active:active,
        .course-creator-page .course-creator-step-button-active:focus,
        .course-creator-page button.bg-yellow-400,
        .course-creator-page button.bg-yellow-400:hover,
        .course-creator-page button.bg-yellow-400:active,
        .course-creator-page button.bg-yellow-400:focus,
        .course-creator-page button.bg-yellow-50,
        .course-creator-page button.bg-yellow-50:hover,
        .course-creator-page button.bg-yellow-50:active,
        .course-creator-page button.bg-yellow-50:focus {
          background-color: #facc15 !important;
          border-color: #eab308 !important;
          color: #0f172a !important;
        }

        .course-creator-page .course-creator-yellow-button *,
        .course-creator-page .course-creator-step-button-active *,
        .course-creator-page button.bg-yellow-400 *,
        .course-creator-page button.bg-yellow-50 * {
          color: #0f172a !important;
        }

        .course-creator-page .course-creator-step-panel {
          position: relative;
        }

        .course-creator-page .course-creator-step-panel button {
          position: relative;
          z-index: 20;
          background: transparent !important;
          border: none !important;
          padding: 0.75rem 1.25rem !important;
          transition: color 0.3s ease;
        }

        .course-creator-page .course-creator-step-panel button.course-creator-step-button-active-ref,
        .course-creator-page .course-creator-step-panel button.course-creator-step-button-active-ref * {
          color: #0f172a !important;
        }

        .course-creator-page .course-creator-step-panel button.course-creator-step-button-inactive {
          color: #64748b !important;
        }

        .dark .course-creator-page .course-creator-step-panel button.course-creator-step-button-inactive {
          color: #94a3b8 !important;
        }

        .course-creator-page .course-creator-step-indicator-arrow {
          position: absolute;
          background-color: #facc15 !important;
          border-radius: 12px !important;
          z-index: 10;
          transition: all 0.3s cubic-bezier(0.25, 1, 0.5, 1);
        }

        .course-creator-page .course-creator-curriculum-header {
          position: sticky;
          top: 0;
          z-index: 20;
        }

        .course-creator-page .course-creator-step-panel svg:not(.lucide),
        .course-creator-page .course-creator-step-panel button svg:not(.lucide) {
          fill: currentColor !important;
        }

        .course-creator-page .course-creator-dark-button,
        .course-creator-page .course-creator-dark-button:hover,
        .course-creator-page .course-creator-dark-button:active,
        .course-creator-page .course-creator-dark-button:focus,
        .course-creator-page button.bg-gray-900,
        .course-creator-page button.bg-gray-900:hover,
        .course-creator-page button.bg-gray-900:active,
        .course-creator-page button.bg-gray-900:focus {
          background-color: #111827 !important;
          border-color: #111827 !important;
          color: #ffffff !important;
        }

        .course-creator-page .course-creator-dark-button *,
        .course-creator-page button.bg-gray-900 * {
          color: #ffffff !important;
        }

        .course-creator-page .course-creator-step-panel,
        .course-creator-page .course-creator-stat-card {
          background-color: #ffffff;
        }

        .dark .course-creator-page .course-creator-step-panel,
        .dark .course-creator-page .course-creator-stat-card {
          background-color: #121212 !important;
          border-color: #2a2a2a !important;
        }

        .dark .course-creator-page .course-creator-step-button-inactive:hover {
          background-color: #1a1a1a !important;
          color: #ffffff !important;
        }

        @media (max-width: 1023px) {
          .course-creator-page .course-creator-step-panel {
            position: relative !important;
            top: auto !important;
            z-index: 30 !important;
            width: 100% !important;
            display: flex;
            align-items: center;
            gap: 0.5rem;
            padding: 0.625rem 1rem !important;
            overflow-x: auto;
            background-color: #ffffff !important;
            border-bottom: 1px solid rgb(229 231 235) !important;
            border-top: none !important;
            box-shadow: 0 8px 18px rgb(15 23 42 / 0.04) !important;
            scrollbar-width: none;
          }

          .course-creator-page .course-creator-step-panel::-webkit-scrollbar {
            display: none;
          }

          .course-creator-page .course-creator-step-panel button {
            width: auto !important;
            min-height: 2.25rem;
            flex: 0 0 auto;
            margin: 0 !important;
            padding: 0.45rem 0.7rem !important;
            border-radius: 999px !important;
            white-space: nowrap;
            font-size: 0.78rem;
          }

          .course-creator-page .course-creator-step-panel button {
            padding: 0.45rem 0.75rem !important;
          }

          .course-creator-page .course-creator-step-indicator-arrow {
            border-radius: 8px !important;
          }

          .course-creator-page .course-creator-curriculum-header {
            top: 60px !important;
            z-index: 25 !important;
          }

          .course-creator-page .course-creator-step-panel button span {
            font-size: 0.78rem !important;
          }

          .course-creator-page .course-creator-step-panel button .ml-auto {
            display: none;
          }

          .course-creator-page .course-creator-main-content {
            padding-bottom: 20px !important;
          }

          .course-creator-page .course-creator-curriculum-content {
            width: 100%;
            max-width: 56rem;
            margin-left: auto !important;
            margin-right: auto !important;
            overflow: visible !important;
            display: flex;
            flex-direction: column;
            align-items: center;
          }

          .course-creator-page .course-creator-curriculum-content > * {
            width: 100%;
          }
        }
      `}</style>
      <div className="flex flex-col w-full gap-4 h-full min-h-0">

        {/* Header Row / Welcome Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/60 backdrop-blur-md border border-amber-300/80 p-6 rounded-2xl shadow-lg admin-welcome-banner flex-shrink-0">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-955 dark:text-white tracking-tight font-jakarta">
              {editMode ? "Edit Course" : "Create Course"}
            </h1>
            <p className="text-xs text-slate-800 dark:text-slate-350 font-semibold mt-1">
              {editMode 
                ? "Modify and update your existing course details and curriculum structure." 
                : "Create and structure a new course to share your knowledge with the world."}
            </p>
          </div>
          <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/40 dark:bg-emerald-950/20 px-4 py-2 rounded-xl border border-emerald-300/80 text-xs font-bold text-emerald-800 dark:text-emerald-450 transition-colors">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
          </div>
        </div>

        {/* Step panel */}
        <div
          ref={stepPanelRef}
          className="course-creator-step-panel flex-shrink-0 z-10 w-full bg-white dark:bg-slate-900 py-3.5 px-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-row items-center gap-3 overflow-x-auto relative"
        >
          {/* Sliding Indicator */}
          <div
            className="course-creator-step-indicator-arrow"
            style={{
              left: `${indicatorStyle.left}px`,
              top: `${indicatorStyle.top}px`,
              width: `${indicatorStyle.width}px`,
              height: `${indicatorStyle.height}px`,
            }}
          />

          <button
            onClick={() => setActiveStep("Basic Info")}
            className={`flex items-center gap-3 px-5 py-3 rounded-xl transition-colors cursor-pointer flex-shrink-0 ${activeStep === "Basic Info"
              ? "course-creator-step-button-active-ref text-gray-900 font-bold"
              : "course-creator-step-button-inactive text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-800 font-semibold"
              }`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-sm">Basic Info</span>
          </button>

          <button
            onClick={() => {
              if (validateBasicInfo()) {
                setActiveStep("Curriculum");
              }
            }}
            className={`flex items-center gap-3 px-5 py-3 rounded-xl transition-colors cursor-pointer flex-shrink-0 ${activeStep === "Curriculum"
              ? "course-creator-step-button-active-ref text-gray-900 font-bold"
              : "course-creator-step-button-inactive text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-800 font-semibold"
              }`}
          >
            <LayoutGrid className="w-5 h-5" />
            <span className="text-sm">Curriculum</span>
          </button>

          <button
            onClick={() => {
              if (validateBasicInfo() && validateCurriculum()) {
                setActiveStep("Pricing");
              }
            }}
            className={`flex items-center gap-3 px-5 py-3 rounded-xl transition-colors cursor-pointer flex-shrink-0 ${activeStep === "Pricing"
              ? "course-creator-step-button-active-ref text-gray-900 font-bold"
              : "course-creator-step-button-inactive text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-800 font-semibold"
              }`}
          >
            <CircleDollarSign className="w-5 h-5" />
            <span className="text-sm">Pricing</span>
          </button>
        </div>

        {/* Main content */}
        <div className="course-creator-main-content w-full flex-1 overflow-y-auto instructor-scroll">
          {activeStep === "Basic Info" && (
            <div className="flex flex-col gap-6 max-w-5xl mx-auto pb-12">
              <BasicInfoForm
                courseInfo={courseInfo}
                setCourseInfo={setCourseInfo}
                categoriesList={categoriesList}
                onShowToast={showToast}
              />
              <div className="flex justify-between items-center w-full">
                <button
                  onClick={() => handlePublish(false)}
                  disabled={isSubmitting}
                  className="px-6 py-3.5 bg-slate-100 hover:bg-slate-205 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold text-sm rounded-2xl transition-all cursor-pointer border-none font-jakarta disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Save Draft
                </button>
                <button
                  onClick={() => {
                    if (validateBasicInfo()) {
                      setActiveStep("Curriculum");
                    }
                  }}
                  className="px-8 py-3.5 bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold text-sm rounded-2xl shadow-md hover:shadow-yellow-400/20 transition-all cursor-pointer border-none font-jakarta"
                >
                  Continue to Curriculum
                </button>
              </div>
            </div>
          )}

          {activeStep === "Curriculum" && (
            <main className="course-creator-curriculum-content w-full max-w-5xl mx-auto pb-12 animate-entrance">
              <div className="course-creator-curriculum-header sticky top-0 z-20 flex items-center justify-between gap-3 mb-6 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-md px-4 py-4 -mx-4 rounded-2xl">
                <div className="min-w-0">
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-jakarta leading-tight">Curriculum</h1>
                  {totalVideoSize > 0 ? (
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 font-inter truncate">
                      Total Selected Videos Size: <strong className="text-amber-500">{totalVideoSize.toFixed(1)} MB</strong>
                    </p>
                  ) : (
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 font-inter truncate">Add sections, lessons, and quizzes to your course.</p>
                  )}
                </div>
                <button
                  onClick={addSection}
                  className="flex items-center gap-2 px-4 sm:px-5 py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-sm rounded-full shadow-md transition-all cursor-pointer border-none whitespace-nowrap shrink-0"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                  </svg>
                  New Section
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm w-full space-y-6">
                {sections.length > 0 ? (
                  sections.map((section, idx) => (
                    <Section
                      key={section.id}
                      sectionIndex={idx + 1}
                      section={section}
                      onUpdateTitle={updateSectionTitle}
                      onAddLesson={addLesson}
                      onDeleteLesson={deleteLesson}
                      onToggleAccess={toggleAccess}
                      onDelete={deleteSection}
                      onBuildQuestions={handleBuildQuestions}
                      onPreviewVideo={handlePreviewVideo}
                      onAddQuiz={handleAddQuiz}
                      onUpdateLessonTitle={updateLessonTitle}
                      onRemoveQuiz={handleRemoveQuiz}
                      onUpdateQuizTitle={updateQuizTitle}
                      onShowToast={showToast}
                      onSelectVideoFile={selectVideoFile}
                      uploadingLessons={uploadingLessons}
                      originalLessonIds={originalLessonIds}
                    />
                  ))
                ) : (
                  <div className="text-center py-12 text-slate-400 dark:text-slate-500 font-inter">
                    No sections added yet. Click "Add New Section" above to start building your curriculum.
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center mt-6 w-full">
                <button
                  onClick={() => handlePublish(false)}
                  disabled={isSubmitting}
                  className="px-6 py-3.5 bg-slate-100 hover:bg-slate-205 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold text-sm rounded-2xl transition-all cursor-pointer border-none font-jakarta disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Save Draft
                </button>
                <button
                  onClick={() => {
                    if (validateBasicInfo() && validateCurriculum()) {
                      setActiveStep("Pricing");
                    }
                  }}
                  className="px-8 py-3.5 bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold text-sm rounded-2xl shadow-md hover:shadow-yellow-400/20 transition-all cursor-pointer border-none font-jakarta"
                >
                  Continue to Pricing &amp; SEO
                </button>
              </div>
            </main>
          )}

          {activeStep === "Pricing" && <PricingForm pricing={pricing} setPricing={setPricing} onPublish={() => handlePublish(true)} onSaveDraft={() => handlePublish(false)} isSubmitting={isSubmitting} />}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-sm font-medium px-5 py-2.5 rounded-full shadow-lg z-50 animate-bounce-in">
          {toast}
        </div>
      )}

      {/* Quiz Modal */}
      {quizModal && (
        <BuildQuestionsModal
          onClose={() => setQuizModal(null)}
          initialQuestions={sections.find(s => s.id === quizModal)?.quiz?.questions || []}
          showToast={showToast}
          onSave={(updatedQuestions) => {
            setSections(prev => prev.map(s =>
              s.id === quizModal
                ? { ...s, quiz: { ...s.quiz, questions: updatedQuestions } }
                : s
            ));
            setQuizModal(null);
            showToast("Quiz saved!");
          }}
        />
      )}

      {/* Video Preview Modal */}
      {previewVideoUrl && createPortal(
        <div className="fixed inset-0 bg-black/80 z-[9999] flex items-center justify-center p-4" onClick={() => setPreviewVideoUrl("")}>
          <div className="bg-gray-900 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
              <h3 className="text-sm font-bold text-white truncate max-w-[80%]">{previewVideoTitle}</h3>
              <button onClick={() => setPreviewVideoUrl("")} className="text-gray-400 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="aspect-video bg-black flex items-center justify-center">
              <video
                src={previewVideoUrl}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-contain"
              />
            </div>
          </div>
        </div>,
        document.body
      )}



      {/* Publish Success Modal */}
      {showPublishSuccessModal && createPortal(
        <div className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4" onClick={() => { setShowPublishSuccessModal(false); navigate("/instructor/mycourse", { state: { activeTab: "Pending" } }); }}>
          <div className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 p-8 rounded-3xl shadow-2xl flex flex-col items-center max-w-sm w-full text-center animate-entrance" onClick={e => e.stopPropagation()}>
            <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-amber-955/20 border border-amber-100 dark:border-amber-900/50 flex items-center justify-center mb-5">
              <svg className="w-8 h-8 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white font-jakarta mb-3">Course Submitted</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium font-inter mb-6 leading-relaxed">
              Your course has been successfully submitted and is currently pending review. It is waiting for admin approval. You can manage and track it in your courses list.
            </p>
            <button
              onClick={() => {
                setShowPublishSuccessModal(false);
                navigate("/instructor/mycourse", { state: { activeTab: "Pending" } });
              }}
              className="w-full py-3 bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-sm rounded-2xl shadow-md hover:shadow-amber-400/20 transition-all cursor-pointer border-none font-jakarta"
            >
              Go to My Courses
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
