import React, { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from "firebase/auth";
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, where } from "firebase/firestore";
import { auth, db, householdId } from "./firebase";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell } from "recharts";
import { ShoppingBasket, LayoutDashboard, ReceiptText, Plus, LogOut, Wallet, TrendingUp, CalendarDays, Trash2, X, Menu, Users, IndianRupee, ChevronDown } from "lucide-react";

const categories = ["Groceries", "Vegetables & Fruits", "Dairy", "Household", "Personal Care", "Snacks", "Medical", "Other"];
const colors = ["#2d7661","#e8a64b","#7c91c9","#bd7e9a","#86a66b","#d58d5b","#8d83b7","#a0a7a3"];
const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(n || 0);
const dateKey = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`; };
const prettyDate = d => new Date(d).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
const monthStart = new Date(new Date().getFullYear(),new Date().getMonth(),1);

function AuthScreen() {
  const [mode,setMode] = useState("login"), [name,setName] = useState(""), [email,setEmail] = useState(""), [password,setPassword] = useState("");
  const [error,setError] = useState(""), [busy,setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      if (!householdId) throw new Error("Household ID is missing. Add VITE_HOUSEHOLD_ID to your .env file.");
      if (mode==="signup") {
        const cred = await createUserWithEmailAndPassword(auth,email,password);
        await updateProfile(cred.user,{displayName:name.trim() || email.split("@")[0]});
      } else await signInWithEmailAndPassword(auth,email,password);
    } catch(err) { setError(err.message.replace("Firebase: ","")); }
    finally { setBusy(false); }
  }
  return <div className="auth-wrap"><div className="auth-card">
    <div className="brand-mark"><ShoppingBasket size={25}/></div><p className="eyebrow">YOUR HOUSEHOLD, IN SYNC</p>
    <h1>HomeSpend</h1><p className="muted">One simple place for everyone's daily shopping expenses.</p>
    <form onSubmit={submit}>
      {mode==="signup" && <label>Your name<input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Mom" required /></label>}
      <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required /></label>
      <label>Password<input type="password" minLength="6" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters" required /></label>
      {error && <div className="error">{error}</div>}
      <button className="primary full" disabled={busy}>{busy?"Please wait…":mode==="login"?"Sign in":"Create account"}</button>
    </form>
    <p className="switch-auth">{mode==="login"?"New to HomeSpend?":"Already have an account?"} <button onClick={()=>{setMode(mode==="login"?"signup":"login");setError("");}}>{mode==="login"?"Create account":"Sign in"}</button></p>
  </div></div>;
}

function App() {
  const [user,setUser] = useState(undefined), [expenses,setExpenses] = useState([]);
  const [page,setPage] = useState("dashboard"), [showAdd,setShowAdd] = useState(false), [mobileNav,setMobileNav] = useState(false);
  const [filter,setFilter] = useState("month"), [search,setSearch] = useState("");
  useEffect(()=>onAuthStateChanged(auth,setUser),[]);
  
useEffect(() => {
  if (!user || !householdId) return;

  const q = query(
    collection(db, "expenses"),
    where("householdId", "==", householdId)
  );

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const data = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data()
      }));

      // Sort newest first
      data.sort((a, b) =>
        b.date.localeCompare(a.date)
      );

      setExpenses(data);
      console.log("Expenses loaded:", data);
    },
    (error) => {
      console.error("Firestore loading error:", error);
    }
  );

  return () => unsubscribe();

}, [user]);

  const now = new Date(), today = dateKey(now);
  const thisMonth = expenses.filter(e=>e.date>=dateKey(monthStart) && e.date<=today);
  const todayExpenses = expenses.filter(e=>e.date===today);
  const totalMonth = thisMonth.reduce((s,e)=>s+Number(e.amount),0);
  const totalToday = todayExpenses.reduce((s,e)=>s+Number(e.amount),0);
  const people = new Set(expenses.map(e=>e.createdByName).filter(Boolean)).size;
  const categoryData = categories.map((name,i)=>({name,value:thisMonth.filter(e=>e.category===name).reduce((s,e)=>s+Number(e.amount),0),color:colors[i]})).filter(x=>x.value>0);
  const chartData = Array.from({length:7},(_,i)=>{
    const d=new Date(); d.setDate(d.getDate()-6+i); const key=dateKey(d);
    return {day:d.toLocaleDateString("en-IN",{weekday:"short"}),amount:expenses.filter(e=>e.date===key).reduce((s,e)=>s+Number(e.amount),0)};
  });
  const filtered = expenses.filter(e=>(filter==="all" || (filter==="today" ? e.date===today : filter==="month" ? e.date>=dateKey(monthStart) : e.date>=dateKey(new Date(Date.now()-6*86400000)))) && `${e.title} ${e.category} ${e.createdByName}`.toLowerCase().includes(search.toLowerCase()));
  if(user===undefined) return <div className="loading">Loading HomeSpend…</div>;
  if(!user) return <AuthScreen/>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?"open":""}`}>
      <div className="brand"><span className="brand-mark small"><ShoppingBasket size={20}/></span><span>HomeSpend<small>FAMILY SPACE</small></span><button className="close-nav" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="household-pill"><Users size={15}/> Shared household</div>
      <p className="nav-label">WORKSPACE</p>
      <button className={`nav-item ${page==="dashboard"?"active":""}`} onClick={()=>{setPage("dashboard");setMobileNav(false)}}><LayoutDashboard size={18}/> Dashboard</button>
      <button className={`nav-item ${page==="expenses"?"active":""}`} onClick={()=>{setPage("expenses");setMobileNav(false)}}><ReceiptText size={18}/> All expenses</button>
      <div className="sidebar-bottom"><div className="profile"><div className="avatar">{(user.displayName||user.email||"U")[0].toUpperCase()}</div><div className="profile-text"><b>{user.displayName||"Family member"}</b><small>{user.email}</small></div><button className="icon-btn" title="Sign out" onClick={()=>signOut(auth)}><LogOut size={17}/></button></div></div>
    </aside>
    {mobileNav && <div className="scrim" onClick={()=>setMobileNav(false)} />}
    <main className="main">
      <header className="topbar"><button className="menu-btn" onClick={()=>setMobileNav(true)}><Menu/></button><div><p className="eyebrow">HOUSEHOLD FINANCES</p><h2>{page==="dashboard"?"Overview":"Expense history"}</h2></div><button className="primary add-top" onClick={()=>setShowAdd(true)}><Plus size={18}/> Add expense</button></header>
      {page==="dashboard" ? <div className="content">
        <div className="welcome-row"><div><h1>Your home, at a glance.</h1><p className="muted">Here's what your family has spent so far this month.</p></div><div className="date-chip"><CalendarDays size={16}/>{now.toLocaleDateString("en-IN",{month:"long",year:"numeric"})}</div></div>
        <section className="stats-grid">
          <Stat icon={<Wallet/>} label="Spent this month" value={money(totalMonth)} note={`${thisMonth.length} purchases recorded`} />
          <Stat icon={<IndianRupee/>} label="Spent today" value={money(totalToday)} note={`${todayExpenses.length} purchases today`} />
          <Stat icon={<ReceiptText/>} label="Total purchases" value={String(thisMonth.length)} note="This month" />
          <Stat icon={<Users/>} label="Family contributors" value={String(people)} note="People who have logged expenses" />
        </section>
        <section className="dashboard-grid">
          <div className="panel trend-panel"><div className="panel-head"><div><h3>Spending trend</h3><p className="muted">Daily spend · last 7 days</p></div><span className="panel-icon"><TrendingUp size={18}/></span></div>
            <div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{top:12,right:8,left:-18,bottom:0}}><defs><linearGradient id="fillSpend" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2d7661" stopOpacity={0.22}/><stop offset="95%" stopColor="#2d7661" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0ed"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:"#89938d",fontSize:12}}/><YAxis axisLine={false} tickLine={false} tick={{fill:"#89938d",fontSize:11}} tickFormatter={v=>v>=1000?`₹${v/1000}k`:`₹${v}`}/><Tooltip formatter={v=>money(v)} contentStyle={{borderRadius:12,border:"1px solid #e8ece8"}}/><Area type="monotone" dataKey="amount" stroke="#2d7661" strokeWidth={2.5} fill="url(#fillSpend)"/></AreaChart></ResponsiveContainer></div>
          </div>
          <div className="panel category-panel"><div className="panel-head"><div><h3>Where it goes</h3><p className="muted">Category breakdown · this month</p></div></div>
            {categoryData.length ? <><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={57} outerRadius={82} paddingAngle={3} stroke="none">{categoryData.map((x,i)=><Cell key={i} fill={x.color}/>)}</Pie><Tooltip formatter={v=>money(v)}/></PieChart></ResponsiveContainer><div className="donut-center"><b>{money(totalMonth)}</b><small>Total</small></div></div><div className="legend">{categoryData.slice(0,5).map(x=><div className="legend-row" key={x.name}><span><i style={{background:x.color}}/>{x.name}</span><b>{money(x.value)}</b></div>)}</div></> : <Empty text="Add expenses to see your category breakdown."/>}
          </div>
        </section>
        <section className="panel recent-panel"><div className="panel-head"><div><h3>Recent expenses</h3><p className="muted">Latest purchases from your family</p></div><button className="text-btn" onClick={()=>setPage("expenses")}>View all <span>→</span></button></div><ExpenseRows items={expenses.slice(0,5)} onDelete={removeExpense}/></section>
      </div> : <div className="content"><div className="list-toolbar"><div><h1>Every purchase, together.</h1><p className="muted">A shared record of your household spending.</p></div><div className="filters"><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="month">This month</option><option value="today">Today</option><option value="week">Last 7 days</option><option value="all">All time</option></select><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search expenses…"/></div></div><div className="panel table-panel"><div className="table-summary"><span>{filtered.length} expenses</span><b>{money(filtered.reduce((s,e)=>s+Number(e.amount),0))}</b></div><ExpenseRows items={filtered} onDelete={removeExpense}/></div></div>}
    </main>
    {showAdd && <AddModal user={user} onClose={()=>setShowAdd(false)} onSave={async data=>{await addDoc(collection(db, "expenses"), {...data,
  householdId,
  createdBy: user.uid,
  createdByName: user.displayName || user.email.split("@")[0],
  createdAt: serverTimestamp()
});setShowAdd(false)}}/>}
  </div>;

  async function removeExpense(id) { if(window.confirm("Delete this expense?")) await deleteDoc(doc(db,"expenses",id)); }
}

