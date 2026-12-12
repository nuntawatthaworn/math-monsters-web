# powershell -File tools_anim/clip_idle.ps1 <id>: save the copied Gemini sheet from the clipboard, cut it, clear the clipboard
param($id)
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Set-Location (Split-Path $PSScriptRoot)
$i = [System.Windows.Forms.Clipboard]::GetImage()
if (-not $i -or $i.Width -lt 1000) { "no sheet for $id"; exit 1 }
$raw = "tools_anim\idle_raw\$id.png"
$i.Save("$PWD\$raw", [System.Drawing.Imaging.ImageFormat]::Png)
[System.Windows.Forms.Clipboard]::Clear()
python tools_anim/cut_fight_sheet.py idle $id $raw
