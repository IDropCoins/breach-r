TECHNIQUES = [
    # Reconnaissance
    {"technique_id": "T1595", "tactic": "Reconnaissance", "technique_name": "Active Scanning", "description": "Scanning external IP ranges, ports, or web applications to discover open ports and vulnerabilities.", "url": "https://attack.mitre.org/techniques/T1595", "is_subtechnique": False},
    {"technique_id": "T1595.001", "tactic": "Reconnaissance", "technique_name": "Active Scanning: IP Addresses", "description": "Scanning IP blocks to find active hosts.", "url": "https://attack.mitre.org/techniques/T1595/001", "is_subtechnique": True},
    {"technique_id": "T1595.002", "tactic": "Reconnaissance", "technique_name": "Active Scanning: Port Scanning", "description": "Scanning specific ports to discover active services.", "url": "https://attack.mitre.org/techniques/T1595/002", "is_subtechnique": True},
    {"technique_id": "T1592", "tactic": "Reconnaissance", "technique_name": "Gather Victim Host Information", "description": "Gathering info about hostnames, OS version, or hardware setup.", "url": "https://attack.mitre.org/techniques/T1592", "is_subtechnique": False},
    {"technique_id": "T1589", "tactic": "Reconnaissance", "technique_name": "Gather Victim Identity Information", "description": "Gathering email addresses, credentials, or employee names.", "url": "https://attack.mitre.org/techniques/T1589", "is_subtechnique": False},
    {"technique_id": "T1590", "tactic": "Reconnaissance", "technique_name": "Gather Victim Network Information", "description": "Gathering IP addresses, domain names, and routing info.", "url": "https://attack.mitre.org/techniques/T1590", "is_subtechnique": False},
    {"technique_id": "T1591", "tactic": "Reconnaissance", "technique_name": "Gather Victim Org Information", "description": "Gathering business listings, key properties, or organizational charts.", "url": "https://attack.mitre.org/techniques/T1591", "is_subtechnique": False},

    # Resource Development
    {"technique_id": "T1583", "tactic": "Resource Development", "technique_name": "Acquire Infrastructure", "description": "Acquiring servers, domain names, or IP addresses to host payloads.", "url": "https://attack.mitre.org/techniques/T1583", "is_subtechnique": False},
    {"technique_id": "T1583.001", "tactic": "Resource Development", "technique_name": "Acquire Infrastructure: Domains", "description": "Purchasing domain names for malicious activities.", "url": "https://attack.mitre.org/techniques/T1583/001", "is_subtechnique": True},
    {"technique_id": "T1584", "tactic": "Resource Development", "technique_name": "Compromise Infrastructure", "description": "Compromising existing infrastructure like DNS servers or web servers.", "url": "https://attack.mitre.org/techniques/T1584", "is_subtechnique": False},
    {"technique_id": "T1587", "tactic": "Resource Development", "technique_name": "Develop Capabilities", "description": "Writing exploits, malware, or certificates to facilitate attacks.", "url": "https://attack.mitre.org/techniques/T1587", "is_subtechnique": False},
    {"technique_id": "T1588", "tactic": "Resource Development", "technique_name": "Obtain Capabilities", "description": "Acquiring malware, exploits, or certificates from external sources.", "url": "https://attack.mitre.org/techniques/T1588", "is_subtechnique": False},

    # Initial Access
    {"technique_id": "T1190", "tactic": "Initial Access", "technique_name": "Exploit Public-Facing Application", "description": "Exploiting bugs in public services like websites or databases to gain entry.", "url": "https://attack.mitre.org/techniques/T1190", "is_subtechnique": False},
    {"technique_id": "T1133", "tactic": "Initial Access", "technique_name": "External Remote Services", "description": "Connecting via VPN, SSH, or RDP gateways using stolen credentials.", "url": "https://attack.mitre.org/techniques/T1133", "is_subtechnique": False},
    {"technique_id": "T1566", "tactic": "Initial Access", "technique_name": "Phishing", "description": "Sending emails with malware or links to steal credentials.", "url": "https://attack.mitre.org/techniques/T1566", "is_subtechnique": False},
    {"technique_id": "T1566.001", "tactic": "Initial Access", "technique_name": "Phishing: Spearphishing Attachment", "description": "Spearphishing emails containing malware attachments.", "url": "https://attack.mitre.org/techniques/T1566/001", "is_subtechnique": True},
    {"technique_id": "T1566.002", "tactic": "Initial Access", "technique_name": "Phishing: Spearphishing Link", "description": "Spearphishing emails containing malicious URLs.", "url": "https://attack.mitre.org/techniques/T1566/002", "is_subtechnique": True},
    {"technique_id": "T1078", "tactic": "Initial Access", "technique_name": "Valid Accounts", "description": "Gaining access by utilizing legitimate credentials.", "url": "https://attack.mitre.org/techniques/T1078", "is_subtechnique": False},
    {"technique_id": "T1199", "tactic": "Initial Access", "technique_name": "Trusted Relationship", "description": "Accessing network via third-party partners or service providers.", "url": "https://attack.mitre.org/techniques/T1199", "is_subtechnique": False},

    # Execution
    {"technique_id": "T1059", "tactic": "Execution", "technique_name": "Command and Scripting Interpreter", "description": "Executing commands via cmd, PowerShell, python, bash, etc.", "url": "https://attack.mitre.org/techniques/T1059", "is_subtechnique": False},
    {"technique_id": "T1059.001", "tactic": "Execution", "technique_name": "Command and Scripting Interpreter: PowerShell", "description": "Using PowerShell scripts to execute commands.", "url": "https://attack.mitre.org/techniques/T1059/001", "is_subtechnique": True},
    {"technique_id": "T1059.003", "tactic": "Execution", "technique_name": "Command and Scripting Interpreter: Windows Command Shell", "description": "Using cmd.exe to run console programs.", "url": "https://attack.mitre.org/techniques/T1059/003", "is_subtechnique": True},
    {"technique_id": "T1059.004", "tactic": "Execution", "technique_name": "Command and Scripting Interpreter: Unix Shell", "description": "Using bash or sh to execute scripts on Linux/Mac.", "url": "https://attack.mitre.org/techniques/T1059/004", "is_subtechnique": True},
    {"technique_id": "T1053", "tactic": "Execution", "technique_name": "Scheduled Task/Job", "description": "Running tasks automatically via cron or Windows Task Scheduler.", "url": "https://attack.mitre.org/techniques/T1053", "is_subtechnique": False},
    {"technique_id": "T1047", "tactic": "Execution", "technique_name": "Windows Management Instrumentation", "description": "Abusing WMI to run commands locally or remotely.", "url": "https://attack.mitre.org/techniques/T1047", "is_subtechnique": False},
    {"technique_id": "T1569", "tactic": "Execution", "technique_name": "System Services", "description": "Starting or creating services to run malicious binaries.", "url": "https://attack.mitre.org/techniques/T1569", "is_subtechnique": False},

    # Persistence
    {"technique_id": "T1098", "tactic": "Persistence", "technique_name": "Account Manipulation", "description": "Adding users, altering group memberships, or updating passwords.", "url": "https://attack.mitre.org/techniques/T1098", "is_subtechnique": False},
    {"technique_id": "T1136", "tactic": "Persistence", "technique_name": "Create Account", "description": "Creating new admin accounts to maintain access.", "url": "https://attack.mitre.org/techniques/T1136", "is_subtechnique": False},
    {"technique_id": "T1136.001", "tactic": "Persistence", "technique_name": "Create Account: Local Account", "description": "Creating a new local system account.", "url": "https://attack.mitre.org/techniques/T1136/001", "is_subtechnique": True},
    {"technique_id": "T1543", "tactic": "Persistence", "technique_name": "Create or Modify System Process", "description": "Modifying autostart helper processes, services, or daemons.", "url": "https://attack.mitre.org/techniques/T1543", "is_subtechnique": False},
    {"technique_id": "T1547", "tactic": "Persistence", "technique_name": "Boot or Logon Autostart Execution", "description": "Installing code in registry Run keys or startup folders.", "url": "https://attack.mitre.org/techniques/T1547", "is_subtechnique": False},

    # Privilege Escalation
    {"technique_id": "T1548", "tactic": "Privilege Escalation", "technique_name": "Abuse Elevation Control Mechanism", "description": "Abusing sudo, UAC, or setuid binary settings to elevate privileges.", "url": "https://attack.mitre.org/techniques/T1548", "is_subtechnique": False},
    {"technique_id": "T1548.001", "tactic": "Privilege Escalation", "technique_name": "Abuse Elevation Control: Setuid and Setgid", "description": "Exploiting binaries marked with setuid permissions.", "url": "https://attack.mitre.org/techniques/T1548/001", "is_subtechnique": True},
    {"technique_id": "T1548.003", "tactic": "Privilege Escalation", "technique_name": "Abuse Elevation Control: Sudo and Sudo Caching", "description": "Exploiting cached sudo credentials or loose sudo rules.", "url": "https://attack.mitre.org/techniques/T1548/003", "is_subtechnique": True},
    {"technique_id": "T1134", "tactic": "Privilege Escalation", "technique_name": "Access Token Manipulation", "description": "Duplicating or creating tokens to impersonate users.", "url": "https://attack.mitre.org/techniques/T1134", "is_subtechnique": False},
    {"technique_id": "T1068", "tactic": "Privilege Escalation", "technique_name": "Exploitation for Privilege Escalation", "description": "Running local kernel exploits to gain root.", "url": "https://attack.mitre.org/techniques/T1068", "is_subtechnique": False},

    # Defense Evasion
    {"technique_id": "T1070", "tactic": "Defense Evasion", "technique_name": "Indicator Removal", "description": "Clearing logs, bash history, or system events.", "url": "https://attack.mitre.org/techniques/T1070", "is_subtechnique": False},
    {"technique_id": "T1070.001", "tactic": "Defense Evasion", "technique_name": "Indicator Removal: Clear Windows Event Logs", "description": "Clearing Event Viewer records to cover traces.", "url": "https://attack.mitre.org/techniques/T1070/001", "is_subtechnique": True},
    {"technique_id": "T1070.002", "tactic": "Defense Evasion", "technique_name": "Indicator Removal: Clear Linux Logs", "description": "Clearing system/auth log files on Linux hosts.", "url": "https://attack.mitre.org/techniques/T1070/002", "is_subtechnique": True},
    {"technique_id": "T1036", "tactic": "Defense Evasion", "technique_name": "Masquerading", "description": "Renaming malware binaries to resemble normal system tools.", "url": "https://attack.mitre.org/techniques/T1036", "is_subtechnique": False},
    {"technique_id": "T1027", "tactic": "Defense Evasion", "technique_name": "Obfuscated Files or Information", "description": "Encrypting or packing files to evade antivirus scanners.", "url": "https://attack.mitre.org/techniques/T1027", "is_subtechnique": False},
    {"technique_id": "T1562", "tactic": "Defense Evasion", "technique_name": "Impair Defenses", "description": "Stopping firewall services or disabling endpoint antivirus protection.", "url": "https://attack.mitre.org/techniques/T1562", "is_subtechnique": False},
    {"technique_id": "T1562.001", "tactic": "Defense Evasion", "technique_name": "Impair Defenses: Disable Antivirus", "description": "Turning off Defender or uninstalling endpoint agents.", "url": "https://attack.mitre.org/techniques/T1562/001", "is_subtechnique": True},

    # Credential Access
    {"technique_id": "T1110", "tactic": "Credential Access", "technique_name": "Brute Force", "description": "Attempting multiple credentials to gain access.", "url": "https://attack.mitre.org/techniques/T1110", "is_subtechnique": False},
    {"technique_id": "T1110.001", "tactic": "Credential Access", "technique_name": "Brute Force: Password Guessing", "description": "Trying common password options against an account.", "url": "https://attack.mitre.org/techniques/T1110/001", "is_subtechnique": True},
    {"technique_id": "T1110.003", "tactic": "Credential Access", "technique_name": "Brute Force: Password Spraying", "description": "Testing a single common password across many account options.", "url": "https://attack.mitre.org/techniques/T1110/003", "is_subtechnique": True},
    {"technique_id": "T1003", "tactic": "Credential Access", "technique_name": "OS Credential Dumping", "description": "Extracting passwords or hashes from memory (LSASS) or disk (SAM).", "url": "https://attack.mitre.org/techniques/T1003", "is_subtechnique": False},
    {"technique_id": "T1003.001", "tactic": "Credential Access", "technique_name": "OS Credential Dumping: LSASS Memory", "description": "Dumping LSASS process memory to obtain text credentials.", "url": "https://attack.mitre.org/techniques/T1003/001", "is_subtechnique": True},
    {"technique_id": "T1555", "tactic": "Credential Access", "technique_name": "Credentials from Password Stores", "description": "Reading credentials stored in browsers, web clients, or databases.", "url": "https://attack.mitre.org/techniques/T1555", "is_subtechnique": False},
    {"technique_id": "T1552", "tactic": "Credential Access", "technique_name": "Unsecured Credentials", "description": "Finding passwords saved in plaintext files, code scripts, or configuration directories.", "url": "https://attack.mitre.org/techniques/T1552", "is_subtechnique": False},

    # Discovery
    {"technique_id": "T1046", "tactic": "Discovery", "technique_name": "Network Service Discovery", "description": "Finding active web/remote services on target subnet.", "url": "https://attack.mitre.org/techniques/T1046", "is_subtechnique": False},
    {"technique_id": "T1087", "tactic": "Discovery", "technique_name": "Account Discovery", "description": "Querying local or AD users to find administration accounts.", "url": "https://attack.mitre.org/techniques/T1087", "is_subtechnique": False},
    {"technique_id": "T1082", "tactic": "Discovery", "technique_name": "System Information Discovery", "description": "Executing commands to check OS type, patch level, or domain controller roles.", "url": "https://attack.mitre.org/techniques/T1082", "is_subtechnique": False},
    {"technique_id": "T1083", "tactic": "Discovery", "technique_name": "File and Directory Discovery", "description": "Listing files, shares, or folders to locate target information.", "url": "https://attack.mitre.org/techniques/T1083", "is_subtechnique": False},

    # Lateral Movement
    {"technique_id": "T1021", "tactic": "Lateral Movement", "technique_name": "Remote Services", "description": "Moving to other systems via RDP, WinRM, SSH, or SMB admin shares.", "url": "https://attack.mitre.org/techniques/T1021", "is_subtechnique": False},
    {"technique_id": "T1021.001", "tactic": "Lateral Movement", "technique_name": "Remote Services: Remote Desktop Protocol", "description": "Authenticating via RDP to access other systems.", "url": "https://attack.mitre.org/techniques/T1021/001", "is_subtechnique": True},
    {"technique_id": "T1021.002", "tactic": "Lateral Movement", "technique_name": "Remote Services: SMB/Windows Admin Shares", "description": "Accessing default SMB admin shares (ADMIN$, C$) remotely.", "url": "https://attack.mitre.org/techniques/T1021/002", "is_subtechnique": True},
    {"technique_id": "T1570", "tactic": "Lateral Movement", "technique_name": "Lateral Tool Transfer", "description": "Copying scripts or utilities to compromised internal hosts.", "url": "https://attack.mitre.org/techniques/T1570", "is_subtechnique": False},
    {"technique_id": "T1072", "tactic": "Lateral Movement", "technique_name": "Software Deployment Tools", "description": "Using group policies or deployment agents to push payloads.", "url": "https://attack.mitre.org/techniques/T1072", "is_subtechnique": False},

    # Collection
    {"technique_id": "T1005", "tactic": "Collection", "technique_name": "Data from Local System", "description": "Gathering documents, databases, or local registry files.", "url": "https://attack.mitre.org/techniques/T1005", "is_subtechnique": False},
    {"technique_id": "T1039", "tactic": "Collection", "technique_name": "Data from Network Shared Drive", "description": "Copying files from internal network shares.", "url": "https://attack.mitre.org/techniques/T1039", "is_subtechnique": False},
    {"technique_id": "T1114", "tactic": "Collection", "technique_name": "Email Collection", "description": "Harvesting email content from Outlook databases or IMAP servers.", "url": "https://attack.mitre.org/techniques/T1114", "is_subtechnique": False},

    # Command and Control
    {"technique_id": "T1071", "tactic": "Command and Control", "technique_name": "Application Layer Protocol", "description": "Using HTTP, DNS, or HTTPS requests for payload communication.", "url": "https://attack.mitre.org/techniques/T1071", "is_subtechnique": False},
    {"technique_id": "T1071.001", "tactic": "Command and Control", "technique_name": "Application Layer Protocol: Web Protocols", "description": "Using normal HTTP/HTTPS traffic to exchange C2 messages.", "url": "https://attack.mitre.org/techniques/T1071/001", "is_subtechnique": True},
    {"technique_id": "T1105", "tactic": "Command and Control", "technique_name": "Ingress Tool Transfer", "description": "Downloading malware or extra utilities from public domains.", "url": "https://attack.mitre.org/techniques/T1105", "is_subtechnique": False},
    {"technique_id": "T1572", "tactic": "Command and Control", "technique_name": "Protocol Tunneling", "description": "Tunneling C2 traffic inside DNS, SSH, or ICMP requests.", "url": "https://attack.mitre.org/techniques/T1572", "is_subtechnique": False},

    # Exfiltration
    {"technique_id": "T1041", "tactic": "Exfiltration", "technique_name": "Exfiltration Over C2 Channel", "description": "Sending data back to the C2 server over established channels.", "url": "https://attack.mitre.org/techniques/T1041", "is_subtechnique": False},
    {"technique_id": "T1048", "tactic": "Exfiltration", "technique_name": "Exfiltration Over Alternative Protocol", "description": "Exfiltrating files using HTTP, DNS, FTP, or SMTP channels.", "url": "https://attack.mitre.org/techniques/T1048", "is_subtechnique": False},
    {"technique_id": "T1567", "tactic": "Exfiltration", "technique_name": "Exfiltration Over Web Service", "description": "Uploading targeted files to Mega, Google Drive, or Github repositories.", "url": "https://attack.mitre.org/techniques/T1567", "is_subtechnique": False},

    # Impact
    {"technique_id": "T1485", "tactic": "Impact", "technique_name": "Data Destruction", "description": "Deleting critical files, system files, or SQL databases.", "url": "https://attack.mitre.org/techniques/T1485", "is_subtechnique": False},
    {"technique_id": "T1486", "tactic": "Impact", "technique_name": "Data Encrypted for Impact", "description": "Encrypting critical system files to demand a ransom payment.", "url": "https://attack.mitre.org/techniques/T1486", "is_subtechnique": False},
    {"technique_id": "T1489", "tactic": "Impact", "technique_name": "Service Stop", "description": "Stopping server processes or security services to disrupt operations.", "url": "https://attack.mitre.org/techniques/T1489", "is_subtechnique": False},
    {"technique_id": "T1490", "tactic": "Impact", "technique_name": "Inhibit System Recovery", "description": "Deleting volume shadow copies or backup configuration directories.", "url": "https://attack.mitre.org/techniques/T1490", "is_subtechnique": False}
]
