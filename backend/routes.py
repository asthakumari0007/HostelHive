from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from backend.models import db, User, Room, Complaint, Attendance, Feedback, MessMenu, Payment, Notice, Visitor
from datetime import datetime, date, timedelta
from flask_bcrypt import generate_password_hash, check_password_hash
import uuid

api = Blueprint('api', __name__)

# Auth Routes
@api.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    if User.query.filter_by(email=data['email']).first():
        return jsonify({"msg": "Email already exists"}), 400
    
    hashed_pw = generate_password_hash(data['password']).decode('utf-8')
    new_user = User(
        name=data['name'],
        email=data['email'],
        password=hashed_pw,
        role=data.get('role', 'student')
    )
    db.session.add(new_user)
    db.session.commit()
    return jsonify({"msg": "User created successfully"}), 201

@api.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    user = User.query.filter_by(email=data['email']).first()
    
    if user and check_password_hash(user.password, data['password']):
        access_token = create_access_token(identity=str(user.id))
        return jsonify({
            "access_token": access_token,
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "role": user.role
            }
        }), 200
    return jsonify({"msg": "Invalid credentials"}), 401

# Complaint Routes
@api.route('/complaints', methods=['GET', 'POST'])
@jwt_required()
def handle_complaints():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if request.method == 'POST':
        data = request.get_json()
        new_complaint = Complaint(
            user_id=user_id,
            category=data['category'],
            description=data['description'],
            priority=data.get('priority', 'Medium')
        )
        db.session.add(new_complaint)
        db.session.commit()
        return jsonify({"msg": "Complaint submitted"}), 201
    
    if user.role in ['admin', 'warden']:
        complaints = Complaint.query.order_by(Complaint.created_at.desc()).all()
    else:
        complaints = Complaint.query.filter_by(user_id=user_id).order_by(Complaint.created_at.desc()).all()
        
    return jsonify([{
        "id": c.id,
        "category": c.category,
        "description": c.description,
        "priority": c.priority,
        "status": c.status,
        "created_at": c.created_at.isoformat(),
        "user_name": c.user.name,
        "room_number": c.user.room.room_number if c.user.room else "N/A"
    } for c in complaints]), 200

