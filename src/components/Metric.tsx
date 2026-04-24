import { Hint } from "./Hint";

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
      <div className="label-with-hint">
        <strong>{value}</strong>
        {basis && <Hint text={basis} />}
      </div>
    </div>
  );
}
