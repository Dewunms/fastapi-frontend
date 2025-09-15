// src/App.jsx
import { useState } from "react";

// Your FastAPI base URL
const API = "http://127.0.0.1:8000";

export default function App() {
  // ------------- AUTH STATE -------------
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [token, setToken] = useState("");

  // ------------- UI/ERROR STATE -------------
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ------------- ITEMS STATE -------------
  const [items, setItems] = useState([]);

  // ------------- CREATE FORM STATE -------------
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newQty, setNewQty] = useState("");

  // ------------- UPDATE FORM STATE -------------
  const [editId, setEditId] = useState("");
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editQty, setEditQty] = useState("");

  // ------------- DELETE FORM STATE -------------
  const [deleteId, setDeleteId] = useState("");

  // ======= AUTH: POST /token (form-encoded) =======
  async function login() {
    setError("");
    setLoading(true);
    try {
      const form = new URLSearchParams();
      form.append("username", username);
      form.append("password", password);

      const res = await fetch(`${API}/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || `Login failed (status ${res.status})`);
      }

      const data = await res.json(); // { access_token, token_type }
      setToken(data.access_token);
      alert("✅ Logged in! Token saved.");
    } catch (e) {
      setError(e.message);
      setToken("");
    } finally {
      setLoading(false);
    }
  }

  // ======= READ: GET /items =======
  async function loadItems() {
    setError("");
    try {
      const res = await fetch(`${API}/items`);
      if (!res.ok) throw new Error(`Failed to load items (status ${res.status})`);
      const data = await res.json();
      setItems(data);
    } catch (e) {
      setError(e.message);
    }
  }

  // ======= CREATE: POST /items (needs token) =======
  async function createItem() {
    if (!token) { setError("You must login first!"); return; }
    setError("");

    // front-end validation to match FastAPI rules
    if (!newName || newName.length < 2) { setError("Name must be at least 2 characters."); return; }
    const priceNum = parseFloat(newPrice);
    const qtyNum = parseInt(newQty || "0", 10);
    if (!(priceNum > 0)) { setError("Price must be greater than 0."); return; }
    if (qtyNum < 0) { setError("Quantity cannot be negative."); return; }

    try {
      // Your backend currently requires `id` in POST body (Pydantic Item includes id).
      // We generate a unique one. If you later switch to auto-ID, remove this field.
      const payload = {
        id: Date.now(),
        name: newName,
        description: newDesc || null,
        price: priceNum,
        quantity: qtyNum,
      };

      const res = await fetch(`${API}/items`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || `Failed to create item (status ${res.status})`);
      }

      const created = await res.json();
      setItems((prev) => [...prev, created]);
      setNewName(""); setNewDesc(""); setNewPrice(""); setNewQty("");
      alert("✅ Item created!");
    } catch (e) {
      setError(e.message);
    }
  }

  // ======= UPDATE: PUT /items/{id} (needs token) =======
  async function updateItem() {
    if (!token) { setError("You must login first!"); return; }
    setError("");

    const idNum = parseInt(editId, 10);
    if (!idNum) { setError("Please enter a valid numeric ID to update."); return; }

    if (!editName || editName.length < 2) { setError("Name must be at least 2 characters."); return; }
    const priceNum = parseFloat(editPrice);
    const qtyNum = parseInt(editQty || "0", 10);
    if (!(priceNum > 0)) { setError("Price must be greater than 0."); return; }
    if (qtyNum < 0) { setError("Quantity cannot be negative."); return; }

    try {
      const payload = {
        id: idNum,
        name: editName,
        description: editDesc || null,
        price: priceNum,
        quantity: qtyNum,
      };

      const res = await fetch(`${API}/items/${idNum}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || `Failed to update (status ${res.status})`);
      }

      const updated = await res.json();
      setItems((prev) => prev.map((it) => (it.id === idNum ? updated : it)));
      alert("✅ Item updated!");
    } catch (e) {
      setError(e.message);
    }
  }

  // ======= DELETE: DELETE /items/{id} (needs token) =======
  async function deleteItem() {
    if (!token) { setError("You must login first!"); return; }
    setError("");

    const idNum = parseInt(deleteId, 10);
    if (!idNum) { setError("Please enter a valid numeric ID to delete."); return; }

    try {
      const res = await fetch(`${API}/items/${idNum}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 204) {
        setItems((prev) => prev.filter((it) => it.id !== idNum));
        alert("🗑️ Item deleted!");
        return;
      }

      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail || `Failed to delete (status ${res.status})`);
    } catch (e) {
      setError(e.message);
    }
  }

  // ======= UI =======
  const card = { border: "1px solid #555", borderRadius: 8, padding: 12, marginBottom: 16 };

  return (
    <div style={{ padding: 24, fontFamily: "system-ui, sans-serif", maxWidth: 640, margin: "0 auto", color: "#eee", background: "#222", minHeight: "100vh" }}>
      <h1>FastAPI + React</h1>

      {/* LOGIN */}
      <section style={card}>
        <h2>1) Login to get a token</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8 }}>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="username" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="password" />
          <button onClick={login} disabled={loading}>{loading ? "Logging in..." : "Login"}</button>
        </div>
        {!!error && <div style={{ background: "#a33", padding: 8, borderRadius: 6, marginTop: 10 }}>{error}</div>}
        <div style={{ marginTop: 10, fontSize: 13 }}>Token: {token ? token.slice(0, 36) + "…" : "(none yet)"}</div>
      </section>

      {/* READ */}
      <section style={card}>
        <h2>2) Load Items</h2>
        <button onClick={loadItems}>Load Items</button>
        <ul style={{ marginTop: 10 }}>
          {items.map((it) => (
            <li key={it.id}>
              <strong>{it.name}</strong> — ${it.price} (qty: {it.quantity}) [id: {it.id}]
            </li>
          ))}
        </ul>
      </section>

      {/* CREATE */}
      <section style={card}>
        <h2>3) Create Item (needs login)</h2>
        <div style={{ display: "grid", gap: 8 }}>
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Name (min 2 chars)" />
          <input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Description (optional)" />
          <input value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="Price (> 0)" type="number" />
          <input value={newQty} onChange={(e) => setNewQty(e.target.value)} placeholder="Quantity (>= 0)" type="number" />
          <button onClick={createItem}>Create Item</button>
        </div>
      </section>

      {/* UPDATE */}
      <section style={card}>
        <h2>4) Update Item (needs login)</h2>
        <div style={{ display: "grid", gap: 8 }}>
          <input value={editId} onChange={(e) => setEditId(e.target.value)} placeholder="ID of item to update" />
          <input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="New name (min 2 chars)" />
          <input value={editDesc} onChange={(e) => setEditDesc(e.target.value)} placeholder="New description (optional)" />
          <input value={editPrice} onChange={(e) => setEditPrice(e.target.value)} placeholder="New price (> 0)" type="number" />
          <input value={editQty} onChange={(e) => setEditQty(e.target.value)} placeholder="New quantity (>= 0)" type="number" />
          <button onClick={updateItem}>Update Item</button>
        </div>
      </section>

      {/* DELETE */}
      <section style={card}>
        <h2>5) Delete Item (needs login)</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, maxWidth: 360 }}>
          <input value={deleteId} onChange={(e) => setDeleteId(e.target.value)} placeholder="ID to delete" />
          <button onClick={deleteItem}>Delete</button>
        </div>
      </section>
    </div>
  );
}
