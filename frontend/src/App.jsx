import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import StudentRegister from './pages/StudentRegister';
import TeacherRegister from './pages/TeacherRegister';

// Admin pages
import AdminLogin from './pages/AdminLogin';
import AdminRegister from './pages/AdminRegister';
import AdminDashboard from './pages/AdminDashboard';
import AdminResearchAnalytics from './pages/AdminResearchAnalytics';
import AdminAblationConfig from './pages/AdminAblationConfig';
import AdminLiveMetrics from './pages/AdminLiveMetrics';
import AdminSystemConfig from './pages/AdminSystemConfig';

import StudentDashboard from './pages/StudentDashboard';
import StudentTeacherCourses from './pages/StudentTeacherCourses';
import StudentCourseDetails from './pages/StudentCourseDetails';
import StudentWatchVideo from './pages/StudentWatchVideo';
import StudentAdaptiveQuiz from './pages/StudentAdaptiveQuiz';
import StudentPerformanceSheet from './pages/StudentPerformanceSheet';
import StudentStudyRooms from './pages/StudentStudyRooms';
import StudentLiveStudyRoom from './pages/StudentLiveStudyRoom';

import TeacherDashboard from './pages/TeacherDashboard';
import AddCourse from './pages/AddCourse';
import TeacherCourseList from './pages/TeacherCourseList';
import TeacherStudentList from './pages/TeacherStudentList';
import TeacherTranscriptView from './pages/TeacherTranscriptView';
import TeacherConceptView from './pages/TeacherConceptView';
import TeacherStudentDatasetView from './pages/TeacherStudentDatasetView';
import TeacherDatasetManagement from './pages/TeacherDatasetManagement';
import TeacherDatasetDetail from './pages/TeacherDatasetDetail';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* ── Public Auth Routes ───────────────────────────────────────── */}
        <Route path="/login" element={<Login />} />
        <Route path="/register/student" element={<StudentRegister />} />
        <Route path="/register/teacher" element={<TeacherRegister />} />

        {/* ── Admin Auth Routes ────────────────────────────────────────── */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/register" element={<AdminRegister />} />

        {/* ── Protected Admin Routes ───────────────────────────────────── */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/research"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminResearchAnalytics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/ablation"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminAblationConfig />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/metrics"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLiveMetrics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/config"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminSystemConfig />
            </ProtectedRoute>
          }
        />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

        {/* ── Protected Student Routes ─────────────────────────────────── */}
        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute requiredRole="student">
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="/student/home" element={<Navigate to="/student/dashboard" replace />} />
        <Route
          path="/student/teacher/:teacherId"
          element={
            <ProtectedRoute requiredRole="student">
              <StudentTeacherCourses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/course/:courseId"
          element={
            <ProtectedRoute requiredRole="student">
              <StudentCourseDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/course/:courseId/watch"
          element={
            <ProtectedRoute requiredRole="student">
              <StudentWatchVideo />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/course/:courseId/quiz"
          element={
            <ProtectedRoute requiredRole="student">
              <StudentAdaptiveQuiz />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/performance"
          element={
            <ProtectedRoute requiredRole="student">
              <StudentPerformanceSheet />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/study-rooms"
          element={
            <ProtectedRoute requiredRole="student">
              <StudentStudyRooms />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/study-room/:roomId"
          element={
            <ProtectedRoute requiredRole="student">
              <StudentLiveStudyRoom />
            </ProtectedRoute>
          }
        />

        {/* ── Protected Teacher Routes ─────────────────────────────────── */}
        <Route
          path="/teacher/dashboard"
          element={
            <ProtectedRoute requiredRole="teacher">
              <TeacherDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="/teacher/home" element={<Navigate to="/teacher/dashboard" replace />} />
        <Route
          path="/teacher/courses/add"
          element={
            <ProtectedRoute requiredRole="teacher">
              <AddCourse />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/courses"
          element={
            <ProtectedRoute requiredRole="teacher">
              <TeacherCourseList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/courses/:courseId/transcript"
          element={
            <ProtectedRoute requiredRole="teacher">
              <TeacherTranscriptView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/courses/:courseId/concepts"
          element={
            <ProtectedRoute requiredRole="teacher">
              <TeacherConceptView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/students"
          element={
            <ProtectedRoute requiredRole="teacher">
              <TeacherStudentList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/students/:rollNumber"
          element={
            <ProtectedRoute requiredRole="teacher">
              <TeacherStudentDatasetView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/students/:studentId/performance"
          element={
            <ProtectedRoute requiredRole="teacher">
              <StudentPerformanceSheet isTeacherView={true} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/datasets"
          element={
            <ProtectedRoute requiredRole="teacher">
              <TeacherDatasetManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/datasets/:datasetType"
          element={
            <ProtectedRoute requiredRole="teacher">
              <TeacherDatasetDetail />
            </ProtectedRoute>
          }
        />

        {/* ── Redirect old /teacher/research to admin ─────────────────── */}
        <Route path="/teacher/research" element={<Navigate to="/admin/login" replace />} />

        {/* ── Default Fallback ─────────────────────────────────────────── */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AuthProvider>
  );
}