@api.route('/complaints/<int:id>', methods=['PUT'])
@jwt_required()
def update_complaint(id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if user.role not in ['admin', 'warden']:
        return jsonify({"msg": "Unauthorized"}), 403
    
    data = request.get_json()
    complaint = Complaint.query.get(id)
    if not complaint:
        return jsonify({"msg": "Not found"}), 404
    
    new_status = data.get('status')
    if new_status:
        complaint.status = new_status
        if new_status == 'Resolved':
            complaint.resolved_at = datetime.utcnow()
            
    db.session.commit()
    return jsonify({"msg": "Status updated"}), 200

@api.route('/complaints/stats', methods=['GET'])
@jwt_required()
def complaint_stats():
    today = date.today()
    labels = []
    data = []
    
    total = Complaint.query.count()
    resolved = Complaint.query.filter_by(status='Resolved').count()
    pending = Complaint.query.filter_by(status='Pending').count()
    in_progress = Complaint.query.filter_by(status='In Progress').count()

    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        labels.append(d.strftime('%d %b'))
        start = datetime(d.year, d.month, d.day)
        end = start + timedelta(days=1)
        count = Complaint.query.filter(Complaint.created_at >= start, Complaint.created_at < end).count()
        data.append(count)

    return jsonify({
        "labels": labels,
        "data": data,
        "summary": {
            "total": total,
            "resolved": resolved,
            "pending": pending,
            "in_progress": in_progress
        }
    }), 200

# Attendance Routes
@api.route('/attendance', methods=['GET', 'POST'])
@jwt_required()
def handle_attendance():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    today = date.today()
    
    if request.method == 'POST':
        if user.role not in ['admin', 'warden']:
            return jsonify({"msg": "Only admins and wardens can mark attendance"}), 403
        
        data = request.get_json()
        student_id = data.get('student_id')
        status = data.get('status')
        
        att = Attendance.query.filter_by(student_id=student_id, date=today).first()
        if att:
            att.status = status
            att.marked_by = user_id
        else:
            att = Attendance(student_id=student_id, date=today, status=status, marked_by=user_id)
            db.session.add(att)
            
        db.session.commit()
        return jsonify({"msg": "Attendance saved"}), 200

    if user.role in ['admin', 'warden']:
        students = User.query.filter_by(role='student').all()
        result = []
        for s in students:
            att = Attendance.query.filter_by(student_id=s.id, date=today).first()
            result.append({
                "student_id": s.id,
                "student_name": s.name,
                "room_number": s.room.room_number if s.room else "N/A",
                "date": str(today),
                "status": att.status if att else "Not Marked",
                "marked_by_name": att.warden.name if att else None
            })
        return jsonify(result), 200
    else:
        logs = Attendance.query.filter_by(student_id=user_id).order_by(Attendance.date.desc()).all()
        return jsonify([{
            "id": l.id,
            "date": str(l.date),
            "status": l.status,
            "marked_by_name": l.warden.name
        } for l in logs]), 200

# Room Routes
@api.route('/rooms', methods=['GET', 'POST'])
@jwt_required()
def handle_rooms():
    if request.method == 'POST':
        current_user = User.query.get(get_jwt_identity())
        if current_user.role not in ['admin', 'warden']:
            return jsonify({"msg": "Unauthorized"}), 403
            
        data = request.get_json()
        room_number = data.get('room_number')
        capacity = int(data.get('capacity', 2))
        
        if Room.query.filter_by(room_number=room_number).first():
            return jsonify({"msg": "Room already exists"}), 400
            
        room = Room(room_number=room_number, capacity=capacity)
        db.session.add(room)
        db.session.commit()
        return jsonify({"msg": "Room created successfully"}), 201

    rooms = Room.query.all()
    return jsonify([{
        "id": r.id,
        "room_number": r.room_number,
        "capacity": r.capacity,
        "occupied": r.occupied,
        "status": r.status,
        "users": [{"id": u.id, "name": u.name} for u in r.users]
    } for r in rooms]), 200

@api.route('/rooms/assign', methods=['POST'])
@jwt_required()
def assign_room():
    current_user = User.query.get(get_jwt_identity())
    if current_user.role not in ['admin', 'warden']:
        return jsonify({"msg": "Unauthorized"}), 403
        
    data = request.get_json()
    user = User.query.get(data.get('user_id'))
    room = Room.query.get(data.get('room_id'))
    
    if not user or not room:
        return jsonify({"msg": "User or Room not found"}), 404
    
    if room.occupied >= room.capacity:
        return jsonify({"msg": "Room is full"}), 400
        
    if user.room_id:
        return jsonify({"msg": "User already has a room"}), 400
        
    user.room_id = room.id
    room.occupied += 1
    if room.occupied >= room.capacity:
        room.status = 'Occupied'
        
    db.session.commit()
    return jsonify({"msg": f"{user.name} assigned to Room {room.room_number}"}), 200

@api.route('/rooms/unassign', methods=['POST'])
@jwt_required()
def unassign_room():
    current_user = User.query.get(get_jwt_identity())
    if current_user.role not in ['admin', 'warden']:
        return jsonify({"msg": "Unauthorized"}), 403
        
    data = request.get_json()
    user = User.query.get(data.get('user_id'))
    room = Room.query.get(data.get('room_id'))
    
    if not user or not room or user.room_id != room.id:
        return jsonify({"msg": "Invalid assignment"}), 400
        
    user.room_id = None
    if room.occupied > 0:
        room.occupied -= 1
    room.status = 'Available'
    
    db.session.commit()
    return jsonify({"msg": f"{user.name} removed from Room {room.room_number}"}), 200

@api.route('/users/unassigned', methods=['GET'])
@jwt_required()
def get_unassigned_users():
    current_user = User.query.get(get_jwt_identity())
    if current_user.role not in ['admin', 'warden']:
        return jsonify({"msg": "Unauthorized"}), 403
        
    users = User.query.filter_by(room_id=None, role='student').all()
    return jsonify([{
        "id": u.id,
        "name": u.name,
        "email": u.email
    } for u in users]), 200

# Feedback Routes
@api.route('/feedback', methods=['GET', 'POST'])
@jwt_required()
def handle_feedback():
    user_id = get_jwt_identity()
    if request.method == 'POST':
        data = request.get_json()
        fb = Feedback(user_id=user_id, rating=data['rating'], comment=data.get('comment'))
        db.session.add(fb)
        db.session.commit()
        return jsonify({"msg": "Feedback submitted"}), 201
    
    feedbacks = Feedback.query.all()
    return jsonify([{
        "rating": f.rating,
        "comment": f.comment,
        "user_name": f.user.name,
        "date": str(f.created_at)
    } for f in feedbacks]), 200

# Mess Routes
@api.route('/mess', methods=['GET', 'POST'])
@jwt_required()
def handle_mess():
    if request.method == 'POST':
        current_user = User.query.get(get_jwt_identity())
        if current_user.role not in ['admin', 'manager']:
            return jsonify({"msg": "Unauthorized"}), 403
            
        data = request.get_json()
        day = data.get('day_of_week')
        menu = MessMenu.query.filter_by(day_of_week=day).first()
        if not menu:
            menu = MessMenu(day_of_week=day)
            db.session.add(menu)
            
        menu.breakfast = data.get('breakfast', menu.breakfast)
        menu.lunch = data.get('lunch', menu.lunch)
        menu.snacks = data.get('snacks', menu.snacks)
        menu.dinner = data.get('dinner', menu.dinner)
        db.session.commit()
        return jsonify({"msg": f"Menu for {day} updated successfully"}), 200

    menus = MessMenu.query.all()
    day_order = {"Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5, "Saturday": 6, "Sunday": 7}
    menus_sorted = sorted(menus, key=lambda x: day_order.get(x.day_of_week, 8))
    
    return jsonify([{
        "id": m.id,
        "day_of_week": m.day_of_week,
        "breakfast": m.breakfast,
        "lunch": m.lunch,
        "snacks": m.snacks,
        "dinner": m.dinner
    } for m in menus_sorted]), 200

@api.route('/mess/today', methods=['GET'])
@jwt_required()
def get_today_mess():
    today_str = date.today().strftime('%A')
    menu = MessMenu.query.filter_by(day_of_week=today_str).first()
    if not menu:
        return jsonify(None), 200
        
    return jsonify({
        "id": menu.id,
        "day_of_week": menu.day_of_week,
        "breakfast": menu.breakfast,
        "lunch": menu.lunch,
        "snacks": menu.snacks,
        "dinner": menu.dinner
    }), 200

# Payment Routes
@api.route('/payments', methods=['GET', 'POST'])
@jwt_required()
def handle_payments():
    current_user = User.query.get(get_jwt_identity())
    
    if request.method == 'POST':
        if current_user.role != 'admin':
            return jsonify({"msg": "Unauthorized"}), 403
            
        data = request.get_json()
        target_user_id = data.get('user_id')
        if target_user_id == 'all':
            users = User.query.filter_by(role='student').all()
        else:
            users = [User.query.get(target_user_id)]
            
        due_date_str = data.get('due_date')
        due_date_val = datetime.strptime(due_date_str, '%Y-%m-%d').date() if due_date_str else None
        
        for u in users:
            if u:
                payment = Payment(
                    user_id=u.id,
                    amount=data['amount'],
                    type=data['type'],
                    due_date=due_date_val
                )
                db.session.add(payment)
        db.session.commit()
        return jsonify({"msg": "Fees generated successfully"}), 201

    if current_user.role == 'admin':
        payments = Payment.query.order_by(Payment.created_at.desc()).all()
    else:
        payments = Payment.query.filter_by(user_id=current_user.id).order_by(Payment.created_at.desc()).all()
        
    return jsonify([{
        "id": p.id,
        "user_name": p.user.name,
        "amount": p.amount,
        "paid_amount": p.paid_amount,
        "due_amount": p.amount - p.paid_amount,
        "type": p.type,
        "status": p.status,
        "due_date": str(p.due_date) if p.due_date else None,
        "transaction_id": p.transaction_id,
        "created_at": str(p.created_at)
    } for p in payments]), 200

@api.route('/payments/summary', methods=['GET'])
@jwt_required()
def payments_summary():
    current_user = User.query.get(get_jwt_identity())
    pending_payments = Payment.query.filter_by(user_id=current_user.id, status='Pending').all()
    total_due = sum(p.amount for p in pending_payments)
    
    due_dates = [p.due_date for p in pending_payments if p.due_date]
    next_due = min(due_dates).strftime('%d %b') if due_dates else None
    
    return jsonify({
        "total_due": total_due,
        "pending_count": len(pending_payments),
        "next_due": next_due
    }), 200

@api.route('/payments/<int:id>/pay', methods=['PUT'])
@jwt_required()
def pay_fee(id):
    current_user = User.query.get(get_jwt_identity())
    payment = Payment.query.get(id)
    
    if not payment:
        return jsonify({"msg": "Payment not found"}), 404
        
    if current_user.role != 'admin' and payment.user_id != current_user.id:
        return jsonify({"msg": "Unauthorized"}), 403
        
    if payment.status == 'Paid':
        return jsonify({"msg": "Payment is already complete"}), 400
        
    data = request.get_json() or {}
    pay_amount = float(data.get('amount', payment.amount - payment.paid_amount))
    
    if pay_amount <= 0 or pay_amount > (payment.amount - payment.paid_amount):
        return jsonify({"msg": "Invalid payment amount"}), 400
        
    payment.paid_amount += pay_amount
    txn_str = "TXN" + str(uuid.uuid4()).split('-')[0].upper()
    payment.transaction_id = txn_str if not payment.transaction_id else payment.transaction_id + ", " + txn_str
    
    if payment.paid_amount >= payment.amount:
        payment.status = 'Paid'
    else:
        payment.status = 'Partial'
        
    db.session.commit()
    return jsonify({"msg": f"Payment successful. TXN ID: {txn_str}"}), 200

# Notice Routes
@api.route('/notices', methods=['GET', 'POST'])
@jwt_required()
def handle_notices():
    if request.method == 'POST':
        current_user = User.query.get(get_jwt_identity())
        if current_user.role not in ['admin', 'warden']:
            return jsonify({"msg": "Unauthorized"}), 403
            
        data = request.get_json()
        notice = Notice(
            title=data['title'],
            content=data['content'],
            created_by=current_user.id
        )
        db.session.add(notice)
        db.session.commit()
        return jsonify({"msg": "Notice posted successfully"}), 201
        
    notices = Notice.query.order_by(Notice.created_at.desc()).all()
    return jsonify([{
        "id": n.id,
        "title": n.title,
        "content": n.content,
        "author_name": n.author.name,
        "created_at": str(n.created_at)
    } for n in notices]), 200

# Visitor Routes
@api.route('/visitors', methods=['GET', 'POST'])
@jwt_required()
def handle_visitors():
    current_user = User.query.get(get_jwt_identity())
    
    if request.method == 'POST':
        data = request.get_json()
        visit_date_str = data.get('visit_date')
        visit_date_val = datetime.strptime(visit_date_str, '%Y-%m-%d').date() if visit_date_str else date.today()
        
        visitor = Visitor(
            user_id=current_user.id,
            visitor_name=data['visitor_name'],
            relation=data['relation'],
            visit_date=visit_date_val
        )
        db.session.add(visitor)
        db.session.commit()
        return jsonify({"msg": "Visitor request submitted"}), 201

    if current_user.role in ['admin', 'warden']:
        visitors = Visitor.query.order_by(Visitor.visit_date.desc()).all()
    else:
        visitors = Visitor.query.filter_by(user_id=current_user.id).order_by(Visitor.visit_date.desc()).all()
        
    return jsonify([{
        "id": v.id,
        "student_name": v.user.name,
        "visitor_name": v.visitor_name,
        "relation": v.relation,
        "status": v.status,
        "visit_date": str(v.visit_date),
        "check_in_time": str(v.check_in_time) if v.check_in_time else None,
        "check_out_time": str(v.check_out_time) if v.check_out_time else None
    } for v in visitors]), 200

@api.route('/visitors/<int:id>', methods=['PUT'])
@jwt_required()
def update_visitor(id):
    current_user = User.query.get(get_jwt_identity())
    if current_user.role not in ['admin', 'warden']:
        return jsonify({"msg": "Unauthorized"}), 403
        
    data = request.get_json()
    visitor = Visitor.query.get(id)
    if not visitor:
        return jsonify({"msg": "Visitor not found"}), 404
        
    action = data.get('action')
    if action in ['Approve', 'Reject']:
        visitor.status = 'Approved' if action == 'Approve' else 'Rejected'
    elif action == 'CheckIn':
        visitor.check_in_time = datetime.utcnow()
    elif action == 'CheckOut':
        visitor.check_out_time = datetime.utcnow()
        
    db.session.commit()
    return jsonify({"msg": "Visitor updated successfully"}), 200

# Reports Route
@api.route('/reports', methods=['GET'])
@jwt_required()
def handle_reports():
    current_user = User.query.get(get_jwt_identity())
    if current_user.role not in ['admin', 'warden']:
        return jsonify({"msg": "Unauthorized"}), 403
        
    total_students = User.query.filter_by(role='student').count()
    
    rooms = Room.query.all()
    total_capacity = sum(r.capacity for r in rooms)
    total_occupied = sum(r.occupied for r in rooms)
    
    total_complaints = Complaint.query.count()
    pending_complaints = Complaint.query.filter(Complaint.status != 'Resolved', Complaint.status != 'Closed').count()
    
    payments = Payment.query.all()
    total_expected_fees = sum(p.amount for p in payments)
    total_collected_fees = sum(p.paid_amount for p in payments)
    
    return jsonify({
        "total_students": total_students,
        "rooms_capacity": total_capacity,
        "rooms_occupied": total_occupied,
        "total_complaints": total_complaints,
        "pending_complaints": pending_complaints,
        "total_expected_fees": total_expected_fees,
        "total_collected_fees": total_collected_fees
    }), 200

# Profile Route
@api.route('/profile', methods=['GET', 'PUT'])
@jwt_required()
def profile():
    current_user = User.query.get(get_jwt_identity())
    
    if request.method == 'GET':
        return jsonify({
            "id": current_user.id,
            "name": current_user.name,
            "email": current_user.email,
            "role": current_user.role,
            "phone": current_user.phone
        }), 200
        
    if request.method == 'PUT':
        data = request.get_json()
        if 'phone' in data:
            current_user.phone = data['phone']
        if 'password' in data and data['password'].strip():
            current_user.password = generate_password_hash(data['password']).decode('utf-8')
        db.session.commit()
        return jsonify({"msg": "Profile updated successfully"}), 200

@api.route('/search', methods=['GET'])
@jwt_required()
def search():
    current_user = User.query.get(get_jwt_identity())
    q = request.args.get('q', '').lower()
    
    if len(q) < 2:
        return jsonify([])
        
    results = []
    
    # Search Rooms
    q_room = q.replace('room', '').strip()
    if q_room:
        rooms = Room.query.filter(Room.room_number.ilike(f'%{q_room}%')).all()
    elif 'room' in q:
        rooms = Room.query.all()
    else:
        rooms = []
    for r in rooms:
        results.append({
            "category": "Rooms",
            "title": f"Room {r.room_number}",
            "desc": f"{r.occupied}/{r.capacity} Occupied",
            "link": "rooms"
        })
        
    # Search Complaints
    if current_user.role == 'admin':
        complaints = Complaint.query.filter(Complaint.category.ilike(f'%{q}%') | Complaint.description.ilike(f'%{q}%')).all()
    else:
        complaints = Complaint.query.filter_by(user_id=current_user.id).filter(Complaint.category.ilike(f'%{q}%') | Complaint.description.ilike(f'%{q}%')).all()
        
    for c in complaints:
        results.append({
            "category": "Complaints",
            "title": f"Complaint: {c.category}",
            "desc": c.status,
            "link": "complaints"
        })
        
    # Search Notices
    notices = Notice.query.filter(Notice.title.ilike(f'%{q}%') | Notice.content.ilike(f'%{q}%')).all()
    for n in notices:
        results.append({
            "category": "Notices",
            "title": n.title,
            "desc": "Notice Board",
            "link": "notices"
        })
        
    # Search Mess Menus
    menus = MessMenu.query.filter(
        MessMenu.day_of_week.ilike(f'%{q}%') | 
        MessMenu.breakfast.ilike(f'%{q}%') | 
        MessMenu.lunch.ilike(f'%{q}%') | 
        MessMenu.dinner.ilike(f'%{q}%')
    ).all()
    for m in menus:
        results.append({
            "category": "Mess Menu",
            "title": f"{m.day_of_week}",
            "desc": "Weekly Mess Menu",
            "link": "mess"
        })
        
    # Search Users (Admin only)
    if current_user.role == 'admin':
        users = User.query.filter(User.name.ilike(f'%{q}%') | User.email.ilike(f'%{q}%')).all()
        for u in users:
            results.append({
                "category": "Users",
                "title": u.name,
                "desc": u.role.capitalize(),
                "link": "reports"
            })
            
    return jsonify(results), 200
