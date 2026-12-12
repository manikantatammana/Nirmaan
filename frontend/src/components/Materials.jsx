import { useEffect, useState } from "react";
import {
  Package,
  Plus,
  ArrowDownToLine,
  ArrowUpFromLine,
  AlertTriangle,
  History,
  X
} from "lucide-react";

import api, { getErrorMessage } from "../services/api";
import "../styles/operations.css";

export default function Materials({ projectId, role }) {
  const [materials, setMaterials] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isEngineer = role === "engineer";
  const canManage = role !== "owner";

  function today() {
    return new Date().toLocaleDateString("en-CA");
  }

  async function loadMaterials() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get(
        `/materials/${projectId}`
      );

      setMaterials(response.data);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMaterials();
  }, [projectId]);

  function openModal(type, material = null) {
    setSelected(material);
    setModal(type);
    setFormError("");
    setSuccess("");

    setForm({
      name: "",
      unit: "",
      unit_cost: "",
      reorder_level: "",
      quantity: "",
      date: today()
    });
  }

  function changeField(event) {
    setForm(previous => ({
      ...previous,
      [event.target.name]: event.target.value
    }));
  }

  async function saveMaterial(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");

    try {
      if (modal === "add") {
        await api.post(`/materials/${projectId}`, {
          name: form.name,
          unit: form.unit,
          unit_cost: form.unit_cost,
          reorder_level: form.reorder_level
        });
      } else {
        await api.post(
          `/materials/${selected.id}/transactions`,
          {
            type: modal,
            quantity: form.quantity,
            date: form.date
          }
        );
      }

      setModal(null);
      setSuccess("Material information updated successfully.");
      await loadMaterials();

    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function showHistory(material) {
    openModal("history", material);
    setTransactions([]);
    setSaving(true);

    try {
      const response = await api.get(
        `/materials/${material.id}/transactions`
      );

      setTransactions(response.data);
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const filteredMaterials = materials.filter(material =>
    material.name.toLowerCase().includes(search.toLowerCase())
  );

  const lowStockCount = materials.filter(
    material => material.low_stock
  ).length;

  const titles = {
    add: "Add material",
    received: "Receive stock",
    used: "Use stock",
    history: "Transaction history"
  };

  return (
    <section className="operations-page">

      <div className="section-title">
        <div>
          <p className="workspace-eyebrow">
            INVENTORY MANAGEMENT
          </p>
          <h1>Materials</h1>
          <p className="muted">
            Track construction materials and stock movements.
          </p>
        </div>

        {isEngineer && (
          <button
            className="action-button"
            onClick={() => openModal("add")}
          >
            <Plus size={18} /> Add material
          </button>
        )}
      </div>

      {error && (
        <div className="workspace-error">{error}</div>
      )}

      {success && (
        <div className="workspace-success">{success}</div>
      )}

      {loading ? (
        <p className="muted">Loading materials...</p>
      ) : !error && (
        <>
          <div className="attendance-summary">

            <div className="operation-summary">
              <Package size={24} />
              <div>
                <p>Total materials</p>
                <h2>{materials.length}</h2>
              </div>
            </div>

            <div className="operation-summary">
              <AlertTriangle size={24} />
              <div>
                <p>Low stock</p>
                <h2>{lowStockCount}</h2>
              </div>
            </div>

          </div>

          <input
            className="operation-search"
            placeholder="Search materials..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <div className="material-grid">

            {filteredMaterials.map(material => (
              <article
                className="material-card"
                key={material.id}
              >

                <div className="material-card-header">
                  <div className="material-icon">
                    <Package size={24} />
                  </div>

                  <span
                    className={`attendance-status ${
                      material.low_stock ? "absent" : "present"
                    }`}
                  >
                    {material.low_stock
                      ? "Low stock"
                      : "In stock"}
                  </span>
                </div>

                <h2>{material.name}</h2>

                <p className="muted">Available stock</p>

                <div className="material-stock">
                  {Number(material.stock).toLocaleString("en-IN")}
                  <span> {material.unit}</span>
                </div>

                <div className="expense-row">
                  <span>Reorder level</span>
                  <strong>
                    {material.reorder_level} {material.unit}
                  </strong>
                </div>

                {role !== "supervisor" && (
                  <div className="expense-row">
                    <span>Unit cost</span>
                    <strong>
                      ₹{Number(material.unit_cost)
                        .toLocaleString("en-IN")}
                    </strong>
                  </div>
                )}

                {canManage && (
                  <div className="material-actions">

                    <button
                      className="present-button"
                      onClick={() =>
                        openModal("received", material)
                      }
                    >
                      <ArrowDownToLine size={16} />
                      Receive
                    </button>

                    <button
                      className="absent-button"
                      disabled={Number(material.stock) <= 0}
                      onClick={() =>
                        openModal("used", material)
                      }
                    >
                      <ArrowUpFromLine size={16} />
                      Use stock
                    </button>

                  </div>
                )}

                <button
                  className="material-history"
                  onClick={() => showHistory(material)}
                >
                  <History size={16} />
                  Transaction history
                </button>

              </article>
            ))}

          </div>

          {filteredMaterials.length === 0 && (
            <div className="empty-state">
              <Package size={40} />
              <h3>No materials found</h3>
            </div>
          )}

        </>
      )}

      {modal && (
        <div className="modal-overlay">

          <section className="workspace-modal">

            <div className="section-title">
              <h2>{titles[modal]}</h2>

              <button
                className="icon-button"
                disabled={saving}
                onClick={() => setModal(null)}
              >
                <X size={22} />
              </button>
            </div>

            {selected && (
              <p className="muted">{selected.name}</p>
            )}

            {formError && (
              <div className="workspace-error">
                {formError}
              </div>
            )}

            {modal === "history" ? (
              <div className="material-transactions">

                {saving ? (
                  <p>Loading transactions...</p>
                ) : !formError && (
                  <>
                    {transactions.map(transaction => (
                      <div
                        className="expense-row"
                        key={transaction.id}
                      >
                        <div>
                          <strong>{transaction.type}</strong>
                          <p className="muted">
                            {transaction.date}
                          </p>
                        </div>

                        <div>
                          <strong>
                            {transaction.type === "received"
                              ? "+" : "-"}
                            {transaction.quantity} {selected.unit}
                          </strong>

                          {role !== "supervisor" && (
                            <p className="muted">
                              ₹{Number(transaction.cost)
                                .toLocaleString("en-IN")}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}

                    {transactions.length === 0 && (
                      <p className="muted">
                        No transactions recorded.
                      </p>
                    )}
                  </>
                )}

              </div>
            ) : (
              <form
                className="workspace-form"
                onSubmit={saveMaterial}
              >

                {modal === "add" ? (
                  <>
                    <label>
                      Material name
                      <input
                        name="name"
                        value={form.name}
                        onChange={changeField}
                        placeholder="Cement"
                        maxLength={100}
                        required
                      />
                    </label>

                    <label>
                      Unit
                      <input
                        name="unit"
                        value={form.unit}
                        onChange={changeField}
                        placeholder="Bags, kg, tonnes..."
                        maxLength={30}
                        required
                      />
                    </label>

                    <label>
                      Unit cost (INR)
                      <input
                        type="number"
                        name="unit_cost"
                        min="0"
                        step="0.01"
                        value={form.unit_cost}
                        onChange={changeField}
                        required
                      />
                    </label>

                    <label>
                      Reorder level
                      <input
                        type="number"
                        name="reorder_level"
                        min="0"
                        step="0.01"
                        value={form.reorder_level}
                        onChange={changeField}
                        required
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <p className="muted">
                      Available: {selected.stock} {selected.unit}
                    </p>

                    <label>
                      Quantity ({selected.unit})
                      <input
                        type="number"
                        name="quantity"
                        min="0.01"
                        max={
                          modal === "used"
                            ? Number(selected.stock)
                            : undefined
                        }
                        step="0.01"
                        value={form.quantity}
                        onChange={changeField}
                        required
                      />
                    </label>

                    <label>
                      Transaction date
                      <input
                        type="date"
                        name="date"
                        max={today()}
                        value={form.date}
                        onChange={changeField}
                        required
                      />
                    </label>
                  </>
                )}

                <button
                  className="action-button"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? "Saving..." : titles[modal]}
                </button>

              </form>
            )}

          </section>

        </div>
      )}

    </section>
  );
}