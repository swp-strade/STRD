[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "==========================================" -ForegroundColor DarkCyan
Write-Host " SWP-STRADE | Initial Company & Admin Setup" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor DarkCyan
Write-Host ""

if (-not (Test-Path ".env")) {
    Write-Host "ملف .env غير موجود. انسخ .env.example إلى .env وأدخل DATABASE_URL أولاً." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path "node_modules")) {
    Write-Host "يتم تثبيت حزم المشروع..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) { throw "فشل npm install" }
}

$tenantName = Read-Host "اسم الشركة"
$tenantSlug = Read-Host "رمز الشركة للدخول (English letters/numbers/hyphen)"
$ownerName = Read-Host "اسم مدير النظام"
$ownerUsername = Read-Host "اسم دخول المدير"

if ([string]::IsNullOrWhiteSpace($tenantName) -or
    [string]::IsNullOrWhiteSpace($tenantSlug) -or
    $tenantSlug -notmatch '^[a-z0-9-]{3,80}$' -or
    [string]::IsNullOrWhiteSpace($ownerName) -or
    [string]::IsNullOrWhiteSpace($ownerUsername)) {
    throw "البيانات غير صحيحة. رمز الشركة يجب أن يكون 3 أحرف على الأقل وبالإنجليزية."
}

$businessType = Read-Host "نوع النشاط: PHARMACY / RESTAURANT / CAFE / SUPERMARKET (Enter = SUPERMARKET)"
if ([string]::IsNullOrWhiteSpace($businessType)) { $businessType = "SUPERMARKET" }
$businessType = $businessType.ToUpperInvariant()
if (@("PHARMACY","RESTAURANT","CAFE","SUPERMARKET") -notcontains $businessType) {
    throw "نوع النشاط غير معتمد."
}

$securePassword = Read-Host "كلمة مرور المدير (12 حرفاً على الأقل)" -AsSecureString
$confirmPassword = Read-Host "أعد كتابة كلمة المرور للتأكيد" -AsSecureString
$ptr1 = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$ptr2 = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($confirmPassword)
try {
    $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr1)
    $confirmPlain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr2)
    if ($plainPassword.Length -lt 12) { throw "كلمة المرور يجب ألا تقل عن 12 حرفاً." }
    if ($plainPassword -cne $confirmPlain) { throw "كلمتا المرور غير متطابقتين." }

    $env:SEED_TENANT_NAME = $tenantName
    $env:SEED_TENANT_SLUG = $tenantSlug
    $env:SEED_OWNER_NAME = $ownerName
    $env:SEED_OWNER_USERNAME = $ownerUsername
    $env:SEED_OWNER_PASSWORD = $plainPassword
    $env:SEED_BUSINESS_TYPE = $businessType

    Write-Host ""
    Write-Host "جارٍ تجهيز جداول قاعدة البيانات..." -ForegroundColor Yellow
    npx prisma db push
    if ($LASTEXITCODE -ne 0) { throw "فشل تجهيز قاعدة البيانات" }

    Write-Host "جارٍ إنشاء/تحديث الشركة وحساب المدير..." -ForegroundColor Yellow
    npm run db:seed
    if ($LASTEXITCODE -ne 0) { throw "فشل إنشاء الحساب. راجع اتصال قاعدة البيانات." }

    Write-Host ""
    Write-Host "تم إعداد حساب المدير بنجاح." -ForegroundColor Green
    Write-Host "رمز الشركة: $tenantSlug"
    Write-Host "اسم المستخدم: $ownerUsername"
    Write-Host "كلمة المرور لا يتم عرضها أو حفظها في ملف." -ForegroundColor Green
}
finally {
    $env:SEED_TENANT_NAME = $null
    $env:SEED_TENANT_SLUG = $null
    $env:SEED_OWNER_NAME = $null
    $env:SEED_OWNER_USERNAME = $null
    $env:SEED_OWNER_PASSWORD = $null
    $env:SEED_BUSINESS_TYPE = $null
    $plainPassword = $null
    $confirmPlain = $null
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr1)
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr2)
    $securePassword.Dispose()
    $confirmPassword.Dispose()
}
