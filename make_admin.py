from backend.app import app
from backend.models import db, User

with app.app_context():
    user = User.query.filter_by(email="astha@example.com").first() # Replace with actual email if known, or just update the first student
    if not user:
        user = User.query.first() # Just grab anyone if astha is not found by exact email
    if user:
        user.role = 'admin'
        db.session.commit()
        print(f"Success: Changed {user.name}'s role to Admin!")
    else:
        print("No users found.")
