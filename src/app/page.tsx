"use client";
import { useMemo, useRef, useState } from "react";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [version, setVersion] = useState("");
  const [channel, setChannel] = useState("stable");
  const [model, setModel] = useState("esp32");
  const [required, setRequired] = useState(false);
  const [notes, setNotes] = useState("");
  const [out, setOut] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const token = process.env.NEXT_PUBLIC_OTA_TOKEN || "";
  const formRef = useRef<HTMLFormElement>(null);

  const canSubmit = useMemo(() => !!file && !!version && !loading, [file, version, loading]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!file || !version) {
      setErrorMsg("Selecione o arquivo e informe a versão.");
      return;
    }

    const fd = new FormData();
    fd.append("file", file);
    fd.append("version", version.trim());
    fd.append("channel", channel.trim());
    fd.append("model", model.trim());
    fd.append("required", String(required));
    fd.append("notes", notes);

    setLoading(true);
    try {
      const res = await fetch("/api/firmware", {
        method: "POST",
        headers: { "x-ota-token": token },
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error || `Falha no upload (HTTP ${res.status}).`);
      }
      setOut(json);
    } catch (err: any) {
      setErrorMsg(err?.message || "Erro inesperado ao enviar.");
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setFile(null);
    setVersion("");
    setChannel("stable");
    setModel("esp32");
    setRequired(false);
    setNotes("");
    setOut(null);
    setErrorMsg(null);
    formRef.current?.reset();
  }

  function pretty(obj: any) {
    try {
      return JSON.stringify(obj, null, 2);
    } catch {
      return String(obj);
    }
  }

  async function copyOut() {
    if (!out) return;
    await navigator.clipboard.writeText(pretty(out));
  }

  return (
    <main className="container">
      <div className="card">
        <header className="card-header">
          <div>
            <h1>OTA ESP32 — Upload de Firmware</h1>
            <p className="muted">Envie um <code>.bin</code>, defina a versão e gere a URL de OTA.</p>
          </div>
          <div className={`pill ${token ? "ok" : "warn"}`}>
            {token ? "Token ativo" : "Sem token"}
          </div>
        </header>

        <form ref={formRef} onSubmit={onSubmit} className="grid">
          <div className="field">
            <label>Versão<span className="req">*</span></label>
            <input
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="1.2.3"
              inputMode="numeric"
              required
            />
            <small className="help">Use semver simples (ex: 1.0.1)</small>
          </div>

          <div className="field">
            <label>Canal</label>
            <select value={channel} onChange={(e) => setChannel(e.target.value)}>
              <option value="stable">stable</option>
              <option value="beta">beta</option>
              <option value="nightly">nightly</option>
            </select>
          </div>

          <div className="field">
            <label>Modelo</label>
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="esp32"
            />
            <small className="help">Identificador usado no /api/ota/check</small>
          </div>

          <div className="field checkbox">
            <label className="check">
              <input
                type="checkbox"
                checked={required}
                onChange={(e) => setRequired(e.target.checked)}
              />
              <span>Forçar atualização</span>
            </label>
            <small className="help">Dispositivos atualizam mesmo sem versão maior</small>
          </div>

          <div className="field full">
            <label>Notes (changelog)</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Correções, melhorias, etc."
            />
          </div>

          <div className="field full">
            <label>Arquivo .bin<span className="req">*</span></label>
            <div
              className="drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer?.files?.[0];
                if (f) setFile(f);
              }}
            >
              <input
                type="file"
                accept=".bin,application/octet-stream"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <div className="drop-hint">
                {file ? (
                  <>
                    <strong>{file.name}</strong>
                    <span className="muted">
                      {Math.ceil(file.size / 1024)} KB
                    </span>
                  </>
                ) : (
                  <>
                    <strong>Clique para selecionar</strong>
                    <span className="muted">ou arraste e solte aqui</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="alert error full">
              {errorMsg}
            </div>
          )}

          <div className="actions">
            <button className="btn" disabled={!canSubmit}>
              {loading ? "Enviando..." : "Enviar"}
            </button>
            <button type="button" className="btn ghost" onClick={resetForm} disabled={loading}>
              Limpar
            </button>
          </div>
        </form>

        {out && (
          <section className="result">
            <div className="result-head">
              <h2>Resultado</h2>
              <div className="result-actions">
                <button className="btn tiny" onClick={copyOut}>Copiar JSON</button>
              </div>
            </div>
            <details open>
              <summary>Resposta da API</summary>
              <pre className="code">{pretty(out)}</pre>
            </details>
            {out?.url && (
              <div className="alert info">
                URL de OTA: <a href={out.url} target="_blank" rel="noreferrer">{out.url}</a>
              </div>
            )}
          </section>
        )}

        <footer className="foot">
          <small className="muted">
            Dica: defina <code>NEXT_PUBLIC_OTA_TOKEN</code> no <code>.env.local</code> se você manteve a proteção do <code>/api/firmware</code>.
          </small>
        </footer>
      </div>

      <style jsx>{`
        .container {
          min-height: 100dvh;
          display: grid;
          place-items: center;
          padding: 24px;
          background:
            radial-gradient(60% 60% at 10% 10%, #1b2735 0%, transparent 60%),
            radial-gradient(60% 60% at 90% 20%, #141a22 0%, transparent 60%),
            linear-gradient(180deg, #0b0f14, #0d1016);
          color: #e6edf3;
        }
        .card {
          width: 100%;
          max-width: 880px;
          background: #0f1520;
          border: 1px solid #1f2a3a;
          border-radius: 16px;
          box-shadow: 0 10px 30px rgba(0,0,0,.35);
          overflow: hidden;
        }
        .card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 20px 20px 8px 20px;
          border-bottom: 1px solid #1b2533;
          background: linear-gradient(180deg, #111827 0%, #0f1520 100%);
        }
        h1 {
          margin: 0 0 6px 0;
          font-size: 20px;
          letter-spacing: .2px;
        }
        .muted { color: #9fb0c0; }
        .pill {
          font-size: 12px;
          padding: 6px 10px;
          border-radius: 999px;
          border: 1px solid;
          white-space: nowrap;
        }
        .pill.ok { border-color: #2b7a46; color: #c7ffd9; background: rgba(43,122,70,.15); }
        .pill.warn { border-color: #7a6b2b; color: #ffe9b6; background: rgba(122,107,43,.15); }

        form.grid {
          padding: 20px;
          display: grid;
          grid-template-columns: repeat(12, 1fr);
          gap: 16px;
        }
        .field { display: flex; flex-direction: column; gap: 6px; grid-column: span 4; }
        .field.full { grid-column: 1 / -1; }
        .field.checkbox { align-self: end; gap: 8px; }
        label { font-size: 13px; color: #cdd9e5; }
        .req { color: #ff9494; margin-left: 4px; }
        input[type="text"], input:not([type]), select, textarea {
          background: #0b1220;
          border: 1px solid #1e2a3b;
          border-radius: 10px;
          padding: 10px 12px;
          color: #e6edf3;
          font-size: 14px;
          outline: none;
          transition: border .15s ease, box-shadow .15s ease;
        }
        input:focus, select:focus, textarea:focus {
          border-color: #2f81f7;
          box-shadow: 0 0 0 3px rgba(47,129,247,.2);
        }
        .help { font-size: 12px; color: #8aa1b5; }
        .check { display: inline-flex; align-items: center; gap: 8px; }
        .drop {
          position: relative;
          border: 1px dashed #2e3a4f;
          background: #0b1220;
          border-radius: 12px;
          min-height: 84px;
          display: grid;
          place-items: center;
        }
        .drop input[type="file"] {
          position: absolute;
          inset: 0;
          opacity: 0;
          cursor: pointer;
        }
        .drop-hint {
          display: flex;
          gap: 8px;
          align-items: baseline;
          flex-wrap: wrap;
          color: #cfd9e5;
        }
        .actions {
          grid-column: 1 / -1;
          display: flex;
          gap: 10px;
          justify-content: flex-end;
          padding-top: 4px;
        }
        .btn {
          background: #2f81f7;
          border: 1px solid #2a6ed4;
          color: white;
          padding: 10px 14px;
          border-radius: 10px;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          transition: transform .05s ease, filter .15s ease, background .15s ease;
        }
        .btn:hover { filter: brightness(1.07); }
        .btn:active { transform: translateY(1px); }
        .btn:disabled { opacity: .5; cursor: not-allowed; }
        .btn.ghost {
          background: transparent;
          color: #cfe0ff;
          border: 1px solid #2a3a55;
        }
        .btn.tiny { padding: 6px 10px; font-size: 12px; }

        .alert {
          border-radius: 10px;
          padding: 10px 12px;
          border: 1px solid;
        }
        .alert.error { border-color: #7a2b2b; background: rgba(122,43,43,.15); color: #ffd2d2; }
        .alert.info { border-color: #2b5a7a; background: rgba(43,90,122,.15); color: #cfe9ff; }

        .result { padding: 0 20px 20px 20px; }
        .result-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-top: 6px;
        }
        .result h2 { font-size: 16px; margin: 0; }
        .result-actions { display: flex; gap: 8px; }
        details {
          margin-top: 10px;
          border: 1px solid #243247;
          border-radius: 10px;
          overflow: hidden;
        }
        summary {
          padding: 10px 12px;
          cursor: pointer;
          background: #0c1320;
          color: #cfe0ff;
          user-select: none;
        }
        .code {
          margin: 0;
          background: #0a0f17;
          color: #b6ffbf;
          padding: 12px;
          max-height: 420px;
          overflow: auto;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
          font-size: 13px;
        }

        .foot {
          border-top: 1px solid #1b2533;
          padding: 12px 20px 18px 20px;
          background: #0f1520;
        }

        @media (max-width: 860px) {
          .field { grid-column: span 6; }
          .field.checkbox { grid-column: span 6; }
        }
        @media (max-width: 560px) {
          form.grid { gap: 12px; }
          .field { grid-column: 1 / -1; }
        }
      `}</style>
    </main>
  );
}
