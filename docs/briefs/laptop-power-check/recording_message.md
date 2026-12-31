READ-ONLY check, requested by the laptop's owner: find out why this laptop turns off (or sleeps / restarts) by itself.
Do this task FIRST, before any voice batch. It should take a few minutes.

RULES
- Read only. Do NOT change power settings, registry, drivers, updates, services or scheduled tasks. Do NOT install anything. Do NOT restart, sleep or shut down. No stress tests.
- THIS REPO IS PUBLIC. Never commit raw logs, HTML reports, screenshots, user names, the computer name, serial numbers, IP/MAC addresses, Wi-Fi names, file paths, lists of the owner's apps or files, or minidumps.
- Full details go ONLY to a local file on the owner's Desktop: `laptop-power-check.txt` (add `battery-report.html` next to it). Do not commit those.

WHAT TO READ (PowerShell, last 14 days; if something needs admin rights, skip it and say so)
1. System event log: Kernel-Power 41 (BugcheckCode and PowerButtonTimestamp), 42, 107, 109, 506, 507; EventLog 6005, 6006, 6008; User32 1074 (which kind of process asked, and the reason); Power-Troubleshooter 1; BugCheck 1001; WHEA-Logger; Kernel-Power / ACPI thermal events (86, 125 and similar); disk errors 7, 51, 153.
   For each unexpected stop work out: clean shutdown, sleep, hibernate, Windows Update restart, blue screen, or sudden power loss. Note the time of day, and whether it was on battery or plugged in if the log shows it.
2. `powercfg /a`, and the active plan's sleep, hibernate, lid, power button and critical-battery settings on battery and plugged in (`powercfg /q`).
3. `powercfg /batteryreport` saved to the Desktop: design capacity, full charge capacity, cycle count, recent sudden drops.
4. Temperature now if Windows exposes it (MSAcpi_ThermalZoneTemperature), CPU load, free disk space.
5. Any scheduled shutdown (tasks that call shutdown.exe) and Windows Update active hours / pending restart.

COMMIT ONLY THIS: incoming/laptop-power-check/summary.txt, short, plain, no personal data:
- number of stops of each type, with dates and hours (no other identifiers)
- most likely cause, how sure you are, and the evidence (event IDs and codes only)
- sleep/hibernate timeouts on battery and plugged in, lid action
- battery health as a percentage
- hottest reading if available
- the suggested fix, as steps for the owner to approve (do not apply it)
Also incoming/laptop-power-check/manifest.txt with one line: `summary.txt`.
Then set queue/laptop-power-check.status to `recorded`, commit and push to `ccr-3b18907e-5bki3m`.
