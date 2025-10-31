"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from 'next/navigation';
import {
    FiBookOpen,
    FiMenu,
    FiX,
    FiHome,
    FiUsers,
    FiFileText,
    FiLogOut,
    FiUser,
} from "react-icons/fi";

type User = {
    fullName: string;
    email?: string;
    role?: string;
};

export default function Header() {
    const [user, setUser] = useState<User | null>(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [desktopDropdownOpen, setDesktopDropdownOpen] = useState(false);

    const dropdownRef = useRef<HTMLDivElement | null>(null);
    const profileButtonRef = useRef<HTMLButtonElement | null>(null);

        const router = useRouter();

        const refreshUser = () => {
            if (typeof window === 'undefined') return;
            const userData = window.localStorage.getItem('user');
            if (userData) {
                try {
                    const parsed = JSON.parse(userData);
                    setUser({ fullName: parsed.fullName, email: parsed.email, role: parsed.role });
                    return;
                } catch (e) {
                    // ignore
                }
            }
            setUser(null);
        };

        useEffect(() => {
            setMounted(true);
            refreshUser();
        }, []);

    // Close dropdown / mobile menu on outside click or ESC
    useEffect(() => {
        function onDocClick(e: MouseEvent) {
            const target = e.target as Node;
            if (desktopDropdownOpen) {
                if (
                    dropdownRef.current &&
                    !dropdownRef.current.contains(target) &&
                    profileButtonRef.current &&
                    !profileButtonRef.current.contains(target)
                ) {
                    setDesktopDropdownOpen(false);
                }
            }
        }

        function onKey(e: KeyboardEvent) {
            if (e.key === "Escape") {
                setDesktopDropdownOpen(false);
                setMenuOpen(false);
            }
        }

            document.addEventListener("click", onDocClick);
            document.addEventListener("keydown", onKey);

            return () => {
                document.removeEventListener("click", onDocClick);
                document.removeEventListener("keydown", onKey);
            };
    }, [desktopDropdownOpen]);

        // Listen for user changes from other parts of the app (login/logout)
        useEffect(() => {
            function onUserChanged() {
                refreshUser();
            }

            function onStorage(e: StorageEvent) {
                if (e.key === 'user') {
                    refreshUser();
                }
            }

            window.addEventListener('user-changed', onUserChanged as EventListener);
            window.addEventListener('storage', onStorage);

            return () => {
                window.removeEventListener('user-changed', onUserChanged as EventListener);
                window.removeEventListener('storage', onStorage);
            };
        }, []);

        const handleLogout = () => {
            if (typeof window !== 'undefined') {
                window.localStorage.removeItem('user');
                // notify other components in same tab
                window.dispatchEvent(new Event('user-changed'));
                // update local state
                setUser(null);
                setDesktopDropdownOpen(false);
                setMenuOpen(false);
                // navigate to login
                try {
                    router.push('');
                } catch (e) {
                    // fallback
                    window.location.href = '';
                }
            }
        };

    const roleLabel = (r?: string) => {
        if (!r) return "";
        if (r === "admin") return "ผู้ดูแลระบบ";
        if (r === "teacher") return "อาจารย์";
        if (r === "student") return "นักศึกษา";
        return r;
    };

    const getInitials = (name?: string) => {
        if (!name) return "";
        const parts = name.trim().split(" ");
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
    };

    if (!mounted) return null;

    return (
        <header className="w-full bg-red-900 text-white shadow-sm sticky top-0 z-40">
            <div className="max-w-6xl mx-auto p-3 sm:p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <FiBookOpen className="w-6 h-6 text-white" />
                    <span className="font-bold text-lg">คณะวิศวกรรมศาสตร์</span>
                </div>

                {/* Hamburger for mobile */}
                <div className="flex items-center gap-3">
                    <button
                        className="sm:hidden p-2 rounded focus:outline-none focus:ring-2 focus:ring-white"
                        aria-label={menuOpen ? "ปิดเมนู" : "เปิดเมนู"}
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen(!menuOpen)}
                    >
                        {menuOpen ? <FiX className="w-6 h-6" /> : <FiMenu className="w-6 h-6" />}
                    </button>

                    {/* Desktop nav */}
                    <nav className="hidden sm:flex items-center gap-4 text-sm relative">
                        <a
                            href="/Homepage"
                            className="flex items-center gap-1 text-white hover:underline px-2 py-1 rounded hover:bg-red-800"
                        >
                            <FiHome className="w-4 h-4" /> <span>หน้าแรก</span>
                        </a>
                        <a
                            href="/CourseViewer"
                            className="flex items-center gap-1 text-white hover:underline px-2 py-1 rounded hover:bg-red-800"
                        >
                            <FiFileText className="w-4 h-4" /> <span>เทียบวิชา</span>
                        </a>
                        {(user?.role === "admin" || user?.role === "teacher") && (
                            <a
                                href="/EditprofileUsers/Admin"
                                className="flex items-center gap-1 text-white hover:underline px-2 py-1 rounded hover:bg-red-800"
                            >
                                <FiUsers className="w-4 h-4" /> <span>ผู้ดูแลระบบ</span>
                            </a>
                        )}

                        {user ? (
                            <div className="relative">
                                {/* Profile button */}
                                <button
                                    ref={profileButtonRef}
                                    className="flex items-center gap-2 text-gray-200 px-2 py-1 rounded hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-white"
                                    onClick={() => setDesktopDropdownOpen(!desktopDropdownOpen)}
                                    aria-haspopup="true"
                                    aria-expanded={desktopDropdownOpen}
                                >
                                    {/* Initials */}
                                    <span className="w-8 h-8 rounded-full bg-white text-red-900 flex items-center justify-center text-sm font-semibold">
                                        {getInitials(user.fullName)}
                                    </span>

                                    {/* Name + Role */}
                                    <span className="text-sm">
                                        {user.fullName}{" "}
                                        {user.role && (
                                            <span className="text-xs text-red-100 ml-1">{roleLabel(user.role)}</span>
                                        )}
                                    </span>
                                </button>

                                {/* Dropdown menu */}
                                {desktopDropdownOpen && (
                                    <div
                                        ref={dropdownRef}
                                        className="absolute right-0 mt-2 w-56 bg-white text-gray-800 rounded shadow-lg z-20 overflow-hidden"
                                        role="menu"
                                        aria-label="Profile menu"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <a
                                            href="/EditprofileUsers"
                                            className="flex items-center gap-2 px-4 py-3 hover:bg-gray-100"
                                            role="menuitem"
                                        >
                                            <FiUser className="w-4 h-4" /> <span>โปรไฟล์</span>
                                        </a>
                                        <button
                                            onClick={handleLogout}
                                            className="flex items-center gap-2 px-4 py-3 w-full text-left hover:bg-gray-100 text-red-600"
                                            role="menuitem"
                                        >
                                            <FiLogOut className="w-4 h-4" /> <span>ออกจากระบบ</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <a href="/" className="text-white hover:underline px-2 py-1 rounded hover:bg-red-800">
                                เข้าสู่ระบบ
                            </a>
                        )}
                    </nav>
                </div>
            </div>

            {/* Mobile dropdown menu */}
            <div
                className={`sm:hidden bg-red-900 border-t border-red-800 overflow-hidden transition-all duration-300 ${menuOpen ? "max-h-96 py-3" : "max-h-0 py-0"
                    }`}
            >
                <nav className="flex flex-col gap-3 text-sm px-4">
                    <a
                        href="/Homepage"
                        className="flex items-center gap-2 text-white hover:underline px-2 py-2 rounded hover:bg-red-800"
                        onClick={() => setMenuOpen(false)}
                    >
                        <FiHome className="w-4 h-4" /> หน้าแรก
                    </a>
                    <a
                        href="/CourseViewer"
                        className="flex items-center gap-2 text-white hover:underline px-2 py-2 rounded hover:bg-red-800"
                        onClick={() => setMenuOpen(false)}
                    >
                        <FiFileText className="w-4 h-4" /> เทียบวิชา
                    </a>
                    {(user?.role === "admin" || user?.role === "teacher") && (
                        <a
                            href="/EditprofileUsers/Admin"
                            className="flex items-center gap-2 text-white hover:underline px-2 py-2 rounded hover:bg-red-800"
                            onClick={() => setMenuOpen(false)}
                        >
                            <FiUsers className="w-4 h-4" /> ผู้ดูแลระบบ
                        </a>
                    )}
                    {user ? (
                        <div className="flex flex-col gap-2 border-t border-red-800 pt-2">
                            <div className="flex items-center gap-3 px-2">
                                <span className="w-10 h-10 rounded-full bg-white text-red-900 flex items-center justify-center text-sm font-semibold">
                                    {getInitials(user.fullName)}
                                </span>
                                <div className="flex flex-col">
                                    <span className="text-gray-200">{user.fullName}</span>
                                    {user.role && <span className="text-xs text-red-100">{roleLabel(user.role)}</span>}
                                </div>
                            </div>

                            <a
                                href="/EditprofileUsers"
                                className="flex items-center gap-2 text-white hover:underline px-2 py-2 rounded hover:bg-red-800"
                                onClick={() => setMenuOpen(false)}
                            >
                                <FiUser className="w-4 h-4" /> โปรไฟล์
                            </a>
                            <button
                                className="flex items-center gap-2 text-red-200 hover:text-red-100 px-2 py-2 rounded"
                                onClick={() => {
                                    handleLogout();
                                    setMenuOpen(false);
                                }}
                            >
                                <FiLogOut className="w-4 h-4" /> ออกจากระบบ
                            </button>
                        </div>
                    ) : (
                        <a
                            href="/"
                            className="text-white hover:underline px-2 py-2 rounded hover:bg-red-800"
                            onClick={() => setMenuOpen(false)}
                        >
                            เข้าสู่ระบบ
                        </a>
                    )}
                </nav>
            </div>
        </header>
    );
}
