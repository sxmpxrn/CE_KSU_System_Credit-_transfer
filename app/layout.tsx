// ต้องเพิ่ม "use client" ที่ด้านบนสุด
"use client"; 

import './globals.css'; // สมมติว่าไฟล์ globals.css อยู่ที่นี่
import React, { useState, useEffect } from 'react';
import Header from './components/Header';

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Header />
        {children}
      </body>
    </html>
  );
}