const API_URL = 'http://localhost:5000/api';

// State Management
let state = {
    token: localStorage.getItem('token'),
    user: JSON.parse(localStorage.getItem('user')),
    currentView: 'dashboard'
};

// UI Controller
const ui = {
    toggleAuth: (showLogin) => {
        document.getElementById('login-form').classList.toggle('hidden', !showLogin);
        document.getElementById('register-form').classList.toggle('hidden', showLogin);
    },

    showView: async (view) => {
        state.currentView = view;
        const mainArea = document.getElementById('content-area');
        mainArea.innerHTML = '<div class="loader">Loading...</div>';
        
        // Update Nav Active State
        document.querySelectorAll('.nav-links li').forEach(li => {
            li.classList.toggle('active', li.textContent.toLowerCase().includes(view));
        });
        
        // Clear global search
        const searchInput = document.getElementById('globalSearch');
        if (searchInput) searchInput.value = '';

        switch(view) {
            case 'dashboard': await ui.renderDashboard(); break;
            case 'complaints': await ui.renderComplaints(); break;
            case 'rooms': await ui.renderRooms(); break;
            case 'mess': await ui.renderMess(); break;
            case 'payments': await ui.renderPayments(); break;
            case 'notices': await ui.renderNotices(); break;
            case 'visitors': await ui.renderVisitors(); break;
            case 'attendance': await ui.renderAttendance(); break;
            case 'feedback': await ui.renderFeedback(); break;
            case 'reports': await ui.renderReports(); break;
            case 'settings': await ui.renderSettings(); break;
        }
    },

    notify: (msg, type = 'success') => {
        const area = document.getElementById('notification-area');
        const div = document.createElement('div');
        div.className = `notification ${type}`;
        div.textContent = msg;
        area.appendChild(div);
        setTimeout(() => div.remove(), 3000);
    },

    loadNotifications: async () => {
        try {
            const notices = await api.get('/notices');
            const list = document.getElementById('notificationList');
            const badge = document.getElementById('notificationBadge');
            
            if (!list || !badge) return;
            
            if (notices.length === 0) {
                badge.style.display = 'none';
                list.innerHTML = '<div style="padding: 10px 0; font-size: 0.9rem; text-align: center; color: var(--text-dim);">No new notifications</div>';
                return;
            }
            
            badge.style.display = 'block';
            badge.textContent = notices.length > 9 ? '9+' : notices.length;
            
            list.innerHTML = notices.slice(0, 5).map((n, index) => `
                <div style="padding: 10px 0; ${index < Math.min(notices.length, 5) - 1 ? 'border-bottom: 1px solid rgba(255,255,255,0.05);' : ''} font-size: 0.9rem;">
                    <strong style="color: var(--primary);">${n.title}</strong><br>
                    <span style="color: var(--text-dim); font-size: 0.8rem;">${n.content.length > 50 ? n.content.substring(0, 50) + '...' : n.content}</span>
                </div>
            `).join('');
            
        } catch (e) {
            console.error("Failed to load notifications", e);
        }
    },

    renderSettings: async () => {
        try {
            const profile = await api.get('/profile');
            const mainArea = document.getElementById('content-area');
            mainArea.innerHTML = `
                <div class="view-header">
                    <h2>Profile Settings</h2>
                </div>
                <div class="glass-card" style="max-width: 600px; margin: 0 auto; padding: 2rem;">
                    <form id="settingsForm" onsubmit="event.preventDefault(); window.updateSettings()">
                        <div class="form-group">
                            <label>Name</label>
                            <input type="text" value="${profile.name}" disabled style="background: rgba(255,255,255,0.05); color: var(--text-dim); cursor: not-allowed;">
                        </div>
                        <div class="form-group">
                            <label>Email</label>
                            <input type="email" value="${profile.email}" disabled style="background: rgba(255,255,255,0.05); color: var(--text-dim); cursor: not-allowed;">
                        </div>
                        <div class="form-group">
                            <label>Role</label>
                            <input type="text" value="${profile.role.toUpperCase()}" disabled style="background: rgba(255,255,255,0.05); color: var(--text-dim); cursor: not-allowed;">
                        </div>
                        <div class="form-group">
                            <label>Phone Number</label>
                            <input type="text" id="settingPhone" value="${profile.phone || ''}" placeholder="Enter phone number">
                        </div>
                        <div class="form-group">
                            <label>New Password</label>
                            <input type="password" id="settingPassword" placeholder="Leave blank to keep current password">
                        </div>
                        <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 20px;">
                            <i class="fas fa-save"></i> Save Changes
                        </button>
                    </form>
                </div>
            `;
            
            window.updateSettings = async () => {
                const phone = document.getElementById('settingPhone').value;
                const password = document.getElementById('settingPassword').value;
                
                try {
                    await api.put('/profile', { phone, password });
                    ui.notify("Profile updated successfully!");
                    document.getElementById('settingPassword').value = '';
                } catch (e) {
                    ui.notify("Failed to update profile", "error");
                }
            };
            
        } catch (e) {
            ui.notify("Error loading settings", "error");
        }
    },

    renderReports: async () => {
        try {
            const reports = await api.get('/reports');
            const mainArea = document.getElementById('content-area');
            mainArea.innerHTML = `
                <div class="view-header">
                    <h2>Hostel Reports Dashboard</h2>
                </div>
                <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));">
                    <!-- Total Students -->
                    <div class="glass-card stat-card" style="padding: 2rem;">
                        <div class="stat-icon" style="background: rgba(17, 153, 142, 0.2); color: var(--primary);">
                            <i class="fas fa-users"></i>
                        </div>
                        <div style="display: flex; flex-direction: column; width: 100%;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <h3 style="font-size: 2.2rem; margin: 0;">${reports.total_students}</h3>
                                <div style="line-height: 1.2;">
                                    <span style="display: block; font-size: 0.9rem;">Total Registered</span>
                                    <span style="display: block; font-size: 0.8rem; color: var(--text-dim)">Students</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Occupancy -->
                    <div class="glass-card stat-card" style="padding: 2rem;">
                        <div class="stat-icon" style="background: rgba(255, 107, 107, 0.2); color: var(--danger);">
                            <i class="fas fa-bed"></i>
                        </div>
                        <div style="display: flex; flex-direction: column; width: 100%;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <h3 style="font-size: 2.2rem; margin: 0;">${reports.rooms_occupied}</h3>
                                <div style="line-height: 1.2;">
                                    <span style="display: block; font-size: 0.9rem;">Occupied Beds</span>
                                    <span style="display: block; font-size: 0.8rem; color: var(--text-dim)">Out of ${reports.rooms_capacity}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Complaints -->
                    <div class="glass-card stat-card" style="padding: 2rem;">
                        <div class="stat-icon" style="background: rgba(249, 212, 35, 0.2); color: var(--warning);">
                            <i class="fas fa-exclamation-triangle"></i>
                        </div>
                        <div style="display: flex; flex-direction: column; width: 100%;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <h3 style="font-size: 2.2rem; margin: 0;">${reports.pending_complaints}</h3>
                                <div style="line-height: 1.2;">
                                    <span style="display: block; font-size: 0.9rem;">Pending</span>
                                    <span style="display: block; font-size: 0.8rem; color: var(--text-dim)">Complaints (Total: ${reports.total_complaints})</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Fees -->
                    <div class="glass-card stat-card" style="padding: 2rem;">
                        <div class="stat-icon" style="background: rgba(157, 80, 187, 0.2); color: var(--primary);">
                            <i class="fas fa-rupee-sign"></i>
                        </div>
                        <div style="display: flex; flex-direction: column; width: 100%;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <h3 style="font-size: 1.5rem; margin: 0;">₹${reports.total_collected_fees}</h3>
                                <div style="line-height: 1.2;">
                                    <span style="display: block; font-size: 0.9rem;">Collected</span>
                                    <span style="display: block; font-size: 0.8rem; color: var(--text-dim)">Due: ₹${reports.total_expected_fees - reports.total_collected_fees}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } catch (e) {
            ui.notify("Error loading reports", "error");
        }
    },

    renderDashboard: async () => {
        const data = {
            complaints: await api.get('/complaints'),
            rooms: await api.get('/rooms'),
            feedback: await api.get('/feedback'),
            complaintsStats: await api.get('/complaints/stats'),
            messToday: await api.get('/mess/today'),
            paymentSummary: await api.get('/payments/summary'),
            payments: await api.get('/payments'),
            notices: await api.get('/notices'),
            visitors: await api.get('/visitors')
        };

        const mainArea = document.getElementById('content-area');
        
        // Render Dashboard HTML Structure
        mainArea.innerHTML = `
            <div class="view-header" style="flex-direction: column; align-items: flex-start; margin-bottom: 2rem;">
                <h2>Welcome back, ${state.user.name} 👋</h2>
                <p style="color: var(--text-dim); margin-top: 5px;">Here's what's happening in your hostel today.</p>
            </div>
            
            <!-- Top Statistics Cards -->
            <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin-bottom: 2rem;">
                <div class="stat-card">
                    <div class="stat-icon" style="background: rgba(255, 65, 108, 0.2); color: var(--danger);">
                        <i class="fas fa-exclamation-triangle"></i>
                    </div>
                    <div style="display: flex; flex-direction: column; width: 100%;">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <h3 style="font-size: 2.2rem; margin: 0;">${data.complaintsStats.summary.total}</h3>
                            <div style="line-height: 1.2;">
                                <span style="display: block; font-size: 0.8rem; color: var(--text-dim)">Total</span>
                                <span style="display: block; font-size: 0.9rem;">Complaints</span>
                            </div>
                        </div>
                        <small class="role-text" style="color: var(--danger); margin-top: 10px; font-weight: 800;">${data.complaintsStats.summary.pending} PENDING</small>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background: rgba(0, 242, 254, 0.2); color: var(--success);">
                        <i class="fas fa-bed"></i>
                    </div>
                    <div style="display: flex; flex-direction: column; width: 100%;">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <h3 style="font-size: 2.2rem; margin: 0;">54</h3>
                            <div style="line-height: 1.2;">
                                <span style="display: block; font-size: 0.8rem; color: var(--text-dim)">Available</span>
                                <span style="display: block; font-size: 0.9rem;">Rooms</span>
                            </div>
                        </div>
                        <small class="role-text" style="color: var(--text-dim); margin-top: 10px; font-weight: 800;">OUT OF 120</small>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background: rgba(249, 212, 35, 0.2); color: var(--warning);">
                        <i class="fas fa-star"></i>
                    </div>
                    <div style="display: flex; flex-direction: column; width: 100%;">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <h3 style="font-size: 2.2rem; margin: 0;">4.2</h3>
                            <div style="line-height: 1.2;">
                                <span style="display: block; font-size: 0.8rem; color: var(--text-dim)">Avg Mess</span>
                                <span style="display: block; font-size: 0.9rem;">Rating</span>
                            </div>
                        </div>
                        <div style="color: var(--warning); font-size: 0.8rem; margin-top: 10px;">
                            <i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star-half-alt"></i>
                        </div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background: rgba(157, 80, 187, 0.2); color: var(--primary);">
                        <i class="fas fa-rupee-sign"></i>
                    </div>
                    <div style="display: flex; flex-direction: column; width: 100%;">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <h3 style="font-size: 2.2rem; margin: 0;">₹${data.paymentSummary.total_due}</h3>
                            <div style="line-height: 1.2;">
                                <span style="display: block; font-size: 0.8rem; color: var(--text-dim)">Total</span>
                                <span style="display: block; font-size: 0.9rem;">Due</span>
                            </div>
                        </div>
                        <small class="role-text" style="color: var(--danger); margin-top: 10px; font-weight: 800;">${data.paymentSummary.next_due ? 'DUE ON ' + data.paymentSummary.next_due : 'NO DUES'}</small>
                    </div>
                </div>
            </div>

            <!-- Charts Section -->
            <div class="grid" style="grid-template-columns: 2fr 1fr; gap: 2rem; margin-bottom: 2rem;">
                <div class="chart-container">
                    <h3>Complaint Overview</h3>
                    <div style="height: 200px; position: relative;">
                        <canvas id="complaintLineChart"></canvas>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-top: 20px; border-top: 1px solid var(--glass-border); padding-top: 15px;">
                        <div style="text-align: center;"><strong>${data.complaintsStats.summary.total}</strong><p style="margin: 0; font-size: 0.8rem; color: var(--text-dim)">Total</p></div>
                        <div style="text-align: center; color: var(--primary)"><strong>${data.complaintsStats.summary.resolved}</strong><p style="margin: 0; font-size: 0.8rem;">Resolved</p></div>
                        <div style="text-align: center; color: var(--warning)"><strong>${data.complaintsStats.summary.pending}</strong><p style="margin: 0; font-size: 0.8rem;">Pending</p></div>
                        <div style="text-align: center; color: var(--success)"><strong>${data.complaintsStats.summary.in_progress}</strong><p style="margin: 0; font-size: 0.8rem;">In Progress</p></div>
                    </div>
                </div>
                <div class="chart-container">
                    <h3>Room Occupancy</h3>
                    <div style="height: 200px; position: relative;">
                        <canvas id="roomDonutChart"></canvas>
                    </div>
                </div>
            </div>

            <!-- Dashboard Content Grid -->
            <div class="grid" style="grid-template-columns: 1fr 1fr; gap: 2rem; margin-bottom: 2rem;">
                
                <!-- Recent Complaints -->
                <div class="glass-card" style="padding: 1.5rem;">
                    <h3>Recent Complaints</h3>
                    <div style="margin-top: 1.5rem;">
                        ${data.complaints.length > 0 ? data.complaints.slice(0, 4).map(c => `
                            <div class="mess-item" style="justify-content: space-between;">
                                <div>
                                    <strong>${c.category} - Room ${c.room_number}</strong>
                                    <p style="margin: 5px 0 0 0; font-size: 0.85rem; color: var(--text-dim)">${new Date(c.created_at).toLocaleDateString()}</p>
                                </div>
                                <span class="status-badge status-${c.status.toLowerCase().replace(' ', '-')}">${c.status}</span>
                            </div>
                        `).join('') : '<p style="color: var(--text-dim)">No recent complaints</p>'}
                    </div>
                </div>

                <!-- Mess Menu -->
                <div class="glass-card" style="padding: 1.5rem;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <h3>Today's Mess Menu</h3>
                        <button class="primary-btn" style="width: auto; padding: 5px 15px; font-size: 0.8rem;" onclick="ui.showView('feedback')">Rate Mess</button>
                    </div>
                    <div style="margin-top: 1.5rem;">
                        ${data.messToday ? `
                            <div class="mess-item">
                                <i class="fas fa-bread-slice"></i>
                                <div><strong>Breakfast</strong><p style="margin:0; font-size: 0.9rem;">${data.messToday.breakfast}</p></div>
                            </div>
                            <div class="mess-item">
                                <i class="fas fa-concierge-bell" style="color: var(--success)"></i>
                                <div><strong>Lunch</strong><p style="margin:0; font-size: 0.9rem;">${data.messToday.lunch}</p></div>
                            </div>
                            <div class="mess-item">
                                <i class="fas fa-mug-hot" style="color: var(--primary)"></i>
                                <div><strong>Snacks</strong><p style="margin:0; font-size: 0.9rem;">${data.messToday.snacks}</p></div>
                            </div>
                            <div class="mess-item">
                                <i class="fas fa-utensils" style="color: var(--danger)"></i>
                                <div><strong>Dinner</strong><p style="margin:0; font-size: 0.9rem;">${data.messToday.dinner}</p></div>
                            </div>
                        ` : '<p style="color: var(--text-dim)">No menu updated for today</p>'}
                    </div>
                </div>
                
                <!-- Notices & Events -->
                <div class="glass-card" style="padding: 1.5rem;">
                    <h3>Recent Notices</h3>
                    <div style="margin-top: 1.5rem;">
                        ${data.notices && data.notices.length > 0 ? data.notices.slice(0, 3).map(n => `
                            <div class="mess-item" style="display: block;">
                                <strong>${n.title}</strong>
                                <p style="margin: 5px 0; font-size: 0.9rem;">${n.content.length > 50 ? n.content.substring(0, 50) + '...' : n.content}</p>
                                <small style="color: var(--text-dim);"><i class="far fa-clock"></i> ${new Date(n.created_at).toLocaleDateString()}</small>
                            </div>
                        `).join('') : '<p style="color: var(--text-dim)">No recent notices</p>'}
                    </div>
                </div>

                <div class="glass-card" style="padding: 1.5rem;">
                    <h3>Recent Payments</h3>
                    <div style="margin-top: 1.5rem;">
                        ${data.payments && data.payments.length > 0 ? data.payments.slice(0, 3).map(p => `
                            <div class="mess-item" style="justify-content: space-between;">
                                <div>
                                    <strong>₹${p.amount} ${p.type === 'Partial' ? '(Partial)' : ''}</strong>
                                    <p style="margin: 5px 0 0 0; font-size: 0.85rem; color: var(--text-dim)">For ${p.month_year}</p>
                                </div>
                                <span class="status-badge status-${p.status.toLowerCase()}">${p.status}</span>
                            </div>
                        `).join('') : '<p style="color: var(--text-dim)">No recent payments</p>'}
                    </div>
                </div>
            </div>

            <!-- Quick Actions -->
            <h3 style="margin-bottom: 1.5rem;">Quick Actions</h3>
            <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));">
                <div class="quick-action-btn" onclick="ui.showView('complaints')">
                    <i class="fas fa-exclamation-circle"></i>
                    <span>Raise Complaint</span>
                </div>
                <div class="quick-action-btn" onclick="ui.showView('visitors')">
                    <i class="fas fa-user-plus"></i>
                    <span>Book Visitor</span>
                </div>
                <div class="quick-action-btn" onclick="ui.showView('feedback')">
                    <i class="fas fa-star-half-alt"></i>
                    <span>Mess Feedback</span>
                </div>
                <div class="quick-action-btn" onclick="ui.showView('payments')">
                    <i class="fas fa-wallet"></i>
                    <span>Pay Mess Dues</span>
                </div>
            </div>
        `;

        // Render Charts after DOM injection
        ui.renderCharts(data.complaintsStats, data.rooms);
    },
    
    renderCharts: (stats, rooms) => {
        // Line Chart for Complaints
        const ctxLine = document.getElementById('complaintLineChart');
        if (ctxLine) {
            const ctx = ctxLine.getContext('2d');
            const gradient = ctx.createLinearGradient(0, 0, 0, 250);
            gradient.addColorStop(0, 'rgba(157, 80, 187, 0.5)');
            gradient.addColorStop(1, 'rgba(157, 80, 187, 0.0)');
            
            new Chart(ctx, {
                type: 'line',
                data: {
                    labels: stats ? stats.labels : [],
                    datasets: [{
                        label: 'Complaints',
                        data: stats ? stats.data : [],
                        borderColor: '#9d50bb',
                        backgroundColor: gradient,
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: '#fff',
                        pointBorderColor: '#9d50bb',
                        pointBorderWidth: 2,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        y: { beginAtZero: true, grid: { color: 'rgba(255, 255, 255, 0.1)' }, ticks: { color: '#b3b3b3' } },
                        x: { grid: { display: false }, ticks: { color: '#b3b3b3' } }
                    }
                }
            });
        }

        // Donut Chart for Room Occupancy
        const ctxDonut = document.getElementById('roomDonutChart');
        if (ctxDonut) {
            let totalCapacity = 0;
            let totalOccupied = 0;
            
            if (rooms && rooms.length > 0) {
                totalCapacity = rooms.reduce((sum, r) => sum + r.capacity, 0);
                totalOccupied = rooms.reduce((sum, r) => sum + r.occupancy, 0);
            }
            
            const totalAvailable = Math.max(0, totalCapacity - totalOccupied);
            
            new Chart(ctxDonut.getContext('2d'), {
                type: 'doughnut',
                data: {
                    labels: ['Occupied', 'Available'],
                    datasets: [{
                        data: totalCapacity > 0 ? [totalOccupied, totalAvailable] : [0, 1],
                        backgroundColor: ['#9d50bb', '#00f2fe'],
                        borderWidth: 0,
                        hoverOffset: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '75%',
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: '#b3b3b3', padding: 20 }
                        }
                    }
                }
            });
        }
    },

    renderComplaints: async () => {
        const complaints = await api.get('/complaints');
        const mainArea = document.getElementById('content-area');
        
        mainArea.innerHTML = `
            <div class="view-header">
                <h2>Complaints</h2>
                ${state.user.role === 'student' ? '<button onclick="ui.showComplaintModal()" class="primary-btn" style="width: auto; padding: 10px 20px;">+ New Complaint</button>' : ''}
            </div>
            <div class="grid">
                ${complaints.map(c => `
                    <div class="glass-card" style="padding: 1.5rem;">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                            <h4 style="color: var(--success)">${c.category}</h4>
                            <span class="priority-${c.priority.toLowerCase()}">${c.priority}</span>
                        </div>
                        <p style="text-align: left; margin: 10px 0;">${c.description}</p>
                        <div style="margin-top: 1rem; display: flex; justify-content: space-between; align-items: center;">
                            <small>${c.user_name} (Room ${c.room_number}) | ${new Date(c.created_at).toLocaleDateString()}</small>
                            ${['admin', 'warden'].includes(state.user.role) ? 
                                `<select onchange="api.updateComplaintStatus(${c.id}, this.value)" style="background: rgba(255,255,255,0.1); color: white; border: none; padding: 5px 10px; border-radius: 8px;">
                                    <option value="Pending" ${c.status === 'Pending' ? 'selected' : ''} style="color: black;">Pending</option>
                                    <option value="In Progress" ${c.status === 'In Progress' ? 'selected' : ''} style="color: black;">In Progress</option>
                                    <option value="Resolved" ${c.status === 'Resolved' ? 'selected' : ''} style="color: black;">Resolved</option>
                                    <option value="Closed" ${c.status === 'Closed' ? 'selected' : ''} style="color: black;">Closed</option>
                                </select>` 
                                : `<span class="status-badge status-${c.status.toLowerCase().replace(' ', '-')}">${c.status}</span>`}
                        </div>
                    </div>
                `).join('')}
            </div>

            <!-- Complaint Modal (Hidden by default) -->
            <div id="complaint-modal" class="hidden" style="position: fixed; inset: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000;">
                <div class="glass-card" style="width: 400px;">
                    <h3>New Complaint</h3>
                    <select id="comp-category">
                        <option>Water Issue</option>
                        <option>Electricity</option>
                        <option>Cleanliness</option>
                        <option>Other</option>
                    </select>
                    <textarea id="comp-desc" placeholder="Describe your problem..." style="width: 100%; height: 100px; background: rgba(255,255,255,0.05); border: 1px solid var(--glass-border); border-radius: 12px; color: white; padding: 10px; margin-bottom: 1rem;"></textarea>
                    <select id="comp-priority">
                        <option value="Low">Low Priority</option>
                        <option value="Medium" selected>Medium Priority</option>
                        <option value="High">High Priority</option>
                    </select>
                    <div style="display: flex; gap: 1rem;">
                        <button onclick="api.submitComplaint()" class="primary-btn">Submit</button>
                        <button onclick="document.getElementById('complaint-modal').classList.add('hidden')" class="logout-btn" style="flex: 1">Cancel</button>
                    </div>
                </div>
            </div>
        `;
    },

    showComplaintModal: () => {
        document.getElementById('complaint-modal').classList.remove('hidden');
    },

    renderRooms: async () => {
        const rooms = await api.get('/rooms');
        const mainArea = document.getElementById('content-area');
        mainArea.innerHTML = `
            <div class="view-header">
                <h2>Room Availability</h2>
                ${['admin', 'warden'].includes(state.user.role) ? '<button onclick="ui.showAddRoomModal()" class="primary-btn" style="width: auto; padding: 10px 20px;">+ Add Room</button>' : ''}
            </div>
            ${rooms.length === 0 ? '<p style="color: var(--text-dim); text-align: center; margin-top: 2rem;">No rooms added yet.</p>' : `
            <div class="grid">
                ${rooms.map(r => `
                    <div class="glass-card" style="text-align: center; position: relative;">
                        ${['admin', 'warden'].includes(state.user.role) ? 
                            `<button onclick="ui.showRoomModal(${r.id})" class="primary-btn" style="position: absolute; top: 10px; right: 10px; width: auto; padding: 5px 10px; font-size: 0.8rem; background: rgba(255,255,255,0.1);">Manage</button>` : ''}
                        <i class="fas fa-bed" style="font-size: 2rem; color: ${r.status === 'Available' ? 'var(--success)' : 'var(--text-dim)'}"></i>
                        <h2 style="margin: 10px 0;">Room ${r.room_number}</h2>
                        <p>${r.occupied} / ${r.capacity} Occupied</p>
                        <div class="status-badge" style="background: rgba(255,255,255,0.1); display: inline-block; margin-top: 5px;">${r.status}</div>
                        ${['admin', 'warden'].includes(state.user.role) || (r.users && r.users.some(u => u.id === state.user.id)) ? `
                            <div style="margin-top: 15px; text-align: left; background: rgba(0,0,0,0.2); padding: 10px; border-radius: 8px;">
                                <strong style="font-size: 0.85rem; color: var(--text-dim);">Occupants:</strong>
                                ${r.users && r.users.length > 0 ? r.users.map(u => `<div style="font-size: 0.9rem; margin-top: 5px;"><i class="fas fa-user-graduate" style="color: var(--primary); margin-right: 5px;"></i>${u.name}</div>`).join('') : '<div style="font-size: 0.9rem; margin-top: 5px; color: var(--text-dim);">Empty</div>'}
                            </div>
                        ` : ''}
                    </div>
                `).join('')}
            </div>
            `}

            <!-- Add Room Modal -->
            <div id="add-room-modal" class="hidden" style="position: fixed; inset: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000;">
                <div class="glass-card" style="width: 400px;">
                    <h3>Add New Room</h3>
                    <input type="text" id="new-room-num" placeholder="Room Number (e.g. 101)" style="width: 100%; margin-bottom: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                    <input type="number" id="new-room-cap" placeholder="Capacity (e.g. 2)" value="2" style="width: 100%; margin-bottom: 15px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                    <div style="display: flex; gap: 1rem;">
                        <button onclick="api.addRoom()" class="primary-btn">Add Room</button>
                        <button onclick="document.getElementById('add-room-modal').classList.add('hidden')" class="logout-btn" style="flex: 1">Cancel</button>
                    </div>
                </div>
            </div>

            <!-- Room Management Modal -->
            <div id="room-modal" class="hidden" style="position: fixed; inset: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000;">
                <div class="glass-card" style="width: 400px;" id="room-modal-content">
                    <!-- Populated dynamically -->
                </div>
            </div>
        `;
    },

    showAddRoomModal: () => {
        document.getElementById('add-room-modal').classList.remove('hidden');
    },

    showRoomModal: async (roomId) => {
        const rooms = await api.get('/rooms');
        const room = rooms.find(r => r.id === roomId);
        const unassigned = await api.getUnassignedUsers();
        
        const modal = document.getElementById('room-modal');
        const content = document.getElementById('room-modal-content');
        
        content.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                <h3 style="margin: 0;">Manage Room ${room.room_number}</h3>
                <span class="status-badge status-${room.status.toLowerCase().replace(' ', '-')}">${room.occupied} / ${room.capacity}</span>
            </div>
            
            <div style="margin-bottom: 1.5rem;">
                <h4 style="color: var(--text-dim); margin-bottom: 10px;">Current Occupants</h4>
                ${room.users && room.users.length > 0 ? room.users.map(u => `
                    <div style="display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.05); padding: 10px; border-radius: 8px; margin-bottom: 5px;">
                        <span><i class="fas fa-user" style="color: var(--primary); margin-right: 10px;"></i>${u.name}</span>
                        <button onclick="api.unassignRoom(${room.id}, ${u.id})" style="background: none; border: none; color: var(--danger); cursor: pointer;"><i class="fas fa-user-minus"></i> Remove</button>
                    </div>
                `).join('') : '<p style="color: var(--text-dim); text-align: center; font-style: italic;">Room is empty</p>'}
            </div>
            
            ${room.occupied < room.capacity ? `
                <div style="margin-bottom: 1.5rem; background: rgba(0,242,254,0.1); padding: 15px; border-radius: 8px; border: 1px solid rgba(0,242,254,0.2);">
                    <h4 style="color: var(--success); margin-bottom: 10px;">Assign Student</h4>
                    <select id="assign-user-id" style="width: 100%; margin-bottom: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                        <option value="">Select a student...</option>
                        ${unassigned.map(u => `<option value="${u.id}">${u.name} (${u.email})</option>`).join('')}
                    </select>
                    <button onclick="api.assignRoom(${room.id})" class="primary-btn" style="width: 100%;">Assign to Room</button>
                </div>
            ` : '<div style="text-align: center; color: var(--danger); margin-bottom: 1.5rem;">Room is at full capacity.</div>'}
            
            <button onclick="document.getElementById('room-modal').classList.add('hidden'); ui.renderRooms();" class="logout-btn" style="width: 100%;">Close</button>
        `;
        
        modal.classList.remove('hidden');
    },

    renderMess: async () => {
        const menus = await api.get('/mess');
        const mainArea = document.getElementById('content-area');
        
        mainArea.innerHTML = `
            <div class="view-header">
                <h2>Weekly Mess Menu</h2>
                ${['admin'].includes(state.user.role) ? '<button onclick="ui.showMessAddModal()" class="primary-btn" style="width: auto; padding: 10px 20px;">+ Add Menu Day</button>' : ''}
            </div>
            ${menus.length === 0 ? '<p style="color: var(--text-dim); text-align: center; margin-top: 2rem;">No mess menu added yet.</p>' : `
            <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));">
                ${menus.map(m => `
                    <div class="glass-card" style="padding: 1.5rem; position: relative;">
                        ${['admin'].includes(state.user.role) ? 
                            `<button onclick="ui.showMessEditModal('${m.day_of_week}', '${m.breakfast}', '${m.lunch}', '${m.snacks}', '${m.dinner}')" class="primary-btn" style="position: absolute; top: 10px; right: 10px; width: auto; padding: 5px 10px; font-size: 0.8rem; background: rgba(255,255,255,0.1);">Edit</button>` : ''}
                        <h3 style="color: var(--primary); margin-bottom: 1rem; border-bottom: 1px solid var(--glass-border); padding-bottom: 10px;">${m.day_of_week}</h3>
                        <div style="display: grid; grid-template-columns: auto 1fr; gap: 10px 15px; font-size: 0.9rem;">
                            <strong style="color: var(--text-dim);">Breakfast:</strong> <span>${m.breakfast}</span>
                            <strong style="color: var(--text-dim);">Lunch:</strong> <span>${m.lunch}</span>
                            <strong style="color: var(--text-dim);">Snacks:</strong> <span>${m.snacks}</span>
                            <strong style="color: var(--text-dim);">Dinner:</strong> <span>${m.dinner}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
            `}

            <!-- Edit Mess Modal -->
            <div id="mess-modal" class="hidden" style="position: fixed; inset: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000;">
                <div class="glass-card" style="width: 400px;">
                    <h3 id="mess-modal-title">Edit Menu</h3>
                    <select id="mess-day" style="width: 100%; margin-bottom: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                        <option value="Monday">Monday</option>
                        <option value="Tuesday">Tuesday</option>
                        <option value="Wednesday">Wednesday</option>
                        <option value="Thursday">Thursday</option>
                        <option value="Friday">Friday</option>
                        <option value="Saturday">Saturday</option>
                        <option value="Sunday">Sunday</option>
                    </select>
                    <input type="text" id="mess-b" placeholder="Breakfast" style="width: 100%; margin-bottom: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                    <input type="text" id="mess-l" placeholder="Lunch" style="width: 100%; margin-bottom: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                    <input type="text" id="mess-s" placeholder="Snacks" style="width: 100%; margin-bottom: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                    <input type="text" id="mess-d" placeholder="Dinner" style="width: 100%; margin-bottom: 15px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                    <div style="display: flex; gap: 1rem;">
                        <button onclick="api.updateMessMenu()" class="primary-btn">Save</button>
                        <button onclick="document.getElementById('mess-modal').classList.add('hidden')" class="logout-btn" style="flex: 1">Cancel</button>
                    </div>
                </div>
            </div>
        `;
    },
    
    showMessAddModal: () => {
        document.getElementById('mess-modal-title').textContent = "Add Menu Day";
        document.getElementById('mess-day').value = "Monday";
        document.getElementById('mess-day').disabled = false;
        document.getElementById('mess-b').value = "";
        document.getElementById('mess-l').value = "";
        document.getElementById('mess-s').value = "";
        document.getElementById('mess-d').value = "";
        document.getElementById('mess-modal').classList.remove('hidden');
    },

    showMessEditModal: (day, b, l, s, d) => {
        document.getElementById('mess-modal-title').textContent = `Edit Menu - ${day}`;
        document.getElementById('mess-day').value = day;
        document.getElementById('mess-day').disabled = true;
        document.getElementById('mess-b').value = b;
        document.getElementById('mess-l').value = l;
        document.getElementById('mess-s').value = s;
        document.getElementById('mess-d').value = d;
        document.getElementById('mess-modal').classList.remove('hidden');
    },

    renderPayments: async () => {
        const payments = await api.get('/payments');
        const mainArea = document.getElementById('content-area');
        mainArea.innerHTML = `
            <div class="view-header">
                <h2>Fee Payments</h2>
                ${state.user.role === 'admin' ? '<button onclick="ui.showFeeModal()" class="primary-btn" style="width: auto; padding: 10px 20px;">+ Generate Fee</button>' : ''}
            </div>
            
            <div style="background: var(--glass); border-radius: 20px; overflow: hidden;">
                <table style="width: 100%; border-collapse: collapse; text-align: left;">
                    <thead style="background: rgba(255,255,255,0.05);">
                        <tr>
                            ${state.user.role === 'admin' ? '<th style="padding: 1.5rem;">Student</th>' : ''}
                            <th style="padding: 1.5rem;">Fee Type</th>
                            <th style="padding: 1.5rem;">Total Amount</th>
                            <th style="padding: 1.5rem;">Due Amount</th>
                            <th style="padding: 1.5rem;">Due Date</th>
                            <th style="padding: 1.5rem;">Status</th>
                            <th style="padding: 1.5rem;">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${payments.map(p => `
                            <tr style="border-bottom: 1px solid var(--glass-border);">
                                ${state.user.role === 'admin' ? `<td style="padding: 1rem 1.5rem;">${p.user_name}</td>` : ''}
                                <td style="padding: 1rem 1.5rem;">${p.type}</td>
                                <td style="padding: 1rem 1.5rem; font-weight: bold; color: var(--primary);">₹${p.amount}</td>
                                <td style="padding: 1rem 1.5rem; font-weight: bold; color: var(--danger);">₹${p.due_amount}</td>
                                <td style="padding: 1rem 1.5rem;">${p.due_date || '-'}</td>
                                <td style="padding: 1rem 1.5rem;"><span class="status-badge status-${p.status.toLowerCase()}">${p.status}</span></td>
                                <td style="padding: 1rem 1.5rem;">
                                    ${(p.status === 'Pending' || p.status === 'Partial') && (state.user.role === 'student' || state.user.role === 'admin') ? 
                                        `<button onclick="api.payFee(${p.id}, ${p.due_amount})" class="primary-btn" style="width: auto; padding: 5px 15px; font-size: 0.8rem; background: linear-gradient(45deg, #11998e, #38ef7d);">Pay Now</button>` : 
                                        `<span style="color: var(--text-dim); font-size: 0.8rem;">${p.transaction_id || '-'}</span>`}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>

            <!-- Generate Fee Modal -->
            <div id="fee-modal" class="hidden" style="position: fixed; inset: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000;">
                <div class="glass-card" style="width: 400px;">
                    <h3>Generate Fee</h3>
                    <select id="fee-type" style="width: 100%; margin-bottom: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                        <option>Mess Fee</option>
                        <option>Hostel Fee</option>
                        <option>Fine</option>
                    </select>
                    <input type="number" id="fee-amt" placeholder="Amount (₹)" style="width: 100%; margin-bottom: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                    <input type="date" id="fee-date" style="width: 100%; margin-bottom: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                    <select id="fee-target" style="width: 100%; margin-bottom: 15px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                        <option value="all">All Students</option>
                    </select>
                    <div style="display: flex; gap: 1rem;">
                        <button onclick="api.generateFee()" class="primary-btn">Generate</button>
                        <button onclick="document.getElementById('fee-modal').classList.add('hidden')" class="logout-btn" style="flex: 1">Cancel</button>
                    </div>
                </div>
            </div>
        `;
    },

    showFeeModal: () => {
        document.getElementById('fee-modal').classList.remove('hidden');
    },

    renderNotices: async () => {
        const notices = await api.get('/notices');
        const mainArea = document.getElementById('content-area');
        
        mainArea.innerHTML = `
            <div class="view-header">
                <h2>Notice Board</h2>
                ${['admin', 'warden'].includes(state.user.role) ? '<button onclick="ui.showNoticeModal()" class="primary-btn" style="width: auto; padding: 10px 20px;">+ Post Notice</button>' : ''}
            </div>
            
            <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));">
                ${notices.map(n => `
                    <div class="glass-card" style="padding: 1.5rem;">
                        <h3 style="color: var(--primary); margin-bottom: 10px;">${n.title}</h3>
                        <p style="margin-bottom: 15px; line-height: 1.5; color: rgba(255,255,255,0.9);">${n.content}</p>
                        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--glass-border); padding-top: 15px;">
                            <small style="color: var(--text-dim);"><i class="fas fa-user-edit"></i> ${n.author_name}</small>
                            <small style="color: var(--text-dim);"><i class="far fa-calendar-alt"></i> ${new Date(n.created_at).toLocaleDateString()}</small>
                        </div>
                    </div>
                `).join('')}
            </div>

            <!-- Post Notice Modal -->
            <div id="notice-modal" class="hidden" style="position: fixed; inset: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000;">
                <div class="glass-card" style="width: 400px;">
                    <h3>Post New Notice</h3>
                    <input type="text" id="notice-title" placeholder="Notice Title" style="width: 100%; margin-bottom: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                    <textarea id="notice-content" placeholder="Type announcement here..." style="width: 100%; height: 120px; margin-bottom: 15px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px; resize: none;"></textarea>
                    <div style="display: flex; gap: 1rem;">
                        <button onclick="api.postNotice()" class="primary-btn">Post</button>
                        <button onclick="document.getElementById('notice-modal').classList.add('hidden')" class="logout-btn" style="flex: 1">Cancel</button>
                    </div>
                </div>
            </div>
        `;
    },

    showNoticeModal: () => {
        document.getElementById('notice-modal').classList.remove('hidden');
    },

    renderVisitors: async () => {
        const visitors = await api.get('/visitors');
        const mainArea = document.getElementById('content-area');
        
        mainArea.innerHTML = `
            <div class="view-header">
                <h2>Visitor Log</h2>
                ${state.user.role === 'student' ? '<button onclick="ui.showVisitorModal()" class="primary-btn" style="width: auto; padding: 10px 20px;">+ Request Pass</button>' : ''}
            </div>
            
            <div style="background: var(--glass); border-radius: 20px; overflow: hidden;">
                <table style="width: 100%; border-collapse: collapse; text-align: left;">
                    <thead style="background: rgba(255,255,255,0.05);">
                        <tr>
                            ${['admin', 'warden'].includes(state.user.role) ? '<th style="padding: 1.5rem;">Student</th>' : ''}
                            <th style="padding: 1.5rem;">Visitor Name</th>
                            <th style="padding: 1.5rem;">Relation</th>
                            <th style="padding: 1.5rem;">Date</th>
                            <th style="padding: 1.5rem;">Status</th>
                            <th style="padding: 1.5rem;">Check In/Out</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${visitors.map(v => `
                            <tr style="border-bottom: 1px solid var(--glass-border);">
                                ${['admin', 'warden'].includes(state.user.role) ? `<td style="padding: 1rem 1.5rem;">${v.student_name}</td>` : ''}
                                <td style="padding: 1rem 1.5rem;"><strong>${v.visitor_name}</strong></td>
                                <td style="padding: 1rem 1.5rem;">${v.relation}</td>
                                <td style="padding: 1rem 1.5rem;">${v.visit_date}</td>
                                <td style="padding: 1rem 1.5rem;">
                                    ${['admin', 'warden'].includes(state.user.role) && v.status === 'Pending' ? `
                                        <button onclick="api.updateVisitorStatus(${v.id}, 'Approve')" class="primary-btn" style="padding: 4px 8px; font-size: 0.7rem; width: auto;">Approve</button>
                                        <button onclick="api.updateVisitorStatus(${v.id}, 'Reject')" class="logout-btn" style="padding: 4px 8px; font-size: 0.7rem; width: auto; margin-left: 5px;">Reject</button>
                                    ` : `<span class="status-badge status-${v.status.toLowerCase()}">${v.status}</span>`}
                                </td>
                                <td style="padding: 1rem 1.5rem;">
                                    ${v.status === 'Approved' ? `
                                        ${!v.check_in_time && ['admin', 'warden'].includes(state.user.role) ? `<button onclick="api.updateVisitorStatus(${v.id}, 'CheckIn')" class="primary-btn" style="padding: 4px 8px; font-size: 0.7rem; width: auto; background: var(--success);">Check In</button>` : ''}
                                        ${v.check_in_time ? `<div style="font-size: 0.8rem; color: var(--success);"><i class="fas fa-sign-in-alt"></i> ${new Date(v.check_in_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>` : ''}
                                        
                                        ${v.check_in_time && !v.check_out_time && ['admin', 'warden'].includes(state.user.role) ? `<button onclick="api.updateVisitorStatus(${v.id}, 'CheckOut')" class="logout-btn" style="padding: 4px 8px; font-size: 0.7rem; width: auto; margin-top: 5px;">Check Out</button>` : ''}
                                        ${v.check_out_time ? `<div style="font-size: 0.8rem; color: var(--danger); margin-top: 5px;"><i class="fas fa-sign-out-alt"></i> ${new Date(v.check_out_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>` : ''}
                                    ` : '-'}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>

            <!-- Request Visitor Modal -->
            <div id="visitor-modal" class="hidden" style="position: fixed; inset: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000;">
                <div class="glass-card" style="width: 400px;">
                    <h3>Request Visitor Pass</h3>
                    <input type="text" id="vis-name" placeholder="Visitor Name" style="width: 100%; margin-bottom: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                    <input type="text" id="vis-rel" placeholder="Relation (e.g. Father, Friend)" style="width: 100%; margin-bottom: 10px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                    <input type="date" id="vis-date" style="width: 100%; margin-bottom: 15px; background: rgba(0,0,0,0.5); color: white; border: 1px solid var(--glass-border); padding: 8px; border-radius: 6px;">
                    <div style="display: flex; gap: 1rem;">
                        <button onclick="api.requestVisitor()" class="primary-btn">Submit Request</button>
                        <button onclick="document.getElementById('visitor-modal').classList.add('hidden')" class="logout-btn" style="flex: 1">Cancel</button>
                    </div>
                </div>
            </div>
        `;
    },
    
    showVisitorModal: () => {
        document.getElementById('visitor-modal').classList.remove('hidden');
    },

    renderAttendance: async () => {
        const logs = await api.get('/attendance');
        const mainArea = document.getElementById('content-area');
        
        if (['admin', 'warden'].includes(state.user.role)) {
            mainArea.innerHTML = `
                <div class="view-header">
                    <h2>Student Attendance (Today)</h2>
                </div>
                <div style="background: var(--glass); border-radius: 20px; overflow: hidden;">
                    <table style="width: 100%; border-collapse: collapse; text-align: left;">
                        <thead style="background: rgba(255,255,255,0.05);">
                            <tr>
                                <th style="padding: 1.5rem;">Student Name</th>
                                <th style="padding: 1.5rem;">Room</th>
                                <th style="padding: 1.5rem;">Status</th>
                                <th style="padding: 1.5rem;">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${logs.map(l => `
                                <tr style="border-bottom: 1px solid var(--glass-border);">
                                    <td style="padding: 1rem 1.5rem;"><strong>${l.student_name}</strong></td>
                                    <td style="padding: 1rem 1.5rem;">Room ${l.room_number}</td>
                                    <td style="padding: 1rem 1.5rem;"><span class="status-badge status-${l.status.toLowerCase().replace(' ', '-')}">${l.status}</span></td>
                                    <td style="padding: 1rem 1.5rem;">
                                        <select onchange="api.submitAttendance(${l.student_id}, this.value)" style="background: rgba(255,255,255,0.1); color: white; border: none; padding: 5px 10px; border-radius: 8px;">
                                            <option value="" disabled ${l.status === 'Not Marked' ? 'selected' : ''}>Mark...</option>
                                            <option value="Present" style="color: black;" ${l.status === 'Present' ? 'selected' : ''}>Present</option>
                                            <option value="Absent" style="color: black;" ${l.status === 'Absent' ? 'selected' : ''}>Absent</option>
                                            <option value="Leave" style="color: black;" ${l.status === 'Leave' ? 'selected' : ''}>Leave</option>
                                        </select>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } else {
            mainArea.innerHTML = `
                <div class="view-header">
                    <h2>My Attendance History</h2>
                </div>
                <div style="background: var(--glass); border-radius: 20px; overflow: hidden;">
                    <table style="width: 100%; border-collapse: collapse; text-align: left;">
                        <thead style="background: rgba(255,255,255,0.05);">
                            <tr>
                                <th style="padding: 1.5rem;">Date</th>
                                <th style="padding: 1.5rem;">Status</th>
                                <th style="padding: 1.5rem;">Marked By</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${logs.map(l => `
                                <tr style="border-bottom: 1px solid var(--glass-border);">
                                    <td style="padding: 1rem 1.5rem;">${l.date}</td>
                                    <td style="padding: 1rem 1.5rem;"><span class="status-badge status-${l.status.toLowerCase().replace(' ', '-')}">${l.status}</span></td>
                                    <td style="padding: 1rem 1.5rem;">${l.marked_by_name}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }
    },

    renderFeedback: async () => {
        const feedbacks = await api.get('/feedback');
        const mainArea = document.getElementById('content-area');
        mainArea.innerHTML = `
            <div class="view-header">
                <h2>Mess Feedback</h2>
                ${state.user.role === 'student' ? '<button onclick="ui.showFeedbackModal()" class="primary-btn" style="width: auto; padding: 10px 20px;">Give Feedback</button>' : ''}
            </div>
            <div class="grid">
                ${feedbacks.map(f => `
                    <div class="glass-card" style="padding: 1.5rem;">
                        <div style="display: flex; gap: 5px; color: var(--warning); margin-bottom: 10px;">
                            ${Array(5).fill().map((_, i) => `<i class="${i < f.rating ? 'fas' : 'far'} fa-star"></i>`).join('')}
                        </div>
                        <p style="text-align: left;">"${f.comment || 'No comment'}"</p>
                        <small style="display: block; margin-top: 10px; color: var(--text-dim)">- ${f.user_name}</small>
                    </div>
                `).join('')}
            </div>

            <div id="feedback-modal" class="hidden" style="position: fixed; inset: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000;">
                <div class="glass-card" style="width: 400px;">
                    <h3>Rate Mess Food</h3>
                    <div style="display: flex; justify-content: center; gap: 1rem; margin: 1.5rem 0; font-size: 2rem; color: var(--warning);">
                        ${[1,2,3,4,5].map(i => `<i class="far fa-star star-btn" onclick="ui.setRating(${i})" id="star-${i}"></i>`).join('')}
                    </div>
                    <textarea id="fb-comment" placeholder="Any suggestions?..." style="width: 100%; height: 80px; background: rgba(255,255,255,0.05); border: 1px solid var(--glass-border); border-radius: 12px; color: white; padding: 10px; margin-bottom: 1rem;"></textarea>
                    <div style="display: flex; gap: 1rem;">
                        <button onclick="api.submitFeedback()" class="primary-btn">Post Feedback</button>
                        <button onclick="document.getElementById('feedback-modal').classList.add('hidden')" class="logout-btn" style="flex: 1">Cancel</button>
                    </div>
                </div>
            </div>
        `;
    },

    selectedRating: 0,
    setRating: (r) => {
        ui.selectedRating = r;
        for(let i=1; i<=5; i++) {
            const star = document.getElementById(`star-${i}`);
            star.className = i <= r ? 'fas fa-star star-btn' : 'far fa-star star-btn';
        }
    },
    showFeedbackModal: () => {
        document.getElementById('feedback-modal').classList.remove('hidden');
        ui.setRating(0);
    }
};

// API Controller
const api = {
    get: async (endpoint) => {
        const resp = await fetch(`${API_URL}${endpoint}`, {
            headers: { 'Authorization': `Bearer ${state.token}` }
        });
        if (resp.status === 401) auth.logout();
        return await resp.json();
    },

    post: async (endpoint, body) => {
        const resp = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${state.token}`
            },
            body: JSON.stringify(body)
        });
        return await resp.json();
    },

    put: async (endpoint, body) => {
        const resp = await fetch(`${API_URL}${endpoint}`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${state.token}`
            },
            body: JSON.stringify(body)
        });
        return await resp.json();
    },

    submitComplaint: async () => {
        const res = await api.post('/complaints', {
            category: document.getElementById('comp-category').value,
            description: document.getElementById('comp-desc').value,
            priority: document.getElementById('comp-priority').value
        });
        ui.notify(res.msg);
        document.getElementById('complaint-modal').classList.add('hidden');
        ui.showView('complaints');
    },

    updateComplaintStatus: async (id, status) => {
        const res = await api.put(`/complaints/${id}`, { status });
        ui.notify(res.msg);
        ui.showView('complaints');
    },

    getUnassignedUsers: async () => {
        return await api.get('/users/unassigned');
    },

    assignRoom: async (roomId) => {
        const userId = document.getElementById('assign-user-id').value;
        if (!userId) {
            ui.notify('Please select a student', 'error');
            return;
        }
        const res = await api.post('/rooms/assign', { room_id: roomId, user_id: parseInt(userId) });
        if(res.msg === 'Room is full' || res.msg === 'User already has a room') {
            ui.notify(res.msg, 'error');
        } else {
            ui.notify(res.msg);
        }
        ui.showRoomModal(roomId);
    },

    unassignRoom: async (roomId, userId) => {
        const res = await api.post('/rooms/unassign', { room_id: roomId, user_id: userId });
        ui.notify(res.msg);
        ui.showRoomModal(roomId);
    },

    submitAttendance: async (student_id, status) => {
        const res = await api.post('/attendance', { student_id, status });
        ui.notify(res.msg);
        ui.showView('attendance');
    },

    updateMessMenu: async () => {
        const res = await api.post('/mess', {
            day_of_week: document.getElementById('mess-day').value,
            breakfast: document.getElementById('mess-b').value,
            lunch: document.getElementById('mess-l').value,
            snacks: document.getElementById('mess-s').value,
            dinner: document.getElementById('mess-d').value
        });
        ui.notify(res.msg);
        document.getElementById('mess-modal').classList.add('hidden');
        ui.showView('mess');
    },

    generateFee: async () => {
        const res = await api.post('/payments', {
            type: document.getElementById('fee-type').value,
            amount: parseFloat(document.getElementById('fee-amt').value),
            due_date: document.getElementById('fee-date').value,
            user_id: document.getElementById('fee-target').value
        });
        ui.notify(res.msg);
        document.getElementById('fee-modal').classList.add('hidden');
        ui.showView('payments');
    },

    payFee: async (id, maxAmount) => {
        const amtStr = prompt(`Enter amount to pay (Due: ₹${maxAmount}):`, maxAmount);
        if (!amtStr) return;
        const amt = parseFloat(amtStr);
        if (isNaN(amt) || amt <= 0 || amt > maxAmount) {
            ui.notify("Invalid amount entered!");
            return;
        }
        const res = await api.put(`/payments/${id}/pay`, { amount: amt });
        ui.notify(res.msg);
        ui.showView('payments');
    },

    submitFeedback: async () => {
        const res = await api.post('/feedback', {
            rating: ui.selectedRating,
            comment: document.getElementById('fb-comment').value
        });
        ui.notify(res.msg);
        document.getElementById('feedback-modal').classList.add('hidden');
        ui.showView('feedback');
    },

    postNotice: async () => {
        const res = await api.post('/notices', {
            title: document.getElementById('notice-title').value,
            content: document.getElementById('notice-content').value
        });
        ui.notify(res.msg);
        document.getElementById('notice-modal').classList.add('hidden');
        ui.showView('notices');
    },

    requestVisitor: async () => {
        const res = await api.post('/visitors', {
            visitor_name: document.getElementById('vis-name').value,
            relation: document.getElementById('vis-rel').value,
            visit_date: document.getElementById('vis-date').value
        });
        ui.notify(res.msg);
        document.getElementById('visitor-modal').classList.add('hidden');
        ui.showView('visitors');
    },
    
    updateVisitorStatus: async (id, action) => {
        const res = await api.put(`/visitors/${id}`, { action });
        ui.notify(res.msg);
        ui.showView('visitors');
    },

    addRoom: async () => {
        const res = await api.post('/rooms', {
            room_number: document.getElementById('new-room-num').value,
            capacity: parseInt(document.getElementById('new-room-cap').value) || 2
        });
        ui.notify(res.msg);
        document.getElementById('add-room-modal').classList.add('hidden');
        ui.showView('rooms');
    }
};

// Auth Controller
const auth = {
    login: async () => {
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-pass').value;
        
        try {
            const res = await fetch(`${API_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            
            if (res.ok) {
                state.token = data.access_token;
                state.user = data.user;
                localStorage.setItem('token', data.access_token);
                localStorage.setItem('user', JSON.stringify(data.user));
                auth.initApp();
            } else {
                ui.notify(data.msg, 'error');
            }
        } catch (e) {
            ui.notify('Server error connecting to backend', 'error');
        }
    },

    register: async () => {
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-pass').value;
        const role = document.getElementById('reg-role').value;

        const res = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, role })
        });
        const data = await res.json();
        
        if (res.ok) {
            ui.notify('Registration successful! Please login.');
            ui.toggleAuth(true);
        } else {
            ui.notify(data.msg, 'error');
        }
    },

    initApp: () => {
        if (state.token) {
            document.getElementById('auth-section').classList.add('hidden');
            document.getElementById('main-section').classList.remove('hidden');
            document.getElementById('user-display-name').textContent = state.user.name;
            document.getElementById('user-display-role').textContent = state.user.role.toUpperCase();
            
            // Show/Hide role specific navs
            // All roles can now see the attendance tab (students see history, admins/wardens mark attendance)
            
            ui.loadNotifications();
            ui.showView('dashboard');
        } else {
            document.getElementById('auth-section').classList.remove('hidden');
            document.getElementById('main-section').classList.add('hidden');
        }
    },

    logout: () => {
        state.token = null;
        state.user = null;
        localStorage.clear();
        auth.initApp();
    }
};

// Initialize
if (state.token) {
    auth.initApp();
}

// Notification Bell Toggle
(function() {
    const setupBell = () => {
        const bell = document.getElementById('notificationBell');
        const dropdown = document.getElementById('notificationDropdown');
        
        if (bell && dropdown) {
            bell.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
            });
            
            document.addEventListener('click', (e) => {
                if (!bell.contains(e.target)) {
                    dropdown.style.display = 'none';
                }
            });
        }
    };
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupBell);
    } else {
        setupBell();
    }
})();

