using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace PhoneControl
{
    static class Program
    {
        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
        }
    }

    public class MainForm : Form
    {
        string localDir = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "scrcpy");
        string ipFile;
        string adbPath;
        string scrcpyPath;

        TextBox ipBox;
        TextBox logBox;

        public MainForm()
        {
            ipFile = Path.Combine(localDir, "last-ip.txt");
            adbPath = FindTool("adb");
            scrcpyPath = FindTool("scrcpy");

            Text = "Phone Control";
            Size = new Size(480, 470);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;

            var title = new Label
            {
                Text = "Phone Control (scrcpy)",
                Left = 12, Top = 10, Width = 440,
                Font = new Font("Segoe UI", 13, FontStyle.Bold)
            };
            Controls.Add(title);

            var usbBtn = MakeButton("1. Connect USB", 12, 48);
            var wifiFirstBtn = MakeButton("2. WiFi First Time (USB in)", 242, 48);
            var wifiReBtn = MakeButton("3. WiFi Reconnect", 12, 90);
            var pairBtn = MakeButton("4. Pair Wireless (Android 11+)", 242, 90);

            usbBtn.Click += delegate { ConnectUsb(); };
            wifiFirstBtn.Click += delegate { ConnectWifiFirstTime(); };
            wifiReBtn.Click += delegate { ConnectWifiReconnect(); };
            pairBtn.Click += delegate { ConnectPair(); };

            var ipLabel = new Label { Text = "Phone IP:", Left = 12, Top = 140, Width = 65 };
            ipBox = new TextBox { Left = 80, Top = 137, Width = 370 };
            try
            {
                if (File.Exists(ipFile)) ipBox.Text = File.ReadAllText(ipFile).Trim();
            }
            catch { }

            logBox = new TextBox
            {
                Left = 12, Top = 168, Width = 438, Height = 240,
                Multiline = true, ReadOnly = true,
                ScrollBars = ScrollBars.Vertical, BackColor = Color.White
            };

            Controls.Add(usbBtn);
            Controls.Add(wifiFirstBtn);
            Controls.Add(wifiReBtn);
            Controls.Add(pairBtn);
            Controls.Add(ipLabel);
            Controls.Add(ipBox);
            Controls.Add(logBox);

            Log("Welcome! Choose a connect option above.");
            if (adbPath == null || scrcpyPath == null)
                Log("WARNING: scrcpy/adb not found. Run '1-Install-PhoneControl.bat' first.");
        }

        Button MakeButton(string text, int left, int top)
        {
            return new Button { Text = text, Left = left, Top = top, Width = 218, Height = 36 };
        }

        void Log(string line)
        {
            if (InvokeRequired)
            {
                BeginInvoke((Action)delegate { logBox.AppendText(line + Environment.NewLine); });
            }
            else
            {
                logBox.AppendText(line + Environment.NewLine);
            }
        }

        string FindTool(string name)
        {
            string pathVar = Environment.GetEnvironmentVariable("PATH") ?? "";
            foreach (string dir in pathVar.Split(';'))
            {
                if (dir.Trim().Length == 0) continue;
                try
                {
                    string p = Path.Combine(dir.Trim(), name + ".exe");
                    if (File.Exists(p)) return p;
                }
                catch { }
            }
            string local = Path.Combine(localDir, name + ".exe");
            if (File.Exists(local)) return local;
            try
            {
                if (Directory.Exists(localDir))
                {
                    foreach (string d in Directory.GetDirectories(localDir))
                    {
                        string p = Path.Combine(d, name + ".exe");
                        if (File.Exists(p)) return p;
                    }
                }
            }
            catch { }
            return null;
        }

        string RunAdb(string args)
        {
            if (adbPath == null) return "adb not found";
            var psi = new ProcessStartInfo
            {
                FileName = adbPath,
                Arguments = args,
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                CreateNoWindow = true
            };
            try
            {
                using (Process p = Process.Start(psi))
                {
                    string output = p.StandardOutput.ReadToEnd() + p.StandardError.ReadToEnd();
                    p.WaitForExit(20000);
                    return output.Trim();
                }
            }
            catch (Exception ex)
            {
                return "adb error: " + ex.Message;
            }
        }

        string[] GetDevices()
        {
            string output = RunAdb("devices");
            var list = new System.Collections.Generic.List<string>();
            foreach (string line in output.Split('\n'))
            {
                string t = line.Trim();
                if (t.EndsWith("\tdevice")) list.Add(t.Substring(0, t.Length - 7));
            }
            return list.ToArray();
        }

        string GetPhoneIp(string serial)
        {
            string route = RunAdb("-s " + serial + " shell ip route");
            int i = route.IndexOf("src ");
            if (i >= 0)
            {
                string rest = route.Substring(i + 4).Trim();
                int end = rest.IndexOf(' ');
                if (end > 0) rest = rest.Substring(0, end);
                if (end < 0) rest = rest.Split('\n')[0].Trim();
                return rest;
            }
            return null;
        }

        void LaunchScrcpy(string serial)
        {
            if (scrcpyPath == null)
            {
                Log("ERROR: scrcpy not found. Run '1-Install-PhoneControl.bat' first.");
                return;
            }
            string[] attempts = new string[]
            {
                "--stay-awake",
                "--stay-awake --no-audio",
                "--stay-awake --no-audio --video-codec=h264"
            };
            Task.Run((Action)delegate
            {
                for (int i = 0; i < attempts.Length; i++)
                {
                    string args = attempts[i];
                    if (serial != null) args = "-s " + serial + " " + args;
                    Log("Starting scrcpy (attempt " + (i + 1) + ")...");
                    try
                    {
                        var psi = new ProcessStartInfo
                        {
                            FileName = scrcpyPath,
                            Arguments = args,
                            UseShellExecute = false
                        };
                        using (Process p = Process.Start(psi))
                        {
                            p.WaitForExit();
                            if (p.ExitCode == 0)
                            {
                                Log("scrcpy closed normally.");
                                return;
                            }
                            Log("scrcpy exited with code " + p.ExitCode + ", trying next mode...");
                        }
                    }
                    catch (Exception ex)
                    {
                        Log("scrcpy error: " + ex.Message);
                        return;
                    }
                }
                Log("All attempts failed. Check phone USB debugging is ON and re-allow the popup.");
            });
        }

        void SaveIp(string ip)
        {
            try
            {
                Directory.CreateDirectory(localDir);
                File.WriteAllText(ipFile, ip);
            }
            catch { }
        }

        void ConnectUsb()
        {
            string[] devices = GetDevices();
            if (devices.Length == 0)
            {
                Log("No USB device found.");
                Log("Check: USB debugging ON in Developer options, and allow the popup on the phone.");
                return;
            }
            Log("USB device found: " + devices[0]);
            LaunchScrcpy(devices[0]);
        }

        void ConnectWifiFirstTime()
        {
            string[] devices = GetDevices();
            if (devices.Length == 0)
            {
                Log("Plug the USB cable in first (one time only for WiFi setup).");
                return;
            }
            string serial = devices[0];
            string ip = GetPhoneIp(serial);
            if (ip == null) ip = ipBox.Text.Trim();
            if (ip.Length == 0)
            {
                Log("Could not detect phone IP. Type it in the Phone IP box and retry.");
                return;
            }
            Log("Enabling WiFi mode on the phone...");
            RunAdb("-s " + serial + " tcpip 5555");
            System.Threading.Thread.Sleep(2000);
            Log("Connecting to " + ip + " ...");
            Log(RunAdb("connect " + ip + ":5555"));
            SaveIp(ip);
            System.Threading.Thread.Sleep(1000);
            LaunchScrcpy(ip + ":5555");
        }

        void ConnectWifiReconnect()
        {
            string ip = ipBox.Text.Trim();
            if (ip.Length == 0)
            {
                Log("Type the phone IP in the Phone IP box first.");
                return;
            }
            Log("Connecting to " + ip + " ...");
            Log(RunAdb("connect " + ip + ":5555"));
            SaveIp(ip);
            System.Threading.Thread.Sleep(1000);
            LaunchScrcpy(ip + ":5555");
        }

        void ConnectPair()
        {
            if (adbPath == null)
            {
                Log("ERROR: adb not found. Run '1-Install-PhoneControl.bat' first.");
                return;
            }
            using (var dlg = new PairDialog())
            {
                if (dlg.ShowDialog(this) != DialogResult.OK) return;
                Log("Pairing with " + dlg.PairAddress + " ...");
                Log(RunAdb("pair " + dlg.PairAddress + " " + dlg.Code));
                Log("Connecting to " + dlg.ConnectAddress + " ...");
                Log(RunAdb("connect " + dlg.ConnectAddress));
                int c = dlg.ConnectAddress.IndexOf(':');
                if (c > 0) SaveIp(dlg.ConnectAddress.Substring(0, c));
                System.Threading.Thread.Sleep(1000);
                LaunchScrcpy(dlg.ConnectAddress);
            }
        }
    }

    public class PairDialog : Form
    {
        public string PairAddress;
        public string Code;
        public string ConnectAddress;

        TextBox pairBox, codeBox, connectBox;

        public PairDialog()
        {
            Text = "Pair Wireless (Android 11+)";
            Size = new Size(440, 240);
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            MinimizeBox = false;
            StartPosition = FormStartPosition.CenterParent;

            var info = new Label
            {
                Text = "On the phone: Settings > Developer options > Wireless debugging\n> 'Pair device with pairing code'.",
                Left = 12, Top = 10, Width = 400, Height = 36
            };

            var l1 = new Label { Text = "Pair address:", Left = 12, Top = 52, Width = 100 };
            pairBox = new TextBox { Left = 118, Top = 49, Width = 290 };
            var l2 = new Label { Text = "6-digit code:", Left = 12, Top = 84, Width = 100 };
            codeBox = new TextBox { Left = 118, Top = 81, Width = 290 };
            var l3 = new Label { Text = "Connect addr:", Left = 12, Top = 116, Width = 100 };
            connectBox = new TextBox { Left = 118, Top = 113, Width = 290 };

            var ok = new Button { Text = "Pair && Connect", Left = 226, Top = 152, Width = 182, Height = 32 };
            ok.Click += delegate
            {
                PairAddress = pairBox.Text.Trim();
                Code = codeBox.Text.Trim();
                ConnectAddress = connectBox.Text.Trim();
                if (PairAddress.Length == 0 || Code.Length == 0 || ConnectAddress.Length == 0)
                {
                    MessageBox.Show("Fill in all three fields.", "Phone Control");
                    return;
                }
                DialogResult = DialogResult.OK;
                Close();
            };

            Controls.Add(info);
            Controls.Add(l1); Controls.Add(pairBox);
            Controls.Add(l2); Controls.Add(codeBox);
            Controls.Add(l3); Controls.Add(connectBox);
            Controls.Add(ok);
        }
    }
}
