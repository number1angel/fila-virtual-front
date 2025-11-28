import React, { useState, useEffect } from "react";

const SHOW_NAME = "NicoPalooza";

const TIPOS_ENTRADA = [
  { nombre: "Entrada general", precio: 20000 },
  { nombre: "Campo VIP", precio: 35000 },
  { nombre: "Early Access + Campo VIP", precio: 50000 },
];

function App() {
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [tipoEntrada, setTipoEntrada] = useState(TIPOS_ENTRADA[0].nombre);
  const [saldoInicial, setSaldoInicial] = useState(20000);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState(null);

  useEffect(() => {
    if (!resultado || resultado.estado !== "EN_FILA" || !resultado.token) return;
    if (resultado.posicion === 1) return;

    const interval = setInterval(async () => {
      try {
        const resp = await fetch(
          `http://localhost:8080/fila/estado/${resultado.token}`
        );
        if (!resp.ok) return;

        const data = await resp.json();
        setResultado((prev) => {
          if (!prev || prev.estado !== "EN_FILA") return prev;
          return {
            ...prev,
            posicion: data.posicion,
            saldoActual: data.cliente.saldo,
          };
        });
      } catch (e) {
        console.error(e);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [resultado]);

  useEffect(() => {
    if (!resultado || resultado.estado !== "EN_FILA" || !resultado.token) return;

    const handleBeforeUnload = () => {
      try {
        navigator.sendBeacon(
          `http://localhost:8080/fila/salir/${resultado.token}`,
          ""
        );
      } catch {}
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () =>
      window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [resultado]);

  async function manejarUnirseFila(e) {
    e.preventDefault();
    setError("");
    setResultado(null);
    setTicket(null);

    try {
      const resp = await fetch("http://localhost:8080/fila/unirse", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nombre,
          email,
          evento: tipoEntrada,
          saldoInicial: Number(saldoInicial),
        }),
      });

      if (!resp.ok) {
        const texto = await resp.text();
        throw new Error(texto || "Error al unirse a la fila");
      }

      const data = await resp.json();
      setResultado(data);

      if (data.estado === "YA_TIENE_ENTRADA") {
        setTicket({
          nombre: data.nombre,
          email: data.email,
          evento: data.evento,
          precio: data.precio,
        });
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleComprarEntrada() {
    setError("");

    try {
      const resp = await fetch(
        "http://localhost:8080/fila/comprar-siguiente",
        { method: "POST" }
      );

      if (!resp.ok) {
        const texto = await resp.text();
        throw new Error(texto || "Error al comprar la entrada");
      }

      const data = await resp.json();

      if (data.mensaje && data.mensaje.includes("éxito")) {
        const precio =
          TIPOS_ENTRADA.find((t) => t.nombre === resultado.evento)?.precio ??
          data.precio;

        setTicket({
          nombre: resultado.nombre,
          email: resultado.email,
          evento: resultado.evento,
          precio,
        });

        setResultado(null);
      } else if (data.mensaje && data.mensaje.includes("saldo insuficiente")) {
        alert("Saldo insuficiente ❌");
      } else {
        setError(data.mensaje || "Error al procesar la compra");
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function salirDeLaFila() {
    if (!resultado || !resultado.token) return;

    try {
      await fetch(
        `http://localhost:8080/fila/salir/${resultado.token}`,
        { method: "POST" }
      );
    } catch {}
    setResultado(null);
  }

  const ticketCode =
    ticket &&
    `NR-${(ticket.email || "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase()
      .slice(0, 6)}`;

  return (
    <>
      <style>{`
        @keyframes nicopaloozaGlow {
          0% { text-shadow: 0 0 10px rgba(236,72,153,0.6), 0 0 30px rgba(147,51,234,0.4); }
          50% { text-shadow: 0 0 20px rgba(236,72,153,0.9), 0 0 40px rgba(147,51,234,0.7); }
          100% { text-shadow: 0 0 10px rgba(236,72,153,0.6), 0 0 30px rgba(147,51,234,0.4); }
        }

        @keyframes progressSlide {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(0%); }
          100% { transform: translateX(100%); }
        }

        .nicopalooza-title {
          font-size: 2rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          text-align: center;
          font-weight: 800;
          background: linear-gradient(90deg, #f97316, #ec4899, #a855f7);
          -webkit-background-clip: text;
          color: transparent;
          animation: nicopaloozaGlow 2.5s infinite ease-in-out;
        }

        .nicopalooza-subtitle {
          text-align: center;
          font-size: 0.9rem;
          color: #f9a8d4;
          margin-bottom: 1.2rem;
        }

        .lineup-card {
          background: rgba(15,23,42,0.85);
          border-radius: 0.75rem;
          padding: 0.85rem 1rem;
          border: 1px solid rgba(236,72,153,0.3);
          margin-bottom: 1rem;
        }

        .lineup-title {
          font-size: 0.8rem;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: #f472b6;
          margin-bottom: 0.5rem;
        }

        .lineup-main {
          font-size: 1.1rem;
          font-weight: 800;
          color: #f9fafb;
          margin-bottom: 0.25rem;
        }

        .lineup-secondary {
          font-size: 0.95rem;
          font-weight: 600;
          color: #e5e7eb;
          margin-bottom: 0.15rem;
        }

        .lineup-tertiary {
          font-size: 0.8rem;
          font-weight: 500;
          color: #9ca3af;
        }

        .progress-container {
          width: 100%;
          height: 10px;
          border-radius: 999px;
          background: rgba(148,163,184,0.25);
          overflow: hidden;
          margin-top: 0.75rem;
          margin-bottom: 0.25rem;
        }

        .progress-bar {
          width: 40%;
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #fb7185, #ec4899, #a855f7);
          animation: progressSlide 1.4s infinite linear;
        }

        .ticket-card {
          margin-top: 1.5rem;
          border-radius: 1rem;
          background: radial-gradient(circle at top left, #f9a8d4, #4c1d95);
          padding: 1.25rem 1.4rem;
          color: #0f172a;
          box-shadow: 0 18px 40px rgba(15,23,42,0.9);
          position: relative;
          overflow: hidden;
        }

        .ticket-inner {
          background: rgba(15,23,42,0.92);
          border-radius: 0.8rem;
          padding: 1rem 1.1rem;
          border: 1px dashed rgba(248,250,252,0.2);
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .ticket-header {
          font-size: 0.8rem;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: #f97316;
        }

        .ticket-title {
          font-size: 1.1rem;
          font-weight: 800;
          color: #f9a8d4;
        }

        .ticket-subtitle {
          font-size: 0.9rem;
          color: #e5e7eb;
        }

        .ticket-row {
          display: flex;
          justify-content: space-between;
          font-size: 0.8rem;
          color: #e5e7eb;
        }

        .ticket-label {
          text-transform: uppercase;
          letter-spacing: 0.12em;
          font-size: 0.75rem;
          color: #9ca3af;
        }

        .ticket-code {
          font-family: "SF Mono", ui-monospace, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
          font-size: 0.85rem;
          letter-spacing: 0.16em;
          color: #bfdbfe;
        }
      `}</style>

      <div
        style={{
          minHeight: "100vh",
          background:
            "radial-gradient(circle at top, #fecaca 0, #f472b6 25%, #4c1d95 70%, #020617 100%)",
          color: "white",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily:
            "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          padding: "1.5rem",
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(15,23,42,0.92)",
            padding: "2rem",
            borderRadius: "1.5rem",
            width: "440px",
            boxShadow: "0 20px 45px rgba(15,23,42,0.9)",
            border: "1px solid rgba(248,113,113,0.4)",
          }}
        >
          <div style={{ marginBottom: "1.5rem" }}>
            <div className="nicopalooza-title">
              BIENVENIDOS AL NICOPALOOZA
            </div>
            <div className="nicopalooza-subtitle">
              Un solo artista. Mil eras. Todas Nico Rossello.
            </div>

            <div className="lineup-card">
              <div className="lineup-title">MAIN STAGE</div>
              <div className="lineup-main">
                NICO ROSSELLO ({SHOW_NAME} FULL BRAT TOUR)
              </div>
              <div className="lineup-secondary">
                NICO ROSSELLO (ACOUSTIC NIGHT)
              </div>
              <div className="lineup-secondary">
                NICO ROSSELLO (DJ SET b2b NICO ROSSELLO)
              </div>
            </div>

            <div className="lineup-card">
              <div className="lineup-title">SUNSET STAGE</div>
              <div className="lineup-secondary">
                NICO ROSSELLO &amp; THE DATA SCIENTISTS
              </div>
              <div className="lineup-tertiary">
                NICO ROSSELLO (LO-FI STUDY SESSION)
              </div>
            </div>
          </div>

          <h2
            style={{
              fontSize: "1.1rem",
              marginBottom: "0.75rem",
              color: "#f9a8d4",
              fontWeight: 700,
            }}
          >
            Reservá tu lugar en la fila
          </h2>

          <form onSubmit={manejarUnirseFila}>
            <label style={{ display: "block", marginBottom: "0.5rem" }}>
              Nombre
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  marginTop: "0.25rem",
                  marginBottom: "0.75rem",
                  borderRadius: "0.5rem",
                  border: "1px solid rgba(248,113,113,0.4)",
                  backgroundColor: "#020617",
                  color: "white",
                }}
              />
            </label>

            <label style={{ display: "block", marginBottom: "0.5rem" }}>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  marginTop: "0.25rem",
                  marginBottom: "0.75rem",
                  borderRadius: "0.5rem",
                  border: "1px solid rgba(248,113,113,0.4)",
                  backgroundColor: "#020617",
                  color: "white",
                }}
              />
            </label>

            <label style={{ display: "block", marginBottom: "0.5rem" }}>
              Tipo de entrada
              <select
                value={tipoEntrada}
                onChange={(e) => setTipoEntrada(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  marginTop: "0.25rem",
                  marginBottom: "0.75rem",
                  borderRadius: "0.5rem",
                  border: "1px solid rgba(248,113,113,0.4)",
                  backgroundColor: "#020617",
                  color: "white",
                }}
              >
                {TIPOS_ENTRADA.map((t) => (
                  <option key={t.nombre} value={t.nombre}>
                    {t.nombre} – ${t.precio}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: "block", marginBottom: "0.5rem" }}>
              Saldo virtual inicial
              <input
                type="number"
                value={saldoInicial}
                onChange={(e) => setSaldoInicial(Number(e.target.value))}
                min="0"
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  marginTop: "0.25rem",
                  marginBottom: "0.75rem",
                  borderRadius: "0.5rem",
                  border: "1px solid rgba(248,113,113,0.4)",
                  backgroundColor: "#020617",
                  color: "white",
                }}
              />
            </label>

            <button
              type="submit"
              style={{
                width: "100%",
                padding: "0.75rem",
                marginTop: "0.5rem",
                background:
                  "linear-gradient(90deg, #fb7185, #ec4899, #a855f7)",
                color: "white",
                border: "none",
                borderRadius: "0.75rem",
                cursor: "pointer",
                fontWeight: "700",
                letterSpacing: "0.05em",
                textTransform: "uppercase",
              }}
            >
              Unirse a la fila
            </button>
          </form>

          {error && (
            <p
              style={{
                marginTop: "1rem",
                color: "#fed7e2",
                fontSize: "0.9rem",
              }}
            >
              {error}
            </p>
          )}

          {resultado && (
            <div
              style={{
                marginTop: "1.5rem",
                padding: "1rem",
                backgroundColor: "#020617",
                borderRadius: "0.9rem",
                border: "1px solid rgba(168,85,247,0.5)",
              }}
            >
              {resultado.estado === "YA_TIENE_ENTRADA" && (
                <>
                  <h3
                    style={{
                      fontSize: "1.1rem",
                      marginBottom: "0.5rem",
                      color: "#f9a8d4",
                      fontWeight: 700,
                    }}
                  >
                    Ya tenés tu entrada 🎟️
                  </h3>
                  <p>Email: {resultado.email}</p>
                  <p>Tipo de entrada: {resultado.evento}</p>
                </>
              )}

              {resultado.estado === "EN_FILA" && (
                <>
                  {resultado.posicion === 1 ? (
                    <>
                      <h3
                        style={{
                          fontSize: "1.1rem",
                          marginBottom: "0.5rem",
                          color: "#bfdbfe",
                          fontWeight: 700,
                        }}
                      >
                        Es tu turno 🎫
                      </h3>
                      <p>Nombre: {resultado.nombre}</p>
                      <p>Email: {resultado.email}</p>
                      <p>Tipo de entrada: {resultado.evento}</p>

                      {(() => {
                        const tipo = TIPOS_ENTRADA.find(
                          (t) => t.nombre === resultado.evento
                        );
                        const precio = tipo ? tipo.precio : 0;
                        return (
                          <>
                            <p>Saldo actual: ${resultado.saldoActual}</p>
                            <p>Precio de la entrada: ${precio}</p>
                          </>
                        );
                      })()}

                      <button
                        onClick={handleComprarEntrada}
                        style={{
                          marginTop: "1rem",
                          padding: "0.75rem",
                          width: "100%",
                          background:
                            "linear-gradient(90deg, #22c55e, #4ade80)",
                          border: "none",
                          borderRadius: "0.75rem",
                          color: "white",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        COMPRAR ENTRADA
                      </button>

                      <button
                        onClick={salirDeLaFila}
                        style={{
                          marginTop: "0.75rem",
                          padding: "0.6rem",
                          width: "100%",
                          backgroundColor: "#4b5563",
                          border: "none",
                          borderRadius: "0.75rem",
                          color: "white",
                          fontWeight: "500",
                          cursor: "pointer",
                        }}
                      >
                        Salir de la fila
                      </button>
                    </>
                  ) : (
                    <>
                      <h3
                        style={{
                          fontSize: "1.05rem",
                          marginBottom: "0.3rem",
                          color: "#f9a8d4",
                          fontWeight: 700,
                        }}
                      >
                        Estás en la fila virtual ⏳
                      </h3>
                      <p>Nombre: {resultado.nombre}</p>
                      <p>Email: {resultado.email}</p>
                      <p>Tipo de entrada: {resultado.evento}</p>
                      <p>Tu posición actual: {resultado.posicion}</p>

                      <div className="progress-container">
                        <div className="progress-bar" />
                      </div>
                      <p
                        style={{
                          fontSize: "0.85rem",
                          marginTop: "0.25rem",
                          color: "#e5e7eb",
                        }}
                      >
                        Estamos acercándote al show... ✨
                      </p>

                      <button
                        onClick={salirDeLaFila}
                        style={{
                          marginTop: "0.75rem",
                          padding: "0.6rem",
                          width: "100%",
                          backgroundColor: "#4b5563",
                          border: "none",
                          borderRadius: "0.75rem",
                          color: "white",
                          fontWeight: "500",
                          cursor: "pointer",
                        }}
                      >
                        Salir de la fila
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {ticket && (
            <div className="ticket-card">
              <div className="ticket-inner">
                <div className="ticket-header">{SHOW_NAME.toUpperCase()}</div>
                <div className="ticket-title">{ticket.evento.toUpperCase()}</div>
                <div className="ticket-subtitle">
                  Compra exitosa. Nos vemos en el show :)
                </div>

                <div
                  style={{
                    marginTop: "0.6rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.3rem",
                  }}
                >
                  <div className="ticket-row">
                    <div>
                      <div className="ticket-label">Nombre</div>
                      <div>{ticket.nombre || "Invitado"}</div>
                    </div>
                    <div>
                      <div className="ticket-label">Tipo de entrada</div>
                      <div>{ticket.evento}</div>
                    </div>
                  </div>

                  <div className="ticket-row">
                    <div>
                      <div className="ticket-label">Email</div>
                      <div>{ticket.email}</div>
                    </div>
                    <div>
                      <div className="ticket-label">Precio</div>
                      <div>${ticket.precio}</div>
                    </div>
                  </div>

                  <div className="ticket-row">
                    <div>
                      <div className="ticket-label">Show</div>
                      <div>{SHOW_NAME}</div>
                    </div>
                    <div>
                      <div className="ticket-label">Código</div>
                      <div className="ticket-code">
                        {ticketCode || "NR-GUEST"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default App;
