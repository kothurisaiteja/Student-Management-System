import { useEffect, useState } from "react";
import axios from "axios";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Search,
  Plus,
  Pencil,
  Trash2,
  Eye,
  X,
  GraduationCap,
  Award,
  TrendingUp,
  BookOpen,
  ArrowUpRight,
  ChevronRight,
  Menu,
  RefreshCw,
} from "lucide-react";

import "./App.css";

const API = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000" || "https://student-management-system-fgcx.onrender.com/").replace(/\/$/, "");

function App() {
  const [students, setStudents] = useState([]);
  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [toast, setToast] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showToast = (message, type = "success") => {
    setToast({ message, type, id: Date.now() });
  };

  // Update browser metadata and create a lightweight inline SVG favicon.
  useEffect(() => {
    const pageName = selectedStudent
      ? `${selectedStudent.name} | Student Profile`
      : activePage === "Dashboard"
        ? "Dashboard | Student Management System"
        : "Students | Student Management System";

    document.title = pageName;

    let description = document.querySelector('meta[name="description"]');
    if (!description) {
      description = document.createElement("meta");
      description.name = "description";
      document.head.appendChild(description);
    }
    description.content = selectedStudent
      ? `Academic and personal details for ${selectedStudent.name}.`
      : "Manage student records, academic performance, courses and profiles.";

    let favicon = document.querySelector('link[rel="icon"]');
    if (!favicon) {
      favicon = document.createElement("link");
      favicon.rel = "icon";
      document.head.appendChild(favicon);
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#172554"/><path d="M8 25 32 12l24 13-24 13L8 25Zm10 7v13c8 7 20 7 28 0V32L32 43 18 32Zm36-5v17" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
    favicon.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }, [activePage, selectedStudent]);

  // Automatically dismiss success/error notifications.
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const emptyForm = {
    id: "",
    name: "",
    age: "",
    course: "",
    marks: "",
    email: "",
  };

  const [form, setForm] = useState(emptyForm);

  // FETCH ALL STUDENTS
  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError("");

      // The backend returns: { page, limit, total_students, students }
      // Fetch every page so the frontend has the complete student directory.
      const pageSize = 100;
      let page = 1;
      let allStudents = [];
      let totalStudents = 0;

      do {
        const response = await axios.get(`${API}/students`, {
          params: { page, limit: pageSize },
        });

        const data = response.data;
        totalStudents = data.total_students;
        allStudents = [...allStudents, ...data.students];
        page += 1;
      } while (allStudents.length < totalStudents);

      setStudents(allStudents);
    } catch (err) {
      const message = "Unable to connect to the server. Check whether FastAPI is running.";
      setError(message);
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  // STATISTICS
  const totalStudents = students.length;

  const averageMarks =
    totalStudents > 0
      ? (
          students.reduce((sum, s) => sum + Number(s.marks), 0) /
          totalStudents
        ).toFixed(1)
      : 0;

  const topStudents = students.filter((s) => Number(s.marks) >= 90).length;

  const courses = new Set(students.map((s) => s.course)).size;

  // SEARCH
  const filteredStudents = students.filter((student) => {
    const query = search.toLowerCase();

    return (
      student.name?.toLowerCase().includes(query) ||
      student.id?.toLowerCase().includes(query) ||
      student.course?.toLowerCase().includes(query) ||
      student.email?.toLowerCase().includes(query)
    );
  });

  // OPEN ADD MODAL
  const openAddModal = () => {
    setForm(emptyForm);
    setModal("add");
  };

  // OPEN EDIT MODAL
  const openEditModal = (student) => {
    setForm({
      id: student.id,
      name: student.name,
      age: student.age,
      course: student.course,
      marks: student.marks,
      email: student.email,
    });

    setModal("edit");
  };

  // FORM HANDLING
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // CREATE STUDENT
  const createStudent = async (e) => {
    e.preventDefault();

    try {
      setIsSubmitting(true);
      const payload = {
        ...form,
        age: Number(form.age),
        marks: Number(form.marks),
      };

      await axios.post(`${API}/CreateStudent`, payload);
      setModal(null);
      setForm(emptyForm);
      await fetchStudents();
      showToast("Student created successfully.");
    } catch (err) {
      showToast(err.response?.data?.detail || "Unable to create student.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // UPDATE STUDENT
  const updateStudent = async (e) => {
    e.preventDefault();

    try {
      setIsSubmitting(true);
      const payload = {
        name: form.name,
        age: Number(form.age),
        course: form.course,
        marks: Number(form.marks),
        email: form.email,
      };

      const response = await axios.put(
        `${API}/UpdateStudent/${form.id}`,
        payload
      );

      if (selectedStudent?.id === form.id) setSelectedStudent(response.data);
      setModal(null);
      await fetchStudents();
      showToast("Student details updated successfully.");
    } catch (err) {
      showToast(err.response?.data?.detail || "Unable to update student.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // DELETE STUDENT
  const deleteStudent = async (id) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete student ${id}?`
    );

    if (!confirmDelete) return;

    try {
      await axios.delete(`${API}/DeleteStudent/${id}`);

      if (selectedStudent?.id === id) setSelectedStudent(null);
      await fetchStudents();
      showToast("Student deleted successfully.");
    } catch (err) {
      showToast(err.response?.data?.detail || "Unable to delete student.", "error");
    }
  };

  // VIEW STUDENT
  const viewStudent = async (id) => {
    try {
      const response = await axios.get(`${API}/student/${id}`);

      // GET /student/{student_id} returns the student object directly.
      setSelectedStudent(response.data);

    } catch (err) {
      showToast(err.response?.data?.detail || "Unable to fetch student details.", "error");
    }
  };

  // GRADE
  const getGrade = (marks) => {
    if (marks >= 90) return "A+";
    if (marks >= 80) return "A";
    if (marks >= 70) return "B";
    if (marks >= 60) return "C";
    if (marks >= 50) return "D";
    return "F";
  };

  // This app currently uses state-based navigation on the root URL.
  // Show a real not-found screen for any unsupported URL.
  if (window.location.pathname !== "/") {
    return (
      <main className="not-found-page">
        <div className="not-found-content">
          <GraduationCap size={42} />
          <p className="eyebrow">PAGE NOT FOUND</p>
          <h1>404</h1>
          <h2>This page doesn't exist.</h2>
          <p>The address may be incorrect, or the page may have moved.</p>
          <button className="primary-button" onClick={() => { window.history.replaceState({}, "", "/"); window.location.reload(); }}>
            Back to dashboard
          </button>
        </div>
      </main>
    );
  }

  return (
    <div className={`app ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>

      {/* SIDEBAR */}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""} ${sidebarCollapsed ? "sidebar-is-collapsed" : ""}`} aria-label="Main navigation">

        <div className="brand">
          <button
            className="brand-home"
            type="button"
            aria-label="Go to dashboard"
            onClick={() => {
              setActivePage("Dashboard");
              setSelectedStudent(null);
              setSidebarOpen(false);
            }}
          >
            <span className="brand-icon">
              <GraduationCap size={23} />
            </span>
            <span className="brand-copy">
              <span className="brand-title">STUDENT<span>.</span></span>
              <span className="brand-subtitle">MANAGEMENT SYSTEM</span>
            </span>
          </button>

          <button
            className="mobile-close"
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="navigation">

          <button
            className={activePage === "Dashboard" ? "nav-item active" : "nav-item"}
            title="Overview"
            onClick={() => {
              setActivePage("Dashboard");
              setSidebarOpen(false);
              setSelectedStudent(null);
            }}
          >
            <LayoutDashboard size={19} />
            <span>Overview</span>
          </button>

          <button
            className={activePage === "Students" ? "nav-item active" : "nav-item"}
            title="Students"
            onClick={() => {
              setActivePage("Students");
              setSidebarOpen(false);
              setSelectedStudent(null);
            }}
          >
            <Users size={19} />
            <span>Students</span>
            <span className="nav-count">{totalStudents}</span>
          </button>

          <button
            className="nav-item"
            title="Add Student"
            onClick={() => {
              openAddModal();
              setSidebarOpen(false);
            }}
          >
            <UserPlus size={19} />
            <span>Add Student</span>
          </button>

        </nav>

        <div className="sidebar-bottom">

          <div className="sidebar-card">
            <div className="sidebar-card-icon">
              <BookOpen size={20} />
            </div>

            <h4>Manage your students.</h4>
            <p>Everything organized in one place.</p>
          </div>

          <div className="admin-profile">
            <div className="admin-avatar">A</div>

            <div>
              <h4>Administrator</h4>
              <p>System Manager</p>
            </div>

          </div>

        </div>

      </aside>

      {sidebarOpen && (
        <button
          className="mobile-sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}

      <main className="main">

        {/* TOPBAR */}

        <header className="topbar">

          <div className="breadcrumb">
            <button
              className="sidebar-toggle"
              type="button"
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!sidebarCollapsed}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
            >
              <Menu size={20} />
            </button>

            <button
              className="mobile-menu"
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>

            <span>Workspace</span>
            <ChevronRight size={15} />
            <strong>{selectedStudent ? "Student Profile" : activePage}</strong>
          </div>

          <div className="topbar-right">

            <div className="system-status">
              <span className="status-dot"></span>
              Live Database
            </div>

            <button
              className="icon-button"
              onClick={fetchStudents}
              title="Refresh"
            >
              <RefreshCw size={18} />
            </button>

            <div className="top-avatar">A</div>

          </div>

        </header>

        {/* CONTENT */}

        <section className="content">

          {selectedStudent ? (

            /* STUDENT PROFILE */

            <>

              <button
                className="back-button"
                onClick={() => setSelectedStudent(null)}
              >
                ← Back to students
              </button>

              <div className="page-heading">
                <div>
                  <span className="eyebrow">STUDENT INFORMATION</span>
                  <h1>Student Profile</h1>
                  <p>Detailed academic information and personal details.</p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => openEditModal(selectedStudent)}
                >
                  <Pencil size={17} />
                  Edit Profile
                </button>
              </div>

              <div className="profile-card">

                <div className="profile-header">
                  <div className="profile-avatar">
                    {selectedStudent.name?.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h2>{selectedStudent.name}</h2>
                    <p>{selectedStudent.id}</p>
                  </div>

                  <span className="grade-badge">
                    Grade {getGrade(selectedStudent.marks)}
                  </span>
                </div>

                <div className="profile-grid">

                  <div>
                    <span>FULL NAME</span>
                    <h3>{selectedStudent.name}</h3>
                  </div>

                  <div>
                    <span>STUDENT ID</span>
                    <h3>{selectedStudent.id}</h3>
                  </div>

                  <div>
                    <span>AGE</span>
                    <h3>{selectedStudent.age} Years</h3>
                  </div>

                  <div>
                    <span>COURSE</span>
                    <h3>{selectedStudent.course}</h3>
                  </div>

                  <div>
                    <span>EMAIL ADDRESS</span>
                    <h3>{selectedStudent.email}</h3>
                  </div>

                  <div>
                    <span>MARKS</span>
                    <h3>{selectedStudent.marks} / 100</h3>
                  </div>

                </div>

                <div className="marks-section">
                  <div className="marks-heading">
                    <span>ACADEMIC PERFORMANCE</span>
                    <strong>{selectedStudent.marks}%</strong>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${selectedStudent.marks}%` }}
                    ></div>
                  </div>
                </div>

                <button
                  className="delete-button profile-delete"
                  onClick={() => deleteStudent(selectedStudent.id)}
                >
                  <Trash2 size={17} />
                  Delete Student
                </button>

              </div>

            </>

          ) : (

            /* DASHBOARD / STUDENTS */

            <>

              <div className="page-heading">

                <div>
                  <span className="eyebrow">
                    {activePage === "Dashboard" ? "OVERVIEW" : "DIRECTORY"}
                  </span>

                  <h1>
                    {activePage === "Dashboard"
                      ? "Dashboard"
                      : "All Students"}
                  </h1>

                  <p>
                    {activePage === "Dashboard"
                      ? "Manage your academic records with clarity."
                      : "View and manage all registered students."}
                  </p>
                </div>

                <button className="primary-button" onClick={openAddModal}>
                  <Plus size={18} />
                  Add Student
                </button>

              </div>

              {/* ERROR */}

              {error && (
                <div className="error-box">
                  {error}
                  <button onClick={fetchStudents}>Retry</button>
                </div>
              )}

              {/* STATISTICS */}

              <div className="stats-grid">

                <StatCard
                  title="Total Students"
                  value={totalStudents}
                  icon={<Users size={20} />}
                  description="Registered students"
                  change="LIVE"
                />

                <StatCard
                  title="Average Marks"
                  value={`${averageMarks}%`}
                  icon={<TrendingUp size={20} />}
                  description="Overall performance"
                  change="AVG"
                />

                <StatCard
                  title="Top Performers"
                  value={topStudents}
                  icon={<Award size={20} />}
                  description="Students scoring 90+"
                  change="A+"
                />

                <StatCard
                  title="Total Courses"
                  value={courses}
                  icon={<BookOpen size={20} />}
                  description="Unique courses"
                  change="ALL"
                />

              </div>

              {/* STUDENT TABLE */}

              <div className="table-container">

                <div className="table-header">

                  <div>
                    <h2>Student Directory</h2>
                    <p>Manage and monitor student records.</p>
                  </div>

                  <div className="table-actions">

                    <div className="search-box">
                      <Search size={17} />

                      <input
                        type="text"
                        aria-label="Search students by name, ID, course or email"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />

                      {search && (
                        <button onClick={() => setSearch("")}>
                          <X size={15} />
                        </button>
                      )}

                    </div>


                  </div>

                </div>

                {loading ? (

                  <div className="empty-state">
                    <RefreshCw className="loading-icon" size={28} />
                    <p>Loading students...</p>
                  </div>

                ) : filteredStudents.length === 0 ? (

                  <div className="empty-state">
                    <Users size={35} />
                    <h3>No students found</h3>
                    <p>
                      {search
                        ? "Try another search term."
                        : "Start by adding your first student."}
                    </p>

                    {!search && (
                      <button className="primary-button" onClick={openAddModal}>
                        <Plus size={17} />
                        Add Student
                      </button>
                    )}
                  </div>

                ) : (

                  <div className="table-scroll">

                    <table>

                      <thead>
                        <tr>
                          <th>STUDENT</th>
                          <th>STUDENT ID</th>
                          <th>COURSE</th>
                          <th>MARKS</th>
                          <th>GRADE</th>
                          <th>ACTIONS</th>
                        </tr>
                      </thead>

                      <tbody>

                        {filteredStudents.map((student) => (

                          <tr key={student.id}>

                            <td>
                              <div className="student-cell">

                                <div className="student-avatar">
                                  {student.name?.charAt(0).toUpperCase()}
                                </div>

                                <div>
                                  <strong>{student.name}</strong>
                                  <span>{student.email}</span>
                                </div>

                              </div>
                            </td>

                            <td>
                              <span className="student-id">
                                {student.id}
                              </span>
                            </td>

                            <td>
                              <span className="course-name">
                                {student.course}
                              </span>
                            </td>

                            <td>
                              <strong>{student.marks}/100</strong>
                            </td>

                            <td>
                              <span className="grade-badge">
                                {getGrade(student.marks)}
                              </span>
                            </td>

                            <td>
                              <div className="action-buttons">

                                <button
                                  title="View"
                                  onClick={() => viewStudent(student.id)}
                                >
                                  <Eye size={17} />
                                </button>

                                <button
                                  title="Edit"
                                  onClick={() => openEditModal(student)}
                                >
                                  <Pencil size={16} />
                                </button>

                                <button
                                  title="Delete"
                                  className="delete-action"
                                  onClick={() => deleteStudent(student.id)}
                                >
                                  <Trash2 size={16} />
                                </button>

                              </div>
                            </td>

                          </tr>

                        ))}

                      </tbody>

                    </table>

                  </div>

                )}

                <div className="table-footer">
                  <span>
                    Showing {filteredStudents.length} of {totalStudents} students
                  </span>

                  <span>Student Management System</span>
                </div>

              </div>

              {/* BOTTOM SECTION */}

              <div className="bottom-note">
                <div>
                  <GraduationCap size={22} />
                  <div>
                    <strong>Academic Management</strong>
                    <p>Your student records, organized and accessible.</p>
                  </div>
                </div>

                <span>POWERED BY FASTAPI</span>
              </div>

            </>

          )}

        </section>

        <footer className="app-footer">
          <div className="footer-brand">STUDENT<span>.</span> MANAGEMENT SYSTEM</div>
          <p>© {new Date().getFullYear()} Student Management System. All rights reserved.</p>
        </footer>

      </main>

      {toast && (
        <div className={`toast-message ${toast.type === "error" ? "toast-error" : "toast-success"}`} role={toast.type === "error" ? "alert" : "status"} aria-live="polite">
          <span>{toast.message}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></button>
        </div>
      )}

      {/* ADD / EDIT MODAL */}

      {modal && (

        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal(null);
          }}
        >

          <div className="modal">

            <div className="modal-header">

              <div>
                <span className="eyebrow">
                  STUDENT MANAGEMENT
                </span>

                <h2>
                  {modal === "add" ? "Add New Student" : "Edit Student"}
                </h2>

                <p>
                  {modal === "add"
                    ? "Enter the details to register a new student."
                    : "Update the student's information."}
                </p>
              </div>

              <button
                className="modal-close"
                type="button"
                onClick={() => setModal(null)}
              >
                <X size={20} />
              </button>

            </div>

            <form
              onSubmit={modal === "add" ? createStudent : updateStudent}
            >

              <div className="form-grid">

                <div className="form-group">
                  <label>Student ID</label>

                  <input
                    name="id"
                    value={form.id}
                    onChange={handleChange}
                    required
                    disabled={modal === "edit"}
                  />
                </div>

                <div className="form-group">
                  <label>Full Name</label>

                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    minLength={2}
                  />
                </div>

                <div className="form-group">
                  <label>Age</label>

                  <input
                    type="number"
                    name="age"
                    value={form.age}
                    onChange={handleChange}
                    min="1"
                    max="100"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Course</label>

                  <input
                    name="course"
                    value={form.course}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Marks</label>

                  <input
                    type="number"
                    name="marks"
                    value={form.marks}
                    onChange={handleChange}
                    min="0"
                    max="100"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Email Address</label>

                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>

              </div>

              <div className="modal-footer">

                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setModal(null)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : modal === "add" ? "Create Student" : "Save Changes"}
                  <ArrowUpRight size={17} />
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}


// STATISTICS CARD

function StatCard({ title, value, icon, description, change }) {
  return (
    <div className="stat-card">

      <div className="stat-top">
        <div className="stat-icon">{icon}</div>
        <span className="stat-tag">{change}</span>
      </div>

      <p>{title}</p>

      <h2>{value}</h2>

      <span className="stat-description">{description}</span>

    </div>
  );
}

export default App;