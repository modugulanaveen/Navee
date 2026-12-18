import React, { createContext, useContext, useRef, useEffect } from "react";
import {
  ChevronDown,
  CalendarDays,
  X,
  Info,
  Search,
  Inbox,
  Plus,
  Minus,
  House,
  Calculator,
  UsersRound,
  CalendarCheck2,
  SlidersHorizontal,
  WalletCards,
  Landmark,
  FileText,
  ChartNoAxesCombined,
  Settings2,
} from "lucide-react";
import { label, months, money } from "./data.mjs";
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);
export const nav = [
  ["Home", House],
  ["Calculator", Calculator],
  ["Employees", UsersRound],
  ["Attendance", CalendarCheck2],
  ["Adjustments", SlidersHorizontal],
  ["Payroll", WalletCards],
  ["Tax & TDS", Landmark],
  ["Payslips", FileText],
  ["Reports", ChartNoAxesCombined],
  ["Settings", Settings2],
];
export function Avatar({ e, large }) {
  return (
    <span className={"avatar c" + ((e.key - 1) % 6) + (large ? " large" : "")}>
      {e.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
export function Person({ e, caption, large }) {
  return (
    <div className="person">
      <Avatar e={e} large={large} />
      <div>
        <strong>{e.name}</strong>
        <small>{caption || e.id}</small>
      </div>
    </div>
  );
}
export function Button({
  icon: Icon,
  primary = false,
  children,
  className = "",
  ...attrs
}) {
  return (
    <button
      type="button"
      className={"btn " + (primary ? "primary " : "") + className}
      {...attrs}
    >
      {Icon && <Icon size={17} />}
      {children}
    </button>
  );
}
export function Pill({ children, type = "" }) {
  return <span className={"pill " + type}>{children}</span>;
}
export function Header({ title, subtitle, children }) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}
export function Field({ title, hint, className = "", ...p }) {
  return (
    <label className={"field " + className}>
      <span>{title}</span>
      <input {...p} />
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function Num({
  title,
  onChange,
  value,
  min = 0,
  max = 100000000,
  step = 1,
  ...props
}) {
  return (
    <Field
      title={title}
      type="number"
      inputMode={step === 1 ? "numeric" : "decimal"}
      min={min}
      max={max}
      step={step}
      value={value ?? ""}
      onChange={(e) =>
        onChange(e.target.value === "" ? "" : Number(e.target.value))
      }
      {...props}
    />
  );
}
export function Choice({
  title,
  label: aria,
  icon: Icon,
  className = "",
  value,
  onChange,
  children,
  disabled,
}) {
  return (
    <label className={"field choice " + className}>
      {title && <span>{title}</span>}
      <div className={"sel " + (Icon ? "hasicon" : "")}>
        {Icon && <Icon size={17} />}
        <select
          aria-label={aria || title}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {children}
        </select>
        <ChevronDown size={15} />
      </div>
    </label>
  );
}
export function Month({ title = "", value, onChange, choices = months }) {
  let { month, changeMonth } = useApp();
  return (
    <Choice
      icon={CalendarDays}
      className="month"
      title={title}
      label={title || "Payroll month"}
      value={value || month}
      onChange={onChange || changeMonth}
    >
      {choices.map((m) => (
        <option key={m} value={m}>
          {label(m)}
        </option>
      ))}
    </Choice>
  );
}
export function Who({ rows, staff, id, onChange, title = "Employee" }) {
  const people = staff || rows.map((r) => r.e);
  return (
    <Choice
      title={title}
      label="Select employee"
      value={id}
      onChange={(v) => onChange(Number(v))}
    >
      {people.map((e) => (
        <option value={e.key} key={e.key}>
          {e.name} · {e.id}
        </option>
      ))}
    </Choice>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder = "Search employees",
}) {
  return (
    <label className="searchbox">
      <Search size={17} />
      <input
        type="search"
        aria-label={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}
export function Dialog({ children, title, close, wide = false }) {
  const dialog = useRef(null);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className={wide ? "wide" : ""}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div>
        <div className="modalhead">
          <h2>{title}</h2>
          <button
            className="iconbtn"
            type="button"
            onClick={close}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>
        <div className="modalbody">{children}</div>
      </div>
    </dialog>
  );
}
export function Notice({ children, warn, ok }) {
  return (
    <div className={"notice " + (warn ? "warn" : ok ? "ok" : "")}>
      <Info size={17} />
      <div>{children}</div>
    </div>
  );
}
export function Empty({ children = "No employees for this period." }) {
  return (
    <div className="empty">
      <Inbox size={29} />
      {children}
    </div>
  );
}
export function Pair({ name, value, hi = false }) {
  return (
    <div className={"pair" + (hi ? " hi" : "")}>
      <span>{name}</span>
      <b>{typeof value === "number" ? money(value) : value}</b>
    </div>
  );
}
export function Check({ children, value, onChange }) {
  return (
    <label className="switch">
      <span>{children}</span>
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
      <i />
    </label>
  );
}
export function Metrics({ items }) {
  return (
    <div className="metrics">
      {items.map(([title, n, Icon]) => (
        <div className="card metric" key={title}>
          <span>
            {Icon && <Icon size={17} />} {title}
          </span>
          <b>{typeof n === "number" ? money(n) : n}</b>
        </div>
      ))}
    </div>
  );
}
export function Days({ row, onChange, disabled }) {
  const cap = row.eligible;
  return (
    <div className="days">
      <button
        type="button"
        aria-label={"Reduce LOP for " + row.e.name}
        disabled={disabled || row.lop <= 0}
        onClick={() => onChange(Math.max(0, row.lop - 1))}
      >
        <Minus size={14} />
      </button>
      <input
        type="number"
        disabled={disabled}
        aria-label={"LOP days for " + row.e.name}
        min={0}
        max={cap}
        step={0.5}
        value={row.lop || ""}
        placeholder="0"
        onChange={(e) =>
          onChange(
            Math.max(0, Math.min(cap, Math.round(+e.target.value * 2) / 2)),
          )
        }
      />
      <button
        type="button"
        disabled={disabled || row.lop >= cap}
        aria-label={"Add LOP for " + row.e.name}
        onClick={() => onChange(Math.min(cap, row.lop + 1))}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
export function Waves() {
  return (
    <svg
      aria-hidden="true"
      className="waves"
      viewBox="0 0 680 220"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="ribbon" x1=".12" y1=".9" x2=".98" y2=".04">
          <stop stopColor="#54edba" stopOpacity="0" />
          <stop offset=".46" stopColor="#54edba" stopOpacity=".63" />
          <stop offset="1" stopColor="#96f7cd" stopOpacity=".9" />
        </linearGradient>
      </defs>
      {Array.from({ length: 54 }, (_, i) => (
        <path
          key={i}
          stroke="url(#ribbon)"
          fill="none"
          strokeWidth=".85"
          d={
            "M 112 " +
            (168 + i * 2.4) +
            " C 305 " +
            (338 - i * 1.9) +
            " 335 " +
            (12 + i * 4.6) +
            " 484 " +
            (102 + i * 2.26) +
            " S 653 " +
            (108 - i * 3.61) +
            " 729 " +
            (-95 + i * 3)
          }
        />
      ))}
      {Array.from({ length: 26 }, (_, i) => (
        <path
          key={"a" + i}
          stroke="url(#ribbon)"
          opacity=".41"
          fill="none"
          strokeWidth=".8"
          d={
            "M 237 244 C 438 " +
            (140 + i * 3) +
            " 484 " +
            (245 - i * 0.8) +
            " 723 " +
            (94 + i * 6)
          }
        />
      ))}
    </svg>
  );
}
export const normalized = (s) => String(s).trim().toLowerCase();
export const matches = (e, q) =>
  normalized([e.name, e.id, e.role, e.dept].join(" ")).includes(normalized(q));
