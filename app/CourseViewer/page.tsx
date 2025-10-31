
// --- Next.js Client Component ---
'use client';


// --- Import global styles and dependencies ---
import '../globals.css';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getCourseData } from '../components/DataCoures/supabaseDataService';
import { createClient } from '@supabase/supabase-js';
import { CheckCircle, BookOpen, MessageSquare, Save, Zap, User } from 'lucide-react';

// --- Supabase Client ---
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- Helper Functions ---
async function getUserDescription(studentId: string): Promise<Record<string, any>> {
    if (!studentId) return {};
    try {
        const { data, error } = await supabase.from('users').select('description').eq('studentId', studentId).single();
        if (error) throw error;
        return data?.description || {};
    } catch (err) {
        if (err instanceof Error) {
            console.error('Supabase fetch error:', err.message);
        } else {
            console.error('Supabase fetch error:', err);
        }
        return {};
    }
}

async function updateUserDescription(studentId: string, descriptionObj: Record<string, any>): Promise<void> {
    if (!studentId) return;
    try {
        const { error } = await supabase.from('users').update({ description: descriptionObj }).eq('studentId', studentId);
        if (error) throw error;
    } catch (err) {
        if (err instanceof Error) {
            console.error('Supabase update error:', err.message);
        } else {
            console.error('Supabase update error:', err);
        }
    }
}

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_API_KEY = process.env.NEXT_PUBLIC_OPENROUTER_API_KEY;
const MODEL_NAME = 'google/gemini-2.5-pro';
const SITE_REFERER = 'https://your-site-url.com';
const SITE_TITLE = 'Credit Transfer AI App';
const MAX_RETRIES = 5;
const MIN_CHARS = 100;

const courseToTransferMock = {
    id: 10, subcategory_id: 3, credit: 'แล้วแต่วิชา', type: 'บังคับ',
};

const fetchAICreditMatch = async (
    sourceCourse: Course,
    targetCourses: Course[]
): Promise<any[]> => {
    const targetCourseListText = targetCourses.map((c: Course) =>
        `CODE: ${c.code}, NAME: ${c.name}, DESCRIPTION: "${c.description}"`
    ).join('\n---\n');

    const systemPrompt = `
        คุณคือ AI ผู้เชี่ยวชาญด้านการเทียบโอนหน่วยกิต (Credit Transfer Specialist) ที่มีความแม่นยำสูง cover คำนวนหลายๆรอบให้แน่ใจในความถูกต้องของการเทียบโอนหน่วยกิตในหลากหลายสาขาวิชาและหลักสูตร.
        ภารกิจของคุณคือการเปรียบเทียบคำอธิบายรายวิชาจาก Source Course กับ Target Courses ที่ให้มา โดยใช้เกณฑ์ความคล้ายคลึงของเนื้อหา $(\ge 0.60)$.
        *ข้อกำหนดเพิ่มเติม*: โปรดพิจารณาความคล้ายคลึงของชื่อวิชาเป็นปัจจัยเสริมในการตัดสินใจ (Weight $0.05) เพื่อให้สามารถเทียบโอนได้แม้คะแนนเนื้อหาจะอยู่ใกล้เกณฑ์ $0.60$.
        คุณต้องตอบกลับเฉพาะ JSON array เท่านั้น โดยแต่ละ Object ต้องมี Field ต่อไปนี้:
        1. targetCourseCode (รหัสวิชาในหลักสูตรเป้าหมาย)
        2. targetCourseName (ชื่อวิชาในหลักสูตรเป้าหมาย)
        3. matchedCourseCode (รหัสวิชาจาก Source Course ที่นำมาเทียบ)
        4. similarityScore (คะแนนความคล้ายคลึงระหว่าง $0.60-1.00$ เท่านั้น)
        5. matchReason (เหตุผลสรุปสั้น ๆ ที่ AI ตัดสินว่าวิชานี้ควรเทียบโอนได้ ภาษาไทย)
        ถ้าไม่พบวิชาใดที่คล้ายคลึงถึงเกณฑ์ ให้ตอบกลับด้วย JSON array เปล่า []
    `;

    const userQuery = `
        **วิชาที่ต้องการเทียบโอน (Source Course):**
        รหัสวิชา: ${sourceCourse.code}
        ชื่อวิชา: ${sourceCourse.name}
        คำอธิบายรายวิชา: "${sourceCourse.description}"
        
        **รายการวิชาในหลักสูตรเป้าหมาย (Target Courses):**
        ---
        ${targetCourseListText}
        ---

        เปรียบเทียบและส่งคืนเฉพาะ JSON array ตามโครงสร้างที่กำหนดเท่านั้น
    `;

    const payload = {
        model: MODEL_NAME,
        messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userQuery }
        ],
        response_format: { type: "json_object" }
    };

    for (let i = 0; i < MAX_RETRIES; i++) {
        try {
            const response = await fetch(OPENROUTER_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                    'HTTP-Referer': SITE_REFERER,
                    'X-Title': SITE_TITLE,
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                if (response.status === 429 && i < MAX_RETRIES - 1) {
                    const delay = Math.pow(2, i) * 1000 + Math.random() * 1000;
                    await new Promise(resolve => setTimeout(resolve, delay));
                    continue;
                }
                throw new Error(`API request failed with status ${response.status}. Check API Key and OpenRouter configuration.`);
            }

            const result = await response.json();
            const jsonText = result.choices?.[0]?.message?.content;

            if (jsonText) {
                try {
                    const parsedResults = JSON.parse(jsonText);
                    return Array.isArray(parsedResults) ? parsedResults : [];
                } catch (e) {
                    console.error("Failed to parse JSON response:", jsonText, e);
                    throw new Error("Invalid JSON structure received from LLM.");
                }
            }
            throw new Error("No content received from LLM. Check the model output or API response.");

        } catch (error) {
            if (error instanceof Error) {
                console.error(`Attempt ${i + 1} failed:`, error.message);
            } else {
                console.error(`Attempt ${i + 1} failed:`, error);
            }
            if (i === MAX_RETRIES - 1) throw error;
        }
    }
    return [];
};

