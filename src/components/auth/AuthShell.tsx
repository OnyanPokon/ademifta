import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeftOutlined } from "@ant-design/icons";

type Props = {
  visualEyebrow?: string;
  visualTitle: ReactNode;
  visualDescription: string;
  illustration?: ReactNode;
  formTitle: string;
  formDescription: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthShell({ visualTitle, visualDescription, illustration, formTitle, formDescription, children, footer }: Props) {
  return (
    <div className="auth-split auth-shell--mobile">
      <section className="auth-visual">
        <div className="auth-visual-inner">
          <div className="auth-illustration" aria-hidden>
            {illustration ?? (
              <svg viewBox="0 0 520 420" width="100%" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="g1" x1="0" x2="1"><stop offset="0%" stopColor="#0B5ED7"/><stop offset="100%" stopColor="#1976D2"/></linearGradient>
                </defs>
                <ellipse cx="260" cy="360" rx="190" ry="28" fill="#dbe7f7"/>
                <rect x="150" y="110" width="220" height="210" rx="28" fill="#fff" stroke="#E5E7EB"/>
                <rect x="170" y="132" width="180" height="120" rx="16" fill="url(#g1)"/>
                <circle cx="260" cy="192" r="34" fill="rgba(255,255,255,0.18)"/>
                <path d="M245 192l12 12 24-28" stroke="#FFB800" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                <rect x="182" y="272" width="120" height="10" rx="5" fill="#E5E7EB"/>
                <rect x="182" y="292" width="86" height="10" rx="5" fill="#F5F6F8"/>
                <rect x="78" y="210" width="88" height="88" rx="18" fill="#FFB800"/>
                <path d="M108 254h28m-14-14v28" stroke="#111" strokeWidth="8" strokeLinecap="round"/>
                <rect x="352" y="226" width="92" height="72" rx="16" fill="#111"/>
                <path d="M378 262h40" stroke="#FFB800" strokeWidth="8" strokeLinecap="round"/>
                <circle cx="122" cy="150" r="26" fill="#E8F5E9"/>
                <path d="M112 150l8 8 14-16" stroke="#2E7D32" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
          </div>
          <h2>{visualTitle}</h2>
          <p>{visualDescription}</p>
        </div>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-inner">
          <Link to="/" className="back-pill"><ArrowLeftOutlined /> Kembali</Link>
          <h1>{formTitle}</h1>
          <p className="sub">{formDescription}</p>
          {children}
          {footer}
        </div>
      </section>
    </div>
  );
}
