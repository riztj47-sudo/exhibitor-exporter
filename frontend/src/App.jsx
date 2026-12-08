import { useMemo, useState } from "react";

function csvCell(value) {
  let text = String(value ?? "");
  if (/^[=+@\-\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export default function App() {
  const [url, setUrl] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function extract(event) {
    event.preventDefault();
    setLoading(true); setError(""); setNotice(""); setRows([]);
    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "We couldn't read that page.");
      setRows(data);
      if (!data.length) setNotice("No exhibitor links were found. Some directories require JavaScript or a custom parser.");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function updateRow(index, field, value) {
    setRows((current) => current.map((row, i) => i === index ? { ...row, [field]: value } : row));
  }

  const csv = useMemo(() => {
    const lines = [["Exhibitor name", "Website"], ...rows.map((row) => [row.name, row.website || ""])]
      .map((line) => line.map(csvCell).join(","));
    return `\uFEFF${lines.join("\r\n")}`;
  }, [rows]);

  function downloadCsv() {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = "exhibitors.csv";
    link.click();
    URL.revokeObjectURL(objectUrl);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home"><span className="brand-mark">E</span><span>Exhibitor<span className="brand-light">List</span></span></a>
        <span className="top-note"><span className="status-dot" /> Public directory tool</span>
      </header>

      <main id="home">
        <section className="hero">
          <div className="eyebrow"><span className="eyebrow-line" /> SIMPLE DIRECTORY EXPORT</div>
          <h1>Find exhibitors.<br /><span>Build connections.</span></h1>
          <p className="intro">Turn a public event directory into a clean list of exhibitor names and websites—ready for you to review and download.</p>

          <form className="search-card" onSubmit={extract}>
            <label htmlFor="directory-url">Event directory page</label>
            <div className="url-entry">
              <span className="url-icon">↗</span>
              <input id="directory-url" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://eventsite.com/exhibitors" />
              <button type="submit" disabled={loading}>{loading ? "Searching…" : "Find exhibitors →"}</button>
            </div>
            <p className="privacy-note">ⓘ Works with publicly accessible pages. No sign-in or restricted pages.</p>
          </form>
          {error && <div className="message error" role="alert"><strong>Couldn’t open that page.</strong><span>{error}</span></div>}
          {notice && <div className="message info" role="status">{notice}</div>}
        </section>

        {rows.length > 0 && (
          <section className="results-section">
            <div className="results-heading">
              <div><div className="eyebrow">YOUR RESULTS</div><h2>Review your exhibitors</h2><p>{rows.length} entries found.</p></div>
              <button className="download-button" onClick={downloadCsv}>↓ Download CSV</button>
            </div>
            <div className="table-card"><table><thead><tr><th>EXHIBITOR NAME</th><th>WEBSITE ADDRESS</th><th></th></tr></thead>
              <tbody>{rows.map((row, index) => <tr key={`${row.name}-${index}`}>
                <td><input aria-label="Exhibitor name" value={row.name} onChange={(e) => updateRow(index, "name", e.target.value)} /></td>
                <td><input aria-label="Website address" value={row.website || ""} onChange={(e) => updateRow(index, "website", e.target.value)} /></td>
                <td><button className="remove-button" onClick={() => setRows((current) => current.filter((_, i) => i !== index))}>×</button></td>
              </tr>)}</tbody>
            </table></div>
          </section>
        )}

        {!rows.length && !loading && !error && !notice && (
          <section className="how-section">
            <div className="section-title"><div className="eyebrow">HOW IT WORKS</div><h2>Three simple steps</h2></div>
            <div className="steps">
              <article><span>01</span><h3>Paste a directory link</h3><p>Use the address of a public exhibitor listing page.</p></article>
              <article><span>02</span><h3>Review the list</h3><p>Check names and websites. Fix or remove any row.</p></article>
              <article><span>03</span><h3>Download your file</h3><p>Save a CSV file that opens in Excel or Google Sheets.</p></article>
            </div>
          </section>
        )}
      </main>
      <footer><span>Made to make event research easier.</span><span>Use only with websites you’re allowed to access.</span></footer>
    </div>
  );
}
