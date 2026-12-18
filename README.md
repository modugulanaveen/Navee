# VetanDesk

An editable React and Vite payroll preview for desktop and mobile. It opens on December 2026 with four sample employees.

**Use sample data only.** Changes and payroll locks last until the page reloads. Downloads you save to your computer remain there. The preview has no login, database, browser storage or backend. The calculations are examples for reviewing this design.

## Run it in VS Code on Windows

1. Right-click the ZIP and choose **Extract All**. Keep the new folder separate from your previous payroll project.
2. In VS Code, choose **File → Open Folder** and open **VetanDesk**. You should see `package.json`, `src` and this README together in Explorer.
3. Choose **Terminal → Run Task → VetanDesk - First run**. Connect to the internet for this first installation. The task installs the packages, starts Vite and opens the browser.
4. Keep the terminal running while you work. Press **Ctrl+C** in the terminal to stop the app. If Windows asks to end the task, type **Y** and press Enter.
5. Next time, choose **Terminal → Run Task → VetanDesk - Start app**.

## Run it with commands instead

Open **Terminal → New Terminal** inside the VetanDesk folder. Run each command separately. Wait for the first one to finish.

```powershell
npm.cmd ci
npm.cmd run dev
```

The first command installs the versions in `package-lock.json`. The second starts the app. On later visits, run only `npm.cmd run dev`. On macOS or Linux, use `npm` in place of `npm.cmd`.

## Try a first edit

Open `src/main.jsx` and look for `title="Payroll overview"`. Change it to `title="My payroll"`, then save with **Ctrl+S**. Check the heading on the home page. Use **Ctrl+Z** and save again to restore it. Saving code can reload the page and reset trial entries.

## Find the code

| File | What to edit |
| --- | --- |
| `src/main.jsx` | Home page, navigation, attendance and payroll review |
| `src/people.jsx` | Employee forms, salary increases, calculator, TDS and settings |
| `src/data.mjs` | Sample employees, wage targets, pay components, LOP and tax estimates |
| `src/actions.jsx` | Monthly adjustments, corrections, history and report controls |
| `src/payslips.jsx` | Payslip screen and batch downloads |
| `src/output.mjs` | PDF design, payslip fields and report columns |
| `src/workbook.mjs` | Excel formatting and file generation |
| `src/ui.jsx` and `src/style.css` | Shared controls, colours and responsive layout |
| `public/` | Company logo, icon and payslip fonts |

You can test a month by changing an employee's LOP in Attendance, then checking the updated amount in Review payroll and Payslips. Refresh to return to the sample data.

## If the page does not open

- **PowerShell mentions npm.ps1.** Use `npm.cmd` exactly as shown. You can leave the PowerShell execution policy unchanged.
- **Windows cannot find npm.cmd.** Run `node --version` and `npm.cmd --version`. This project was tested with Node.js 24. If Node.js is missing, install it with npm and the PATH option, then close and reopen VS Code.
- **The terminal cannot find package.json.** Open the inner VetanDesk folder containing that file and start a new terminal.
- **The browser did not open.** Hold Ctrl and click the Local address printed by Vite in the terminal. The port may change if another app is running.
- **The page is blank after opening index.html.** Run the project through Vite and use its Local address. Opening the HTML directly skips the React build step.

## Check your work

- `npm.cmd test` runs the payroll and Excel export tests.
- `npm.cmd run build` creates the production files in `dist`.
- `npm.cmd run preview` opens that build on your own computer.

Keep real payroll details, credentials and exported employee records out of the source folder and Git. Review the company name and logo before sharing the project publicly.
