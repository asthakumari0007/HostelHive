from backend.app import app
from backend.models import User
from flask_jwt_extended import create_access_token

with app.app_context():
    admin = User.query.filter_by(role='admin').first()
    student = User.query.filter_by(role='student').first()
    
    print("ADMIN TEST:")
    with app.test_request_context('/api/attendance', headers={'Authorization': f'Bearer {create_access_token(identity=admin.id)}'}):
        res = app.full_dispatch_request()
        print(res.status_code, res.data)
        
    print("STUDENT TEST:")
    if student:
        with app.test_request_context('/api/attendance', headers={'Authorization': f'Bearer {create_access_token(identity=student.id)}'}):
            res = app.full_dispatch_request()
            print(res.status_code, res.data)
