import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

export default function CreateRequisition({ API, token }) {
  const headers = { Authorization: `Bearer ${token}` };

  // ── Form State ─────────────────────────────────────────
  const [form, setForm] = useState({
    cc_number: '', cc_name: '', region: '', department: '', division: '', section: '',
    budget_category_id: '', budget_line_id: '', budget_allocation_id: '',
    unspc_code: '', unspsc_description: '', item_description: '',
    stock_type: '', procurement_type: '', procurement_category: '',
    procurement_method: '', preference_reservation: 'No',
    agpo_reservation: 'No', agpo_details: '',
    quantity: '', uom: '', unit_cost: '',
    requester_name: '', delivery_location: '', quarter: 'Q1',
  });

  // ── UI State ───────────────────────────────────────────
  const [categories, setCategories]         = useState([]);
  const [budgetLines, setBudgetLines]       = useState([]);
  const [budget, setBudget]                 = useState(null);
  const [ccResults, setCcResults]           = useState([]);
  const [unspscResults, setUnspscResults]   = useState([]);
  const [pendingItems, setPendingItems]     = useState([]);
  const [success, setSuccess]               = useState('');
  const [error, setError]                   = useState('');
  const [loading, setLoading]               = useState(false);
  const [ccQuery, setCcQuery]               = useState('');
  const [unspscQuery, setUnspscQuery]       = useState('');
  const [showCcDrop, setShowCcDrop]         = useState(false);
  const [showUnspscDrop, setShowUnspscDrop] = useState(false);
  const [step, setStep]                     = useState(1); // 1-5 sections

  const totalCost = (parseFloat(form.quantity) || 0) * (parseFloat(form.unit_cost) || 0);

  // ── Load Categories ────────────────────────────────────
  useEffect(() => {
    axios.get(`${API}/budgets/categories`, { headers })
      .then(r => setCategories(r.data.data || []))
      .catch(() => {
        // Fallback hardcoded categories
        setCategories([
          { id: 10, category_name: 'Normal Recurrent', category_code: 'NR', has_budget_lines: 0 },
          { id: 11, category_name: 'Small R&M', category_code: 'SRM', has_budget_lines: 0 },
          { id: 12, category_name: 'Major R&M', category_code: 'MRM', has_budget_lines: 1 },
        ]);
      });
  }, []);

  // ── Cost Center Search ─────────────────────────────────
  useEffect(() => {
    if (ccQuery.length < 2) { setCcResults([]); return; }
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get(`${API}/cost-centers?q=${ccQuery}`);
        setCcResults(res.data.data || []);
        setShowCcDrop(true);
      } catch (e) {}
    }, 300);
    return () => clearTimeout(timer);
  }, [ccQuery]);

  // ── UNSPSC Search ──────────────────────────────────────
  useEffect(() => {
    if (unspscQuery.length < 2) { setUnspscResults([]); return; }
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get(`${API}/unspsc?q=${unspscQuery}`);
        setUnspscResults(res.data.data || []);
        setShowUnspscDrop(true);
      } catch (e) {}
    }, 300);
    return () => clearTimeout(timer);
  }, [unspscQuery]);

  // ── Budget Lines when category changes ─────────────────
  useEffect(() => {
    if (!form.budget_category_id) { setBudgetLines([]); return; }
    const cat = categories.find(c => c.id === parseInt(form.budget_category_id));
    if (cat?.has_budget_lines) {
      axios.get(`${API}/budgets/lines?category_id=${form.budget_category_id}`, { headers })
        .then(r => setBudgetLines(r.data.data || []))
        .catch(() => setBudgetLines([]));
    } else {
      setBudgetLines([]);
      fetchBudget(form.budget_category_id, null);
    }
  }, [form.budget_category_id]);

  // ── Fetch Budget ───────────────────────────────────────
  async function fetchBudget(catId, lineId) {
    if (!form.cc_number || !catId) return;
    try {
      const params = { cc: form.cc_number, category_id: catId };
      if (lineId) params.line_id = lineId;
      const res = await axios.get(`${API}/budgets`, { headers, params });
      setBudget(res.data.data);
      if (res.data.data) {
        setForm(f => ({ ...f, budget_allocation_id: res.data.data.id }));
      }
    } catch (e) { setBudget(null); }
  }

  function selectCC(cc) {
    setForm(f => ({
      ...f,
      cc_number:  cc.cc_number,
      cc_name:    cc.cc_name,
      region:     cc.region || '',
      department: cc.department || '',
      division:   cc.division || '',
      section:    cc.section || '',
    }));
    setCcQuery(cc.cc_number + ' — ' + cc.cc_name);
    setShowCcDrop(false);
    setCcResults([]);
  }

  function selectUnspsc(item) {
    setForm(f => ({ ...f, unspc_code: item.unspsc_code, unspsc_description: item.item_description }));
    setUnspscQuery(item.unspsc_code + ' — ' + item.item_description);
    setShowUnspscDrop(false);
    setUnspscResults([]);
  }

  function update(field, value) {
    setForm(f => ({ ...f, [field]: value }));
  }

  // ── Add Item to Queue ──────────────────────────────────
  function addItem() {
    if (!form.cc_number)          return setError('Please select a cost center.');
    if (!form.item_description)   return setError('Please enter item description.');
    if (!form.budget_category_id) return setError('Please select budget category.');
    if (!form.quantity || parseFloat(form.quantity) <= 0) return setError('Please enter valid quantity.');
    if (!form.unit_cost || parseFloat(form.unit_cost) <= 0) return setError('Please enter valid unit cost.');
    if (!form.requester_name)     return setError('Please enter user responsible.');
    if (!form.delivery_location)  return setError('Please enter delivery location.');

    setError('');
    setPendingItems(prev => [...prev, { ...form, total_cost: totalCost }]);

    // Reset item-specific fields only
    setForm(f => ({
      ...f,
      unspc_code: '', unspsc_description: '', item_description: '',
      stock_type: '', procurement_type: '', procurement_category: '',
      procurement_method: '', quantity: '', uom: '', unit_cost: '',
      budget_category_id: '', budget_line_id: '', budget_allocation_id: '',
      agpo_details: '', preference_reservation: 'No', agpo_reservation: 'No',
    }));
    setUnspscQuery('');
    setBudget(null);
    setBudgetLines([]);
    setSuccess(`✅ Item ${pendingItems.length + 1} added! Fill in the next item or submit all.`);
    setTimeout(() => setSuccess(''), 4000);
  }

  function removeItem(index) {
    setPendingItems(prev => prev.filter((_, i) => i !== index));
  }

  // ── Submit ─────────────────────────────────────────────
  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Build items array — pending + current form
      const currentItem = {
        cc_number:              form.cc_number,
        item_description:       form.item_description,
        unspc_code:             form.unspc_code,
        unspsc_description:     form.unspsc_description,
        stock_type:             form.stock_type,
        procurement_type:       form.procurement_type,
        procurement_category:   form.procurement_category,
        procurement_method:     form.procurement_method,
        quantity:               parseFloat(form.quantity),
        uom:                    form.uom,
        unit_cost:              parseFloat(form.unit_cost),
        budget_allocation_id:   form.budget_allocation_id || null,
        budget_category_id:     form.budget_category_id,
        budget_line_id:         form.budget_line_id || null,
        preference_reservation: form.preference_reservation,
        agpo_reservation:       form.agpo_reservation,
        agpo_details:           form.agpo_details,
        requester_name:         form.requester_name,
        delivery_location:      form.delivery_location,
        quarter:                form.quarter,
      };

      const allItems = [...pendingItems.map(item => ({
        cc_number:              item.cc_number,
        item_description:       item.item_description,
        unspc_code:             item.unspc_code,
        unspsc_description:     item.unspsc_description,
        stock_type:             item.stock_type,
        procurement_type:       item.procurement_type,
        procurement_category:   item.procurement_category,
        procurement_method:     item.procurement_method,
        quantity:               parseFloat(item.quantity),
        uom:                    item.uom,
        unit_cost:              parseFloat(item.unit_cost),
        budget_allocation_id:   item.budget_allocation_id || null,
        budget_category_id:     item.budget_category_id,
        budget_line_id:         item.budget_line_id || null,
        preference_reservation: item.preference_reservation,
        agpo_reservation:       item.agpo_reservation,
        agpo_details:           item.agpo_details,
        requester_name:         item.requester_name,
        delivery_location:      item.delivery_location,
        quarter:                item.quarter,
      })), currentItem];

      const res = await axios.post(`${API}/requisitions`,
        { status: 'submitted', items: allItems },
        { headers }
      );

      const created = res.data.data.created;
      const numbers = created.map(r => r.requisition_number).join(', ');
      setSuccess(`✅ ${created.length} requisition(s) submitted successfully! ${numbers}`);
      setPendingItems([]);

      // Reset entire form
      setForm({
        cc_number: '', cc_name: '', region: '', department: '', division: '', section: '',
        budget_category_id: '', budget_line_id: '', budget_allocation_id: '',
        unspc_code: '', unspsc_description: '', item_description: '',
        stock_type: '', procurement_type: '', procurement_category: '',
        procurement_method: '', preference_reservation: 'No',
        agpo_reservation: 'No', agpo_details: '',
        quantity: '', uom: '', unit_cost: '',
        requester_name: '', delivery_location: '', quarter: 'Q1',
      });
      setCcQuery('');
      setUnspscQuery('');
      setBudget(null);

    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  // ── Styles ─────────────────────────────────────────────
  const S = {
    card:    { background: 'white', borderRadius: 12, border: '1px solid #e2e8f0', padding: 24, marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' },
    title:   { fontSize: 14, fontWeight: 700, color: '#2563eb', marginBottom: 20, paddingBottom: 10, borderBottom: '2px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 8 },
    grid:    { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 },
    group:   { display: 'flex', flexDirection: 'column', gap: 6 },
    label:   { fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.5px' },
    input:   { padding: '10px 14px', border: '2px solid #e2e8f0', borderRadius: 8, fontSize: 13, fontFamily: 'Arial', outline: 'none', width: '100%', boxSizing: 'border-box' },
    select:  { padding: '10px 14px', border: '2px solid #e2e8f0', borderRadius: 8, fontSize: 13, fontFamily: 'Arial', outline: 'none', width: '100%', background: 'white' },
    readonly:{ padding: '10px 14px', border: '2px solid #e2e8f0', borderRadius: 8, fontSize: 13, background: '#f8fafc', color: '#6b7280', width: '100%', boxSizing: 'border-box' },
    drop:    { position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', border: '2px solid #e2e8f0', borderRadius: 8, zIndex: 100, maxHeight: 240, overflowY: 'auto', boxShadow: '0 8px 24px rgba(0,0,0,0.1)', marginTop: 2 },
    dropItem:{ padding: '10px 14px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9', fontSize: 13 },
    btn:     { padding: '11px 24px', borderRadius: 8, border: 'none', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'Arial' },
    req:     { color: '#dc2626' },
  };

  return (
    <div style={{ padding: 32, maxWidth: 1000, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f2057', margin: 0 }}>
          📋 Create Requisition
        </h1>
        <p style={{ color: '#6b7280', margin: '4px 0 0', fontSize: 14 }}>
          Fill in the details below. You can add multiple items before submitting.
        </p>
      </div>

      {/* Alerts */}
      {success && (
        <div style={{ background: '#d1fae5', color: '#065f46', padding: '14px 18px', borderRadius: 10, marginBottom: 20, borderLeft: '4px solid #10b981', fontSize: 13 }}>
          {success}
        </div>
      )}
      {error && (
        <div style={{ background: '#fee2e2', color: '#991b1b', padding: '14px 18px', borderRadius: 10, marginBottom: 20, borderLeft: '4px solid #dc2626', fontSize: 13 }}>
          ✗ {error}
        </div>
      )}

      {/* Pending Items */}
      {pendingItems.length > 0 && (
        <div style={{ ...S.card, borderColor: '#10b981', background: '#f0fdf4' }}>
          <div style={{ fontWeight: 700, color: '#065f46', marginBottom: 12, fontSize: 14 }}>
            📦 Queued Items ({pendingItems.length})
          </div>
          {pendingItems.map((item, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: 'white', borderRadius: 8, padding: '12px 16px',
              border: '1px solid #a7f3d0', marginBottom: 8
            }}>
              <div>
                <div style={{ fontWeight: 700, color: '#065f46', fontSize: 13 }}>
                  Item {i + 1}: {item.item_description?.substring(0, 50)}...
                </div>
                <div style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>
                  CC: {item.cc_number} | Qty: {item.quantity} {item.uom} | Unit: KES {parseFloat(item.unit_cost).toLocaleString()}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ fontWeight: 700, color: '#065f46', fontSize: 15 }}>
                  KES {item.total_cost.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                </div>
                <button onClick={() => removeItem(i)} style={{
                  background: '#fee2e2', color: '#991b1b', border: 'none',
                  borderRadius: 6, padding: '5px 10px', cursor: 'pointer', fontSize: 12, fontWeight: 700
                }}>✕</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit}>

        {/* Section 1 — Cost Center */}
        <div style={S.card}>
          <div style={S.title}>1️⃣ Cost Center Information</div>
          <div style={S.grid}>
            <div style={{ ...S.group, position: 'relative', gridColumn: '1 / -1' }}>
              <label style={S.label}>Cost Centre Number <span style={S.req}>*</span></label>
              <input
                style={S.input}
                placeholder="Type to search cost center..."
                value={ccQuery}
                onChange={e => { setCcQuery(e.target.value); setShowCcDrop(true); }}
                onBlur={() => setTimeout(() => setShowCcDrop(false), 200)}
              />
              {showCcDrop && ccResults.length > 0 && (
                <div style={S.drop}>
                  {ccResults.map(cc => (
                    <div key={cc.cc_number} style={S.dropItem}
                      onMouseDown={() => selectCC(cc)}
                      onMouseEnter={e => e.target.style.background = '#f0f9ff'}
                      onMouseLeave={e => e.target.style.background = 'white'}>
                      <strong>{cc.cc_number}</strong> — {cc.cc_name}
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{cc.department}</div>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ fontSize: 11, color: '#6b7280' }}>Start typing cost center number or name</div>
            </div>
            {[
              ['cc_name', 'Cost Centre Description'],
              ['region', 'Region'],
              ['department', 'Department'],
              ['division', 'Division'],
              ['section', 'Section'],
            ].map(([field, label]) => (
              <div key={field} style={S.group}>
                <label style={S.label}>{label}</label>
                <div style={S.readonly}>{form[field] || '—'}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 2 — Budget */}
        <div style={S.card}>
          <div style={S.title}>2️⃣ Budget Allocation</div>
          <div style={S.grid}>
            <div style={S.group}>
              <label style={S.label}>Budget Category <span style={S.req}>*</span></label>
              <select style={S.select} value={form.budget_category_id}
                onChange={e => { update('budget_category_id', e.target.value); update('budget_line_id', ''); setBudget(null); }}>
                <option value="">Select Category</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.category_name}</option>
                ))}
              </select>
            </div>

            {budgetLines.length > 0 && (
              <div style={S.group}>
                <label style={S.label}>Budget Line <span style={S.req}>*</span></label>
                <select style={S.select} value={form.budget_line_id}
                  onChange={e => { update('budget_line_id', e.target.value); fetchBudget(form.budget_category_id, e.target.value); }}>
                  <option value="">Select Budget Line</option>
                  {budgetLines.map(line => (
                    <option key={line.id} value={line.id}>{line.line_name}</option>
                  ))}
                </select>
              </div>
            )}

            {budget && (
              <div style={{ gridColumn: '1 / -1' }}>
                <div style={{
                  background: '#f0fdf4', border: '2px solid #10b981', borderRadius: 10,
                  padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Available Budget</div>
                    <div style={{ fontSize: 26, fontWeight: 700, color: '#065f46', fontFamily: 'monospace' }}>
                      KES {parseFloat(budget.remaining_amount).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: 12, color: '#6b7280' }}>
                    <div>FY {budget.financial_year}</div>
                    <div style={{ color: '#f59e0b', marginTop: 4 }}>
                      Spent: KES {parseFloat(budget.spent_amount).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 3 — Item */}
        <div style={S.card}>
          <div style={S.title}>3️⃣ Item Information</div>
          <div style={S.grid}>
            <div style={{ ...S.group, position: 'relative' }}>
              <label style={S.label}>UNSPSC Code</label>
              <input style={S.input} placeholder="Type code or description..."
                value={unspscQuery}
                onChange={e => { setUnspscQuery(e.target.value); setShowUnspscDrop(true); }}
                onBlur={() => setTimeout(() => setShowUnspscDrop(false), 200)}
              />
              {showUnspscDrop && unspscResults.length > 0 && (
                <div style={S.drop}>
                  {unspscResults.map(item => (
                    <div key={item.unspsc_code} style={S.dropItem}
                      onMouseDown={() => selectUnspsc(item)}
                      onMouseEnter={e => e.target.style.background = '#f0f9ff'}
                      onMouseLeave={e => e.target.style.background = 'white'}>
                      <strong>{item.unspsc_code}</strong> — {item.item_description}
                    </div>
                  ))}
                </div>
              )}
              <div style={{ fontSize: 11, color: '#6b7280' }}>Search 149,259+ UNSPSC codes</div>
            </div>

            <div style={S.group}>
              <label style={S.label}>UNSPSC Description</label>
              <div style={S.readonly}>{form.unspsc_description || 'Auto-fills when code is selected'}</div>
            </div>

            <div style={S.group}>
              <label style={S.label}>Stock Type <span style={S.req}>*</span></label>
              <select style={S.select} value={form.stock_type} onChange={e => update('stock_type', e.target.value)}>
                <option value="">Select Type</option>
                <option>Stock</option>
                <option>Non-Stock</option>
              </select>
            </div>

            <div style={S.group}>
              <label style={S.label}>Procurement Type <span style={S.req}>*</span></label>
              <select style={S.select} value={form.procurement_type} onChange={e => update('procurement_type', e.target.value)}>
                <option value="">Select Type</option>
                <option>New</option>
                <option>Ongoing</option>
              </select>
            </div>

            <div style={{ ...S.group, gridColumn: '1 / -1' }}>
              <label style={S.label}>Item Description <span style={S.req}>*</span></label>
              <textarea value={form.item_description} onChange={e => update('item_description', e.target.value)}
                placeholder="Describe the item you want to procure..." rows={3}
                style={{ ...S.input, resize: 'vertical' }} />
            </div>
          </div>
        </div>

        {/* Section 4 — Quantity & Cost */}
        <div style={S.card}>
          <div style={S.title}>4️⃣ Quantity & Costing</div>
          <div style={S.grid}>
            <div style={S.group}>
              <label style={S.label}>Quantity <span style={S.req}>*</span></label>
              <input type="number" style={S.input} placeholder="0" min="0" step="0.01"
                value={form.quantity} onChange={e => update('quantity', e.target.value)} />
            </div>
            <div style={S.group}>
              <label style={S.label}>Unit of Measure <span style={S.req}>*</span></label>
              <select style={S.select} value={form.uom} onChange={e => update('uom', e.target.value)}>
                <option value="">Select UOM</option>
                {['Each (EA)', 'Kilogram (KG)', 'Litre (L)', 'Metre (M)', 'Units', 'Pieces', 'Sets', 'Boxes'].map(u => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </div>
            <div style={S.group}>
              <label style={S.label}>Estimated Unit Cost (KES) <span style={S.req}>*</span></label>
              <input type="number" style={S.input} placeholder="0.00" min="0" step="0.01"
                value={form.unit_cost} onChange={e => update('unit_cost', e.target.value)} />
            </div>
            <div style={S.group}>
              <label style={S.label}>Total Cost (KES)</label>
              <div style={{ ...S.readonly, fontWeight: 700, color: '#0f2057', fontSize: 16 }}>
                {totalCost > 0 ? totalCost.toLocaleString('en-KE', { minimumFractionDigits: 2 }) : '0.00'}
              </div>
            </div>
          </div>
        </div>

        {/* Section 5 — Procurement & Delivery */}
        <div style={S.card}>
          <div style={S.title}>5️⃣ Procurement & Delivery</div>
          <div style={S.grid}>
            <div style={S.group}>
              <label style={S.label}>Procurement Category</label>
              <select style={S.select} value={form.procurement_category} onChange={e => update('procurement_category', e.target.value)}>
                <option value="">Select</option>
                {['Open Tender', 'Two Stage Tendering', 'Restricted Tender', 'Direct Procurement', 'Request for Proposal'].map(o => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </div>
            <div style={S.group}>
              <label style={S.label}>Procurement Method <span style={S.req}>*</span></label>
              <select style={S.select} value={form.procurement_method} onChange={e => update('procurement_method', e.target.value)}>
                <option value="">Select</option>
                {['Open Tender', 'Two Stage Tendering', 'Restricted Tender', 'Direct Procurement', 'Request for Proposal'].map(o => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </div>
            <div style={S.group}>
              <label style={S.label}>Preference & Reservation</label>
              <select style={S.select} value={form.preference_reservation} onChange={e => update('preference_reservation', e.target.value)}>
                <option>No</option>
                <option>Yes</option>
              </select>
            </div>
            <div style={S.group}>
              <label style={S.label}>AGPO Reservation</label>
              <select style={S.select} value={form.agpo_reservation} onChange={e => update('agpo_reservation', e.target.value)}>
                <option>No</option>
                <option>Yes</option>
              </select>
            </div>
            <div style={S.group}>
              <label style={S.label}>AGPO Details</label>
              <select style={S.select} value={form.agpo_details} onChange={e => update('agpo_details', e.target.value)}>
                <option value="">None</option>
                <option>Youth</option>
                <option>Children</option>
                <option>PWD</option>
              </select>
            </div>
            <div style={S.group}>
              <label style={S.label}>Quarter <span style={S.req}>*</span></label>
              <select style={S.select} value={form.quarter} onChange={e => update('quarter', e.target.value)}>
                <option value="Q1">Q1 (Jul–Sep)</option>
                <option value="Q2">Q2 (Oct–Dec)</option>
                <option value="Q3">Q3 (Jan–Mar)</option>
                <option value="Q4">Q4 (Apr–Jun)</option>
              </select>
            </div>
            <div style={S.group}>
              <label style={S.label}>User Responsible <span style={S.req}>*</span></label>
              <input style={S.input} placeholder="Full name" value={form.requester_name}
                onChange={e => update('requester_name', e.target.value)} />
            </div>
            <div style={S.group}>
              <label style={S.label}>Delivery Location <span style={S.req}>*</span></label>
              <input style={S.input} placeholder="e.g. Ngong Wind Farm" value={form.delivery_location}
                onChange={e => update('delivery_location', e.target.value)} />
            </div>
          </div>
        </div>

        {/* Total Summary */}
        {(pendingItems.length > 0 || totalCost > 0) && (
          <div style={{
            background: 'linear-gradient(135deg, #0f2057, #2563eb)',
            color: 'white', borderRadius: 12, padding: 20,
            textAlign: 'center', marginBottom: 20
          }}>
            <div style={{ fontSize: 13, opacity: 0.8, marginBottom: 6 }}>
              Total Cost — {pendingItems.length + 1} item(s)
            </div>
            <div style={{ fontSize: 32, fontWeight: 700, fontFamily: 'monospace' }}>
              KES {(pendingItems.reduce((s, i) => s + i.total_cost, 0) + totalCost)
                .toLocaleString('en-KE', { minimumFractionDigits: 2 })}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', paddingBottom: 40 }}>
          <button type="button" onClick={addItem} style={{
            ...S.btn, background: '#667eea', color: 'white'
          }}>
            ➕ Add Another Item
          </button>
          <button type="submit" disabled={loading} style={{
            ...S.btn, background: '#10b981', color: 'white',
            opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer'
          }}>
            {loading ? 'Submitting...' : `✅ Submit All (${pendingItems.length + 1} item${pendingItems.length + 1 > 1 ? 's' : ''})`}
          </button>
          <button type="button" style={{ ...S.btn, background: '#e5e7eb', color: '#374151' }}
            onClick={() => { setForm({ cc_number: '', cc_name: '', region: '', department: '', division: '', section: '', budget_category_id: '', budget_line_id: '', budget_allocation_id: '', unspc_code: '', unspsc_description: '', item_description: '', stock_type: '', procurement_type: '', procurement_category: '', procurement_method: '', preference_reservation: 'No', agpo_reservation: 'No', agpo_details: '', quantity: '', uom: '', unit_cost: '', requester_name: '', delivery_location: '', quarter: 'Q1' }); setCcQuery(''); setUnspscQuery(''); setPendingItems([]); setBudget(null); }}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}