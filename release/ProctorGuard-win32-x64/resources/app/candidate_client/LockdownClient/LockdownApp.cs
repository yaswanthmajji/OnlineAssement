using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace OnlineAssessment.LockdownClient
{
    public class LockdownApp : Form
    {
        // Low-Level Keyboard Hook constants
        private const int WH_KEYBOARD_LL = 13;
        private const int WM_KEYDOWN = 0x0100;
        private const int WM_SYSKEYDOWN = 0x0104;
        private const int VK_TAB = 0x09;
        private const int VK_ESCAPE = 0x1B;
        private const int VK_LWIN = 0x5B;
        private const int VK_RWIN = 0x5C;
        private const int VK_APPS = 0x5D;
        private const int VK_F4 = 0x73;
        private const int VK_F12 = 0x7B;

        private delegate IntPtr LowLevelKeyboardProc(int nCode, IntPtr wParam, IntPtr lParam);
        private static LowLevelKeyboardProc _hookCallback;
        private static IntPtr _hookId = IntPtr.Zero;

        [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
        private static extern IntPtr SetWindowsHookEx(int idHook, LowLevelKeyboardProc lpfn, IntPtr hMod, uint dwThreadId);

        [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool UnhookWindowsHookEx(IntPtr hhk);

        [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
        private static extern IntPtr CallNextHookEx(IntPtr hhk, int nCode, IntPtr wParam, IntPtr lParam);

        [DllImport("kernel32.dll", CharSet = CharSet.Auto, SetLastError = true)]
        private static extern IntPtr GetModuleHandle(string lpModuleName);

        [DllImport("user32.dll")]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool SetForegroundWindow(IntPtr hWnd);

        // State & Settings
        private string _apiBaseUrl = "http://localhost:5000";
        private string _launchToken = "";
        private string _sessionId = "";
        private string _sessionType = "EXAM";
        private string _targetUrl = "http://localhost:5173";
        private bool _isStrictProduction = false;
        private bool _isAuthorized = false;
        private int _heartbeatInterval = 10;
        private static Process _browserProcess = null;

        // Prohibited applications list - includes browsers, IDEs, AI tools, terminals, remote desktop
        private List<string> _prohibitedProcesses = new List<string>
        {
            "anydesk", "teamviewer", "vncviewer", "ultraviewer", "rustdesk",
            "discord", "slack", "zoom", "skype", "teams", "obs64", "obs32", "wireshark",
            "vmware", "virtualbox", "cmd", "powershell", "pwsh", "code",
            "chrome", "antigravity", "firefox", "brave", "opera", "cursor", "notepad++"
        };

        // UI Controls
        private Panel _topBar;
        private Label _lblTitle;
        private Label _lblStatus;
        private Label _lblSecurityBadge;
        private Button _btnExit;
        private Panel _loginPanel;
        private Panel _card;
        private Panel _pnlPreflight;
        private Label _lblPreflightStatus;
        private Label _lblPreflightDetails;
        private Button _btnRescan;
        private Button _btnCloseApps;
        private TextBox _txtToken;
        private TextBox _txtApiUrl;
        private Button _btnConnect;
        private CheckBox _chkStrictMode;
        private Label _lblLoginMessage;
        private System.Windows.Forms.Timer _heartbeatTimer;
        private System.Windows.Forms.Timer _processScanTimer;

        public LockdownApp(string token = "", string apiUrl = "http://localhost:5000", bool strict = false)
        {
            _launchToken = token;
            _apiBaseUrl = apiUrl;
            _isStrictProduction = strict;

            InitializeUI();

            if (!string.IsNullOrEmpty(_launchToken))
            {
                PerformAuthorization();
            }
        }

        private void InitializeUI()
        {
            this.Text = "ProctorGuard - Windows Exam Lockdown Client";
            this.BackColor = Color.FromArgb(15, 17, 26);
            this.ForeColor = Color.White;
            this.Font = new Font("Segoe UI", 10F, FontStyle.Regular);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.Size = new Size(1150, 850);
            this.MinimumSize = new Size(850, 650);

            // Top Status & Navigation Bar
            _topBar = new Panel
            {
                Dock = DockStyle.Top,
                Height = 60,
                BackColor = Color.FromArgb(24, 28, 42),
                Padding = new Padding(15, 10, 15, 10)
            };

            _lblTitle = new Label
            {
                Text = "🔒 SECURE LOCKDOWN ENVIRONMENT",
                Font = new Font("Segoe UI", 12F, FontStyle.Bold),
                ForeColor = Color.FromArgb(168, 85, 247),
                AutoSize = true,
                Location = new Point(15, 18)
            };

            _lblSecurityBadge = new Label
            {
                Text = _isStrictProduction ? "● STRICT OS LOCK" : "● DEV / AUDIT MODE",
                Font = new Font("Segoe UI", 9F, FontStyle.Bold),
                ForeColor = _isStrictProduction ? Color.FromArgb(34, 197, 94) : Color.FromArgb(234, 179, 8),
                AutoSize = true,
                Location = new Point(360, 21)
            };

            _lblStatus = new Label
            {
                Text = "Status: Ready for Authorization",
                Font = new Font("Segoe UI", 9F, FontStyle.Regular),
                ForeColor = Color.FromArgb(156, 163, 175),
                AutoSize = true,
                Location = new Point(560, 21)
            };

            _btnExit = new Button
            {
                Text = "Exit Client",
                Font = new Font("Segoe UI", 9F, FontStyle.Bold),
                ForeColor = Color.White,
                BackColor = Color.FromArgb(220, 38, 38),
                FlatStyle = FlatStyle.Flat,
                Size = new Size(130, 36),
                Location = new Point(this.ClientSize.Width - 145, 12),
                Anchor = AnchorStyles.Top | AnchorStyles.Right,
                Cursor = Cursors.Hand
            };
            _btnExit.FlatAppearance.BorderSize = 0;
            _btnExit.Click += BtnExit_Click;

            _topBar.Controls.Add(_lblTitle);
            _topBar.Controls.Add(_lblSecurityBadge);
            _topBar.Controls.Add(_lblStatus);
            _topBar.Controls.Add(_btnExit);
            this.Controls.Add(_topBar);

            // Token Authorization Panel
            CreateLoginPanel();

            // Heartbeat Timer
            _heartbeatTimer = new System.Windows.Forms.Timer { Interval = _heartbeatInterval * 1000 };
            _heartbeatTimer.Tick += HeartbeatTimer_Tick;

            // Process Scanner Timer
            _processScanTimer = new System.Windows.Forms.Timer { Interval = 2500 };
            _processScanTimer.Tick += ProcessScanTimer_Tick;

            this.Resize += (s, e) => CenterCard();
        }

        private void CenterCard()
        {
            if (_card != null && _loginPanel != null)
            {
                int x = Math.Max(20, (this.ClientSize.Width - _card.Width) / 2);
                int y = Math.Max(20, (this.ClientSize.Height - _topBar.Height - _card.Height) / 2);
                _card.Location = new Point(x, y);
            }
        }

        private List<string> GetRunningProhibitedProcesses()
        {
            List<string> found = new List<string>();
            try
            {
                Process[] all = Process.GetProcesses();
                foreach (Process p in all)
                {
                    try
                    {
                        string name = p.ProcessName.ToLower();
                        if (_prohibitedProcesses.Contains(name))
                        {
                            // For background shells (cmd, powershell, pwsh): only flag if they have an actual VISIBLE window!
                            // Headless background tasks (spawned by node, tools, services) must not trigger false positives!
                            if (name == "cmd" || name == "powershell" || name == "pwsh")
                            {
                                if (p.MainWindowHandle == IntPtr.Zero || string.IsNullOrEmpty(p.MainWindowTitle))
                                {
                                    continue;
                                }
                            }

                            // If this process is our own assessment browser, ignore it
                            if (_browserProcess != null && p.Id == _browserProcess.Id)
                            {
                                continue;
                            }

                            if (!found.Contains(name))
                            {
                                found.Add(name);
                            }
                        }
                    }
                    catch { }
                }
            }
            catch { }
            return found;
        }

        private void TerminateAllProhibitedProcesses()
        {
            try
            {
                Process[] all = Process.GetProcesses();
                foreach (Process p in all)
                {
                    try
                    {
                        string name = p.ProcessName.ToLower();
                        if (_prohibitedProcesses.Contains(name))
                        {
                            if (_browserProcess != null && p.Id == _browserProcess.Id)
                                continue;

                            // Skip background command shells without visible windows
                            if ((name == "cmd" || name == "powershell" || name == "pwsh") &&
                                (p.MainWindowHandle == IntPtr.Zero || string.IsNullOrEmpty(p.MainWindowTitle)))
                            {
                                continue;
                            }

                            // Graceful window close attempt first
                            try
                            {
                                if (p.MainWindowHandle != IntPtr.Zero)
                                {
                                    p.CloseMainWindow();
                                }
                            }
                            catch { }

                            // Force kill any remaining process (including headless background tasks and extensions)
                            try
                            {
                                if (!p.HasExited)
                                {
                                    p.Kill();
                                }
                            }
                            catch { }
                        }
                    }
                    catch { }
                }
            }
            catch { }
        }

        private void RunPreflightCheckUI()
        {
            List<string> running = GetRunningProhibitedProcesses();
            if (running.Count > 0)
            {
                _pnlPreflight.BackColor = Color.FromArgb(45, 20, 24);
                _lblPreflightStatus.ForeColor = Color.FromArgb(244, 63, 94);
                _lblPreflightStatus.Text = string.Format("⚠️ {0} Prohibited Applications Detected on Laptop:", running.Count);

                StringBuilder sb = new StringBuilder();
                foreach (string app in running)
                {
                    string friendly = app;
                    if (app == "code") friendly = "Visual Studio Code (Code.exe)";
                    else if (app == "cmd") friendly = "Command Prompt (cmd.exe)";
                    else if (app == "powershell" || app == "pwsh") friendly = "Windows PowerShell";
                    else if (app == "discord") friendly = "Discord";
                    else if (app == "obs64" || app == "obs32") friendly = "OBS Studio";
                    else if (app == "chrome") friendly = "Google Chrome (chrome.exe / background extension)";
                    else if (app == "antigravity") friendly = "Antigravity AI (Antigravity.exe)";
                    else if (app == "firefox") friendly = "Mozilla Firefox (firefox.exe)";
                    else if (app == "brave") friendly = "Brave Browser";
                    else if (app == "opera") friendly = "Opera Browser";
                    else if (app == "cursor") friendly = "Cursor AI Code Editor";
                    else if (app == "notepad++") friendly = "Notepad++";
                    else if (app == "anydesk" || app == "teamviewer") friendly = "Remote Desktop Tool (" + app + ")";
                    sb.AppendLine("• " + friendly);
                }
                sb.Append("👉 Instructions: Click 'Close These Windows Now' to terminate them, or click 'Authorize' to automatically close and start the exam.");
                _lblPreflightDetails.Text = sb.ToString();
                _btnCloseApps.Visible = true;
            }
            else
            {
                _pnlPreflight.BackColor = Color.FromArgb(16, 40, 28);
                _lblPreflightStatus.ForeColor = Color.FromArgb(34, 197, 94);
                _lblPreflightStatus.Text = "✅ Environment Check Passed: Ready for Exam";
                _lblPreflightDetails.Text = "All remaining applications are restricted.\nOnly the secure exam application will run in kiosk mode.";
                _btnCloseApps.Visible = false;
            }
        }

        private void CreateLoginPanel()
        {
            _loginPanel = new Panel
            {
                Dock = DockStyle.Fill,
                BackColor = Color.FromArgb(15, 17, 26),
                AutoScroll = true
            };

            _card = new Panel
            {
                Size = new Size(620, 690),
                BackColor = Color.FromArgb(24, 28, 42),
                Padding = new Padding(30)
            };

            Label title = new Label
            {
                Text = "Windows Lockdown Client",
                Font = new Font("Segoe UI", 16F, FontStyle.Bold),
                ForeColor = Color.White,
                Location = new Point(30, 20),
                AutoSize = true
            };

            Label subtitle = new Label
            {
                Text = "Secure Kiosk & Real-Time Academic Integrity Enforcement Client",
                Font = new Font("Segoe UI", 9.5F),
                ForeColor = Color.FromArgb(156, 163, 175),
                Location = new Point(30, 55),
                Size = new Size(560, 25)
            };

            // Pre-Flight Laptop Scan Panel
            _pnlPreflight = new Panel
            {
                Location = new Point(30, 85),
                Size = new Size(560, 150),
                BackColor = Color.FromArgb(30, 35, 50),
                BorderStyle = BorderStyle.FixedSingle,
                Padding = new Padding(15)
            };

            _lblPreflightStatus = new Label
            {
                Text = "Scanning laptop environment...",
                Font = new Font("Segoe UI", 9.5F, FontStyle.Bold),
                ForeColor = Color.FromArgb(192, 132, 252),
                Location = new Point(12, 10),
                AutoSize = true
            };

            _lblPreflightDetails = new Label
            {
                Text = "Checking background processes for unauthorized applications...",
                Font = new Font("Segoe UI", 8.5F),
                ForeColor = Color.FromArgb(209, 213, 219),
                Location = new Point(12, 35),
                Size = new Size(535, 70)
            };

            _btnRescan = new Button
            {
                Text = "🔄 Re-Scan Laptop",
                Font = new Font("Segoe UI", 8.5F, FontStyle.Bold),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Location = new Point(12, 110),
                Size = new Size(150, 30),
                Cursor = Cursors.Hand
            };
            _btnRescan.FlatAppearance.BorderSize = 0;
            _btnRescan.Click += (s, e) => RunPreflightCheckUI();

            _btnCloseApps = new Button
            {
                Text = "⚡ Close These Windows Now",
                Font = new Font("Segoe UI", 8.5F, FontStyle.Bold),
                BackColor = Color.FromArgb(225, 29, 72),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Location = new Point(170, 110),
                Size = new Size(200, 30),
                Cursor = Cursors.Hand,
                Visible = false
            };
            _btnCloseApps.FlatAppearance.BorderSize = 0;
            _btnCloseApps.Click += (s, e) => {
                TerminateAllProhibitedProcesses();
                Thread.Sleep(600);
                RunPreflightCheckUI();
            };

            _pnlPreflight.Controls.Add(_lblPreflightStatus);
            _pnlPreflight.Controls.Add(_lblPreflightDetails);
            _pnlPreflight.Controls.Add(_btnRescan);
            _pnlPreflight.Controls.Add(_btnCloseApps);

            Label lblToken = new Label
            {
                Text = "Launch Token",
                Font = new Font("Segoe UI", 9F, FontStyle.Bold),
                ForeColor = Color.FromArgb(209, 213, 219),
                Location = new Point(30, 250),
                AutoSize = true
            };

            _txtToken = new TextBox
            {
                Text = _launchToken,
                Font = new Font("Consolas", 10.5F),
                BackColor = Color.FromArgb(15, 17, 26),
                ForeColor = Color.FromArgb(192, 132, 252),
                BorderStyle = BorderStyle.FixedSingle,
                Location = new Point(30, 275),
                Size = new Size(560, 32)
            };

            Label lblApi = new Label
            {
                Text = "Backend API Endpoint",
                Font = new Font("Segoe UI", 9F, FontStyle.Bold),
                ForeColor = Color.FromArgb(209, 213, 219),
                Location = new Point(30, 320),
                AutoSize = true
            };

            _txtApiUrl = new TextBox
            {
                Text = _apiBaseUrl,
                Font = new Font("Segoe UI", 10F),
                BackColor = Color.FromArgb(15, 17, 26),
                ForeColor = Color.White,
                BorderStyle = BorderStyle.FixedSingle,
                Location = new Point(30, 345),
                Size = new Size(560, 30)
            };

            _chkStrictMode = new CheckBox
            {
                Text = "Enforce Strict OS Keyboard Lock (Alt+Tab, WinKey blocked)",
                Checked = _isStrictProduction,
                ForeColor = Color.FromArgb(209, 213, 219),
                Font = new Font("Segoe UI", 9F),
                Location = new Point(30, 395),
                AutoSize = true
            };

            _btnConnect = new Button
            {
                Text = "Authorize & Enter Lockdown Mode",
                Font = new Font("Segoe UI", 11F, FontStyle.Bold),
                BackColor = Color.FromArgb(147, 51, 234),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Location = new Point(30, 440),
                Size = new Size(560, 50),
                Cursor = Cursors.Hand
            };
            _btnConnect.FlatAppearance.BorderSize = 0;
            _btnConnect.Click += (s, e) => {
                _launchToken = _txtToken.Text.Trim();
                _apiBaseUrl = _txtApiUrl.Text.Trim().TrimEnd('/');
                _isStrictProduction = _chkStrictMode.Checked;

                // Restrict and terminate all prohibited background apps and extensions so ONLY the exam runs
                TerminateAllProhibitedProcesses();
                Thread.Sleep(500);

                List<string> remaining = GetRunningProhibitedProcesses();
                if (remaining.Count > 0)
                {
                    _lblLoginMessage.ForeColor = Color.FromArgb(239, 68, 68);
                    _lblLoginMessage.Text = "⚠️ Unable to close remaining apps: " + string.Join(", ", remaining.ToArray()) + ". Please close them manually.";
                    RunPreflightCheckUI();
                    return;
                }

                PerformAuthorization();
            };

            _lblLoginMessage = new Label
            {
                Text = "",
                Font = new Font("Segoe UI", 9.5F, FontStyle.Bold),
                ForeColor = Color.FromArgb(239, 68, 68),
                Location = new Point(30, 505),
                Size = new Size(560, 160)
            };

            _card.Controls.Add(title);
            _card.Controls.Add(subtitle);
            _card.Controls.Add(_pnlPreflight);
            _card.Controls.Add(lblToken);
            _card.Controls.Add(_txtToken);
            _card.Controls.Add(lblApi);
            _card.Controls.Add(_txtApiUrl);
            _card.Controls.Add(_chkStrictMode);
            _card.Controls.Add(_btnConnect);
            _card.Controls.Add(_lblLoginMessage);

            _loginPanel.Controls.Add(_card);
            this.Controls.Add(_loginPanel);
            _loginPanel.BringToFront();

            CenterCard();
            RunPreflightCheckUI();
        }

        private static void InstallKeyboardHook()
        {
            if (_hookId == IntPtr.Zero)
            {
                _hookCallback = HookCallback;
                using (Process curProcess = Process.GetCurrentProcess())
                using (ProcessModule curModule = curProcess.MainModule)
                {
                    _hookId = SetWindowsHookEx(WH_KEYBOARD_LL, _hookCallback, GetModuleHandle(curModule.ModuleName), 0);
                }
            }
        }

        private static void RemoveKeyboardHook()
        {
            if (_hookId != IntPtr.Zero)
            {
                UnhookWindowsHookEx(_hookId);
                _hookId = IntPtr.Zero;
            }
        }

        private static IntPtr HookCallback(int nCode, IntPtr wParam, IntPtr lParam)
        {
            if (nCode >= 0 && (wParam == (IntPtr)WM_KEYDOWN || wParam == (IntPtr)WM_SYSKEYDOWN))
            {
                int vkCode = Marshal.ReadInt32(lParam);

                bool altPressed = (Control.ModifierKeys & Keys.Alt) != 0;
                bool ctrlPressed = (Control.ModifierKeys & Keys.Control) != 0;
                bool shiftPressed = (Control.ModifierKeys & Keys.Shift) != 0;

                // Emergency developer unlock shortcut: Ctrl + Shift + F12
                if (ctrlPressed && shiftPressed && vkCode == VK_F12)
                {
                    RemoveKeyboardHook();
                    try
                    {
                        if (_browserProcess != null && !_browserProcess.HasExited)
                        {
                            _browserProcess.Kill();
                        }
                    }
                    catch { }
                    Application.Exit();
                    return (IntPtr)0;
                }

                // Intercept Alt+Tab, Alt+Esc, Ctrl+Esc, Win Keys, Apps Key, Alt+F4
                if ((altPressed && vkCode == VK_TAB) ||
                    (altPressed && vkCode == VK_ESCAPE) ||
                    (ctrlPressed && vkCode == VK_ESCAPE) ||
                    (altPressed && vkCode == VK_F4) ||
                    vkCode == VK_LWIN ||
                    vkCode == VK_RWIN ||
                    vkCode == VK_APPS)
                {
                    return (IntPtr)1;
                }
            }
            return CallNextHookEx(_hookId, nCode, wParam, lParam);
        }

        private void EnsureBackendRunning()
        {
            if (!_apiBaseUrl.Contains("localhost") && !_apiBaseUrl.Contains("127.0.0.1")) return;
            try
            {
                HttpWebRequest testReq = (HttpWebRequest)WebRequest.Create(_apiBaseUrl + "/");
                testReq.Timeout = 1200;
                testReq.Method = "GET";
                using (HttpWebResponse resp = (HttpWebResponse)testReq.GetResponse()) { }
            }
            catch
            {
                try
                {
                    string backendDir = @"D:\online_assesment\backend";
                    if (Directory.Exists(backendDir))
                    {
                        ProcessStartInfo psi = new ProcessStartInfo
                        {
                            FileName = "node.exe",
                            Arguments = "server.js",
                            WorkingDirectory = backendDir,
                            WindowStyle = ProcessWindowStyle.Hidden,
                            CreateNoWindow = true,
                            UseShellExecute = true
                        };
                        Process.Start(psi);
                        Thread.Sleep(2000);
                    }
                }
                catch { }
            }
        }

        private void PerformAuthorization()
        {
            if (string.IsNullOrEmpty(_launchToken))
            {
                _lblLoginMessage.ForeColor = Color.FromArgb(239, 68, 68);
                _lblLoginMessage.Text = "Please enter or paste your Launch Token.";
                return;
            }

            _btnConnect.Enabled = false;
            _lblLoginMessage.ForeColor = Color.FromArgb(168, 85, 247);
            _lblLoginMessage.Text = "⏳ Validating token with backend server...";

            ThreadPool.QueueUserWorkItem(state => {
                try
                {
                    EnsureBackendRunning();
                    string endpoint = _apiBaseUrl + "/api/lockdown/authorize";
                    string jsonPayload = string.Format("{{\"token\":\"{0}\",\"client_info\":\"Windows Native Kiosk Client v2.0 ({1})\"}}",
                        _launchToken, Environment.OSVersion.VersionString);

                    string response = HttpPostJson(endpoint, jsonPayload);

                    this.Invoke((MethodInvoker)delegate {
                        _btnConnect.Enabled = true;

                        if (response.Contains("\"authorized\":true"))
                        {
                            _isAuthorized = true;

                            if (_isStrictProduction)
                            {
                                InstallKeyboardHook();
                            }

                            string target = ExtractJsonValue(response, "target_url");
                            if (!string.IsNullOrEmpty(target))
                            {
                                _targetUrl = target;
                            }

                            _sessionType = ExtractJsonValue(response, "session_type") ?? "EXAM";
                            _sessionId = ExtractJsonValue(response, "session_id") ?? "";
                            string candidateName = ExtractJsonValue(response, "candidate_name") ?? "Candidate";
                            string title = ExtractJsonValue(response, "title") ?? "Assessment";

                            _lblTitle.Text = string.Format("🔒 {0}: {1}", _sessionType, title.ToUpper());
                            _lblStatus.Text = string.Format("Candidate: {0} | Session: {1}", candidateName, _sessionId);

                            _heartbeatTimer.Start();
                            _processScanTimer.Start();

                            // Launch the assessment in Edge App Mode
                            LaunchAssessmentBrowser(_targetUrl);

                            // Hide launcher window so the browser with exam questions is in the foreground
                            this.WindowState = FormWindowState.Minimized;
                            this.Visible = false;
                            this.ShowInTaskbar = false;
                        }
                        else
                        {
                            string msg = ExtractJsonValue(response, "message") ?? "Authorization failed";
                            _lblLoginMessage.ForeColor = Color.FromArgb(239, 68, 68);
                            _lblLoginMessage.Text = "❌ Error: " + msg;
                        }
                    });
                }
                catch (Exception ex)
                {
                    this.Invoke((MethodInvoker)delegate {
                        _btnConnect.Enabled = true;
                        string detail = ex.Message;
                        if (detail.Contains("Unable to connect") || detail.Contains("actively refused"))
                        {
                            detail = "Cannot reach backend server at " + _apiBaseUrl + ".\nPlease make sure the backend server is running ('node server.js' on port 5000).";
                        }
                        _lblLoginMessage.ForeColor = Color.FromArgb(239, 68, 68);
                        _lblLoginMessage.Text = "❌ Connection error: " + detail;
                    });
                }
            });
        }

        private void LaunchAssessmentBrowser(string url)
        {
            try
            {
                string edgePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe";
                if (!File.Exists(edgePath))
                {
                    edgePath = @"C:\Program Files\Microsoft\Edge\Application\msedge.exe";
                }

                ProcessStartInfo psi;
                if (File.Exists(edgePath))
                {
                    psi = new ProcessStartInfo
                    {
                        FileName = edgePath,
                        Arguments = string.Format("--app=\"{0}\" {1}", url, _isStrictProduction ? "--start-fullscreen" : "--start-maximized"),
                        UseShellExecute = false
                    };
                }
                else
                {
                    psi = new ProcessStartInfo
                    {
                        FileName = url,
                        UseShellExecute = true
                    };
                }

                _browserProcess = Process.Start(psi);
                if (_browserProcess != null)
                {
                    _browserProcess.EnableRaisingEvents = true;
                    _browserProcess.Exited += (s, e) => {
                        RemoveKeyboardHook();
                        Application.Exit();
                    };
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show("Could not launch assessment browser: " + ex.Message, "Error", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void HeartbeatTimer_Tick(object sender, EventArgs e)
        {
            if (!_isAuthorized) return;
            ThreadPool.QueueUserWorkItem(state => {
                try
                {
                    string endpoint = _apiBaseUrl + "/api/lockdown/heartbeat";
                    string payload = string.Format("{{\"token\":\"{0}\",\"session_id\":\"{1}\",\"session_type\":\"{2}\",\"status\":\"ACTIVE\"}}",
                        _launchToken, _sessionId, _sessionType);
                    HttpPostJson(endpoint, payload);
                }
                catch { }
            });
        }

        private void ProcessScanTimer_Tick(object sender, EventArgs e)
        {
            if (!_isAuthorized) return;

            ThreadPool.QueueUserWorkItem(state => {
                try
                {
                    List<string> running = GetRunningProhibitedProcesses();
                    if (running.Count > 0)
                    {
                        foreach (string pName in running)
                        {
                            LogSecurityViolation(pName, "PROHIBITED_PROCESS", "CRITICAL",
                                string.Format("Unauthorized application '{0}' detected running during active exam session.", pName));

                            // Restrict and force-terminate unauthorized applications immediately to keep only the exam running
                            try
                            {
                                Process[] procs = Process.GetProcessesByName(pName);
                                foreach (Process p in procs)
                                {
                                    if (_browserProcess != null && p.Id == _browserProcess.Id)
                                        continue;

                                    try { if (p.MainWindowHandle != IntPtr.Zero) p.CloseMainWindow(); } catch { }
                                    try { if (!p.HasExited) p.Kill(); } catch { }
                                }
                            }
                            catch { }
                        }

                        try
                        {
                            System.Media.SystemSounds.Hand.Play();
                        }
                        catch { }

                        // Enforce OS lockdown by bringing exam browser back to foreground
                        if (_browserProcess != null && !_browserProcess.HasExited)
                        {
                            try
                            {
                                SetForegroundWindow(_browserProcess.MainWindowHandle);
                            }
                            catch { }
                        }
                    }
                }
                catch { }
            });
        }

        private void LogSecurityViolation(string processName, string eventType, string severity, string description)
        {
            try
            {
                string endpoint = _apiBaseUrl + "/api/lockdown/event";
                string payload = string.Format(
                    "{{\"token\":\"{0}\",\"session_id\":\"{1}\",\"event_type\":\"{2}\",\"severity\":\"{3}\",\"description\":\"{4}\",\"metadata\":{{\"process\":\"{5}\"}}}}",
                    _launchToken, _sessionId, eventType, severity, description, processName);

                HttpPostJson(endpoint, payload);
            }
            catch { }
        }

        private void BtnExit_Click(object sender, EventArgs e)
        {
            DialogResult result = MessageBox.Show(
                "Are you sure you want to exit the Lockdown Client? Make sure you have submitted your assessment.",
                "Confirm Exit",
                MessageBoxButtons.YesNo,
                MessageBoxIcon.Question);

            if (result == DialogResult.Yes)
            {
                try
                {
                    string endpoint = _apiBaseUrl + "/api/lockdown/complete";
                    string payload = string.Format("{{\"token\":\"{0}\",\"session_id\":\"{1}\"}}", _launchToken, _sessionId);
                    HttpPostJson(endpoint, payload);
                }
                catch { }

                try
                {
                    if (_browserProcess != null && !_browserProcess.HasExited)
                    {
                        _browserProcess.Kill();
                    }
                }
                catch { }

                RemoveKeyboardHook();
                Application.Exit();
            }
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            RemoveKeyboardHook();
            try
            {
                if (_browserProcess != null && !_browserProcess.HasExited)
                {
                    _browserProcess.Kill();
                }
            }
            catch { }
            base.OnFormClosing(e);
        }

        // Lightweight HTTP Helper
        private string HttpPostJson(string url, string jsonBody)
        {
            HttpWebRequest request = (HttpWebRequest)WebRequest.Create(url);
            request.Method = "POST";
            request.ContentType = "application/json";
            request.Timeout = 6000;

            byte[] bytes = Encoding.UTF8.GetBytes(jsonBody);
            request.ContentLength = bytes.Length;

            using (Stream requestStream = request.GetRequestStream())
            {
                requestStream.Write(bytes, 0, bytes.Length);
            }

            try
            {
                using (HttpWebResponse response = (HttpWebResponse)request.GetResponse())
                using (StreamReader reader = new StreamReader(response.GetResponseStream(), Encoding.UTF8))
                {
                    return reader.ReadToEnd();
                }
            }
            catch (WebException webEx)
            {
                if (webEx.Response != null)
                {
                    using (StreamReader reader = new StreamReader(webEx.Response.GetResponseStream(), Encoding.UTF8))
                    {
                        return reader.ReadToEnd();
                    }
                }
                throw;
            }
        }

        private string ExtractJsonValue(string json, string key)
        {
            try
            {
                string searchKey = "\"" + key + "\":\"";
                int start = json.IndexOf(searchKey);
                if (start != -1)
                {
                    start += searchKey.Length;
                    int end = json.IndexOf("\"", start);
                    if (end != -1) return json.Substring(start, end - start);
                }
                searchKey = "\"" + key + "\":";
                start = json.IndexOf(searchKey);
                if (start != -1)
                {
                    start += searchKey.Length;
                    int end = json.IndexOfAny(new char[] { ',', '}', ']' }, start);
                    if (end != -1) return json.Substring(start, end - start).Trim().Trim('"');
                }
            }
            catch { }
            return null;
        }

        [STAThread]
        public static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            string token = args.Length > 0 ? args[0] : "";
            string apiUrl = args.Length > 1 ? args[1] : "http://localhost:5000";
            bool strict = args.Length > 2 && args[2].ToLower() == "true";

            Application.Run(new LockdownApp(token, apiUrl, strict));
        }
    }
}
