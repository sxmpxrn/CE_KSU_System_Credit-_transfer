"use client";

import '../globals.css';
import React, { useEffect, useState } from 'react';
// ลบ Sidebar ออก
import Image from 'next/image';

// 🔧 นำเข้าไอคอนที่ใช้ทั้งหมดจาก react-icons
import {
  FiAward,
  FiFileText,
  FiCalendar,
  FiMonitor,
  FiPhone,
  FiMail,
  FiEdit,  // ไอคอนดินสอ (ใช้ในส่วนเน้น)
  FiUsers, // ไอคอนคณะ
  FiMapPin, // ไอคอนสถานที่
  FiExternalLink, // สำหรับปุ่มลิงก์ภายนอก
  FiCheckCircle, // สำหรับเน้นหัวข้อ/ยืนยัน
  FiBookOpen, // สำหรับป้ายหลักสูตร
  FiHelpCircle,
  FiAlertCircle// สำหรับปุ่มช่วยเหลือลอย
} from 'react-icons/fi';

import GuideComponent from '@/guide/page';

export default function Homepage() {
  const [user, setUser] = useState<{ fullName: string; email: string } | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [showGuide, setShowGuide] = useState(false);


  // ดึงข้อมูลผู้ใช้จาก localStorage (ถ้ามี)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const userData = window.localStorage.getItem('user');
      if (userData) {
        setUser(JSON.parse(userData));
      }
      // หน่วงเวลาเพื่อให้เอฟเฟกต์โหลดหน้าทำงาน
      setTimeout(() => setIsLoaded(true), 100);
    }
  }, []);

  // 🎨 กำหนดสีหลักของธีม
  const primaryColor = "#6a0e2a"; // สีแดงเลือดหมูเข้ม
  const primaryBgClass = "bg-red-900"; // สีพื้นหลัก (เข้ม)
  const buttonBgClass = "bg-red-800";  // สีพื้นของปุ่ม (สว่างกว่าเล็กน้อย)
  const buttonBgHoverClass = "hover:bg-red-700"; // สีเมื่อ hover ปุ่ม

  return (
    // พื้นหลังหลักของหน้า (สีเทาอ่อน)
    <div className={`flex h-screen bg-gray-100 transition-opacity duration-700 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}>

      {/* ลบ Sidebar ออก */}

      {/* ส่วนเนื้อหาหลัก */}
      <div className="flex flex-col flex-1 overflow-hidden">

        <main className="flex-1 w-full overflow-y-auto">
          <div className="w-full max-w-6xl mx-auto p-3 sm:p-4 md:p-6">

            {/* กล่องหลักพื้นหลังสีแดงเลือดหมู */}
            <div className={`p-4 sm:p-6 md:p-8 rounded-3xl shadow-xl ${primaryBgClass} text-white`}>

              {/* ส่วนบน: รูปภาพและข้อความหลัก */}
              <div className="flex flex-col md:flex-row md:gap-8 items-center relative z-10 animate-fadeIn">

                {/* 🔸 ส่วนรูปภาพ */}
                <div className="w-full md:w-5/12 transform hover:scale-105 transition-transform duration-500 animate-slideInLeft">
                  <div className="relative">
                    <Image
                      src="/ksu1.jpg" // ใช้รูปภาพเดิม
                      alt="รับสมัครนักศึกษาปริญญาตรีเทียบโอน"
                      width={500}
                      height={700}
                      className="rounded-lg shadow-lg relative z-10 w-full h-auto "
                      priority
                    />
                  </div>
                </div>

                {/* 🔸 ส่วนข้อความหลัก */}
                <div className="w-full md:w-7/12 text-center md:text-left mt-6 md:mt-0 animate-slideInRight">
                  {/* ป้ายหัวข้อย่อย */}
                  <div className="text-right">
                    <h1 className={`inline-block border-2 border-white text-white ${buttonBgClass} rounded-full px-4 py-1 text-sm font-semibold mb-4 animate-bounce`}>
                      <FiBookOpen className="inline-block mr-2 w-4 h-4 text-white" />
                      หลักสูตรปริญญาตรี
                    </h1>
                  </div>

                  {/* หัวข้อใหญ่ */}
                  <h2 className="text-right text-5xl sm:text-5xl md:text-6xl font-extrabold text-white leading-tight mb-2">
                    ภาคพิเศษ
                  </h2>


                  <h4 className="text-right text-white text-3xl sm:text-5xl md:text-7xl font-extrabold m-0">
                    สำหรับ
                  </h4>

                  {/* ข้อความอธิบาย */}
                  <p className="text-right mt-10" >
                    ผู้สำเร็จการศึกษาระดับประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)<br />
                    หรือ ผู้สำเร็จการศึกษาระดับปริญญาตรีจากสาขาอื่น
                  </p>
                </div>
              </div>
            </div>


            {/* 📦 กล่องแสดงจุดเด่นของหลักสูตร */}
            <div className="mt-6 md:mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-center animate-fadeInUp">

              {/* กล่องที่ 1 */}
              <div className={`${buttonBgClass} p-4 rounded-xl flex flex-col items-center justify-center shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2`}>
                <div className={`p-3 ${primaryBgClass} rounded-full mb-3`}>
                  <FiAward className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
                </div>
                <p className="text-sm font-semibold text-white">วุฒิ ปวส. / ป.ตรี</p>
              </div>

              {/* กล่องที่ 2 */}
              <div className={`${buttonBgClass} p-4 rounded-xl flex flex-col items-center justify-center shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2`}>
                <div className={`p-3 ${primaryBgClass} rounded-full mb-3`}>
                  <FiFileText className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
                </div>
                <p className="text-sm font-semibold text-white">เทียบโอนรายวิชาได้</p>
              </div>

              {/* กล่องที่ 3 */}
              <div className={`${buttonBgClass} p-4 rounded-xl flex flex-col items-center justify-center shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2`}>
                <div className={`p-3 ${primaryBgClass} rounded-full mb-3`}>
                  <FiCalendar className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
                </div>
                <p className="text-sm font-semibold text-white">เรียนวันเสาร์/อาทิตย์</p>
              </div>

              {/* กล่องที่ 4 */}
              <div className={`${buttonBgClass} p-4 rounded-xl flex flex-col items-center justify-center shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2`}>
                <div className={`p-3 ${primaryBgClass} rounded-full mb-3`}>
                  <FiMonitor className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
                </div>
                <p className="text-sm font-semibold text-white">เรียนในห้องเรียน / Online</p>
              </div>
            </div>

            {/* 🔘 ปุ่มสมัครเรียนออนไลน์ */}
            {/* เพิ่มระยะห่างจากกล่องที่ 4: ใช้ mt-8 บนจอเล็ก และ md:mt-12 บนจอขนาดกลางขึ้นไป */}
            <div className="mt-8 md:mt-20 flex justify-center items-center">
              <a href="https://ce.ksu.ac.th" rel="noopener noreferrer" className="block">
                <button
                  className={`w-75 h-20 ${buttonBgClass} text-lg text-white  font-semibold px-6 py-4 rounded-lg ${buttonBgHoverClass} transition-all duration-300 shadow-lg transform hover:-translate-y-1 text-center flex items-center justify-center gap-2`}
                  aria-label="สมัครเรียนออนไลน์ที่นี่"
                >
                  <FiExternalLink className="w-5 h-5 inline-block" />
                  สมัครเรียนออนไลน์ที่นี่
                </button>
              </a>
            </div>

            {/* 🔘 ปุ่มเทียบวิชา */}
            <div className=" mt-16 md:mt-20 flex justify-center items-center">
              <a href="/CourseViewer" rel="noopener noreferrer" className="block">
                <button
                  className={`w-100 h-30 ${buttonBgClass} text-lg text-white  font-semibold px-6 py-4 rounded-lg ${buttonBgHoverClass} transition-all duration-300 shadow-lg transform hover:-translate-y-1 text-center flex items-center justify-center gap-2`}
                  aria-label="เทียบวิชาออนไลน์ สาขาวิชาวิศวกรรมคอมพิวเตอร์"
                >
                  <FiFileText className="w-8 h-8 inline-block" />
                  เทียบวิชาในระบบออนไลน์ สาขาวิชาวิศวกรรมคอมพิวเตอร์
                </button>
              </a>
            </div>

            {/* 📞 ส่วนข้อมูลการติดต่อ */}
            <div className="mt-30 mb-8 text-center bg-white rounded-3xl shadow-xl p-6 md:p-8">
              <h1 className="text-2xl font-bold text-gray-800 mb-6">ติดต่อสอบถาม</h1>

              {/* จัดเรียงข้อมูลติดต่อในแนวตั้ง */}
              <div className="flex flex-col items-start justify-center gap-4 text-gray-700 max-w-xs mx-auto">
                <div className="flex items-center gap-3">
                  <FiPhone className="text-gray-600 w-5 h-5" />
                  <span>088-574-2199</span>
                </div>
                <div className="flex items-center gap-3">
                  <FiMail className="text-gray-600 w-5 h-5" />
                  <span>engksu43@gmail.com</span>
                </div>
                <div className="flex items-center gap-3">
                  <FiMail className="text-gray-600 w-5 h-5" />
                  <span className="w-100 text-left">คณะวิศวกรรมศาสตร์และเทคโนโลยีอุตสาหกรรม</span>
                </div>
                <div className="flex items-center gap-3">
                  <FiMapPin className="text-gray-600 w-5 h-5" />
                  <span className="mt-1">มหาวิทยาลัยกาฬสินธุ์</span>
                </div>
              </div>
            </div>

          </div>
        </main>
      </div>

      {/* 🆘 ปุ่มเปิดหน้าช่วยเหลือ (Guide) */}
      <button
        onClick={() => setShowGuide(true)}
        className={`fixed bottom-6 right-6 z-40 p-4 ${primaryBgClass} text-white rounded-full shadow-lg ${buttonBgHoverClass} transition-all hover:scale-110`}
        aria-label="เปิดหน้าช่วยเหลือ"
      >
        <FiAlertCircle className="w-6 h-6" />
      </button>

      {/* 🔹 ส่วนแสดง GuideComponent */}
      <GuideComponent isOpen={showGuide} onClose={() => setShowGuide(false)} />
    </div>
  );
}
