import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Users, UserCheck, UserCog, Loader2 } from 'lucide-react';
import userService from '../services/user.service';

const Dashboard = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState({
        totalUsers: 0,
        activeStudents: 0,
        staffMembers: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const data = await userService.getDashboardStats();
                setStats(data);
            } catch (error) {
                console.error('Failed to fetch dashboard stats', error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            </div>
        );
    }

    return (
        <div>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">
                    Hello, {user?.name}!
                </h2>
                <p className="text-gray-600">
                    Welcome to the School Management System. You are logged in as{' '}
                    <span className="font-semibold text-indigo-600">{user?.role}</span>.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Total Users</h3>
                    <p className="text-3xl font-bold text-indigo-600">{stats.totalUsers}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Active Students</h3>
                    <p className="text-3xl font-bold text-green-600">{stats.activeStudents}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Staff Members</h3>
                    <p className="text-3xl font-bold text-blue-600">{stats.staffMembers}</p>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
