import { useEffect, useRef, useState } from "react";
import api from "../services/api";

const IDENTITY_FIELDS = [
    { key: "employee_code", label: "Employee code", required: true },
    { key: "joining_date", label: "Date of joining", required: true },
    { key: "first_name", label: "First name", required: true },
    { key: "last_name", label: "Last name", required: true },
    { key: "email", label: "Email", required: false },
    { key: "department", label: "Department", required: false }
];

const SALARY_FIELDS = [
    { key: "basic_salary", label: "Basic salary", required: true },
    { key: "hra", label: "HRA", required: false },
    { key: "allowances", label: "Other allowances", required: false }
];

const ALL_FIELDS = [...IDENTITY_FIELDS, ...SALARY_FIELDS];
const REQUIRED_KEYS = ALL_FIELDS.filter(f => f.required).map(f => f.key);
const LABELS = Object.fromEntries(ALL_FIELDS.map(f => [f.key, f.label]));
const EMPTY_MAPPING = Object.fromEntries(ALL_FIELDS.map(f => [f.key, ""]));

const RESULT_COLUMNS = [
    { key: "employee_code", label: "Employee code" },
    { key: "employee_name", label: "Employee name" },
    { key: "email", label: "Email" },
    { key: "department", label: "Department" },
    { key: "joining_date", label: "Joining date" },
    { key: "basic_salary", label: "Basic salary", numeric: true },
    { key: "hra", label: "HRA", numeric: true },
    { key: "other_allowances", label: "Allowances", numeric: true },
    { key: "gross_salary", label: "Gross salary", numeric: true }
];

const ui = {
    page: { maxWidth: "1180px", margin: "0 auto", padding: "32px 24px 64px", fontFamily: "'Segoe UI', Roboto, Arial, sans-serif", color: "#18212c" },
    card: { background: "#fff", border: "1px solid #e1e5ea", borderRadius: 8 },
    cardHead: { padding: "18px 22px 0" },
    cardBody: { padding: "18px 22px 22px" },
    h2: { margin: 0, fontSize: 16, fontWeight: 600 },
    hint: { margin: "2px 0 0", color: "#4a5565", fontSize: 14 },
    label: { display: "block", fontSize: 13, fontWeight: 500, marginBottom: 6 },
    select: hasError => ({
        width: "100%", height: 40, padding: "0 10px", font: "inherit", color: "#18212c",
        background: hasError ? "#fdecea" : "#fff",
        border: `1px solid ${hasError ? "#b42318" : "#c9d0d9"}`, borderRadius: 6
    }),
    input: { width: "100%", height: 40, padding: "0 12px", font: "inherit", border: "1px solid #c9d0d9", borderRadius: 6, boxSizing: "border-box" },
    btn: { height: 40, padding: "0 18px", border: "1px solid #c9d0d9", borderRadius: 6, background: "#fff", font: "inherit", fontWeight: 500, cursor: "pointer" },
    btnPrimary: { background: "#1d4f8f", borderColor: "#1d4f8f", color: "#fff" },
    btnSuccess: { background: "#1c7a4a", borderColor: "#1c7a4a", color: "#fff" },
    th: numeric => ({ position: "sticky", top: 0, background: "#f8f9fb", textAlign: numeric ? "right" : "left", fontWeight: 600, color: "#4a5565", padding: "10px 16px", borderBottom: "1px solid #e1e5ea", whiteSpace: "nowrap", fontSize: 13.5 }),
    td: numeric => ({ padding: "10px 16px", borderBottom: "1px solid #e1e5ea", whiteSpace: "nowrap", fontSize: 13.5, textAlign: numeric ? "right" : "left", fontVariantNumeric: "tabular-nums" }),
    toolbar: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "16px 22px", borderBottom: "1px solid #e1e5ea" }
};

const css = `
@keyframes em-spin { to { transform: rotate(360deg); } }
.em-spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.4); border-top-color: #fff; border-radius: 50%; animation: em-spin .7s linear infinite; display: inline-block; margin-right: 8px; vertical-align: -2px; }
.em-btn:disabled { opacity: .55; cursor: not-allowed; }
.em-btn:hover:not(:disabled) { filter: brightness(.96); }
.em-btn:focus-visible, .em-field:focus-visible, summary:focus-visible { outline: 2px solid #1d4f8f; outline-offset: 2px; }
.em-layout { display: grid; grid-template-columns: minmax(0,1fr) 340px; gap: 24px; align-items: start; }
.em-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 18px 20px; }
.em-stats { display: grid; grid-template-columns: repeat(3, 1fr); }
.em-sticky { position: sticky; top: 20px; }
@media (max-width: 960px) { .em-layout { grid-template-columns: 1fr; } .em-sticky { position: static; } }
@media (max-width: 640px) { .em-grid { grid-template-columns: 1fr; } .em-stats { grid-template-columns: 1fr; } }
`;

