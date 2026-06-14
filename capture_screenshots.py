import os
import time
from playwright.sync_api import sync_playwright

def run():
    print("Starting browser automation screenshot capture with debugging...")
    
    # Ensure docs/screenshots directory exists
    os.makedirs("docs/screenshots", exist_ok=True)
    
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()
        
        # Log console messages
        page.on("console", lambda msg: print(f"CONSOLE: {msg.text}"))
        page.on("pageerror", lambda err: print(f"PAGE ERROR: {err}"))
        
        # 1. Login Screen
        print("Navigating to Login Screen...")
        page.goto("http://localhost:3000/login")
        page.wait_for_selector('input[type="email"]')
        time.sleep(5)  # Wait for hydration and compilation to settle
        page.screenshot(path="docs/screenshots/login_screen.png")
        print("Captured docs/screenshots/login_screen.png")
        
        # Log in
        print("Logging in as Administrator...")
        page.fill('input[type="email"]', "admin@breach-r.io")
        page.fill('input[type="password"]', "BreachR2026!")
        time.sleep(1)
        
        print("Clicking submit button...")
        page.click('button[type="submit"]')
        
        # Wait for redirect
        print("Waiting for redirection to Dashboard...")
        try:
            page.wait_for_url("**/dashboard", timeout=20000)
            print("Successfully redirected to Dashboard!")
        except Exception as e:
            print(f"Redirection failed: {e}")
            print(f"Current page URL: {page.url}")
            page.screenshot(path="docs/screenshots/login_failure.png")
            print("Captured docs/screenshots/login_failure.png for debugging.")
            browser.close()
            return
            
        # 2. Dashboard
        print("Capturing Dashboard...")
        # Wait for a key element on dashboard to render
        page.wait_for_selector('text=BREACH-R', timeout=15000)
        time.sleep(5)  # Wait for charts to finish animations
        page.screenshot(path="docs/screenshots/dashboard.png")
        print("Captured docs/screenshots/dashboard.png")
        
        # 3. Alert Center
        print("Navigating to Alert Center...")
        page.goto("http://localhost:3000/alerts")
        time.sleep(4)
        page.screenshot(path="docs/screenshots/alert_center.png")
        print("Captured docs/screenshots/alert_center.png")
        
        # 4. Incident Management
        print("Navigating to Incident Management...")
        page.goto("http://localhost:3000/incidents")
        time.sleep(4)
        page.screenshot(path="docs/screenshots/incident_management.png")
        print("Captured docs/screenshots/incident_management.png")
        
        # 5. MITRE ATT&CK Matrix
        print("Navigating to MITRE ATT&CK...")
        page.goto("http://localhost:3000/mitre")
        time.sleep(4)
        page.screenshot(path="docs/screenshots/mitre_matrix.png")
        print("Captured docs/screenshots/mitre_matrix.png")
        
        # 6. IOC Repository
        print("Navigating to IOC Repository...")
        page.goto("http://localhost:3000/iocs")
        time.sleep(4)
        page.screenshot(path="docs/screenshots/ioc_repository.png")
        print("Captured docs/screenshots/ioc_repository.png")
        
        # 7. Reports
        print("Navigating to Reports Page...")
        page.goto("http://localhost:3000/reports")
        time.sleep(4)
        page.screenshot(path="docs/screenshots/reports.png")
        print("Captured docs/screenshots/reports.png")
        
        # 8. User Management
        print("Navigating to User Management...")
        page.goto("http://localhost:3000/users")
        time.sleep(4)
        page.screenshot(path="docs/screenshots/user_management.png")
        print("Captured docs/screenshots/user_management.png")
        
        # 9. Audit Trail
        print("Navigating to Audit Trail...")
        page.goto("http://localhost:3000/audit")
        time.sleep(4)
        page.screenshot(path="docs/screenshots/audit_trail.png")
        print("Captured docs/screenshots/audit_trail.png")
        
        browser.close()
        print("Browser automation screenshot capture complete!")

if __name__ == "__main__":
    run()