// Global Search Function
let searchTimeout;
window.handleSearch = function(e) {
    const query = e.target.value.trim();
    const dropdown = document.getElementById('searchDropdown');
    const resultsList = document.getElementById('searchResultsList');
    
    if (query.length < 2) {
        dropdown.style.display = 'none';
        return;
    }
    
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(async () => {
        try {
            const results = await api.get(`/search?q=${encodeURIComponent(query)}`);
            
            if (results && results.length > 0) {
                resultsList.innerHTML = results.map(r => `
                    <div style="padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer;" 
                         onmouseover="this.style.background='rgba(255,255,255,0.1)'" 
                         onmouseout="this.style.background='transparent'"
                         onclick="document.getElementById('searchDropdown').style.display='none'; ui.showView('${r.link}')">
                        <div style="flex-grow: 1;">
                            <strong style="display: block; font-size: 0.95rem; color: #fff;">${r.title}</strong>
                            <span style="font-size: 0.8rem; color: var(--text-dim);">${r.category} &bull; ${r.desc}</span>
                        </div>
                    </div>
                `).join('');
            } else {
                resultsList.innerHTML = `<div style="padding: 15px; text-align: center; color: var(--text-dim);">No results found</div>`;
            }
            
            dropdown.style.display = 'block';
        } catch (error) {
            console.error('Search failed:', error);
        }
    }, 300); // 300ms debounce
};

// Close search dropdown when clicking outside
document.addEventListener('click', (e) => {
    const searchBar = document.querySelector('.search-bar');
    const searchDropdown = document.getElementById('searchDropdown');
    if (searchBar && !searchBar.contains(e.target)) {
        if (searchDropdown) searchDropdown.style.display = 'none';
    }
});