const containsInappropriateContent = (text: string): boolean => {
    const inappropriateWords = ['kuy', 'หี', 'ควย', 'เหี้ย', 'สัส', 'มึง', 'กู', 'เย็ด', 'ดอก', 'สัด'];
    return inappropriateWords.some(word =>
        text.toLowerCase().includes(word.toLowerCase())
    );
};


// --- Data Types ---
// หมวดหมู่หลักสูตร
interface Category {
    id: number;
    name: string;
}

// กลุ่มวิชาในแต่ละหมวด
interface Subcategory {
    id: number;
    category_id: number;
    name: string;
}

// ข้อมูลรายวิชา
interface Course {
    id: number;
    subcategory_id: number;
    code: string;
    name: string;
    credit?: string;
    type?: string;
    description?: string;
}


// --- CreditTransferApp Component (inline) ---
interface CreditTransferAppProps {
    coursesCE: Course[];
}
interface TransferResult {
    targetCourseCode: string;
    targetCourseName: string;
    matchedCourseCode: string;
    similarityScore: number;
    matchReason: string;
    logKey: string;
    isApproved: boolean;
}
interface TransferLogEntry {
    target: string;
    targetCourseName: string;
    source: string;
    sourceCourseCode: string;
    sourceCourseName: string;
    sourceDescription: string;
    reason: string;
    timestamp: string;
}
interface User {
    fullName: string;
    studentId: string;
}
const CreditTransferApp: React.FC<CreditTransferAppProps> = ({ coursesCE }) => {
    const [loggedInUser, setLoggedInUser] = useState<User | null>(null);
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const userStr = window.localStorage.getItem('user');
            if (userStr) {
                try {
                    setLoggedInUser(JSON.parse(userStr) as User);
                } catch { }
            }
        }
    }, []);

    const [inputCourseCode, setInputCourseCode] = useState<string>("");
    const [inputCourseName, setInputCourseName] = useState<string>("");
    const [studentCourseDescription, setStudentCourseDescription] = useState<string>("");
    const [matchedCourses, setMatchedCourses] = useState<TransferResult[]>([]);
    const [transferLog, setTransferLog] = useState<Record<string, TransferLogEntry>>({});
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleCompare = useCallback(async () => {
        setError(null);
        const cleanDescription = studentCourseDescription.trim();
        const cleanCode = inputCourseCode.trim();
        const cleanName = inputCourseName.trim();
        // ตรวจสอบข้อมูลที่จำเป็น
        const missingFields: string[] = [];
        if (!cleanCode) missingFields.push("รหัสวิชา");
        if (!cleanName) missingFields.push("ชื่อวิชา");
        if (!cleanDescription) missingFields.push("คำอธิบายรายวิชา");
        if (missingFields.length > 0) {
            setError(`กรุณากรอก${missingFields.join(", ")} ให้ครบถ้วน`);
            return;
        }
        // ตรวจสอบความยาวคำอธิบายรายวิชา
        if (cleanDescription.length < MIN_CHARS) {
            setError(
                `คำอธิบายรายวิชาไม่สมบูรณ์\n\n` +
                `- ต้องมีความยาวอย่างน้อย ${MIN_CHARS} ตัวอักษร\n` +
                `- ควรอธิบายเนื้อหารายวิชาอย่างละเอียด\n` +
                `- ระบุหัวข้อที่ศึกษาและผลลัพธ์การเรียนรู้\n` +
                `- หลีกเลี่ยงการใช้คำย่อหรือคำไม่เป็นทางการ`
            );
            return;
        }
        // ตรวจสอบคำไม่เหมาะสม
        if (containsInappropriateContent(cleanDescription) ||
            containsInappropriateContent(cleanCode) ||
            containsInappropriateContent(cleanName)) {
            setError("กรุณาใช้ภาษาที่สุภาพและเหมาะสม ระบบไม่อนุญาตให้ใช้คำหยาบคาย");
            return;
        }
        setIsLoading(true);
        const currentSourceCourse: Course = {
            ...courseToTransferMock,
            code: inputCourseCode,
            name: inputCourseName,
            description: studentCourseDescription,
        };
        try {
            const results = await fetchAICreditMatch(currentSourceCourse, coursesCE);
            const resultsWithLogStatus: TransferResult[] = results.map((result: any) => ({
                ...result,
                logKey: `${result.targetCourseCode}:${result.matchedCourseCode}`,
                isApproved: !!transferLog[`${result.targetCourseCode}:${result.matchedCourseCode}`],
            }));
            setMatchedCourses(resultsWithLogStatus);
        } catch (err) {
            if (err instanceof Error) {
                console.error("LLM matching error:", err.message);
                setError("เกิดข้อผิดพลาดในการประมวลผล LLM: " + err.message);
            } else {
                console.error("LLM matching error:", err);
                setError("เกิดข้อผิดพลาดในการประมวลผล LLM");
            }
            setMatchedCourses([]);
        } finally {
            setIsLoading(false);
        }
    }, [studentCourseDescription, transferLog, inputCourseCode, inputCourseName, coursesCE]);

    const handleSave = useCallback(async (result: TransferResult) => {
        const logKey = result.logKey;
        if (!loggedInUser || !loggedInUser.studentId) return;
        const oldDescription = await getUserDescription(loggedInUser.studentId);
        if (oldDescription && oldDescription[logKey]) {
            setError(`เคยเทียบโอนวิชานี้ไปแล้ว (${logKey})`);
            return;
        }
        const newLogEntry: TransferLogEntry = {
            target: result.targetCourseCode,
            targetCourseName: result.targetCourseName || '',
            source: result.matchedCourseCode,
            sourceCourseCode: inputCourseCode,
            sourceCourseName: inputCourseName,
            sourceDescription: studentCourseDescription,
            reason: result.matchReason,
            timestamp: new Date().toISOString()
        };
        const mergedDescription = { ...oldDescription, [logKey]: newLogEntry };
        setTransferLog(prevLog => ({ ...prevLog, [logKey]: newLogEntry }));
        await updateUserDescription(loggedInUser.studentId, mergedDescription);
        setMatchedCourses(prevMatches =>
            prevMatches.map(match =>
                match.logKey === logKey ? { ...match, isApproved: true } : match
            )
        );
    }, [studentCourseDescription, loggedInUser, inputCourseCode, inputCourseName]);

    const matchedCount = useMemo(() => matchedCourses.length, [matchedCourses]);
    const totalLogCount = useMemo(() => Object.keys(transferLog).length, [transferLog]);
    const currentCharLength = studentCourseDescription.trim().length;

    // --- Internal Card Component ---
    interface TransferResultCardProps {
        result: TransferResult;
        onSave: (result: TransferResult) => void;
        isSaved: boolean;
        loggedInUser: User | null;
        sourceCourseDescription: string;
    }
    const TransferResultCard: React.FC<TransferResultCardProps> = ({ result, onSave, isSaved, loggedInUser, sourceCourseDescription }) => {
        const targetCourse = coursesCE.find((c: Course) => c.code === result.targetCourseCode);
        return (
            <div className="bg-white p-6 rounded-xl shadow-lg border-t-4 border-yellow-500 transition hover:shadow-xl my-4">
                <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-2">
                        <BookOpen className="w-5 h-5 text-yellow-600" />
                        <h5 className="font-bold text-lg text-gray-800">
                            <span className="text-yellow-600">{result.targetCourseCode}</span> - {result.targetCourseName}
                        </h5>
                    </div>
                    {isSaved && <CheckCircle className="w-6 h-6 text-green-500" />}
                </div>
                {/* Course comparison grid */}
                <div className="grid md:grid-cols-2 gap-4 mb-4">
                    {/* Source Course (Left) */}
                    <div className="bg-amber-50 p-4 rounded-lg">
                        <h6 className="font-semibold text-amber-800 mb-2 flex items-center">
                            <BookOpen className="w-4 h-4 mr-2" /> วิชาเดิมที่นำมาเทียบ
                        </h6>
                        <div className="space-y-2">
                            <p className="text-sm"><span className="font-medium">รหัสวิชา:</span> {result.matchedCourseCode}</p>
                            <p className="text-sm"><span className="font-medium">ชื่อวิชา:</span> {inputCourseName}</p>
                            <div className="mt-3">
                                <p className="text-xs font-medium text-amber-700 mb-1">คำอธิบายรายวิชา:</p>
                                <p className="text-sm bg-white p-3 rounded border border-amber-200">{sourceCourseDescription}</p>
                            </div>
                        </div>
                    </div>
                    {/* Target Course (Right) */}
                    <div className="bg-blue-50 p-4 rounded-lg">
                        <h6 className="font-semibold text-blue-800 mb-2 flex items-center">
                            <BookOpen className="w-4 h-4 mr-2" /> วิชาในหลักสูตรที่เทียบได้
                        </h6>
                        <div className="space-y-2">
                            <p className="text-sm"><span className="font-medium">รหัสวิชา:</span> {result.targetCourseCode}</p>
                            <p className="text-sm"><span className="font-medium">ชื่อวิชา:</span> {result.targetCourseName}</p>
                            <div className="mt-3">
                                <p className="text-xs font-medium text-blue-700 mb-1">คำอธิบายรายวิชา:</p>
                                <p className="text-sm bg-white p-3 rounded border border-blue-200">
                                    {targetCourse?.description || 'ไม่พบคำอธิบายรายวิชา'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <p className="text-xs font-semibold text-blue-600 mb-1 flex items-center">
                        <Zap className="w-4 h-4 mr-1" /> เหตุผลการเทียบโอน
                    </p>
                    <p className="text-sm text-gray-700 italic">{result.matchReason}</p>
                    <p className="text-xs mt-2 text-right text-gray-500">
                        Similarity Score: <span className="font-mono text-base font-bold text-blue-700">{result.similarityScore}</span>
                    </p>
                </div>
                {loggedInUser && (
                    <button
                        onClick={() => onSave(result)}
                        disabled={isSaved}
                        className={`w-full mt-4 flex items-center justify-center space-x-2 py-2 px-4 rounded-lg font-semibold transition duration-300 ${isSaved
                                ? 'bg-green-500 text-white cursor-not-allowed opacity-80'
                                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md hover:shadow-lg'
                            }`}
                    >
                        {isSaved ? (
                            <>
                                <CheckCircle className="w-5 h-5" />
                                <span>บันทึกข้อมูล (Log) เรียบร้อยแล้ว</span>
                            </>
                        ) : (
                            <>
                                <Save className="w-5 h-5" />
                                <span>บันทึกข้อมูล (Log)</span>
                            </>
                        )}
                    </button>
                )}
                {isSaved && (
                    <p className="mt-2 text-xs text-center text-indigo-500 font-mono bg-indigo-50 p-1 rounded">
                        Log: {'{'}**{result.targetCourseCode}:{result.matchedCourseCode}**{'}'}
                    </p>
                )}
            </div>
        );
    };

    return (
        <div className="bg-gray-100 font-sans">
            <div className="max-w-4xl mx-auto">
                <div className="bg-red-900 text-white p-6 rounded-t-2xl shadow-xl">
                    <h1 className="text-3xl font-extrabold flex items-center">
                        <Zap className="w-7 h-7 mr-3" /> ระบบเทียบโอนหน่วยกิต
                    </h1>
                    <p className="text-indigo-200 mt-1">ระบบเทียบโอนหน่วยกิตอัตโนมัติด้วยคำอธิบายรายวิชา โดยใช้ LLM</p>
                </div>
                <div className="bg-white p-6 rounded-b-2xl shadow-xl border-t border-gray-200">
                    <div className="bg-gray-50 border border-gray-200 p-4 rounded-xl mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex items-center space-x-3">
                            <User className="w-6 h-6 text-gray-600" />
                            <div>
                                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">ชื่อผู้ใช้งาน</p>
                                <p className="text-xl font-bold text-gray-800">
                                    {loggedInUser ? loggedInUser.fullName : "ทดสอบระบบเทียบโอน"}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center space-x-3">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                            </svg>
                            <div>
                                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">รหัสนักศึกษา/รหัสประจำตัว</p>
                                <p className="text-xl font-bold text-indigo-600">
                                    {loggedInUser && loggedInUser.studentId ? loggedInUser.studentId : "ระบบจะไม่บันทึกข้อมูล"}
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="mb-8 p-4 border border-gray-300 rounded-xl bg-blue-50">
                        <h2 className="text-xl font-semibold text-gray-800 flex items-center mb-3">
                            <MessageSquare className="w-5 h-5 mr-2 text-blue-600" /> 1. ป้อนข้อมูลวิชาที่ต้องการเทียบโอน
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                            <div className="col-span-1">
                                <label htmlFor="course-code" className="block text-sm font-medium text-gray-700">รหัสวิชาเดิม</label>
                                <input
                                    id="course-code"
                                    type="text"
                                    className="w-full p-2 border border-blue-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-gray-700 mt-1"
                                    placeholder="เช่น CS-201-005"
                                    value={inputCourseCode}
                                    onChange={(e) => setInputCourseCode(e.target.value)}
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label htmlFor="course-name" className="block text-sm font-medium text-gray-700">ชื่อวิชาเดิม</label>
                                <input
                                    id="course-name"
                                    type="text"
                                    className="w-full p-2 border border-blue-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-gray-700 mt-1"
                                    placeholder="เช่น ระบบปฏิบัติการ"
                                    value={inputCourseName}
                                    onChange={(e) => setInputCourseName(e.target.value)}
                                />
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 mb-3 font-medium">
                            คำอธิบายรายวิชา ({courseToTransferMock.credit} หน่วยกิต - {courseToTransferMock.type})
                        </p>
                        <textarea
                            className={`w-full h-60 p-3 border rounded-lg focus:ring-2 transition-colors ${studentCourseDescription.trim().length === 0
                                    ? 'border-red-300 bg-red-50'
                                    : studentCourseDescription.trim().length < MIN_CHARS
                                        ? 'border-yellow-300 bg-yellow-50'
                                        : 'border-green-300 bg-green-50'
                                } text-gray-700 resize-none`}
                            placeholder={`วางคำอธิบายรายวิชาจากสถาบันเดิมที่นี่ (จำเป็นต้องมีอย่างน้อย ${MIN_CHARS} ตัวอักษร เพื่อให้ระบบสามารถเทียบโอนได้อย่างถูกต้อง)...\n\nตัวอย่างคำอธิบายรายวิชาที่ดี:\n- ระบุขอบเขตเนื้อหาที่ศึกษา\n- ระบุหัวข้อหลักที่เรียน\n- ระบุทักษะหรือความสามารถที่ได้\n- ระบุการประยุกต์ใช้ความรู้`}
                            value={studentCourseDescription}
                            onChange={(e) => setStudentCourseDescription(e.target.value)}
                        />
                        <div className="flex justify-between items-center mt-1">
                            <span className="text-xs text-gray-500">
                                ต้องมีอย่างน้อย {MIN_CHARS} ตัวอักษร
                            </span>
                            <span className="text-sm">
                                อักขระ: <span className={`font-semibold ${currentCharLength >= MIN_CHARS ? 'text-green-600' : 'text-red-500'}`}>{currentCharLength}</span> / {MIN_CHARS}
                            </span>
                        </div>
                        <button
                            onClick={handleCompare}
                            disabled={isLoading || !inputCourseCode || !inputCourseName || currentCharLength < MIN_CHARS}
                            className={`w-full mt-3 py-3 rounded-lg text-lg font-bold transition duration-300 flex items-center justify-center space-x-2 ${isLoading || !inputCourseCode || !inputCourseName || currentCharLength < MIN_CHARS
                                    ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
                                    : 'bg-green-500 text-white hover:bg-green-600 shadow-md hover:shadow-lg'
                                }`}
                        >
                            {isLoading ? (
                                <>
                                    <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                                    <span>กำลังประมวลผลด้วย วิชา...</span>
                                </>
                            ) : (
                                <>
                                    <Zap className="w-5 h-5" />
                                    <span>เทียบวิชาในสาขา</span>
                                </>
                            )}
                        </button>
                    </div>
                    {error && (
                        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6" role="alert">
                            <strong className="font-bold">Error!</strong>
                            <span className="block sm:inline ml-2">{error}</span>
                        </div>
                    )}
                    <h2 className="text-xl font-semibold text-gray-800 flex items-center mb-4 border-b pb-2">
                        <CheckCircle className="w-5 h-5 mr-2 text-indigo-600" /> 2. ผลลัพธ์การเทียบโอนหน่วยกิต
                    </h2>
                    {matchedCourses.length > 0 && (
                        <div className="p-3 bg-indigo-100 border-l-4 border-indigo-500 text-indigo-800 font-medium mb-4 rounded-lg">
                            ✅ เทียบโอนได้  {matchedCount}  วิชาในหลักสูตรสาขา
                            <span className="ml-4 text-sm text-indigo-600"> (วิชาที่บันทึกแล้ว: {totalLogCount} รายการ)</span>
                        </div>
                    )}
                    {matchedCourses.length === 0 && !isLoading && (
                        <div className="p-6 text-center text-gray-500 border border-dashed rounded-xl">
                            <BookOpen className="w-8 h-8 mx-auto mb-2" />
                            <p>ยังไม่มีผลการเทียบโอน หรือไม่พบวิชาที่ตรงตามเกณฑ์</p>
                        </div>
                    )}
                    <div className="space-y-4">
                        {matchedCourses.map((result: TransferResult) => (
                            <TransferResultCard
                                key={result.logKey}
                                result={result}
                                onSave={handleSave}
                                isSaved={!!transferLog[result.logKey]}
                                loggedInUser={loggedInUser}
                                sourceCourseDescription={studentCourseDescription}
                            />
                        ))}
                    </div>
                    {totalLogCount > 0 && (
                        <div className="mt-8 pt-4 border-t border-gray-300">
                            <h3 className="text-lg font-semibold text-gray-700 mb-3">บันทึกการเทียบโอน (Approved Log)</h3>
                            <div className="bg-gray-800 p-4 rounded-lg text-white font-mono text-sm overflow-x-auto">
                                <pre className='whitespace-pre-wrap'>
                                    {Object.entries(transferLog).map(([logKey, entry]) => (
                                        `LogKey: ${logKey}\n` +
                                        `  inputCourseCode: ${(entry as TransferLogEntry).sourceCourseCode}\n` +
                                        `  inputCourseName: ${(entry as TransferLogEntry).sourceCourseName}\n` +
                                        `  target: ${(entry as TransferLogEntry).target}\n` +
                                        `  targetCourseName: ${(entry as TransferLogEntry).targetCourseName}\n` +
                                        `  source: ${(entry as TransferLogEntry).source}\n` +
                                        `  sourceDescription: ${(entry as TransferLogEntry).sourceDescription}\n` +
                                        `  reason: ${(entry as TransferLogEntry).reason}\n` +
                                        `  timestamp: ${(entry as TransferLogEntry).timestamp}\n\n`
                                    )).join('')}
                                </pre>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default function CourseViewer() {
    // --- State สำหรับข้อมูลหลักสูตร ---
    // รายการหมวดหมู่, กลุ่มวิชา, รายวิชา
    const [categories, setCategories] = useState<Category[]>([]);
    const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
    const [coursesCE, setCoursesCE] = useState<Course[]>([]);
    // Loading/error state สำหรับการดึงข้อมูล
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    // --- State สำหรับ UI/การแสดงผล ---
    // view: กำหนดหน้าที่แสดง (overview/category/subcategory)
    // searchTerm: คำค้นหา
    // expandedDescriptions: เซ็ตของ courseId ที่เปิดดูคำอธิบาย
    // isSidebarOpen: เปิด/ปิด sidebar บนมือถือ
    const [view, setView] = useState<{ type: string; id: number | null }>({ type: 'overview', id: null });
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedDescriptions, setExpandedDescriptions] = useState<Set<number>>(new Set());
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);


    // --- ดึงข้อมูลจาก Supabase เมื่อ Component โหลด ---
    // ใช้ useEffect เพื่อโหลดข้อมูลหลักสูตรเมื่อ component mount
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                // ดึงข้อมูลจาก Supabase
                const data = await getCourseData();
                setCategories(data.categories);
                setSubcategories(data.subcategories);
                setCoursesCE(data.coursesCE);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);


    // --- ฟังก์ชันสำหรับจัดการ UI ---
    // toggleDescription: เปิด/ปิดคำอธิบายรายวิชาแต่ละตัว
    const toggleDescription = (courseId: number) => {
        setExpandedDescriptions(prev => {
            const newSet = new Set(prev);
            if (newSet.has(courseId)) {
                newSet.delete(courseId);
            } else {
                newSet.add(courseId);
            }
            return newSet;
        });
    };

    // handleViewChange: เปลี่ยนหน้าหลักสูตร (overview/category/subcategory)
    // รีเซ็ตการค้นหาและคำอธิบายที่เปิดอยู่
    // ปิด sidebar บนมือถือเมื่อเลือกเมนู
    const handleViewChange = (type: string, id: number | null) => {
        setView({ type, id });
        setSearchTerm(''); // รีเซ็ตการค้นหา
        setExpandedDescriptions(new Set()); // รีเซ็ตการเปิดดูคำอธิบาย
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
            setIsSidebarOpen(false); // ปิด Sidebar บนมือถือเมื่อเลือกเมนู
        }
    };


    // --- ส่วนแสดงผลระหว่างโหลดหรือเมื่อเกิดข้อผิดพลาด ---
    // แสดงข้อความระหว่างโหลดหรือถ้าเกิด error
    if (loading) {
        return <div className="flex items-center justify-center min-h-screen">กำลังโหลดข้อมูล...</div>;
    }

    if (error) {
        return <div className="flex items-center justify-center min-h-screen">เกิดข้อผิดพลาด: {error}</div>;
    }

    // --- Render Content based on view state ---
    // ฟังก์ชัน renderContent: แสดงเนื้อหาตาม view (overview/category/subcategory)
    const renderContent = () => {
        switch (view.type) {
            case 'category':
                // --- แสดงกลุ่มวิชาในหมวดหมู่ที่เลือก ---
                const category = categories.find(c => c.id === view.id);
                const relevantSubcategories = subcategories.filter(s => s.category_id === view.id);
                return (
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-4">รายการกลุ่มวิชา: {category?.name}</h2>
                        <div className="overflow-hidden bg-white rounded-lg shadow-md">
                            <table className="w-full text-left">
                                <thead className="text-white bg-red-900">
                                    <tr>
                                        <th className="p-4 font-bold">รหัสกลุ่ม</th>
                                        <th className="p-4 font-bold">ชื่อกลุ่มวิชา</th>
                                        <th className="p-4 font-bold">จำนวนรายวิชา</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {relevantSubcategories.map((sub, index) => {
                                        const courseCount = coursesCE.filter(c => c.subcategory_id === sub.id).length;
                                        if (courseCount === 0) return null;
                                        return (
                                            <tr key={sub.id} className="border-b border-gray-200 last:border-b-0 hover:bg-gray-50">
                                                <td className="p-4">{category?.id}.{index + 1}</td>
                                                <td className="p-4">{sub.name}</td>
                                                <td className="p-4">{courseCount}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );

            case 'subcategory':
                // --- แสดงรายวิชาในกลุ่มที่เลือก ---
                const subcategory = subcategories.find(s => s.id === view.id);
                const subcategoryCourses = coursesCE.filter(c => c.subcategory_id === view.id);
                return (
                    <div>
                        <h2 className="text-2xl font-bold text-gray-100 mb-4">รายการรายวิชา: {subcategory?.name}</h2>
                        <div className="overflow-hidden bg-white rounded-lg shadow-md">
                            <table className="w-full text-left">
                                <thead className="text-white bg-red-900">
                                    <tr>
                                        <th className="p-4 font-bold">ลำดับ</th>
                                        <th className="p-4 font-bold">รหัสวิชา</th>
                                        <th className="p-4 font-bold">ชื่อรายวิชา</th>
                                        <th className="p-4 font-bold">ประเภท</th>
                                        <th className="p-4 font-bold">หน่วยกิต</th>
                                        <th className="p-4 font-bold">รายละเอียด</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {subcategoryCourses.map((course, index) => (
                                        <React.Fragment key={course.id}>
                                            <tr className="border-b border-gray-300 last:border-b-0 hover:bg-gray-50">
                                                <td className="p-4">{index + 1}</td>
                                                <td className="p-4">{course.code}</td>
                                                <td className="p-4">{course.name}</td>
                                                <td className="p-4">{course.type}</td>
                                                <td className="p-4">{course.credit}</td>
                                                <td className="p-4 text-center">
                                                    <button onClick={() => toggleDescription(course.id)} className="px-3 py-1 text-sm font-semibold text-white bg-red-900 rounded-md shadow-sm hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                                                        {expandedDescriptions.has(course.id) ? 'ซ่อน' : 'แสดง'}
                                                    </button>
                                                </td>
                                            </tr>
                                            {expandedDescriptions.has(course.id) && (
                                                <tr className="bg-indigo-50">
                                                    <td colSpan={6} className="p-4 text-sm text-gray-800">
                                                        <strong className="text-indigo-800">คำอธิบายรายวิชา:</strong> {course.description}
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );

            case 'overview':
            default:
                // --- แสดงภาพรวมโครงสร้างหลักสูตร ---
                return (
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-4">ภาพรวมโครงสร้างหลักสูตร</h2>
                        <div className="overflow-hidden bg-white rounded-lg shadow-md">
                            <table className="w-full text-left">
                                <thead className="text-white bg-red-900">
                                    <tr>
                                        <th className="p-4 font-bold">ลำดับ</th>
                                        <th className="p-4 font-bold">ชื่อหมวดวิชา</th>
                                        <th className="p-4 font-bold">หน่วยกิต (บังคับ)</th>
                                        <th className="p-4 font-bold">หน่วยกิต (เลือก)</th>
                                        <th className="p-4 font-bold">รวม</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {categories.map((cat, index) => (
                                        <tr key={cat.id} className="border-b border-gray-200 last:border-b-0 hover:bg-gray-50">
                                            <td className="p-4">{index + 1}</td>
                                            <td className="p-4">{cat.name}</td>
                                            <td className="p-4">{cat.id === 1 ? '9' : (cat.id === 2 ? '72' : '0')}</td>
                                            <td className="p-4">{cat.id === 1 ? '21' : (cat.id === 2 ? '18' : '6')}</td>
                                            <td className="p-4">{cat.id === 1 ? '30' : (cat.id === 2 ? '90' : '6')}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
        }
    };


    // --- Global search results ---
    // กรองรายวิชาทั้งหมดตามคำค้นหา
    const globalFilteredCourses = searchTerm
        ? coursesCE.filter(c =>
            c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.code.toLowerCase().includes(searchTerm.toLowerCase())
        )
        : [];


    // --- Main Render ---
    // โครงสร้างหลัก: Sidebar + Main Content
    return (
        <div className="relative flex min-h-screen font-sans">
            {/* Overlay for mobile: คลิกเพื่อปิด sidebar */}
            {isSidebarOpen && <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 z-20 bg-transparent bg-opacity-50 md:hidden"></div>}

            {/* --- Sidebar: เมนูหลักสูตร --- */}
            <aside className={`fixed inset-y-0 left-0 z-30 w-80 flex-shrink-0 bg-white border-r border-gray-200 p-5 shadow-lg transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                    <h3 className="text-lg font-bold text-red-800 ">
                        สาขาวิชาวิศวกรรมคอมพิวเตอร์
                    </h3>
                    <button className="p-1 md:hidden" onClick={() => setIsSidebarOpen(false)}>
                        <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>

                {/* เมนูเลือกหมวดหมู่/กลุ่มวิชา */}
                <nav className="mt-5">
                    <ul>
                        {categories.map(cat => {
                            const subs = subcategories.filter(s => s.category_id === cat.id);
                            const courseCount = coursesCE.filter(c => subs.some(s => s.id === c.subcategory_id)).length;
                            const isActive = !searchTerm && view.type === 'category' && view.id === cat.id;

                            return (
                                <li key={cat.id} className="my-1">
                                    <a href="#" onClick={() => handleViewChange('category', cat.id)} className={`flex items-center w-full p-2.5 text-sm rounded-md transition-colors ${isActive ? 'bg-red-900 text-white shadow' : 'text-gray-700 hover:bg-blue-50 hover:text-red-800'}`}>
                                        <span className="mr-3">📁</span>
                                        {cat.name} ({courseCount})
                                    </a>
                                    <ul className="pl-4 mt-1">
                                        {subs.map(sub => {
                                            const subCourseCount = coursesCE.filter(c => c.subcategory_id === sub.id).length;
                                            if (subCourseCount === 0) return null;
                                            const isSubActive = !searchTerm && view.type === 'subcategory' && view.id === sub.id;
                                            return (
                                                <li key={sub.id} className="my-1">
                                                    <a href="#" onClick={(e) => { e.stopPropagation(); handleViewChange('subcategory', sub.id); }} className={`flex items-center w-full p-2.5 text-sm rounded-md transition-colors ${isSubActive ? 'bg-red-900 text-white shadow' : 'text-gray-600 hover:bg-blue-50 hover:text-red-700'}`}>
                                                        <span className="mr-3">📄</span>
                                                        {sub.name} ({subCourseCount})
                                                    </a>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </li>
                            );
                        })}
                    </ul>   
                </nav>
            </aside>

            {/* --- Main Content --- */}
            <main className="flex-grow p-6 bg-gray-50">
                {/* ปุ่มเปิด sidebar บนมือถือ */}
                <div className="flex items-center mb-6 md:hidden">
                    <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
                    </button>
                    <span className="ml-3 font-semibold text-gray-700">เมนู</span>
                </div>

                {/* Search bar สำหรับค้นหารายวิชา */}
                <div className="search-bar mb-6 flex items-center">
                    <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="ค้นหารายวิชาทั้งหมดในหลักสูตร..." className="w-full p-3 text-base text-gray-700 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition" />
                    <img className='ml-2 h-14 w-auto hidden sm:block' src="/EN.jpg" alt="Logo" />
                </div>

                {/* Content display: ผลการค้นหา หรือเนื้อหาตาม view */}
                <div id="content-display">
                    {searchTerm ? (
                        <div>
                            <h2 className="text-2xl font-bold text-gray-800 mb-4">ผลการค้นหาสำหรับ: "{searchTerm}"</h2>
                            <div className="overflow-hidden bg-white rounded-lg shadow-md">
                                <table className="w-full text-left">
                                    <thead className="text-white bg-red-900">
                                        <tr>
                                            <th className="p-4 font-bold">รหัสวิชา</th>
                                            <th className="p-4 font-bold">ชื่อรายวิชา</th>
                                            <th className="p-4 font-bold">กลุ่มวิชา</th>
                                            <th className="p-4 font-bold">หน่วยกิต</th>
                                            <th className="p-4 font-bold text-center">รายละเอียด</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {globalFilteredCourses.length > 0 ? (
                                            globalFilteredCourses.map(course => {
                                                const sub = subcategories.find(s => s.id === course.subcategory_id);
                                                return (
                                                    <React.Fragment key={course.id}>
                                                        <tr className="border-b border-gray-200 last:border-b-0 hover:bg-gray-50">
                                                            <td className="p-4">{course.code}</td>
                                                            <td className="p-4">{course.name}</td>
                                                            <td className="p-4 text-sm text-gray-600">{sub ? sub.name : 'N/A'}</td>
                                                            <td className="p-4">{course.credit}</td>
                                                            <td className="p-4 text-center">
                                                                <button onClick={() => toggleDescription(course.id)} className="px-3 py-1 text-sm font-semibold text-white bg-indigo-500 rounded-md shadow-sm hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                                                                    {expandedDescriptions.has(course.id) ? 'ซ่อน' : 'แสดง'}
                                                                </button>
                                                            </td>
                                                        </tr>
                                                        {expandedDescriptions.has(course.id) && (
                                                            <tr className="bg-indigo-50">
                                                                <td colSpan={5} className="p-4 text-sm text-gray-800">
                                                                    <strong className="text-indigo-800">คำอธิบายรายวิชา:</strong> {course.description}
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </React.Fragment>
                                                );
                                            })
                                        ) : (
                                            <tr>
                                                <td colSpan={5} className="p-4 text-center text-gray-500">ไม่พบรายวิชาที่ตรงกับคำค้นหา</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        renderContent()
                    )}
                </div>

                {/* --- ระบบเทียบโอนหน่วยกิต --- */}
                <div className="mt-8">
                    {/* ตรวจสอบว่าข้อมูลโหลดเสร็จและมีข้อมูลก่อนแสดง component */}
                    {!loading && coursesCE && coursesCE.length > 0 && (
                        <CreditTransferApp coursesCE={coursesCE} />
                    )}
                </div>

            </main>
        </div>
    );
}