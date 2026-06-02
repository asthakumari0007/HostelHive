import sqlite3
conn = sqlite3.connect('backend/instance/hostel.db')
conn.execute("DROP TABLE IF EXISTS attendance")
conn.execute("""
CREATE TABLE attendance (
	id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT, 
	student_id INTEGER NOT NULL, 
	date DATE, 
	status VARCHAR(20), 
	marked_by INTEGER NOT NULL, 
	FOREIGN KEY(student_id) REFERENCES user (id), 
	FOREIGN KEY(marked_by) REFERENCES user (id)
)
""")
conn.commit()
print("Fixed backend/instance/hostel.db")
