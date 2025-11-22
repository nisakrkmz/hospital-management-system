"use client";
import { useEffect, useState } from 'react';
import api from '../../utils/api';
import { Users, Stethoscope, Calendar, Activity, ArrowUpRight } from 'lucide-react';

export default function Dashboard() {
    const [stats, setStats] = useState({
        doctors: 0,
        patients: 0,
        appointments: 0
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [doctorsRes, patientsRes, appointmentsRes] = await Promise.all([
                    api.get('/doctors'),
                    api.get('/patients'),
                    api.get('/appointments')
                ]);

                setStats({
                    doctors: doctorsRes.data.length,
                    patients: patientsRes.data.length,
                    appointments: appointmentsRes.data.length
                });
            } catch (error) {
                console.error('Error fetching stats:', error);
            }
        };
        fetchStats();
    }, []);

    const StatCard = ({ title, value, icon: Icon, colorClass, gradientClass }) => (
        <div className={`relative overflow-hidden rounded-xl border border-border bg-card p-6 shadow-sm transition-all hover:shadow-md group`}>
            <div className={`absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity ${gradientClass}`} />
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-muted-foreground">{title}</p>
                    <h3 className="text-3xl font-bold mt-2 tracking-tight">{value}</h3>
                </div>
                <div className={`p-3 rounded-xl ${colorClass} bg-opacity-10`}>
                    <Icon className={`w-6 h-6 ${colorClass.replace('bg-', 'text-')}`} />
                </div>
            </div>
            <div className="mt-4 flex items-center text-xs text-muted-foreground">
                <span className="text-green-500 flex items-center gap-1 font-medium">
                    <ArrowUpRight className="w-3 h-3" />
                    +12%
                </span>
                <span className="ml-2">from last month</span>
            </div>
        </div>
    );

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                <p className="text-muted-foreground mt-1">Overview of your hospital's performance.</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard
                    title="Total Doctors"
                    value={stats.doctors}
                    icon={Stethoscope}
                    colorClass="bg-blue-500 text-blue-500"
                    gradientClass="bg-gradient-to-br from-blue-500 to-blue-600"
                />
                <StatCard
                    title="Total Patients"
                    value={stats.patients}
                    icon={Users}
                    colorClass="bg-emerald-500 text-emerald-500"
                    gradientClass="bg-gradient-to-br from-emerald-500 to-emerald-600"
                />
                <StatCard
                    title="Appointments"
                    value={stats.appointments}
                    icon={Calendar}
                    colorClass="bg-amber-500 text-amber-500"
                    gradientClass="bg-gradient-to-br from-amber-500 to-amber-600"
                />
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold">Recent Activity</h3>
                        <Activity className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="space-y-4">
                        {[1, 2, 3].map((_, i) => (
                            <div key={i} className="flex items-center gap-4 pb-4 border-b border-border last:border-0 last:pb-0">
                                <div className="w-2 h-2 rounded-full bg-primary" />
                                <div className="flex-1">
                                    <p className="text-sm font-medium">New appointment scheduled</p>
                                    <p className="text-xs text-muted-foreground">2 minutes ago</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold">Quick Actions</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <button className="p-4 rounded-lg border border-border hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-left">
                            + Add New Patient
                        </button>
                        <button className="p-4 rounded-lg border border-border hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-left">
                            + Schedule Visit
                        </button>
                        <button className="p-4 rounded-lg border border-border hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-left">
                            + Register Doctor
                        </button>
                        <button className="p-4 rounded-lg border border-border hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-left">
                            Generate Report
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
