import React from 'react';
import Sidebar from '../components/layout/Sidebar.jsx';
import Header from '../components/layout/Header.jsx';

export default function AdminLayout({ children }) {
    return (
        <div className="app">
            <Sidebar />
            <main className="main-content">
                <Header />
                {children}
            </main>
        </div>
    );
}
