import { useState } from "react";

interface NodeProps {
  name: string;
  value: unknown;
  depth?: number;
}

function Node({ name, value, depth = 0 }: NodeProps) {
  const [isOpen, setIsOpen] = useState(depth < 2);
  const isObject = value !== null && typeof value === "object";
  const isArray = Array.isArray(value);

  if (!isObject) {
    return (
      <div className="flex gap-2 font-mono text-xs" style={{ paddingLeft: `${depth * 12 + 16}px` }}>
        <span className="text-sky-400">{name}:</span>
        <span className={typeof value === "string" ? "text-amber-300" : "text-emerald-300"}>
          {typeof value === "string" ? `"${value}"` : String(value)}
        </span>
      </div>
    );
  }

  const entries = Object.entries(value as Record<string, unknown>);
  
  return (
    <div>
      <div 
        className="flex cursor-pointer items-center gap-1 font-mono text-xs hover:bg-slate-800/50"
        style={{ paddingLeft: `${depth * 12 + 16}px` }}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="text-slate-500">{isOpen ? "▼" : "▶"}</span>
        <span className="text-sky-400">{name}</span>
        <span className="text-slate-500">{isArray ? `[${entries.length}]` : `{${entries.length}}`}</span>
      </div>
      {isOpen && (
        <div>
          {entries.map(([k, v]) => (
            <Node key={k} name={k} value={v} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function StateInspector({ data }: { data: unknown }) {
  if (!data) return <div className="p-4 text-slate-500">No data</div>;
  return (
    <div className="max-h-[60vh] overflow-auto rounded bg-slate-950 p-2">
      <Node name="root" value={data} />
    </div>
  );
}