function Stat({icon,label,value,note}) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{note}</small></div>; }
function Empty({text}) { return <div className="empty"><span>✳</span><p>{text}</p></div>; }
function ExpenseRows({items,onDelete}) {
  if(!items.length) return <Empty text="No expenses yet. Add your first household purchase!"/>;
  return <div className="expense-list">{items.map(e=><div className="expense-row" key={e.id}><div className="category-dot" style={{background:colors[categories.indexOf(e.category)]||colors[7]}}><ShoppingBasket size={17}/></div><div className="expense-info"><b>{e.title}</b><small>{e.category} · {e.createdByName||"Family"} · {prettyDate(e.date)}</small></div><strong className="expense-amount">{money(e.amount)}</strong><button className="delete-btn" title="Delete expense" onClick={()=>onDelete(e.id)}><Trash2 size={16}/></button></div>)}</div>;
}
function AddModal({user,onClose,onSave}) {
  const [title,setTitle]=useState(""),[amount,setAmount]=useState(""),[category,setCategory]=useState("Groceries"),[date,setDate]=useState(dateKey(new Date())),[note,setNote]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
  async function submit(e){e.preventDefault();setError("");if(Number(amount)<=0){setError("Enter an amount greater than zero.");return;}setBusy(true);try{await onSave({title:title.trim(),amount:Number(amount),category,date,note:note.trim()})}catch(err){setError(err.message)}finally{setBusy(false)}}
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal"><div className="modal-head"><div><p className="eyebrow">NEW PURCHASE</p><h2>Add an expense</h2></div><button className="icon-btn" onClick={onClose}><X/></button></div><form onSubmit={submit}>
    <label>What did you buy?<input autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Monthly groceries" maxLength="100" required/></label>
    <div className="form-two"><label>Amount (₹)<input type="number" min="1" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0" required/></label><label>Date<input type="date" value={date} onChange={e=>setDate(e.target.value)} required/></label></div>
    <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Note (optional)<textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Add a small note…" rows="2"/></label>
    {error&&<div className="error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" disabled={busy}>{busy?"Saving…":"Save expense"}</button></div>
  </form></div></div>;
}
export default App;
