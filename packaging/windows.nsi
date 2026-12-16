Unicode true
RequestExecutionLevel user
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!include "x64.nsh"

Name "照卷 ${VERSION}"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\ZhaoJuan"
BrandingText "照卷 · 小说写作助手"
VIProductVersion "${VERSION}.0.0"
VIAddVersionKey "ProductName" "照卷"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "FileDescription" "照卷 · 小说写作助手安装程序"
VIAddVersionKey "FileVersion" "${VERSION}.0.0"
VIAddVersionKey "LegalCopyright" "Copyright (c) 2026 h-cl-h"
!define REGKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\ZhaoJuan"
!define MUI_ICON "app\ZhaoJuan.ico"
!define MUI_UNICON "app\ZhaoJuan.ico"
!define MUI_WELCOMEPAGE_TEXT "安装后，双击桌面的「照卷」即可在默认浏览器中写作。运行时请保留启动窗口。$\r$\n$\r$\n书库保存在当前用户的电脑上。更新前请备份作品并关闭正在运行的照卷。"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "现在打开照卷"
!define MUI_FINISHPAGE_RUN_FUNCTION LaunchApp
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "此安装包需要 64 位 Windows。也可以下载照卷离线版。"
    Abort
  ${EndIf}
FunctionEnd

Function LaunchApp
  ExecShell "open" "$SMPROGRAMS\照卷.lnk"
FunctionEnd

Section "照卷"
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "app\*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\照卷.lnk" "$INSTDIR\node.exe" '"$INSTDIR\start.cjs"' "$INSTDIR\ZhaoJuan.ico"
  CreateShortcut "$SMPROGRAMS\照卷.lnk" "$INSTDIR\node.exe" '"$INSTDIR\start.cjs"' "$INSTDIR\ZhaoJuan.ico"
  WriteRegStr HKCU "${REGKEY}" "DisplayName" "照卷"
  WriteRegStr HKCU "${REGKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${REGKEY}" "DisplayIcon" "$INSTDIR\ZhaoJuan.ico"
  WriteRegStr HKCU "${REGKEY}" "Publisher" "h-cl-h"
  WriteRegStr HKCU "${REGKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${REGKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${REGKEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  Delete "$DESKTOP\照卷.lnk"
  Delete "$SMPROGRAMS\照卷.lnk"
  DeleteRegKey HKCU "${REGKEY}"
  !include "remove-files.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
