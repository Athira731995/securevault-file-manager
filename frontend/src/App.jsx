import { useEffect, useState } from "react";
import { Routes, Route, Navigate, Link, useNavigate } from "react-router-dom";
import { ShieldCheck, LockKeyhole, Mail, Eye, EyeOff, UploadCloud, FileText, Download, Trash2, LogOut, FolderLock, Shield, CheckCircle2 } from "lucide-react";
import api from "./api";

function Protected({ children }) {
  return localStorage.getItem("securevault_token") ? children : <Navigate to="/login" replace />;
}

function AuthPage({ mode }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const isRegister = mode === "register";

  async function submit(e) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      if (isRegister) await api.post("/api/auth/register", { email, password });
      const { data } = await api.post("/api/auth/login", { email, password });
      localStorage.setItem("securevault_token", data.access_token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Could not connect to the server. Is FastAPI running?");
    } finally { setBusy(false); }
  }

  return <main className="auth-layout">
    <section className="auth-story">
      <div className="brand"><div className="brand-icon"><ShieldCheck size={23}/></div> SecureVault</div>
      <div className="story-copy">
        <span className="eyebrow">YOUR PRIVATE DIGITAL SPACE</span>
        <h1>Everything important.<br/><span>Safely in one place.</span></h1>
        <p>A simple, secure space for your personal documents. Upload, organize and access your files whenever you need them.</p>
        <div className="trust-list"><div><CheckCircle2/> Private file access</div><div><CheckCircle2/> Secure password hashing</div><div><CheckCircle2/> Protected downloads</div></div>
      </div>
      <div className="story-footer">Built with React + FastAPI</div>
    </section>
    <section className="auth-panel">
      <div className="auth-card">
        <div className="mobile-brand brand"><div className="brand-icon"><ShieldCheck size={21}/></div> SecureVault</div>
        <div className="form-icon"><LockKeyhole size={23}/></div>
        <h2>{isRegister ? "Create your account" : "Welcome back"}</h2>
        <p className="muted">{isRegister ? "Get started with your private file space." : "Sign in to access your secure files."}</p>
        <form onSubmit={submit}>
          <label>Email address</label>
          <div className="input-wrap"><Mail size={18}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email"/></div>
          <label>Password</label>
          <div className="input-wrap"><LockKeyhole size={18}/><input type={show?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 10 characters" required minLength={10} autoComplete={isRegister?"new-password":"current-password"}/><button className="icon-button" type="button" onClick={()=>setShow(!show)} aria-label="Toggle password visibility">{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
          {error && <div className="error">{error}</div>}
          <button className="primary-btn full" disabled={busy}>{busy?"Please wait…":isRegister?"Create account":"Sign in"}</button>
        </form>
        <p className="switch-auth">{isRegister?"Already have an account?":"New to SecureVault?"} <Link to={isRegister?"/login":"/register"}>{isRegister?"Sign in":"Create an account"}</Link></p>
        <div className="form-note"><Shield size={15}/> Your files are private to your account.</div>
      </div>
    </section>
  </main>;
}

function Dashboard() {
  const [user, setUser] = useState(null);
  const [files, setFiles] = useState([]);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function logout() { localStorage.removeItem("securevault_token"); navigate("/login"); }
  async function refresh() {
    try {
      const [me, list] = await Promise.all([api.get("/api/auth/me"), api.get("/api/files")]);
      setUser(me.data); setFiles(list.data);
    } catch { logout(); }
  }
  useEffect(()=>{ refresh(); }, []);

  async function upload(e) {
    e.preventDefault(); if (!selected) return;
    setBusy(true); setMessage(""); setError("");
    const form = new FormData(); form.append("file", selected);
    try {
      await api.post("/api/files", form);
      setSelected(null); e.target.reset(); setMessage("Your file was uploaded successfully."); await refresh();
    } catch (err) { setError(err.response?.data?.detail || "Upload failed."); }
    finally { setBusy(false); }
  }
  async function download(file) {
    try {
      const response = await api.get(`/api/files/${file.id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const a = document.createElement("a"); a.href=url; a.download=file.original_name; a.click();
      URL.revokeObjectURL(url);
    } catch { setError("Could not download this file."); }
  }
  async function remove(file) {
    if (!window.confirm(`Delete ${file.original_name}?`)) return;
    try { await api.delete(`/api/files/${file.id}`); setMessage("File deleted."); await refresh(); }
    catch { setError("Could not delete this file."); }
  }
  const formatSize = n => n < 1024*1024 ? `${(n/1024).toFixed(1)} KB` : `${(n/1024/1024).toFixed(2)} MB`;
  const formatDate = s => new Date(s).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});

  return <div className="dashboard">
    <header className="topbar"><Link className="brand" to="/dashboard"><div className="brand-icon"><ShieldCheck size={22}/></div> SecureVault</Link><div className="top-actions"><span className="user-email">{user?.email}</span><button className="logout-btn" onClick={logout}><LogOut size={16}/> <span>Sign out</span></button></div></header>
    <main className="dash-main">
      <div className="welcome-row"><div><span className="eyebrow">YOUR PERSONAL WORKSPACE</span><h1>My documents</h1><p className="muted">Your important files, all in one secure place.</p></div><div className="secure-pill"><ShieldCheck size={16}/> Protected workspace</div></div>
      <section className="upload-card">
        <div className="section-heading"><div className="heading-icon"><UploadCloud size={20}/></div><div><h2>Upload a file</h2><p className="muted">Add a document to your private vault.</p></div></div>
        <form className="upload-form" onSubmit={upload}>
          <label className="file-picker"><input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt,.docx,.csv" onChange={e=>setSelected(e.target.files[0]||null)}/><UploadCloud size={22}/><span>{selected?selected.name:"Choose a file to upload"}</span><small>PDF, PNG, JPG, TXT, DOCX or CSV · Max 10 MB</small></label>
          <button className="primary-btn" disabled={!selected||busy}>{busy?"Uploading…":"Upload file"}</button>
        </form>
        {message&&<div className="success-msg">{message}</div>}{error&&<div className="error">{error}</div>}
      </section>
      <section className="files-section">
        <div className="files-heading"><div><h2>Your files <span className="count">{files.length}</span></h2><p className="muted">Only you can access the files in this list.</p></div></div>
        {files.length===0?<div className="empty-state"><div className="empty-icon"><FolderLock size={30}/></div><h3>Your vault is empty</h3><p>Upload your first document to get started.</p></div>:
          <div className="file-list">{files.map(file=><div className="file-row" key={file.id}><div className="file-icon"><FileText size={20}/></div><div className="file-info"><strong>{file.original_name}</strong><span>{formatSize(file.size)} · {formatDate(file.uploaded_at)}</span></div><div className="file-actions"><button onClick={()=>download(file)} title="Download" aria-label="Download"><Download size={18}/></button><button onClick={()=>remove(file)} title="Delete" aria-label="Delete" className="delete-action"><Trash2 size={18}/></button></div></div>)}</div>}
      </section>
      <div className="privacy-footer"><ShieldCheck size={16}/> Passwords are securely hashed. File endpoints require authentication and verify ownership.</div>
    </main>
  </div>;
}

export default function App() {
  return <Routes>
    <Route path="/login" element={<AuthPage mode="login"/>}/>
    <Route path="/register" element={<AuthPage mode="register"/>}/>
    <Route path="/dashboard" element={<Protected><Dashboard/></Protected>}/>
    <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
  </Routes>;
}
