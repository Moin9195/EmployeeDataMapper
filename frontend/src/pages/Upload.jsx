import { useRef, useState } from "react";
import api from "../services/api";

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

const ui = {
    page: { maxWidth: "1100px", margin: "0 auto", padding: "32px 24px 64px", fontFamily: "'Segoe UI', Roboto, Arial, sans-serif", color: "#18212c" },
    brand: { display: "flex", alignItems: "center", gap: "10px", marginBottom: "28px" },
    brandMark: { width: 28, height: 28, borderRadius: 6, background: "#1d4f8f", color: "#fff", display: "grid", placeItems: "center", fontWeight: 600, fontSize: 14 },
    steps: { display: "flex", gap: "10px", alignItems: "center", fontSize: "14px", color: "#7a8494", marginBottom: "26px", flexWrap: "wrap" },
    stepDot: active => ({
        width: 24, height: 24, borderRadius: "50%", display: "inline-grid", placeItems: "center",
        fontSize: 12, marginRight: 8,
        background: active ? "#1d4f8f" : "#fff",
        color: active ? "#fff" : "#7a8494",
        border: `1.5px solid ${active ? "#1d4f8f" : "#c9d0d9"}`
    }),
    h1: { fontSize: "26px", fontWeight: 600, margin: "0 0 6px", letterSpacing: "-0.02em" },
    sub: { color: "#4a5565", margin: "0 0 24px" },
    card: { background: "#fff", border: "1px solid #e1e5ea", borderRadius: "8px" },
    btn: { height: 40, padding: "0 20px", border: "1px solid #c9d0d9", borderRadius: 6, background: "#fff", font: "inherit", fontWeight: 500, cursor: "pointer" },
    btnPrimary: { background: "#1d4f8f", borderColor: "#1d4f8f", color: "#fff" },
    th: { position: "sticky", top: 0, background: "#f8f9fb", textAlign: "left", fontWeight: 600, color: "#4a5565", padding: "10px 16px", borderBottom: "1px solid #e1e5ea", whiteSpace: "nowrap", fontSize: 13.5 },
    td: { padding: "10px 16px", borderBottom: "1px solid #e1e5ea", whiteSpace: "nowrap", fontSize: 13.5 }
};

const css = `
@keyframes em-spin { to { transform: rotate(360deg); } }
.em-spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.4); border-top-color: #fff; border-radius: 50%; animation: em-spin .7s linear infinite; display: inline-block; margin-right: 8px; vertical-align: -2px; }
.em-btn:disabled { opacity: .55; cursor: not-allowed; }
.em-btn:focus-visible, .em-drop:focus-visible { outline: 2px solid #1d4f8f; outline-offset: 2px; }
.em-drop:hover { border-color: #1d4f8f !important; background: #e8eff8 !important; }
`;

const formatSize = bytes =>
    bytes < 1024 * 1024
        ? `${(bytes / 1024).toFixed(1)} KB`
        : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

