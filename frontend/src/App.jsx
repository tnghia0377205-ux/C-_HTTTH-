import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';

import Login from './Login.jsx';
import Register from './pages/auth/Register.jsx';
import ForgotPassword from './pages/auth/ForgotPassword.jsx';
import ClubPortal from './pages/auth/ClubPortal.jsx';

import Dashboard from './pages/dashboard/Dashboard.jsx';
import DepartmentList from './pages/departments/DepartmentList.jsx';
import Recruitment from './pages/recruitment/Recruitment.jsx';
import MemberList from './pages/members/MemberList.jsx';
import MemberForm from './pages/members/MemberForm.jsx';
import MemberDetail from './pages/members/MemberDetail.jsx';
import PendingMembers from './pages/members/PendingMembers.jsx';
import MyQR from './pages/members/MyQR.jsx';
import ActivityList from './pages/activities/ActivityList.jsx';
import MemberActivities from './pages/activities/MemberActivities.jsx';
import ActivityDetail from './pages/activities/ActivityDetail.jsx';
import Attendance from './pages/attendance/Attendance.jsx';
import CertificateList from './pages/certificates/CertificateList.jsx';
import PostList from './pages/posts/PostList.jsx';
import FinanceList from './pages/finance/FinanceList.jsx';
import Settings from './pages/settings/Settings.jsx';

import './App.css';

function Loading() {
    return <div className="app-loading">Đang tải hệ thống...</div>;
}

function ProtectedRoute({ children, adminOnly = false, organizerOnly = false }) {
    const { user, loading, isAdmin, isOrganizer } = useAuth();

    if (loading) return <Loading />;
    if (!user) return <Navigate to="/login" replace />;
    if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
    if (organizerOnly && !isOrganizer) return <Navigate to="/" replace />;

    return children;
}

function AuthenticatedShell() {
    const { isOrganizer } = useAuth();

    return (
        <AdminLayout>
            <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/departments" element={<DepartmentList />} />
                <Route path="/my-qr" element={<ProtectedRoute><MyQR /></ProtectedRoute>} />
                <Route
                    path="/activities"
                    element={isOrganizer ? <ActivityList /> : <MemberActivities />}
                />
                <Route path="/activities/:id" element={<ActivityDetail />} />
                <Route
                    path="/attendance"
                    element={<ProtectedRoute organizerOnly><Attendance /></ProtectedRoute>}
                />
                <Route path="/certificates" element={<CertificateList />} />
                <Route
                    path="/recruitment"
                    element={<ProtectedRoute organizerOnly><Recruitment /></ProtectedRoute>}
                />
                <Route
                    path="/members"
                    element={<ProtectedRoute organizerOnly><MemberList /></ProtectedRoute>}
                />
                <Route
                    path="/members/pending"
                    element={<ProtectedRoute adminOnly><PendingMembers /></ProtectedRoute>}
                />
                <Route
                    path="/members/create"
                    element={<ProtectedRoute adminOnly><MemberForm /></ProtectedRoute>}
                />
                <Route
                    path="/members/edit/:id"
                    element={<ProtectedRoute adminOnly><MemberForm /></ProtectedRoute>}
                />
                <Route
                    path="/members/:id"
                    element={<ProtectedRoute organizerOnly><MemberDetail /></ProtectedRoute>}
                />
                <Route path="/posts" element={<PostList />} />
                <Route
                    path="/finance"
                    element={<ProtectedRoute organizerOnly><FinanceList /></ProtectedRoute>}
                />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </AdminLayout>
    );
}

export default function App() {
    const { user, loading } = useAuth();
    if (loading) return <Loading />;

    return (
        <Routes>
            <Route path="/portal" element={<ClubPortal />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route
                path="/login"
                element={user ? <Navigate to="/" replace /> : <Login />}
            />
            <Route
                path="/*"
                element={
                    <ProtectedRoute>
                        <AuthenticatedShell />
                    </ProtectedRoute>
                }
            />
        </Routes>
    );
}
