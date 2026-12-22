"use client";
import { useState } from "react";
import { CloudUpload, ExternalLink } from "lucide-react";

export default function GoogleDriveExport() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  async function exportNow() {
    setBusy(true); setMessage(""); setFileUrl("");
    try {
      const response = await fetch("/api/integrations/google-drive/export", { method: "POST" });
      const result = await response.json();
      if (!response.ok) {
        const errors: Record<string, string> = {
          GOOGLE_DRIVE_NOT_CONFIGURED: "لم تكتمل إعدادات ربط Google Drive في الاستضافة.",
          GOOGLE_DRIVE_WRONG_ACCOUNT: "حساب Google المرتبط لا يطابق البريد المحدد للشركة.",
          UNAUTHENTICATED: "انتهت جلسة الدخول. سجل الدخول مرة أخرى.",
          FORBIDDEN: "هذه العملية متاحة لمدير الشركة فقط.",
        };
        throw new Error(errors[result.error] ?? "تعذر تصدير ملف Excel. راجع إعدادات الربط وسجل الخادم.");
      }
      setMessage(`تم تحديث ملف Excel بنجاح. عدد أوراق العمل: ${result.data.sheets}`);
      setFileUrl(`https://drive.google.com/file/d/${result.data.fileId}/view`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "حدث خطأ غير متوقع.");
    } finally { setBusy(false); }
  }
  return <section className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex items-center gap-3"><div className="rounded-lg bg-emerald-50 p-3 text-emerald-700"><CloudUpload size={22}/></div><div><h2 className="font-bold">النسخ والتصدير إلى Google Drive</h2><p className="text-sm text-slate-500">تحديث ملف Excel الخاص بهذه الشركة دون كشف بيانات الشركات الأخرى.</p></div></div>
    <button type="button" onClick={exportNow} disabled={busy} className="mt-4 rounded-lg bg-[#10243a] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "جارٍ تجهيز ملف Excel..." : "تصدير / تحديث ملف Excel"}</button>
    {message && <p role="status" className="mt-3 text-sm text-slate-700">{message}</p>}
    {fileUrl && <a href={fileUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">فتح ملف الشركة على Google Drive <ExternalLink size={15}/></a>}
  </section>;
}
