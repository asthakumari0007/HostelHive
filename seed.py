from backend.app import app
from backend.models import db, Room

def seed():
    with app.app_context():
        # Clean current rooms
        Room.query.delete()
        
        # Add some rooms
        rooms = [
            Room(room_number='101', capacity=2, status='Available'),
            Room(room_number='102', capacity=2, status='Available'),
            Room(room_number='201', capacity=4, status='Occupied', occupied=4),
            Room(room_number='202', capacity=4, status='Available', occupied=2),
            Room(room_number='301', capacity=1, status='Available'),
        ]
        
        db.session.add_all(rooms)
        db.session.commit()
        print("Database seeded with rooms!")

if __name__ == '__main__':
    seed()
