
import { useEffect, useState } from "react";
import api from "../services/api";

function Mapping({ uploadedData, onBack }) {
    const headers = uploadedData.headers || [];

    const [savedMappings, setSavedMappings] = useState([]);
    const [mappingName, setMappingName] = useState("");
    const [selectedMapping, setSelectedMapping] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [result, setResult] = useState(null);

    const [mapping, setMapping] = useState({
        employee_code: "",
        first_name: "",
        last_name: "",
        email: "",
        department: "",
        joining_date: "",
        basic_salary: "",
        hra: "",
        allowances: ""
    });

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

    // Update selected source column
    const handleChange = (field, value) => {
        setMapping(previous => ({
            ...previous,
            [field]: value
        }));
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
        const requiredFields = [
            "employee_code",
            "first_name",
            "last_name",
            "joining_date",
            "basic_salary"
        ];

        const missing = requiredFields.filter(
            field => !mapping[field]
        );

        if (missing.length > 0) {
            setError("Please map all required fields.");
            return false;
        }

        return true;
    };

    // Save configuration
    const handleSave = async () => {
        setError("");
        setMessage("");

        if (!mappingName.trim()) {
            setError("Please enter a mapping name.");
            return;
        }

        if (!validateMapping()) return;

        try {
            setLoading(true);

            await api.post("/mappings", {
                name: mappingName.trim(),
                mapping: buildConfiguration()
            });

            setMessage("Mapping configuration saved successfully!");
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
        setError("Please select a saved mapping.");
        return;
    }

    try {
        const response = await api.get(
            `/mappings/${selectedMapping}`
        );

        const saved = response.data.mapping;

        // Restore the separate First Name and Last Name keys
        const newMapping = {
            employee_code: saved.employee_code || "",
            first_name: saved.first_name || "",
            last_name: saved.last_name || "",
            email: saved.email || "",
            department: saved.department || "",
            joining_date: saved.joining_date || "",
            basic_salary: saved.basic_salary || "",
            hra: saved.hra || "",
            allowances: saved.allowances || ""
        };

        // Check whether saved columns exist in uploaded CSV
        const missingColumns = Object.entries(newMapping)
            .filter(([key, value]) =>
                value && !headers.includes(value)
            )
            .map(([key]) => key);

        if (missingColumns.length > 0) {
            setError(
                "Saved mapping contains source columns missing from this CSV: " +
                missingColumns.join(", ")
            );
            return;
        }

        setMapping(newMapping);
        setMessage("Mapping loaded successfully!");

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
            setMessage("Employee data processed successfully!");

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

        const columns = [
            "employee_code",
            "employee_name",
            "email",
            "department",
            "joining_date",
            "basic_salary",
            "hra",
            "other_allowances",
            "gross_salary"
        ];

        const csvEscape = value => {
            const text = String(value ?? "");
            return `"${text.replace(/"/g, '""')}"`;
        };

        const csvRows = [
            columns.map(csvEscape).join(","),
            ...result.valid_records.map(record =>
                columns.map(column =>
                    csvEscape(record[column])
                ).join(",")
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

    const fields = [
        { key: "employee_code", label: "Employee Code", required: true },
        { key: "email", label: "Email", required: false },
        { key: "department", label: "Department", required: false },
        { key: "joining_date", label: "Date of Joining", required: true },
        { key: "basic_salary", label: "Basic Salary", required: true },
        { key: "hra", label: "HRA", required: false },
        { key: "allowances", label: "Other Allowances", required: false }
    ];

    const renderSelect = (field, label, required = false) => (
        <div style={{ marginBottom: "18px" }}>
            <label style={{
                display: "block",
                fontWeight: "600",
                marginBottom: "7px"
            }}>
                {label} {required && "*"}
            </label>

            <select
                value={mapping[field]}
                onChange={e => handleChange(field, e.target.value)}
                style={{
                    width: "100%",
                    padding: "11px",
                    border: "1px solid #ccc",
                    borderRadius: "6px"
                }}
            >
                <option value="">Select source column</option>

                {headers.map(header => (
                    <option key={header} value={header}>
                        {header}
                    </option>
                ))}
            </select>
        </div>
    );

    const tableStyle = {
        width: "100%",
        borderCollapse: "collapse",
        minWidth: "850px"
    };

    const cellStyle = {
        padding: "10px",
        border: "1px solid #ddd",
        textAlign: "left",
        fontSize: "13px"
    };

    return (
        <div style={{
            maxWidth: "1100px",
            margin: "40px auto",
            padding: "20px",
            fontFamily: "Arial"
        }}>
            <button onClick={onBack}>
                ← Back to Upload
            </button>

            <h1>Employee Column Mapping</h1>

            <p>
                Select source CSV columns for each destination field.
            </p>

            <div style={{
                padding: "20px",
                border: "1px solid #ddd",
                borderRadius: "10px"
            }}>
                <h2>Map Employee Fields</h2>

                {renderSelect("employee_code", "Employee Code", true)}

                <h3>Employee Name *</h3>

                <div style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "15px"
                }}>
                    {renderSelect("first_name", "First Name", true)}
                    {renderSelect("last_name", "Last Name", true)}
                </div>

                {fields.slice(1).map(field => (
                    <div key={field.key}>
                        {renderSelect(
                            field.key,
                            field.label,
                            field.required
                        )}
                    </div>
                ))}

                <div style={{
                    background: "#eff6ff",
                    padding: "15px",
                    borderRadius: "8px",
                    marginBottom: "20px"
                }}>
                    <strong>Gross Salary</strong>
                    <p style={{ marginBottom: 0 }}>
                        Automatically calculated:
                        Basic Salary + HRA + Other Allowances
                    </p>
                </div>
            </div>

            <div style={{
                marginTop: "25px",
                padding: "20px",
                border: "1px solid #ddd",
                borderRadius: "10px"
            }}>
                <h2>Save Mapping Configuration</h2>

                <input
                    type="text"
                    placeholder="Enter mapping name"
                    value={mappingName}
                    onChange={e => setMappingName(e.target.value)}
                    style={{
                        padding: "11px",
                        width: "100%",
                        boxSizing: "border-box",
                        marginBottom: "12px"
                    }}
                />

                <button onClick={handleSave} disabled={loading}>
                    {loading ? "Saving..." : "Save Mapping"}
                </button>
            </div>

            <div style={{
                marginTop: "25px",
                padding: "20px",
                border: "1px solid #ddd",
                borderRadius: "10px"
            }}>
                <h2>Load Saved Mapping</h2>

                <select
                    value={selectedMapping}
                    onChange={e => setSelectedMapping(e.target.value)}
                    style={{
                        padding: "11px",
                        width: "100%",
                        marginBottom: "12px"
                    }}
                >
                    <option value="">Select saved configuration</option>

                    {savedMappings.map(item => (
                        <option key={item.id} value={item.id}>
                            {item.name}
                        </option>
                    ))}
                </select>

                <button onClick={handleLoad}>
                    Load Mapping
                </button>
            </div>

            <div style={{
                marginTop: "25px",
                padding: "20px",
                border: "1px solid #ddd",
                borderRadius: "10px"
            }}>
                <h2>Process Employee Data</h2>

                <p>
                    Uploaded file: <strong>{uploadedData.filename}</strong>
                    <br />
                    Total CSV records: <strong>{uploadedData.total_records}</strong>
                </p>

                <button
                    onClick={handleProcess}
                    disabled={processing}
                    style={{
                        padding: "12px 22px",
                        background: "#2563eb",
                        color: "white",
                        border: "none",
                        borderRadius: "6px",
                        cursor: "pointer"
                    }}
                >
                    {processing ? "Processing..." : "Process Employees"}
                </button>
            </div>

            {message && (
                <p style={{ color: "green", fontWeight: "bold" }}>
                    {message}
                </p>
            )}

            {error && (
                <p style={{ color: "red", fontWeight: "bold" }}>
                    {error}
                </p>
            )}

            {result && (
                <div style={{ marginTop: "30px" }}>
                    <h2>Processing Results</h2>

                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, 1fr)",
                        gap: "15px"
                    }}>
                        <div style={{
                            padding: "18px",
                            background: "#eff6ff",
                            borderRadius: "8px"
                        }}>
                            <h2>{result.total_records}</h2>
                            Total Records
                        </div>

                        <div style={{
                            padding: "18px",
                            background: "#dcfce7",
                            borderRadius: "8px"
                        }}>
                            <h2>{result.valid_count}</h2>
                            Valid Records
                        </div>

                        <div style={{
                            padding: "18px",
                            background: "#fee2e2",
                            borderRadius: "8px"
                        }}>
                            <h2>{result.invalid_count}</h2>
                            Invalid Records
                        </div>
                    </div>

                    <div style={{
                        marginTop: "25px",
                        padding: "20px",
                        border: "1px solid #ddd",
                        borderRadius: "10px"
                    }}>
                        <h2>Valid Employees</h2>

                        <button
                            onClick={downloadValidCSV}
                            disabled={!result.valid_records.length}
                            style={{
                                padding: "10px 16px",
                                background: "#15803d",
                                color: "white",
                                border: "none",
                                borderRadius: "6px",
                                marginBottom: "15px"
                            }}
                        >
                            Download Valid CSV
                        </button>

                        <div style={{ overflowX: "auto" }}>
                            <table style={tableStyle}>
                                <thead>
                                    <tr>
                                        {[
                                            "Employee Code",
                                            "Employee Name",
                                            "Email",
                                            "Department",
                                            "Joining Date",
                                            "Basic Salary",
                                            "HRA",
                                            "Allowances",
                                            "Gross Salary"
                                        ].map(header => (
                                            <th key={header} style={cellStyle}>
                                                {header}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>

                                <tbody>
                                    {result.valid_records.map((record, index) => (
                                        <tr key={index}>
                                            {[
                                                "employee_code",
                                                "employee_name",
                                                "email",
                                                "department",
                                                "joining_date",
                                                "basic_salary",
                                                "hra",
                                                "other_allowances",
                                                "gross_salary"
                                            ].map(key => (
                                                <td key={key} style={cellStyle}>
                                                    {record[key]}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}

                                    {result.valid_records.length === 0 && (
                                        <tr>
                                            <td colSpan="9" style={cellStyle}>
                                                No valid records found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div style={{
                        marginTop: "25px",
                        padding: "20px",
                        border: "1px solid #ddd",
                        borderRadius: "10px"
                    }}>
                        <h2>Invalid Employees</h2>

                        {result.invalid_records.length === 0 ? (
                            <p>No invalid records found.</p>
                        ) : (
                            result.invalid_records.map((item, index) => (
                                <div
                                    key={index}
                                    style={{
                                        padding: "15px",
                                        marginBottom: "15px",
                                        border: "1px solid #fecaca",
                                        background: "#fff7f7",
                                        borderRadius: "8px"
                                    }}
                                >
                                    <strong>
                                        CSV Row {item.row_number}
                                    </strong>

                                    <p>
                                        Employee: {item.data.employee_name}
                                        {" | "}
                                        Code: {item.data.employee_code}
                                    </p>

                                    <strong style={{ color: "#dc2626" }}>
                                        Validation Errors:
                                    </strong>

                                    <ul>
                                        {item.errors.map((errorText, errorIndex) => (
                                            <li key={errorIndex}>
                                                {errorText}
                                            </li>
                                        ))}
                                    </ul>

                                    <details>
                                        <summary>View employee data</summary>
                                        <pre style={{
                                            whiteSpace: "pre-wrap",
                                            overflowX: "auto"
                                        }}>
                                            {JSON.stringify(item.data, null, 2)}
                                        </pre>
                                    </details>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default Mapping;
