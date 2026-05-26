const express = require('express');
const mysql = require('mysql2');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware for parsing forms and JSON bodies
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Aiven MySQL Cloud Connection Settings
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 3306,
    ssl: {
        rejectUnauthorized: false // Necessary for safe cloud data transfers with Aiven
    }
});

// Establish database connection and auto-build the student table schema
db.connect((err) => {
    if (err) {
        console.error('❌ Database connection error: ' + err.stack);
        return;
    }
    console.log('✅ Securely connected to Aiven Cloud MySQL Database.');

    const setupTableQuery = `
        CREATE TABLE IF NOT EXISTS students (
            student_id VARCHAR(50) PRIMARY KEY,
            full_name VARCHAR(100) NOT NULL,
            course VARCHAR(100) NOT NULL,
            year_level VARCHAR(20) NOT NULL,
            email_address VARCHAR(100) NOT NULL
        );
    `;
    db.query(setupTableQuery, (err) => {
        if (err) console.error('❌ Error initializing table structures:', err);
        else console.log('📂 "students" data directory table ready.');
    });
});

// ==================== APPLICATION CRUD ROUTING ENDPOINTS ====================

// READ ALL: Fetch data and return the unified UI Interface
app.get('/', (req, res) => {
    db.query('SELECT * FROM students', (err, results) => {
        if (err) {
            return res.status(500).send('Database execution error occurred fetching records.');
        }
        
        // Dynamically append dataset records into standard table body rows
        let directoryRows = '';
        results.forEach(student => {
            directoryRows += `
                <tr>
                    <td>${student.student_id}</td>
                    <td>${student.full_name}</td>
                    <td>${student.course}</td>
                    <td>${student.year_level}</td>
                    <td>${student.email_address}</td>
                    <td>
                        <button class="btn btn-edit" onclick="switchToEditMode('${student.student_id}', '${escape(student.full_name)}', '${escape(student.course)}', '${student.year_level}', '${student.email_address}')">Edit</button>
                        <a href="/delete/${student.student_id}" class="btn btn-delete" onclick="return confirm('Are you sure you want to delete this record?')">Delete</a>
                    </td>
                </tr>
            `;
        });

        // Send the complete Front-End UI wrapper to the browser window
        res.send(`
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>IT318 Final Examination Dashboard</title>
                <style>
                    * { box-sizing: border-box; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; }
                    body { margin: 0; background-color: #f0f2f5; color: #2c3e50; }
                    nav { background: #1a252f; padding: 20px; color: #fff; display: flex; justify-content: space-between; align-items: center; }
                    nav h1 { margin: 0; font-size: 22px; font-weight: 500; }
                    .main-content { max-width: 1200px; margin: 40px auto; padding: 0 20px; }
                    .panel-layout { display: grid; grid-template-columns: 1fr 2fr; gap: 40px; }
                    .box-card { background: #fff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); height: fit-content; }
                    .box-card h3 { margin-top: 0; border-bottom: 3px solid #3498db; padding-bottom: 10px; color: #1a252f; }
                    .control-group { margin-bottom: 18px; }
                    label { display: block; margin-bottom: 6px; font-weight: 600; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; }
                    input, select { width: 100%; padding: 12px; border: 1px solid #bdc3c7; border-radius: 4px; font-size: 14px; }
                    input:focus, select:focus { border-color: #3498db; outline: none; }
                    .btn { padding: 10px 16px; border: none; border-radius: 4px; cursor: pointer; font-weight: bold; text-decoration: none; display: inline-block; text-align: center; }
                    .btn-submit { background: #3498db; color: white; width: 100%; font-size: 15px; }
                    .btn-submit:hover { background: #2980b9; }
                    .btn-update { background: #2ecc71; color: white; width: 100%; font-size: 15px; }
                    .btn-update:hover { background: #27ae60; }
                    .btn-edit { background: #e67e22; color: white; padding: 6px 12px; font-size: 12px; }
                    .btn-delete { background: #e74c3c; color: white; padding: 6px 12px; font-size: 12px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
                    th, td { padding: 14px; text-align: left; border-bottom: 1px solid #e2e8f0; }
                    th { background-color: #f8fafc; color: #64748b; font-weight: 600; text-transform: uppercase; font-size: 12px; }
                    tr:hover { background-color: #fdfdfd; }
                    .hidden { display: none; }
                </style>
            </head>
            <body>

                <nav>
                    <h1>🎓 Student Information Management System</h1>
                    <div>IT318 Web Development Final Exam Workspace</div>
                </nav>

                <div class="main-content">
                    <div class="panel-layout">
                        
                        <!-- MANAGEMENT CONTROLS BLOCK -->
                        <div>
                            <!-- INTERACTIVE REGISTRATION SYSTEM FORM -->
                            <div id="registrationBlock" class="box-card">
                                <h3>📝 Student Registration</h3>
                                <form action="/add" method="POST">
                                    <div class="control-group">
                                        <label>Student ID</label>
                                        <input type="text" name="student_id" required placeholder="e.g., 2026-10443">
                                    </div>
                                    <div class="control-group">
                                        <label>Full Name</label>
                                        <input type="text" name="full_name" required placeholder="Firstname Middlename Lastname">
                                    </div>
                                    <div class="control-group">
                                        <label>Course</label>
                                        <input type="text" name="course" required placeholder="e.g., BSIT">
                                    </div>
                                    <div class="control-group">
                                        <label>Year Level</label>
                                        <select name="year_level" required>
                                            <option value="1st Year">1st Year</option>
                                            <option value="2nd Year">2nd Year</option>
                                            <option value="3rd Year">3rd Year</option>
                                            <option value="4th Year">4th Year</option>
                                        </select>
                                    </div>
                                    <div class="control-group">
                                        <label>Email Address</label>
                                        <input type="email" name="email_address" required placeholder="student@university.edu">
                                    </div>
                                    <button type="submit" class="btn btn-submit">Save Record to Cloud Database</button>
                                </form>
                            </div>

                            <!-- INTERACTIVE RECORD DATA UPDATE MODIFIER FORM -->
                            <div id="updatingBlock" class="box-card hidden">
                                <h3>✏️ Edit Student Information</h3>
                                <form action="/update" method="POST">
                                    <div class="control-group">
                                        <label>Student ID (Primary Key Lock)</label>
                                        <input type="text" id="action_student_id" name="student_id" readonly style="background:#f1f5f9; color:#64748b; font-weight:bold;">
                                    </div>
                                    <div class="control-group">
                                        <label>Full Name</label>
                                        <input type="text" id="action_full_name" name="full_name" required>
                                    </div>
                                    <div class="control-group">
                                        <label>Course</label>
                                        <input type="text" id="action_course" name="course" required>
                                    </div>
                                    <div class="control-group">
                                        <label>Year Level</label>
                                        <select id="action_year_level" name="year_level" required>
                                            <option value="1st Year">1st Year</option>
                                            <option value="2nd Year">2nd Year</option>
                                            <option value="3rd Year">3rd Year</option>
                                            <option value="4th Year">4th Year</option>
                                        </select>
                                    </div>
                                    <div class="control-group">
                                        <label>Email Address</label>
                                        <input type="email" id="action_email_address" name="email_address" required>
                                    </div>
                                    <button type="submit" class="btn btn-update">Commit Changes Live</button>
                                    <button type="button" class="btn" style="margin-top:12px; background:#e2e8f0; color:#334155; width:100%" onclick="revertToRegistration()">Cancel Modification</button>
                                </form>
                            </div>
                        </div>

                        <!-- ARCHIVE INTERFACE DISPLAY GRID DATA VIEW -->
                        <div class="box-card">
                            <h3>📋 Live Student Records Directory</h3>
                            <table>
                                <thead>
                                    <tr>
                                        <th>Student ID</th>
                                        <th>Full Name</th>
                                        <th>Course</th>
                                        <th>Year Level</th>
                                        <th>Email Address</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${directoryRows || '<tr><td colspan="6" style="text-align:center; color:#94a3b8; padding: 30px;">Cloud storage empty. Add data using the registration workspace.</td></tr>'}
                                </tbody>
                            </table>
                        </div>

                    </div>
                </div>

                <script>
                    function switchToEditMode(id, name, course, year, email) {
                        document.getElementById('registrationBlock').classList.add('hidden');
                        document.getElementById('updatingBlock').classList.remove('hidden');
                        
                        document.getElementById('action_student_id').value = id;
                        document.getElementById('action_full_name').value = unescape(name);
                        document.getElementById('action_course').value = unescape(course);
                        document.getElementById('action_year_level').value = year;
                        document.getElementById('action_email_address').value = email;
                    }

                    function revertToRegistration() {
                        document.getElementById('updatingBlock').classList.add('hidden');
                        document.getElementById('registrationBlock').classList.remove('hidden');
                    }
                </script>
            </body>
            </html>
        `);
    });
});

