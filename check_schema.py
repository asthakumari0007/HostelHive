import sqlite3
conn = sqlite3.connect('instance/hostel.db')
print(conn.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='attendance'").fetchone()[0])
