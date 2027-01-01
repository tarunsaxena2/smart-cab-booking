import { useEffect, useState } from "react";
import { api } from "../api/api";

const DOC_TYPES = [
  { value: "LICENSE", label: "Driving License" },
  { value: "RC", label: "Vehicle RC" },
  { value: "PUC", label: "Pollution / PUC" },
  { value: "INSURANCE", label: "Insurance" },
];

export default function DriverDocuments() {
  const [docs, setDocs] = useState([]);
  const [missing, setMissing] = useState([]);
  const [isVerified, setIsVerified] = useState(false);
  const [docType, setDocType] = useState("LICENSE");
  const [docNumber, setDocNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [file, setFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadDocs = async () => {
    try {
      setErrorMsg("");
      const payload = await api("/documents/my");
      setDocs(payload.documents || []);
      setMissing(payload.missing || []);
      setIsVerified(Boolean(payload.isVerified));
    } catch (err) {
      setErrorMsg(err?.message || "Failed to load documents");
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setErrorMsg("Please choose a JPG, PNG, or PDF file.");
      return;
    }
    try {
      setSubmitting(true);
      setErrorMsg("");
      setStatusMsg("");
      const formData = new FormData();
      formData.append("doc_type", docType);
      formData.append("doc_number", docNumber);
      if (expiryDate) formData.append("expiry_date", expiryDate);
      formData.append("document", file);

      const payload = await api("/documents/upload", {
        method: "POST",
        body: formData,
      });
      setStatusMsg(payload?.message || "Document uploaded for verification.");
      setDocNumber("");
      setExpiryDate("");
      setFile(null);
      setFileInputKey((k) => k + 1);
      await loadDocs();
    } catch (err) {
      setErrorMsg(err?.message || "Upload failed");
    } finally {
      setSubmitting(false);
    }
  };

  const apiOrigin = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Driver Document Verification</h1>
          <p className="text-sm text-gray-600">
            Upload Driving License, RC, PUC, and Insurance for admin approval before accepting rides.
          </p>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-sm font-medium ${
            isVerified ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
          }`}
        >
          {isVerified ? "Verified Driver" : "Verification Pending"}
        </span>
      </div>

      {!isVerified && missing.length > 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Missing or unapproved documents required to accept rides: <strong>{missing.join(", ")}</strong>
        </div>
      )}

      {statusMsg && (
        <div className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-900">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border bg-white p-5 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        <div>
          <label className="block text-sm font-medium mb-1">Document Type</label>
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className="w-full rounded-lg border px-3 py-2"
          >
            {DOC_TYPES.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Document Number</label>
          <input
            type="text"
            value={docNumber}
            onChange={(e) => setDocNumber(e.target.value)}
            placeholder="e.g., UP80-20240012345"
            className="w-full rounded-lg border px-3 py-2"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Expiry Date (optional)</label>
          <input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="w-full rounded-lg border px-3 py-2"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">File (JPG, PNG, PDF — max 5 MB)</label>
          <input
            key={fileInputKey}
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full rounded-lg border px-3 py-2"
          />
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Uploading..." : "Upload Document"}
          </button>
        </div>
      </form>

      <div className="rounded-xl border bg-white shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Number</th>
              <th className="py-3 px-4">Expiry</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Rejection Reason</th>
              <th className="py-3 px-4">File</th>
            </tr>
          </thead>
          <tbody>
            {docs.length === 0 ? (
              <tr>
                <td colSpan="6" className="py-6 px-4 text-center text-gray-500">
                  No documents uploaded yet.
                </td>
              </tr>
            ) : (
              docs.map((doc) => (
                <tr key={doc.id} className="border-b last:border-b-0">
                  <td className="py-3 px-4 font-medium">{doc.doc_type}</td>
                  <td className="py-3 px-4">{doc.doc_number || "—"}</td>
                  <td className="py-3 px-4">{doc.expiry_date ? String(doc.expiry_date).slice(0, 10) : "—"}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        doc.status === "APPROVED"
                          ? "bg-green-100 text-green-800"
                          : doc.status === "REJECTED"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {doc.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-red-700">{doc.rejection_reason || "—"}</td>
                  <td className="py-3 px-4">
                    {doc.file_url ? (
                      <a
                        href={`${apiOrigin}${doc.file_url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 underline"
                      >
                        View
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}