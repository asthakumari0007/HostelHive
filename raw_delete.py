import sqlite3

def clean_db(db_path):
    conn = sqlite3.connect(db_path)
    c = conn.cursor()
    c.execute("SELECT id, room_id FROM user WHERE role='student'")
    students = c.fetchall()
    
    count = 0
    for sid, room_id in students:
        if room_id:
            c.execute("UPDATE room SET occupied = MAX(0, occupied - 1) WHERE id=?", (room_id,))
            c.execute("UPDATE room SET status = 'Available' WHERE id=? AND occupied < capacity", (room_id,))
        
        c.execute("DELETE FROM complaint WHERE user_id=?", (sid,))
        c.execute("DELETE FROM attendance WHERE student_id=? OR marked_by=?", (sid, sid))
        c.execute("DELETE FROM feedback WHERE user_id=?", (sid,))
        c.execute("DELETE FROM payment WHERE user_id=?", (sid,))
        c.execute("DELETE FROM visitor WHERE user_id=?", (sid,))
        c.execute("DELETE FROM user WHERE id=?", (sid,))
        count += 1
        
    conn.commit()
    conn.close()
    return count

print("backend/instance/hostel.db deleted:", clean_db('backend/instance/hostel.db'))
try:
    print("instance/hostel.db deleted:", clean_db('instance/hostel.db'))
except Exception as e:
    pass
