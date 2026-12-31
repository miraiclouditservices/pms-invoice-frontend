export default function AppRouteLoading() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        padding: '8px 0 24px',
        width: '100%',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          paddingBottom: '14px',
          borderBottom: '1px solid var(--pms-border)',
        }}
      >
        <div
          style={{
            width: '220px',
            height: '26px',
            borderRadius: '8px',
            background: 'var(--pms-border)',
            opacity: 0.55,
          }}
        />
        <div
          style={{
            width: '160px',
            height: '34px',
            borderRadius: '8px',
            background: 'var(--pms-border)',
            opacity: 0.45,
          }}
        />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '12px',
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              height: '96px',
              borderRadius: '12px',
              border: '1px solid var(--pms-border)',
              background: 'var(--pms-card-bg)',
            }}
          />
        ))}
      </div>

      <div
        style={{
          height: '260px',
          borderRadius: '12px',
          border: '1px solid var(--pms-border)',
          background: 'var(--pms-card-bg)',
        }}
      />
    </div>
  );
}
