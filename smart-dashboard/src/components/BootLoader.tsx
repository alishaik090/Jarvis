export default function BootLoader() {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#000",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 9999
      }}
    >
      <img
        src="/jarvis-loader.gif"
        alt="Initializing Jarvis"
        style={{
          width: "240px",
          height: "240px"
        }}
      />

      <div
        style={{
          marginTop: "20px",
          color: "#9fefff",
          letterSpacing: "3px"
        }}
      >
        INITIALIZING JARVIS
      </div>
    </div>
  )
}
