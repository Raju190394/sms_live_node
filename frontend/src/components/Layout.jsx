import { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Users, LogOut, User, Menu, ChevronDown, Settings, Lock, MessageSquare } from 'lucide-react';
import clsx from 'clsx';
import ProfileModal from './ProfileModal';

const Layout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const profileRef = useRef(null);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    // Close profile dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (profileRef.current && !profileRef.current.contains(event.target)) {
                setIsProfileOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const navItems = [
        { label: 'Dashboard', path: '/', icon: LayoutDashboard },
        {
            label: 'Users',
            path: '/users',
            icon: Users,
            roles: ['ADMIN'],
        },
        {
            label: 'Students',
            path: '/students',
            icon: Users,
            roles: ['ADMIN', 'STAFF'],
        },
        {
            label: 'Chat',
            path: '/chat',
            icon: MessageSquare,
            roles: ['ADMIN', 'STAFF', 'STUDENT'],
        },
    ];

    return (
        <div className="flex h-screen bg-gray-100">
            {/* Sidebar */}
            <div className={`bg-white shadow-md flex flex-col transition-all duration-300 ${isSidebarOpen ? 'w-64' : 'w-20'}`}>
                <div className="h-16 flex items-center justify-center border-b border-gray-100">
                    {isSidebarOpen ? (
                        <h1 className="text-2xl font-bold text-indigo-600 truncate px-4">Vrikshansh</h1>
                    ) : (
                        <h1 className="text-2xl font-bold text-indigo-600">V</h1>
                    )}
                </div>

                <nav className="mt-6 flex-1 overflow-y-auto overflow-x-hidden">
                    {navItems.map((item) => {
                        if (item.roles && !item.roles.includes(user?.role)) return null;
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={clsx(
                                    'flex items-center py-3 text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors whitespace-nowrap',
                                    isSidebarOpen ? 'px-6' : 'justify-center px-2',
                                    isActive && 'bg-indigo-50 text-indigo-600 border-r-4 border-indigo-600'
                                )}
                                title={!isSidebarOpen ? item.label : ''}
                            >
                                <Icon className={clsx("w-6 h-6 flex-shrink-0", isSidebarOpen && "mr-3")} />
                                {isSidebarOpen && <span className="font-medium">{item.label}</span>}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-gray-100">
                    {/* Profile moved to top nav */}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                <header className="bg-white shadow-sm h-16 flex items-center justify-between px-8 z-10">
                    <div className="flex items-center">
                        <button
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                            className="text-gray-600 mr-4 hover:bg-gray-100 p-1 rounded focus:outline-none transition-colors"
                        >
                            <Menu className="w-6 h-6" />
                        </button>
                        <h2 className="text-xl font-semibold text-gray-800">
                            {navItems.find((item) => item.path === location.pathname)?.label || 'Dashboard'}
                        </h2>
                    </div>

                    <div className="flex items-center space-x-4">
                        <div className="relative" ref={profileRef}>
                            <button
                                onClick={() => setIsProfileOpen(!isProfileOpen)}
                                className="flex items-center focus:outline-none"
                            >
                                <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold mr-3">
                                    {user?.name?.charAt(0).toUpperCase()}
                                </div>
                                <div className="hidden md:block text-right mr-2">
                                    <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                                    <p className="text-xs text-gray-500">{user?.role}</p>
                                </div>
                                <ChevronDown className="w-4 h-4 text-gray-500" />
                            </button>

                            {isProfileOpen && (
                                <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 ring-1 ring-black ring-opacity-5 z-50">
                                    <button
                                        onClick={() => {
                                            setIsProfileModalOpen(true);
                                            setIsProfileOpen(false);
                                        }}
                                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    >
                                        <User className="w-4 h-4 mr-2" />
                                        Edit Profile
                                    </button>
                                    <button
                                        onClick={() => {
                                            setIsProfileModalOpen(true);
                                            setIsProfileOpen(false);
                                        }}
                                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    >
                                        <Lock className="w-4 h-4 mr-2" />
                                        Change Password
                                    </button>
                                    <div className="border-t border-gray-100 my-1"></div>
                                    <button
                                        onClick={handleLogout}
                                        className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                    >
                                        <LogOut className="w-4 h-4 mr-2" />
                                        Logout
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </header>
                <main className="flex-1 overflow-auto p-8">
                    <Outlet />
                </main>
            </div>

            <ProfileModal
                isOpen={isProfileModalOpen}
                onClose={() => setIsProfileModalOpen(false)}
            />
        </div>
    );
};

export default Layout;
