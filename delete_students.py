import os
from backend.app import app
from backend.models import db, User, Complaint, Attendance, Feedback, Payment, Visitor, Room

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.abspath('backend/instance/hostel.db')

with app.app_context():
    students = User.query.filter_by(role='student').all()
    count = 0
    for student in students:
        # Update room occupancy
        if student.room_id:
            room = Room.query.get(student.room_id)
            if room:
                room.occupied = max(0, room.occupied - 1)
                if room.occupied < room.capacity:
                    room.status = 'Available'
        
        # Delete related records
        Complaint.query.filter_by(user_id=student.id).delete()
        Attendance.query.filter_by(student_id=student.id).delete()
        Attendance.query.filter_by(marked_by=student.id).delete()
        Feedback.query.filter_by(user_id=student.id).delete()
        Payment.query.filter_by(user_id=student.id).delete()
        Visitor.query.filter_by(user_id=student.id).delete()
        
        # Delete the student
        db.session.delete(student)
        count += 1
    
    db.session.commit()
    print(f"Deleted {count} students and all their records successfully.")