function Upload({ onUploadSuccess }) {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [dragOver, setDragOver] = useState(false);
    const inputRef = useRef(null);

    const chooseFile = selected => {
        setPreview(null);
        setError("");

        if (!selected) {
            setFile(null);
            return;
        }

        if (!selected.name.toLowerCase().endsWith(".csv")) {
            setFile(null);
            setError("This file isn't a CSV. Choose a file that ends in .csv.");
            return;
        }

        if (selected.size > MAX_SIZE) {
            setFile(null);
            setError("This file is larger than 5 MB. Split it into smaller files and try again.");
            return;
        }

        setFile(selected);
    };

    const removeFile = () => {
        setFile(null);
        setPreview(null);
        if (inputRef.current) inputRef.current.value = "";
    };

    const handleUpload = async () => {
        if (!file) {
            setError("Please select a CSV file.");
            return;
        }

        setError("");
        setLoading(true);
        setPreview(null);

        const formData = new FormData();
        formData.append("file", file);

        try {
            // Send CSV file to FastAPI
            const response = await api.post("/upload/csv", formData);

            // // Store uploaded CSV response
            // setPreview(response.data);

            // // Send data to App.jsx to open Mapping page
            // if (onUploadSuccess) {
            //     onUploadSuccess(response.data);
            // }

            // Store uploaded CSV response and show preview
setPreview(response.data);
        } catch (err) {
            console.error("Upload error:", err);

            setError(
                err.response?.data?.detail ||
                err.message ||
                "Unable to upload CSV file."
            );
        } finally {
            // Always stop loading
            setLoading(false);
        }
    };

    return (
        <div style={ui.page}>
            <style>{css}</style>

            <div style={ui.brand}>
                <div style={ui.brandMark}>E</div>
                <strong style={{ fontSize: 16 }}>Employee Data Mapper</strong>
            </div>

            <div style={ui.steps}>
                <span><span style={ui.stepDot(true)}>1</span><span style={{ color: "#18212c" }}>Upload CSV</span></span>
                <span style={{ width: 30, height: 1, background: "#c9d0d9" }} />
                <span><span style={ui.stepDot(false)}>2</span>Map columns</span>
                <span style={{ width: 30, height: 1, background: "#c9d0d9" }} />
                <span><span style={ui.stepDot(false)}>3</span>Review results</span>
            </div>

            <h1 style={ui.h1}>Upload employee data</h1>
            <p style={ui.sub}>
                Add a CSV file with your employee records. You'll match its columns to payroll fields in the next step.
            </p>

            <div style={{ maxWidth: 760 }}>
                <div
                    className="em-drop"
                    role="button"
                    tabIndex={0}
                    onClick={() => inputRef.current?.click()}
                    onKeyDown={e => {
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            inputRef.current?.click();
                        }
                    }}
                    onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={e => {
                        e.preventDefault();
                        setDragOver(false);
                        chooseFile(e.dataTransfer.files?.[0] || null);
                    }}
                    style={{
                        border: `1.5px dashed ${dragOver ? "#1d4f8f" : "#c9d0d9"}`,
                        background: dragOver ? "#e8eff8" : "#fff",
                        borderRadius: 8,
                        padding: "44px 24px",
                        textAlign: "center",
                        cursor: "pointer"
                    }}
                >
                    <div style={{
                        width: 44, height: 44, margin: "0 auto 14px", borderRadius: "50%",
                        background: "#e8eff8", color: "#1d4f8f", display: "grid", placeItems: "center"
                    }}>
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 16V4M12 4l-4 4M12 4l4 4" />
                            <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                        </svg>
                    </div>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Drag a CSV file here</h3>
                    <p style={{ margin: "4px 0 0", color: "#4a5565", fontSize: 14 }}>
                        or <span style={{ color: "#1d4f8f", fontWeight: 500 }}>browse your computer</span>.
                        Maximum file size 5 MB.
                    </p>

                    <input
                        ref={inputRef}
                        type="file"
                        accept=".csv,text/csv"
                        tabIndex={-1}
                        style={{ display: "none" }}
                        onChange={e => chooseFile(e.target.files?.[0] || null)}
                    />
                </div>

                {file && (
                    <div style={{ ...ui.card, display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", marginTop: 16 }}>
                        <div style={{
                            width: 38, height: 38, borderRadius: 6, background: "#e5f4ec", color: "#1c7a4a",
                            display: "grid", placeItems: "center", fontSize: 11, fontWeight: 600, flexShrink: 0
                        }}>CSV</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {file.name}
                            </div>
                            <div style={{ color: "#7a8494", fontSize: 13 }}>{formatSize(file.size)}</div>
                        </div>
                        <button className="em-btn" style={{ ...ui.btn, height: 32, padding: "0 12px", fontSize: 14 }}
                            onClick={removeFile} disabled={loading}>
                            Remove
                        </button>
                    </div>
                )}

                {error && (
                    <div role="alert" style={{
                        marginTop: 16, padding: "12px 14px", borderRadius: 6, fontSize: 14,
                        background: "#fdecea", border: "1px solid #f4c7c3", color: "#8a1a11"
                    }}>
                        {error}
                    </div>
                )}

                <div style={{ marginTop: 20 }}>
                    <button
                        className="em-btn"
                        onClick={handleUpload}
                        disabled={loading || !file}
                        style={{ ...ui.btn, ...ui.btnPrimary }}
                    >
                        {loading && <span className="em-spinner" />}
                        {loading ? "Uploading…" : "Upload CSV"}
                    </button>
                </div>
            </div>

            {preview && (
                <div style={{ ...ui.card, marginTop: 32 }}>
                    <div style={{ padding: "16px 22px", borderBottom: "1px solid #e1e5ea" }}>
                        <strong style={{ fontSize: 16 }}>{preview.filename}</strong>
                        <span style={{ color: "#7a8494", fontSize: 13, marginLeft: 10 }}>
                            {preview.total_records} records
                        </span>
                    </div>

                    <div style={{ overflow: "auto", maxHeight: 440 }}>
                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead>
                                <tr>
                                    {preview.headers.map(header => (
                                        <th key={header} style={ui.th}>{header}</th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {preview.preview.map((row, index) => (
                                    <tr key={index}>
                                        {preview.headers.map(header => (
                                            <td key={header} style={ui.td}>{row[header]}</td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* add continue button to go to mapping page */}
            <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end" }}>
    <button
        className="em-btn"
        onClick={() => onUploadSuccess && onUploadSuccess(preview)}
        style={{ ...ui.btn, ...ui.btnPrimary }}
    >
        Continue to Mapping →
    </button>
</div>
        </div>
    );
}

export default Upload;