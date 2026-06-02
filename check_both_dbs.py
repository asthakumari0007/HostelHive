import sqlite3
import os
print("Checking backend/instance/hostel.db")
if os.path.exists('backend/instance/hostel.db'):
    conn = sqlite3.connect('backend/instance/hostel.db')
    try:
        print(conn.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='attendance'").fetchone()[0])
    except Exception as e:
        print("Error reading schema:", e)
else:
    print("Does not exist!")
    
print("\nChecking instance/hostel.db")
if os.path.exists('instance/hostel.db'):
    conn = sqlite3.connect('instance/hostel.db')
    try:
        print(conn.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='attendance'").fetchone()[0])
    except Exception as e:
        print("Error reading schema:", e)
else:
    print("Does not exist!")
