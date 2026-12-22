[CmdletBinding()]
param()
$ErrorActionPreference = "Stop"
$ptr1 = [IntPtr]::Zero; $ptr2 = [IntPtr]::Zero
$securePassword = $null; $confirmPassword = $null
$plainPassword = $null; $confirmPlain = $null
try {
 Write-Host ""; Write-Host "SWP-STRADE | Database & Admin Setup" -ForegroundColor Cyan; Write-Host ""
 if (-not (Test-Path ".env")) { throw "ملف .env غير موجود. انسخ .env.example واضبط DATABASE_URL و SESSION_SECRET." }
 if (-not (Test-Path "node_modules")) { npm install; if ($LASTEXITCODE -ne 0) { throw "فشل npm install" } }
 $tenantName = Read-Host "اسم المنشأة"
 $databaseName = Read-Host "اسم قاعدة البيانات / معرف المنشأة (lowercase, numbers, hyphen)"
 $ownerName = Read-Host "الاسم الظاهر لمدير النظام"
 $ownerUsername = Read-Host "اسم مستخدم المدير"
 if ([string]::IsNullOrWhiteSpace($tenantName) -or [string]::IsNullOrWhiteSpace($databaseName) -or $databaseName -notmatch '^[a-z0-9][a-z0-9-]{2,79}$' -or [string]::IsNullOrWhiteSpace($ownerName) -or [string]::IsNullOrWhiteSpace($ownerUsername) -or $ownerUsername.Length -gt 100) { throw "بيانات التأسيس غير صحيحة. معرف المنشأة 3-80 حرفاً إنجليزياً صغيراً أو أرقاماً أو شرطة." }
 $businessType = Read-Host "نوع النشاط: PHARMACY / RESTAURANT / CAFE / SUPERMARKET (Enter = SUPERMARKET)"
 if ([string]::IsNullOrWhiteSpace($businessType)) { $businessType = "SUPERMARKET" }; $businessType = $businessType.ToUpperInvariant()
 if (@("PHARMACY","RESTAURANT","CAFE","SUPERMARKET") -notcontains $businessType) { throw "نوع النشاط غير معتمد." }
 $securePassword = Read-Host "كلمة مرور المدير (12 حرفاً على الأقل)" -AsSecureString
 $confirmPassword = Read-Host "أعد كتابة كلمة المرور" -AsSecureString
 $ptr1 = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword); $ptr2 = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($confirmPassword)
 $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr1); $confirmPlain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr2)
 if ($plainPassword.Length -lt 12) { throw "كلمة المرور يجب ألا تقل عن 12 حرفاً." }
 if ($plainPassword -cne $confirmPlain) { throw "كلمتا المرور غير متطابقتين." }
 $env:SEED_TENANT_NAME = $tenantName; $env:SEED_TENANT_SLUG = $databaseName
 $env:SEED_OWNER_NAME = $ownerName; $env:SEED_OWNER_USERNAME = $ownerUsername
 $env:SEED_OWNER_PASSWORD = $plainPassword; $env:SEED_BUSINESS_TYPE = $businessType
 Write-Host "جارٍ تجهيز مخطط قاعدة التشغيل..." -ForegroundColor Yellow
 npx prisma db push; if ($LASTEXITCODE -ne 0) { throw "فشل تجهيز قاعدة البيانات. تحقق من DATABASE_URL." }
 Write-Host "جارٍ إنشاء المنشأة وحساب المدير..." -ForegroundColor Yellow
 npm run db:seed; if ($LASTEXITCODE -ne 0) { throw "فشل إنشاء حساب المدير." }
 Write-Host ""; Write-Host "تم إعداد حساب المدير." -ForegroundColor Green
 Write-Host "اسم قاعدة البيانات للدخول: $databaseName"; Write-Host "اسم المستخدم: $ownerUsername"
 Write-Host "كلمة المرور لا يتم عرضها أو حفظها في ملف." -ForegroundColor Green
 Write-Host "تنبيه: هذا الاسم معرف للمنشأة داخل قاعدة PostgreSQL المشتركة الحالية وليس قاعدة SQL مستقلة."
}
finally {
 foreach ($key in @("SEED_TENANT_NAME","SEED_TENANT_SLUG","SEED_OWNER_NAME","SEED_OWNER_USERNAME","SEED_OWNER_PASSWORD","SEED_BUSINESS_TYPE")) { Remove-Item "Env:$key" -ErrorAction SilentlyContinue }
 $plainPassword = $null; $confirmPlain = $null
 if ($ptr1 -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr1) }
 if ($ptr2 -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr2) }
 if ($securePassword) { $securePassword.Dispose() }; if ($confirmPassword) { $confirmPassword.Dispose() }
}