function Mapping({ uploadedData, onBack }) {
    const headers = uploadedData.headers || [];

    const [savedMappings, setSavedMappings] = useState([]);
    const [mappingName, setMappingName] = useState("");
    const [selectedMapping, setSelectedMapping] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [missing, setMissing] = useState([]);
    const [loading, setLoading] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [result, setResult] = useState(null);
    const [mapping, setMapping] = useState(EMPTY_MAPPING);

    const resultsRef = useRef(null);
    const mappedRequired = REQUIRED_KEYS.filter(key => mapping[key]).length;

    // Load saved configurations
    const loadMappings = async () => {
        try {
            const response = await api.get("/mappings");
            setSavedMappings(response.data);
        } catch (err) {
            setError("Unable to load saved mappings.");
        }
    };

    useEffect(() => {
        loadMappings();
    }, []);

    // Scroll to results once processing finishes
    useEffect(() => {
        if (result && resultsRef.current) {
            resultsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }, [result]);

    // Update selected source column
    const handleChange = (field, value) => {
        setMapping(previous => ({
            ...previous,
            [field]: value
        }));
        setMissing(previous => previous.filter(key => key !== field));
        setResult(null);
    };

    // Build the backend mapping configuration
    const buildConfiguration = () => ({
        employee_code: mapping.employee_code,
        employee_name: {
            type: "join",
            columns: [
                mapping.first_name,
                mapping.last_name
            ],
            separator: " "
        },
        email: mapping.email || null,
        department: mapping.department || null,
        joining_date: mapping.joining_date,
        basic_salary: mapping.basic_salary,
        hra: mapping.hra || null,
        allowances: mapping.allowances || null,
        gross_salary: {
            type: "calculated",
            operation: "sum",
            fields: [
                "basic_salary",
                "hra",
                "allowances"
            ]
        }
    });

    // Validate required mapping fields
    const validateMapping = () => {
        const missingFields = REQUIRED_KEYS.filter(field => !mapping[field]);
        setMissing(missingFields);

        if (missingFields.length > 0) {
            setError("Map all required fields before continuing.");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return false;
        }

        return true;
    };

    // Save configuration
    const handleSave = async () => {
        setError("");
        setMessage("");

        if (!mappingName.trim()) {
            setError("Enter a name for this mapping.");
            return;
        }

        if (!validateMapping()) return;

        try {
            setLoading(true);

            await api.post("/mappings", {
                name: mappingName.trim(),
                mapping: buildConfiguration()
            });

            setMessage("Mapping saved.");
            setMappingName("");
            setSelectedMapping("");

            await loadMappings();
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to save mapping."
            );
        } finally {
            setLoading(false);
        }
    };

    // Load existing configuration
    const handleLoad = async () => {
        setError("");
        setMessage("");
        setResult(null);

        if (!selectedMapping) {
            setError("Select a saved mapping to load.");
            return;
        }

        try {
            const response = await api.get(`/mappings/${selectedMapping}`);
            const saved = response.data.mapping || {};

            // First/last name are saved inside employee_name.columns
            // (flat keys are still accepted as a fallback)
            const nameColumns = saved.employee_name?.columns || [];

            const newMapping = {
                employee_code: saved.employee_code || "",
                first_name: saved.first_name || nameColumns[0] || "",
                last_name: saved.last_name || nameColumns[1] || "",
                email: saved.email || "",
                department: saved.department || "",
                joining_date: saved.joining_date || "",
                basic_salary: saved.basic_salary || "",
                hra: saved.hra || "",
                allowances: saved.allowances || ""
            };

            // Check whether saved columns exist in uploaded CSV
            const missingColumns = Object.entries(newMapping)
                .filter(([, value]) => value && !headers.includes(value))
                .map(([key]) => LABELS[key]);

            if (missingColumns.length > 0) {
                setError(
                    "This mapping uses columns that aren't in the current CSV: " +
                    missingColumns.join(", ") + "."
                );
                return;
            }

            setMapping(newMapping);
            setMissing([]);
            setMessage("Mapping loaded.");
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load mapping."
            );
        }
    };

    // Process employee records through FastAPI
    const handleProcess = async () => {
        setError("");
        setMessage("");
        setResult(null);

        if (!validateMapping()) return;

        const rows = uploadedData.rows;

        if (!rows || rows.length === 0) {
            setError(
                "No CSV records available. Please update the upload API to return all rows."
            );
            return;
        }

        try {
            setProcessing(true);

            const response = await api.post("/process/", {
                rows: rows,
                mapping: buildConfiguration()
            });

            setResult(response.data);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to process employee records."
            );
        } finally {
            setProcessing(false);
        }
    };

    // Download valid employees as CSV
    const downloadValidCSV = () => {
        if (!result || !result.valid_records?.length) {
            return;
        }

        const columns = RESULT_COLUMNS.map(column => column.key);

        const csvEscape = value => {
            const text = String(value ?? "");
            return `"${text.replace(/"/g, '""')}"`;
        };

        const csvRows = [
            columns.map(csvEscape).join(","),
            ...result.valid_records.map(record =>
                columns.map(column => csvEscape(record[column])).join(",")
            )
        ];

        const csvContent = "\uFEFF" + csvRows.join("\r\n");
        const blob = new Blob([csvContent], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "valid_employees.csv";
        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    };

    const stepDot = (n, state) => (
        <span style={{
            width: 24, height: 24, borderRadius: "50%", display: "inline-grid", placeItems: "center",
            fontSize: 12, marginRight: 8,
            background: state === "done" ? "#1c7a4a" : state === "current" ? "#1d4f8f" : "#fff",
            color: state === "todo" ? "#7a8494" : "#fff",
            border: `1.5px solid ${state === "done" ? "#1c7a4a" : state === "current" ? "#1d4f8f" : "#c9d0d9"}`
        }}>
            {state === "done" ? "✓" : n}
        </span>
    );

    const renderSelect = ({ key, label, required }) => {
        const hasError = missing.includes(key);
        return (
            <div key={key}>
                <label htmlFor={`map-${key}`} style={ui.label}>
                    {label}
                    {required
                        ? <span style={{ color: "#b42318", marginLeft: 3 }}>*</span>
                        : <span style={{ color: "#7a8494", fontWeight: 400, marginLeft: 6 }}>Optional</span>}
                </label>

                <select
                    id={`map-${key}`}
                    className="em-field"
                    value={mapping[key]}
                    onChange={e => handleChange(key, e.target.value)}
                    style={ui.select(hasError)}
                    aria-invalid={hasError}
                >
                    <option value="">Select a column</option>
                    {headers.map(header => (
                        <option key={header} value={header}>{header}</option>
                    ))}
                </select>

                {hasError && (
                    <div style={{ color: "#b42318", fontSize: 12.5, marginTop: 5 }}>
                        Select a column for {label.toLowerCase()}.
                    </div>
                )}
            </div>
        );
    };

    return (
        <div style={ui.page}>
            <style>{css}</style>

            {/* Brand + steps */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 28 }}>
                <div style={{ width: 28, height: 28, borderRadius: 6, background: "#1d4f8f", color: "#fff", display: "grid", placeItems: "center", fontWeight: 600, fontSize: 14 }}>E</div>
                <strong style={{ fontSize: 16 }}>Employee Data Mapper</strong>
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14, color: "#7a8494", flexWrap: "wrap" }}>
                <span>{stepDot(1, "done")}Upload CSV</span>
                <span style={{ width: 30, height: 1, background: "#c9d0d9" }} />
                <span style={{ color: result ? "#4a5565" : "#18212c" }}>
                    {stepDot(2, result ? "done" : "current")}Map columns
                </span>
                <span style={{ width: 30, height: 1, background: "#c9d0d9" }} />
                <span style={{ color: result ? "#18212c" : "#7a8494" }}>
                    {stepDot(3, result ? "current" : "todo")}Review results
                </span>
            </div>

            <div style={{ margin: "26px 0 24px" }}>
                <button
                    className="em-btn"
                    onClick={onBack}
                    style={{ ...ui.btn, height: 32, padding: "0 10px", marginLeft: -10, border: "1px solid transparent", background: "transparent", color: "#4a5565" }}
                >
                    ← Back to upload
                </button>
                <h1 style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.02em", margin: "10px 0 6px" }}>
                    Map employee columns
                </h1>
                <p style={{ margin: 0, color: "#4a5565" }}>
                    Choose which column in your CSV matches each payroll field. Fields marked * are required.
                </p>
            </div>

            {error && (
                <div role="alert" style={{ marginBottom: 20, padding: "12px 14px", borderRadius: 6, fontSize: 14, background: "#fdecea", border: "1px solid #f4c7c3", color: "#8a1a11" }}>
                    {error}
                </div>
            )}
            {message && (
                <div role="status" style={{ marginBottom: 20, padding: "12px 14px", borderRadius: 6, fontSize: 14, background: "#e5f4ec", border: "1px solid #bfe3cf", color: "#145c37" }}>
                    {message}
                </div>
            )}

            <div className="em-layout">
                {/* Mapping form */}
                <div style={{ display: "grid", gap: 20 }}>
                    <section style={ui.card}>
                        <div style={ui.cardHead}>
                            <h2 style={ui.h2}>Employee details</h2>
                            <p style={ui.hint}>Full name is built from the first and last name columns.</p>
                        </div>
                        <div style={ui.cardBody}>
                            <div className="em-grid">{IDENTITY_FIELDS.map(renderSelect)}</div>
                        </div>
                    </section>

                    <section style={ui.card}>
                        <div style={ui.cardHead}>
                            <h2 style={ui.h2}>Salary</h2>
                        </div>
                        <div style={ui.cardBody}>
                            <div className="em-grid">{SALARY_FIELDS.map(renderSelect)}</div>

                            <div style={{ background: "#e8eff8", borderRadius: 6, padding: "12px 14px", fontSize: 14, color: "#4a5565", marginTop: 20 }}>
                                <strong style={{ color: "#18212c" }}>Gross salary</strong> is calculated
                                automatically as basic salary + HRA + other allowances.
                            </div>
                        </div>
                    </section>
                </div>

                {/* Sidebar */}
                <aside className="em-sticky" style={{ display: "grid", gap: 20 }}>
                    <section style={ui.card}>
                        <div style={ui.cardHead}>
                            <h2 style={ui.h2}>Process data</h2>
                        </div>
                        <div style={ui.cardBody}>
                            <div style={{ display: "grid", gap: 10, fontSize: 14, marginBottom: 16 }}>
                                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                                    <span style={{ color: "#4a5565" }}>File</span>
                                    <strong style={{ fontWeight: 500, wordBreak: "break-all", textAlign: "right" }}>{uploadedData.filename}</strong>
                                </div>
                                <div style={{ display: "flex", justifyContent: "space-between" }}>
                                    <span style={{ color: "#4a5565" }}>Records</span>
                                    <strong style={{ fontWeight: 500 }}>{uploadedData.total_records}</strong>
                                </div>
                            </div>

                            <div style={{ fontSize: 13, color: "#4a5565" }}>
                                {mappedRequired} of {REQUIRED_KEYS.length} required fields mapped
                            </div>
                            <div style={{ height: 6, background: "#e1e5ea", borderRadius: 99, overflow: "hidden", margin: "6px 0 14px" }}>
                                <div style={{ height: "100%", background: "#1d4f8f", width: `${(mappedRequired / REQUIRED_KEYS.length) * 100}%`, transition: "width .25s" }} />
                            </div>

                            <button
                                className="em-btn"
                                onClick={handleProcess}
                                disabled={processing}
                                style={{ ...ui.btn, ...ui.btnPrimary, width: "100%" }}
                            >
                                {processing && <span className="em-spinner" />}
                                {processing ? "Processing…" : "Process employees"}
                            </button>
                        </div>
                    </section>

                    <section style={ui.card}>
                        <div style={ui.cardHead}>
                            <h2 style={ui.h2}>Saved mappings</h2>
                            <p style={ui.hint}>Reuse a mapping from a previous upload.</p>
                        </div>
                        <div style={ui.cardBody}>
                            <select
                                className="em-field"
                                aria-label="Saved mapping"
                                value={selectedMapping}
                                onChange={e => setSelectedMapping(e.target.value)}
                                style={ui.select(false)}
                            >
                                <option value="">Select a saved mapping</option>
                                {savedMappings.map(item => (
                                    <option key={item.id} value={item.id}>{item.name}</option>
                                ))}
                            </select>

                            <button className="em-btn" onClick={handleLoad} style={{ ...ui.btn, width: "100%", marginTop: 12 }}>
                                Load mapping
                            </button>

                            <div style={{ height: 1, background: "#e1e5ea", margin: "18px 0" }} />

                            <input
                                className="em-field"
                                aria-label="Mapping name"
                                type="text"
                                placeholder="Name this mapping"
                                value={mappingName}
                                onChange={e => setMappingName(e.target.value)}
                                style={ui.input}
                            />

                            <button className="em-btn" onClick={handleSave} disabled={loading} style={{ ...ui.btn, width: "100%", marginTop: 12 }}>
                                {loading ? "Saving…" : "Save mapping"}
                            </button>
                        </div>
                    </section>
                </aside>
            </div>

            {/* Results */}
            {result && (
                <div ref={resultsRef} style={{ marginTop: 36, scrollMarginTop: 20 }}>
                    <h2 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 16px" }}>Processing results</h2>

                    <div className="em-stats" style={{ ...ui.card, marginBottom: 20 }}>
                        {[
                            { value: result.total_records, label: "Total records", dot: null },
                            { value: result.valid_count, label: "Valid", dot: "#1c7a4a" },
                            { value: result.invalid_count, label: "Invalid", dot: "#b42318" }
                        ].map((stat, index) => (
                            <div key={stat.label} style={{ padding: "18px 22px", borderLeft: index ? "1px solid #e1e5ea" : "none" }}>
                                <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: "-0.02em" }}>{stat.value}</div>
                                <div style={{ color: "#4a5565", fontSize: 14, display: "flex", alignItems: "center", gap: 8 }}>
                                    {stat.dot && <span style={{ width: 8, height: 8, borderRadius: "50%", background: stat.dot }} />}
                                    {stat.label}
                                </div>
                            </div>
                        ))}
                    </div>

                    <section style={{ ...ui.card, marginBottom: 20 }}>
                        <div style={ui.toolbar}>
                            <h2 style={ui.h2}>
                                Valid employees
                                <span style={{ color: "#7a8494", fontSize: 13, fontWeight: 400, marginLeft: 8 }}>
                                    {result.valid_records.length}
                                </span>
                            </h2>
                            <button
                                className="em-btn"
                                onClick={downloadValidCSV}
                                disabled={!result.valid_records.length}
                                style={{ ...ui.btn, ...ui.btnSuccess, height: 32, padding: "0 12px", fontSize: 14 }}
                            >
                                Download valid CSV
                            </button>
                        </div>

                        <div style={{ overflow: "auto", maxHeight: 440 }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 820 }}>
                                <thead>
                                    <tr>
                                        {RESULT_COLUMNS.map(column => (
                                            <th key={column.key} style={ui.th(column.numeric)}>{column.label}</th>
                                        ))}
                                    </tr>
                                </thead>

                                <tbody>
                                    {result.valid_records.map((record, index) => (
                                        <tr key={index}>
                                            {RESULT_COLUMNS.map(column => (
                                                <td key={column.key} style={ui.td(column.numeric)}>
                                                    {record[column.key]}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}

                                    {result.valid_records.length === 0 && (
                                        <tr>
                                            <td colSpan={RESULT_COLUMNS.length} style={{ padding: 28, textAlign: "center", color: "#7a8494" }}>
                                                No valid records found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section style={ui.card}>
                        <div style={ui.toolbar}>
                            <h2 style={ui.h2}>
                                Invalid employees
                                <span style={{ color: "#7a8494", fontSize: 13, fontWeight: 400, marginLeft: 8 }}>
                                    {result.invalid_records.length}
                                </span>
                            </h2>
                        </div>

                        {result.invalid_records.length === 0 ? (
                            <div style={{ padding: 28, textAlign: "center", color: "#7a8494" }}>
                                Every record passed validation.
                            </div>
                        ) : (
                            result.invalid_records.map((item, index) => (
                                <div key={index} style={{ padding: "18px 22px", borderBottom: index < result.invalid_records.length - 1 ? "1px solid #e1e5ea" : "none" }}>
                                    <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
                                        <strong>CSV row {item.row_number}</strong>
                                        <span style={{ color: "#4a5565", fontSize: 14 }}>
                                            {item.data.employee_name || "No name"} · Code {item.data.employee_code || "missing"}
                                        </span>
                                    </div>

                                    <ul style={{ margin: "10px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 6 }}>
                                        {item.errors.map((errorText, errorIndex) => (
                                            <li key={errorIndex} style={{ fontSize: 14, color: "#8a1a11", background: "#fdecea", padding: "6px 10px", borderRadius: 5 }}>
                                                {errorText}
                                            </li>
                                        ))}
                                    </ul>

                                    <details style={{ marginTop: 12 }}>
                                        <summary style={{ cursor: "pointer", fontSize: 13.5, color: "#1d4f8f", fontWeight: 500, width: "fit-content" }}>
                                            View employee data
                                        </summary>
                                        <pre style={{ margin: "10px 0 0", padding: 12, background: "#f8f9fb", border: "1px solid #e1e5ea", borderRadius: 6, fontSize: 12.5, whiteSpace: "pre-wrap", overflowX: "auto" }}>
                                            {JSON.stringify(item.data, null, 2)}
                                        </pre>
                                    </details>
                                </div>
                            ))
                        )}
                    </section>
                </div>
            )}
        </div>
    );
}

export default Mapping;