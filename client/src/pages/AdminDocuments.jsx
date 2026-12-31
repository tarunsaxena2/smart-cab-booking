import { useEffect, useState } from "react";
import api from "../api/api";

export default function AdminDocuments() {
  const [docs, setDocs] = useState([]);
  const [filter, setFilter] = useState("PENDING");
  const [reasons, setReasons] = useState({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const loadDocs = async (statusFilter = filter) => {
    try {
      setLoading(true);
      setErrorMsg("");
      const query = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
      const res = await api.get(`/documents/admin${query}`);
      const payload = res.data || res;
      setDocs(payload.documents || []);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err.message || "Failed to load documents");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs(filter);
  }, [filter]);

  const handleVerify = async (id, status) => {
    try {
      setErrorMsg("");
      setStatusMsg("");
      const body = { status };
      if (status === "REJECTED") {
        body.rejection_reason = reasons[id] || "Document unclear or expired";
      }
      const res = await api.patch(`/documents/admin/${id}/verify`, body);
      setStatusMsg(res.data?.message || `Document ${status.toLowerCase()}`);
      await loadDocs(filter);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err.message || "Verification failed");
    }
  };

  const apiOrigin = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Admin Document Verification</h1>
          <p className="text-sm text-gray-600">Review and approve or reject driver compliance uploads.</p>
        </div>
        <div className="flex gap-2">
          {["PENDING", "APPROVED", "REJECTED", ""].map((tab) => (
            <button
              key={tab || "ALL"}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${
                filter === tab ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-700"
              }`}
            >
              {tab || "ALL"}
            </button>
          ))}
        </div>
      </div>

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

      <div className="rounded-xl border bg-white shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="py-3 px-4">Driver</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Number</th>
              <th className="py-3 px-4">Expiry</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">File</th>
              <th className="py-3 px-4">Rejection Reason</th>
              <th className="py-3 px-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="8" className="py-6 px-4 text-center text-gray-500">
                  Loading documents...
                </td>
              </tr>
            ) : docs.length === 0 ? (
              <tr>
                <td colSpan="8" className="py-6 px-4 text-center text-gray-500">
                  No documents in this filter.
                </td>
              </tr>
            ) : (
              docs.map((doc) => (
                <tr key={doc.id} className="border-b last:border-b-0">
                  <td className="py-3 px-4">
                    <div className="font-medium">{doc.driver_name || `Driver #${doc.driver_id}`}</div>
                    <div className="text-xs text-gray-500">{doc.driver_email || ""}</div>
                  </td>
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
                  <td className="py-3 px-4">
                    {doc.file_url ? (
                      <a
                        href={`${apiOrigin}${doc.file_url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 underline"
                      >
                        Open
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <input
                      type="text"
                      value={reasons[doc.id] ?? doc.rejection_reason ?? ""}
                      onChange={(e) => setReasons((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                      placeholder="Reason if rejecting"
                      className="w-44 rounded border px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="py-3 px-4 space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleVerify(doc.id, "APPROVED")}
                      className="rounded bg-green-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-green-700"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerify(doc.id, "REJECTED")}
                      className="rounded bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                    >
                      Reject
                    </button>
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