// CREATE: Write data values to database
app.post('/add', (req, res) => {
    const { student_id, full_name, course, year_level, email_address } = req.body;
    const writeQuery = 'INSERT INTO students (student_id, full_name, course, year_level, email_address) VALUES (?, ?, ?, ?, ?)';
    
    db.query(writeQuery, [student_id, full_name, course, year_level, email_address], (err) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error adding record to system catalog. ID constraints might conflict.');
        }
        res.redirect('/');
    });
});

// UPDATE: Modify properties inside selected data row
app.post('/update', (req, res) => {
    const { student_id, full_name, course, year_level, email_address } = req.body;
    const modifyQuery = 'UPDATE students SET full_name = ?, course = ?, year_level = ?, email_address = ? WHERE student_id = ?';
    
    db.query(modifyQuery, [full_name, course, year_level, email_address, student_id], (err) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error altering selected row parameters.');
        }
        res.redirect('/');
    });
});

// DELETE: Wipe targeted item identifier from existence
app.get('/delete/:id', (req, res) => {
    const targetId = req.params.id;
    const purgeQuery = 'DELETE FROM students WHERE student_id = ?';
    
    db.query(purgeQuery, [targetId], (err) => {
        if (err) {
            console.error(err);
            return res.status(500).send('Error resolving system data deletion routine.');
        }
        res.redirect('/');
    });
});

// Run server application instance
app.listen(PORT, () => {
    console.log(`🚀 System environment engine online execution routing port: ${PORT}`);
});
