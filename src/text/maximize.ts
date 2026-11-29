import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';

/**
 * Maximizes VS Code windows. Extensions have no API for this, so Windows is asked directly;
 * elsewhere windows keep their size.
 */
export class Maximizer {
  private readonly pid = process.platform === 'win32' ? Number(process.env.VSCODE_PID) : NaN;
  private helper?: ChildProcess;

  /** Starts the helper, which takes a second or two, before it is needed. */
  warm() {
    if (this.helper || !Number.isInteger(this.pid) || this.pid <= 0) return;
    const powershell = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const helper = spawn(powershell, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script(this.pid), 'utf16le').toString('base64')], {
      windowsHide: true,
      stdio: ['pipe', 'ignore', 'ignore'],
    });
    this.helper = helper;
    // Cosmetic only: without PowerShell the window simply stays as it is.
    const gone = () => { if (this.helper === helper) this.helper = undefined; };
    helper.on('error', gone);
    helper.on('exit', gone);
    helper.stdin!.on('error', () => {});
  }

  /** Call right before opening a window, so that it can be told from the others. */
  windowOpening() {
    this.send('open');
  }

  /**
   * Maximizes the window opened since windowOpening(), or else the one maximized last.
   * The title is only used when neither can be found.
   */
  maximize(title: string) {
    this.send('max ' + Buffer.from(title, 'utf8').toString('base64'));
  }

  private send(line: string) {
    this.warm();
    this.helper?.stdin?.write(line + '\n');
  }

  dispose() {
    this.helper?.kill();
  }
}

// Declares the Windows functions by reflection: Add-Type would run the C# compiler, which takes seconds.
const script = (pid: number) => `
$m = [AppDomain]::CurrentDomain.DefineDynamicAssembly((New-Object Reflection.AssemblyName 'W'), 'Run').DefineDynamicModule('W')
$t = $m.DefineType('W', 'Public,Class')
function Add-Function($name, $result, $parameters) {
  $f = $t.DefinePInvokeMethod($name, 'user32.dll', 'Public,Static,PinvokeImpl', 'Standard', $result, $parameters, 'Winapi', 'Unicode')
  $f.SetImplementationFlags('PreserveSig')
}
Add-Function 'FindWindowExW' ([IntPtr]) @([IntPtr], [IntPtr], [string], [IntPtr])
Add-Function 'GetWindowThreadProcessId' ([uint32]) @([IntPtr], [uint32].MakeByRefType())
Add-Function 'GetWindowTextW' ([int]) @([IntPtr], [Text.StringBuilder], [int])
Add-Function 'IsWindowVisible' ([bool]) @([IntPtr])
Add-Function 'IsZoomed' ([bool]) @([IntPtr])
Add-Function 'ShowWindowAsync' ([bool]) @([IntPtr], [int])
$w = $t.CreateType()
function Get-Windows {
  $h = [IntPtr]::Zero
  while (($h = $w::FindWindowExW([IntPtr]::Zero, $h, 'Chrome_WidgetWin_1', [IntPtr]::Zero)) -ne [IntPtr]::Zero) {
    $owner = [uint32]0
    [void]$w::GetWindowThreadProcessId($h, [ref]$owner)
    if ($owner -eq ${pid} -and $w::IsWindowVisible($h)) { $h }
  }
}
function Find-Window($title) {
  $windows = @(Get-Windows)
  if ($null -ne $script:before) {
    foreach ($h in $windows) { if ($script:before -notcontains $h) { return $h } }
  } elseif ($windows -contains $script:last) { return $script:last }
  foreach ($h in $windows) {
    $text = New-Object Text.StringBuilder 1024
    [void]$w::GetWindowTextW($h, $text, 1024)
    if ($text.ToString().IndexOf($title, [StringComparison]::Ordinal) -ge 0) { return $h }
  }
}
$before = $null
$last = [IntPtr]::Zero
# Ends by itself when VS Code closes the pipe.
while ($line = [Console]::In.ReadLine()) {
  if ($line -eq 'open') { $before = @(Get-Windows); continue }
  $title = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($line.Substring(4)))
  $done = 0
  # Until it has stayed maximized for a moment: VS Code may still be placing a new window.
  for ($i = 0; $i -lt 60 -and $done -lt 5; $i++) {
    $h = Find-Window $title
    if ($null -ne $h) {
      $last = $h
      if ($w::IsZoomed($h)) { $done++ } else { $done = 0; [void]$w::ShowWindowAsync($h, 3) }
    }
    Start-Sleep -Milliseconds 50
  }
  $before = $null
}
`;
