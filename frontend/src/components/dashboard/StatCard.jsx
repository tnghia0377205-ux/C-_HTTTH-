import React from 'react';

export default function StatCard({ label, value, sub, icon: Icon, onClick }) {
    return (
        <div
            className="stat-card"
            onClick={onClick}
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
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        background: '#eaf6ff',
                        color: '#087bd4',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                    }}
                >
                    <Icon size={20} />
                </div>
            )}
        </div>
    );
}
