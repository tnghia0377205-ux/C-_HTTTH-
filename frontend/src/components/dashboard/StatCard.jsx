import React from 'react';

export default function StatCard({ label, value, sub, icon: Icon, onClick }) {
    return (
        <div
            className="stat-card"
            role={onClick ? 'button' : undefined}
            tabIndex={onClick ? 0 : undefined}
            onClick={onClick}
            onKeyDown={onClick ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') onClick();
            } : undefined}
            style={{
                cursor: onClick ? 'pointer' : 'default',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12
            }}
        >
            <div>
                <span>{label}</span>
                <h2>{value}</h2>
                <p>{sub}</p>
            </div>
            {Icon && (
                <div
                    style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: '#eff6ff',
                        border: '1px solid rgba(15, 98, 201, 0.12)',
                        color: '#0f62c9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                    }}
                >
                    <Icon size={19} strokeWidth={1.75} />
                </div>
            )}
        </div>
    );
}
