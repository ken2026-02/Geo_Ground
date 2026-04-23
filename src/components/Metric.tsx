type MetricProps = {
  label: string;
  value: string;
  basis?: string;
  tone?: "normal" | "warning" | "danger";
};

export function Metric({ label, value, basis, tone = "normal" }: MetricProps) {
  return (
    <div className={`metric metric-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {basis && <small>{basis}</small>}
    </div>
  );
}
