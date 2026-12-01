
import { useState } from "react";
import api from "../services/api";

function Upload({ onUploadSuccess }) {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    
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
        const response = await api.post(
            "/upload/csv",
            formData
        );

        // Store uploaded CSV response
        setPreview(response.data);

        // Send data to App.jsx to open Mapping page
        if (onUploadSuccess) {
            onUploadSuccess(response.data);
        }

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
        <div style={{
            maxWidth: "1100px",
            margin: "40px auto",
            padding: "20px",
            fontFamily: "Arial"
        }}>
            <h1>Employee Data Mapper</h1>
            <p>Upload and preview employee CSV data.</p>

            <div style={{
                border: "2px dashed #999",
                padding: "40px",
                borderRadius: "12px",
                textAlign: "center"
            }}>
                <h3>Upload Employee CSV</h3>

                <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => {
                        setFile(e.target.files?.[0] || null);
                        setPreview(null);
                        setError("");
                    }}
                />

                <p>Maximum file size: 5 MB</p>

                <button
                    onClick={handleUpload}
                    disabled={loading}
                    style={{
                        padding: "12px 24px",
                        background: "#256DD6",
                        color: "white",
                        border: "none",
                        borderRadius: "6px",
                        cursor: "pointer"
                    }}
                >
                    {loading ? "Uploading..." : "Upload CSV"}
                </button>
            </div>

            {error && (
                <p style={{ color: "red" }}>{error}</p>
            )}

            {preview && (
                <div style={{ marginTop: "30px" }}>
                    <h2>CSV Preview</h2>

                    <p>File: {preview.filename}</p>
                    <p>Total Records: {preview.total_records}</p>

                    <div style={{ overflowX: "auto" }}>
                        <table
                            border="1"
                            cellPadding="10"
                            style={{
                                borderCollapse: "collapse",
                                width: "100%"
                            }}
                        >
                            <thead>
                                <tr>
                                    {preview.headers.map(header => (
                                        <th key={header}>{header}</th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {preview.preview.map((row, index) => (
                                    <tr key={index}>
                                        {preview.headers.map(header => (
                                            <td key={header}>
                                                {row[header]}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Upload;
