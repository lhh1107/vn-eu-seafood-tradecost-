# Đăng ký lịch tự động cập nhật dữ liệu cước & tỷ giá vào ngày 1 và ngày 15 hàng tháng lúc 08:00 sáng
# Chạy file này bằng PowerShell: .\setup_biweekly_schedule.ps1

$TaskName = "TradeCost_SeafoodEU_BiweeklyUpdate"
$PythonExe = (Get-Command python).Source
$ScriptPath = "F:\Trade Cost\Trade cost _ Supplement website\scripts\auto_update_snapshot.py"

$Action = New-ScheduledTaskAction -Execute $PythonExe -Argument "`"$ScriptPath`""
# Chạy định kỳ mỗi 14 ngày (2 tuần) bắt đầu từ 08:00 ngày mai
$Trigger = New-ScheduledTaskTrigger -Daily -DaysInterval 14 -At 8:00AM
$Settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries

Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Settings $Settings -Force | Out-Null
Write-Host "Da dang ky lich tu dong cap nhat moi 14 ngay: $TaskName" -ForegroundColor Green
Write-Host "Kiem tra bang lenh: Get-ScheduledTask -TaskName '$TaskName'"
